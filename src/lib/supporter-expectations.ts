export type SupporterAchievement = { season: number; position: number; clubs: number; tier: number; promoted: boolean; relegated: boolean };

/** Recent results weigh most, with a lasting memory of historic success. */
export function supporterExpectation(history: readonly SupporterAchievement[], clubs: number, reputation: number, tier = 1) {
  const count = Math.max(2, clubs);
  if (!history.length) return Math.max(1, Math.min(count, Math.round(count * (reputation >= 70 ? 0.3 : reputation >= 50 ? 0.5 : 0.6))));
  const recent = history.slice(-5);
  const relativePosition = (season: SupporterAchievement) => Math.max(1, Math.min(count,
    1 + (Math.max(1, Math.min(season.clubs, season.position)) - 1) / Math.max(1, season.clubs - 1) * (count - 1) + (season.tier - tier) * 2));
  const average = recent.reduce((sum, season) => sum + relativePosition(season), 0) / recent.length;
  const best = Math.min(...history.map(relativePosition));
  const promotions = recent.filter(season => season.promoted).length;
  const relegations = recent.filter(season => season.relegated).length;
  const ambition = best <= 2 ? 1.5 : best <= Math.ceil(count * 0.25) ? 0.8 : 0;
  return Math.max(1, Math.min(count, Math.round(average - ambition - promotions * 0.5 + relegations * 0.5)));
}
