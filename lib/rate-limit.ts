import "server-only";
import { db } from "./db";
import { hash } from "./security";
export async function rateLimit(
  request: Request,
  action: string,
  limit: number,
  seconds: number,
) {
  const ip =
    (process.env.VERCEL
      ? request.headers.get("x-vercel-forwarded-for")
      : request.headers.get("x-forwarded-for")
    )
      ?.split(",")[0]
      ?.trim() || "local";
  const { data, error } = await db().rpc("consume_rate_limit", {
    p_key: hash(`${action}:${ip}`),
    p_limit: limit,
    p_seconds: seconds,
  });
  if (error) throw new Error("Rate limiter unavailable");
  return data === true;
}
