export type RecruitmentInterest = "Interested" | "Open to discussion" | "Unlikely" | "Not interested";

/** An initial enquiry is indicative. A formal offer still determines the decision. */
export function assessRecruitmentInterest(input: {
  ability: number; age: number; sourceReputation: number; destinationReputation: number;
  sourceTier: number; destinationTier: number; morale: number; loanListed?: boolean; transferListed?: boolean;
}) {
  const gap = input.destinationReputation - input.sourceReputation;
  const drop = input.destinationTier - input.sourceTier;
  const eliteBarrier = input.age <= 22 && input.ability >= 80 && drop > 0 && input.morale > 35;
  const transferScore = 65 + gap * .7 - Math.max(0, drop) * 10
    + (input.transferListed ? 12 : 0) + (input.morale < 40 ? 12 : 0) + (input.age >= 30 ? 8 : 0);
  const loanScore = 48 + gap * .35 - Math.max(0, drop) * 4
    + (input.loanListed ? 25 : 0) + (input.age <= 23 ? 12 : 0);
  const band = (score: number): RecruitmentInterest => score >= 72 ? "Interested" : score >= 55 ? "Open to discussion" : score >= 38 ? "Unlikely" : "Not interested";
  return { transfer: eliteBarrier ? "Not interested" as const : band(transferScore), loan: band(loanScore) };
}
