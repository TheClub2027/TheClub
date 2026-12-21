# UK Legal Release Checklist

These pages and workflows are a starting point for UK sales. Obtain qualified legal review of the actual business, product classification and operating practices before launch.

## Sole-Trader Launch

The Club can start with an individual sole trader. Use The Club as the trading brand after checking name and trademark availability. A limited company is not required to start trading. The legal seller is still the individual, and online sales generally require the seller’s identity, geographical address and email to be accessible to customers. A trading name alone does not satisfy that requirement.

If you do not want your home address published, investigate a suitable professional address arrangement with a solicitor or accountant and confirm it meets the geographical-address and service requirements for your circumstances. A mailbox alone may be insufficient. Keep your personal name out of gameplay and branding while providing the required seller details in legal information and purchase confirmations. Do not enter invented details to enable sales.

Keep trading records and check HMRC’s Self Assessment rules. GOV.UK generally requires registration when trading income exceeds £1,000 in a tax year. Check VAT obligations as sales grow. If you later incorporate, update the seller identity, payment account, policies and customer notices before the new company begins selling.

See [HMRC sole-trader naming guidance](https://www.gov.uk/become-sole-trader/choose-your-business-name), [sole-trader registration](https://www.gov.uk/become-sole-trader/register-sole-trader) and [Trading Standards distance-sales guidance](https://www.businesscompanion.info/en/quick-guides/distance-sales/consumer-contracts-distance-sales).

## Configure Before Selling

- Set `CLUB_TRADER_NAME`, `CLUB_PUBLIC_TRADING_ADDRESS`, `CLUB_SUPPORT_EMAIL` and, if registered, `CLUB_VAT_NUMBER`. The public trading address must be a verified suitable professional address. The game does not read `CLUB_TRADER_ADDRESS` or publish a home address automatically. Sales remain blocked without the public details.
- Set `CLUB_TRANSACTIONAL_EMAIL_KEY` and `CLUB_TRANSACTIONAL_EMAIL_FROM` for a verified Resend sending domain. Checkout is blocked until these and trader details are present. Confirm delivery and webhook retries in a test deployment.
- Apply the legal requests migration. Assign a person to monitor `club_legal_requests` and the support inbox. Requests are recorded for review and do not automatically issue refunds.
- Configure Stripe and Supabase as described in [billing setup](BILLING_RELEASE.md). Verify prices, VAT treatment, payment receipts, refunds and access changes in test mode. Publish only after these checks.
- Confirm the privacy notice covers actual vendors, retention periods, international transfers, lawful bases and contact details. Document retention schedules and rights-request handling. Review children's access and any required safeguards.
- Review consumer terms, accessibility and the immediate-supply consent flow with a UK adviser. Test the contract email, including the version and consent evidence, and confirm customers can retain the terms. Review whether the game is digital content, a digital service or a mixed contract.

## Operational Handling

The Help page includes a local support guide and optional AI responses. Set `OPENAI_API_KEY` server-side to enable AI for signed-in users. `CLUB_HELP_MODEL` can override the model. OpenAI API usage is billed separately. Configure durable rate limiting and spending controls before public launch. The current per-instance limit is a basic safeguard.

Apply the support-requests and shared help rate-limit migrations and monitor support requests alongside refunds and privacy requests. Set provider spending limits as well. Never put a home address into the public trader-address setting without explicit approval. Use a verified suitable professional address if needed. The legal name remains necessary for sole-trader sales disclosures.

Review cancellation requests promptly. For applicable statutory refunds, use the original payment method unless the customer expressly agrees otherwise. Where section 45 of the Consumer Rights Act applies, refund without undue delay and within 14 days of agreeing entitlement. Preserve rights for faulty or misdescribed content. Issue the refund in Stripe and verify the signed webhook updates access. Record the decision and notify the customer.

The refund page shows a standard 14-calendar-day estimate from the recorded payment event. Immediate supply with valid consent and acknowledgement can end the change-of-mind right earlier. Fault remedies remain available. Check the actual contract date, supply, consent, confirmation and any extended cancellation period before deciding a request. Apply the purchase-window migration. Older purchases without recorded dates require manual review.

Handle privacy requests within the applicable statutory deadlines, normally one month. Verify identity proportionately, document decisions and provide a way to complain. Requests may also be made by email without signing in.

## References

- [GOV.UK online selling](https://www.gov.uk/online-and-distance-selling-for-businesses/online-selling)
- [Consumer Rights Act 2015, section 45](https://www.legislation.gov.uk/ukpga/2015/15/section/45)
- [ICO privacy notice guidance](https://ico.org.uk/for-organisations/advice-for-small-organisations/privacy-notices-and-cookies/how-to-write-a-privacy-notice-and-what-goes-in-it/)
