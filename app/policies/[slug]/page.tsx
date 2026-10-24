import { notFound } from "next/navigation";
import Link from "next/link";
import { Header, Footer } from "@/components/brand";
import { getCatalog } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export default async function Policy({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = getCatalog();
  if (!["privacy", "terms", "refunds"].includes(slug)) notFound();
  return (
    <>
      <Header />
      <main id="main" className="content-page">
        <div className="eyebrow">CLEAR, SIMPLE & THOUGHTFUL</div>
        <h1>
          {slug === "privacy"
            ? "Your privacy matters."
            : slug === "terms"
              ? "The little details."
              : "Delivery & returns."}
        </h1>
        {!c.live && (
          <p className="tip-box">
            Studio preview · These policies must be reviewed and the seller’s
            contact details confirmed before orders open.
          </p>
        )}
        {slug === "privacy" ? (
          <>
            <p>
              {c.sellerName} uses your information to prepare and fulfill your
              personalized portrait order, answer questions, and meet legal
              obligations. You can reach the studio through our{" "}
              <Link href="/contact">contact page</Link>.
            </p>
            <h2>What we collect</h2>
            <p>
              We collect the pet photo you choose to upload, your email,
              optional pet name and instructions, and a shipping address for
              canvas orders. The payment provider collects payment and billing
              information directly. We do not store card numbers.
            </p>
            <h2>Where your information goes</h2>
            <p>
              Orders and photos are stored privately with Supabase. The website
              is hosted by Vercel and payments are handled by Whop under their
              respective policies. During manual fulfillment, we provide your
              artwork and shipping address to Gelato for canvas printing and
              delivery. We use AI tools to create the artwork and may upload
              your pet photo to those tools only for your order. The studio must
              confirm its chosen AI provider and applicable data protections
              before launching.
            </p>
            <h2>Private by default</h2>
            <p>
              We do not publish customer photos or portraits without separate
              permission. Original uploads are available only to authorized
              studio staff through temporary links. Avoid uploading people,
              sensitive documents, or information that is not needed to create
              the portrait.
            </p>
            <h2>Retention and your choices</h2>
            <p>
              Unpaid orders and their photos are scheduled for removal after{" "}
              {process.env.ABANDONED_RETENTION_DAYS || "7"} days, following
              checkout revocation and payment reconciliation. Paid order records
              are retained for fulfillment and applicable legal obligations.
              Contact us to request access, correction, or deletion of your
              information; legally required records may need to be retained. The
              studio must establish a paid-order file retention schedule before
              launch.
            </p>
            <h2>Cookies</h2>
            <p>
              We use necessary cookies to protect the admin session and show an
              order’s payment status in the browser that placed it. Whop may use
              cookies within its checkout. This storefront does not install
              advertising pixels or analytics trackers.
            </p>
          </>
        ) : slug === "terms" ? (
          <>
            <p>
              These terms apply to personalized portrait purchases from{" "}
              {c.sellerName}. By placing an order, you confirm that you have
              read the product details, delivery policy, and privacy policy.
            </p>
            <h2>Your personalized portrait</h2>
            <p>
              Each order is for one pet in one selected style. Artwork is
              AI-assisted and manually prepared and reviewed. Artistic
              interpretations vary; sample illustrations demonstrate a style and
              are not a promise of an exact result. Digital orders include a
              high-resolution image. Canvas orders include the digital image and
              a {c.canvasSize} canvas. Display frames and styling props shown in
              examples are not included.
            </p>
            <h2>Your photo and instructions</h2>
            <p>
              You must own or have permission to use the uploaded photo. You
              grant the studio permission to use it solely to create and fulfill
              your order. Do not upload unlawful content or photos containing
              sensitive personal information. If the photo is unsuitable, we may
              ask for another one before starting.
            </p>
            <h2>Pricing and payment</h2>
            <p>
              Prices are in US dollars. Shipping charges, if any, appear in the
              order summary. Applicable taxes or provider fees are shown in
              Whop’s checkout before payment. A saved order is not accepted for
              production until payment is verified. Whop’s billing address is
              separate from the shipping address you provide to us.
            </p>
            <h2>Personal use and delivery</h2>
            <p>
              Your finished artwork is supplied for personal use, including
              personal printing and gifting. Commercial resale requires separate
              written permission. Digital artwork is delivered manually by
              email. Canvas printing and shipping are arranged manually through
              Gelato; there is no automatic printing integration.
            </p>
            <h2>Revisions, cancellations, and your rights</h2>
            <p>
              One small revision is included when requested within 7 days of
              digital delivery. See our{" "}
              <Link href="/policies/refunds">delivery and returns policy</Link>{" "}
              for details. Nothing in these terms limits mandatory consumer
              rights or remedies available in your jurisdiction.
            </p>
            <h2>Questions</h2>
            <p>
              Contact the studio through our{" "}
              <Link href="/contact">contact page</Link>. The seller must review
              these terms for its actual business jurisdiction before opening
              orders.
            </p>
          </>
        ) : (
          <>
            <h2>Digital portraits</h2>
            <p>
              Estimated preparation: {c.digitalDelivery} after successful
              payment and receipt of a suitable photo. Your high-resolution file
              is emailed manually after review. If we need another photo or
              clarification, the estimate starts once we receive it.
            </p>
            <h2>Canvas + digital</h2>
            <p>
              Canvas size: {c.canvasSize}. Estimated canvas delivery:{" "}
              {c.canvasDelivery}. {c.shippingPolicy} Shipping fees are shown
              before payment. Canvas production starts after artwork approval.
              Delays can occur; estimates are not guaranteed delivery dates.
            </p>
            <h2>One small revision, included</h2>
            <p>
              Reply to the studio’s delivery email within 7 days to request a
              minor adjustment. A new source photo, additional pet, or
              completely different artistic style may require a new order.
              Please review your artwork before approving canvas production.
            </p>
            <h2>Cancellations and refunds</h2>
            <p>
              Contact us promptly if you need to cancel. If work has not
              started, we can cancel and refund your order. Once creation has
              begun, personalized products are generally non-returnable for a
              change of mind, except where applicable law requires otherwise. If
              we cannot fulfill the order, we will provide an appropriate
              refund.
            </p>
            <h2>Damaged, incorrect, or missing items</h2>
            <p>
              For damaged or incorrect canvases, contact us with your order
              reference and photos of the item and packaging within 14 days of
              delivery. We will investigate and arrange a replacement or
              appropriate refund. For missing shipments, contact us so we can
              check with the print provider. Your statutory rights are
              unaffected.
            </p>
            <h2>Get in touch</h2>
            <p>
              Use our <Link href="/contact">contact page</Link> and include your
              order reference. Refunds are processed through the original
              payment provider; processing times depend on the provider and your
              bank.
            </p>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
