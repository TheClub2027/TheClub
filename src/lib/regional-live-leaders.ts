import { backgroundCountryStandings } from "./world-season-simulation";
import { deriveBackgroundPlayerRecords } from "./historical-football";
import { archivedLeagueLeaders, leadingByMetric } from "./competition-overview";
import { WORLD_LEAGUES } from "./world-leagues";
import { getBackgroundRosterMarket, releaseBackgroundLeagueLineups } from "./background-roster-market";
import { backgroundMonthlyAwards, backgroundSeasonManagerAward } from "./background-monthly-awards";
import { backgroundManagersForSeason } from "./background-manager-identities";
import type { AIManagerChange } from "./game";

/** Derive leaders from the scorelines already used for the regional standings. */
export function backgroundRegionalLeaders(season: number, country: string, round: number, overrides: Record<string, string>, leagueId?: string) {
  if (round < 1) return [];
  const tables = backgroundCountryStandings(season, country, round, overrides);
  try {
    return tables.flatMap(t => {
      const league = WORLD_LEAGUES.find(l => l.id === t.leagueId);
      if (!league || (leagueId && t.leagueId !== leagueId) || !t.results.length) return [];
      const records = deriveBackgroundPlayerRecords({ ...league, rounds: Math.max(1, t.round) }, season, t.evidenceTable, t.results, true, true, true, true, true, true, true, true, 10);
      return leadingByMetric(archivedLeagueLeaders({ season, leagueId: league.id, leagueName: league.name, country, table: [], promotedClubIds: [], relegatedClubIds: [], ...records }));
    });
  } finally { releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, season)); }
}

export function backgroundRegionalAwards(season: number, country: string, round: number, overrides: Record<string, string>, leagueId: string, beforeMonth: string, changes: readonly AIManagerChange[] = []) {
  const table = backgroundCountryStandings(season, country, round, overrides).find(t => t.leagueId === leagueId);
  const league = WORLD_LEAGUES.find(l => l.id === leagueId);
  if (!table || !league || !table.results.length) return { awards: [], manager: undefined };
  try {
    const records = deriveBackgroundPlayerRecords({ ...league, rounds: Math.max(1, table.round) }, season, table.evidenceTable, table.results, true, true, true, true, true, true, true, true, 10);
    const archive = { season, leagueId, leagueName: league.name, country, table: table.evidenceTable, results: table.results,
      promotedClubIds: [], relegatedClubIds: [], ...records };
    const identities = backgroundManagersForSeason(changes, season, round);
    return { awards: backgroundMonthlyAwards(archive, 10, identities).filter(a => a.month < beforeMonth), manager: backgroundSeasonManagerAward(archive, identities) };
  } finally { releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, season)); }
}
