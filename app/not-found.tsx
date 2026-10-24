import Link from "next/link";
import { Header, Footer } from "@/components/brand";
export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className="content-page">
        <div className="eyebrow">A LITTLE OFF THE BEATEN PATH</div>
        <h1>This page wandered off.</h1>
        <p>Let’s get you back to your favorite little face.</p>
        <Link className="button primary" href="/">
          Back to the studio →
        </Link>
      </main>
      <Footer />
    </>
  );
}
