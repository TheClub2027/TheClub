"use client";

import { useMemo, useState } from "react";
import type { Career } from "@/lib/game";
import { competitionDefinition, stageCompetitionRule } from "@/lib/competition-rules";
import { CLUB_OPTIONS } from "@/lib/game";

export function CompetitionEditor({ career, setCareer, preGame = false }: { career: Career; setCareer: (career: Career) => void; preGame?: boolean }) {
  const clubs = useMemo(() => {
    if (!preGame) return career.clubs;
    const active = new Set(career.clubs.map(c => c.id));
    return [...CLUB_OPTIONS.filter(c => !active.has(c.id)), ...career.clubs];
  }, [preGame, career.clubs]);
  const world = { ...career, clubs };
  const ids = [...new Set(clubs.map((club) => club.leagueId))].sort((a, b) => {
    const first = competitionDefinition(career, a), second = competitionDefinition(career, b);
    return first.country.localeCompare(second.country) || first.tier - second.tier || first.name.localeCompare(second.name);
  });
  const [id, setId] = useState(ids[0] ?? "");
  const initial = career.pendingCompetitionRules?.[id] ?? career.competitionRules?.[id];
  const [name, setName] = useState(initial?.name ?? competitionDefinition(career, id).name);
  const [legs, setLegs] = useState<1 | 2>(initial?.legs ?? 2);
  const [winPoints, setWinPoints] = useState(initial?.winPoints ?? 3);
  const [drawPoints, setDrawPoints] = useState(initial?.drawPoints ?? 1);
  const [notice, setNotice] = useState("");
  const count = clubs.filter((club) => club.leagueId === id).length;
  const select = (value: string) => {
    const rule = career.pendingCompetitionRules?.[value] ?? career.competitionRules?.[value];
    setId(value); setName(rule?.name ?? competitionDefinition(world, value).name); setLegs(rule?.legs ?? 2); setWinPoints(rule?.winPoints ?? 3); setDrawPoints(rule?.drawPoints ?? 1); setNotice("");
  };
  return <section className="panel database-pack-panel">
    <h2>Competition Editor</h2>
    <p>Change a league’s name and round-robin format. {preGame ? "Changes apply when a new career starts." : "Changes take effect at the start of the next season."} Promotion places stay unchanged.</p>
    <div className="editor-form-grid">
      <label>League<select value={id} onChange={(event) => select(event.target.value)}>{ids.map((item) => { const league = competitionDefinition(world, item); return <option key={item} value={item}>{league.country} · {league.name}</option>; })}</select></label>
      <label>Competition name<input value={name} maxLength={60} onChange={(event) => setName(event.target.value)} /></label>
      <label>League format<select value={legs} onChange={(event) => setLegs(Number(event.target.value) as 1 | 2)}><option value={1}>Single round robin</option><option value={2}>Double round robin</option></select></label>
      <label>Points For A Win<input type="number" min="1" max="10" value={winPoints} onChange={e => setWinPoints(Number(e.target.value))} /></label>
      <label>Points For A Draw<input type="number" min="0" max={winPoints} value={drawPoints} onChange={e => setDrawPoints(Number(e.target.value))} /></label>
      <div><strong>{count} clubs · {(count - 1) * legs} match rounds</strong><p>Each club plays every opponent {legs === 1 ? "once" : "twice"}.</p></div>
    </div>
    <div className="game-tools-actions"><button className="button button-primary" onClick={() => {
      try { const staged = stageCompetitionRule(world, id, { name, legs, winPoints, drawPoints });
        setCareer({ ...career, pendingCompetitionRules: staged.pendingCompetitionRules });
        setNotice(preGame ? "Competition edit staged. Save the database to keep it." : "Saved for next season."); }
      catch (error) { setNotice(error instanceof Error ? error.message : "Unable to save changes."); }
    }}>{preGame ? "Stage Competition Edit" : "Save for next season"}</button>
    {career.pendingCompetitionRules?.[id] && <button className="button button-secondary" onClick={() => {
      const pending = { ...career.pendingCompetitionRules }; delete pending[id]; setCareer({ ...career, pendingCompetitionRules: pending });
      const active = career.competitionRules?.[id]; setName(active?.name ?? competitionDefinition(world, id).name); setLegs(active?.legs ?? 2); setWinPoints(active?.winPoints ?? 3); setDrawPoints(active?.drawPoints ?? 1); setNotice("Pending change removed.");
    }}>Cancel pending change</button>}</div>
    {notice && <p role="status">{notice}</p>}
  </section>;
}
