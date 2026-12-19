export type RecruitmentInterest = "Interested" | "Possible" | "Doubtful" | "No interest";

export const RECRUITMENT_INTERESTS: readonly RecruitmentInterest[] = ["Interested", "Possible", "Doubtful", "No interest"];

export function interestDescription(interest: RecruitmentInterest) {
  return {
    Interested: "Open to talks with the club.",
    Possible: "Improved personal terms may persuade the player.",
    Doubtful: "The player would expect a substantial premium.",
    "No interest": "The player is very unlikely to accept even a strong offer.",
  }[interest];
}

/** Stable per player and club so reopening talks cannot reroll a decision. */
export function assessOfferedInterest(interest: RecruitmentInterest, input: {
  playerId: string; clubId: string; season: number; weeklyWage: number; expectedWage: number;
}) {
  const ratio = input.weeklyWage / Math.max(1, input.expectedWage);
  let hash = input.season;
  for (const char of `${input.playerId}:${input.clubId}`) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  if (interest === "No interest") return ratio >= 1.5 && hash % 100 === 0;
  if (interest === "Doubtful") return ratio >= 1.35;
  if (interest === "Possible") return ratio >= 1.1;
  return ratio >= .8;
}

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
  const band = (score: number): RecruitmentInterest => score >= 72 ? "Interested" : score >= 55 ? "Possible" : score >= 38 ? "Doubtful" : "No interest";
  return { transfer: eliteBarrier ? "No interest" as const : band(transferScore), loan: band(loanScore) };
}
