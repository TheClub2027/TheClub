const RATING_POINTS = [[1, 10_000], [40, 50_000], [60, 1_000_000], [70, 20_000_000],
  [80, 80_000_000], [90, 150_000_000], [99, 420_000_000]];
const AGE_POINTS = [[16, .24], [18, .72], [20, 1.18], [23, 1.08], [27, 1], [30, .86], [34, .61], [38, .34], [42, .18]];

/** Shared market-value bands for generated and career players. */
/** Recognition from recorded senior and international appearances, capped to avoid runaway prices. */
export function playerPublicRecognition(player: { internationalCaps?: number; careerStats?: { appearances: number; goals: number } }) {
  const appearances = player.careerStats?.appearances ?? 0;
  const goals = player.careerStats?.goals ?? 0;
  return Math.min(1, Math.max(0, (appearances - 60) / 500) + Math.max(0, player.internationalCaps ?? 0) / 120 + Math.max(0, goals - 30) / 400);
}

export function calculatePlayerMarketValue(overall: number, potential: number, age: number, marketCountry?: string, clubReputation?: number, publicRecognition = 0) {
  // Children in development programmes have no professional market valuation.
  if (age < 16) return 0;
  const rating = Math.max(1, Math.min(99, Math.round(overall)));
  const headroom = Math.max(0, Math.min(30, potential - rating));
  const upperRating = RATING_POINTS.findIndex(([point]) => rating <= point);
  const lower = RATING_POINTS[Math.max(0, upperRating - 1)];
  const higher = RATING_POINTS[Math.max(0, upperRating)];
  const base = lower[1] * Math.pow(higher[1] / lower[1], (rating - lower[0]) / Math.max(1, higher[0] - lower[0]));

  const agePoints = AGE_POINTS;
  const upper = agePoints.findIndex(([years]) => age <= years);
  const ageFactor = upper <= 0 ? (upper === 0 ? agePoints[0][1] : agePoints[agePoints.length - 1][1])
    : agePoints[upper - 1][1] + (age - agePoints[upper - 1][0]) / (agePoints[upper][0] - agePoints[upper - 1][0]) * (agePoints[upper][1] - agePoints[upper - 1][1]);
  const potentialFactor = 1 + Math.min(0.3, headroom * (.006 + .006 * Math.max(0, Math.min(1, (27 - age) / 6))));
  // Domestic demand and purchasing power affect local valuations. Elite players
  // retain an international market even when playing in a smaller economy.
  const emergingMarkets = new Set(["Nigeria", "Ghana", "Senegal", "Kenya", "Uganda", "Tanzania", "Zambia", "Zimbabwe", "Morocco", "Egypt", "Tunisia", "Algeria", "Cameroon", "Ivory Coast", "Indonesia", "Vietnam", "Thailand", "Malaysia", "India", "Bangladesh", "Pakistan", "Nepal", "Bolivia", "Paraguay", "Peru", "Ecuador", "Venezuela", "Honduras", "Guatemala", "El Salvador", "Jamaica"]);
  // Export demand raises prices for elite talent, while the domestic market
  // still provides opportunities for buyers from wealthier leagues.
  const localFactor = marketCountry && emergingMarkets.has(marketCountry.trim().replace(/\b\w/g, letter => letter.toUpperCase()).replace(/\B\w/g, letter => letter.toLowerCase()))
    ? Math.min(.9, .35 + Math.max(0, rating - 65) * .018)
    : 1;
  // Visibility creates a premium when a player moves to a prominent club.
  // Lower-reputation clubs retain the opportunity to discover undervalued talent.
  const visibility = clubReputation === undefined ? 1 : Math.max(.55, Math.min(1.55, .55 + (clubReputation - 30) * .016));
  return Math.max(1_000, Math.round(base * ageFactor * potentialFactor * localFactor * visibility * (1 + Math.max(0, Math.min(1, publicRecognition)) * .3) / 1_000) * 1_000);
}
