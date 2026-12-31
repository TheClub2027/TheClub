import { entitlementChange, refundPaymentIntent, withRefundIntentMetadata, verifyStripeSignature, type StripeEvent } from "@/lib/billing";
import { billingConfigured, recordPurchase, recordPurchaseWindow, liveBilling, sendPurchaseConfirmation } from "@/lib/billing-server";

export async function POST(request: Request) {
  if (!billingConfigured()) return new Response("Unavailable", { status: 503 });
  const raw = await request.text();
  if (!verifyStripeSignature(raw, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET!))
    return new Response("Invalid signature", { status: 400 });
  let event: StripeEvent;
  try { event = JSON.parse(raw) as StripeEvent; } catch { return new Response("Invalid event", { status: 400 }); }
  const refundIntent = refundPaymentIntent(event, liveBilling());
  if (refundIntent) {
    // Checkout metadata does not automatically propagate to a Charge. The
    // PaymentIntent carries the server-assigned purchase identity.
    const response = await fetch("https://api.stripe.com/v1/payment_intents/" + encodeURIComponent(refundIntent), {
      headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY }, cache: "no-store",
    }).catch(() => null);
    if (!response?.ok) return new Response("Payment lookup unavailable", { status: 503 });
    const intent = await response.json().catch(() => null) as { id?: string; metadata?: Record<string, string> } | null;
    if (intent?.id !== refundIntent) return new Response("Payment lookup invalid", { status: 503 });
    event = withRefundIntentMetadata(event, intent.metadata);
  }
  const change = entitlementChange(event, liveBilling());
  if (change) {
    try { await recordPurchase(change); } catch { return new Response("Storage unavailable", { status: 503 }); }
    if (change.active && event.created && event.data?.object?.metadata?.legal_version) {
      try { await recordPurchaseWindow(change.paymentId, event.created, event.data.object.metadata.legal_version); }
      catch { return new Response("Purchase window unavailable", { status: 503 }); }
    }
    if (change.active && event.data?.object?.metadata?.legal_version) {
      const email = event.data?.object?.customer_details?.email;
      if (!email) return new Response("Confirmation details missing", { status: 503 });
      try { await sendPurchaseConfirmation(email, change); } catch { return new Response("Confirmation unavailable", { status: 503 }); }
    }
  }
  return new Response("OK");
}
