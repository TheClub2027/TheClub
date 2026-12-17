export const HOME_MATCH_ADVANTAGE = 0.18;

/** Shared scoring baseline for live, quick and background matches. */
export function expectedGoalsPer90(attack: number, defence: number, homeAdvantage: number, xgAdjustment = 0) {
  return Math.max(0.24, Math.min(3.5, 1.3 + (attack - defence) * 0.05 + homeAdvantage + xgAdjustment));
}

/** Seeded callers supply their own random stream. */
export function sampleMatchPoisson(lambda: number, random: () => number, maximumDraws = 8) {
  const threshold = Math.exp(-Math.max(0, lambda));
  let product = 1;
  let count = 0;
  do {
    count += 1;
    product *= random();
  } while (product > threshold && count < maximumDraws);
  return count - 1;
}
