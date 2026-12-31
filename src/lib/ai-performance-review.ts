import type { TacticalPhasePlan } from "./game";
import { stakeholderTraits } from "./football-stakeholders";

export type AIReviewMatch = { fixtureId: string; xg: number; xga: number; possession: number; opponentPress: boolean };

export function aiReviewPlanKey(plan: TacticalPhasePlan) {
  return `${plan.onBall}|${plan.transition}|${plan.offBall}`;
}

/** Review a bounded sequence of performances under the current manager. */
export function reviewAIExecution(managerId: string, previous: readonly AIReviewMatch[], match: AIReviewMatch, plan: TacticalPhasePlan) {
  if (previous.some(item => item.fixtureId === match.fixtureId)) return { history: previous.slice(-5), plan, reason: null };
  const history = [...previous, match].slice(-5);
  if (history.length < 3) return { history, plan, reason: null };
  const traits = stakeholderTraits(managerId);
  const average = (key: "xg" | "xga" | "possession") => history.reduce((sum, item) => sum + item[key], 0) / history.length;
  const xg = average("xg"), xga = average("xga"), possession = average("possession");
  const pressingGames = history.filter(item => item.opponentPress).length;
  const patience = (traits.patience - 50) / 150;
  if ((plan.onBall === "Patient build-up" || plan.onBall === "Play through the press") && pressingGames >= 2 && xga - xg > .45 + patience)
    return { history, plan: { ...plan, onBall: "Direct play" as const, transition: "Release quickly" as const }, reason: "a pressured build-up has repeatedly conceded the better chances" };
  if (plan.onBall === "Patient build-up" && possession >= 55 && xg < .9 - patience)
    return { history, plan: { ...plan, onBall: "Overload the flanks" as const }, reason: "possession has produced too few chances" };
  if (plan.offBall === "High press" && xga >= 1.8 + patience && xga > xg + .35)
    return { history, plan: { ...plan, offBall: "Mid block" as const, transition: "Hold shape" as const }, reason: "the high press has repeatedly exposed the defence" };
  return { history, plan, reason: null };
}
