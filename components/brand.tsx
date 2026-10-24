import Link from "next/link";
import { PawPrint, ArrowUpRight } from "lucide-react";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Pet and Palette home">
      <span className="brand-icon">
        <PawPrint size={24} strokeWidth={1.7} />
      </span>
      <span>
        pet <i>&</i> palette
      </span>
    </Link>
  );
}
export function Header() {
  return (
    <>
      <div className="announcement">
        Made for your one-of-a-kind best friend.{" "}
        <span>A keepsake for a lifetime.</span>
        <PawPrint size={13} />
      </div>
      <header className="site-header">
        <Brand />
        <nav aria-label="Main navigation">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#the-styles">Our styles</Link>
          <Link href="/#faqs">FAQs</Link>
        </nav>
        <Link className="nav-cta" href="/#customize">
          Create their portrait <ArrowUpRight size={16} />
        </Link>
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div>
          <Brand />
          <p>
            For the little souls who make
            <br />
            our lives a whole lot bigger.
          </p>
        </div>
        <div className="footer-links">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#faqs">Questions & answers</Link>
          <Link href="/contact">Contact the studio</Link>
        </div>
        <div className="footer-links">
          <Link href="/policies/privacy">Privacy policy</Link>
          <Link href="/policies/terms">Terms of service</Link>
          <Link href="/policies/refunds">Delivery & returns</Link>
        </div>
        <div className="footer-note">
          <PawPrint size={23} />
          <span>
            A little art.
            <br />A lot of love.
          </span>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} Pet & Palette. Made with pets in mind.
        </span>
        <span>Thoughtfully created. Personally yours.</span>
      </div>
    </footer>
  );
}
