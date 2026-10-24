import "server-only";
import { createClient } from "@supabase/supabase-js";
export function db() {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY)
    throw new Error("Storage is not configured");
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export const BUCKET = "portrait-files";
export type Order = {
  id: string;
  created_at: string;
  product: "digital" | "canvas";
  style: string;
  pet_name: string;
  instructions: string;
  email: string;
  shipping: {
    name: string;
    line1: string;
    line2?: string;
    city: string;
    region: string;
    postalCode: string;
    country: string;
  } | null;
  status:
    "pending" | "paid" | "in_progress" | "completed" | "shipped" | "expired";
  amount_cents: number;
  shipping_cents: number;
  photo_path: string;
  photo_deleted_at: string | null;
  payment_id: string | null;
  payment_nonce: string;
  plan_id: string;
  checkout_id: string | null;
  access_hash: string;
  artwork_path: string | null;
  artwork_url: string | null;
  tracking: string | null;
};
