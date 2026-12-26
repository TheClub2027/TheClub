"use client";

import type { Club } from "@/lib/game";

export function EditorFinanceFields({ club, onChange }: { club: Club; onChange: (patch: Partial<Club>) => void }) {
  const amounts = [
    ["balance", "Cash Balance", 1_000_000_000_000], ["transferBudget", "Transfer Budget", 1_000_000_000],
    ["scoutingBudget", "Scouting Budget", 1_000_000_000], ["wageBudget", "Weekly Wage Budget", 1_000_000_000],
    ["debt", "Outstanding Debt", 1_000_000_000_000], ["sponsorAnnual", "Annual Shirt Sponsorship", 1_000_000_000],
    ["ownerWealth", "Owner Wealth", 1_000_000_000_000],
  ] as const;
  return <section className="editor-finance-fields">
    <h3>Budgets And Income</h3>
    <div className="editor-form-grid">{amounts.map(([key, label, max]) => <label key={key}>{label} (£)
      <input type="number" min="0" max={max} step="1" value={club[key] ?? 0} onChange={e => onChange({ [key]: Math.max(0, Math.min(max, Number(e.target.value))) })} />
    </label>)}
      <label>Sponsor Name<input maxLength={60} value={club.sponsor} onChange={e => onChange({ sponsor: e.target.value })} /></label>
      <label>Match Ticket Price (£)<input type="number" min="4" max="80" value={club.ticketPrice ?? 20} onChange={e => onChange({ ticketPrice: Math.max(4, Math.min(80, Number(e.target.value))) })} /></label>
    </div>
    <h3>Matchday Prices</h3>
    <div className="editor-form-grid">{(["programme", "food", "merchandise"] as const).map(key => <label key={key}>{key[0].toUpperCase() + key.slice(1)} (£)
      <input type="number" min="0" max="500" step=".5" value={club.matchdayPrices?.[key] ?? 0} onChange={e => onChange({ matchdayPrices: { ...club.matchdayPrices, [key]: Math.max(0, Math.min(500, Number(e.target.value))) } })} />
    </label>)}</div>
    {!!club.sponsorContracts?.length && <><h3>Sponsor Contracts</h3><div className="editor-form-grid">{club.sponsorContracts.map((contract, index) => <div className="editor-contract-fields" key={contract.id}>
      <label>{contract.slot} Sponsor<input value={contract.company} maxLength={60} onChange={e => onChange({ sponsorContracts: club.sponsorContracts!.map((c, i) => i === index ? { ...c, company: e.target.value } : c) })} /></label>
      <label>Annual Value (£)<input type="number" min="0" max="1000000000" value={contract.annual} onChange={e => onChange({ sponsorContracts: club.sponsorContracts!.map((c, i) => i === index ? { ...c, annual: Math.max(0, Math.min(1e9, Number(e.target.value))) } : c) })} /></label>
      <label>Years Remaining<input type="number" min="0" max="20" value={contract.yearsRemaining} onChange={e => onChange({ sponsorContracts: club.sponsorContracts!.map((c, i) => i === index ? { ...c, yearsRemaining: Math.max(0, Math.min(20, Math.round(Number(e.target.value)))) } : c) })} /></label>
    </div>)}</div></>}
  </section>;
}
