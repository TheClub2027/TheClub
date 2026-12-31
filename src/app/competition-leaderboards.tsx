"use client";

import { useMemo, useState } from "react";
import { rankCompetitionLeaders, type CompetitionLeader } from "@/lib/competition-overview";

const metrics = [["goals", "Top goalscorers"], ["assists", "Top assists"], ["cleanSheets", "Clean sheets"], ["rating", "Best ratings"]] as const;
type Metric = typeof metrics[number][0];

/** Compact summaries and a full ranking for each competition. */
export function CompetitionLeaderboards({ rows, clubNames, onPlayer, status }: {
  rows: readonly CompetitionLeader[]; clubNames: ReadonlyMap<string, string>;
  onPlayer: (player: CompetitionLeader) => void; status?: string;
}) {
  const [expanded, setExpanded] = useState<Metric | null>(null);
  const rankings = useMemo(() => new Map(metrics.map(([key]) => [key, rankCompetitionLeaders(rows, key)])), [rows]);
  const full = expanded ? rankings.get(expanded) ?? [] : [];
  return <section aria-label="Competition player rankings">
    {status && <p role="status"><small>{status}</small></p>}
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,160px),1fr))", gap: 6 }}>
      {metrics.map(([key, label]) => <article className="panel" key={key} style={{ padding: 8 }}>
        <strong>{label}</strong>
        {(rankings.get(key) ?? []).slice(0, 3).map((p, i) => <div key={p.id}>
          {i + 1}. <button className="text-button" onClick={() => onPlayer(p)}>{p.name}</button> · {p[key]?.toFixed(key === "rating" ? 2 : 0)}
          <div><small>{clubNames.get(p.clubId) ?? p.clubId}</small></div>
        </div>)}
        {!rankings.get(key)?.length && <p><small>No qualifying records yet.</small></p>}
        <button className="text-button" aria-expanded={expanded === key} onClick={() => setExpanded(expanded === key ? null : key)}>
          {expanded === key ? "Close ranking" : "Top 20"}
        </button>
      </article>)}
    </div>
    {expanded && <div className="data-table-wrap">
      <h4>{metrics.find(([key]) => key === expanded)?.[1]} · Top 20</h4>
      <table className="data-table"><thead><tr><th>Pos</th><th>Player</th><th>Club</th><th>Apps</th><th>Goals</th><th>Assists</th><th>CS</th><th>Rating</th></tr></thead>
        <tbody>{full.map((p, i) => <tr key={p.id}><td>{i + 1}</td><td><button className="text-button" onClick={() => onPlayer(p)}>{p.name}</button></td>
          <td>{clubNames.get(p.clubId) ?? p.clubId}</td><td>{p.appearances}</td><td>{p.goals}</td><td>{p.assists}</td><td>{p.cleanSheets}</td><td>{p.rating?.toFixed(2) ?? "—"}</td></tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
