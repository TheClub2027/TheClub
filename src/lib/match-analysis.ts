import type { MatchEvent } from "./game";

export type EvidenceCategory = "All" | "Passing" | "Pressure" | "Chances";

/** Return the underlying recorded incidents for an analyst claim. Pressure
 * belongs to the defending club even when attached to an opponent's action. */
export function getAnalystEventEvidence(events: readonly MatchEvent[], clubId: string, category: EvidenceCategory, fromMinute = 0, toMinute = 120) {
  return events.filter(event => event.minute >= fromMinute && event.minute <= toMinute && (
    category === "Pressure" ? event.defensiveContest?.clubId === clubId
      : category === "Passing" ? event.clubId === clubId && event.type === "pass"
        : category === "Chances" ? event.clubId === clubId && event.type === "shot"
          : (event.clubId === clubId && ["pass", "carry", "shot", "goal", "foul", "offside"].includes(event.type)) || event.defensiveContest?.clubId === clubId
  )).slice().sort((a, b) => a.minute - b.minute || a.id.localeCompare(b.id));
}

/** Count observed changes of possession and the next recorded action.
 * Event timestamps have minute precision, so these are not second-by-second timings.
 */
export function getTransitionEvidence(events: readonly MatchEvent[], clubId: string, isHome: boolean) {
  const actions = events.filter(e => e.clubId && ["pass", "carry", "shot"].includes(e.type))
    .slice().sort((a, b) => a.minute - b.minute);
  let regains = 0, forwardReleases = 0, retained = 0;
  for (let i = 1; i < actions.length; i++) {
    const previous = actions[i - 1], current = actions[i];
    if (current.clubId !== clubId || previous.clubId === clubId || current.minute - previous.minute > 2) continue;
    regains++;
    const next = actions[i + 1];
    if (next?.clubId === clubId && next.minute - current.minute <= 2) retained++;
    if (current.type === "shot" || (current.type === "pass" && current.passOutcome === "completed"
      && Number.isFinite(current.passStartX) && Number.isFinite(current.x)
      && (current.x! - current.passStartX!) * (isHome !== (current.minute > 45) ? 1 : -1) >= 10)) forwardReleases++;
  }
  return { regains, retained, forwardReleases };
}

/** Match event coordinates are percentages of the pitch. */
export function getMatchTerritoryCells(events: readonly MatchEvent[], clubId: string, isHome?: boolean) {
  const cells = Array<number>(48).fill(0);
  let count = 0;
  for (const event of events) {
    if (event.clubId !== clubId || !["pass", "carry", "shot"].includes(event.type)
      || typeof event.x !== "number" || typeof event.y !== "number"
      || !Number.isFinite(event.x) || !Number.isFinite(event.y)
      || event.x < 0 || event.x > 100 || event.y < 0 || event.y > 100) continue;
    const reverse = isHome !== undefined && (isHome === (event.minute > 45));
    const x = reverse ? 100 - event.x : event.x;
    const y = reverse ? 100 - event.y : event.y;
    const column = Math.min(7, Math.floor(x / 100 * 8));
    const row = Math.min(5, Math.floor(y / 100 * 6));
    cells[row * 8 + column] += 1;
    count += 1;
  }
  return { cells, count };
}

/** Summarise recorded incidents only. Coordinates are in the shared pitch frame. */
export function getAnalystSummary(events: readonly MatchEvent[], clubId: string, isHome: boolean) {
  const own = events.filter(event => event.clubId === clubId);
  const actions = own.filter(event => ["pass", "carry", "shot"].includes(event.type));
  const located = actions.filter(event => typeof event.x === "number" && Number.isFinite(event.x) && event.x >= 0 && event.x <= 100);
  const finalThird = located.filter(event => (isHome !== (event.minute > 45)) ? event.x! >= 66.67 : event.x! <= 33.33).length;
  const shots = own.filter(event => event.type === "shot");
  const latestMinute = Math.max(0, ...events.map(item => item.minute));
  const recent = actions.filter(event => event.minute > latestMinute - 15);
  const passes = own.filter(event => event.type === "pass");
  const classified = passes.filter(event => event.passOutcome !== undefined);
  const completed = classified.filter(event => event.passOutcome === "completed").length;
  const progressive = passes.filter(event => {
    if (event.passOutcome !== "completed" || !Number.isFinite(event.passStartX) || !Number.isFinite(event.x)) return false;
    const direction = isHome !== (event.minute > 45) ? 1 : -1;
    return (event.x! - event.passStartX!) * direction >= 10;
  }).length;
  return {
    passes: passes.length,
    completedPasses: completed,
    classifiedPasses: classified.length,
    passAccuracy: classified.length ? Math.round(completed / classified.length * 100) : null,
    progressivePasses: progressive,
    interceptions: classified.filter(event => event.passOutcome === "intercepted").length,
    misplacedPasses: classified.filter(event => event.passOutcome === "loose" || event.passOutcome === "out").length,
    carries: own.filter(event => event.type === "carry").length,
    shots: shots.length,
    onTarget: shots.filter(event => event.shotOutcome === "goal" || event.shotOutcome === "saved" || event.shotOutcome === "rebound").length,
    expectedGoals: shots.reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0),
    finalThirdShare: located.length ? Math.round(finalThird / located.length * 100) : null,
    recentActions: recent.length,
  };
}

/** Player contributions from the same recorded incidents used by the live feed. */
export function getPlayerContributions(events: readonly MatchEvent[], clubId: string) {
  const players = new Map<string, { id: string; name: string; passes: number; completed: number; carries: number; shots: number; goals: number; assists: number; xg: number }>();
  const player = (id: string, name?: string) => {
    const entry = players.get(id) ?? { id, name: name ?? id, passes: 0, completed: 0, carries: 0, shots: 0, goals: 0, assists: 0, xg: 0 };
    if (name) entry.name = name;
    players.set(id, entry);
    return entry;
  };
  for (const event of events) {
    if (event.clubId !== clubId) continue;
    if (event.playerId) {
      const entry = player(event.playerId, event.playerName);
      if (event.type === "pass") { entry.passes++; if (event.passOutcome === "completed") entry.completed++; }
      if (event.type === "carry") entry.carries++;
      if (event.type === "shot") { entry.shots++; entry.xg += event.expectedGoals ?? 0; }
      if (event.type === "goal") entry.goals++;
    }
    if (event.type === "goal" && event.assistPlayerId) player(event.assistPlayerId, event.assistPlayerName).assists++;
  }
  return [...players.values()].sort((a,b) => b.goals - a.goals || b.assists - a.assists || b.xg - a.xg || b.passes - a.passes || a.name.localeCompare(b.name));
}

export function getShotBreakdown(events: readonly MatchEvent[], clubId: string) {
  const shots = events.filter(event => event.clubId === clubId && event.type === "shot");
  const outcomes = { goal: 0, saved: 0, rebound: 0, deflected: 0, missed: 0, blocked: 0, unknown: 0, penalties: 0 };
  for (const shot of shots) {
    outcomes[shot.shotOutcome ?? "unknown"]++;
    if (shot.isPenalty) outcomes.penalties++;
  }
  return outcomes;
}

/** Compare chance quality using recorded xG only, keeping penalties separate. */
export function getChanceQuality(events: readonly MatchEvent[], clubId: string) {
  const buckets = [
    { label: "Low quality", attempts: 0, xg: 0 },
    { label: "Medium quality", attempts: 0, xg: 0 },
    { label: "High quality", attempts: 0, xg: 0 },
    { label: "Penalties", attempts: 0, xg: 0 },
  ];
  let unclassified = 0;
  for (const event of events) {
    if (event.clubId !== clubId || event.type !== "shot") continue;
    const xg = event.expectedGoals;
    if (typeof xg !== "number" || !Number.isFinite(xg) || xg < 0 || xg > 1) { unclassified++; continue; }
    const bucket = buckets[event.isPenalty ? 3 : xg < .1 ? 0 : xg < .3 ? 1 : 2];
    bucket.attempts++;
    bucket.xg += xg;
  }
  return { buckets, unclassified };
}

/** Pressure attempts are attached to the attacking incident, so count them for the defender. */
export function getPressingAnalysis(events: readonly MatchEvent[], clubId: string, isHome: boolean) {
  const zones = Array.from({ length: 3 }, () => ({ attempts: 0, wins: 0 }));
  const players = new Map<string, { id: string; name: string; attempts: number; wins: number; tackles: number; interceptions: number }>();
  let attempts = 0, wins = 0;
  for (const event of events) {
    const contest = event.defensiveContest;
    if (!contest || contest.clubId !== clubId || !Number.isFinite(contest.x) || contest.x < 0 || contest.x > 100) continue;
    const forward = isHome !== (event.minute > 45);
    const x = forward ? contest.x : 100 - contest.x;
    const zone = zones[Math.min(2, Math.floor(x / (100 / 3)))];
    zone.attempts++; attempts++;
    if (contest.won) { zone.wins++; wins++; }
    const player = players.get(contest.playerId) ?? { id: contest.playerId, name: contest.playerName ?? contest.playerId, attempts: 0, wins: 0, tackles: 0, interceptions: 0 };
    player.attempts++;
    if (contest.won) player.wins++;
    if (contest.kind === "tackle") player.tackles++;
    if (contest.kind === "interception") player.interceptions++;
    players.set(player.id, player);
  }
  return { attempts, wins, success: attempts ? Math.round(wins / attempts * 100) : null, zones,
    players: [...players.values()].sort((a,b) => b.wins - a.wins || b.attempts - a.attempts) };
}

/** Average sampled simulation shapes, keeping possession phases separate. */
export function getShapeAnalysis(events: readonly MatchEvent[], clubId: string) {
  return (["In possession", "Out of possession"] as const).map(phase => {
    const samples = events.flatMap(event => event.shapeEvidence ?? []).filter(sample => sample.clubId === clubId && sample.phase === phase);
    const average = (values: number[]) => values.length ? Math.round(values.reduce((a,b) => a+b, 0) / values.length * 10) / 10 : null;
    return { phase, samples: samples.length, width: average(samples.map(s => s.width)), length: average(samples.map(s => s.length)),
      lineHeight: average(samples.flatMap(s => s.lineHeight === null ? [] : [s.lineHeight])) };
  });
}

/** Average observed pass endpoints by player and count completed links. */
export function getPassingNetwork(events: readonly MatchEvent[], clubId: string, isHome: boolean) {
  const nodes = new Map<string, { id: string; name: string; x: number; y: number; samples: number }>();
  const links = new Map<string, { from: string; to: string; count: number }>();
  const add = (id: string, name: string, x: number, y: number, reverse: boolean) => {
    const node = nodes.get(id) ?? { id, name, x: 0, y: 0, samples: 0 };
    node.x += reverse ? 100 - x : x;
    node.y += reverse ? 100 - y : y;
    node.samples++;
    nodes.set(id, node);
  };
  const names = new Map(events.filter(e => e.clubId === clubId && e.playerId && e.playerName).map(e => [e.playerId!, e.playerName!]));
  const valid = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 100;
  for (const event of events) {
    if (event.clubId !== clubId || event.type !== "pass" || event.passOutcome !== "completed"
      || !event.playerId || !event.recipientId || event.playerId === event.recipientId
      || !valid(event.passStartX) || !valid(event.passStartY) || !valid(event.x) || !valid(event.y)) continue;
    const reverse = isHome === (event.minute > 45);
    add(event.playerId, names.get(event.playerId) ?? event.playerId, event.passStartX, event.passStartY, reverse);
    add(event.recipientId, names.get(event.recipientId) ?? event.recipientId, event.x, event.y, reverse);
    const [from, to] = [event.playerId, event.recipientId].sort();
    const key = from + "|" + to;
    const link = links.get(key) ?? { from, to, count: 0 };
    link.count++;
    links.set(key, link);
  }
  return { nodes: [...nodes.values()].map(node => ({ ...node, x: node.x / node.samples, y: node.y / node.samples })),
    links: [...links.values()].sort((a,b) => b.count - a.count || a.from.localeCompare(b.from)) };
}
