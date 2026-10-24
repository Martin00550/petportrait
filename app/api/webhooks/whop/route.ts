import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import { z } from "zod";
import { db } from "@/lib/db";
import { whop, WHOP_API_VERSION } from "@/lib/whop";
import { matchesPayment, paymentSchema } from "@/lib/payments";
export const runtime = "nodejs";
const envelope = z.object({
  id: z.string(),
  type: z.string(),
  api_version: z.literal("v1"),
  api_version_date: z.literal(WHOP_API_VERSION),
  data: z.object({ id: z.string().startsWith("pay_") }),
});
export async function POST(request: Request) {
  if (!process.env.WHOP_WEBHOOK_SECRET)
    return NextResponse.json({ error: "Webhook unavailable" }, { status: 503 });
  const raw = await request.text();
  if (raw.length > 1000000)
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  let event: z.infer<typeof envelope>;
  const deliveryId = request.headers.get("webhook-id") || "";
  try {
    const value = new Webhook(process.env.WHOP_WEBHOOK_SECRET).verify(raw, {
      "webhook-id": deliveryId,
      "webhook-timestamp": request.headers.get("webhook-timestamp") || "",
      "webhook-signature": request.headers.get("webhook-signature") || "",
    });
    // Signed events unrelated to payments are safe to acknowledge.
    if (
      typeof value === "object" &&
      value !== null &&
      "type" in value &&
      value.type !== "payment.succeeded"
    )
      return NextResponse.json({ received: true });
    event = envelope.parse(value);
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature or version" },
      { status: 400 },
    );
  }
  try {
    // Retrieve authoritative state; neither browser callbacks nor webhook data alone authorize fulfillment.
    const authoritative = await whop().payments.retrieve({ id: event.data.id });
    const parsed = paymentSchema.safeParse(authoritative);
    if (!parsed.success)
      return NextResponse.json(
        { error: "Payment not eligible for fulfillment" },
        { status: 422 },
      );
    const payment = parsed.data;
    const { data: order, error } = await db()
      .from("orders")
      .select("id,plan_id,payment_nonce,amount_cents,status")
      .eq("id", payment.metadata.order_id)
      .maybeSingle();
    if (error) throw error;
    if (!order) return NextResponse.json({ received: true, ignored: true });
    if (
      !process.env.WHOP_ACCOUNT_ID ||
      !matchesPayment(payment, order, process.env.WHOP_ACCOUNT_ID)
    )
      return NextResponse.json(
        { error: "Payment does not match the order" },
        { status: 422 },
      );
    const { error: confirmError } = await db().rpc("confirm_order_payment", {
      p_event_id: deliveryId,
      p_order_id: order.id,
      p_payment_id: payment.id,
    });
    if (confirmError) throw confirmError;
    return NextResponse.json({ received: true });
  } catch {
    console.error("Payment confirmation failed", { eventId: event.id });
    return NextResponse.json(
      { error: "Confirmation temporarily unavailable" },
      { status: 500 },
    );
  }
}
