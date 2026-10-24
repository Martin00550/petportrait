import Link from "next/link";
import { Header, Footer } from "@/components/brand";
import { getCatalog } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export default function Contact() {
  const c = getCatalog();
  return (
    <>
      <Header />
      <main id="main" className="content-page">
        <div className="eyebrow">A REAL PERSON, A LITTLE HELP</div>
        <h1>
          Say hello
          <br />
          <em>to the studio.</em>
        </h1>
        {c.supportEmail ? (
          <>
            <p>
              Have a question about a photo, a portrait, or an order? Email our
              studio. For existing orders, include the order reference or your
              Whop payment receipt so we can find it.
            </p>
            <a className="button primary" href={`mailto:${c.supportEmail}`}>
              {c.supportEmail} ↗
            </a>
            <p style={{ marginTop: 25 }}>
              We handle artwork, delivery, and revisions personally. Please
              allow up to 2 business days for a reply.
            </p>
            <p>Seller: {c.sellerName}</p>
          </>
        ) : (
          <>
            <p>
              The studio is preparing to open. We aren’t accepting payments or
              orders yet. Our customer support details will be published here
              before launch.
            </p>
            <p>
              Already have an enquiry about this preview? Contact the person who
              shared this website with you.
            </p>
          </>
        )}
        <Link className="text-cta" href="/">
          Back to the portrait studio →
        </Link>
      </main>
      <Footer />
    </>
  );
}
