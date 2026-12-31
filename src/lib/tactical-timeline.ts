import type { MatchTacticalSnapshot } from "./game";

export type TacticalTimelineEntry = { minute: number; snapshot: MatchTacticalSnapshot };

/** Keep the first plan and each subsequent change, including changes back to an earlier plan. */
export function recordTacticalTimeline(entries: TacticalTimelineEntry[] | undefined, minute: number, snapshot: MatchTacticalSnapshot) {
  const previous = entries?.at(-1);
  if (previous && JSON.stringify(previous.snapshot) === JSON.stringify(snapshot)) return entries!;
  const next = (entries ?? []).filter(entry => entry.minute !== minute);
  return [...next, { minute, snapshot: structuredClone(snapshot) }];
}

export function tacticalTimelinePeriods(entries: TacticalTimelineEntry[], end: number) {
  return entries.map((entry, index) => ({ ...entry, end: entries[index + 1]?.minute ?? end }))
    .filter(entry => entry.end > entry.minute);
}

/** Attribute a match to the plan used for most minutes, including touchline changes. */
export function dominantTacticalSnapshot(entries: readonly TacticalTimelineEntry[] | undefined, end = 90): MatchTacticalSnapshot | undefined {
  if (!entries?.length || !Number.isFinite(end) || end <= 0) return undefined;
  const ordered = [...entries].filter(e => Number.isFinite(e.minute) && e.minute >= 0 && e.minute < end).sort((a,b) => a.minute-b.minute);
  if (!ordered.length || ordered[0].minute !== 0 || ordered.some((e,i) => i > 0 && e.minute === ordered[i-1].minute)) return undefined;
  const totals = new Map<string, { snapshot: MatchTacticalSnapshot; minutes: number }>();
  for (const period of tacticalTimelinePeriods(ordered, end)) {
    const s = period.snapshot;
    const key = [s.formation, s.style, s.mentality, s.tacticalPhasePlan?.onBall, s.tacticalPhasePlan?.transition, s.tacticalPhasePlan?.offBall,
      ...[s.pressingIntensity, s.defensiveLine, s.passingTempo, s.attackingWidth, s.defensiveCompactness].map(v => v == null ? "default" : Math.round(v / 10))].join("|");
    const prior = totals.get(key);
    totals.set(key, { snapshot: s, minutes: (prior?.minutes ?? 0) + period.end-period.minute });
  }
  return [...totals.values()].sort((a,b) => b.minutes-a.minutes)[0]?.snapshot;
}

/** Fraction of recorded match time spent pressing high, including touchline changes. */
export function highPressShare(entries: readonly TacticalTimelineEntry[] | undefined, end = 90): number | undefined {
  if (!entries?.length || !Number.isFinite(end) || end <= 0 || entries.some(e => !e.snapshot.tacticalPhasePlan)) return undefined;
  const ordered = [...entries].sort((a,b) => a.minute-b.minute);
  if (ordered[0].minute !== 0) return undefined;
  if (ordered.some((e,i) => !Number.isFinite(e.minute) || e.minute < 0 || i > 0 && e.minute === ordered[i-1].minute)) return undefined;
  return tacticalTimelinePeriods(ordered.filter(e => e.minute < end), end).reduce((sum, p) => sum + (p.snapshot.tacticalPhasePlan?.offBall === "High press" ? p.end-p.minute : 0), 0) / end;
}
