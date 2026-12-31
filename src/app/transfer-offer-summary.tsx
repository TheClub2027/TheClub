import { formatMoney } from "@/lib/game";
import type { TransferPerformanceBonus } from "@/lib/transfer-performance-clauses";

export function TransferOfferSummary({ fee, upfrontPercent, instalments, bonuses }: {
  fee: number; upfrontPercent: number; instalments: number; bonuses: TransferPerformanceBonus[];
}) {
  const safeFee = Number.isFinite(fee) ? Math.max(0, fee) : 0;
  const upfront = Math.round(safeFee * Math.max(0, Math.min(100, upfrontPercent)) / 100);
  const deferred = safeFee - upfront;
  const count = Math.max(0, Math.floor(instalments));
  const contingent = bonuses.reduce((sum, b) => sum + (Number.isFinite(b.amount) ? Math.max(0, b.amount) : 0), 0);
  return <section className="transfer-offer-summary" aria-label="Transfer offer breakdown">
    <strong>Offer breakdown</strong>
    <dl>
      <div><dt>Guaranteed fee</dt><dd>{formatMoney(safeFee, true)}</dd></div>
      <div><dt>Due on completion</dt><dd>{formatMoney(upfront, true)}</dd></div>
      <div><dt>{deferred > 0 && count ? `Deferred over ${count} months` : "Deferred fee"}</dt><dd>{formatMoney(deferred, true)}</dd></div>
      <div><dt>Performance add-ons</dt><dd>Up to {formatMoney(contingent, true)}</dd></div>
      <div><dt>Maximum fee before sell-on</dt><dd>{formatMoney(safeFee + contingent, true)}</dd></div>
    </dl>
    <small>Conditional payments are due only when their milestones are met. Sell-on and appearance clauses entered separately are excluded from the maximum above.</small>
  </section>;
}
