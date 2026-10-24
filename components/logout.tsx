"use client";
import { useRouter } from "next/navigation";
export default function Logout() {
  const router = useRouter();
  return (
    <button
      className="button secondary"
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" });
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
