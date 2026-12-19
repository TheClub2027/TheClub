import "server-only";
import type { EntitlementChange } from "./billing";

export function billingConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET
    && process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL
    && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.CLUB_PUBLIC_ORIGIN);
}

export function purchasesRequired() {
  return process.env.CLUB_REQUIRE_PURCHASES === "1" || billingConfigured();
}

export function liveBilling() {
  return /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "");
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

export async function recordPurchase(change: EntitlementChange) {
  await serviceRequest("rpc/record_club_purchase", { method: "POST", body: JSON.stringify({
    p_event: change.eventId, p_payment: change.paymentId, p_user: change.userId, p_product: change.product, p_active: change.active, p_live: liveBilling(),
  }) });
}

export async function getEntitlements(userId: string): Promise<string[]> {
  const response = await serviceRequest("club_purchases?select=product&refunded=eq.false&live=eq." + liveBilling() + "&user_id=eq." + encodeURIComponent(userId));
  return [...new Set((await response.json() as { product: string }[]).map(row => row.product))];
}
