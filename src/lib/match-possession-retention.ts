import type { TacticalPhasePlan } from "./game";

export function possessionRetentionChance(input: {
  plan: TacticalPhasePlan; oppositionPlan: TacticalPhasePlan;
  pressing: number; defensiveLine: number; compactness: number;
  defensiveFamiliarity?: number; defensiveFatigue?: number;
  buildupQuality?: number; attackingFamiliarity?: number; attackingFatigue?: number;
}) {
  const bounded = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 50));
  const { plan, oppositionPlan } = input;
  const base = plan.transition === "Counter-attack" ? .42 : plan.onBall === "Patient build-up" ? .70 : .58;
  const press = bounded(input.pressing), line = bounded(input.defensiveLine), compact = bounded(input.compactness);
  // Patient circulation offers control, but a coordinated press can disrupt it.
  const highPress = oppositionPlan.offBall === "High press";
  const pressure = highPress ? Math.max(0, press - 45) * .0018 + Math.max(0, line - 55) * .0008
    : oppositionPlan.offBall === "Low block" ? 0 : Math.max(0, press - 65) * .0008;
  const exposed = plan.onBall === "Patient build-up" || plan.onBall === "Play through the press" ? 1
    : plan.onBall === "Direct play" || plan.transition === "Counter-attack" ? .45 : .75;
  const compactPressure = highPress ? Math.max(0, compact - 55) * .0005 : 0;
  const coordination = .8 + bounded(input.defensiveFamiliarity ?? 55) * .004;
  const freshness = 1 - bounded(input.defensiveFatigue ?? 0) * .003;
  const quality = (bounded(input.buildupQuality ?? 55) - 55) / 100;
  const familiarity = (bounded(input.attackingFamiliarity ?? 55) - 55) / 100;
  const fatigue = bounded(input.attackingFatigue ?? 0) / 100;
  const execution = (quality * .15 + familiarity * .10 - fatigue * .045) * exposed;
  return Math.max(.2, Math.min(.85, base + execution - (pressure + compactPressure) * exposed * coordination * freshness));
}

export function combinePossessionControl(windows: readonly { home: number; away: number }[]) {
  return windows.reduce((total, window) => ({ home: total.home + window.home, away: total.away + window.away }), { home: 0, away: 0 });
}
