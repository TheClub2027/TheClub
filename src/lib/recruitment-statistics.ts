export type RecruitmentStatisticsFilter = { goals: string; minutes: string; goalsPer90: string; contract: string; wage: string };
export function matchesRecruitmentStatistics(player: { seasonStats?: { goals: number; minutes: number }; contractYears: number; wage: number }, filter: RecruitmentStatisticsFilter, known: boolean, wageEstimate?: number) {
  const active = Object.values(filter).some(v => v.trim() !== "");
  if (!active) return true;
  if (!known) return false;
  const stats = player.seasonStats;
  if (filter.goals && (!stats || stats.goals < Number(filter.goals))) return false;
  if (filter.minutes && (!stats || stats.minutes < Number(filter.minutes))) return false;
  if (filter.goalsPer90 && (!stats || !stats.minutes || stats.goals * 90 / stats.minutes < Number(filter.goalsPer90))) return false;
  if (filter.contract && player.contractYears > Number(filter.contract)) return false;
  if (filter.wage && (wageEstimate === undefined || wageEstimate > Number(filter.wage))) return false;
  return true;
}
export const EMPTY_STATISTICS_FILTER: RecruitmentStatisticsFilter = { goals: "", minutes: "", goalsPer90: "", contract: "", wage: "" };
