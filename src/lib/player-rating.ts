// Established European top flights have the strongest average squads. Other
// leagues can still produce exceptional individuals and successful clubs.
const TOP_EUROPEAN_MARKETS = new Set(["England", "Spain", "France", "Germany", "Italy", "Netherlands", "Belgium"]);
const ESTABLISHED_MARKETS = new Set(["Portugal", "Scotland", "Turkey", "Türkiye", "Austria", "Switzerland", "Denmark", "Brazil", "Argentina", "Mexico", "Japan", "South Korea"]);

/** Shared current-ability baselines used by career squads and the world database. */
export function playerRatingBase(reputation: number, tier: number, country?: string) {
  if (tier <= 1) {
    const baseline = 76 + Math.min(25, Math.max(0, reputation - 60)) * 0.2;
    if (!country || TOP_EUROPEAN_MARKETS.has(country)) return baseline;
    const gap = ESTABLISHED_MARKETS.has(country) ? 5 : 11;
    return baseline - gap;
  }
  if (tier === 2) return 64 + (reputation - 55) * 0.3;
  if (tier === 3) return 58 + (reputation - 50) * 0.3;
  if (tier === 4) return 54 + (reputation - 45) * 0.25;
  if (tier === 5) return 50 + (reputation - 40) * 0.22;
  // Historic standing should shape income and expectations, not current ability
  // across the entire squad of a fallen giant at this level.
  if (tier === 6) return 47 + (reputation - 35) * 0.08;
  return 44 + (reputation - 32) * 0.18;
}
