"use client";
import { useState } from "react";
import type { ClubArchiveSeason } from "@/lib/game";

export default function ArchiveSeasonComparison({ seasons, selected }: { seasons: ClubArchiveSeason[]; selected?: number }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const current = seasons.find(s => s.season === selected);
  const others = seasons.filter(s => s.season !== selected);
  const previous = others.find(s => s.season === chosen) ?? others[0];
  if (!current || !previous) return <p className="archive-data-note">A second recorded season is needed for comparison.</p>;
  const fields = [["Position", "position"], ["Points", "points"], ["Wins", "wins"], ["Draws", "draws"], ["Losses", "losses"], ["Goals for", "goalsFor"], ["Goals against", "goalsAgainst"]] as const;
  return <section className="panel card-pad archive-season-comparison"><h3>Compare recorded seasons</h3>
    <label>Comparison season <select value={previous.season} onChange={e => setChosen(Number(e.target.value))}>
      {others.map(s => <option key={s.season} value={s.season}>Season {s.season} · {s.leagueName ?? "League"}</option>)}
    </select></label>
    <table className="tactical-compare"><thead><tr><th>Record</th><th>Selected season</th><th>Comparison</th><th>Change</th></tr></thead><tbody>
      {fields.map(([label, key]) => { const a = current[key], b = previous[key]; const delta = a == null || b == null ? null : a - b; return <tr key={key}><th>{label}</th><td>{a ?? "Unavailable"}</td><td>{b ?? "Unavailable"}</td><td>{delta == null ? "—" : delta > 0 ? "+" + delta : delta}</td></tr>; })}
    </tbody></table><small>Source · Saved club season ledger. A lower position number represents a better finish.</small>
  </section>;
}
