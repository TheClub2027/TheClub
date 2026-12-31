/** Bounded execution estimates shared by the match engine and the manager's desk. */
export type ExecutionInput = {
  id: string; skillFit: number; positionFit: number; roleFamiliarity: number;
  instructionFit: number; instructionActive: boolean; tacticalTraining: boolean;
  condition: number; teamwork: number; pressureHandling: number;
};
const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 55));
export function evaluateTacticalExecution(players: readonly ExecutionInput[], familiarity: number, press: number, tempo: number) {
  const teamUnderstanding = clamp(familiarity);
  const demanding = Math.max(0, press - 60) * .16 + Math.max(0, tempo - 65) * .1;
  const individuals = players.map(p => {
    const understanding = clamp(teamUnderstanding * .38 + clamp(p.roleFamiliarity) * .22
      + clamp(p.skillFit) * .17 + clamp(p.positionFit) * .12 + clamp(p.teamwork) * .11);
    const execution = clamp(understanding + (p.tacticalTraining ? 3 : 0)
      + (clamp(p.pressureHandling) - 60) * .06 + (clamp(p.condition) - 85) * .13
      + (p.instructionActive ? (clamp(p.instructionFit) - 65) * .12 : 0) - demanding);
    return { id: p.id, understanding: Math.round(understanding), execution: Math.round(execution) };
  });
  const average = individuals.length ? individuals.reduce((n, p) => n + p.execution, 0) / individuals.length : 55;
  // Keep execution a small adjustment to existing tactical and player quality effects.
  return { individuals, average: Math.round(average), matchImpact: Math.round(Math.max(-.8, Math.min(.8, (average - 60) * .02)) * 1000) / 1000 };
}
