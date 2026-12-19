# Stripe Checkout integration

## Values to Replace

No sample values are present in the existing Checkout Session. The game uses one-time `payment` mode and supplies real application prices through its server-side product catalogue.

The return destination is built from `CLUB_PUBLIC_ORIGIN`. Set this to the exact public HTTPS origin for each deployment, without a trailing slash. The existing success page is reused as the return destination.

## Configured Parameters

**Files containing these parameters**

- [src/app/api/billing/checkout/route.ts](src/app/api/billing/checkout/route.ts)

| Parameter | Value |
| --- | --- |
| `ui_mode` | `form` |
| `billing_address_collection` | `auto` |
| `phone_number_collection.enabled` | `false` |
| `automatic_tax.enabled` | `false` |
| `submit_type` | `auto` |
| `name_collection.individual` | `{ enabled: true, optional: true }` |
| `name_collection.business` | `{ enabled: true, optional: true }` |
| `integration_identifier` | `custom_embedded_web_0001` |

The request specifies `Stripe-Version: 2026-03-25.dahlia`. `payment_method_collection` is omitted because this is a one-time payment.

## Setup and next steps

The existing purchase screen now mounts the Checkout Form and the endpoint returns the client secret. Complete these steps before enabling purchases:

1. Confirm your Stripe account has access to Checkout Form mode. Test the embedded form and return flow in a sandbox.
2. Configure `STRIPE_SECRET_KEY` on the server and a browser-accessible `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` for the client. The supplied `pk_test_` key is a publishable test key and cannot create Sessions. Keep the secret key in the hosting secret manager. This project uses Next.js.
3. Configure `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, the existing public Supabase variables and `CLUB_PUBLIC_ORIGIN`. Apply the billing migration and register the existing `/api/billing/webhook` endpoint for checkout completion, asynchronous payment success and charge refunds. See [BILLING_RELEASE.md](BILLING_RELEASE.md).
4. Test with a Stripe sandbox and test card `4242 4242 4242 4242`, any future expiry and any three-digit CVC. Test authentication, cancellation, webhook delivery, duplicate events and refunds. Switch to live credentials only after verification.
5. Verify product prices and entitlement fulfillment. Existing prices use inline `price_data`; no placeholder Price IDs are required. Review tax obligations and order tracking before live sales.

## Project structure and flow

- [Checkout route](src/app/api/billing/checkout/route.ts) creates the authenticated Session with server-controlled prices and purchase metadata.
- [Purchase UI](src/app/purchase-access.tsx) loads Stripe.js directly, mounts the form and confirms through the Checkout SDK.
- [Webhook route](src/app/api/billing/webhook/route.ts) verifies signatures and records paid purchases or refunds through the existing database integration.

Resources: [Stripe support](https://support.stripe.com), [Stripe MCP](https://docs.stripe.com/mcp), [Stripe testing](https://docs.stripe.com/testing).
