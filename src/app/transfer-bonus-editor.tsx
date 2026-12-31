"use client";
import { COUNTED_TRANSFER_BONUSES, TRANSFER_BONUS_TRIGGERS, type TransferPerformanceBonus, type TransferBonusTrigger } from "@/lib/transfer-performance-clauses";
import { formatMoney } from "@/lib/game";

export function TransferBonusEditor({ value, onChange }: { value: TransferPerformanceBonus[]; onChange: (value: TransferPerformanceBonus[]) => void }) {
  const update = (i: number, patch: Partial<TransferPerformanceBonus>) => onChange(value.map((b, n) => n === i ? { ...b, ...patch } : b));
  const duplicate = value.some((b, i) => value.some((other, j) => j < i && other.trigger === b.trigger
    && (other.threshold ?? 1) === (b.threshold ?? 1)));
  const nextTrigger = TRANSFER_BONUS_TRIGGERS.find(trigger => !value.some(b => b.trigger === trigger));
  return <fieldset className="transfer-bonus-editor"><legend>Performance add-ons</legend>
    <p>Pay the selling club when a milestone is reached. Each clause is paid once.</p>
    {value.map((bonus, i) => <div className="transfer-bonus-row" key={i}>
      <label>Trigger<select value={bonus.trigger} onChange={e => update(i, { trigger: e.target.value as TransferBonusTrigger, threshold: COUNTED_TRANSFER_BONUSES.includes(e.target.value as TransferBonusTrigger) ? 10 : undefined })}>
        {TRANSFER_BONUS_TRIGGERS.map(t => <option key={t}>{t}</option>)}</select></label>
      {COUNTED_TRANSFER_BONUSES.includes(bonus.trigger) && <label>Number<input type="number" min="1" max="200" required value={bonus.threshold ?? 10} onChange={e => update(i, { threshold: Number(e.target.value) })}/></label>}
      <label>Bonus amount<input type="number" min="1" max="100000000" required value={bonus.amount} onChange={e => update(i, { amount: Number(e.target.value) })}/></label>
      <button type="button" className="button button-secondary" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove</button>
    </div>)}
    <button type="button" className="button button-secondary" disabled={value.length >= 10 || !nextTrigger} onClick={() => {
      if (nextTrigger) onChange([...value, { trigger: nextTrigger, ...(COUNTED_TRANSFER_BONUSES.includes(nextTrigger) ? { threshold: 10 } : {}), amount: 10000 }]);
    }}>Add clause</button>
    {duplicate && <p role="alert">Each milestone can be included once. Change the trigger or number on the duplicate clause.</p>}
    {value.length > 0 && <small>Maximum additional fees · {formatMoney(value.reduce((n, b) => n + b.amount, 0))}</small>}
  </fieldset>;
}
