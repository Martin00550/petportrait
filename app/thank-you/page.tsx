import { cookies } from "next/headers";
import Link from "next/link";
import { Heart, Clock3 } from "lucide-react";
import { Header, Footer } from "@/components/brand";
import { db } from "@/lib/db";
import { hash, safeEqual } from "@/lib/security";
import { getCatalog } from "@/lib/catalog";
import RefreshStatus from "@/components/refresh-status";
export const dynamic = "force-dynamic";
export default async function Thanks({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: id } = await searchParams;
  const catalog = getCatalog();
  let order: {
    id: string;
    status: string;
    pet_name: string;
    product: string;
  } | null = null;
  let unavailable = false;
  if (id && /^[0-9a-f-]{36}$/.test(id) && process.env.SUPABASE_URL) {
    const token = (await cookies()).get(`portrait_order_${id}`)?.value;
    if (token) {
      try {
        const { data, error } = await db()
          .from("orders")
          .select("id,status,pet_name,product,access_hash")
          .eq("id", id)
          .maybeSingle();
        if (error) throw error;
        if (data && safeEqual(data.access_hash, hash(token))) order = data;
      } catch {
        unavailable = true;
      }
    }
  }
  const paid =
    order &&
    ["paid", "in_progress", "completed", "shipped"].includes(order.status)
      ? order
      : null;
  return (
    <>
      <Header />
      <main id="main" className="content-page">
        <div className="status-icon">
          {paid ? <Heart size={29} /> : <Clock3 size={28} />}
        </div>
        <div className="eyebrow">
          {paid ? "A LITTLE MASTERPIECE IS ON ITS WAY" : "YOUR PORTRAIT STUDIO"}
        </div>
        <h1>
          {paid ? (
            <>
              Thank you, from
              <br />
              <em>our hearts to yours.</em>
            </>
          ) : order ? (
            "Checking your payment."
          ) : (
            "Let’s find your order."
          )}
        </h1>
        {paid ? (
          <>
            <p>
              We’ve received your payment
              {paid.pet_name ? ` for ${paid.pet_name}’s portrait` : ""}. We
              can’t wait to create something special.
            </p>
            <div className="tip-box">
              <strong>Order #{paid.id.slice(0, 8)}</strong>
              <br />
              {paid.product === "digital"
                ? `Expect your high-resolution portrait by email in ${catalog.digitalDelivery}.`
                : `Your digital portrait is usually ready in ${catalog.digitalDelivery}. Canvas delivery: ${catalog.canvasDelivery}.`}
              <br />A person will review your portrait before sending it to you.
            </div>
            <p>
              Your finished artwork will arrive by email from our studio. Keep
              your payment receipt and order number handy if you need to get in
              touch.
            </p>
          </>
        ) : order ? (
          <>
            <p>
              Your order has been saved. We’re waiting for secure confirmation
              from our payment provider. This page does not confirm or trigger a
              payment.
            </p>
            <RefreshStatus />
            <p>
              If you closed checkout before paying, you can return to the
              product page and start again. If you were charged, please do not
              pay again — contact the studio with your receipt and order #
              {order.id.slice(0, 8)}.
            </p>
          </>
        ) : (
          <p>
            {unavailable
              ? "We can’t check your order right now. Please try again shortly or contact the studio with your payment receipt."
              : "For your privacy, order details can only be viewed in the browser used at checkout. Contact the studio with your payment receipt if you need help."}
          </p>
        )}
        <div className="admin-actions">
          <Link className="button primary" href="/">
            Back to the studio
          </Link>
          <Link className="button secondary" href="/contact">
            Contact us
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
