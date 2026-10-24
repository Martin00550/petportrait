import "server-only";
import { WhopClient } from "@whop/sdk";
export const WHOP_API_VERSION = "2026-10-24";
export function whop() {
  if (!process.env.WHOP_API_KEY) throw new Error("Payments are not configured");
  return new WhopClient({
    token: process.env.WHOP_API_KEY,
    apiVersionDate: WHOP_API_VERSION,
  });
}
