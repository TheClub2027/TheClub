export type TakeoverDueDiligence = {
  reviewedSeason: number;
  cash: number;
  debt: number;
  weeklyPayroll: number;
  wageBudget: number;
  transferBudget: number;
  transferPayables: number;
  transferReceivables: number;
  stadiumCapacity: number;
  groundCondition: number;
  squadSize: number;
  operatingNet: number;
  findings: { severity: "low" | "medium" | "high"; label: string; detail: string }[];
};

export function assessTakeoverRisks(input: Omit<TakeoverDueDiligence, "findings">): TakeoverDueDiligence {
  const wageRatio = input.wageBudget > 0 ? input.weeklyPayroll / input.wageBudget : input.weeklyPayroll > 0 ? Infinity : 0;
  const cashWeeks = input.weeklyPayroll > 0 ? Math.max(0, input.cash) / input.weeklyPayroll : Infinity;
  const findings: TakeoverDueDiligence["findings"] = [
    { severity: cashWeeks < 8 ? "high" : cashWeeks < 20 ? "medium" : "low", label: "Cash runway",
      detail: Number.isFinite(cashWeeks) ? Math.floor(cashWeeks) + " weeks of current payroll covered by cash, before other costs." : "No current payroll commitment." },
    { severity: wageRatio > 1.15 ? "high" : wageRatio > 1 ? "medium" : "low", label: "Wage commitments",
      detail: Number.isFinite(wageRatio) ? Math.round(wageRatio * 100) + "% of the weekly wage budget committed." : "Payroll exceeds an unallocated wage budget." },
    { severity: input.debt > Math.max(0, input.cash) ? "high" : input.debt > 0 || input.transferPayables > input.transferReceivables ? "medium" : "low",
      label: "Debt and transfer liabilities", detail: "Review outstanding club debt and scheduled transfer payments alongside receivables." },
    { severity: input.groundCondition < 55 ? "high" : input.groundCondition < 75 ? "medium" : "low", label: "Pitch condition",
      detail: "Pitch condition is " + input.groundCondition + "/100." },
    { severity: input.operatingNet < 0 ? "medium" : "low", label: "Operating outlook",
      detail: input.operatingNet < 0 ? "The first-year forecast projects an operating shortfall." : "The first-year forecast projects a positive net result." },
  ];
  return { ...input, findings };
}
