import type { Career, MatchEvent, Position } from "./game";
import type { playerPerformanceHistory } from "./player-performance-history";

type Appearance = ReturnType<typeof playerPerformanceHistory>[number];
type Metric = "goals" | "assists" | "shots" | "saves" | "conceded" | "tackles" | "interceptions" | "presses" | "keyPasses" | "completedPasses";
const metrics: Record<Position, readonly Metric[]> = {
  GK: ["saves", "conceded"], DEF: ["tackles", "interceptions", "completedPasses"],
  MID: ["completedPasses", "keyPasses", "presses"], FWD: ["goals", "shots", "assists"],
};

function countActions(events: readonly MatchEvent[], id: string): Record<Metric, number> {
  const counts: Record<Metric, number> = { goals: 0, assists: 0, shots: 0, saves: 0, conceded: 0, tackles: 0, interceptions: 0, presses: 0, keyPasses: 0, completedPasses: 0 };
  const passes = new Set<string>();
  for (const event of events) {
    if (event.playerId === id) {
      if (event.type === "goal") counts.goals++;
      if (event.type === "shot") counts.shots++;
      if (event.type === "pass") {
        passes.add(event.id);
        if (event.passOutcome === "completed") counts.completedPasses++;
      }
    }
    if (event.type === "goal" && event.assistPlayerId === id) counts.assists++;
    if (event.type === "shot" && event.goalkeeperId === id) {
      if (event.shotOutcome === "saved" || event.shotOutcome === "rebound") counts.saves++;
      if (event.shotOutcome === "goal") counts.conceded++;
    }
    const contest = event.defensiveContest;
    if (contest?.playerId === id) {
      if (contest.kind === "tackle" && contest.won) counts.tackles++;
      if (contest.kind === "interception" && contest.won) counts.interceptions++;
      if (contest.kind === "press") counts.presses++;
    }
  }
  for (const event of events) if (event.type === "shot" && event.keyPassId && passes.has(event.keyPassId)) counts.keyPasses++;
  return counts;
}

/** Compare recent and earlier appearances at the position recorded for that match. */
export function playerPositionTrends(career: Career, playerId: string, appearances: readonly Appearance[]) {
  const fixtures = new Map<string, (typeof career.fixtures)[number]>();
  for (const fixture of [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? []), ...(career.matchArchive ?? [])]) {
    const old = fixtures.get(fixture.id);
    if (!old || (fixture.events?.length ?? 0) > (old.events?.length ?? 0)) fixtures.set(fixture.id, fixture);
  }
  const groups = new Map<Position, { appearances: number; samples: { date: string; id: string; minutes: number; counts: Record<Metric, number> }[] }>();
  const seen = new Set<string>();
  let unclassified = 0;
  for (const appearance of appearances) {
    if (seen.has(appearance.id)) continue;
    seen.add(appearance.id);
    const position = appearance.position as Position | null;
    if (!position || !metrics[position]) { unclassified++; continue; }
    const group = groups.get(position) ?? { appearances: 0, samples: [] };
    group.appearances++;
    const events = fixtures.get(appearance.id)?.events;
    // Older saves can contain only headline incidents. They cannot support
    // action rates, even when an appearance and its minutes are known.
    const detailed = events?.some(e => e.passOutcome !== undefined || e.defensiveContest !== undefined || (e.type === "shot" && e.shotOutcome !== undefined));
    if (events && detailed && appearance.minutes !== null && appearance.minutes > 0)
      group.samples.push({ date: appearance.date, id: appearance.id, minutes: appearance.minutes, counts: countActions(events, playerId) });
    groups.set(position, group);
  }
  const rate = (samples: { minutes: number; counts: Record<Metric, number> }[], metric: Metric) => {
    const minutes = samples.reduce((n, s) => n + s.minutes, 0);
    return minutes ? samples.reduce((n, s) => n + s.counts[metric], 0) * 90 / minutes : null;
  };
  return { unclassified, groups: [...groups].map(([position, group]) => {
    const ordered = group.samples.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    const size = Math.min(5, Math.floor(ordered.length / 2));
    const recent = ordered.slice(0, size), earlier = ordered.slice(size, size * 2);
    return { position, appearances: group.appearances, measured: ordered.length, minutes: ordered.reduce((n,s) => n + s.minutes, 0),
      comparisonSize: size >= 3 ? size : 0,
      metrics: metrics[position].map(metric => ({ metric, per90: rate(ordered, metric),
        change: size >= 3 ? rate(recent, metric)! - rate(earlier, metric)! : null })) };
  }) };
}
