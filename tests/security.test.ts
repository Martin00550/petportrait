import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { Webhook } from "standardwebhooks";
import {
  signSession,
  verifySession,
  safeEqual,
  sameOrigin,
} from "../lib/security";
import { orderSchema } from "../lib/validation";
import { decimalToCents, matchesPayment, paymentSchema } from "../lib/payments";
const id = "a18f3b8e-679a-4e72-b52a-87ebdc0f608d";
const nonce = "a".repeat(64);
test("admin sessions reject tampering, expiration, and weak signing secrets", () => {
  const secret = randomBytes(32).toString("hex");
  const now = Date.now();
  const session = signSession(secret, now + 10000);
  assert.equal(verifySession(session, secret, now), true);
  assert.equal(verifySession(session + "bad", secret, now), false);
  assert.equal(verifySession(session, secret, now + 20000), false);
  assert.equal(verifySession(session, "weak", now), false);
  assert.equal(
    verifySession(signSession(secret, now + 9 * 3600000), secret, now),
    false,
  );
  assert.equal(safeEqual("short", "a long string"), false);
});
test("mutation requests require same-origin, including when Origin is missing", () => {
  const old = process.env.SITE_URL;
  process.env.SITE_URL = "https://example.com";
  assert.equal(
    sameOrigin(
      new Request("https://example.com/api/orders", {
        headers: { origin: "https://evil.test" },
      }),
    ),
    false,
  );
  assert.equal(
    sameOrigin(new Request("https://example.com/api/orders")),
    false,
  );
  assert.equal(
    sameOrigin(
      new Request("https://example.com/api/orders", {
        headers: { origin: "https://example.com" },
      }),
    ),
    true,
  );
  if (old === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = old;
});
test("canvas requires independent shipping; consent, email, honeypot and styles are validated", () => {
  const base = {
    product: "digital",
    style: "watercolor",
    email: "pet@example.com",
    consent: true,
    website: "",
    startedAt: Date.now(),
  };
  assert.equal(orderSchema.safeParse(base).success, true);
  assert.equal(
    orderSchema.safeParse({ ...base, product: "canvas" }).success,
    false,
  );
  const physical = {
    ...base,
    product: "canvas",
    shipping: {
      name: "Pet Owner",
      line1: "123 Oak St",
      city: "Austin",
      region: "TX",
      postalCode: "78701",
      country: "US",
    },
  };
  assert.equal(orderSchema.safeParse(physical).success, true);
  for (const change of [
    { consent: false },
    { email: "invalid" },
    { website: "spam" },
    { style: "unsupported" },
    { instructions: "x".repeat(1501) },
  ])
    assert.equal(orderSchema.safeParse({ ...base, ...change }).success, false);
  assert.equal(
    orderSchema.safeParse({
      ...physical,
      shipping: { ...physical.shipping, country: "GB" },
    }).success,
    false,
  );
});
test("payment must be paid and match account, order nonce, plan, USD, and exact expected price", () => {
  const payment = paymentSchema.parse({
    id: "pay_test",
    account_id: "biz_ours",
    plan_id: "plan_digital",
    status: "paid",
    currency: "usd",
    metadata: { order_id: id, order_nonce: nonce },
    subtotal: { amount: "24.99", currency: "usd" },
    total: { amount: "26.99", currency: "usd" },
  });
  const order = {
    id,
    plan_id: "plan_digital",
    payment_nonce: nonce,
    amount_cents: 2499,
  };
  assert.equal(matchesPayment(payment, order, "biz_ours"), true);
  assert.equal(matchesPayment(payment, order, "biz_other"), false);
  assert.equal(
    matchesPayment(
      { ...payment, refunded_amount: { amount: "24.99", currency: "usd" } },
      order,
      "biz_ours",
    ),
    false,
  );
  assert.equal(
    matchesPayment(payment, { ...order, plan_id: "plan_canvas" }, "biz_ours"),
    false,
  );
  assert.equal(
    matchesPayment(
      payment,
      { ...order, payment_nonce: "b".repeat(64) },
      "biz_ours",
    ),
    false,
  );
  assert.equal(
    matchesPayment(payment, { ...order, amount_cents: 5999 }, "biz_ours"),
    false,
  );
  assert.equal(
    paymentSchema.safeParse({ ...payment, status: "pending" }).success,
    false,
  );
  assert.equal(
    paymentSchema.safeParse({ ...payment, currency: "eur" }).success,
    false,
  );
  assert.equal(decimalToCents("59.99"), 5999);
  assert.equal(decimalToCents("24.9"), 2490);
  assert.throws(() => decimalToCents("24.999"));
  assert.throws(() => decimalToCents("-1"));
});
test("webhook verification checks the raw payload signature and rejects replayed timestamps", () => {
  const secret = randomBytes(32).toString("base64");
  const webhook = new Webhook(secret);
  const now = new Date();
  const payload = JSON.stringify({
    id: "evt_1",
    type: "payment.succeeded",
    data: { id: "pay_test" },
  });
  const headers = {
    "webhook-id": "msg_1",
    "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
    "webhook-signature": webhook.sign("msg_1", now, payload),
  };
  assert.deepEqual(webhook.verify(payload, headers), JSON.parse(payload));
  assert.throws(() => webhook.verify(payload + " ", headers));
  const old = new Date(now.getTime() - 600000);
  const oldHeaders = {
    ...headers,
    "webhook-timestamp": String(Math.floor(old.getTime() / 1000)),
    "webhook-signature": webhook.sign("msg_1", old, payload),
  };
  assert.throws(() => webhook.verify(payload, oldHeaders));
});
