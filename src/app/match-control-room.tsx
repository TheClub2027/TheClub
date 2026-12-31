"use client";

import { useEffect, useState } from "react";
import MatchHeatPitch from "./match-heat-pitch";
import { Activity, BarChart3, Flag, Radio, Star, Trophy } from "lucide-react";
import type { MatchEvent, MatchStats } from "@/lib/game";
import { buildMatchCommentary, getCommentaryScores, getGoalDetail, getLatestCommentaryEvent, orderCommentaryEvents } from "@/lib/match-commentary";
import { getAnalystSummary, getMatchTerritoryCells, getPassingNetwork, getPlayerContributions, getShotBreakdown, getPressingAnalysis, getShapeAnalysis, getChanceQuality } from "@/lib/match-analysis";
import { getLiveTacticalReviews, type LiveTacticalReview } from "@/lib/live-tactical-review";
import type { TacticalPhasePlan } from "@/lib/game";

export function MatchDeskTouchlineReview({ events, clubId, opponentId, isHome, minute, goalDifference, plan, pressing, line, disabled, pending, onApply, staffName, analystName, substitutionCandidate, onReviewSubstitution }: {
  events: MatchEvent[]; clubId: string; opponentId: string; isHome: boolean; minute: number; goalDifference: number;
  plan: TacticalPhasePlan; pressing: number; line: number; disabled: boolean; pending?: boolean; onApply: (review: LiveTacticalReview) => void; staffName?: string; analystName?: string;
  substitutionCandidate?: { id: string; name: string; rating: number; condition?: number }; onReviewSubstitution: (id: string) => void;
}) {
  const reviews = getLiveTacticalReviews({ events, clubId, opponentId, isHome, minute, goalDifference, plan, pressing, line });
  const [applied, setApplied] = useState<{ title: string; queued: boolean } | null>(null);
  useEffect(() => {
    if (!pending) setApplied(current => current?.queued ? { ...current, queued: false } : current);
  }, [pending]);
  return <section className="desk-touchline-review" aria-label="Live tactical advice">
    <span className="desk-kicker"><Activity size={13} /> Assistant Manager</span><h3>{staffName ?? "Touchline Staff"}</h3>
    <p>Touchline assessment using recent play, the score and individual performances. Review the trade-offs before acting.</p>
    {analystName && <small>Analysis support · {analystName}</small>}
    {applied && <p role="status">{applied.queued ? "Instruction queued for next passage" : "Instruction applied"} · {applied.title}</p>}
    {substitutionCandidate && <article><strong>Review a substitution · {substitutionCandidate.name}</strong>
      <p>{substitutionCandidate.condition !== undefined && substitutionCandidate.condition < 70 ? `Condition is down to ${substitutionCandidate.condition}%. Fresh legs could help maintain the team's shape.` : `Rated ${substitutionCandidate.rating.toFixed(1)} after ${minute} minutes. Consider a like-for-like replacement if their influence remains low.`}</p>
      <small>Check fitness, position and remaining substitution windows before making the change.</small>
      <button type="button" disabled={disabled} onClick={() => onReviewSubstitution(substitutionCandidate.id)}>Review Substitution</button>
    </article>}
    {reviews.length ? reviews.map(review => <article key={review.title}><strong>{review.title}</strong>
      <p>{review.evidence}</p><small>{review.caution}</small>
      <button type="button" disabled={disabled || Boolean(pending && applied?.queued && applied.title === review.title)} onClick={() => { onApply(review); setApplied({ title: review.title, queued: Boolean(pending) }); }}>Implement Advice</button>
    </article>) : <p>No clear shape or style adjustment is supported by the recent match evidence. Keep monitoring territory, chances and pressure.</p>}
  </section>;
}

const labels: Record<MatchEvent["type"], string> = {
  goal: "Goal", save: "Save", "yellow-card": "Yellow card", "red-card": "Red card",
  injury: "Injury", substitution: "Substitution", "tactical-change": "Tactical change",
  pass: "Pass", carry: "Carry", shot: "Shot", foul: "Foul", advantage: "Advantage",
  offside: "Offside", corner: "Corner", "throw-in": "Throw-in", "free-kick": "Free kick",
  "goal-kick": "Goal kick", shout: "Touchline", "half-time": "Half-time", "full-time": "Full-time",
};

export function MatchDeskCommentary({ events, minute, homeId, awayId, teamName, formatMinute }: {
  events: MatchEvent[]; minute: number; teamName: (id: string | null) => string;
  homeId: string; awayId: string;
  formatMinute: (minute: number) => string;
}) {
  const [filter, setFilter] = useState<"All" | "Key events" | "Goals">("All");
  const ordered = orderCommentaryEvents(events);
  const narration = buildMatchCommentary(ordered, teamName);
  const scores = getCommentaryScores(ordered, homeId, awayId);
  const visible = [...ordered].reverse().filter((event) => filter === "All"
    || (filter === "Goals" ? event.type === "goal" : !["pass", "carry"].includes(event.type)));
  const featured = getLatestCommentaryEvent(ordered);
  return <section className="desk-commentary" aria-label="Live match commentary">
    <header className="desk-section-head"><div><span className="desk-kicker"><Radio size={13} /> Match transcript</span><h3>Live Commentary</h3></div>
      <div className="desk-filter" aria-label="Commentary filter">{(["All", "Key events", "Goals"] as const).map((item) =>
        <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
    </header>
    <div className="desk-transcript-status"><span><i /> Match centre wire</span><strong>{formatMinute(minute)} · {events.length} updates</strong></div>
    <div className="desk-transcript-summary" aria-label="Match event totals">
      {([['Goals', 'goal'], ['Shots', 'shot'], ['Corners', 'corner'], ['Cards', 'yellow-card']] as const).map(([label, type]) => <div key={type}>
        <small>{label}</small><strong>{events.filter(event => event.type === type || (type === 'yellow-card' && event.type === 'red-card')).length}</strong>
      </div>)}
    </div>
    <div className="desk-latest-call" aria-label="Latest match update">
      <span className="desk-latest-clock">{featured ? formatMinute(featured.minute) : "0′"}</span>
      <div><small>{featured ? (featured.isPenalty ? "Penalty" : labels[featured.type]) : "Before kick-off"}</small>
        <strong>{featured ? narration.get(featured.id) : "The teams are ready. Kick off to start the first half."}</strong>
        {featured && <span>{teamName(featured.clubId)}{featured.type === "goal" ? ` · ${scores.get(featured.id)?.home}–${scores.get(featured.id)?.away}` : ""}</span>}
      </div>
    </div>
    <div className="desk-feed" aria-live="polite" aria-relevant="additions">
      {visible.length ? <ol>{visible.map((event) => { const goal = getGoalDetail(event, ordered); return <li key={event.id} className={`desk-event desk-event-${event.type}`}>
        <time>{formatMinute(event.minute)}</time><span className="desk-event-label">{event.isPenalty ? "Penalty" : labels[event.type]}</span>
        <div><p>{narration.get(event.id)}</p><small>{teamName(event.clubId)}{event.passOutcome ? ` · ${event.passOutcome}` : ''}{typeof event.expectedGoals === 'number' ? ` · xG ${event.expectedGoals.toFixed(2)}` : ''}</small>
          {goal && <div className="desk-goal-detail"><strong className="desk-event-score" aria-label="Score after goal">{scores.get(event.id)?.home} – {scores.get(event.id)?.away}</strong>
            {goal.assist && <small>Assist · {goal.assist}</small>}{goal.penalty && <small>Penalty</small>}{goal.xg !== null && <small>xG · {goal.xg.toFixed(2)}</small>}</div>}
        </div>
      </li>; })}</ol> : <p className="desk-empty">{minute === 0 ? "Kick-off is approaching. Commentary will appear as play begins." : "No events match this filter yet."}</p>}
    </div>
  </section>;
}

export function MatchDeskStats({ stats, stadium, attendance, capacity, competition, events, homeName, awayName, atmosphere }: {
  stats: MatchStats; stadium: string; attendance: number; capacity: number; competition: string;
  events: MatchEvent[]; homeName: string; awayName: string; atmosphere?: number;
}) {
  const metrics = [
    ["Possession", stats.home.possession, stats.away.possession, "%"],
    ["Shots", stats.home.shots, stats.away.shots, ""],
    ["On Target", stats.home.shotsOnTarget, stats.away.shotsOnTarget, ""],
    ["Expected Goals", stats.home.expectedGoals, stats.away.expectedGoals, ""],
    ["Corners", stats.home.corners, stats.away.corners, ""],
  ] as const;
  return <aside className="desk-stats">
    <section className="desk-card"><span className="desk-kicker"><Flag size={14} /> Ground & Crowd</span><h3>{stadium}</h3>
      <dl className="desk-ground"><div><dt>Competition</dt><dd>{competition}</dd></div>
        <div><dt>Attendance</dt><dd>{attendance.toLocaleString("en-GB")}</dd></div>
        <div><dt>Capacity</dt><dd>{capacity.toLocaleString("en-GB")}</dd></div>
        {atmosphere !== undefined && <div><dt>Atmosphere</dt><dd>{atmosphere}/100</dd></div>}</dl>
    </section>
    <section className="desk-card"><span className="desk-kicker"><BarChart3 size={14} /> Match data</span><h3>Live Statistics</h3>
      <div className="desk-stat-teams"><span title={homeName}>Home</span><span title={awayName}>Away</span></div>
      {metrics.map(([label, home, away, unit]) => <div className="desk-metric" key={label}>
        <div><b>{label === "Expected Goals" ? home.toFixed(2) : home + unit}</b><span>{label}</span><b>{label === "Expected Goals" ? away.toFixed(2) : away + unit}</b></div>
        <div className="desk-bar"><i style={{ width: `${home + away ? home / (home + away) * 100 : 50}%` }} /></div>
      </div>)}
    </section>
    <section className="desk-card"><span className="desk-kicker"><Activity size={14} /> Match trends</span><h3>Incidents</h3>
      <dl className="desk-ground">{([["Fouls", "foul"], ["Bookings", "yellow-card"], ["Dismissals", "red-card"], ["Offsides", "offside"]] as const).map(([label, type]) =>
        <div key={type}><dt>{label}</dt><dd>{events.filter((event) => event.type === type).length}</dd></div>)}</dl>
    </section>
  </aside>;
}

type DeskPlayer = { id: string; name: string; position: string; rating: number };

export function MatchDeskBothRatings({ homeName, awayName, ratings }: {
  homeName: string; awayName: string; ratings: { home: DeskPlayer[]; away: DeskPlayer[] } | null;
}) {
  return <section className="desk-card desk-both-ratings" aria-label="Player ratings for both clubs">
    <span className="desk-kicker"><Star size={14} /> Player Performance</span><h3>Player Ratings</h3>
    {([['home', homeName], ['away', awayName]] as const).map(([side, name]) => <div className="desk-rating-team" key={side}>
      <h4>{name}</h4><div className="desk-rating-list">{(ratings?.[side] ?? []).map(player => <div key={player.id}>
        <small>{player.position}</small><span>{player.name}</span><b>{player.rating.toFixed(1)}</b>
      </div>)}</div>{!ratings?.[side]?.length && <p>Ratings will appear when play begins.</p>}</div>)}
  </section>;
}

export function MatchDeskMiniHeat({ events, clubId, isHome, name, onOpen }: {
  events: MatchEvent[]; clubId: string; isHome: boolean; name: string; onOpen: () => void;
}) {
  const { cells, count } = getMatchTerritoryCells(events, clubId, isHome);
  return <section className="desk-card desk-mini-heat"><span className="desk-kicker"><Activity size={13}/> Territory</span>
    <h3>Home Heat Map</h3><MatchHeatPitch cells={cells} count={count} label={name} />
    <button type="button" onClick={onOpen}>Open Match Analysis</button>
  </section>;
}

/** Short, live evidence for the scoreboard control desk. */
export function MatchDeskSnapshot({ events, homeId, awayId, homeName, awayName }: {
  events: MatchEvent[]; homeId: string; awayId: string; homeName: string; awayName: string;
}) {
  const home = getAnalystSummary(events, homeId, true);
  const away = getAnalystSummary(events, awayId, false);
  const recent = events.length ? Math.max(...events.map(event => event.minute)) : 0;
  const recentHome = getAnalystSummary(events.filter(event => event.minute > recent - 15), homeId, true);
  const recentAway = getAnalystSummary(events.filter(event => event.minute > recent - 15), awayId, false);
  const leader = recentHome.recentActions === recentAway.recentActions ? "Even activity"
    : recentHome.recentActions > recentAway.recentActions ? homeName : awayName;
  return <section className="desk-card desk-snapshot"><span className="desk-kicker"><Activity size={13}/> Analyst Summary</span><h3>Match Analysis</h3>
    <dl><div><dt>Recent Activity</dt><dd>{leader}</dd></div>
      <div><dt>Expected Goals</dt><dd>{home.expectedGoals.toFixed(2)} – {away.expectedGoals.toFixed(2)}</dd></div>
      <div><dt>Pass Accuracy</dt><dd>{home.passAccuracy === null ? "—" : `${home.passAccuracy}%`} – {away.passAccuracy === null ? "—" : `${away.passAccuracy}%`}</dd></div>
      <div><dt>Final Third</dt><dd>{home.finalThirdShare === null ? "—" : `${home.finalThirdShare}%`} – {away.finalThirdShare === null ? "—" : `${away.finalThirdShare}%`}</dd></div></dl>
    <small>Figures follow the recorded match events.</small>
  </section>;
}
/** Compact analyst view alongside the transcript, using recorded action locations. */
export function MatchDeskAnalystPreview({ events, homeId, awayId, homeName, awayName, minute, onOpen }: {
  events: MatchEvent[]; homeId: string; awayId: string; homeName: string; awayName: string; minute: number; onOpen?: () => void;
}) {
  const [side, setSide] = useState<"home" | "away">("home");
  const [period, setPeriod] = useState<"All" | "First half" | "Second half">("All");
  const filtered = events.filter(event => period === "All" || (period === "First half" ? event.minute <= 45 : event.minute > 45));
  const clubId = side === "home" ? homeId : awayId;
  const summary = getAnalystSummary(filtered, clubId, side === "home");
  const { cells, count } = getMatchTerritoryCells(filtered, clubId, side === "home");
  const intervals = Array.from({ length: Math.max(1, Math.ceil(Math.max(0, ...filtered.map(event => event.minute)) / 5)) }, (_, index) => {
    const actions = filtered.filter(event => event.minute > index * 5 && event.minute <= (index + 1) * 5 && ["pass", "carry", "shot"].includes(event.type));
    const weight = (id: string) => actions.filter(event => event.clubId === id).reduce((sum, event) => sum + (event.type === "shot" ? 4 : event.type === "carry" ? 2 : 1), 0);
    return { minute: index * 5, home: weight(homeId), away: weight(awayId) };
  });
  const momentumPeak = Math.max(1, ...intervals.flatMap(item => [item.home, item.away]));
  const shotEvents = filtered.filter(event => event.type === "shot" && typeof event.expectedGoals === "number")
    .sort((a, b) => a.minute - b.minute);
  const total = (id: string) => shotEvents.filter(event => event.clubId === id).reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0);
  const xgScale = Math.max(1, total(homeId), total(awayId));
  const xgPath = (id: string) => {
    let value = 0;
    const points = ["0,88"];
    for (const event of shotEvents.filter(item => item.clubId === id)) {
      const x = Math.min(100, Math.max(0, event.minute / Math.max(90, minute) * 100));
      points.push(`${x},${88 - value / xgScale * 76}`);
      value += event.expectedGoals ?? 0;
      points.push(`${x},${88 - value / xgScale * 76}`);
    }
    points.push(`${Math.min(100, minute / Math.max(90, minute) * 100)},${88 - value / xgScale * 76}`);
    return points.join(" ");
  };
  return <section className="desk-analyst-preview" aria-label="Live analyst preview">
    <header><div><span className="desk-kicker"><Activity size={13} /> Analyst desk</span><h3>Territory Heat Map</h3></div>
      {onOpen && <button type="button" className="desk-analyst-open" onClick={onOpen}>Full analysis</button>}</header>
    <div className="desk-side-switch"><button type="button" aria-pressed={side === "home"} onClick={() => setSide("home")}>{homeName}</button><button type="button" aria-pressed={side === "away"} onClick={() => setSide("away")}>{awayName}</button></div>
    <div className="desk-heat-period" aria-label="Analysis period">{(["All", "First half", "Second half"] as const).map(item => <button type="button" key={item} aria-pressed={period === item} onClick={() => setPeriod(item)}>{item}</button>)}</div>
    <MatchHeatPitch cells={cells} count={count} label={side === "home" ? homeName : awayName} />
    <div className="desk-preview-metrics">{[["Pass accuracy", summary.passAccuracy === null ? "—" : summary.passAccuracy + "%"], ["Progressive passes", summary.progressivePasses], ["Expected goals", summary.expectedGoals.toFixed(2)], ["Final-third actions", summary.finalThirdShare === null ? "—" : summary.finalThirdShare + "%"]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><p>{count ? `${count} recorded actions · Attacking towards the right` : "Heat builds as passes, carries and shots are recorded."}</p>
    <div className="desk-preview-momentum"><strong>Match Momentum</strong><div className="desk-momentum" aria-label="Recorded activity by five-minute interval">{intervals.map(item => <div key={item.minute} title={`${item.minute}–${item.minute + 5}′ · ${homeName} ${item.home} · ${awayName} ${item.away}`}><i style={{ height: `${item.home / momentumPeak * 48}%` }}/><i style={{ height: `${item.away / momentumPeak * 48}%` }}/></div>)}</div><div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div></div>
    <div className="desk-preview-xg"><strong>Expected Goals</strong><span>{total(homeId).toFixed(2)} – {total(awayId).toFixed(2)}</span>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Expected goals: ${homeName} ${total(homeId).toFixed(2)}, ${awayName} ${total(awayId).toFixed(2)}`}>
        {[12, 50, 88].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#42596a" strokeWidth=".6" />)}
        <polyline points={xgPath(homeId)} fill="none" stroke="#38c6af" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <polyline points={xgPath(awayId)} fill="none" stroke="#f5bc52" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div>
    </div>
  </section>;
}
type DeskTableRow = { clubId: string; points: number; goalsFor: number; goalsAgainst: number };
export function MatchDeskRail({ homeName, awayName, ratings, table, clubName, userClubId, isCup, showTable = true, showRatings = true }: {
  homeName: string; awayName: string; ratings: { home: DeskPlayer[]; away: DeskPlayer[] } | null;
  table: DeskTableRow[]; clubName: (id: string) => string; userClubId: string; isCup: boolean; showTable?: boolean; showRatings?: boolean;
}) {
  const [side, setSide] = useState<"home" | "away">("home");
  return <aside className="desk-rail">
    {showTable && <section className="desk-card desk-rail-table"><span className="desk-kicker"><Trophy size={14} /> {isCup ? "League standings" : "Live standings"}</span><h3>League Table</h3>
      <div className="desk-table"><div className="desk-table-head"><small>Pos</small><span>Club</span><b>GD</b><b>Pts</b></div>
        {table.slice(0, 10).map((row, index) => <div key={row.clubId} className={row.clubId === userClubId ? "is-user" : ""}>
          <small>{index + 1}</small><span>{clubName(row.clubId)}</span><b>{row.goalsFor - row.goalsAgainst > 0 ? "+" : ""}{row.goalsFor - row.goalsAgainst}</b><b>{row.points}</b>
        </div>)}</div><p className="desk-note">{isCup ? "League standings remain unchanged during the cup tie." : "Provisional standings include the current scores."}</p>
    </section>}
    {showRatings && <section className="desk-card desk-rail-ratings"><span className="desk-kicker"><Star size={14} /> Player performance</span><h3>Live Ratings</h3>
      <div className="desk-side-switch"><button type="button" aria-pressed={side === "home"} onClick={() => setSide("home")}>{homeName}</button>
        <button type="button" aria-pressed={side === "away"} onClick={() => setSide("away")}>{awayName}</button></div>
      <div className="desk-rating-list">{(ratings?.[side] ?? []).map((player) => <div key={player.id}>
        <small>{player.position}</small><span>{player.name}</span><b>{player.rating.toFixed(1)}</b>
      </div>)}</div>
    </section>}
  </aside>;
}

export function MatchDeskTrends({ events, homeId, awayId, homeName, awayName, minute }: {
  events: MatchEvent[]; homeId: string; awayId: string; homeName: string; awayName: string; minute: number;
}) {
  const [heatSide, setHeatSide] = useState<"home" | "away">("home");
  const [period, setPeriod] = useState<"All" | "First half" | "Second half">("All");
  const [heatPlayer, setHeatPlayer] = useState("team");
  const clubId = heatSide === "home" ? homeId : awayId;
  const heatEvents = events.filter(event => period === "All" || (period === "First half" ? event.minute <= 45 : event.minute > 45));
  const pressing = getPressingAnalysis(heatEvents, clubId, heatSide === "home");
  const shapes = getShapeAnalysis(heatEvents, clubId);
  const heatPlayers = [...new Map(events.filter(event => event.clubId === clubId && event.playerId && event.playerName && ["pass", "carry", "shot"].includes(event.type)).map(event => [event.playerId!, event.playerName!])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  const playerId = heatPlayers.some(([id]) => id === heatPlayer) ? heatPlayer : "team";
  const { cells, count } = getMatchTerritoryCells(playerId === "team" ? heatEvents : heatEvents.filter(event => event.playerId === playerId), clubId, heatSide === "home");
  const network = getPassingNetwork(heatEvents, clubId, heatSide === "home");
  const contributions = getPlayerContributions(heatEvents, clubId).filter(p => p.passes || p.carries || p.shots || p.goals || p.assists);
  const shotBreakdown = getShotBreakdown(heatEvents, clubId);
  const chanceQuality = getChanceQuality(heatEvents, clubId);
  const networkNodes = new Map(network.nodes.map(node => [node.id, node]));
  const intervals = Array.from({ length: Math.max(1, Math.ceil(minute / 15)) }, (_, index) => {
    const shots = events.filter((event) => event.minute > index * 15 && event.minute <= (index + 1) * 15
      && event.type === "shot");
    return { start: index * 15, home: shots.filter((event) => event.clubId === homeId).length,
      away: shots.filter((event) => event.clubId === awayId).length };
  });
  const max = Math.max(1, ...intervals.flatMap((item) => [item.home, item.away]));
  const momentum = Array.from({ length: Math.max(1, Math.ceil(minute / 5)) }, (_, index) => {
    const actions = events.filter(event => event.minute > index * 5 && event.minute <= (index + 1) * 5
      && ["pass", "carry", "shot"].includes(event.type));
    const score = (id: string) => actions.filter(event => event.clubId === id)
      .reduce((sum, event) => sum + (event.type === "shot" ? 4 : event.type === "carry" ? 2 : 1), 0);
    return { minute: index * 5, home: score(homeId), away: score(awayId) };
  });
  const momentumScale = Math.max(1, ...momentum.flatMap(item => [item.home, item.away]));
  const homeSummary = getAnalystSummary(events, homeId, true);
  const awaySummary = getAnalystSummary(events, awayId, false);
  const territoryText = (share: number | null) => share === null ? "—" : share + "%";
  const trend = homeSummary.recentActions === awaySummary.recentActions ? "Even activity"
    : (homeSummary.recentActions > awaySummary.recentActions ? homeName : awayName) + " lead recent activity";

  const passing = (id: string) => events.filter(event => event.clubId === id && event.type === "pass").length;
  const shots = events.filter(event => event.type === "shot" && typeof event.expectedGoals === "number");
  const totalXg = (id: string) => shots.filter(event => event.clubId === id).reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0);
  const scale = Math.max(1, totalXg(homeId), totalXg(awayId));
  const xgLine = (id: string) => {
    let total = 0;
    const points = ["0,92"];
    for (const event of shots.filter(item => item.clubId === id).sort((a, b) => a.minute - b.minute)) {
      const x = Math.min(100, event.minute / Math.max(90, minute) * 100);
      points.push(`${x},${92 - total / scale * 80}`);
      total += event.expectedGoals ?? 0;
      points.push(`${x},${92 - total / scale * 80}`);
    }
    points.push(`${Math.min(100, minute / Math.max(90, minute) * 100)},${92 - total / scale * 80}`);
    return points.join(" ");
  };
  return <section className="desk-card desk-trends"><span className="desk-kicker"><Activity size={14} /> Match analysis</span>
    <div className="desk-analyst-overview"><div><small>Last 15 minutes</small><strong>{trend}</strong></div>
    <div className="desk-analyst-comparison">{([
      ["Passes", homeSummary.passes, awaySummary.passes],
      ["Carries", homeSummary.carries, awaySummary.carries],
      ["Pass accuracy", territoryText(homeSummary.passAccuracy), territoryText(awaySummary.passAccuracy)],
      ["Progressive passes", homeSummary.progressivePasses, awaySummary.progressivePasses],
      ["Intercepted passes", homeSummary.interceptions, awaySummary.interceptions],
      ["Misplaced passes", homeSummary.misplacedPasses, awaySummary.misplacedPasses],
      ["Shots on target", homeSummary.onTarget, awaySummary.onTarget],
      ["Final-third actions", territoryText(homeSummary.finalThirdShare), territoryText(awaySummary.finalThirdShare)],
    ] as const).map(([label, home, away]) => <div key={label}><b>{home}</b><span>{label}</span><b>{away}</b></div>)}</div>
    <div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div>
    <p className="desk-note">Pass accuracy uses classified passes only. Progressive passes are completed passes advancing at least 10 pitch percentage points. Final-third share uses located actions.</p>
  </div>
  <h3>Match Momentum</h3><p className="desk-note">Recorded passes, carries and shots in five-minute intervals. Shots carry the most weight.</p>
    <div className="desk-momentum" aria-label="Attacking activity by five-minute interval">
      {momentum.map(item => <div key={item.minute} title={`${item.minute}–${item.minute + 5}′: ${homeName} ${item.home}, ${awayName} ${item.away}`}>
        <i style={{ height: `${item.home / momentumScale * 48}%` }} /><i style={{ height: `${item.away / momentumScale * 48}%` }} />
      </div>)}
    </div><div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div>
    <div className="desk-analysis-numbers"><span>Passes <b>{passing(homeId)} – {passing(awayId)}</b></span><span>Shots <b>{homeSummary.shots} – {awaySummary.shots}</b></span></div>
    <h3>Chance Quality</h3><p className="desk-note">{heatSide === "home" ? homeName : awayName} · Non-penalty attempts grouped by expected goals. Penalties are shown separately.</p>
    <div className="desk-shot-outcomes">{chanceQuality.buckets.map(bucket => <div key={bucket.label}><span>{bucket.label}</span><b>{bucket.attempts} · {bucket.xg.toFixed(2)} xG</b></div>)}</div>
    {chanceQuality.unclassified > 0 && <p className="desk-note">{chanceQuality.unclassified} attempts have no valid xG value.</p>}
    <h3>Shot Locations</h3><p className="desk-note">Recorded attempts. Hover or focus a marker for details.</p>
    <div className="desk-shot-map" aria-label="Shot locations on pitch">
      {events.filter(event => event.type === "shot" && typeof event.x === "number" && typeof event.y === "number" && event.x >= 0 && event.x <= 100 && event.y >= 0 && event.y <= 100).map(event => <span key={event.id} tabIndex={0} role="img" className={"desk-shot-marker " + (event.clubId === homeId ? "home" : "away") + (event.shotOutcome === "goal" ? " goal" : "")} style={{ left: event.x + "%", top: event.y + "%" }} title={event.minute + "′ · " + (event.playerName ?? "Player") + " · " + (event.shotOutcome ?? "shot") + " · xG " + (event.expectedGoals ?? 0).toFixed(2)} aria-label={event.minute + " minute, " + (event.playerName ?? "Player") + ", " + (event.shotOutcome ?? "shot")} />)}
    </div>
    <div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div>
    <h3>Territory Heat Map</h3>
    <div className="desk-side-switch"><button type="button" aria-pressed={heatSide === "home"} onClick={() => { setHeatSide("home"); setHeatPlayer("team"); }}>Home</button><button type="button" aria-pressed={heatSide === "away"} onClick={() => { setHeatSide("away"); setHeatPlayer("team"); }}>Away</button></div>
    <label className="desk-heat-player">Heat map subject<select value={playerId} onChange={event => setHeatPlayer(event.target.value)}><option value="team">Team activity</option>{heatPlayers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
    <div className="desk-heat-period" aria-label="Heat map period">{(["All", "First half", "Second half"] as const).map(item => <button key={item} type="button" aria-pressed={period === item} onClick={() => setPeriod(item)}>{item}</button>)}</div>
    <MatchHeatPitch cells={cells} count={count} label={playerId === "team" ? heatSide === "home" ? homeName : awayName : heatPlayers.find(([id]) => id === playerId)?.[1] ?? "Player"} />
    <p className="desk-note">{count ? `${count} recorded actions. Brighter areas show more activity. Both halves are oriented toward the right-hand goal.` : "Heat map appears as events with pitch locations are recorded."}</p>
    <h3>Team Shape</h3>
    <p className="desk-note">{heatSide === "home" ? homeName : awayName} · Simulation formation samples, {period.toLowerCase()}. Distances in metres.</p>
    <div className="desk-shot-outcomes">{shapes.map(shape => <div key={shape.phase}><span>{shape.phase} · {shape.samples} samples</span><b>{shape.samples ? `${shape.width}m wide · ${shape.length}m long` : "No samples"}</b>{shape.lineHeight !== null && <small>Defensive line {shape.lineHeight}m from own goal</small>}</div>)}</div>
    <h3>Pressing Effectiveness</h3>
    <p className="desk-note">{heatSide === "home" ? homeName : awayName} · Recorded challenges and pressure on opposing actions.</p>
    {pressing.attempts ? <><div className="desk-shot-outcomes"><div><span>Contests</span><b>{pressing.attempts}</b></div><div><span>Ball wins</span><b>{pressing.wins}</b></div><div><span>Win rate</span><b>{pressing.success}%</b></div></div>
      <div className="desk-shot-outcomes">{pressing.zones.map((zone, index) => <div key={index}><span>{["Own third", "Middle third", "Attacking third"][index]}</span><b>{zone.wins}/{zone.attempts}</b></div>)}</div>
      <div className="desk-network-links">{pressing.players.slice(0, 5).map(player => <div key={player.id}><span>{player.name}</span><b>{player.wins}/{player.attempts} wins</b></div>)}</div>
      <p className="desk-note">Zone figures show wins / contests. Only contests recorded by the match engine are included.</p></> : <p className="desk-note">No defensive contests have been recorded for this team yet.</p>}
    <h3>Passing Network</h3>
    <p className="desk-note">{heatSide === "home" ? homeName : awayName} · Completed passes in the selected period. Lines connect players and grow with each exchange.</p>
    {network.nodes.length ? <svg className="desk-passing-network" viewBox="0 0 100 68" role="img" aria-label="Average positions of completed passes and player connections">
      <rect x="1" y="1" width="98" height="66" fill="none" stroke="#a9d4b6" strokeWidth=".5"/>
      <path d="M50 1v66 M1 14h15v40H1 M99 14H84v40h15" fill="none" stroke="#a9d4b6" strokeWidth=".5"/>
      <circle cx="50" cy="34" r="8" fill="none" stroke="#a9d4b6" strokeWidth=".5"/>
      {network.links.map(link => {
        const a = networkNodes.get(link.from), b = networkNodes.get(link.to);
        return a && b ? <line key={link.from + link.to} x1={a.x} y1={a.y * .68} x2={b.x} y2={b.y * .68} stroke="#f5d479" strokeOpacity=".8" strokeWidth={Math.min(2.2, .4 + link.count * .23)}><title>{a.name} ↔ {b.name} · {link.count} passes</title></line> : null;
      })}
      {network.nodes.map(node => <g key={node.id} tabIndex={0} aria-label={node.name}><circle cx={node.x} cy={node.y * .68} r="1.7" fill="#f1f5f6" stroke="#203846" strokeWidth=".6"/><title>{node.name}</title></g>)}
    </svg> : <p className="desk-note">The network appears when completed passes with player locations are recorded.</p>}
    {network.links.length > 0 && <div className="desk-network-links">{network.links.slice(0, 5).map(link => <div key={link.from + link.to}><span>{networkNodes.get(link.from)?.name} ↔ {networkNodes.get(link.to)?.name}</span><b>{link.count}</b></div>)}</div>}
    <h3>Player Contributions</h3>
    <p className="desk-note">{heatSide === "home" ? homeName : awayName} · {period} · Recorded match actions. Completed passes include only passes with a recorded outcome.</p>
    {contributions.length ? <div className="desk-contribution-scroll"><table className="desk-contribution-table">
      <thead><tr>{["Player", "Goals", "Assists", "Shots", "xG", "Passes", "Carries"].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{contributions.map(p => <tr key={p.id}><th scope="row">{p.name}</th><td>{p.goals}</td><td>{p.assists}</td><td>{p.shots}</td><td>{p.xg.toFixed(2)}</td><td title={p.completed + " completed"}>{p.completed}/{p.passes}</td><td>{p.carries}</td></tr>)}</tbody>
    </table></div> : <p className="desk-note">Player contributions appear when actions are recorded.</p>}
    <h3>Shot Outcomes</h3>
    <p className="desk-note">{heatSide === "home" ? homeName : awayName} · {period}</p>
    <div className="desk-shot-outcomes">{([
      ["Goals", shotBreakdown.goal], ["Saved", shotBreakdown.saved], ["Parried", shotBreakdown.rebound],
      ["Deflected", shotBreakdown.deflected], ["Off target", shotBreakdown.missed], ["Penalties", shotBreakdown.penalties],
      ...(shotBreakdown.unknown ? [["Unclassified", shotBreakdown.unknown]] : []),
    ] as [string, number][]).map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
    <h3>Expected Goals</h3><p className="desk-note">Cumulative xG from recorded shots · {totalXg(homeId).toFixed(2)} – {totalXg(awayId).toFixed(2)}</p>
    <svg className="desk-xg-chart" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={`Expected goals: ${homeName} ${totalXg(homeId).toFixed(2)}, ${awayName} ${totalXg(awayId).toFixed(2)}`}>
      {[12, 52, 92].map(y => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#405363" strokeWidth=".5" />)}
      <polyline points={xgLine(homeId)} fill="none" stroke="#38c6af" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
      <polyline points={xgLine(awayId)} fill="none" stroke="#f5bc52" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />
    </svg>
    <h3>Shot Activity</h3><p className="desk-note">Recorded shots by 15-minute period.</p>
    <div className="desk-trend-chart" aria-label="Shot incidents by period">
      {intervals.map((item) => <div key={item.start}><div className="desk-trend-bars">
        <i style={{ height: `${item.home / max * 100}%` }} title={`${homeName}: ${item.home}`}/>
        <i style={{ height: `${item.away / max * 100}%` }} title={`${awayName}: ${item.away}`}/></div><small>{item.start + 15}′</small></div>)}
    </div><div className="desk-trend-legend"><span>{homeName}</span><span>{awayName}</span></div>
  </section>;
}
