import { randomBytes, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { acceptedTypes, getCatalog, MAX_FILE_SIZE } from "@/lib/catalog";
import { orderSchema } from "@/lib/validation";
import { BUCKET, db } from "@/lib/db";
import { hash, sameOrigin } from "@/lib/security";
import { rateLimit } from "@/lib/rate-limit";
import { whop } from "@/lib/whop";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403 },
    );
  const catalog = getCatalog();
  if (!catalog.live)
    return NextResponse.json(
      {
        error: "The studio isn’t taking orders yet. No payment has been taken.",
      },
      { status: 503 },
    );
  if (Number(request.headers.get("content-length")) > MAX_FILE_SIZE + 100000)
    return NextResponse.json(
      { error: "Your photo must be smaller than 4 MB." },
      { status: 413 },
    );
  let orderId: string | undefined;
  let photoPath: string | undefined;
  let checkoutId: string | undefined;
  try {
    if (!(await rateLimit(request, "order", 8, 3600)))
      return NextResponse.json(
        { error: "Too many attempts. Please try again in an hour." },
        { status: 429 },
      );
    const form = await request.formData();
    const raw = form.get("details");
    if (typeof raw !== "string" || raw.length > 12000)
      return NextResponse.json(
        { error: "Invalid order details." },
        { status: 400 },
      );
    const parsed = orderSchema.safeParse(JSON.parse(raw));
    if (!parsed.success)
      return NextResponse.json(
        {
          error:
            "Please check your email, photo permission, and delivery details.",
        },
        { status: 400 },
      );
    const input = parsed.data;
    if (Date.now() - input.startedAt < 1500 || input.startedAt > Date.now())
      return NextResponse.json(
        {
          error: "Please take a moment to check your details, then try again.",
        },
        { status: 400 },
      );
    if (input.product === "canvas" && !catalog.canvasEnabled)
      return NextResponse.json(
        {
          error:
            "Canvas orders are coming soon. Please choose a digital portrait.",
        },
        { status: 409 },
      );
    const photo = form.get("photo");
    if (
      !(photo instanceof File) ||
      !photo.size ||
      photo.size > MAX_FILE_SIZE ||
      !acceptedTypes.includes(photo.type)
    )
      return NextResponse.json(
        { error: "Choose a JPG, PNG, or WebP photo up to 4 MB." },
        { status: 400 },
      );
    const buffer = Buffer.from(await photo.arrayBuffer());
    let normalized: Buffer;
    try {
      const metadata = await sharp(buffer, {
        limitInputPixels: 40000000,
      }).metadata();
      if (
        !metadata.width ||
        !metadata.height ||
        metadata.width < 200 ||
        metadata.height < 200 ||
        !["jpeg", "png", "webp"].includes(metadata.format || "") ||
        (metadata.pages || 1) > 1
      )
        throw new Error("Invalid photo");
      normalized = await sharp(buffer, { limitInputPixels: 40000000 })
        .rotate()
        .resize({
          width: 6000,
          height: 6000,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: 94 })
        .toBuffer();
    } catch {
      return NextResponse.json(
        {
          error:
            "We couldn’t read this photo. Please upload a still JPG, PNG, or WebP at least 200 × 200 pixels.",
        },
        { status: 400 },
      );
    }
    orderId = randomUUID();
    photoPath = `${orderId}/original.jpg`;
    const token = randomBytes(32).toString("hex");
    const nonce = randomBytes(32).toString("hex");
    const planId =
      input.product === "digital"
        ? process.env.WHOP_DIGITAL_PLAN_ID!
        : process.env.WHOP_CANVAS_PLAN_ID!;
    const shippingCents = input.product === "canvas" ? catalog.shipping : 0;
    const { error: insertError } = await db()
      .from("orders")
      .insert({
        id: orderId,
        product: input.product,
        style: input.style,
        pet_name: input.petName,
        instructions: input.instructions,
        email: input.email,
        shipping: input.product === "canvas" ? input.shipping : null,
        amount_cents: catalog[input.product] + shippingCents,
        shipping_cents: shippingCents,
        photo_path: photoPath,
        access_hash: hash(token),
        payment_nonce: nonce,
        plan_id: planId,
      });
    if (insertError) throw new Error("Order save failed");
    const { error: uploadError } = await db()
      .storage.from(BUCKET)
      .upload(photoPath, normalized, {
        contentType: "image/jpeg",
        upsert: false,
      });
    if (uploadError) throw new Error("Photo upload failed");
    const configuration = await whop().checkoutConfigurations.create(
      {
        account_id: process.env.WHOP_ACCOUNT_ID,
        plan_id: planId,
        metadata: { order_id: orderId, order_nonce: nonce },
        redirect_url: `${process.env.SITE_URL}/thank-you?order=${orderId}`,
      },
      { idempotencyKey: orderId },
    );
    checkoutId = configuration.id;
    // Fail closed if the configured Whop plan differs from the displayed price.
    if (
      !configuration.plan ||
      configuration.plan.id !== planId ||
      configuration.plan.plan_type !== "one_time" ||
      configuration.plan.currency !== "usd" ||
      Math.round(configuration.plan.initial_price * 100) !==
        catalog[input.product] + shippingCents ||
      configuration.account_id !== process.env.WHOP_ACCOUNT_ID
    )
      throw new Error("Payment plan configuration mismatch");
    const { error: linkError } = await db()
      .from("orders")
      .update({ checkout_id: configuration.id })
      .eq("id", orderId);
    if (linkError) throw new Error("Checkout save failed");
    const response = NextResponse.json({
      id: orderId,
      sessionId: configuration.id,
    });
    response.cookies.set(`portrait_order_${orderId}`, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 86400,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    // No checkout ID reaches the customer unless its association has been persisted.
    // If revocation fails, retain the row and file for reconciliation/cleanup.
    let revoked = !checkoutId;
    if (checkoutId) {
      try {
        await whop().checkoutConfigurations.delete({ id: checkoutId });
        revoked = true;
      } catch {
        revoked = false;
      }
    }
    if (orderId && checkoutId) {
      // Keep the identifier discoverable even if the first association write failed.
      await db()
        .from("orders")
        .update({
          checkout_id: checkoutId,
          checkout_revoked_at: revoked ? new Date().toISOString() : null,
        })
        .eq("id", orderId)
        .eq("status", "pending");
    }
    // Preserve the pending record and private file for the scheduled reconciliation.
    // A provider timeout can happen after creation; deleting the row here would lose that association.
    console.error("Order preparation failed", { orderId });
    return NextResponse.json(
      {
        error:
          "We couldn’t prepare your order. No payment has been taken. Please try again or contact the studio.",
      },
      { status: 502 },
    );
  }
}
