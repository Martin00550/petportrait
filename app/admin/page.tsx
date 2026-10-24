import Link from "next/link";
import { Package } from "lucide-react";
import { Header, Footer } from "@/components/brand";
import { requireAdmin } from "@/lib/auth";
import { db, Order } from "@/lib/db";
import { money } from "@/lib/catalog";
import Logout from "@/components/logout";
export const dynamic = "force-dynamic";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Math.min(10000, Number(params.page) || 1));
  const { data, error, count } = await db()
    .from("orders")
    .select("id,created_at,product,pet_name,email,status,amount_cents", {
      count: "exact",
    })
    .not("payment_id", "is", null)
    .order("created_at", { ascending: false })
    .range((page - 1) * 30, page * 30 - 1);
  return (
    <>
      <Header />
      <main id="main" className="admin-layout">
        <div className="admin-heading">
          <div>
            <div className="eyebrow">YOUR PORTRAIT STUDIO</div>
            <h1>Orders, with love.</h1>
            <p className="muted">Paid orders ready for your personal touch.</p>
          </div>
          <Logout />
        </div>
        {error ? (
          <p role="alert" className="form-error">
            Orders could not be loaded. Check your Supabase schema and
            configuration.
          </p>
        ) : !data?.length ? (
          <div className="admin-card empty-state">
            <Package />
            <h2>A little room for new beginnings.</h2>
            <p>Your paid portrait orders will appear here.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table className="order-table">
                <thead>
                  <tr>
                    <th>ORDER / DATE</th>
                    <th>COMPANION / CUSTOMER</th>
                    <th>KEEPSAKE</th>
                    <th>STATUS</th>
                    <th>TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {(data as Order[]).map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`}>
                          #{o.id.slice(0, 8)}
                        </Link>
                        <br />
                        <small>
                          {new Date(o.created_at).toLocaleDateString("en-US")}
                        </small>
                      </td>
                      <td>
                        {o.pet_name || "Unnamed pet"}
                        <br />
                        <span className="muted">{o.email}</span>
                      </td>
                      <td>
                        {o.product === "digital"
                          ? "Digital"
                          : "Canvas + Digital"}
                      </td>
                      <td>
                        <span className="status-pill">
                          {o.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td>{money(o.amount_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-actions">
              {page > 1 && (
                <Link
                  className="button secondary"
                  href={`/admin?page=${page - 1}`}
                >
                  Previous
                </Link>
              )}
              {page * 30 < (count || 0) && (
                <Link
                  className="button secondary"
                  href={`/admin?page=${page + 1}`}
                >
                  Next
                </Link>
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
