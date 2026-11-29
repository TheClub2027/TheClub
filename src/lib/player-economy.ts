/** Shared market-value bands for generated and career players. */
export function calculatePlayerMarketValue(overall: number, potential: number, age: number) {
  const rating = Math.max(1, Math.min(99, Math.round(overall)));
  const headroom = Math.max(0, Math.min(30, potential - rating));
  let base: number;

  if (rating >= 90) base = 150_000_000 + (rating - 90) * 30_000_000;
  else if (rating >= 80) base = 80_000_000 + (rating - 80) * 7_000_000;
  else if (rating >= 70) base = 20_000_000 + (rating - 70) * 5_500_000;
  else if (rating >= 60) base = 1_000_000 + (rating - 60) * 1_900_000;
  else if (rating >= 40) base = 50_000 + (rating - 40) * 47_500;
  else base = Math.max(10_000, rating * 1_250);

  const ageFactor = age < 18 ? 0.32 : age <= 20 ? 1.18 : age <= 23 ? 1.08 : age <= 27 ? 1 : age <= 30 ? 0.86 : Math.max(0.42, 0.78 - (age - 31) * 0.07);
  const potentialFactor = 1 + Math.min(0.3, headroom * (age <= 21 ? 0.012 : 0.006));
  return Math.round(base * ageFactor * potentialFactor / 10_000) * 10_000;
}
