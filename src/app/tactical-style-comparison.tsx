"use client";
import { useState } from "react";
import { getClub, getNextFixture, type Career } from "@/lib/game";
import { compareTacticalStyles } from "@/lib/manager-studio";

export default function TacticalStyleComparison({ career }: { career: Career }) {
  const [result, setResult] = useState<{ career: Career; rows: ReturnType<typeof compareTacticalStyles> } | null>(null);
  const fixture = getNextFixture(career);
  const opponent = fixture && career.clubs.find(c => c.id === (fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId));
  const rows = result?.career === career ? result.rows : null;
  return <section className="panel card-pad tactical-style-comparison">
    <p className="eyebrow">TACTICAL COMPARISON</p><h2>Compare match approaches</h2>
    <p>{opponent ? getClub(career).name + " v " + opponent.name : "No upcoming opponent is scheduled."} · Estimates use paired simulations and current team strength. Actual match outcomes can differ.</p>
    <button type="button" className="button button-secondary" disabled={!fixture || !opponent} onClick={() => {
      if (fixture && opponent) setResult({ career, rows: compareTacticalStyles(career, fixture.homeClubId, fixture.awayClubId, 200) });
    }}>Run comparison</button>
    {rows && <table className="tactical-compare"><thead><tr><th>Approach</th><th>Win rate</th><th>Goals for / match</th><th>Goals against / match</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.style}><th>{row.style}{row.style === career.style ? " · Current" : ""}</th><td>{Math.round(row.wins / row.samples * 100)}%</td><td>{row.goalsFor.toFixed(2)}</td><td>{row.goalsAgainst.toFixed(2)}</td></tr>)}</tbody></table>}
    {rows && <small>200 paired samples per approach. Formation and other settings remain unchanged.</small>}
  </section>;
}
