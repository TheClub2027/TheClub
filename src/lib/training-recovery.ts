import type { TrainingDayPlan } from "./training-planner";

/** Daily recovery and training load, excluding match minutes. */
export function getDailyTrainingRecovery(plan: TrainingDayPlan, options: {
  injured: boolean; rest: boolean; cultureAdjustment: number; professionalism: number;
  medicalLevel: number; intensity?: "Steady" | "Focused" | "Intensive";
}) {
  const { injured, rest, cultureAdjustment, professionalism, medicalLevel, intensity } = options;
  const recoverySessions = Number(plan.focus === "Recovery") + Number(plan.afternoon === "Recovery");
  const activeSessions = [plan.focus, plan.afternoon].filter(f => f !== "Recovery" && f !== "Matchday").length;
  const load = plan.load === "Intense" ? 1.5 : plan.load === "Light" ? .65 : 1;
  const individual = intensity === "Intensive" ? -0.65 : intensity === "Steady" ? .35 : 0;
  const professional = Math.max(-.8, Math.min(.8, (professionalism - 60) / 25 / 3));
  const medical = Math.min(3, Math.max(0, medicalLevel)) / 3;
  const base = injured ? 2 : rest ? 5.5 : 4.2;
  // A matchday is handled by the match load and should not grant a second recovery.
  if (plan.focus === "Matchday") return 0;
  return Math.round(Math.max(0, base + medical + cultureAdjustment / 5 + professional
    + recoverySessions * .45 - activeSessions * .65 * load + (activeSessions ? individual : 0)) * 100) / 100;
}
