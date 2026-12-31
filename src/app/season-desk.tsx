"use client";

import { useState } from "react";
import { formatMoney, getClub, getPlayerRelationshipMemory, getScoutingCost, scoutPlayer, type Career } from "@/lib/game";
import { getClubDirection } from "@/lib/club-direction";
import { continentalRegistration, saveContinentalList, continentalListDeadline, continentalKnockoutWindow, isContinentalListLocked, continentalCupTiedIds, saveContinentalMedicalReplacement, returnContinentalMedicalPlayer } from "@/lib/continental-registration";
import { germanLocalPlayerAudit } from "@/lib/local-player-audit";
import { forecastCash, getSeasonPlan, getPriorityCandidates, getRecruitmentPriorities, getSquadNeeds, registrationContext, saveRegistration, saveRecruitmentPriorities, italianRegistrationLocked, replaceItalianRegisteredPlayer, type CashScenario, type RecruitmentPriority } from "@/lib/season-planning";
import "./season-desk.css";

type Props = { career: Career; setCareer: (career: Career) => void };
type DeskProps = Props & { onNavigate: (view: "tactics" | "academy" | "finance" | "board" | "squad") => void };

export function SeasonDesk({ career, setCareer, onNavigate }: DeskProps) {
  const [tab, setTab] = useState<"Calendar" | "Registration" | "Recruitment" | "Club direction" | "Player relationships">("Calendar");
  const registration = registrationContext(career);
  const italianLocked = tab === "Registration" && italianRegistrationLocked(career);
  const continental = tab === "Registration" ? continentalRegistration(career, career.clubId) : null;
  const continentalDeadline = continental ? continentalListDeadline(career, career.clubId) : null;
  const continentalWindow = continental ? continentalKnockoutWindow(career, career.clubId) : null;
  const continentalLocked = continental ? isContinentalListLocked(career, career.clubId) : false;
  const cupTied = continental ? continentalCupTiedIds(career, career.clubId) : new Set<string>();
  const germanAudit = tab === "Registration" ? germanLocalPlayerAudit(career, career.clubId) : null;
  const [draft, setDraft] = useState<string[] | null>(null);
  const [italianOut, setItalianOut] = useState("");
  const [italianIn, setItalianIn] = useState("");
  const [continentalDraft, setContinentalDraft] = useState<string[] | null>(null);
  const [medicalOriginal, setMedicalOriginal] = useState("");
  const [medicalReplacement, setMedicalReplacement] = useState("");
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
      <div className="season-registration-list">{registration.senior.map(p => <label key={p.id}><input type="checkbox" disabled={italianLocked} checked={selected.includes(p.id)} onChange={e => {setDraft(e.target.checked ? [...selected, p.id] : selected.filter(id => id !== p.id)); setNotice("");}} /><span>{p.name}</span><span>{registration.policy.exemptUnderAge === 0 ? p.position : registration.clubTrained.has(p.id) ? "Club-trained" : registration.trained.has(p.id) ? "Homegrown" : "Non-homegrown"}</span></label>)}</div>
      {italianLocked ? <section><h3>Mid-Season Replacements</h3>
        <p>Outside the registration periods, goalkeeper replacements and up to two discretionary replacements are permitted. Departed players may also be replaced. Outfield changes take effect the next day; goalkeeper-for-goalkeeper changes can be used before kick-off.</p>
        <label>Remove<select value={italianOut} onChange={e => setItalianOut(e.target.value)}><option value="">Select registered player</option>{career.players.filter(p => registration.selected.has(p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Add<select value={italianIn} onChange={e => setItalianIn(e.target.value)}><option value="">Select senior player</option>{registration.senior.filter(p => !registration.selected.has(p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button disabled={!italianOut || !italianIn} onClick={() => { const next = replaceItalianRegisteredPlayer(career, italianOut, italianIn); if (next === career) setNotice("Replacement exceeds the permitted changes or squad limits."); else { setCareer(next); setDraft(null); setItalianOut(""); setItalianIn(""); setNotice(`Replacement filed · effective ${next.registrationPlansByClub?.[career.clubId]?.italianChanges?.at(-1)?.effectiveDate ?? "today"}.`); } }}>Register replacement</button>
      </section> : <button onClick={() => {const next = saveRegistration(career, selected); if (next === career) setNotice("Selection exceeds the senior or homegrown limits."); else {setCareer(next); setDraft(null); setNotice("League registration confirmed.");}}}>Confirm registration</button>}<p role="status">{notice}</p>
      {continental && <details><summary>Continental eligibility preview · {continental.listA.length} List A / {continental.listB.length} List B</summary>
<p>Select up to 25 List A players, including at least two goalkeepers. Three goalkeepers are required across both lists. Missing locally trained places reduce the maximum. Eligible List B players are added automatically.</p>
        {continentalDeadline && <p>Initial List A deadline · {continentalDeadline} at 23:59. {continentalLocked ? "List locked." : "Changes are open."}</p>}
        {continentalWindow && <p>Knockout registration · {continentalWindow.opens}–{continentalWindow.deadline} · up to three new List A players.</p>}
        {cupTied.size > 0 && <p>{career.players.filter(p => p.clubId === career.clubId && cupTied.has(p.id)).length} current players are cup-tied for the league phase.</p>}
        <div className="season-registration-list">{career.players.filter(p => p.clubId === career.clubId && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team")).filter(p => !continental.listB.some(b => b.id === p.id)).map(p => {
          const ids = continentalDraft ?? continental.listA.map(x => x.id);
          return <label key={p.id}><input type="checkbox" disabled={continentalLocked} checked={ids.includes(p.id)} onChange={e => setContinentalDraft(e.target.checked ? [...ids, p.id] : ids.filter(id => id !== p.id))} /><span>{p.name}</span><span>{p.position}</span></label>;
        })}</div>
        <p>{(continentalDraft ?? continental.listA).length} List A selected</p>
        <button disabled={continentalLocked} onClick={() => {const next = saveContinentalList(career, continentalDraft ?? continental.listA.map(p => p.id)); if (next === career) setNotice("Check local training quotas, goalkeeper requirements and the three-player knockout limit."); else {setCareer(next); setContinentalDraft(null); setNotice("Continental list confirmed.");}}}>Confirm continental list</button>
        <div className="season-registration-list">{continental.listB.map(p => <div key={p.id}><span>{p.name}</span><span>List B · {p.position}</span></div>)}</div>
        {continentalLocked && !continentalWindow && <section><h3>Medical Replacements</h3>
          <p>Goalkeepers require at least 30 days out. One outfield replacement is permitted through round two for an injury of at least 60 days. Local training requirements apply.</p>
          <label>Injured List A Player<select value={medicalOriginal} onChange={e => setMedicalOriginal(e.target.value)}><option value="">Select player</option>{continental.listA.filter(p => p.injury && p.injuryStartDate && (p.injuryInitialWeeks ?? 0) * 7 >= (p.position === "GK" ? 30 : 60)).map(p => <option key={p.id} value={p.id}>{p.name} · {p.position}</option>)}</select></label>
          <label>Replacement<select value={medicalReplacement} onChange={e => setMedicalReplacement(e.target.value)}><option value="">Select player</option>{career.players.filter(p => p.clubId === career.clubId && p.age >= 16 && !p.retired && !continental.eligibleIds.has(p.id) && !cupTied.has(p.id)).map(p => <option key={p.id} value={p.id}>{p.name} · {p.position}</option>)}</select></label>
          <button disabled={!medicalOriginal || !medicalReplacement} onClick={() => { const next = saveContinentalMedicalReplacement(career, medicalOriginal, medicalReplacement); if (next === career) setNotice("Medical duration, position, training quotas or replacement limits do not qualify."); else { setCareer(next); setMedicalOriginal(""); setMedicalReplacement(""); setNotice("Temporary medical replacement registered."); } }}>Register Medical Replacement</button>
          {(career.continentalMedicalReplacements?.[career.clubId] ?? []).filter(r => r.season === career.season).map(r => <p key={r.originalId}>Medical replacement · {career.players.find(p => p.id === r.replacementId)?.name} · {r.returned ? "Original player reinstated" : `Minimum absence ends ${r.eligibleFrom}`} {!r.returned && <button onClick={() => { const next = returnContinentalMedicalPlayer(career, r.originalId); if (next === career) setNotice("The minimum absence must end and the player must be fit."); else { setCareer(next); setNotice("Original player reinstated."); } }}>Reinstate Original</button>}</p>)}
        </section>}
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
  const forecastRows = (items: typeof months) => items.map(m => <tr key={m.month}><th scope="row">Month {m.month}</th><td>{formatMoney(m.income, true)}</td><td>{formatMoney(m.costs, true)}</td><td>{formatMoney(m.balance, true)}</td></tr>);
  return <section className="season-desk-panel cash-forecast">
    <header className="forecast-heading"><div><h2>12-Month Cash Forecast</h2><p>Projection based on recorded income, costs and current wages. Future transfers and prize changes are excluded.</p></div>
      <div className="season-desk-tabs">{(["Conservative", "Expected", "Optimistic"] as const).map(s => <button key={s} aria-pressed={scenario === s} onClick={() => setScenario(s)}>{s}</button>)}</div></header>
    <table className="cash-forecast-table"><caption className="sr-only">Monthly cash forecast</caption><thead><tr><th scope="col">Month</th><th scope="col">Income</th><th scope="col">Costs</th><th scope="col">Closing Balance</th></tr></thead><tbody>{forecastRows(months.slice(0, 3))}</tbody></table>
    <details className="forecast-full-year"><summary>Show Months 4–12</summary><table className="cash-forecast-table"><caption className="sr-only">Remaining monthly cash forecast</caption><thead><tr><th scope="col">Month</th><th scope="col">Income</th><th scope="col">Costs</th><th scope="col">Closing Balance</th></tr></thead><tbody>{forecastRows(months.slice(3))}</tbody></table></details>
  </section>;
}
