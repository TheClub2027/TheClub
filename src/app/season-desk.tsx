"use client";

import { useState } from "react";
import { formatMoney, getClub, getPlayerRelationshipMemory, getScoutingCost, scoutPlayer, type Career } from "@/lib/game";
import { getClubDirection } from "@/lib/club-direction";
import { continentalRegistration, saveContinentalList } from "@/lib/continental-registration";
import { germanLocalPlayerAudit } from "@/lib/local-player-audit";
import { forecastCash, getSeasonPlan, getPriorityCandidates, getRecruitmentPriorities, getSquadNeeds, registrationContext, saveRegistration, saveRecruitmentPriorities, type CashScenario, type RecruitmentPriority } from "@/lib/season-planning";
import "./season-desk.css";

type Props = { career: Career; setCareer: (career: Career) => void };
type DeskProps = Props & { onNavigate: (view: "tactics" | "academy" | "finance" | "board" | "squad") => void };

export function SeasonDesk({ career, setCareer, onNavigate }: DeskProps) {
  const [tab, setTab] = useState<"Calendar" | "Registration" | "Recruitment" | "Club direction" | "Player relationships">("Calendar");
  const registration = registrationContext(career);
  const continental = tab === "Registration" ? continentalRegistration(career, career.clubId) : null;
  const germanAudit = tab === "Registration" ? germanLocalPlayerAudit(career, career.clubId) : null;
  const [draft, setDraft] = useState<string[] | null>(null);
  const [continentalDraft, setContinentalDraft] = useState<string[] | null>(null);
  const [notice, setNotice] = useState("");
  const [position, setPosition] = useState<RecruitmentPriority["position"]>("DEF");
  const [age, setAge] = useState(25);
  const [fee, setFee] = useState(100000);
  const [note, setNote] = useState("");
  const plan = getSeasonPlan(career);
  const direction = getClubDirection(career);
  const selected = draft ?? [...registration.selected];
  const priorities = getRecruitmentPriorities(career);
  const update = (items: RecruitmentPriority[]) => setCareer(saveRecruitmentPriorities(career, items));
  return <section className="season-desk">
    <header><p className="eyebrow">CLUB PLANNING</p><h1>Season Planner</h1><p>Coordinate fixtures, registration and recruitment priorities for {getClub(career).name}.</p></header>
    <nav className="season-desk-tabs" aria-label="Season planner sections">{(["Calendar", "Registration", "Recruitment", "Club direction", "Player relationships"] as const).map(t => <button key={t} aria-pressed={tab === t} onClick={() => {setTab(t); setNotice("");}}>{t === "Club direction" ? "Club Direction" : t === "Player relationships" ? "Player Relationships" : t}</button>)}</nav>
    {tab === "Player relationships" && <article className="season-desk-panel"><h2>Player relationships</h2><p>Trust reflects your recorded conversations and negotiations. Players without recorded interactions start at 50.</p>
      <div className="season-fixture-list">{career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"))
        .map(p => ({ player: p, memory: getPlayerRelationshipMemory(career, p.id) })).sort((a, b) => a.memory.trust - b.memory.trust)
        .map(({player, memory}) => <div key={player.id}><strong>{player.name}</strong><span>{player.position}</span><b>{memory.trust}/100 trust</b><small>{memory.events[0]?.detail ?? "No conversations recorded"}</small></div>)}</div>
      <button onClick={() => onNavigate("squad")}>Review squad</button>
    </article>}
    {tab === "Club direction" && <article className="season-desk-panel"><h2>Board and club identity</h2>
      {direction ? <><p>Identity strength {direction.strength}/100 · Preferred manager: {direction.preferredManager}</p><div className="season-fixture-list">{direction.priorities.map((p, i) => <div key={p.title}><strong>{p.title}</strong><span>{p.value}</span><span>{p.measure}</span><button onClick={() => i === 1 ? setTab("Recruitment") : onNavigate((["tactics", "board", "academy", "board", "finance"] as const)[i])}>Review</button></div>)}</div></> : <p>No established club identity recorded yet.</p>}
    </article>}
    {tab === "Calendar" && <article className="season-desk-panel"><h2>Upcoming Fixtures</h2><p>Rest days are measured between scheduled fixtures.</p>
      {plan.fixtures.length ? <div className="season-fixture-table"><table><thead><tr>{["Date", "Fixture", "Competition", "Rest Days", "Workload"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{plan.fixtures.map(f => <tr key={f.id}><td><time>{f.date}</time></td><td><strong>{f.home ? "Home" : "Away"} · {f.opponent}</strong></td><td>{f.competition ?? "League"}</td><td>{f.restDays ?? "—"}</td><td>{f.workloadAdvice}</td></tr>)}</tbody></table></div> : <p>No upcoming fixtures scheduled.</p>}
    </article>}
    {tab === "Registration" && <article className="season-desk-panel"><h2>League registration</h2><p>The senior list allows {registration.policy.seniorLimit} players. {registration.policy.exemptUnderAge === 0 ? "All first-team licences count toward the limit." : registration.policy.country === "England" ? "Players born on or after the season’s under-21 cutoff are exempt." : registration.policy.exemptUnderAge === 23 ? "Players under 23 at the season cutoff are exempt." : "Players aged 21 and under are exempt."}{registration.policy.keepersExempt && " Goalkeepers are also exempt."}{registration.policy.countYoungLoans && " Incoming loans count toward the senior list regardless of age."}{registration.policy.nonHomegrownLimit !== null && ` Up to ${registration.policy.nonHomegrownLimit} senior players may be non-homegrown. Three domestic development seasons qualify.`}{registration.policy.clubTrainedTarget > 0 && ` ${registration.policy.clubTrainedTarget} places are reserved for club-trained players and ${registration.policy.associationTrainedTarget} for players trained elsewhere in the association.`}</p>
      <p>{registration.confirmed ? "Confirmed list" : "Automatic suggested list in use"} · {selected.length} senior players · {registration.exempt.length} exempt. Confirm your own list to override the suggestion.</p>
      {registration.errors.length > 0 && <div role="alert"><strong>Your saved list needs review.</strong>{registration.errors.map(error => <p key={error}>{error}</p>)}
        <button onClick={() => {const next = saveRegistration(career, [...registration.suggested]); if (next !== career) {setCareer(next); setDraft(null); setNotice("Suggested registration confirmed.");}}}>Use suggested list</button></div>}
      <div className="season-registration-list">{registration.senior.map(p => <label key={p.id}><input type="checkbox" checked={selected.includes(p.id)} onChange={e => {setDraft(e.target.checked ? [...selected, p.id] : selected.filter(id => id !== p.id)); setNotice("");}} /><span>{p.name}</span><span>{registration.policy.exemptUnderAge === 0 ? p.position : registration.clubTrained.has(p.id) ? "Club-trained" : registration.trained.has(p.id) ? "Homegrown" : "Non-homegrown"}</span></label>)}</div>
      <button onClick={() => {const next = saveRegistration(career, selected); if (next === career) setNotice("Selection exceeds the senior or homegrown limits."); else {setCareer(next); setDraft(null); setNotice("League registration confirmed.");}}}>Confirm registration</button><p role="status">{notice}</p>
      {continental && <details><summary>Continental eligibility preview · {continental.listA.length} List A / {continental.listB.length} List B</summary>
<p>Select up to 25 List A players, including at least two goalkeepers. Three goalkeepers are required across both lists. Missing locally trained places reduce the maximum. Eligible List B players are added automatically.</p>
        <div className="season-registration-list">{career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team")).filter(p => !continental.listB.some(b => b.id === p.id)).map(p => {
          const ids = continentalDraft ?? continental.listA.map(x => x.id);
          return <label key={p.id}><input type="checkbox" checked={ids.includes(p.id)} onChange={e => setContinentalDraft(e.target.checked ? [...ids, p.id] : ids.filter(id => id !== p.id))} /><span>{p.name}</span><span>{p.position}</span></label>;
        })}</div>
        <p>{(continentalDraft ?? continental.listA).length} List A selected</p>
        <button onClick={() => {const next = saveContinentalList(career, continentalDraft ?? continental.listA.map(p => p.id)); if (next === career) setNotice("Check local training quotas, two List A goalkeepers and three goalkeepers overall."); else {setCareer(next); setContinentalDraft(null); setNotice("Continental list confirmed.");}}}>Confirm continental list</button>
        <div className="season-registration-list">{continental.listB.map(p => <div key={p.id}><span>{p.name}</span><span>List B · {p.position}</span></div>)}</div>
      </details>}
      {germanAudit && <details><summary>German local-player licensing audit</summary>
        <p>{germanAudit.clubTrained.length} club-trained · {germanAudit.associationTrained.length} association-trained. Minimum eight local players, including four club-trained.</p>
        <p role="status">{germanAudit.missingLocal || germanAudit.missingClub ? `Shortfall: ${germanAudit.missingLocal} local and ${germanAudit.missingClub} club-trained.` : "Local-player thresholds met."}</p>
      </details>}
    </article>}
    {tab === "Recruitment" && <article className="season-desk-panel"><h2>Director of Football brief</h2><p>Save positional priorities for your recruitment team. Matching scouted players appear below.</p>
      <div className="season-fixture-list">{getSquadNeeds(career).map(g => <div key={g.position}><strong>{g.position}</strong><span>{g.count} senior players</span><span>{g.expiring} expiring</span><span>{g.young} developing</span><b>{g.priority}</b></div>)}</div>
      <form className="season-form" onSubmit={e => {e.preventDefault(); update([...priorities, {position, maxAge: age, maxFee: fee, note}]); setNote("");}}>
        <label>Position<select value={position} onChange={e => setPosition(e.target.value as typeof position)}>{["GK", "DEF", "MID", "FWD"].map(p => <option key={p}>{p}</option>)}</select></label>
        <label>Maximum age<input type="number" min={16} max={45} required value={age} onChange={e => setAge(Number(e.target.value))} /></label>
        <label>Maximum fee (£)<input type="number" min={0} required value={fee} onChange={e => setFee(Number(e.target.value))} /></label>
        <label>Notes<input maxLength={160} value={note} onChange={e => setNote(e.target.value)} /></label><button disabled={priorities.length >= 8}>Add priority</button>
      </form>
      <p role="status">{notice}</p>
      {priorities.map((p, i) => <div className="season-priority" key={i}><strong>{p.position} · age ≤ {p.maxAge} · {formatMoney(p.maxFee, true)}</strong><p>{p.note}</p>
        {getPriorityCandidates(career, p).map(r => <div className="season-candidate" key={r.player.id}><span>{r.player.name} · {formatMoney(r.value, true)}</span>
          <button onClick={() => {const next = scoutPlayer(career, r.player.id, true, "Comprehensive"); if (next !== career) {setCareer(next); setNotice("Updated scouting report commissioned.");} else setNotice("Report could not be commissioned. Check the scouting budget or existing assignment.");}}>Refresh report · {formatMoney(getScoutingCost(career, r.player.id, true, "Comprehensive"), true)}</button></div>)}
        <button onClick={() => update(priorities.filter((_, j) => j !== i))}>Remove priority</button></div>)}
    </article>}
  </section>;
}

export function CashForecast({ career }: { career: Career }) {
  const [scenario, setScenario] = useState<CashScenario>("Expected");
  const months = forecastCash(career, scenario);
  return <section className="season-desk-panel cash-forecast"><h2>12-month cash forecast</h2><p>Illustrative projection using recent recorded income and costs plus current player wages. Future transfers and prize changes are excluded.</p>
    <div className="season-desk-tabs">{(["Conservative", "Expected", "Optimistic"] as const).map(s => <button key={s} aria-pressed={scenario === s} onClick={() => setScenario(s)}>{s}</button>)}</div>
    <div className="season-fixture-list">{months.map(m => <div key={m.month}><strong>Month {m.month}</strong><span>Income {formatMoney(m.income, true)}</span><span>Costs {formatMoney(m.costs, true)}</span><b>{formatMoney(m.balance, true)}</b></div>)}</div>
  </section>;
}
