import { calculatePlayerMarketValue } from "./player-economy";
export type RecruitmentStatisticsFilter = { goals: string; minutes: string; goalsPer90: string; contract: string; wage: string; maxMinutes?: string; maxValue?: string; minValue?: string; minAssists?: string; valueOpportunity?: string; aboveAverage?: string };
export function matchesRecruitmentStatistics(player: { seasonStats?: { goals: number; minutes: number; assists?: number }; contractYears: number; wage: number; value?: number; age?: number }, filter: RecruitmentStatisticsFilter, known: boolean, wageEstimate?: number, valueEstimate?: number, benchmark?: { ability?: number; goalsPer90?: number }) {
  const active = Object.values(filter).some(v => Boolean(v?.trim()));
  if (!active) return true;
  if (!known) return false;
  const stats = player.seasonStats;
  if (filter.goals && (!stats || stats.goals < Number(filter.goals))) return false;
  if (filter.minutes && (!stats || stats.minutes < Number(filter.minutes))) return false;
  if (filter.goalsPer90 && (!stats || !stats.minutes || stats.goals * 90 / stats.minutes < Number(filter.goalsPer90))) return false;
  if (filter.contract && player.contractYears > Number(filter.contract)) return false;
  if (filter.wage && (wageEstimate === undefined || wageEstimate > Number(filter.wage))) return false;
  if (filter.maxMinutes && (!stats || stats.minutes > Number(filter.maxMinutes))) return false;
  if (filter.minAssists && (stats?.assists === undefined || stats.assists < Number(filter.minAssists))) return false;
  if (filter.maxValue && (valueEstimate === undefined || valueEstimate > Number(filter.maxValue))) return false;
  if (filter.minValue && (valueEstimate === undefined || valueEstimate < Number(filter.minValue))) return false;
  if (filter.valueOpportunity === "on") {
    if (valueEstimate === undefined || benchmark?.ability === undefined || player.age === undefined) return false;
    const reference = calculatePlayerMarketValue(benchmark.ability, benchmark.ability, player.age);
    if (valueEstimate > reference * .75) return false;
  }
  if (filter.aboveAverage === "on") {
    if (!stats?.minutes || stats.minutes < 450 || benchmark?.goalsPer90 === undefined) return false;
    if (stats.goals * 90 / stats.minutes <= benchmark.goalsPer90) return false;
  }
  return true;
}
export const EMPTY_STATISTICS_FILTER: RecruitmentStatisticsFilter = { goals: "", minutes: "", goalsPer90: "", contract: "", wage: "", maxMinutes: "", maxValue: "", minValue: "", minAssists: "" };
