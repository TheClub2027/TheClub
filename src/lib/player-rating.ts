/** Shared current-ability baselines used by career squads and the world database. */
export function playerRatingBase(reputation: number, tier: number) {
  if (tier <= 1) return 76 + Math.min(25, Math.max(0, reputation - 60)) * 0.2;
  if (tier === 2) return 64 + (reputation - 55) * 0.3;
  if (tier === 3) return 58 + (reputation - 50) * 0.3;
  if (tier === 4) return 54 + (reputation - 45) * 0.25;
  if (tier === 5) return 50 + (reputation - 40) * 0.22;
  // Historic standing should shape income and expectations, not current ability
  // across the entire squad of a fallen giant at this level.
  if (tier === 6) return 47 + (reputation - 35) * 0.06;
  return 44 + (reputation - 32) * 0.18;
}
