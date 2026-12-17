export type FinancialAppeal = {
  season: number;
  date: string;
  outcome: "Upheld" | "Reduced" | "Dismissed";
  reason: string;
  originalPoints: number;
  originalEmbargo: boolean;
};

/** The panel considers the current forecast as mitigation for the original finding. */
export function evaluateFinancialAppeal(input: { points: number; embargo: boolean; squadRatio: number; ratioLimit: number; projectedResult: number }) {
  const strong = input.squadRatio <= input.ratioLimit * .9 && input.projectedResult >= 0;
  const partial = input.squadRatio <= input.ratioLimit && input.projectedResult >= 0;
  if (strong) return { outcome: "Upheld" as const, points: 0, embargo: false, reason: "The revised forecast demonstrates a substantial cost buffer and a non-negative operating result." };
  if (partial) return { outcome: "Reduced" as const, points: Math.ceil(input.points / 2), embargo: input.embargo, reason: "The revised forecast meets the cost limit, but the panel retains the registration restriction and part of the deduction." };
  return { outcome: "Dismissed" as const, points: input.points, embargo: input.embargo, reason: "The revised forecast does not demonstrate sufficient financial recovery." };
}

export function financialAppealDeadline(season: number) {
  return `${2026 + season - 1}-07-15`;
}
