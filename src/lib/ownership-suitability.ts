export type OwnershipSuitabilityCheck = { label: string; passed: boolean; detail: string };

export function assessOwnershipSuitability(input: {
  reputation: number; arrears: number; fundingAvailable: number;
  fundingRequired: number; competingHolding: string | null; loanWithinLimit: boolean;
}): OwnershipSuitabilityCheck[] {
  return [
    { label: "Ownership record", passed: input.reputation >= 58,
      detail: input.reputation >= 58 ? "Owner reputation meets the league threshold." : "Owner reputation is below the required 58." },
    { label: "Debt obligations", passed: input.arrears === 0,
      detail: input.arrears === 0 ? "No overdue secured payments." : "Resolve overdue secured payments before acquiring another club." },
    { label: "Proof of funds", passed: input.fundingAvailable >= input.fundingRequired,
      detail: input.fundingAvailable >= input.fundingRequired ? "Cash covers equity, fees and first-year debt service." : "Available cash does not cover the required funding." },
    { label: "Secured borrowing", passed: input.loanWithinLimit,
      detail: input.loanWithinLimit ? "Borrowing is within the secured lending limit." : "Borrowing exceeds the secured lending limit." },
    { label: "Competition integrity", passed: !input.competingHolding,
      detail: input.competingHolding ? "The group already controls " + input.competingHolding + " in this competition." : "No conflicting holding in the same competition." },
  ];
}
