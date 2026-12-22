import { mediaHash, type MediaPerson } from "./media-personalities";

export type MediaEvent = {
  id: string; date: string; kind: "Interview" | "Result" | "Delegation" | "Statement" | "Apology" | "Ban";
  detail: string; sentiment: number; board: number; supporters: number; squad: number; scrutiny: number;
};
export type MediaCareer = { events: MediaEvent[]; bannedIds: string[]; delegated: number };
const clamp = (n: number) => Math.max(0, Math.min(100, n));
export const emptyMediaCareer = (): MediaCareer => ({ events: [], bannedIds: [], delegated: 0 });

/** One event per decision or result. Replaying a calendar arrival cannot apply it twice. */
export function appendMediaEvent(state: MediaCareer | undefined, event: MediaEvent): MediaCareer {
  const current = state ?? emptyMediaCareer();
  if (current.events.some(item => item.id === event.id)) return current;
  return { ...current, events: [...current.events, event].slice(-500) };
}

export function mediaAttention(reputation: number, expectations: number, recentResults: string[], cupRun = false) {
  const losses = recentResults.filter(r => r === "L").length;
  return Math.round(clamp(12 + reputation * .52 + expectations * .12 + losses * 4 + (cupRun ? 12 : 0)));
}

export function delegatedMediaEvent(state: MediaCareer | undefined, fixtureId: string, date: string): MediaCareer {
  const current = state ?? emptyMediaCareer();
  if (current.events.some(e => e.id === `delegation:${fixtureId}`)) return current;
  const count = current.delegated + 1;
  return { ...appendMediaEvent(current, { id: `delegation:${fixtureId}`, date, kind: "Delegation",
    detail: count > 2 ? "Repeated delegation has increased press scrutiny." : "The assistant handled the briefing.",
    sentiment: count > 2 ? -2 : 0, board: 0, supporters: 0, squad: 0, scrutiny: count > 2 ? 3 : 0 }), delegated: count };
}

export function mediaSentiment(state: MediaCareer | undefined, date: string, baseline: number) {
  const events = state?.events ?? [];
  const cutoff = new Date(Date.parse(date + "T12:00:00Z") - 7 * 86400000).toISOString().slice(0, 10);
  const scoreAt = (day: string) => clamp(baseline + events.filter(e => e.date <= day).reduce((n, e) => n + e.sentiment, 0));
  const score = Math.round(scoreAt(date));
  const trend = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.parse(date + "T12:00:00Z") - (6 - i) * 86400000).toISOString().slice(0, 10);
    return { date: day, score: Math.round(scoreAt(day)) };
  });
  return { score, trend, change: score - Math.round(scoreAt(cutoff)), drivers: events.filter(e => e.date <= date).slice(-12).reverse() };
}

export function selectAvailableJournalist(person: MediaPerson, banned: readonly string[], fixtureId: string, getPerson: (index: number) => MediaPerson | null, count: number) {
  if (!banned.includes(person.id)) return person;
  const start = mediaHash(fixtureId) % count;
  for (let i = 0; i < count; i++) {
    const candidate = getPerson((start + i) % count);
    if (candidate && !banned.includes(candidate.id)) return candidate;
  }
  return person;
}
