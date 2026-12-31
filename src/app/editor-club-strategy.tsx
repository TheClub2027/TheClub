"use client";

import type { Club } from "@/lib/game";
import { CLUB_TRAINING_CULTURE_OPTIONS } from "@/lib/game";

export function EditorClubStrategy({ club, onChange }: { club: Club; onChange: (patch: Partial<Club>) => void }) {
  const dna = club.dna;
  const tactics = club.aiTactics;
  return <details className="editor-attribute-details"><summary><strong>Club Strategy And Tactics</strong><span>Identity and playing style</span></summary>
    <div className="editor-form-grid">
      <label>Training Culture<select value={club.trainingCulture ?? "Balanced week"} onChange={e => onChange({ trainingCulture: e.target.value as Club["trainingCulture"] })}>{CLUB_TRAINING_CULTURE_OPTIONS.map(v => <option key={v}>{v}</option>)}</select></label>
      {dna && <>
        <label>Recruitment Policy<select value={dna.recruitmentPolicy} onChange={e => onChange({ dna: { ...dna, recruitmentPolicy: e.target.value as typeof dna.recruitmentPolicy } })}>{["Academy pathway", "Regional scouting", "Value market", "Proven talent"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Academy Tradition<select value={dna.academyTradition} onChange={e => onChange({ dna: { ...dna, academyTradition: e.target.value as typeof dna.academyTradition } })}>{["Technical pathway", "Local roots", "Late developers", "Elite production"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Spending Policy<select value={dna.spendingPolicy} onChange={e => onChange({ dna: { ...dna, spendingPolicy: e.target.value as typeof dna.spendingPolicy } })}>{["Sustainable growth", "Balanced investment", "Bold ambition"].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Identity Strength<input type="number" min="0" max="100" value={dna.identityStrength} onChange={e => onChange({ dna: { ...dna, identityStrength: Math.max(0, Math.min(100, Number(e.target.value))) } })} /></label>
      </>}
      {tactics && <>
        <label>Formation<select value={tactics.formation} onChange={e => onChange({ aiTactics: { ...tactics, formation: e.target.value } })}>{[...new Set([tactics.formation, "4-3-3", "4-4-2", "4-2-3-1", "4-1-4-1", "3-5-2", "5-3-2"])].map(v => <option key={v}>{v}</option>)}</select></label>
        <label>Mentality<select value={tactics.mentality} onChange={e => onChange({ aiTactics: { ...tactics, mentality: e.target.value as typeof tactics.mentality } })}>{["Attacking", "Balanced", "Cautious"].map(v => <option key={v}>{v}</option>)}</select></label>
        {(["pressingIntensity", "defensiveLine", "passingTempo", "attackingWidth", "defensiveCompactness"] as const).map(key => <label key={key}>{key.replace(/([A-Z])/g, " $1")}
          <input type="range" min="0" max="100" value={tactics[key] ?? 50} onChange={e => onChange({ aiTactics: { ...tactics, [key]: Number(e.target.value) } })} /><small>{tactics[key] ?? 50} / 100</small>
        </label>)}
      </>}
    </div>
  </details>;
}
