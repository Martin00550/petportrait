import { z } from "zod";
export const paymentSchema = z.object({
  id: z.string().startsWith("pay_"),
  account_id: z.string(),
  plan_id: z.string(),
  status: z.literal("paid"),
  currency: z.literal("usd"),
  metadata: z.object({ order_id: z.uuid(), order_nonce: z.string().min(32) }),
  subtotal: z.object({ amount: z.string(), currency: z.literal("usd") }),
  total: z.object({ amount: z.string(), currency: z.literal("usd") }),
  refunded_amount: z
    .object({ amount: z.string(), currency: z.literal("usd") })
    .nullable()
    .optional(),
});
export function decimalToCents(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error("Invalid payment amount");
  const [whole, fraction = ""] = value.split(".");
  const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(result)) throw new Error("Invalid payment amount");
  return result;
}
export function matchesPayment(
  payment: z.infer<typeof paymentSchema>,
  order: {
    id: string;
    plan_id: string;
    payment_nonce: string;
    amount_cents: number;
  },
  accountId: string,
) {
  if (
    payment.refunded_amount &&
    decimalToCents(payment.refunded_amount.amount) !== 0
  )
    return false;
  return (
    payment.account_id === accountId &&
    payment.plan_id === order.plan_id &&
    payment.metadata.order_id === order.id &&
    payment.metadata.order_nonce === order.payment_nonce &&
    decimalToCents(payment.subtotal.amount) === order.amount_cents &&
    decimalToCents(payment.total.amount) >= order.amount_cents
  );
}
