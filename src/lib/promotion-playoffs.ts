import type { HistoricalPlayoffResult } from "./historical-football";

/** Record a seeded knockout bracket for the promotion winner already selected by the season engine. */
export function buildPromotionPlayoff(qualifiers: string[], champion: string, seed: string): HistoricalPlayoffResult[] {
  if (![2, 4, 6].includes(qualifiers.length) || !qualifiers.includes(champion) || new Set(qualifiers).size !== qualifiers.length) return [];
  const results: HistoricalPlayoffResult[] = [];
  const hash = (text: string) => Array.from(text).reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const match = (homeClubId: string, awayClubId: string, stage: HistoricalPlayoffResult["stage"]) => {
    const roll = hash(seed + stage + homeClubId + awayClubId);
    const winnerClubId = homeClubId === champion || awayClubId === champion ? champion : roll % 2 ? homeClubId : awayClubId;
    const loserGoals = (roll >>> 4) % 2;
    const winnerGoals = loserGoals + 1 + ((roll >>> 8) % 3);
    results.push({ stage, homeClubId, awayClubId, winnerClubId, homeGoals: winnerClubId === homeClubId ? winnerGoals : loserGoals, awayGoals: winnerClubId === awayClubId ? winnerGoals : loserGoals });
    return winnerClubId;
  };
  if (qualifiers.length === 2) match(qualifiers[1], qualifiers[0], "Final");
  if (qualifiers.length === 4) {
    const a = match(qualifiers[0], qualifiers[3], "Semi-final");
    const b = match(qualifiers[1], qualifiers[2], "Semi-final");
    match(a, b, "Final");
  }
  if (qualifiers.length === 6) {
    const q1 = match(qualifiers[2], qualifiers[5], "Quarter-final");
    const q2 = match(qualifiers[3], qualifiers[4], "Quarter-final");
    const a = match(qualifiers[0], q2, "Semi-final");
    const b = match(qualifiers[1], q1, "Semi-final");
    match(a, b, "Final");
  }
  return results;
}
