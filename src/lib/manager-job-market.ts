export type JobFitInput = {
  reputation: number; clubReputation: number; currentClubReputation: number;
  currentTier: number; targetTier: number; matches: number; wins: number; draws: number;
  titles: number; promotions: number; dismissals: number;
};

export function assessJobFit(input: JobFitInput) {
  const tierJump = Math.max(0, input.currentTier - input.targetTier);
  const sample = Math.max(0, input.matches);
  const pointsRate = (input.wins * 3 + input.draws + 6) / (3 * (sample + 5));
  const experience = Math.min(12, Math.log2(1 + sample / 8) * 3);
  const results = (pointsRate - .4) * 35;
  const honours = Math.min(14, input.titles * 4 + input.promotions * 3);
  const reputation = Math.max(-20, Math.min(14, (input.reputation - input.clubReputation) * .45));
  const step = tierJump >= 2 ? -32 - (tierJump - 2) * 8 : tierJump === 1 ? -8 : 0;
  const stature = -Math.min(10, Math.max(0, input.clubReputation - input.currentClubReputation - 12) * .35);
  const score = Math.round(Math.max(4, Math.min(96, 52 + experience + results + honours + reputation + step + stature - Math.min(12, input.dismissals * 3))));
  return {
    score, tierJump,
    band: score >= 72 ? "Strong" : score >= 55 ? "Competitive" : score >= 35 ? "Outside chance" : "Long shot",
    reasons: [
      tierJump >= 2 ? "The role is at least two levels above your last appointment." : tierJump === 1 ? "A step up one division is possible with a strong record." : "The division is comparable to or below your last level.",
      sample ? `${sample} matches of managerial experience inform the assessment.` : "You have little recorded managerial experience.",
      `${input.titles} titles and ${input.promotions} promotions on your record.`,
      `Your results and reputation are weighed against the club’s stature.`
    ],
  };
}

export function managerJobSecurity(pressure: number) {
  return pressure >= 80 ? "Under Pressure" : pressure >= 60 ? "Vulnerable" : pressure >= 35 ? "Stable" : pressure >= 15 ? "Secure" : "Untouchable";
}

export function pressureExplanation(pressure: number, position: number | null, target: number, recent: string) {
  const level = pressure >= 80 ? "Critical" : pressure >= 60 ? "High" : pressure >= 35 ? "Moderate" : "Low";
  return { level, explanation: position === null
    ? `Early or estimated assessment. Club target: top ${target}.`
    : `League position ${position}, target top ${target}.${recent ? " Recent form: " + recent + "." : ""}` };
}
