import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { entitlementChange, refundPaymentIntent, withRefundIntentMetadata, verifyStripeSignature, type StripeEvent } from "./billing";

test("billing signatures authenticate the exact body and reject old or forged events", () => {
  const body = '{"id":"evt_test"}', secret = "test-secret", timestamp = 1000;
  const signature = createHmac("sha256", secret).update(timestamp + "." + body).digest("hex");
  const header = `t=${timestamp},v1=${signature}`;
  assert.equal(verifyStripeSignature(body, header, secret, timestamp * 1000), true);
  assert.equal(verifyStripeSignature(body + " ", header, secret, timestamp * 1000), false);
  assert.equal(verifyStripeSignature(body, header, secret, (timestamp + 301) * 1000), false);
  assert.equal(verifyStripeSignature(body, "t=1000,v1=bad", secret, timestamp * 1000), false);
});

test("refunds resolve purchase identity from the PaymentIntent when charge metadata is empty", () => {
  const event: StripeEvent = { id: "evt_refund", type: "charge.refunded", livemode: false,
    data: { object: { object: "charge", currency: "gbp", amount: 999, amount_refunded: 999, payment_intent: "pi_paid" } } };
  assert.equal(refundPaymentIntent(event, false), "pi_paid");
  assert.equal(refundPaymentIntent(event, true), null);
  assert.equal(entitlementChange(event, false), null);
  const resolved = withRefundIntentMetadata(event, { user_id: "12345678-1234-1234-1234-123456789abc", product: "full" });
  assert.deepEqual(entitlementChange(resolved, false), { eventId: "evt_refund", paymentId: "pi_paid", userId: "12345678-1234-1234-1234-123456789abc", product: "full", active: false });
  assert.equal(refundPaymentIntent({ ...event, data: { object: { ...event.data!.object!, amount_refunded: 500 } } }, false), null);
});

test("only paid matching purchases and full refunds change access", () => {
  const user = "12345678-1234-1234-1234-123456789abc";
  const object = { object: "checkout.session", payment_status: "paid", amount_total: 999, currency: "gbp",
    payment_intent: "pi_test", metadata: { user_id: user, product: "full" } };
  const event: StripeEvent = { id: "evt_paid", type: "checkout.session.completed", livemode: false, data: { object } };
  assert.equal(entitlementChange(event, false)?.active, true);
  assert.equal(entitlementChange(event, true), null);
  assert.equal(entitlementChange({ ...event, data: { object: { ...object, amount_total: 499 } } }, false), null);
  assert.equal(entitlementChange({ ...event, data: { object: { ...object, payment_status: "unpaid" } } }, false), null);
  const refund = { ...event, type: "charge.refunded", data: { object: { ...object, object: "charge", amount: 999, amount_refunded: 999 } } };
  assert.equal(entitlementChange(refund, false)?.active, false);
  assert.equal(entitlementChange({ ...refund, data: { object: { ...refund.data.object, amount_refunded: 500 } } }, false), null);
});
