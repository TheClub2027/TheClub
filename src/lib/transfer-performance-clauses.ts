export const TRANSFER_BONUS_TRIGGERS = ["Appearances", "Goals", "Assists", "Clean sheets", "International caps", "League title", "Cup win", "Team of the season", "Player of the season"] as const;
export type TransferBonusTrigger = typeof TRANSFER_BONUS_TRIGGERS[number];
export type TransferPerformanceBonus = { trigger: TransferBonusTrigger; amount: number; threshold?: number };
export const COUNTED_TRANSFER_BONUSES: readonly TransferBonusTrigger[] = ["Appearances", "Goals", "Assists", "Clean sheets", "International caps"];
export type BonusEvidence = { goals: number; assists: number; leagueTitles: number; cupWins: number; teamSelections: number;
  appearances?: number; cleanSheets?: number; internationalCaps?: number; playerAwards?: number };

export function validTransferBonuses(bonuses: readonly TransferPerformanceBonus[] | undefined) {
  return !bonuses || (Array.isArray(bonuses) && bonuses.length <= 10
    && new Set(bonuses.map(b => b && b.trigger + ":" + (b.threshold ?? 1))).size === bonuses.length && bonuses.every(b =>
    b && TRANSFER_BONUS_TRIGGERS.includes(b.trigger) && Number.isSafeInteger(b.amount) && b.amount > 0 && b.amount <= 100_000_000
    && (COUNTED_TRANSFER_BONUSES.includes(b.trigger) ? Number.isInteger(b.threshold) && b.threshold! >= 1 && b.threshold! <= 200 : b.threshold === undefined || b.threshold === 1)));
}

export function transferBonusEarned(bonus: TransferPerformanceBonus, evidence: BonusEvidence) {
  const counts: Record<TransferBonusTrigger, number> = { Goals: evidence.goals, Assists: evidence.assists,
    Appearances: evidence.appearances ?? 0, "Clean sheets": evidence.cleanSheets ?? 0, "International caps": evidence.internationalCaps ?? 0,
    "League title": evidence.leagueTitles, "Cup win": evidence.cupWins, "Team of the season": evidence.teamSelections,
    "Player of the season": evidence.playerAwards ?? 0 };
  return counts[bonus.trigger] >= (bonus.threshold ?? 1);
}
