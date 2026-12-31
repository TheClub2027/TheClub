# Purchase integration

Development remains free to test when billing is unconfigured. Production
requires verified purchases by default and fails closed if configuration is
incomplete. For a deliberately free, unconfigured preview only, set
`CLUB_FREE_PREVIEW=1`. Configured billing and `CLUB_REQUIRE_PURCHASES=1` take
precedence over preview mode.

Configure the following server environment variables in the hosting dashboard.
Never prefix secret keys with `NEXT_PUBLIC_`.

- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLUB_PUBLIC_ORIGIN` (the exact HTTPS origin, without a trailing slash)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` from the same Stripe mode as the secret key
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Apply the billing migration to the intended Supabase project. Register
`/api/billing/webhook` for checkout completion, asynchronous payment success,
and charge refunds. Test using Stripe test keys and a test database first.
Test and live purchases are stored separately. Full refunds revoke the
corresponding purchase. Partial refunds retain access. Repeated events are
deduplicated in the database.

Before launch, verify checkout, refund, duplicate delivery, sign-in, and access
on a second device against the configured services. The local-first client
contains the game code, so its access screen is not a tamper-proof licensing
boundary. Any future protected server feature must independently verify access.
Live sales, tax treatment, terms, and refund policy require owner approval.
