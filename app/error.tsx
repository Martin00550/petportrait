"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="content-page">
      <div className="eyebrow">A LITTLE PAUSE</div>
      <h1>The studio needs a moment.</h1>
      <p>
        We couldn’t load this page. If you just made a payment, please don’t pay
        again. Keep your receipt and contact the studio.
      </p>
      <div className="admin-actions">
        <button className="button primary" onClick={reset}>
          Try again
        </button>
        <Link className="button secondary" href="/contact">
          Contact the studio
        </Link>
      </div>
    </main>
  );
}
