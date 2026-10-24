export type Product = "digital" | "canvas";
export type PortraitStyle = "watercolor" | "royal" | "cartoon";
export const styles = [
  {
    id: "watercolor" as const,
    name: "Watercolor",
    description: "Soft, soulful & timeless",
  },
  {
    id: "royal" as const,
    name: "Royal Portrait",
    description: "A very noble companion",
  },
  {
    id: "cartoon" as const,
    name: "Cartoon",
    description: "Big personality, playful art",
  },
];
export const MAX_FILE_SIZE = 4 * 1024 * 1024;
export const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];
export const money = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );
export function cents(value: string | undefined, fallback: number) {
  const parsed = value === undefined || value === "" ? fallback : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > 1000000)
    throw new Error("Invalid price configuration");
  return parsed;
}
export function getCatalog() {
  return {
    digital: cents(process.env.DIGITAL_PRICE_CENTS, 2499),
    canvas: cents(process.env.CANVAS_PRICE_CENTS, 5999),
    shipping: cents(process.env.SHIPPING_PRICE_CENTS, 0),
    canvasSize: process.env.CANVAS_SIZE || "12 × 16 in",
    digitalDelivery: process.env.DIGITAL_DELIVERY || "3–5 business days",
    canvasDelivery:
      process.env.CANVAS_DELIVERY ||
      "7–14 business days after artwork approval",
    shippingPolicy:
      process.env.SHIPPING_POLICY ||
      "US shipping included. Canvas delivery is available within the United States.",
    supportEmail: process.env.SUPPORT_EMAIL || "",
    sellerName: process.env.SELLER_NAME || "Pet & Palette",
    live:
      process.env.STORE_LIVE === "true" &&
      !!process.env.SUPABASE_URL &&
      !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !!process.env.WHOP_API_KEY &&
      !!process.env.WHOP_ACCOUNT_ID &&
      !!process.env.WHOP_DIGITAL_PLAN_ID &&
      !!process.env.WHOP_WEBHOOK_SECRET &&
      !!process.env.SUPPORT_EMAIL &&
      !!process.env.SELLER_NAME &&
      !!process.env.SITE_URL &&
      (process.env.ADMIN_PASSWORD?.length || 0) >= 16 &&
      (process.env.ADMIN_SESSION_SECRET?.length || 0) >= 32 &&
      !!process.env.CRON_SECRET,
    canvasEnabled:
      process.env.CANVAS_SALES_ENABLED === "true" &&
      !!process.env.WHOP_CANVAS_PLAN_ID,
  };
}
export type Catalog = ReturnType<typeof getCatalog>;
