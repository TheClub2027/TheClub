"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Career } from "@/lib/game";
import { archivedLeagueLeaders, type CompetitionLeader } from "@/lib/competition-overview";
import { competitionDisplayName } from "@/lib/competition-names";
import type { LeagueDefinition } from "@/lib/league-pyramid";
import type { RegionalTableRow } from "@/lib/regional-competition-tables";
import { CompetitionLeaderboards } from "./competition-leaderboards";

export function RegionalLeagueCard({ league, career, season, rows, round, active, live, clubNames, onClub, onPlayer, onLeague, onOpen, focused, initiallyOpen = false }: {
  league: LeagueDefinition; career: Career; season: number; rows?: RegionalTableRow[]; round?: number; active: boolean;
  live: readonly CompetitionLeader[]; clubNames: ReadonlyMap<string, string>; onClub: (id: string) => void;
  onPlayer: (p: CompetitionLeader) => void; onLeague: (id: string) => void; onOpen: () => void; focused: boolean; initiallyOpen?: boolean;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (focused && detailsRef.current) { detailsRef.current.open = true; setOpen(true); onOpen(); }
  }, [focused, onOpen]);
  const [background, setBackground] = useState<CompetitionLeader[]>([]);
  const [status, setStatus] = useState("");
  const current = season === career.season;
  const { country, id } = league;
  const gameRound = career.round;
  const overrides = career.worldLeagueOverrides;
  const summary = useMemo(() => (career.worldLeagueHistory ?? []).find(s => s.season === season && s.tables?.some(t => t.leagueId === id)),
    [career.worldLeagueHistory, season, id]);
  const localArchive = useMemo(() => (career.leagueHistory ?? []).find(a => a.season === season && a.leagueId === id),
    [career.leagueHistory, season, id]);
  useEffect(() => {
    setBackground([]);
    setStatus("");
    if (!open || (current && (active || gameRound <= 1)) || (!current && (localArchive || !summary))) return;
    if (typeof Worker === "undefined") { setStatus("Background rankings are unavailable on this device."); return; }
    setStatus("Loading player rankings…");
    const worker = new Worker(new URL("./regional-leaders.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<{ leaders?: CompetitionLeader[]; error?: boolean }>) => {
      setBackground(event.data.leaders ?? []);
      setStatus(event.data.error ? "Player rankings could not be loaded." : "");
      worker.terminate();
    };
    worker.onerror = () => { setStatus("Player rankings could not be loaded."); worker.terminate(); };
    worker.postMessage({ mode: current ? "leaders" : "archive", summary, country, leagueId: id, season, round: gameRound - 1, overrides: overrides ?? {} });
    return () => worker.terminate();
  }, [open, current, active, gameRound, country, id, season, overrides, summary, localArchive]);
  const records = useMemo(() => {
    if (!open) return [];
    if (current) return active ? live.filter(p => p.leagueId === id) : background;
    return localArchive ? archivedLeagueLeaders(localArchive) : background;
  }, [open, current, active, live, id, background, localArchive]);
  return <details ref={detailsRef} open={initiallyOpen ? open : undefined} id={(initiallyOpen ? "regional-desk-" : "regional-league-") + id} className="panel" style={{ padding: 8, scrollMarginTop: 72 }} onToggle={e => { setOpen(e.currentTarget.open); if (e.currentTarget.open) onOpen(); }}>
    <summary><strong>{competitionDisplayName(league.name)}</strong> <small>· {country} · Tier {league.tier}</small></summary>
    {open && <>
      {round !== undefined && <small>Round {round} · background simulation</small>}
      {rows?.length ? <div className="data-table-wrap" style={{ maxHeight: 320, overflow: "auto" }}>
        <table className="data-table"><thead><tr><th>Pos</th><th>Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={r.clubId || r.club}><td>{i+1}</td><td>{r.clubId
            ? <button className="text-button" onClick={() => onClub(r.clubId)}>{r.club}</button> : r.club}</td>
            <td>{r.played}</td><td>{r.goalsFor-r.goalsAgainst}</td><td>{r.points}</td></tr>)}</tbody>
        </table></div> : <p>{current && !active ? "Standings are loading or have not been recorded yet." : "No standings recorded yet."}</p>}
      <CompetitionLeaderboards rows={records} clubNames={clubNames} onPlayer={onPlayer} status={status}/>
      <button className="text-button" onClick={() => onLeague(id)}>Open league</button>
    </>}
  </details>;
}
