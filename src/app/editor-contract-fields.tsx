"use client";

import type { Player, PlayerContractTerms } from "@/lib/game";

export function EditorContractFields({ player, onChange }: { player: Player; onChange: (patch: Partial<Player>) => void }) {
  const terms = player.contractTerms;
  const fields = [
    ["agentFee", "Agent Fee"],
    ["appearanceBonus", "Appearance Bonus"], ["goalBonus", "Goal Bonus"], ["assistBonus", "Assist Bonus"],
    ["cleanSheetBonus", "Clean Sheet Bonus"], ["loyaltyBonus", "Loyalty Bonus"],
    ["annualWageRisePercent", "Annual Wage Rise (%)"], ["relegationWageDropPercent", "Relegation Wage Drop (%)"],
    ["releaseClause", "Release Clause"],
  ] as const;
  const create = () => {
    if (!player.clubId) return;
    const next: PlayerContractTerms = {
      clubId: player.clubId, signedSeason: 1, loyaltyPaidThroughSeason: 1,
      agentFee: 0, appearanceBonus: 0, goalBonus: 0,
      assistBonus: 0, cleanSheetBonus: 0, loyaltyBonus: 0, annualWageRisePercent: 0,
      relegationWageDropPercent: 0, releaseClause: 0,
    };
    onChange({ contractTerms: next });
  };
  return <details className="editor-attribute-details"><summary><strong>Contract Terms</strong><span>Bonuses and clauses</span></summary>
    {!terms ? <><p>No detailed contract terms are recorded.</p><button type="button" className="button button-secondary" disabled={!player.clubId} onClick={create}>Add Contract Terms</button></>
      : <div className="editor-form-grid">{fields.map(([key, label]) => <label key={key}>{label}
        <input type="number" min="0" max={key.endsWith("Percent") ? 100 : 1_000_000_000} value={terms[key] ?? 0} onChange={e => {
          const value = Math.max(0, Math.min(key.endsWith("Percent") ? 100 : 1e9, Number(e.target.value)));
          onChange({ contractTerms: { ...terms, [key]: value } });
        }} />
      </label>)}</div>}
  </details>;
}
