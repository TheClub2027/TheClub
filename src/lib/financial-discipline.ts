export type FinancialDisciplineInput = {
  repeatedCostBreach: boolean;
  rollingLossBreach: boolean;
  squadCostRatio: number;
  squadCostLimit: number;
  rollingLoss: number;
  lossAllowance: number;
  previousSanctions: number;
};

/** Apply only after a repeat cost breach or a completed rolling-loss review. */
export function determineFinancialDiscipline(input: FinancialDisciplineInput) {
  if (!input.repeatedCostBreach && !input.rollingLossBreach) return null;
  const costExcess = input.squadCostLimit > 0 ? input.squadCostRatio / input.squadCostLimit - 1 : 0;
  const lossExcess = input.lossAllowance > 0 ? input.rollingLoss / input.lossAllowance - 1 : 0;
  const severe = (input.repeatedCostBreach && costExcess >= .25) || (input.rollingLossBreach && lossExcess >= .5);
  const repeat = input.previousSanctions > 0;
  return {
    pointsDeducted: Math.min(15, 6 + (severe ? 3 : 0) + (repeat ? 3 : 0)),
    registrationEmbargo: true,
    severity: severe ? "Severe" as const : "Standard" as const,
    repeatOffender: repeat,
  };
}
