import { billingConfigured, billingUser, getEntitlements, purchasesRequired } from "@/lib/billing-server";

export async function GET(request: Request) {
  if (!purchasesRequired()) return Response.json({ enabled: false, products: [] }, { headers: { "Cache-Control": "no-store" } });
  if (!billingConfigured()) return purchasesRequired()
    ? Response.json({ error: "Purchase access is not configured." }, { status: 503 })
    : Response.json({ enabled: false, products: [] }, { headers: { "Cache-Control": "no-store" } });
  const user = await billingUser(request).catch(() => null);
  if (!user) return Response.json({ enabled: true, products: [] }, { headers: { "Cache-Control": "no-store" } });
  try {
    return Response.json({ enabled: true, products: await getEntitlements(user) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Access check unavailable." }, { status: 503 }); }
}
