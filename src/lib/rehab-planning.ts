export type RehabPlan = "Conservative" | "Standard" | "Accelerated";
type RehabPlayer = { injury?: string | null; injuryWeeksRemaining?: number; injuryInitialWeeks?: number; rehabPlan?: RehabPlan; rehabRiskUntil?: string };
/** A plan is selected once per injury. Suspected concussion cannot be accelerated. */
export function applyRehabPlan(player: RehabPlayer, plan: RehabPlan, date: string) {
  const remaining = player.injuryWeeksRemaining ?? 0;
  if (!remaining || player.rehabPlan || plan === "Accelerated" && /concussion|head/i.test(player.injury ?? "")) return null;
  const weeks = Math.max(1, remaining + (plan === "Conservative" ? 1 : plan === "Accelerated" ? -1 : 0));
  const timestamp = Date.parse(date + "T12:00:00Z");
  if (!Number.isFinite(timestamp)) return null;
  return { rehabPlan: plan, injuryWeeksRemaining: weeks, rehabRiskUntil: new Date(timestamp + (weeks * 7 + 14) * 86400000).toISOString().slice(0, 10) };
}
/** Only cleared players in the return window carry the additional risk. */
export function rehabRiskMultiplier(player: RehabPlayer, date: string) {
  if ((player.injuryWeeksRemaining ?? 0) > 0 || !player.rehabRiskUntil || date > player.rehabRiskUntil) return 1;
  return player.rehabPlan === "Accelerated" ? 1.8 : player.rehabPlan === "Conservative" ? .65 : 1.15;
}
