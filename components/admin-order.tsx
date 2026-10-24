"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function AdminOrder({
  order,
}: {
  order: {
    id: string;
    status: string;
    product: string;
    tracking: string;
    artworkUrl: string;
    hasArtwork: boolean;
  };
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="admin-card"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setMessage("");
        try {
          const r = await fetch(`/api/admin/orders/${order.id}`, {
            method: "PATCH",
            body: new FormData(e.currentTarget),
          });
          const body = await r.json();
          if (!r.ok) throw new Error(body.error);
          setMessage(
            "Order updated. Remember to send the customer their artwork manually.",
          );
          router.refresh();
        } catch (err) {
          setMessage(err instanceof Error ? err.message : "Unable to save.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>A little progress.</h2>
      <p className="muted">
        Create the portrait, email the final file, then update its status.
      </p>
      <label>
        Status
        <select name="status" defaultValue={order.status}>
          <option value="paid">Paid</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
          {order.product === "canvas" && (
            <option value="shipped">Shipped</option>
          )}
        </select>
      </label>
      {order.product === "canvas" && (
        <label>
          Gelato / carrier tracking number
          <input
            name="tracking"
            defaultValue={order.tracking}
            maxLength={200}
          />
        </label>
      )}
      <label>
        Finished artwork · private upload
        <input
          type="file"
          name="artwork"
          accept="image/jpeg,image/png,image/webp,application/pdf"
        />
      </label>
      <p className="muted">
        JPG, PNG, WebP, or PDF up to 4 MB.{" "}
        {order.hasArtwork
          ? "A finished file is already saved. A new upload replaces it."
          : ""}
      </p>
      <label>
        Or a finished artwork link
        <input
          type="url"
          name="artworkUrl"
          defaultValue={order.artworkUrl}
          placeholder="https://…"
          maxLength={2000}
        />
      </label>
      <p className="muted">
        Use a private, customer-specific HTTPS link. A new file takes precedence
        over the link.
      </p>
      <button className="button primary full-width" disabled={busy}>
        {busy ? "Saving…" : "Save order"}
      </button>
      {message && (
        <p className="tip-box" role="status" style={{ marginTop: 15 }}>
          {message}
        </p>
      )}
    </form>
  );
}
