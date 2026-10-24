import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { isAdmin } from "@/lib/auth";
import { sameOrigin } from "@/lib/security";
import { adminUpdateSchema } from "@/lib/validation";
import { db, BUCKET } from "@/lib/db";
import { MAX_FILE_SIZE } from "@/lib/catalog";
export const runtime = "nodejs";
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!sameOrigin(request) || !(await isAdmin()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id))
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  let newPath: string | undefined;
  try {
    const { data: order, error } = await db()
      .from("orders")
      .select("product,artwork_path,artwork_url")
      .eq("id", id)
      .not("payment_id", "is", null)
      .single();
    if (error || !order)
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    if (Number(request.headers.get("content-length")) > MAX_FILE_SIZE + 100000)
      return NextResponse.json(
        { error: "Artwork must be smaller than 4 MB." },
        { status: 413 },
      );
    const form = await request.formData();
    const parsed = adminUpdateSchema.safeParse({
      status: form.get("status"),
      tracking: form.get("tracking") || "",
      artworkUrl: form.get("artworkUrl") || "",
    });
    if (!parsed.success)
      return NextResponse.json(
        { error: "Check the status, tracking number, and HTTPS artwork link." },
        { status: 400 },
      );
    if (order.product === "digital" && parsed.data.status === "shipped")
      return NextResponse.json(
        { error: "Digital portraits cannot be shipped." },
        { status: 400 },
      );
    if (parsed.data.status === "shipped" && !parsed.data.tracking)
      return NextResponse.json(
        { error: "Add the tracking number before marking as shipped." },
        { status: 400 },
      );
    const file = form.get("artwork");
    let artworkPath = order.artwork_path;
    let artworkUrl = parsed.data.artworkUrl || null;
    if (file instanceof File && file.size) {
      if (file.size > MAX_FILE_SIZE)
        return NextResponse.json(
          {
            error:
              "Finished artwork must be up to 4 MB. Use a private link for larger print-ready files.",
          },
          { status: 400 },
        );
      const buffer = Buffer.from(await file.arrayBuffer());
      let contentType: string;
      let extension: string;
      if (
        file.type === "application/pdf" &&
        buffer.subarray(0, 5).toString() === "%PDF-"
      ) {
        contentType = "application/pdf";
        extension = "pdf";
      } else {
        const info = await sharp(buffer, {
          limitInputPixels: 100000000,
        }).metadata();
        if (!["jpeg", "png", "webp"].includes(info.format || ""))
          throw new Error("Unsupported artwork");
        contentType = `image/${info.format}`;
        extension = info.format!;
      }
      newPath = `${id}/finished-${randomUUID()}.${extension}`;
      const { error: uploadError } = await db()
        .storage.from(BUCKET)
        .upload(newPath, buffer, { contentType });
      if (uploadError) throw uploadError;
      artworkPath = newPath;
      artworkUrl = null;
    }
    if (
      ["completed", "shipped"].includes(parsed.data.status) &&
      !artworkPath &&
      !artworkUrl
    )
      return NextResponse.json(
        { error: "Add finished artwork before completing the order." },
        { status: 400 },
      );
    const { error: updateError } = await db()
      .from("orders")
      .update({
        status: parsed.data.status,
        tracking: parsed.data.tracking || null,
        artwork_path: artworkPath,
        artwork_url: artworkUrl,
      })
      .eq("id", id)
      .not("payment_id", "is", null);
    if (updateError) throw updateError;
    if (newPath && order.artwork_path)
      await db().storage.from(BUCKET).remove([order.artwork_path]);
    return NextResponse.json({ ok: true });
  } catch {
    if (newPath) await db().storage.from(BUCKET).remove([newPath]);
    return NextResponse.json(
      { error: "Couldn’t save the update. Check the file and try again." },
      { status: 400 },
    );
  }
}
