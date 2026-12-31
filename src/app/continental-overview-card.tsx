"use client";

import { useMemo, useState } from "react";
import type { Career, ContinentalCompetitionSeason } from "@/lib/game";
import { continentalOverviewData } from "@/lib/continental-overview";
import { competitionDisplayName } from "@/lib/competition-names";
import type { CompetitionLeader } from "@/lib/competition-overview";
import { rankCompetitionLeaders } from "@/lib/competition-overview";
import { CompetitionLeaderboards } from "./competition-leaderboards";

export function ContinentalOverviewCard({ competition, career, current, season, clubNames, playerIndex, onClub, onPlayer, initiallyOpen = false, compact = false, fixturesOverride }: {
  competition: ContinentalCompetitionSeason; career: Career; current: boolean; season: number;
  clubNames: ReadonlyMap<string, string>; playerIndex: ReadonlyMap<string, Career["players"][number]>;
  onClub: (id: string) => void; onPlayer: (player: CompetitionLeader) => void; initiallyOpen?: boolean; compact?: boolean; fixturesOverride?: Career["fixtures"];
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const data = useMemo(() => open || compact ? continentalOverviewData(competition,
    fixturesOverride ?? (current ? career.continentalFixtures ?? [] : competition.matches ?? []), career.players, season, "goals", playerIndex) : null,
  [open, compact, current, fixturesOverride, career.continentalFixtures, career.players, competition, season, playerIndex]);
  const fixtures = data?.matches ?? [], standings = data?.standings ?? [], leaders = data?.records ?? [];
  const highlights = (["goals", "assists", "cleanSheets", "rating"] as const).map(metric => ({
    metric, leader: rankCompetitionLeaders(leaders, metric)[0],
  }));
  return <details className="panel" open={initiallyOpen ? open : undefined} style={{ padding: 8 }} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary><strong>{competitionDisplayName(competition.name)}</strong> · {competition.continent} · {competition.complete ? "Completed" : "In progress"}</summary>
    {compact && !open && <div>
      {standings.slice(0, 3).map((row, i) => <div key={row.id}>{i + 1}. <button className="text-button" onClick={() => onClub(row.id)}>{clubNames.get(row.id) ?? row.id}</button> · {row.points} pts</div>)}
      {highlights.map(({ metric, leader }) => leader && <div key={metric}>
        <small>{{ goals: "Top scorer", assists: "Top assists", cleanSheets: "Clean sheets", rating: "Best rating" }[metric]} · </small>
        <button className="text-button" onClick={() => onPlayer(leader)}>{leader.name}</button> · {leader[metric]?.toFixed(metric === "rating" ? 2 : 0)}
      </div>)}
      {!standings.length && !leaders.length && <small>No results recorded yet.</small>}
    </div>}
    {open && <>
      {competition.winnerClubId && <p>Winner · {clubNames.get(competition.winnerClubId) ?? competition.winnerClubId}</p>}
      {standings.length > 0 && <><h4>League phase standings</h4><div className="data-table-wrap" style={{ maxHeight: 320, overflow: "auto" }}>
        <table className="data-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead>
          <tbody>{standings.map((r, i) => <tr key={r.id}><td>{i + 1}</td><td><button className="text-button" onClick={() => onClub(r.id)}>{clubNames.get(r.id) ?? r.id}</button></td><td>{r.played}</td><td>{r.goalsFor-r.goalsAgainst}</td><td>{r.points}</td></tr>)}</tbody>
        </table></div></>}
      <CompetitionLeaderboards rows={leaders} clubNames={clubNames} onPlayer={onPlayer}/>
      <h4>Recent results</h4>
      {fixtures.filter(f => f.played).sort((a,b) => b.date.localeCompare(a.date)).slice(0, 8).map(f => <div key={f.id}>
        {clubNames.get(f.homeClubId) ?? f.homeClubId} {f.homeGoals}–{f.awayGoals} {clubNames.get(f.awayClubId) ?? f.awayClubId} <small>· {f.date}</small>
      </div>)}
      {!fixtures.some(f => f.played) && <p>No results recorded yet.</p>}
    </>}
  </details>;
}
