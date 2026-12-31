import "server-only";
import type { EntitlementChange } from "./billing";
import { getTraderDetails, legalSalesReady, LEGAL_VERSION } from "./legal-policy";
import { requiresPurchaseVerification } from "./purchase-policy";

export function billingConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET
    && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
    && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.CLUB_PUBLIC_ORIGIN);
}

export function purchasesRequired() {
  return requiresPurchaseVerification(process.env, billingConfigured());
}

export function liveBilling() {
  return /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "");
}

export function legalDeliveryReady() {
  return legalSalesReady() && Boolean(process.env.CLUB_TRANSACTIONAL_EMAIL_KEY && process.env.CLUB_TRANSACTIONAL_EMAIL_FROM);
}

/** Send a durable contract confirmation. Stripe retries the webhook if delivery fails. */
export async function sendPurchaseConfirmation(email: string, change: EntitlementChange) {
  if (!legalDeliveryReady()) throw new Error("Confirmation email is not configured.");
  const trader = getTraderDetails();
  const origin = process.env.CLUB_PUBLIC_ORIGIN!;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.CLUB_TRANSACTIONAL_EMAIL_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `club-confirm-${change.paymentId}` },
    body: JSON.stringify({ from: process.env.CLUB_TRANSACTIONAL_EMAIL_FROM, to: [email], subject: "Your The Club purchase confirmation",
      text: `Your contract with ${trader.name}\n${trader.address}\n${trader.email}${trader.vat ? `\nVAT ${trader.vat}` : ""}\n\nProduct: ${change.product === "full" ? "The Club Full Game" : "The Club Editor"}\nTotal paid: ${change.product === "full" ? "£9.99" : "£4.99"} (one-time purchase)\nPayment reference: ${change.paymentId}\n\nYou requested immediate digital supply and acknowledged that your 14-day change-of-mind cancellation right ends when supply begins. Your statutory rights for faulty or misdescribed content remain. Digital content must be of satisfactory quality, fit for purpose and as described. Remedies may include repair, replacement or a price reduction where the law provides.\n\nAccess is linked to your purchasing account. Keep sign-in details secure. Local saves depend on browser storage; export backups before clearing it. Cloud saves require a connected account and available service.\n\nTerms of Sale (${LEGAL_VERSION}): ${origin}/legal/terms\nRefunds and Cancellation: ${origin}/legal/refunds\nPrivacy Notice: ${origin}/legal/privacy\n\nFor help or cancellation requests contact ${trader.email}.` }),
  });
  if (!response.ok) throw new Error("Confirmation email could not be sent.");
}

export async function billingUser(request: Request): Promise<string | null> {
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return null;
  const response = await fetch(url + "/auth/v1/user", { headers: { apikey: key, Authorization: "Bearer " + token }, cache: "no-store" });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string };
  return user.id ?? null;
}

async function serviceRequest(path: string, init: RequestInit = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const response = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/rest/v1/" + path, {
    ...init, cache: "no-store", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", ...init.headers },
  });
  if (!response.ok) throw new Error("Billing storage unavailable");
  return response;
}

export async function consumeHelpRequest(userId: string): Promise<boolean> {
  const response = await serviceRequest("rpc/consume_club_help_request", {
    method: "POST", body: JSON.stringify({ p_user: userId }),
  });
  return (await response.json()) === true;
}

export async function recordPurchase(change: EntitlementChange) {
  await serviceRequest("rpc/record_club_purchase", { method: "POST", body: JSON.stringify({
    p_event: change.eventId, p_payment: change.paymentId, p_user: change.userId, p_product: change.product, p_active: change.active, p_live: liveBilling(),
  }) });
}

export async function recordPurchaseWindow(paymentId: string, created: number, version: string) {
  if (!Number.isFinite(created) || created <= 0) return;
  await serviceRequest("club_purchases?payment_id=eq." + encodeURIComponent(paymentId) + "&purchased_at=is.null", {
    method: "PATCH", body: JSON.stringify({ purchased_at: new Date(created * 1000).toISOString(), consent_version: version }),
  });
}

export async function getPurchaseWindows(userId: string) {
  const response = await serviceRequest("club_purchases?select=payment_id,product,purchased_at,consent_version,refunded&live=eq." + liveBilling() + "&user_id=eq." + encodeURIComponent(userId) + "&order=purchased_at.desc.nullslast");
  return await response.json() as { payment_id: string; product: string; purchased_at: string | null; consent_version: string | null; refunded: boolean }[];
}

export async function getEntitlements(userId: string): Promise<string[]> {
  const response = await serviceRequest("club_purchases?select=product&refunded=eq.false&live=eq." + liveBilling() + "&user_id=eq." + encodeURIComponent(userId));
  return [...new Set((await response.json() as { product: string }[]).map(row => row.product))];
}

export async function updateAccountSessionLease(userId: string, sessionId: string, action: "claim" | "renew", takeover: boolean) {
  const response = await serviceRequest("rpc/claim_club_account_session", {
    method: "POST", body: JSON.stringify({ p_user: userId, p_session: sessionId, p_action: action, p_takeover: takeover }),
  });
  return (await response.json()) === true;
}

/** Release only this session's lease; a newer takeover must remain intact. */
export async function releaseAccountSessionLease(userId: string, sessionId: string) {
  await serviceRequest("club_account_session_leases?user_id=eq." + encodeURIComponent(userId)
    + "&session_id=eq." + encodeURIComponent(sessionId), { method: "DELETE" });
}
