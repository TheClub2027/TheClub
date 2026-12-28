"use client";
import { positionMatchEvidence } from "@/lib/position-match-evidence";
import { playerPerformanceHistory, playerAvailabilityHistory, filterPerformanceEvidence, type PerformanceScope } from "@/lib/player-performance-history";
import { playerPositionTrends } from "@/lib/player-position-trends";

import { useMemo, useState } from "react";
import { BarChart3, ClipboardList, Search, SlidersHorizontal } from "lucide-react";
import { getMatchPreparation, getOppositionTacticalAdvice, applyOppositionTacticalAdvice, getNextFixture, getClub } from "@/lib/game";
import type { Career, Position } from "@/lib/game";
import type { MatchEvent } from "@/lib/game";
import { getAnalystEventEvidence, type EvidenceCategory } from "@/lib/match-analysis";
import { applyReviewFocus, getReviewActions } from "@/lib/season-planning";
import { analyseFixture, compareOppositionReport, getAnalyticsFixtures, getDevelopmentEvidence, getSquadAnalytics, getTrainingTrend, rankBriefCandidates, updateAnalyticsBriefs, type AnalyticsBrief } from "@/lib/analytics-centre";

type Props = { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (id: string, restricted?: boolean) => void; onNavigate: (view: "tactics" | "training" | "scouting" | "fixtures") => void };
const TABS = ["Squad", "Next opponent", "Match review", "Recruitment"] as const;
const label = (s: string) => s.replace(/([A-Z])/g, " $1").replace(/^./, c => c.toUpperCase());

export default function AnalyticsCentre({ career, setCareer, onPlayerProfile, onNavigate }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Squad");
  const [historyScope, setHistoryScope] = useState<PerformanceScope>("Last 10");
  const [historyVenue, setHistoryVenue] = useState<"All" | "Home" | "Away">("All");
  const [historyCompetition, setHistoryCompetition] = useState<"All" | "League" | "Cup" | "Friendly">("All");
  const [minimumMinutes, setMinimumMinutes] = useState(0);
  const [historyPosition, setHistoryPosition] = useState("All");
  const [historyManager, setHistoryManager] = useState("All");
  const [strongerOnly, setStrongerOnly] = useState(false);
  const [playerId, setPlayerId] = useState("");
  const [fixtureId, setFixtureId] = useState("");
  const [position, setPosition] = useState<Position>("DEF");
  const [minimumAbility, setMinimumAbility] = useState(50);
  const [maxValue, setMaxValue] = useState(1000000);
  const [notes, setNotes] = useState("");
  const squad = useMemo(() => getSquadAnalytics(career), [career]);
  const fixtures = useMemo(() => getAnalyticsFixtures(career), [career]);
  const selected = squad.players.find(p => p.id === playerId) ?? squad.players[0];
  const historyRows = useMemo(() => tab === "Squad" && selected ? filterPerformanceEvidence(
    playerPerformanceHistory(career, selected.id, historyScope, historyVenue, historyCompetition),
    { minimumMinutes, position: historyPosition, manager: historyManager, strongerThan: strongerOnly ? getClub(career).reputation : null }
  ) : [], [tab, career, selected, historyScope, historyVenue, historyCompetition, minimumMinutes, historyPosition, historyManager, strongerOnly]);
  const positionTrends = useMemo(() => tab === "Squad" && selected ? playerPositionTrends(career, selected.id, historyRows) : null, [tab, career, selected, historyRows]);
  const development = selected ? getDevelopmentEvidence(selected) : null;
  const training = selected ? getTrainingTrend(career, selected.id).slice(-12) : [];
  const fixture = fixtures.find(f => f.id === fixtureId) ?? fixtures[0];
  const analysis = fixture ? analyseFixture(fixture, career.clubId) : null;
  const comparison = fixture ? compareOppositionReport(career, fixture) : null;
  const preparation = getMatchPreparation(career);
  const advice = getOppositionTacticalAdvice(career);
  const next = getNextFixture(career);
  const clubName = (id: string) => career.clubs.find(c => c.id === id)?.name ?? "Unknown club";
  const briefs = career.analyticsBriefs ?? [];
  const saveBrief = () => {
    const brief: AnalyticsBrief = { id: `brief-${Date.now()}`, title: `${position} recruitment brief`, position, minimumAbility, minimumPotential: 0, maxValue, notes };
    setCareer(updateAnalyticsBriefs(career, [...briefs, brief]));
    setNotes("");
  };
  return <section className="analytics-centre">
    <header className="analytics-heading"><div><span className="analytics-kicker">Performance department</span><h1>Data Analytics Centre</h1><p>Explore squad development, match evidence and recruitment priorities.</p></div><BarChart3 size={30} /></header>
    <nav className="analytics-tabs" aria-label="Analytics sections">{TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</nav>
    {tab === "Squad" && <div className="analytics-grid">
      <article className="analytics-panel"><h2>Squad overview</h2><p>Current ability by position group.</p>
        <div className="analytics-bars">{squad.groups.map(g => <div key={g.position}><span>{g.position} · {g.count} players</span><b>{g.average ?? "—"}</b><i><em style={{ width: `${g.average ?? 0}%` }} /></i></div>)}</div>
        <p>Tactical familiarity <strong>{squad.familiarity ?? "Unavailable"}</strong></p>
        <button onClick={() => onNavigate("training")}><SlidersHorizontal size={15} /> Open training</button>
      </article>
      <article className="analytics-panel"><h2>Individual development</h2>
        <select value={selected?.id ?? ""} onChange={e => setPlayerId(e.target.value)} aria-label="Select squad player">{squad.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        {selected && development && <><p><strong>{selected.name}</strong> · {selected.position} · {development.focus}</p>
          <p>Condition {development.condition ?? "—"} · Next ability point {development.progress === null ? "—" : `${Math.round(development.progress)}%`}</p>
          {development.latest ? <><h3>Season {development.latest.season}</h3><p>Ability {development.latest.startOverall} → {development.latest.endOverall}</p>
            {development.changes.length ? <ul>{development.changes.slice(0, 8).map(c => <li key={c.key}>{label(c.key)} <b>{c.value > 0 ? "+" : ""}{c.value}</b></li>)}</ul> : <p>No recorded attribute changes.</p>}</> : <p>No completed season development record yet.</p>}
          <h3>Recent training</h3>{training.length ? <ul>{training.map((t,i) => <li key={t.date + i}><span>{t.date} · {t.focus}</span><b>{t.startOverall} → {t.endOverall}</b></li>)}</ul> : <p>No weekly training records yet.</p>}
          <h3>Position Analysis</h3>
          {development?.seasons.length ? <><h3>Ability by Season</h3><div className="analytics-bars" aria-label="Recorded seasonal ability">{development.seasons.slice().reverse().map(s => <div key={s.season}><span>{s.season}</span><b>{s.endOverall}</b><i><em style={{width: s.endOverall + "%"}}/></i></div>)}</div></> : null}
          <details><summary>Availability Incidents</summary>{playerAvailabilityHistory(career, selected.id).slice(0, 12).map(r => <p key={r.id}>{r.date} · {r.reason}</p>)}{!playerAvailabilityHistory(career, selected.id).length && <p>No recorded match incidents.</p>}</details>
          {(() => { const latest = playerPerformanceHistory(career, selected.id, "Last 5", "All", "All")[0];
            const match = latest ? fixtures.find(f => f.id === latest.id) : undefined;
            const rows = match?.events && latest.position ? positionMatchEvidence(match.events, selected.id, latest.position, {
              isHome: latest.home, minutes: latest.minutes ?? undefined,
              cleanSheet: (latest.home ? match.awayGoals : match.homeGoals) === 0
            }) : [];
            return rows.length ? <><p>Latest recorded appearance · {latest.date} · {latest.position}</p><ul>{rows.map(([label,value]) => <li key={label}><span>{label}</span><b>{value}</b></li>)}</ul></> : <p>No position-specific actions recorded for this player yet.</p>; })()}
          <h3>Match History</h3>
          <div className="transfer-column-setting">
            <label>Minimum Minutes <input type="number" min={0} max={90} value={minimumMinutes} onChange={e => setMinimumMinutes(Math.max(0, Math.min(90, Number(e.target.value))))}/></label>
            <label>Position <select value={historyPosition} onChange={e => setHistoryPosition(e.target.value)}>{["All","GK","DEF","MID","FWD"].map(v => <option key={v}>{v}</option>)}</select></label>
            <label>Manager <select value={historyManager} onChange={e => setHistoryManager(e.target.value)}><option>All</option>{[...new Set(playerPerformanceHistory(career, selected.id, "All Recorded", "All", "All").map(r => r.managerId).filter((id): id is string => Boolean(id)))].map(id => <option key={id} value={id}>{career.clubs.flatMap(c => c.staff ?? []).find(p => p.id === id)?.name ?? id}</option>)}</select></label>
            <label><input type="checkbox" checked={strongerOnly} onChange={e => setStrongerOnly(e.target.checked)}/> Stronger Opposition</label>
            <select aria-label="History period" value={historyScope} onChange={e => setHistoryScope(e.target.value as PerformanceScope)}>{(["Last 5","Last 10","Last 20","Current Season","Previous Season","Previous 3 Seasons","All Recorded"] as const).map(v => <option key={v}>{v}</option>)}</select>
            <select aria-label="Venue" value={historyVenue} onChange={e => setHistoryVenue(e.target.value as typeof historyVenue)}>{["All","Home","Away"].map(v => <option key={v}>{v}</option>)}</select>
            <select aria-label="Competition" value={historyCompetition} onChange={e => setHistoryCompetition(e.target.value as typeof historyCompetition)}>{["All","League","Cup","Friendly"].map(v => <option key={v}>{v}</option>)}</select>
          </div>
          {positionTrends && <><h3>Position trends</h3><p>Per 90 minutes in the recorded match position. Change compares the latest 3–5 detailed appearances with the preceding equal sample.</p>
            {positionTrends.groups.map(group => <div key={group.position}><p><strong>{group.position}</strong> · {group.measured}/{group.appearances} detailed appearances · {group.minutes} min</p>
              <ul>{group.metrics.map(metric => <li key={metric.metric}><span>{label(metric.metric)}</span><b>{metric.per90 === null ? "—" : metric.per90.toFixed(2)} / 90 {metric.change !== null && <small style={{color: metric.change === 0 ? "inherit" : (metric.metric === "conceded" ? metric.change < 0 : metric.change > 0) ? "#8cdbad" : "#f29b91"}}> {metric.change > 0 ? "+" : ""}{metric.change.toFixed(2)}</small>}</b></li>)}</ul>
              {!group.comparisonSize && <p>At least six detailed appearances are needed for a trend.</p>}</div>)}
            {positionTrends.unclassified > 0 && <p>{positionTrends.unclassified} appearances have no recorded position.</p>}
          </>}
          {(() => { const rows = historyRows;
            return rows.length ? <><p>{rows.length} recorded appearances · {rows.reduce((n,r) => n + (r.goals ?? 0),0)} recorded goals</p>
              <div className="analytics-bars" aria-label="Recorded playing minutes by match">{rows.slice(0,20).reverse().map(r => <div key={r.id}><span>{r.date}</span><b>{r.minutes ?? "—"} min</b><i><em style={{width: `${r.minutes ?? 0}%`}}/></i></div>)}</div>
              <ul>{rows.map(r => <li key={r.id}><span>{r.date} · {r.competition} · {r.home ? "H" : "A"} vs {clubName(r.opponentId)}</span><b>{r.started === null ? "—" : r.started ? "Start" : "Sub"} · {r.goals ?? "—"} G</b></li>)}</ul></> : <p>No matching appearances recorded.</p>; })()}
          <button onClick={() => onPlayerProfile(selected.id)}>Open player profile</button></>}
      </article>
      <article className="analytics-panel"><h2>Condition watch</h2><p>Current condition, lowest first.</p><ul>{squad.workload.slice(0, 8).map(p => <li key={p.id}><button className="analytics-link" onClick={() => { setPlayerId(p.id); }}>{p.name}</button><b>{p.condition ?? "—"}</b></li>)}</ul></article>
    </div>}
    {tab === "Next opponent" && <div className="analytics-grid"><article className="analytics-panel"><h2>Opponent report</h2>
      {next ? <><p>{clubName(next.homeClubId === career.clubId ? next.awayClubId : next.homeClubId)} · {next.date}</p>
        {preparation?.report ? <><p>Formation <strong>{preparation.opponentFormation}</strong> · {preparation.opponentStyle}</p>
          <p>Confidence {preparation.opponentConfidence ?? "—"} · {preparation.opponentSampleSize} matches</p>
          <h3>Patterns</h3><p>{preparation.opponentPattern}</p><h3>Strength</h3><p>{preparation.opponentStrength}</p><h3>Weakness</h3><p>{preparation.opponentWeakness}</p>
          {preparation.report.opponentKeyPlayers?.map(p => <button className="analytics-link" key={p.playerId} onClick={() => onPlayerProfile(p.playerId, true)}>{p.playerName} · {p.goals} goals</button>)}
        </> : <p>Commission an opposition report to unlock tactical evidence.</p>}
        <button onClick={() => onNavigate("scouting")}>Open scouting</button></> : <p>No upcoming fixture.</p>}
      </article><article className="analytics-panel"><h2>Staff recommendation</h2>
        {advice ? <><p>{advice.formation} · {advice.style}</p><p>Press {advice.pressingIntensity} · Defensive line {advice.defensiveLine} · Tempo {advice.passingTempo} · Width {advice.attackingWidth}</p>
          <p>Advice depends on the available report and may be wrong.</p><button onClick={() => { setCareer(applyOppositionTacticalAdvice(career)); onNavigate("tactics"); }}>Apply and review tactics</button></> : <p>Available after an opposition report is filed.</p>}
        <button onClick={() => onNavigate("tactics")}>Open tactics</button>
      </article></div>}
    {tab === "Match review" && <div className="analytics-grid"><article className="analytics-panel"><h2>Recorded fixtures</h2>
      {fixtures.length ? <select value={fixture?.id ?? ""} onChange={e => setFixtureId(e.target.value)} aria-label="Select fixture">{fixtures.map(f => <option key={f.id} value={f.id}>{f.date} · {clubName(f.homeClubId)} {f.homeGoals}–{f.awayGoals} {clubName(f.awayClubId)}</option>)}</select> : <p>No completed fixtures yet.</p>}
      {analysis && <><p>Evidence confidence <strong>{analysis.confidence}</strong> · {analysis.evidence} recorded actions</p>
        <ul>{[["Shots", analysis.summary.shots], ["Expected goals", analysis.summary.expectedGoals.toFixed(2)], ["Pass accuracy", analysis.summary.passAccuracy === null ? "Unavailable" : analysis.summary.passAccuracy + "%"], ["Progressive passes", analysis.summary.progressivePasses], ["Press attempts", analysis.pressing.attempts]].map(([k,v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ul>
        {comparison && <><h3>Prediction review</h3><p>Formation forecast {comparison.formationMatched === null ? "unavailable" : comparison.formationMatched ? "matched" : "differed"} · Style forecast {comparison.styleMatched === null ? "unavailable" : comparison.styleMatched ? "matched" : "differed"}</p><p>Opponent recorded {comparison.shots} shots.</p></>}
      </>}</article>
      {analysis && <article className="analytics-panel"><h2>Territory heat map</h2><p>Recorded passes, carries and shots, oriented towards the right.</p>
        <div className="analytics-heat" role="img" aria-label={`${analysis.territory.count} located actions`}>{analysis.territory.cells.map((n,i) => <i key={i} style={{ opacity: 0.18 + 0.82 * n / Math.max(1, ...analysis.territory.cells) }} title={`${n} actions`} />)}</div>
        {!analysis.territory.count && <p>No location data recorded for this fixture.</p>}
        {analysis.shape.map(s => <p key={s.phase}>{s.phase} · {s.samples} samples · Width {s.width ?? "—"}</p>)}
      </article>}</div>}
    {tab === "Match review" && analysis && <ReviewActions career={career} setCareer={setCareer} fixtureId={analysis.fixture.id} onNavigate={onNavigate} />}
    {tab === "Match review" && analysis && <AnalystEventDesk key={analysis.fixture.id} events={analysis.fixture.events ?? []} clubId={career.clubId} />}
    {tab === "Match review" && analysis && <div className="analytics-grid">
      <article className="analytics-panel"><h2>Passing connections</h2><p>Completed passes between teammates. Locations are average recorded pass endpoints.</p>
        {analysis.passingNetwork.nodes.length ? <><svg viewBox="0 0 240 150" role="img" aria-label="Passing network" className="analytics-network">
          <rect x="5" y="5" width="230" height="140" rx="3" fill="#174438" stroke="#88b69e"/><path d="M120 5V145" stroke="#88b69e"/><circle cx="120" cy="75" r="21" fill="none" stroke="#88b69e"/>
          {analysis.passingNetwork.links.map(link => { const a = analysis.passingNetwork.nodes.find(n => n.id === link.from), b = analysis.passingNetwork.nodes.find(n => n.id === link.to);
            return a && b ? <line key={link.from + link.to} x1={5+a.x*2.3} y1={5+a.y*1.4} x2={5+b.x*2.3} y2={5+b.y*1.4} stroke="#e9c873" strokeWidth={Math.min(5,1+link.count/3)} opacity=".7"/> : null; })}
          {analysis.passingNetwork.nodes.map(n => <circle key={n.id} cx={5+n.x*2.3} cy={5+n.y*1.4} r="4" fill="#eff8ff" stroke="#173c31"><title>{n.name} · {n.samples} endpoints</title></circle>)}
        </svg><ul>{analysis.passingNetwork.links.slice().sort((a,b) => b.count-a.count).slice(0,5).map(link => <li key={link.from + link.to}><span>{analysis.passingNetwork.nodes.find(n => n.id === link.from)?.name} ↔ {analysis.passingNetwork.nodes.find(n => n.id === link.to)?.name}</span><b>{link.count}</b></li>)}</ul></> : <p>No completed passing links recorded.</p>}
      </article>
      <article className="analytics-panel"><h2>Player contributions</h2><p>Recorded actions from the selected fixture.</p>
        <ul>{analysis.contributions.slice(0,12).map(p => <li key={p.id}><button className="analytics-link" onClick={() => onPlayerProfile(p.id)}>{p.name}</button><span>{p.completed}/{p.passes} passes · {p.shots} shots · {p.goals} G</span></li>)}</ul>
        {!analysis.contributions.length && <p>No player actions recorded.</p>}
      </article>
      <article className="analytics-panel"><h2>Shot outcomes</h2><p>Recorded attempts by outcome.</p><ul>{Object.entries(analysis.shots).map(([key,value]) => <li key={key}><span>{label(key)}</span><b>{value}</b></li>)}</ul></article>
    </div>}
    {tab === "Recruitment" && <div className="analytics-grid"><article className="analytics-panel"><h2><ClipboardList size={18} /> Scouting brief</h2><p>Create a shortlist from completed scouting reports.</p>
      <label>Position<select value={position} onChange={e => setPosition(e.target.value as Position)}>{(["GK","DEF","MID","FWD"] as const).map(p => <option key={p}>{p}</option>)}</select></label>
      <label>Minimum ability<input type="number" min="1" max="99" value={minimumAbility} onChange={e => setMinimumAbility(Math.max(1, Math.min(99, Number(e.target.value))))} /></label>
      <label>Maximum value (£)<input type="number" min="0" value={maxValue} onChange={e => setMaxValue(Math.max(0, Number(e.target.value)))} /></label>
      <label>Notes<input value={notes} onChange={e => setNotes(e.target.value)} maxLength={200} /></label>
      <button onClick={saveBrief} disabled={briefs.length >= 12}>Save brief</button> <button onClick={() => onNavigate("scouting")}><Search size={15} /> Scouting</button>
      </article><article className="analytics-panel"><h2>Saved briefs</h2>{!briefs.length && <p>No briefs saved.</p>}{briefs.map(b => <div key={b.id}><h3>{b.title}</h3><p>Ability {b.minimumAbility}+ · £{b.maxValue.toLocaleString()}</p>{b.notes && <p>{b.notes}</p>}
      {rankBriefCandidates(career,b).map(r => <button key={r.player.id} className="analytics-link" onClick={() => onPlayerProfile(r.player.id, true)}>{r.player.name} · Ability {r.ability}</button>)}
      <button onClick={() => setCareer(updateAnalyticsBriefs(career, briefs.filter(x => x.id !== b.id)))}>Remove brief</button></div>)}</article></div>}
  </section>;
}

function AnalystEventDesk({ events, clubId }: { events: readonly MatchEvent[]; clubId: string }) {
  const [category, setCategory] = useState<EvidenceCategory>("All");
  const [period, setPeriod] = useState("Full match");
  const [visible, setVisible] = useState(12);
  const [selectedId, setSelectedId] = useState("");
  const ranges: Record<string, [number, number]> = { "Full match": [0, 120], "First half": [0, 45], "Second half": [46, 120] };
  const [from, to] = ranges[period];
  const evidence = getAnalystEventEvidence(events, clubId, category, from, to);
  const selected = evidence.find(event => event.id === selectedId);
  return <section className="analytics-panel" aria-label="Recorded match evidence">
    <h2>Recorded Match Evidence</h2>
    <p>Inspect the incidents behind the analysis. The selected period applies to the event list.</p>
    <div className="analytics-tabs" aria-label="Evidence category">{(["All", "Passing", "Pressure", "Chances"] as const).map(item =>
      <button key={item} aria-pressed={category === item} onClick={() => { setCategory(item); setVisible(12); setSelectedId(""); }}>{item}</button>)}</div>
    <label>Observation period<select value={period} onChange={event => { setPeriod(event.target.value); setVisible(12); setSelectedId(""); }}>
      {Object.keys(ranges).map(item => <option key={item}>{item}</option>)}</select></label>
    <p>{evidence.length} recorded incidents</p>
    {selected && <p role="status"><strong>{selected.minute}′ · {label(selected.type)}</strong> · {selected.description || "No commentary recorded."}
      {selected.expectedGoals !== undefined && ` · xG ${selected.expectedGoals.toFixed(2)}`}</p>}
    {evidence.length ? <ul>{evidence.slice(0, visible).map(event => <li key={event.id}>
      <button className="analytics-link" aria-pressed={selectedId === event.id} onClick={() => setSelectedId(event.id)}>{event.minute}′ · {label(event.type)}</button>
      <span>{event.defensiveContest?.clubId === clubId && category === "Pressure" ? event.defensiveContest.playerName ?? event.defensiveContest.playerId : event.playerName ?? event.description}</span>
    </li>)}</ul> : <p>No matching incidents were recorded for this period.</p>}
    {visible < evidence.length && <button onClick={() => setVisible(count => count + 24)}>Show More Incidents</button>}
  </section>;
}

function ReviewActions({ career, setCareer, fixtureId, onNavigate }: { career: Career; setCareer: (career: Career) => void; fixtureId: string; onNavigate: Props["onNavigate"] }) {
  const review = getReviewActions(career, fixtureId);
  const [applied, setApplied] = useState("");
  if (!review) return null;
  return <section className="analytics-panel"><h2>Manager’s match review</h2><p>Evidence confidence · {review.confidence}. Suggestions are optional and may not suit the next opponent.</p>
    {review.actions.length ? review.actions.map(action => <div key={action.title}><h3>{action.title}</h3><p>{action.evidence} {action.suggestion}</p>
      <button onClick={() => {setCareer(applyReviewFocus(career, action.focus)); setApplied(action.title); onNavigate("tactics");}}>Apply {action.focus.toLowerCase()} and review tactics</button></div>) : <p>No clear recommendation from the recorded evidence.</p>}
    {applied && <p role="status">Applied {applied}.</p>}
  </section>;
}
