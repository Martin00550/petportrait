import { NextResponse } from "next/server";
import { safeEqual, sameOrigin, signSession } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 },
    );
  if (
    !process.env.ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD.length < 16 ||
    !process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET.length < 32 ||
    !process.env.SUPABASE_URL
  )
    return NextResponse.json(
      { error: "Admin access has not been configured. See the setup guide." },
      { status: 503 },
    );
  try {
    if (!(await rateLimit(request, "admin-login", 10, 900)))
      return NextResponse.json(
        { error: "Too many attempts. Please wait 15 minutes." },
        { status: 429 },
      );
    const body = await request.json();
    if (
      typeof body.password !== "string" ||
      body.password.length > 500 ||
      !safeEqual(body.password, process.env.ADMIN_PASSWORD)
    )
      return NextResponse.json(
        { error: "Incorrect password." },
        { status: 401 },
      );
    const response = NextResponse.json({ ok: true });
    response.cookies.set(
      "portrait_admin",
      signSession(
        process.env.ADMIN_SESSION_SECRET,
        Date.now() + 8 * 60 * 60 * 1000,
      ),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 8 * 60 * 60,
      },
    );
    return response;
  } catch {
    return NextResponse.json(
      { error: "Login is temporarily unavailable." },
      { status: 503 },
    );
  }
}
