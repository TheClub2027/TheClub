/** Shared market-value bands for generated and career players. */
export function calculatePlayerMarketValue(overall: number, potential: number, age: number, marketCountry?: string) {
  // Children in development programmes have no professional market valuation.
  if (age < 16) return 0;
  const rating = Math.max(1, Math.min(99, Math.round(overall)));
  const headroom = Math.max(0, Math.min(30, potential - rating));
  let base: number;

  if (rating >= 90) base = 150_000_000 + (rating - 90) * 30_000_000;
  else if (rating >= 80) base = 80_000_000 + (rating - 80) * 7_000_000;
  else if (rating >= 70) base = 20_000_000 + (rating - 70) * 5_500_000;
  else if (rating >= 60) base = 1_000_000 + (rating - 60) * 1_900_000;
  else if (rating >= 40) base = 50_000 + (rating - 40) * 47_500;
  else base = Math.max(10_000, rating * 1_250);

  const agePoints = [[16, .24], [18, .72], [20, 1.18], [23, 1.08], [27, 1], [30, .86], [34, .61], [38, .34], [42, .18]];
  const upper = agePoints.findIndex(([years]) => age <= years);
  const ageFactor = upper <= 0 ? (upper === 0 ? agePoints[0][1] : agePoints[agePoints.length - 1][1])
    : agePoints[upper - 1][1] + (age - agePoints[upper - 1][0]) / (agePoints[upper][0] - agePoints[upper - 1][0]) * (agePoints[upper][1] - agePoints[upper - 1][1]);
  const potentialFactor = 1 + Math.min(0.3, headroom * (age <= 21 ? 0.012 : 0.006));
  // Domestic demand and purchasing power affect local valuations. Elite players
  // retain an international market even when playing in a smaller economy.
  const emergingMarkets = new Set(["Nigeria", "Ghana", "Senegal", "Kenya", "Uganda", "Tanzania", "Zambia", "Zimbabwe", "Morocco", "Egypt", "Tunisia", "Algeria", "Cameroon", "Ivory Coast", "Indonesia", "Vietnam", "Thailand", "Malaysia", "India", "Bangladesh", "Pakistan", "Nepal", "Bolivia", "Paraguay", "Peru", "Ecuador", "Venezuela", "Honduras", "Guatemala", "El Salvador", "Jamaica"]);
  // Export demand raises prices for elite talent, while the domestic market
  // still provides opportunities for buyers from wealthier leagues.
  const localFactor = marketCountry && emergingMarkets.has(marketCountry.trim().replace(/\b\w/g, letter => letter.toUpperCase()).replace(/\B\w/g, letter => letter.toLowerCase()))
    ? Math.min(.9, .35 + Math.max(0, rating - 65) * .018)
    : 1;
  return Math.max(1_000, Math.round(base * ageFactor * potentialFactor * localFactor / 1_000) * 1_000);
}
