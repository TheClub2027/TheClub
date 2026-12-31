"use client";

import { useEffect, useMemo, useState } from "react";
import { CLUB_OPTIONS, type Career, type LeagueSeasonArchive } from "@/lib/game";
import { archivedLeagueLeaders, liveLeagueLeaders, type CompetitionLeader } from "@/lib/competition-overview";
import { CompetitionLeaderboards } from "./competition-leaderboards";

export function LeagueProfileLeaders({ career, leagueId, country, archive, active, onPlayer }: {
  career: Career; leagueId: string; country: string; archive?: LeagueSeasonArchive; active: boolean; onPlayer: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [background, setBackground] = useState<CompetitionLeader[]>([]);
  const [status, setStatus] = useState("");
  const season = career.season, round = career.round, overrides = career.worldLeagueOverrides;
  useEffect(() => {
    setBackground([]); setStatus("");
    if (!open || archive || active || country === "England" || round <= 1) return;
    if (typeof Worker === "undefined") { setStatus("Background rankings are unavailable on this device."); return; }
    setStatus("Loading player rankings…");
    const worker = new Worker(new URL("./regional-leaders.worker.ts", import.meta.url));
    worker.onmessage = (e: MessageEvent<{ leaders?: CompetitionLeader[]; error?: boolean }>) => {
      setBackground(e.data.leaders ?? []); setStatus(e.data.error ? "Player rankings could not be loaded." : ""); worker.terminate();
    };
    worker.onerror = () => { setStatus("Player rankings could not be loaded."); worker.terminate(); };
    worker.postMessage({ mode: "leaders", country, leagueId, season, round: round - 1, overrides: overrides ?? {} });
    return () => worker.terminate();
  }, [open, archive, active, country, leagueId, season, round, overrides]);
  const rows = useMemo(() => !open ? [] : archive ? archivedLeagueLeaders(archive)
    : active ? liveLeagueLeaders(career.fixtures.filter(f => f.leagueId === leagueId), career.players, season) : background,
    [open, archive, active, career.fixtures, career.players, leagueId, season, background]);
  const names = useMemo(() => new Map([...CLUB_OPTIONS.map(c => [c.id, c.name] as const),
    ...career.clubs.map(c => [c.id, c.name] as const)]), [career.clubs]);
  const known = useMemo(() => new Set(career.players.map(p => p.id)), [career.players]);
  const [preview, setPreview] = useState<CompetitionLeader | null>(null);
  return <details className="panel" style={{ padding: 8 }} onToggle={e => setOpen(e.currentTarget.open)}>
    <summary><strong>League player rankings</strong></summary>
    {open && <><CompetitionLeaderboards rows={rows} clubNames={names} status={status} onPlayer={p => known.has(p.id) ? onPlayer(p.id) : setPreview(p)}/>
      {preview && <article className="panel" style={{ padding: 8 }}><button className="text-button" onClick={() => setPreview(null)}>Close record</button>
        <h4>{preview.name}</h4><p>{names.get(preview.clubId) ?? preview.clubId} · {preview.appearances} appearances · {preview.goals} goals · {preview.assists} assists · {preview.cleanSheets} clean sheets · {preview.rating?.toFixed(2) ?? "—"} rating</p>
      </article>}</>}
  </details>;
}
