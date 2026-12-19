"use client";

import { useState } from "react";
import type { Career } from "@/lib/game";
import { competitionDefinition, stageCompetitionRule } from "@/lib/competition-rules";

export function CompetitionEditor({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const ids = [...new Set(career.clubs.map((club) => club.leagueId))].sort((a, b) => {
    const first = competitionDefinition(career, a), second = competitionDefinition(career, b);
    return first.country.localeCompare(second.country) || first.tier - second.tier || first.name.localeCompare(second.name);
  });
  const [id, setId] = useState(ids[0] ?? "");
  const initial = career.pendingCompetitionRules?.[id] ?? career.competitionRules?.[id];
  const [name, setName] = useState(initial?.name ?? competitionDefinition(career, id).name);
  const [legs, setLegs] = useState<1 | 2>(initial?.legs ?? 2);
  const [notice, setNotice] = useState("");
  const count = career.clubs.filter((club) => club.leagueId === id).length;
  const select = (value: string) => {
    const rule = career.pendingCompetitionRules?.[value] ?? career.competitionRules?.[value];
    setId(value); setName(rule?.name ?? competitionDefinition(career, value).name); setLegs(rule?.legs ?? 2); setNotice("");
  };
  return <section className="panel database-pack-panel">
    <h2>Competition Editor</h2>
    <p>Change an existing league’s name and round-robin format. Changes take effect at the start of the next season. Promotion places stay unchanged.</p>
    <div className="editor-form-grid">
      <label>League<select value={id} onChange={(event) => select(event.target.value)}>{ids.map((item) => { const league = competitionDefinition(career, item); return <option key={item} value={item}>{league.country} · {league.name}</option>; })}</select></label>
      <label>Competition name<input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} /></label>
      <label>League format<select value={legs} onChange={(event) => setLegs(Number(event.target.value) as 1 | 2)}><option value={1}>Single round robin</option><option value={2}>Double round robin</option></select></label>
      <div><strong>{count} clubs · {(count - 1) * legs} match rounds</strong><p>Each club plays every opponent {legs === 1 ? "once" : "twice"}.</p></div>
    </div>
    <div className="game-tools-actions"><button className="button button-primary" onClick={() => {
      try { setCareer(stageCompetitionRule(career, id, { name, legs })); setNotice("Saved for next season."); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save changes."); }
    }}>Save for next season</button>
    {career.pendingCompetitionRules?.[id] && <button className="button button-secondary" onClick={() => {
      const pending = { ...career.pendingCompetitionRules }; delete pending[id]; setCareer({ ...career, pendingCompetitionRules: pending });
      const active = career.competitionRules?.[id]; setName(active?.name ?? competitionDefinition(career, id).name); setLegs(active?.legs ?? 2); setNotice("Pending change removed.");
    }}>Cancel pending change</button>}</div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
