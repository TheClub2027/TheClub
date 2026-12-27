"use client";
import { useMemo, useState } from "react";
import { CLUB_OPTIONS, getManagerJobVacancies, applyForManagerJob, getWorldwideManagerPressure, getManagerJobFit, getChairmanAssessment, getCareerFinancialEvidence, selectJobApplication, advanceToNextCalendarEvent, respondToManagerApproach } from "@/lib/game";
import type { Career } from "@/lib/game";
import { managerAdvert } from "@/lib/manager-recruitment";
import { getCalendarDate } from "@/lib/game";

export default function WorldwideJobs({ career, setCareer, onClub, onLeague }: { career: Career; setCareer: (career: Career) => void; onClub: (id:string) => void; onLeague: (id:string) => void }) {
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [tab, setTab] = useState<"vacancies" | "pressure" | "applications">("vacancies");
  const [limit, setLimit] = useState(30);
  const [worldNotice, setWorldNotice] = useState("");
  const openings = useMemo(() => getManagerJobVacancies(career, true), [career]);
  const pressure = useMemo(() => getWorldwideManagerPressure(career), [career]);
  const financialEvidence = useMemo(() => getCareerFinancialEvidence(career), [career]);
  const pressureById = useMemo(() => new Map(pressure.map(c => [c.id,c])), [pressure]);
  const openingsById = useMemo(() => new Map(openings.map(c => [c.id,c])), [openings]);
  const badges = useMemo(() => new Map(CLUB_OPTIONS.map(c => [c.id, c])), []);
  const countries = [...new Set(pressure.map(c => c.country))].sort();
  const leagues = [...new Map(pressure.filter(c => !country || c.country === country).map(c => [c.leagueId, c.leagueName])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  const matches = (c: {country: string; leagueId: string}) => (!country || c.country === country) && (!league || c.leagueId === league);
  const applications = career.jobApplications ?? [];
  const rows = (tab === "pressure" ? pressure : openings).filter(matches);
  return <section className="world-jobs panel">
    <header><div><p className="eyebrow">MANAGER MARKET</p><h2>Worldwide Jobs</h2><p>Explore vacancies, monitor managers and track your applications.</p></div></header>
    {(career.managerApproaches ?? []).filter(a => a.status === "Pending").map(a => <article className="jobs-note" key={a.id}><strong>Confidential Approach · {pressureById.get(a.clubId)?.name ?? a.clubId}</strong><p>The board would like to interview you. Respond by {a.expires}.</p><button className="button button-secondary" onClick={() => { const next = respondToManagerApproach(career, a.id, true); setCareer(next); setTab("applications"); }}>Accept Interview</button> <button className="button button-secondary" onClick={() => setCareer(respondToManagerApproach(career, a.id, false))}>Decline</button></article>)}
    {career.unemployed && <div className="jobs-note"><button type="button" className="button button-secondary" onClick={() => { const result = advanceToNextCalendarEvent(career); setCareer(result.career); setWorldNotice(result.message); }}>Advance to Next World Event</button> <span>{worldNotice}</span></div>}
    <nav className="planning-tabs" aria-label="Job market">
      {(["vacancies","pressure","applications"] as const).map(t => <button key={t} className={tab === t ? "active" : ""} onClick={() => {setTab(t); setLimit(30);}}>{t === "vacancies" ? "Vacancies" : t === "pressure" ? "Manager Pressure" : "My Applications"}</button>)}
    </nav>
    {tab !== "applications" && <div className="jobs-filters"><label>Country<select value={country} onChange={e => {setCountry(e.target.value); setLeague(""); setLimit(30);}}><option value="">All countries</option>{countries.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>League<select value={league} onChange={e => {setLeague(e.target.value); setLimit(30);}}><option value="">All leagues</option>{leagues.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>}
    {tab === "pressure" && <p className="jobs-note">Pressure reflects the club’s expectations and recent results where available. Low 0–34 · Moderate 35–59 · High 60–79 · Critical 80–100. Estimated profiles are marked. High pressure can indicate a possible opening.</p>}
    {tab === "vacancies" && <p className="jobs-note">Apply at any level. Clubs consider your record, experience, trophies and the step up in division. A shortlist leads to an interview; an offer requires a separate decision.</p>}
    {tab !== "applications" && <div className="jobs-table">
      {rows.slice(0,limit).map(c => {
        const detail = pressureById.get(c.id);
        const opening = openingsById.get(c.id);
        const fit = opening && tab === "vacancies" ? getManagerJobFit(career, opening) : null;
        const chairman = opening && tab === "vacancies" ? getChairmanAssessment(career, opening, financialEvidence) : null;
        const advert = opening && tab === "vacancies" ? managerAdvert({ ...career.clubs.find(x => x.id === c.id), ...opening }, getCalendarDate(career)) : null;
        const applied = applications.findLast(a => a.clubId === c.id && a.season === career.season && career.round - a.round < 5);
        return <article key={c.id} className="job-market-row">
          <div className="job-club"><svg className="job-club-badge" viewBox="0 0 32 38" aria-hidden="true"><path d="M2 2h28v17c0 8-7 14-14 17C9 33 2 27 2 19Z" fill={badges.get(c.id)?.colors[0] ?? "#35566a"} stroke="#d6b85e" strokeWidth="2"/><path d="M6 8h20v4H6zm0 8h20v4H6z" fill={badges.get(c.id)?.colors[1] ?? "#b8c9d0"}/><text x="16" y="28" textAnchor="middle" fill="#fff5d6" fontSize="7" fontWeight="bold">{(badges.get(c.id)?.shortName ?? c.name).slice(0,3).toUpperCase()}</text></svg><div><button type="button" className="text-button" onClick={()=>onClub(c.id)}>{c.name}</button><small>{c.country} · <button type="button" className="text-button" onClick={()=>onLeague(c.leagueId)}>{c.leagueName}</button></small><small>Ambition · {career.clubs.find(x=>x.id===c.id)?.ambition ?? (opening?.ambition ?? "See club profile")}</small></div></div>
          {tab === "vacancies" ? <div><small>Role status</small><strong>Vacant</strong><small>First-Team Manager</small>{advert && <details><summary>Job Advert</summary><p>Apply by {advert.deadline}</p><p>£{advert.salary[0].toLocaleString()}–£{advert.salary[1].toLocaleString()} / week</p><p>{advert.essential}. Desirable · {advert.desirable}</p><p>Priorities · {advert.philosophy.join(", ")}</p><p>Transfer budget · {advert.budget === null ? "Undisclosed" : `£${advert.budget.toLocaleString()}`}</p></details>}</div> :
            <div><small>Current manager</small><span>{detail?.managerName ?? "Position vacant"}</span></div>}
          <div><small>{tab === "vacancies" ? "Starting pressure" : "Manager pressure"}</small><strong>{detail?.pressure ?? 0}/100 · {detail?.level}</strong><div className="pressure-meter"><i style={{width:(detail?.pressure ?? 0) + "%"}}/></div><details><summary>Pressure explained</summary><p>{detail?.explanation}</p></details></div>
          {tab === "vacancies" && fit ? <div><small>Application fit</small><strong>{fit.band}</strong><details><summary>Why this rating?</summary>{fit.reasons.map(r => <p key={r}>{r}</p>)}{chairman?.evidence.map(e => <p key={e.label}>{e.label} · {Math.round(e.value)}/100 · priority {e.weight}</p>)}{chairman && <><p>Recorded transfer income · £{chairman.financial.income.toLocaleString()}</p><p>Recorded transfer spending · £{chairman.financial.spending.toLocaleString()}</p>{chairman.operating.statements > 0 ? <><p>Operating income · £{chairman.operating.income.toLocaleString()}</p><p>Operating costs · £{chairman.operating.expenditure.toLocaleString()}</p><p>Payroll · £{chairman.operating.wages.toLocaleString()} · {chairman.operating.wageShare === null ? "No income ratio available" : chairman.operating.wageShare + "% of income"}</p><p>Based on {chairman.operating.statements} attributed statements. Debt principal is excluded.</p></> : <p>No attributed operating statements available.</p>}<p>Season targets met · {chairman.seasonsMeetingTarget} / {chairman.trackedSeasonCount}</p>{chairman.financial.uncertain > 0 && <p>{chairman.financial.uncertain} legacy transfers could not be assigned to a specific spell.</p>}{chairman.homecoming && <p>{chairman.homecoming.description}.</p>}</>}{chairman?.experienceGate && <p>Comparable-level experience is required.</p>}{chairman?.licenceGate && <p>Senior coaching qualification required.</p>}</details></div>
            : <div><small>{detail?.estimated ? "Estimated assessment" : "Assessment"}</small><span>{detail?.explanation}</span></div>}
          {tab === "vacancies" && <button className="button button-secondary" disabled={Boolean(applied)} onClick={() => setCareer(applyForManagerJob(career,c.id))}>{applied ? "Applied" : "Apply for job"}</button>}
        </article>;
      })}
      {!rows.length && <p>No matching clubs.</p>}
      {rows.length > limit && <button className="button button-secondary" onClick={() => setLimit(n => n + 30)}>Show more</button>}
    </div>}
    {tab === "applications" && <div className="jobs-table">{applications.slice().reverse().map((a,i) => <article key={a.clubId + i}>
      <div><strong>{pressureById.get(a.clubId)?.name ?? a.clubId}</strong><small>Season {a.season} · Round {a.round}</small></div>
      <span>{a.status.replaceAll("-", " ")}</span><span>Assessment {a.score}/100</span>{career.jobInterviews?.[a.clubId]?.applicantCompetition && <small>{career.jobInterviews[a.clubId].applicantCompetition!.count} other applicants · shortlist threshold {career.jobInterviews[a.clubId].applicantCompetition!.shortlistThreshold}/100</small>}
      {career.jobInterviews?.[a.clubId] && <button className="button button-secondary" onClick={() => setCareer(selectJobApplication(career,a.clubId))}>Review</button>}
    </article>)}{!applications.length && <p>No applications submitted yet.</p>}</div>}
  </section>;
}
