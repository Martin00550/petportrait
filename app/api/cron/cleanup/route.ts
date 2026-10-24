import { NextResponse } from "next/server";
import { db, BUCKET } from "@/lib/db";
import { safeEqual } from "@/lib/security";
import { whop } from "@/lib/whop";
import { matchesPayment, paymentSchema } from "@/lib/payments";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function GET(request: Request) {
  if (
    !process.env.CRON_SECRET ||
    !safeEqual(
      request.headers.get("authorization") || "",
      `Bearer ${process.env.CRON_SECRET}`,
    )
  )
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const retention = Math.max(
    1,
    Number(process.env.ABANDONED_RETENTION_DAYS) || 7,
  );
  const cutoff = new Date(Date.now() - retention * 86400000).toISOString();
  const { data: orders, error } = await db()
    .from("orders")
    .select(
      "id,status,created_at,photo_path,checkout_id,checkout_revoked_at,plan_id,payment_nonce,amount_cents",
    )
    .in("status", ["pending", "expired"])
    .is("payment_id", null)
    .lt("created_at", cutoff)
    .order("created_at")
    .limit(30);
  if (error)
    return NextResponse.json({ error: "Cleanup unavailable" }, { status: 500 });
  let removed = 0,
    revoked = 0,
    reconciled = 0,
    held = 0;
  try {
    if (orders?.length) {
      // Complete pagination is required before deciding that an order has no payment.
      const payments = new Map<
        string,
        Awaited<ReturnType<ReturnType<typeof whop>["payments"]["retrieve"]>>[]
      >();
      const after = new Date(
        new Date(orders[0].created_at).getTime() - 300000,
      ).toISOString();
      let page = await whop().payments.list({
        account_id: process.env.WHOP_ACCOUNT_ID,
        created_after: after,
        first: 100,
      });
      let pageCount = 0;
      while (true) {
        for (const payment of page.data) {
          if (payment.metadata === null)
            throw new Error(
              "Payment metadata unavailable; preserve uploads for reconciliation",
            );
          const orderId = payment.metadata.order_id;
          if (typeof orderId === "string")
            payments.set(orderId, [...(payments.get(orderId) || []), payment]);
        }
        if (!page.hasNextPage()) break;
        if (++pageCount >= 20)
          throw new Error("Payment scan limit reached; no uploads removed");
        page = await page.getNextPage();
      }
      for (const order of orders) {
        const linked = payments.get(order.id) || [];
        let keep = false;
        for (const payment of linked) {
          const paid = paymentSchema.safeParse(payment);
          if (
            paid.success &&
            process.env.WHOP_ACCOUNT_ID &&
            matchesPayment(paid.data, order, process.env.WHOP_ACCOUNT_ID)
          ) {
            const { error: confirmError } = await db().rpc(
              "confirm_order_payment",
              {
                p_event_id: `reconciliation:${payment.id}`,
                p_order_id: order.id,
                p_payment_id: payment.id,
              },
            );
            if (confirmError) throw confirmError;
            reconciled++;
            keep = true;
          } else if (!["void", "uncollectible"].includes(payment.status)) {
            keep = true;
          }
        }
        if (keep) {
          held++;
          continue;
        }
        if (!order.checkout_revoked_at) {
          if (order.checkout_id)
            await whop().checkoutConfigurations.delete({
              id: order.checkout_id,
            });
          const { error: revokeError } = await db()
            .from("orders")
            .update({ checkout_revoked_at: new Date().toISOString() })
            .eq("id", order.id)
            .eq("status", "pending");
          if (revokeError) throw revokeError;
          revoked++;
          continue;
        }
        // Reconcile again on a later run, at least 24h after the checkout URL was revoked.
        if (
          Date.now() - new Date(order.checkout_revoked_at).getTime() <
          86400000
        ) {
          held++;
          continue;
        }
        const { data: claimed, error: claimError } =
          order.status === "expired"
            ? { data: { id: order.id }, error: null }
            : await db()
                .from("orders")
                .update({ status: "expired" })
                .eq("id", order.id)
                .eq("status", "pending")
                .is("payment_id", null)
                .select("id")
                .maybeSingle();
        if (claimError) throw claimError;
        if (!claimed) {
          held++;
          continue;
        }
        const { error: removeError } = await db()
          .storage.from(BUCKET)
          .remove([order.photo_path]);
        if (removeError) {
          await db()
            .from("orders")
            .update({ status: "pending" })
            .eq("id", order.id)
            .eq("status", "expired");
          throw removeError;
        }
        const { error: deleteError } = await db()
          .from("orders")
          .delete()
          .eq("id", order.id)
          .eq("status", "expired")
          .is("payment_id", null);
        if (deleteError) throw deleteError;
        removed++;
      }
    }
    await db()
      .from("rate_limits")
      .delete()
      .lt("expires_at", new Date().toISOString());
    return NextResponse.json({ removed, revoked, reconciled, held });
  } catch {
    console.error("Cleanup paused for payment reconciliation");
    return NextResponse.json(
      {
        error:
          "Cleanup paused safely. Check Whop scopes, metadata, outstanding payments, and API availability.",
        removed,
        revoked,
        reconciled,
        held,
      },
      { status: 503 },
    );
  }
}
