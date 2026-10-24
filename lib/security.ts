import { createHash, createHmac, timingSafeEqual } from "node:crypto";
export const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export const safeEqual = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
export function signSession(secret: string, expires: number) {
  const payload = String(expires);
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("hex")}`;
}
export function verifySession(
  value: string | undefined,
  secret: string | undefined,
  now = Date.now(),
) {
  if (!value || !secret || secret.length < 32) return false;
  const [expires, signature, extra] = value.split(".");
  if (!expires || !signature || extra || !/^\d+$/.test(expires)) return false;
  const expiry = Number(expires);
  if (expiry <= now || expiry > now + 8 * 60 * 60 * 1000) return false;
  return safeEqual(value, signSession(secret, expiry));
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (process.env.SITE_URL)
    return origin === new URL(process.env.SITE_URL).origin;
  if (process.env.NODE_ENV === "production") return false;
  const url = new URL(request.url);
  const port = url.port ? `:${url.port}` : "";
  return [
    url.origin,
    `http://localhost${port}`,
    `http://127.0.0.1${port}`,
  ].includes(origin || "");
}
