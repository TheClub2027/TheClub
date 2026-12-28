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
