export const TRAINING_FOCI = ["Tactical shape", "Possession", "Attacking patterns", "Defensive shape", "Transition", "Finishing", "Goalkeeping", "Conditioning", "Recovery", "Matchday"] as const;
export type TrainingFocus = typeof TRAINING_FOCI[number];
export type TrainingDayPlan = { focus: TrainingFocus; afternoon: TrainingFocus; load: "Light" | "Normal" | "Intense" };
export const systemKey = (formation: string, style: string) => formation + "|" + style;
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
export function trainingWeekDates(date: string) {
  const d = new Date(date + "T12:00:00Z");
  const monday = new Date(d); monday.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
  return Array.from({length: 7}, (_, i) => { const day = new Date(monday); day.setUTCDate(monday.getUTCDate() + i); return day.toISOString().slice(0,10); });
}
