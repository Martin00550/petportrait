import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Header, Footer } from "@/components/brand";
import { requireAdmin } from "@/lib/auth";
import { db, BUCKET, Order } from "@/lib/db";
import { money } from "@/lib/catalog";
import AdminOrder from "@/components/admin-order";
export const dynamic = "force-dynamic";
export default async function OrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data, error } = await db()
    .from("orders")
    .select("*")
    .eq("id", id)
    .not("payment_id", "is", null)
    .maybeSingle();
  if (error) throw new Error("Unable to load order");
  if (!data) notFound();
  const order = data as Order;
  const photo = order.photo_deleted_at
    ? null
    : (
        await db()
          .storage.from(BUCKET)
          .createSignedUrl(order.photo_path, 300, {
            download: `${order.pet_name || "pet"}-reference.jpg`,
          })
      ).data?.signedUrl;
  const artwork = order.artwork_path
    ? (
        await db()
          .storage.from(BUCKET)
          .createSignedUrl(order.artwork_path, 300, { download: true })
      ).data?.signedUrl
    : order.artwork_url;
  return (
    <>
      <Header />
      <main id="main" className="admin-layout">
        <Link href="/admin" className="text-cta">
          ← All orders
        </Link>
        <div className="admin-heading" style={{ marginTop: 25 }}>
          <div>
            <div className="eyebrow">ORDER #{id.slice(0, 8)}</div>
            <h1>{order.pet_name || "A special companion"}</h1>
          </div>
          <span className="status-pill">
            {order.status.replaceAll("_", " ")}
          </span>
        </div>
        <div className="admin-grid">
          <section className="admin-card">
            <h2>The portrait brief</h2>
            {photo && (
              <Image
                src={photo}
                unoptimized
                width={420}
                height={320}
                alt={`Uploaded reference photo for ${order.pet_name || "this pet"}`}
                style={{
                  width: "100%",
                  height: 260,
                  objectFit: "contain",
                  background: "#f0f1e8",
                  borderRadius: 6,
                  marginBlock: 20,
                }}
              />
            )}
            <p>
              <strong>
                {order.product === "digital"
                  ? "Digital Portrait"
                  : "Canvas + Digital"}
              </strong>{" "}
              · {money(order.amount_cents)}
              <br />
              Style: {order.style}
              <br />
              Customer: {order.email}
              <br />
              Paid: {new Date(order.created_at).toLocaleString("en-US")}
            </p>
            <h3 style={{ marginTop: 20, fontSize: 13 }}>
              Special instructions
            </h3>
            <p>{order.instructions || "No special instructions."}</p>
            {order.shipping && (
              <>
                <h3 style={{ marginTop: 20, fontSize: 13 }}>
                  Shipping address · supplied before payment
                </h3>
                <p>
                  {order.shipping.name}
                  <br />
                  {order.shipping.line1}
                  <br />
                  {order.shipping.line2 && (
                    <>
                      {order.shipping.line2}
                      <br />
                    </>
                  )}
                  {order.shipping.city}, {order.shipping.region}{" "}
                  {order.shipping.postalCode}
                  <br />
                  {order.shipping.country}
                </p>
              </>
            )}
            <div className="admin-actions">
              {photo ? (
                <a
                  className="button secondary"
                  href={photo}
                  target="_blank"
                  rel="noreferrer"
                >
                  Download pet photo ↗
                </a>
              ) : (
                <p>Photo no longer available under the retention policy.</p>
              )}
              {artwork && (
                <a
                  className="button secondary"
                  href={artwork}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open finished artwork ↗
                </a>
              )}
              <a href={`mailto:${order.email}`} className="button secondary">
                Email customer ↗
              </a>
            </div>
            <p className="muted" style={{ marginTop: 15 }}>
              Private file links expire after 5 minutes. Refresh this page to
              get new links. Send finished artwork manually by email; private
              admin links are not permanent customer delivery links.
            </p>
          </section>
          <AdminOrder
            order={{
              id,
              status: order.status,
              product: order.product,
              tracking: order.tracking || "",
              artworkUrl: order.artwork_url || "",
              hasArtwork: !!order.artwork_path,
            }}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
