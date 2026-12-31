"use client";
import { useState } from "react";
import type { Career } from "@/lib/game";
import { formatMoney, getReadableClubLabel } from "@/lib/game";
import { WORLD_COUNTRIES } from "@/lib/world-leagues";
import { competitionDisplayName } from "@/lib/competition-names";
import { backgroundCompetitionPayments } from "@/lib/background-competition-rewards";

export function BackgroundCupLedger({ career }: { career: Career }) {
  const [selected, setSelected] = useState("");
  const records = (career.worldLeagueHistory ?? []).flatMap(r => [
    ...(r.nationalCup && r.nationalCupTies?.length ? [{ season: r.season, countryIndex: r.countryIndex, summary: r, cup: r.nationalCup, ties: r.nationalCupTies, kind: "National" }] : []),
    ...(r.leagueCup && r.leagueCupTies?.length ? [{ season: r.season, countryIndex: r.countryIndex, summary: r, cup: r.leagueCup, ties: r.leagueCupTies, kind: "League" }] : [])
  ]).sort((a,b) => b.season-a.season || a.countryIndex-b.countryIndex || a.kind.localeCompare(b.kind));
  if (!records.length) return null;
  const key = (r: typeof records[number]) => r.season + ":" + r.countryIndex + ":" + r.kind;
  const record = records.find(r => key(r) === selected) ?? records[0];
  const name = competitionDisplayName(record.cup.competition);
  const payments = backgroundCompetitionPayments(record.summary).filter(p => p.competition === name);
  const total = Math.max(...record.ties.map(t => t[0]));
  const label = (id: string) => getReadableClubLabel(career, id);
  return <section className="panel cup-draw-ledger"><details><summary>World cup draw archive</summary>
    <label>Country and season <select className="compact-select" value={key(record)} onChange={e => setSelected(e.target.value)}>
      {records.map(r => <option key={key(r)} value={key(r)}>{WORLD_COUNTRIES[r.countryIndex]?.country} · {r.kind} cup · Season {r.season}</option>)}
    </select></label>
    <h3>{name}</h3>
    {Array.from({length:total}, (_,i) => <details key={i}><summary>Round {i+1}{i+1 === total ? " · Final" : ""}</summary>
      {record.ties.filter(t => t[0] === i+1).map(([round,home,away,hg,ag,winner,hp,ap]) => {
        const win = payments.find(p => p.clubId === winner && p.reason === "Round " + round + " win");
        const loser = winner === home ? away : home;
        const loss = payments.find(p => p.clubId === loser && p.reason === "Round " + round + " participation");
        return <div className="cup-draw-tie" key={home + ":" + away}><small>{label(winner)} advances</small>
          <span>{label(home)} {hg}–{ag} {label(away)}{hp !== undefined ? ` (pens ${hp}–${ap})` : ""}</span>
          <strong>{formatMoney(win?.amount ?? 0)} / {formatMoney(loss?.amount ?? 0)}</strong></div>;
      })}
    </details>)}
    <p>Amounts show the winner’s payment and the losing club’s participation payment.</p>
  </details></section>;
}
