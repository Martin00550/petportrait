"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ArrowRight } from "lucide-react";
export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="admin-card admin-login"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const form = new FormData(e.currentTarget);
        try {
          const r = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: form.get("password") }),
          });
          const data = await r.json();
          if (!r.ok) throw new Error(data.error);
          router.push("/admin");
          router.refresh();
        } catch (err) {
          setError(err instanceof Error ? err.message : "Unable to sign in.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <LockKeyhole size={24} />
      <h2 style={{ marginTop: 16 }}>Welcome to the studio.</h2>
      <p className="muted">Sign in to manage your portrait orders.</p>
      <label htmlFor="admin-password">Studio password</label>
      <input
        id="admin-password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        maxLength={500}
      />
      <button className="button primary full-width" disabled={busy}>
        {busy ? "Signing in…" : "Enter the studio"}
        <ArrowRight size={15} />
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
