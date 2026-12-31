import { billingUser } from "@/lib/billing-server";
import { isRefundReason } from "@/lib/legal-policy";

export async function POST(request: Request) {
  if (!process.env.CLUB_PUBLIC_ORIGIN || request.headers.get("origin") !== process.env.CLUB_PUBLIC_ORIGIN)
    return Response.json({ error: "Invalid origin." }, { status: 403 });
  const user = await billingUser(request).catch(() => null);
  if (!user) return Response.json({ error: "Sign in to submit a request." }, { status: 401 });
  const body = await request.json().catch(() => null) as { kind?: unknown; reason?: unknown; message?: unknown } | null;
  const privacyReasons = ["Access", "Correction", "Erasure", "Restriction", "Portability", "Objection", "Complaint", "Other"];
  if (!body || (body.kind !== "refund" && body.kind !== "privacy" && body.kind !== "support") || typeof body.reason !== "string"
    || !(body.kind === "refund" ? isRefundReason(body.reason) : body.kind === "privacy" ? privacyReasons.includes(body.reason) : ["Technical issue", "Save recovery", "Account", "Gameplay", "Other"].includes(body.reason))
    || typeof body.message !== "string" || body.message.trim().length < 10 || body.message.length > 2000)
    return Response.json({ error: "Check the request details." }, { status: 400 });
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY, url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!key || !url) return Response.json({ error: "Request service unavailable. Please email the trader." }, { status: 503 });
  const reference = crypto.randomUUID();
  const saved = await fetch(url + "/rest/v1/club_legal_requests", { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ id: reference, user_id: user, kind: body.kind, reason: body.reason, message: body.message.trim() }) }).catch(() => null);
  if (!saved?.ok) return Response.json({ error: "Request service unavailable. Please email the trader." }, { status: 503 });
  return Response.json({ reference }, { headers: { "Cache-Control": "no-store" } });
}
