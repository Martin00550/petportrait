import { z } from "zod";
export const shippingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  line1: z.string().trim().min(3).max(150),
  line2: z.string().trim().max(150).default(""),
  city: z.string().trim().min(2).max(100),
  region: z.string().trim().min(2).max(100),
  postalCode: z.string().regex(/^\d{5}(-\d{4})?$/, "Enter a valid US ZIP code"),
  country: z.literal("US"),
});
export const orderSchema = z
  .object({
    product: z.enum(["digital", "canvas"]),
    style: z.enum(["watercolor", "royal", "cartoon"]),
    petName: z.string().trim().max(60).default(""),
    instructions: z.string().trim().max(1500).default(""),
    email: z.email().max(254),
    consent: z.literal(true),
    website: z.literal("").default(""),
    startedAt: z.number().int().positive(),
    shipping: shippingSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.product === "canvas" && !v.shipping)
      ctx.addIssue({
        code: "custom",
        path: ["shipping"],
        message: "A shipping address is required",
      });
  });
export type OrderInput = z.infer<typeof orderSchema>;
export const adminUpdateSchema = z.object({
  status: z.enum(["paid", "in_progress", "completed", "shipped"]),
  tracking: z.string().trim().max(200).default(""),
  artworkUrl: z
    .union([
      z.literal(""),
      z.url().refine((v) => v.startsWith("https://"), "Use an HTTPS link"),
    ])
    .default(""),
});
