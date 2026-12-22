"use client";
import { developmentOpinion } from "@/lib/development-opinion";
import { useMemo, useState } from "react";
import EvidenceDesk from "./evidence-desk";
import type { DecisionDestination } from "@/lib/decision-intelligence";
import { getClub, getCalendarDate, getTeamTacticalExecution, getPlayerTrainingOptions, setPlayerTraining, upgradeClubFacility, getClubFacilityUpgradeCost, type Career } from "@/lib/game";
import { STUDIO_WIDGETS, getStudioBrief, runMatchCalibration, compareTacticalStyles, saveStudioWidgets, saveDevelopmentPlan, reviewDevelopmentPlan, saveRecruitmentNote, setSharedOperators, handoffControl, type StudioWidget } from "@/lib/manager-studio";
import { getStaffMeeting, getMatchDebrief, getLoanDesk } from "@/lib/management-desk";
import { assessDressingRoom } from "@/lib/dressing-room-assessment";
import { getReviewActions, applyReviewFocus } from "@/lib/season-planning";
import { projectCareerScenario, getSeasonStorylines } from "@/lib/career-scenarios";

type Destination = DecisionDestination | "inbox" | "scouting" | "training" | "season-desk" | "archive" | "analytics" | "management-desk";
const tabs = ["Dashboard", "Match Lab", "Recruitment", "Development", "Dressing Room", "Season Plan", "Club Operations", "Career & Media", "Evidence Desk", "Shared Control"] as const;
const destinationLabels: Partial<Record<Destination, string>> = {
  inbox: "Inbox", tactics: "Tactics", squad: "Squad", scouting: "Scouting", transfers: "Transfers", training: "Training",
  medical: "Medical", "season-desk": "Season Planner", stadium: "Club Facilities", finance: "Finances",
  newsroom: "Newsroom", archive: "Club Archive", analytics: "Analytics", "management-desk": "Management Desk",
};
const money = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
export default function ManagerStudio({ career, setCareer, onNavigate, onOpenDecision }: { career: Career; setCareer: (c: Career) => void; onNavigate: (d: Destination) => void; onOpenDecision: (id: string) => void }) {
  const [tab, setTab] = useState<typeof tabs[number]>("Dashboard");
  const [editing, setEditing] = useState(false);
  const [scenario, setScenario] = useState<"Conservative" | "Expected" | "Optimistic">("Expected");
  const [calibration, setCalibration] = useState<ReturnType<typeof runMatchCalibration> | null>(null);
  const [styleComparison, setStyleComparison] = useState<ReturnType<typeof compareTacticalStyles> | null>(null);
  const [position, setPosition] = useState("DEF");
  const [note, setNote] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [focus, setFocus] = useState("");
  const [names, setNames] = useState("Manager 1, Manager 2");
  const [notice, setNotice] = useState("");
  const [spend, setSpend] = useState(0);
  const [wageChange, setWageChange] = useState(0);
  const [attendance, setAttendance] = useState(0);
  const club = getClub(career);
  const brief = useMemo(() => getStudioBrief(career, scenario), [career, scenario]);
  const execution = tab === "Match Lab" ? getTeamTacticalExecution(career) : null;
  const widgets = career.managerStudio?.widgets ?? [...STUDIO_WIDGETS];
  const squad = career.players.filter(p => p.clubId === club.id && !p.retired);
  const player = squad.find(p => p.id === playerId);
  const shared = career.managerStudio?.shared;
  const go = (d: Destination) => <button type="button" onClick={() => onNavigate(d)}>Open {destinationLabels[d] ?? d}</button>;
  const toggle = (w: StudioWidget) => setCareer(saveStudioWidgets(career, widgets.includes(w) ? widgets.filter(x => x !== w) : [...widgets, w]));
  const staff = tab === "Club Operations" ? getStaffMeeting(career) : null;
  const debrief = tab === "Career & Media" ? getMatchDebrief(career) : null;
  const review = tab === "Career & Media" ? getReviewActions(career) : null;
  const loans = tab === "Development" ? getLoanDesk(career) : [];
  const projection = tab === "Recruitment" || tab === "Club Operations" ? projectCareerScenario(career, { transferSpend: spend, weeklyWageChange: wageChange, attendanceChange: attendance, pointsChange: 0 }) : null;
  const cashProjection = tab === "Club Operations" ? projectCareerScenario(career, { transferSpend: 0, weeklyWageChange: 0, attendanceChange: attendance, pointsChange: 0 }) : null;
  return <section className="manager-studio">
    <header className="studio-header"><div><span className="studio-kicker">Manager Workspace</span><h1>Manager Studio</h1><p>Plan, review and act on the club’s current situation.</p></div><strong className="studio-club">{club.name}</strong></header>
    <nav aria-label="Manager Studio sections">{tabs.map(t => <button type="button" key={t} aria-pressed={tab === t} onClick={() => { setTab(t); setNotice(""); setCalibration(null); }}>{t}</button>)}</nav>
    {tab === "Dashboard" && <>
      <div className="studio-heading"><h2>Club Dashboard</h2><button onClick={() => setEditing(!editing)}>{editing ? "Done" : "Customize Dashboard"}</button></div>
      {editing && <div className="studio-options">{STUDIO_WIDGETS.map(w => <label key={w}><input type="checkbox" checked={widgets.includes(w)} onChange={() => toggle(w)} />{w}</label>)}</div>}
      {!widgets.length && <p>No dashboard cards selected. Choose Customize Dashboard to add cards.</p>}
      <div className="studio-grid">{widgets.map(w => <article key={w}><span className="studio-kicker">{w}</span>
        {w === "Next Fixture" && <><h3>{brief.next?.opponent ?? "No fixture scheduled"}</h3><p>{brief.next ? `${brief.next.date} · ${brief.next.home ? "Home" : "Away"}` : "Check the season calendar."}</p>{go("season-desk")}</>}
        {w === "Squad Readiness" && <><h3>{brief.fit}% Condition</h3><p>{brief.lowMorale} players with low morale</p>{go("squad")}</>}
        {w === "Recruitment" && <><h3>{brief.recruits.length} Known Targets</h3><p>{brief.needs.filter(n => n.priority !== "Covered").length} positions need review</p><button onClick={() => setTab("Recruitment")}>Review Priorities</button></>}
        {w === "Development" && <><h3>{brief.development.filter(p => p.recommendation === "Review senior pathway").length} Pathway Reviews</h3><button onClick={() => setTab("Development")}>Review Development</button></>}
        {w === "Finances" && <><h3>{money(club.balance)}</h3><p>Current balance</p>{go("finance")}</>}
        {w === "Ground" && <><h3>{brief.ground.stadiumName}</h3><p>{brief.ground.capacity.toLocaleString("en-GB")} capacity</p>{go("stadium")}</>}
      </article>)}</div>
    </>}
    {tab === "Match Lab" && <><h2>Tactical Execution</h2><p>Estimated ability to carry out the current plan. Match outcomes still depend on the opposition and events.</p>
      <article><h3>{career.formation} · {execution?.average ?? 0}/100 Execution</h3><p>Familiarity {career.tacticalFamiliarity ?? 55} · Match adjustment {execution?.matchImpact ?? 0}</p>
        {execution?.individuals.map(p => <div className="studio-row" key={p.id}><span>{squad.find(x => x.id === p.id)?.name ?? p.id}</span><progress max={100} value={p.execution} /><strong>{p.execution}</strong></div>)}{go("tactics")}</article>
      <article><h3>Scoreline Calibration</h3><p>Sample 1,000 scorelines against the next opponent using the current team strengths. This check does not advance the season.</p>
        <button disabled={!brief.next} onClick={() => { if (brief.next) setCalibration(runMatchCalibration(career, brief.next.home ? club.id : brief.next.homeClubId, brief.next.home ? brief.next.awayClubId : club.id)); }}>Run Scoreline Check</button>
        {calibration && <div className="studio-options"><span>Home wins {calibration.home}</span><span>Draws {calibration.draws}</span><span>Away wins {calibration.away}</span><span>Goals per game {calibration.homeGoals.toFixed(2)}–{calibration.awayGoals.toFixed(2)}</span><span>Expected {calibration.expectedHome.toFixed(2)}–{calibration.expectedAway.toFixed(2)}</span></div>}
        <button disabled={!brief.next} onClick={() => { if (brief.next) setStyleComparison(compareTacticalStyles(career,brief.next.home ? club.id : brief.next.homeClubId,brief.next.home ? brief.next.awayClubId : club.id)); }}>Compare Tactical Styles</button>
        {styleComparison && <><p>500 paired scoreline samples per style. This estimates results from team strength and tactical adjustments.</p>{styleComparison.map(s => <div className="studio-row" key={s.style}><strong>{s.style}</strong><span>{s.wins} W · {s.draws} D · {s.losses} L</span><span>{s.goalsFor.toFixed(2)}–{s.goalsAgainst.toFixed(2)} goals/game</span></div>)}</>}</article>
    </>}
    {tab === "Recruitment" && <><h2>Recruitment Meeting</h2><div className="studio-grid">{brief.needs.map(n => <article key={n.position}><span className="studio-kicker">{n.position}</span><h3>{n.priority}</h3><p>{n.count} players · {n.expiring} expiring · {n.young} young prospects</p></article>)}</div>
      <article><h3>Record a Recruitment Decision</h3><label>Position<select value={position} onChange={e => setPosition(e.target.value)}>{["GK","DEF","MID","FWD"].map(p => <option key={p}>{p}</option>)}</select></label><label>Meeting Note<input value={note} maxLength={300} onChange={e => setNote(e.target.value)} placeholder="e.g. Prioritise a left-sided defender" /></label>
      <button disabled={!note.trim()} onClick={() => { setCareer(saveRecruitmentNote(career, position, note)); setNote(""); setNotice("Recruitment decision saved."); }}>Save Decision</button>
      {(career.managerStudio?.recruitmentNotes ?? []).filter(n => n.clubId === club.id).slice().reverse().slice(0, 8).map((n, i) => <p key={i}>{n.date} · {n.position} · {n.note}</p>)}</article>
      <article><h3>Known Targets</h3>{brief.recruits.slice(0, 12).map(p => <p key={p.id}>{p.name} · {p.position} · {p.report ? "Report available" : "Awaiting report"}</p>)}{go("scouting")} {go("transfers")}</article>
      <article><h3>Transfer Strategy</h3><p>Estimate the annual effect of proposed fees and wage changes.</p><label>Proposed Fees (£)<input type="number" min={0} value={spend} onChange={e => setSpend(Math.max(0, Number(e.target.value)))} /></label>
      <label>Weekly Wage Change (£)<input type="number" value={wageChange} onChange={e => setWageChange(Number(e.target.value))} /></label>
      <p>{projection?.affordable ? "Within transfer budget" : "Exceeds transfer budget"} · Remaining {money(projection?.remainingBudget ?? 0)}</p>
      <p>Projected annual net change {money(projection?.netChange ?? 0)} · Planning estimate</p>
      <button onClick={() => { setNote(`Plan fees ${money(spend)}; weekly wage change ${money(wageChange)}.`); setNotice("Transfer scenario copied into the meeting note. Save the decision to keep it."); }}>Copy To Meeting Note</button></article></>}
    {tab === "Development" && <><h2>Player Development Plans</h2><article><label>Player<select value={playerId} onChange={e => { setPlayerId(e.target.value); setFocus(""); }}><option value="">Select player</option>{squad.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      {player && <><p>{player.name} · Ability {player.overall} · {developmentOpinion(player.potential, 75)}</p><label>Training Focus<select value={focus || player.trainingFocus} onChange={e => setFocus(e.target.value)}>{getPlayerTrainingOptions(player).map(f => <option key={f}>{f}</option>)}</select></label>
      <button disabled={!!career.activeMatch} onClick={() => { const chosen = focus || player.trainingFocus; setCareer(saveDevelopmentPlan(setPlayerTraining(career, player.id, chosen), player.id, chosen)); setNotice("Training focus and 28-day review saved."); }}>Save Development Plan</button>
      {career.managerStudio?.developmentPlans?.[player.id] && <><p>Review due {career.managerStudio.developmentPlans[player.id].reviewDate} · Ability change {player.overall - career.managerStudio.developmentPlans[player.id].startingAbility}</p>
        {career.managerStudio.developmentPlans[player.id].reviewed ? <p>Reviewed {career.managerStudio.developmentPlans[player.id].reviewed}</p> : <button onClick={() => { setCareer(reviewDevelopmentPlan(career, player.id)); setNotice("Development review recorded."); }}>Record Review</button>}</>}</>}</article>
      <article><h3>Loan Pathways</h3>{loans.length ? loans.map(({loan, report}) => <p key={loan.id}>{loan.playerName} · {loan.loanClubName} · {report?.recommendation ?? "No report available"}</p>) : <p>No active outgoing loans.</p>}{go("training")} {go("management-desk")}</article></>}
    {tab === "Dressing Room" && <><h2>Dressing Room Indicators</h2><div className="studio-grid">{assessDressingRoom(career).map(m => <article key={m.label}><h3>{m.label} · {m.value}/100</h3><progress max={100} value={m.value} /><p>{m.detail}</p></article>)}</div>{go("management-desk")}</>}
    {tab === "Season Plan" && <><h2>Season Strategy</h2><article><h3>Fixture Congestion</h3><p>{brief.busy} short turnarounds in the next 12 scheduled matches.</p>{go("season-desk")} {go("tactics")}</article></>}
    {tab === "Club Operations" && <><h2>Investment & Staff</h2><article><h3>Ground Outlook</h3><p>{brief.ground.stadiumName} · {brief.ground.capacity.toLocaleString("en-GB")} seats</p><p>{brief.ground.occupancy === null ? "No recorded home attendance yet." : `Last home occupancy ${Math.round(brief.ground.occupancy * 100)}% on ${brief.ground.date}`}</p>{go("stadium")}</article>
      <article><h3>Facility Investment</h3><p>Upgrade club facilities using the current balance.</p>{(["trainingLevel","academyLevel","scoutLevel"] as const).map(f => <div className="studio-row studio-investment" key={f}><strong>{f === "trainingLevel" ? "Training" : f === "academyLevel" ? "Academy" : "Scouting"}</strong><span>Level {club[f]}/20</span><button type="button" disabled={club[f] >= 20 || club.balance < getClubFacilityUpgradeCost(club[f], f) || !!career.activeMatch} onClick={() => { setCareer(upgradeClubFacility(career, f)); setNotice("Facility investment completed."); }}>Upgrade · {money(getClubFacilityUpgradeCost(club[f], f))}</button></div>)}{go("stadium")}</article>
      <article><h3>Cash Scenarios</h3><label>Scenario<select value={scenario} onChange={e => setScenario(e.target.value as typeof scenario)}>{["Conservative","Expected","Optimistic"].map(s => <option key={s}>{s}</option>)}</select></label><p>Baseline balance after 12 months · {money(brief.forecast.at(-1)?.balance ?? club.balance)}</p>
      <label>Matchday Sales Change (%)<input type="number" min={-30} max={30} value={attendance} onChange={e => setAttendance(Math.max(-30, Math.min(30, Number(e.target.value))))} /></label>
      <p>Expected-case annual net after the sales adjustment · {money(cashProjection?.projectedNet ?? 0)}</p><small>Scenario estimates use current financial assumptions.</small>{go("finance")}</article>
      <article><h3>Staff Meeting</h3>{staff?.map(item => <p key={item.title}><strong>{item.title}</strong> · {item.detail}</p>)}{go("management-desk")}</article></>}
    {tab === "Career & Media" && <><h2>Career Review</h2><article><h3>Latest Match Debrief</h3>{debrief ? <><p>{debrief.opponent} · {debrief.score} · Evidence {debrief.confidence}</p>{debrief.recommendations.map(r => <p key={r}>{r}</p>)}</> : <p>Complete a match to build a review.</p>}{go("analytics")} {go("archive")}</article>
      {review && <article><h3>Evidence-Based Tactical Review</h3>{review.actions.map(a => <div key={a.title}><strong>{a.title}</strong><p>{a.evidence} {a.suggestion}</p><button disabled={!!career.activeMatch} onClick={() => { setCareer(applyReviewFocus(career, a.focus)); setNotice("Tactical focus applied."); }}>Apply {a.focus}</button></div>)}</article>}
      <article><h3>Season Storylines</h3>{getSeasonStorylines(career).length ? getSeasonStorylines(career).map((s,i) => <p key={i}><strong>{s.title}</strong> · {s.detail} · {s.source}</p>) : <p>No active storylines recorded.</p>}</article>
      <article><h3>Career Timeline</h3>{(career.managerCareerHistory ?? []).map(a => <p key={a.id}><strong>{a.clubName}</strong> · Season {a.startSeason}{a.endSeason ? `–${a.endSeason}` : "–present"} · {a.wins}W {a.draws}D {a.losses}L</p>)}
      {(career.history ?? []).filter(h => h.clubId === club.id || h.club === club.name).slice(0, 6).map((h, i) => <p key={i}>Season {h.season} · {h.position} place · {h.points} points</p>)}
      {(career.transferHistory ?? []).filter(t => t.toClubId === club.id || t.fromClubId === club.id).slice(0, 5).map((t,i) => <p key={i}>{t.playerName} · {t.fromClubName} → {t.toClubName}</p>)}
      {go("archive")}</article>
      <article><h3>Media Desk</h3><p>Review current reporting and press responses in the newsroom.</p>{go("newsroom")}</article></>}
      {tab === "Evidence Desk" && <EvidenceDesk career={career} setCareer={setCareer} onNavigate={onNavigate} onOpenDecision={onOpenDecision} />}
    {tab === "Shared Control" && <><h2>Local Pass And Play</h2><article><p>Share this club’s saved career on one device. Everyone uses the same manager identity and decisions.</p>
      {shared ? <><h3>In Control · {shared.operators[shared.active]}</h3><button onClick={() => setCareer(handoffControl(career))}>Pass To Next Operator</button><button onClick={() => setCareer(setSharedOperators(career, []))}>End Shared Control</button>
      {shared.handoffs.slice().reverse().slice(0, 10).map((h, i) => <p key={i}>{h.date} · Passed to {h.to}</p>)}</> : <><label>Operator Names, Separated By Commas<input value={names} onChange={e => setNames(e.target.value)} /></label><button disabled={new Set(names.split(",").map(n => n.trim()).filter(Boolean)).size < 2} onClick={() => setCareer(setSharedOperators(career, names.split(",")))}>Enable Local Control</button></>}</article></>}
    {notice && <p role="status">{notice}</p>}<small>Career date · {getCalendarDate(career)}</small>
  </section>;
}
