import type { Career, ContinentalCompetitionSeason, Fixture } from "./game";
import { continentalStandings } from "./continental-format";
import { liveLeagueLeaders, rankCompetitionLeaders } from "./competition-overview";

/** Index once when displaying a whole region's competitions. */
export function indexContinentalFixtures(fixtures: readonly Fixture[], season: number) {
  const byCompetition = new Map<string, Fixture[]>();
  for (const fixture of fixtures) {
    if (fixture.season !== season || !fixture.competitionName) continue;
    const list = byCompetition.get(fixture.competitionName) ?? [];
    list.push(fixture);
    byCompetition.set(fixture.competitionName, list);
  }
  return byCompetition;
}

export function continentalOverviewData(competition: ContinentalCompetitionSeason, fixtures: readonly Fixture[], players: Career["players"], season: number,
  metric: "goals" | "assists" | "cleanSheets" | "rating", identities?: ReadonlyMap<string, Career["players"][number]>) {
  const matches = fixtures.filter(f => f.season === season && f.competitionName === competition.name);
  const standings = competition.format === "league-phase"
    ? continentalStandings(competition.entrants.map(e => e.clubId), matches.filter(f => f.competitionPhase === "league")) : [];
  // Completed records retain identities even if a player has since retired or left the active database.
  const records = competition.complete && competition.playerStats?.length
    ? competition.playerStats.filter(p => p.season === season).map(p => ({ id: p.playerId, name: p.playerName, clubId: p.clubId,
      leagueId: competition.name, appearances: p.appearances, goals: p.goals, assists: p.assists,
      cleanSheets: p.cleanSheets, rating: p.appearances ? p.performanceScore / 10 : null }))
    : liveLeagueLeaders(matches.map(f => ({ ...f, competition: "league" as const, leagueId: competition.name })), players, season, identities);
  return { matches, standings, records, leaders: rankCompetitionLeaders(records, metric) };
}
