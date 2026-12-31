import { notFound } from "next/navigation";
import { getTraderDetails, LEGAL_VERSION } from "@/lib/legal-policy";
import LegalRequests from "./requests";
import RefundPurchases from "../../refund-purchases";

export const dynamic = "force-dynamic";
const titles: Record<string, string> = { terms: "Terms of Sale", privacy: "Privacy Notice", refunds: "Refunds and Cancellation", cookies: "Cookies and Storage" };

export default async function LegalPage({ params }: { params: Promise<{ policy: string }> }) {
  const { policy } = await params;
  if (!Object.hasOwn(titles, policy)) notFound();
  const trader = getTraderDetails();
  return <main className="legal-page"><a href="/">← Return to The Club</a><nav aria-label="Legal information">{Object.entries(titles).map(([key, title]) => <a key={key} href={`/legal/${key}`} aria-current={key === policy ? "page" : undefined}>{title}</a>)}</nav>
    <article><p className="eyebrow">THE CLUB · LEGAL INFORMATION</p><h1>{titles[policy]}</h1><p>Version {LEGAL_VERSION}</p>
      <h2>Contact the Trader</h2>{trader.name && trader.address && trader.email ? <p>{trader.name}<br/>{trader.address}<br/><a href={`mailto:${trader.email}`}>{trader.email}</a>{trader.vat && <><br/>VAT number {trader.vat}</>}</p> : <p>Paid sales are unavailable until the trader’s contact details have been configured.</p>}
      {policy === "terms" && <>
        <h2>Purchases and Access</h2><p>The Pre-Game Editor is free. The In-Game Editor and Full Game are separate one-time digital access purchases. The price shown at checkout is the total payable. Access is linked to the account used to purchase. In-Game editing requires access to a playable career.</p>
        <h2>Digital Supply</h2><p>You can request immediate access at checkout. If you expressly agree to supply starting during the cancellation period and acknowledge the loss of your change-of-mind right once supply begins, access can start immediately. Your statutory rights for faulty or misdescribed content remain.</p>
        <h2>Using The Club</h2><p>Keep your sign-in details secure. Use the game lawfully and respect other people’s rights. Local saves depend on your browser storage. Export backups before clearing browser data. Cloud saves require a connected account and available service.</p>
        <h2>Cancellation and Problems</h2><p>See <a href="/legal/refunds">Refunds and Cancellation</a> for how to request help. Nothing in these terms limits rights that cannot legally be excluded.</p>
      </>}
      {policy === "refunds" && <>
        <h2>Changing Your Mind</h2><p>For digital content bought online, you normally have 14 days from the day after the contract is made to cancel. If you expressly consent to immediate supply and acknowledge losing the cancellation right, that right is lost when supply begins. Contact us if you did not give that consent or supply has not begun.</p>
        <h2>Faulty or Misdescribed Content</h2><p>Digital content must be of satisfactory quality, fit for purpose and as described. You may be entitled to repair or replacement, or a price reduction up to the full price where the law provides. These rights continue after immediate access begins.</p>
        <h2>Request a Refund</h2><p>Contact the trader using the details above or submit a request below. Include the purchase email, date and a description of the issue. Never send card details. Where a refund is due, we will use the original payment method unless you expressly agree otherwise, without undue delay and within the applicable legal deadline.</p>
        <RefundPurchases />
        <LegalRequests kind="refund" />
      </>}
      {policy === "privacy" && <>
        <h2>Information We Use</h2><p>Account sign-in uses your email and authentication identifiers. Cloud saves contain the career data you choose to store. Purchases use product, payment reference and entitlement records. Stripe processes payment details. We do not receive your full card number.</p>
        <h2>Why and With Whom</h2><p>We use account and save data to provide the service under contract, payment records to fulfil purchases and meet legal obligations, and limited security information to protect the service. Supabase provides account and cloud storage services, Stripe processes payments and Resend sends purchase confirmations. These providers may process data internationally. Contact the trader for information about applicable safeguards.</p>
        <p>See the providers’ notices for their own processing. <a href="https://supabase.com/privacy">Supabase</a>, <a href="https://stripe.com/gb/privacy">Stripe</a> and <a href="https://resend.com/legal/privacy-policy">Resend</a>.</p>
        <p>When the AI Help Assistant is enabled, signed-in users’ questions may be sent to OpenAI to generate a response. Avoid including personal or sensitive information. See <a href="https://openai.com/policies/privacy-policy/">OpenAI’s privacy notice</a>.</p>
        <h2>Retention and Rights</h2><p>Local saves remain in your browser until removed. Cloud saves remain while you keep them in your account. Payment and request records may be retained as needed for accounting, legal obligations and disputes. You can ask for access, correction, erasure, restriction, portability or object where applicable. You may complain to the trader or the <a href="https://ico.org.uk/make-a-complaint/">Information Commissioner’s Office</a>.</p>
        <LegalRequests kind="privacy" />
      </>}
      {policy === "cookies" && <>
        <h2>Essential Storage</h2><p>The game uses browser storage and IndexedDB for career saves, settings and sign-in sessions. Clearing this storage can remove local saves. Export a backup first.</p>
        <h2>Payments</h2><p>Stripe’s checkout may use storage for payment security and fraud prevention. Its <a href="https://stripe.com/gb/privacy">privacy notice</a> explains its processing. We do not use optional advertising or analytics storage in the game as currently configured.</p>
      </>}
    </article></main>;
}
