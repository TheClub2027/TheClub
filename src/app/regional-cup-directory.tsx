"use client";

import { useEffect, useMemo, useState } from "react";
import type { Career } from "@/lib/game";
import { WORLD_COUNTRIES } from "@/lib/world-leagues";
import { competitionDisplayName } from "@/lib/competition-names";
import type { backgroundCountryCups } from "@/lib/world-season-simulation";

/** Load domestic cup draws for the selected country only. */
export function RegionalCupDirectory({ career, region, season, clubNames, selectedCountry = "" }: {
  career: Career; region: string; season: number; clubNames: ReadonlyMap<string, string>; selectedCountry?: string;
}) {
  const countries = useMemo(() => WORLD_COUNTRIES.filter(c => region === "World" || c.continent === region).map(c => c.country).sort(), [region]);
  const [localCountry, setCountry] = useState(() => {
    const managed = career.clubs.find(c => c.id === career.clubId)?.country;
    return managed && countries.includes(managed) ? managed : countries[0] ?? "";
  });
  const country = countries.includes(selectedCountry) ? selectedCountry : localCountry;
  const [cups, setCups] = useState<ReturnType<typeof backgroundCountryCups>>([]);
  const [status, setStatus] = useState("");
  const current = season === career.season;
  const active = career.clubs.some(c => c.country === country);
  const round = career.round;
  const overrides = career.worldLeagueOverrides;
  useEffect(() => {
    setCups([]); setStatus("");
    if (!country || !current || active) return;
    if (typeof Worker === "undefined") { setStatus("Domestic cup draws are unavailable on this device."); return; }
    setStatus("Loading cup draws…");
    const worker = new Worker(new URL("./regional-leaders.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<{ cups?: ReturnType<typeof backgroundCountryCups>; error?: boolean }>) => {
      setCups(event.data.cups ?? []); setStatus(event.data.error ? "Cup draws could not be loaded." : ""); worker.terminate();
    };
    worker.onerror = () => { setStatus("Cup draws could not be loaded."); worker.terminate(); };
    const elapsed = Math.floor((Date.parse((career.calendarDate ?? `${2025 + season}-07-01`) + "T00:00:00Z")
      - Date.parse(`${2025 + season}-08-08T00:00:00Z`)) / 86_400_000);
    worker.postMessage({ mode: "cups", country, season, round: elapsed, overrides: overrides ?? {} });
    return () => worker.terminate();
  }, [country, current, active, season, round, overrides, career.calendarDate]);
  const domestic = (current ? career.domesticCup ? [career.domesticCup] : [] : career.domesticCupHistory ?? [])
    .filter(c => c.country === country && c.season === season);
  const localCups = (current ? career.continentalCompetitions ?? [] : career.continentalHistory ?? [])
    .filter(c => c.country === country && c.season === season && (c.scope === "national-cup" || c.scope === "league-cup" || c.scope === "lower-league-cup"));
  const archivedCups = useMemo(() => current ? [] : (career.worldLeagueHistory ?? [])
    .filter(s => s.season === season && WORLD_COUNTRIES[s.countryIndex]?.country === country)
    .flatMap(s => [
      { final: s.nationalCup, ties: s.nationalCupTies ?? [] },
      { final: s.leagueCup, ties: s.leagueCupTies ?? [] },
    ].flatMap(c => c.final ? [{ name: c.final.competition, winner: c.final.championClubId, ties: c.ties }] : [])),
  [current, career.worldLeagueHistory, season, country]);
  const name = (id: string) => clubNames.get(id) ?? id;
  return <section aria-label="Domestic cups by country">
    <h3>Domestic cups</h3>
    <label>Country <select className="compact-select" disabled={Boolean(selectedCountry)} value={countries.includes(country) ? country : ""} onChange={e => setCountry(e.target.value)}>
      <option value="">Choose a country</option>{countries.map(c => <option key={c}>{c}</option>)}
    </select></label>
    {status && <p role="status">{status}</p>}
    {domestic.map(c => <article className="panel" key={c.name} style={{ padding: 8 }}>
      <strong>{competitionDisplayName(c.name)}</strong> · {c.complete ? `Winner · ${name(c.winnerClubId ?? "Unrecorded")}` : `Round ${c.round} of ${c.totalRounds}`}
      {c.final && <div>Final · {name(c.final.homeClubId)} {c.final.homeGoals}–{c.final.awayGoals} {name(c.final.awayClubId)}</div>}
    </article>)}
    {localCups.map(c => <details className="panel" key={c.name} style={{ padding: 8 }}><summary>{competitionDisplayName(c.name)} · {c.complete ? "Completed" : "In progress"}</summary>
      {c.winnerClubId && <p>Winner · {name(c.winnerClubId)}</p>}
      {(current ? (career.continentalFixtures ?? []).filter(f => f.competitionName === c.name && f.season === season) : c.matches ?? [])
        .filter(f => f.played).sort((a,b) => b.date.localeCompare(a.date)).slice(0,12).map(f => <div key={f.id}>{name(f.homeClubId)} {f.homeGoals}–{f.awayGoals} {name(f.awayClubId)}</div>)}
    </details>)}
    {cups.map(c => <details className="panel" key={c.name} style={{ padding: 8 }}><summary>{competitionDisplayName(c.name)} · {c.championClubId ? "Completed" : "In progress"}</summary>
      {c.championClubId && <p>Winner · {name(c.championClubId)}</p>}
      {c.ties.map(([round, home, away, hg, ag, , hp, ap]) => <div key={`${round}:${home}:${away}`}>R{round} · {name(home)} {hg}–{ag} {name(away)}{hp !== undefined ? ` (${hp}–${ap} pens)` : ""}</div>)}
      {!c.ties.length && <p>No completed ties recorded yet.</p>}
    </details>)}
    {archivedCups.map(c => <details className="panel" key={c.name} style={{ padding: 8 }}><summary>{competitionDisplayName(c.name)} · Completed</summary>
      <p>Winner · {name(c.winner)}</p>
      {c.ties.map(([round, home, away, hg, ag, , hp, ap]) => <div key={`${round}:${home}:${away}`}>R{round} · {name(home)} {hg}–{ag} {name(away)}{hp !== undefined ? ` (${hp}–${ap} pens)` : ""}</div>)}
    </details>)}
    {country && countries.includes(country) && !current && !domestic.length && !localCups.length && !archivedCups.length && <p>No archived domestic cup records available for this country and season.</p>}
    {country && countries.includes(country) && current && active && !domestic.length && !localCups.length && <p>No domestic cup records available for this country.</p>}
  </section>;
}
