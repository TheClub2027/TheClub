import { entitlementChange, verifyStripeSignature, type StripeEvent } from "@/lib/billing";
import { billingConfigured, recordPurchase, liveBilling } from "@/lib/billing-server";

export async function POST(request: Request) {
  if (!billingConfigured()) return new Response("Unavailable", { status: 503 });
  const raw = await request.text();
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET!))
    return new Response("Invalid signature", { status: 400 });
  let event: StripeEvent;
  try { event = JSON.parse(raw) as StripeEvent; } catch { return new Response("Invalid event", { status: 400 }); }
  const change = entitlementChange(event, liveBilling());
  if (change) {
    try { await recordPurchase(change); } catch { return new Response("Storage unavailable", { status: 503 }); }
  }
  return new Response("OK");
}
