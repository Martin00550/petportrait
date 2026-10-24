import { Header, Footer } from "@/components/brand";
import Storefront from "@/components/storefront";
import { getCatalog } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export default function Home() {
  return (
    <>
      <Header />
      <Storefront catalog={getCatalog()} />
      <Footer />
    </>
  );
}
