import { Header, Footer } from "@/components/brand";
import AdminLogin from "@/components/admin-login";
export default function Login() {
  return (
    <>
      <Header />
      <main id="main" className="admin-layout">
        <AdminLogin />
      </main>
      <Footer />
    </>
  );
}
