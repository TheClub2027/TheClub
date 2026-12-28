export const TRAINING_FOCI = ["Tactical shape", "Possession", "Attacking patterns", "Defensive shape", "Transition", "Finishing", "Goalkeeping", "Conditioning", "Recovery", "Matchday"] as const;
export type TrainingFocus = typeof TRAINING_FOCI[number];
export type TrainingDayPlan = { focus: TrainingFocus; afternoon: TrainingFocus; load: "Light" | "Normal" | "Intense" };

export function isTrainingDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = Date.parse(date + "T12:00:00Z");
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === date;
}

/** Matchday is assigned by the fixture calendar and cannot be scheduled manually. */
export function isEditableTrainingPlan(plan: TrainingDayPlan) {
  return TRAINING_FOCI.includes(plan.focus) && TRAINING_FOCI.includes(plan.afternoon)
    && plan.focus !== "Matchday" && plan.afternoon !== "Matchday"
    && ["Light", "Normal", "Intense"].includes(plan.load);
}
export const systemKey = (formation: string, style: string) => formation + "|" + style;

/** Seed an untracked player's prior club experience when they enter a career.
 * Existing recorded experience always takes precedence over this estimate. */
export function withPriorSystemExperience(scores: Record<string, number> | undefined,
  formation: string | undefined, style: string | undefined, priorTeam: number, seed: number) {
  if (Object.keys(scores ?? {}).length || !formation || !style) return scores;
  const variation = (seed >>> 0) % 17 - 8;
  const familiarity = Math.max(30, Math.min(90, Math.round(priorTeam * .8 + 15 + variation)));
  return { [systemKey(formation, style)]: familiarity };
}
const bounded = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 55));
export function individualSystemScore(scores: Record<string, number> | undefined, key: string, fallback = 55) {
  if (scores?.[key] !== undefined) return bounded(scores[key]);
  const [formation, style] = key.split("|");
  const related = Object.entries(scores ?? {}).map(([other, score]) => { const [f, s] = other.split("|"); return 30 + (f === formation ? 22 : 0) + (s === style ? 12 : 0) + Math.max(0, score - 55) * .15; });
  return Math.round(bounded(related.length ? Math.max(30, ...related) : Math.max(30, Math.min(70, fallback - 10))));
}
export function teamSystemScore(base: number, individuals: number[]) {
  if (!individuals.length) return Math.round(bounded(base));
  const average = individuals.reduce((a,b) => a + bounded(b), 0) / individuals.length;
  return Math.round(bounded(base * .7 + average * .3));
}
export function learnSystemScore(current: number, practice: number, coaching: number) {
  const learning = Math.max(.65, Math.min(1.35, 1 + (coaching - 55) / 125));
  return Math.min(100, bounded(current) + practice * learning * Math.max(.2, (110 - current) / 80));
}
export function defaultTrainingDay(date: string, match: boolean): TrainingDayPlan {
  if (match) return { focus: "Matchday", afternoon: "Recovery", load: "Light" };
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  const plans: TrainingDayPlan[] = [
    { focus: "Recovery", afternoon: "Recovery", load: "Light" },
    { focus: "Tactical shape", afternoon: "Possession", load: "Normal" },
    { focus: "Conditioning", afternoon: "Defensive shape", load: "Intense" },
    { focus: "Attacking patterns", afternoon: "Finishing", load: "Normal" },
    { focus: "Transition", afternoon: "Goalkeeping", load: "Normal" },
    { focus: "Tactical shape", afternoon: "Recovery", load: "Light" },
    { focus: "Recovery", afternoon: "Recovery", load: "Light" }];
  return { ...(plans[day] ?? plans[0]) };
}

/** Adapt the automatic programme to the actual fixture calendar. Explicit plans
 * are handled by the caller; matchdays always take precedence. */
export function fixtureAwareTrainingDay(date: string, matchDates: readonly string[]): {
  plan: TrainingDayPlan; reason: "Matchday" | "Post-match recovery" | "Pre-match preparation" | "Congested schedule" | "Weekly programme";
} {
  const day = Date.parse(date + "T00:00:00Z");
  const offsets = matchDates.map(d => (Date.parse(d + "T00:00:00Z") - day) / 86400000)
    .filter(n => Number.isFinite(n) && Math.abs(n) <= 3);
  if (offsets.includes(0)) return { plan: defaultTrainingDay(date, true), reason: "Matchday" };
  // Recovery takes priority when a match follows immediately after another.
  if (offsets.includes(-1)) return { plan: { focus: "Recovery", afternoon: "Recovery", load: "Light" }, reason: "Post-match recovery" };
  if (offsets.includes(1)) return { plan: { focus: "Tactical shape", afternoon: "Recovery", load: "Light" }, reason: "Pre-match preparation" };
  const plan = defaultTrainingDay(date, false);
  if (new Set(offsets.filter(n => Math.abs(n) <= 3)).size >= 2) {
    return { plan: { focus: plan.focus === "Conditioning" ? "Tactical shape" : plan.focus,
      afternoon: "Recovery", load: "Light" }, reason: "Congested schedule" };
  }
  if (offsets.some(n => n === -2 || n === 2) && plan.load === "Intense") {
    return { plan: { ...plan, load: "Normal" }, reason: "Congested schedule" };
  }
  return { plan, reason: "Weekly programme" };
}

/** Index once for a whole league training cycle. Played fixtures remain useful
 * for next-day recovery, including when a save is advanced in bulk. */
export function indexTrainingFixtures(fixtures: readonly { homeClubId: string; awayClubId: string; date: string }[]) {
  const byClub = new Map<string, string[]>();
  for (const fixture of fixtures) for (const id of new Set([fixture.homeClubId, fixture.awayClubId])) {
    const dates = byClub.get(id) ?? [];
    dates.push(fixture.date);
    byClub.set(id, dates);
  }
  return byClub;
}
export function trainingWeekDates(date: string) {
  const d = new Date(date + "T12:00:00Z");
  const monday = new Date(d); monday.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return Array.from({length: 7}, (_, i) => { const day = new Date(monday); day.setUTCDate(monday.getUTCDate() + i); return day.toISOString().slice(0,10); });
}
