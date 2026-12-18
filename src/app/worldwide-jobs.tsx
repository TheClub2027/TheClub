"use client";
import { useMemo, useState } from "react";
import { getManagerJobVacancies, applyForManagerJob, getWorldwideManagerPressure } from "@/lib/game";
import type { Career } from "@/lib/game";

export default function WorldwideJobs({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [tab, setTab] = useState<"vacancies" | "pressure">("vacancies");
  const openings = useMemo(() => getManagerJobVacancies(career, true), [career]);
  const eligible = useMemo(() => new Set(getManagerJobVacancies(career).map(c => c.id)), [career]);
  const pressure = useMemo(() => getWorldwideManagerPressure(career), [career]);
  const all = [...openings, ...pressure];
  const countries = [...new Set(all.map(c => c.country))].sort();
  const leagues = [...new Set(all.filter(c => !country || c.country === country).map(c => c.leagueId))].sort();
  const active = Boolean(career.pendingJobInterview && ["shortlisted","in-progress","offered"].includes(career.pendingJobInterview.status));
  const matches = (c: {country: string; leagueId: string}) => (!country || c.country === country) && (!league || c.leagueId === league);
  return <section className="world-jobs panel">
    <header><div><p className="eyebrow">MANAGER MARKET</p><h2>Worldwide Jobs</h2><p>Open roles and managers under pressure across the football pyramid.</p></div></header>
    <nav className="planning-tabs"><button className={tab === "vacancies" ? "active" : ""} onClick={() => setTab("vacancies")}>Vacancies</button><button className={tab === "pressure" ? "active" : ""} onClick={() => setTab("pressure")}>Manager Pressure</button></nav>
    <div className="jobs-filters"><label>Country<select value={country} onChange={e => {setCountry(e.target.value); setLeague("");}}><option value="">All countries</option>{countries.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>League<select value={league} onChange={e => setLeague(e.target.value)}><option value="">All leagues</option>{leagues.map(l => <option key={l}>{l}</option>)}</select></label></div>
    {tab === "vacancies" ? <><p className="jobs-note">{career.unemployed ? "Applications are reviewed before an interview." : "You can browse openings while employed. Applications become available when unemployed."}</p>
      <div className="jobs-table">{openings.filter(matches).map(c => <article key={c.id}><div><strong>{c.name}</strong><small>{c.city} · {c.country}</small></div><span>{c.leagueName}</span><span>Reputation {c.reputation}</span><button className="button button-secondary" disabled={!career.unemployed || active || !eligible.has(c.id)} onClick={() => setCareer(applyForManagerJob(career,c.id))}>{!eligible.has(c.id) ? "Outside current level" : "Apply"}</button></article>)}</div>
      {!openings.some(matches) && <p>No vacancies match these filters.</p>}</> :
      <><p className="jobs-note">Pressure is an indicator of board scrutiny. A vacancy is not guaranteed. Estimated board profiles are used where a live club record is unavailable.</p><div className="jobs-table">{pressure.filter(matches).slice(0,100).map(c => <article key={c.id}><div><strong>{c.name}</strong><small>{c.country} · {c.leagueName}{c.estimated ? " · Estimated" : ""}</small></div><span>Board trust {c.trust}</span><div className="pressure-meter"><i style={{width: c.pressure + "%"}}/></div><strong>{c.pressure}/100</strong></article>)}</div>{!pressure.some(matches) && <p>No pressure records match these filters.</p>}</>}
  </section>;
}
