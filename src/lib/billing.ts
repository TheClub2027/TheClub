import { createHmac, timingSafeEqual } from "node:crypto";

export type Product = "editor" | "full";
export const PRODUCTS = {
  editor: { name: "The Club In-Game Editor", amount: 499 },
  full: { name: "The Club Full Game", amount: 999 },
} as const;

export function isProduct(value: unknown): value is Product {
  return value === "editor" || value === "full";
}

/** Stripe signs the exact request body with the endpoint signing secret. */
export function verifyStripeSignature(body: string, header: string | null, secret: string, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = header.split(",").map(part => part.split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(timestamp + "." + body).digest();
  return parts.some(([key, value]) => {
    if (key !== "v1" || !value || !/^[a-f0-9]{64}$/i.test(value)) return false;
    return timingSafeEqual(expected, Buffer.from(value, "hex"));
  });
}

type StripeObject = {
  id?: string; object?: string; payment_status?: string; amount_total?: number; currency?: string;
  amount?: number; amount_refunded?: number; payment_intent?: string;
  metadata?: Record<string, string>;
  customer_details?: { email?: string | null };
};
export type StripeEvent = { id?: string; type?: string; livemode?: boolean; created?: number; data?: { object?: StripeObject } };
export type EntitlementChange = { eventId: string; paymentId: string; userId: string; product: Product; active: boolean };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Charge metadata is independent of PaymentIntent metadata. */
export function refundPaymentIntent(event: StripeEvent, live: boolean): string | null {
  if (!event || typeof event !== "object") return null;
  const charge = event.data?.object;
  if (event.type !== "charge.refunded" || event.livemode !== live || !event.id?.startsWith("evt_")
    || charge?.object !== "charge" || charge.currency !== "gbp" || !charge.payment_intent?.startsWith("pi_")
    || !charge.amount || charge.amount_refunded !== charge.amount) return null;
  return charge.payment_intent;
}

export function withRefundIntentMetadata(event: StripeEvent, metadata: Record<string, string> | undefined): StripeEvent {
  if (!event.data?.object) return event;
  return { ...event, data: { object: { ...event.data.object, metadata } } };
}

/** Only fully paid, correctly priced sessions or fully refunded charges change access. */
export function entitlementChange(event: StripeEvent, live: boolean): EntitlementChange | null {
  if (!event || typeof event !== "object") return null;
  const obj = event.data?.object;
  if (!event.id?.startsWith("evt_") || event.livemode !== live || !obj) return null;
  const userId = obj.metadata?.user_id, product = obj.metadata?.product;
  if (!userId || !uuid.test(userId) || !isProduct(product)) return null;
  if ((event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded")
    && obj.object === "checkout.session" && obj.payment_status === "paid" && obj.currency === "gbp"
    && obj.amount_total === PRODUCTS[product].amount && obj.payment_intent?.startsWith("pi_")) {
    return { eventId: event.id, paymentId: obj.payment_intent, userId, product, active: true };
  }
  if (event.type === "charge.refunded" && obj.object === "charge" && obj.currency === "gbp"
    && obj.amount === PRODUCTS[product].amount && obj.amount_refunded === obj.amount && obj.payment_intent?.startsWith("pi_")) {
    return { eventId: event.id, paymentId: obj.payment_intent, userId, product, active: false };
  }
  return null;
}
