import { isProduct, PRODUCTS } from "@/lib/billing";
import { billingConfigured, billingUser, getEntitlements, legalDeliveryReady, purchasesRequired } from "@/lib/billing-server";
import { legalSalesReady, validDigitalConsent, LEGAL_VERSION } from "@/lib/legal-policy";

export async function POST(request: Request) {
  if (!purchasesRequired()) return Response.json({ error: "The game is currently free to access." }, { status: 403 });
  if (!billingConfigured()) return Response.json({ error: "Purchases are not available yet." }, { status: 503 });
  if (!legalSalesReady() || !legalDeliveryReady()) return Response.json({ error: "Trader details and confirmation email must be configured before sales can begin." }, { status: 503 });
  const origin = process.env.CLUB_PUBLIC_ORIGIN!;
  if (request.headers.get("origin") !== origin) return Response.json({ error: "Invalid origin." }, { status: 403 });
  const userId = await billingUser(request).catch(() => null);
  if (!userId) return Response.json({ error: "Sign in to purchase access." }, { status: 401 });
  const body = await request.json().catch(() => null) as { product?: unknown; consent?: unknown } | null;
  if (!isProduct(body?.product)) return Response.json({ error: "Unknown product." }, { status: 400 });
  if (!validDigitalConsent(body?.consent)) return Response.json({ error: "Please acknowledge immediate digital supply and cancellation rights." }, { status: 400 });
  const product = body.product, item = PRODUCTS[product];
  const owned = await getEntitlements(userId).catch(() => null);
  if (!owned) return Response.json({ error: "Access check unavailable." }, { status: 503 });
  if (owned.includes(product)) return Response.json({ error: "You already own this access." }, { status: 409 });
  const form = new URLSearchParams({
    ui_mode: "form", billing_address_collection: "auto",
    "phone_number_collection[enabled]": "false", "automatic_tax[enabled]": "false", submit_type: "auto",
    "name_collection[individual][enabled]": "true", "name_collection[individual][optional]": "true",
    "name_collection[business][enabled]": "true", "name_collection[business][optional]": "true",
    integration_identifier: "custom_embedded_web_0001",
    mode: "payment", "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "gbp",
    "line_items[0][price_data][unit_amount]": String(item.amount),
    "line_items[0][price_data][product_data][name]": item.name,
    return_url: origin + "/?purchase=success&product=" + product,
    client_reference_id: userId, "metadata[user_id]": userId, "metadata[product]": product,
    "metadata[legal_version]": LEGAL_VERSION, "metadata[immediate_supply]": "true", "metadata[cancellation_acknowledged]": "true",
    "payment_intent_data[metadata][user_id]": userId, "payment_intent_data[metadata][product]": product,
  });
  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST", headers: { Authorization: "Bearer " + process.env.STRIPE_SECRET_KEY, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": "2026-03-25.dahlia" }, body: form,
  }).catch(() => null);
  if (!response?.ok) return Response.json({ error: "Checkout is temporarily unavailable." }, { status: 502 });
  const session = await response.json() as { client_secret?: string };
  return session.client_secret ? Response.json({ client_secret: session.client_secret }) : Response.json({ error: "Checkout unavailable." }, { status: 502 });
}
