import { billingUser, getPurchaseWindows } from "@/lib/billing-server";
import { cancellationWindow } from "@/lib/refund-window";

export async function GET(request: Request) {
  const user = await billingUser(request).catch(() => null);
  if (!user) return Response.json({ error: "Sign in to view purchases." }, { status: 401 });
  try {
    const rows = await getPurchaseWindows(user);
    return Response.json({ purchases: rows.map(row => ({ reference: row.payment_id, product: row.product, purchasedAt: row.purchased_at,
      refunded: row.refunded, window: cancellationWindow(row.purchased_at), consentRecorded: Boolean(row.consent_version) })) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Purchase information unavailable." }, { status: 503 }); }
}
