"use client";
import { useEffect, useMemo, useState } from "react";
import type { BackgroundManagerReview } from "@/lib/background-manager-review";
import { WORLD_LEAGUES } from "@/lib/world-leagues";
import { CLUB_OPTIONS, getManagerJobVacancies, applyForManagerJob, getWorldwideManagerPressure, getManagerJobFit, getChairmanAssessment, getCareerFinancialEvidence, selectJobApplication, advanceToNextCalendarEvent, respondToManagerApproach } from "@/lib/game";
import type { Career } from "@/lib/game";
import { managerJobSecurity } from "@/lib/manager-job-market";
import { managerAdvert } from "@/lib/manager-recruitment";
import { getCalendarDate } from "@/lib/game";
import { StaffPortrait } from "./player-portrait";

export default function WorldwideJobs({ career, setCareer, onClub, onLeague }: { career: Career; setCareer: (career: Career) => void; onClub: (id:string) => void; onLeague: (id:string) => void }) {
  const [country, setCountry] = useState("");
  const [league, setLeague] = useState("");
  const [security, setSecurity] = useState("");
  const [managerQuery, setManagerQuery] = useState("");
  const [tab, setTab] = useState<"vacancies" | "pressure" | "managers" | "applications">("managers");
  const [limit, setLimit] = useState(30);
  const [worldNotice, setWorldNotice] = useState("");
  const openings = useMemo(() => getManagerJobVacancies(career, true), [career]);
  const basePressure = useMemo(() => getWorldwideManagerPressure(career, true), [career]);
  const [liveReviews, setLiveReviews] = useState<Map<string, BackgroundManagerReview>>(new Map());
  const [reviewStatus, setReviewStatus] = useState("");
  useEffect(() => {
    setLiveReviews(new Map());
    setReviewStatus("");
    if (career.round <= 1 || tab === "applications" || typeof Worker === "undefined") return;
    const worldLeagueIds = new Set(WORLD_LEAGUES.map(l => l.id));
    const activeCountries = new Set(career.clubs.filter(c => worldLeagueIds.has(c.leagueId)).map(c => c.country));
    const byCountry = new Map<string, [string, { pressure: number }][]>();
    for (const club of basePressure) {
      if (activeCountries.has(club.country) || (country && club.country !== country)) continue;
      const entries = byCountry.get(club.country) ?? [];
      const stored = career.backgroundManagerAssessments?.[club.id];
      entries.push([club.id, { pressure: stored?.pressure ?? (club.estimated ? 24 : club.pressure) }]);
      byCountry.set(club.country, entries);
    }
    const countries = [...byCountry.keys()].sort();
    if (!countries.length) return;
    const worker = new Worker(new URL("./background-manager-review.worker.ts", import.meta.url));
    let index = 0;
    let batch: [string, BackgroundManagerReview][] = [];
    let failed = false;
    setReviewStatus("Loading current-season assessments…");
    const send = () => {
      if (index === countries.length) {
        setReviewStatus(failed ? "Some assessments could not be loaded." : "");
        worker.terminate(); return;
      }
      const next = countries[index++];
      worker.postMessage({ country: next, season: career.season, round: career.round - 1,
        overrides: career.worldLeagueOverrides ?? {}, previous: byCountry.get(next) ?? [] });
    };
    worker.onmessage = (event: MessageEvent<{ reviews: [string, BackgroundManagerReview][]; error?: boolean }>) => {
      failed ||= Boolean(event.data.error);
      batch.push(...event.data.reviews);
      if (index % 8 === 0 || index === countries.length) {
        const ready = batch; batch = [];
        setLiveReviews(previous => new Map([...previous, ...ready]));
      }
      send();
    };
    worker.onerror = () => { setReviewStatus("Current-season assessments could not be loaded."); worker.terminate(); };
    send();
    return () => worker.terminate();
  }, [basePressure, career.backgroundManagerAssessments, career.clubs, career.round, career.season, career.worldLeagueOverrides, country, tab]);
  const pressure = useMemo(() => basePressure.map(club => {
    const review = liveReviews.get(club.id);
    return review ? { ...club, pressure: review.pressure, estimated: false,
      level: review.pressure >= 80 ? "Critical" : review.pressure >= 60 ? "High" : review.pressure >= 35 ? "Moderate" : "Low",
      explanation: `Current league position ${review.position}, target top ${review.target}. Based on results played this season.` } : club;
  }).sort((a,b) => b.pressure - a.pressure || a.name.localeCompare(b.name)), [basePressure, liveReviews]);
  const financialEvidence = useMemo(() => getCareerFinancialEvidence(career), [career]);
  const pressureById = useMemo(() => new Map(pressure.map(c => [c.id,c])), [pressure]);
  const openingsById = useMemo(() => new Map(openings.map(c => [c.id,c])), [openings]);
  const badges = useMemo(() => new Map(CLUB_OPTIONS.map(c => [c.id, c])), []);
  const countries = [...new Set(pressure.map(c => c.country))].sort();
  const leagues = [...new Map(pressure.filter(c => !country || c.country === country).map(c => [c.leagueId, c.leagueName])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  const matches = (c: {country: string; leagueId: string}) => (!country || c.country === country) && (!league || c.leagueId === league);
  const applications = career.jobApplications ?? [];
  const managerRows = pressure.filter(matches)
    .filter(c => tab !== "managers" || !managerQuery.trim() || `${c.managerName} ${c.name} ${c.leagueName}`.toLowerCase().includes(managerQuery.trim().toLowerCase()))
    .filter(c => tab !== "managers" || (security ? (c.managerName === "Position vacant" ? "Vacant" : managerJobSecurity(c.pressure)) === security : c.managerName !== "Position vacant"))
    .sort((a,b) => tab === "managers" ? a.country.localeCompare(b.country) || a.leagueName.localeCompare(b.leagueName) || a.name.localeCompare(b.name) : 0);
  const rows = tab === "pressure" || tab === "managers" ? managerRows : openings.filter(matches);
  return <section className="world-jobs panel">
    <header><div><p className="eyebrow">MANAGER MARKET</p><h2>Worldwide Jobs</h2><p>Explore vacancies, monitor managers and track your applications.</p></div></header>
    {reviewStatus && <p role="status"><small>{reviewStatus}</small></p>}
    {(career.managerApproaches ?? []).filter(a => a.status === "Pending").map(a => <article className="jobs-note" key={a.id}><strong>Confidential Approach · {pressureById.get(a.clubId)?.name ?? a.clubId}</strong><p>The board would like to interview you. Respond by {a.expires}.</p><button className="button button-secondary" onClick={() => { const next = respondToManagerApproach(career, a.id, true); setCareer(next); setTab("applications"); }}>Accept Interview</button> <button className="button button-secondary" onClick={() => setCareer(respondToManagerApproach(career, a.id, false))}>Decline</button></article>)}
    {career.unemployed && <div className="jobs-note"><button type="button" className="button button-secondary" onClick={() => { const result = advanceToNextCalendarEvent(career); setCareer(result.career); setWorldNotice(result.message); }}>Advance to Next World Event</button> <span>{worldNotice}</span></div>}
    <nav className="planning-tabs" aria-label="Job market">
      {(["vacancies","managers","pressure","applications"] as const).map(t => <button key={t} className={tab === t ? "active" : ""} onClick={() => {setTab(t); setLimit(30);}}>{t === "vacancies" ? "Vacancies" : t === "managers" ? "Managers" : t === "pressure" ? "Manager Pressure" : "My Applications"}</button>)}
    </nav>
    {tab !== "applications" && <div className="jobs-filters"><label>Country<select value={country} onChange={e => {setCountry(e.target.value); setLeague(""); setLimit(30);}}><option value="">All countries</option>{countries.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>League<select value={league} onChange={e => {setLeague(e.target.value); setLimit(30);}}><option value="">All leagues</option>{leagues.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>}
    {tab === "managers" && <label className="jobs-security-filter">Search managers <input value={managerQuery} placeholder="Manager, club or league" onChange={e => { setManagerQuery(e.target.value); setLimit(30); }} /></label>}
    {tab === "managers" && <label className="jobs-security-filter">Job security <select value={security} onChange={e => {setSecurity(e.target.value); setLimit(30);}}><option value="">All security levels</option>{["Under Pressure","Vulnerable","Stable","Secure","Untouchable","Vacant"].map(value => <option key={value}>{value}</option>)}</select></label>}
    {tab === "managers" && <p className="jobs-note">Manager security reflects board pressure. Unfilled positions are shown separately. Filter by country or league to compare appointments.</p>}
    {tab === "pressure" && <p className="jobs-note">Pressure reflects the club’s expectations and recent results where available. Low 0–34 · Moderate 35–59 · High 60–79 · Critical 80–100. Estimated profiles are marked. High pressure can indicate a possible opening.</p>}
    {tab === "vacancies" && <p className="jobs-note">Apply at any level. Clubs consider your record, experience, trophies and the step up in division. A shortlist leads to an interview; an offer requires a separate decision.</p>}
    {tab === "vacancies" && <details className="jobs-note"><summary>Financial career record</summary>
      <p>Recorded operating statements across your appointments. Debt principal and capital purchases are excluded.</p>
      {(career.managerOperatingRecords ?? []).filter(record => career.managerCareerHistory?.some(a => a.id === record.appointmentId && a.clubId === record.clubId))
        .slice().sort((a,b) => b.season - a.season).map(record => <p key={`${record.appointmentId}-${record.season}`}>
          {career.managerCareerHistory?.find(a => a.id === record.appointmentId)?.clubName ?? record.clubId} · {record.season ? `Season ${record.season}` : "Legacy ledger"} · {record.statements} statements · Income £{record.income.toLocaleString("en-GB")} · Costs £{record.expenditure.toLocaleString("en-GB")} · Payroll £{record.wages.toLocaleString("en-GB")}
        </p>)}
      {!financialEvidence.operating.statements && <p>No attributed operating statements recorded yet.</p>}
    </details>}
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
            <div><small>Current manager</small><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              {detail?.managerName && detail.managerName !== "Position vacant" &&
                <StaffPortrait id={"manager:" + detail.managerName} name={detail.managerName} size="tiny" />}
              {detail?.managerName ?? "Position vacant"}</span></div>}
          <div><small>{tab === "vacancies" ? "Starting pressure" : "Manager pressure"}</small><strong>{detail?.pressure ?? 0}/100 · {tab === "managers" ? (detail?.managerName === "Position vacant" ? "Vacant" : managerJobSecurity(detail?.pressure ?? 0)) : detail?.level}</strong><div className={"pressure-meter security-" + managerJobSecurity(detail?.pressure ?? 0).toLowerCase().replaceAll(" ","-")}><i style={{width:(detail?.pressure ?? 0) + "%"}}/></div><details><summary>Pressure explained</summary><p>{detail?.explanation}</p></details></div>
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
