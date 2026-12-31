import { deriveBackgroundPlayerRecords } from "./historical-football";
import { expandWorldLeagueArchive } from "./world-league-archive";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES } from "./world-leagues";
import { getBackgroundRosterMarket, releaseBackgroundLeagueLineups } from "./background-roster-market";
import { archivedLeagueLeaders, leadingByMetric, type CompetitionLeader } from "./competition-overview";
import type { WorldLeagueSeasonSummary } from "./world-season-simulation";

const names = new Map(WORLD_CLUB_SEEDS.map(c => [c.short, c.name]));

/** Read one archived league without discarding candidates from its other division. */
export function archivedRegionalLeagueLeaders(summary: WorldLeagueSeasonSummary, leagueId: string): CompetitionLeader[] {
  const country = WORLD_COUNTRIES[summary.countryIndex]?.country;
  const league = WORLD_LEAGUES.find(l => l.id === leagueId && l.country === country);
  const table = summary.tables?.find(t => t.leagueId === leagueId);
  if (!country || !league || !table || !table.results?.length || (summary.rosterMarketVersion ?? 1) < 10) return [];
  const archive = expandWorldLeagueArchive(summary.season, country, league.name, table, id => names.get(id) ?? id, summary);
  if (!archive.results) return [];
  try {
    const records = deriveBackgroundPlayerRecords(league, summary.season, archive.table, archive.results, true, true, true, true, true, true, true, true, summary.rosterMarketVersion ?? 10);
    return archivedLeagueLeaders({ ...archive, ...records });
  } finally { releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, summary.season, summary.rosterMarketVersion ?? 10)); }
}

/** Reconstruct a small batch in a worker; retain only leaderboard candidates. */
export function backgroundCompetitionLeaders(summaries: readonly WorldLeagueSeasonSummary[]): CompetitionLeader[] {
  const leaders: CompetitionLeader[] = [];
  for (const summary of summaries) {
    const country = WORLD_COUNTRIES[summary.countryIndex]?.country;
    if (!country || (summary.rosterMarketVersion ?? 1) < 10) continue;
    const countryLeaders: CompetitionLeader[] = [];
    for (const table of summary.tables ?? []) {
      const league = WORLD_LEAGUES.find(l => l.id === table.leagueId && l.country === country);
      if (!league || !table.results?.length) continue;
      const archive = expandWorldLeagueArchive(summary.season, country, league.name, table, id => names.get(id) ?? id, summary);
      if (!archive.results) continue;
    const records = deriveBackgroundPlayerRecords(league, summary.season, archive.table, archive.results, true, true, true, true, true, true, true, true, summary.rosterMarketVersion ?? 10);
      countryLeaders.push(...leadingByMetric(archivedLeagueLeaders({ ...archive, ...records })));
      releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, summary.season, summary.rosterMarketVersion ?? 10));
    }
    leaders.push(...countryLeaders);
  }
  // Keep each league's candidates for regional dashboards as well as world rankings.
  return leaders;
}
