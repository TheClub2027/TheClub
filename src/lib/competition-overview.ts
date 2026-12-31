import type { Career, Fixture, LeagueSeasonArchive } from "./game";
import type { LeagueDefinition } from "./league-pyramid";
import { WORLD_COUNTRIES } from "./world-leagues";
import { earnsLiveCleanSheet } from "./clean-sheet";
import { competitionDisplayName } from "./competition-names";

export type CompetitionLeader = { id: string; name: string; clubId: string; leagueId: string; appearances: number; goals: number; assists: number; cleanSheets: number; rating: number | null };

/** Combine a player's recorded performances across competitions and transfers. */
export function aggregateCompetitionLeaders(rows: readonly CompetitionLeader[]): CompetitionLeader[] {
  const combined = new Map<string, CompetitionLeader & { ratingTotal: number; rated: number }>();
  for (const row of rows) {
    const previous = combined.get(row.id);
    if (!previous) {
      combined.set(row.id, { ...row, ratingTotal: row.rating === null ? 0 : row.rating * row.appearances,
        rated: row.rating === null ? 0 : row.appearances });
      continue;
    }
    previous.appearances += row.appearances;
    previous.goals += row.goals;
    previous.assists += row.assists;
    previous.cleanSheets += row.cleanSheets;
    if (previous.leagueId !== row.leagueId) previous.leagueId = "Multiple competitions";
    if (row.rating !== null) { previous.ratingTotal += row.rating * row.appearances; previous.rated += row.appearances; }
  }
  return [...combined.values()].map(({ ratingTotal, rated, ...row }) => ({ ...row, rating: rated ? Math.round(ratingTotal / rated * 100) / 100 : null }));
}

/** League-only evidence, including the club represented at the time of each match. */
export function liveLeagueLeaders(fixtures: readonly Fixture[], players: Career["players"], season: number,
  identities: ReadonlyMap<string, Career["players"][number]> = new Map(players.map(p => [p.id, p]))): CompetitionLeader[] {
  const samples = new Map<string, CompetitionLeader & { ratingTotal: number; rated: number }>();
  for (const f of fixtures) {
    if (!f.played || f.season !== season || !f.leagueId || (f.competition && f.competition !== "league") || f.homeGoals === null || f.awayGoals === null) continue;
    for (const [clubId, ids, conceded] of [[f.homeClubId, f.homePlayerIds ?? [], f.awayGoals], [f.awayClubId, f.awayPlayerIds ?? [], f.homeGoals]] as const) {
      for (const id of new Set(ids)) {
        const p = identities.get(id); if (!p) continue;
        const key = f.leagueId + ":" + id;
        const s = samples.get(key) ?? { id, name: p.name, clubId, leagueId: f.leagueId, appearances: 0, goals: 0, assists: 0, cleanSheets: 0, rating: null, ratingTotal: 0, rated: 0 };
        s.appearances++;
        if (p.position === "GK") {
          const events = f.events ?? [];
          const entered = events.find(e => e.type === "substitution" && e.clubId === clubId && e.playerId === id)?.minute ?? 0;
          const left = events.find(e => (e.type === "substitution" && e.clubId === clubId && e.playerOffId === id) || (e.type === "red-card" && e.playerId === id))?.minute ?? 90;
          const goalsRecorded = events.filter(e => e.type === "goal" && e.clubId !== null).length;
          if ((goalsRecorded === (f.homeGoals ?? 0) + (f.awayGoals ?? 0) && events.length)
            ? earnsLiveCleanSheet(events, clubId, entered, left) : conceded === 0 && left - entered >= 60) s.cleanSheets++;
        }
        const rating = f.playerMatchRatings?.[id];
        if (rating !== undefined && Number.isFinite(rating) && rating >= 0 && rating <= 10) { s.ratingTotal += rating; s.rated++; }
        for (const event of f.events ?? []) if (event.type === "goal" && event.clubId === clubId) {
          if (event.playerId === id) s.goals++;
          if (event.assistPlayerId === id) s.assists++;
        }
        samples.set(key, s);
      }
    }
  }
  return [...samples.values()].map(({ ratingTotal, rated, ...s }) => ({ ...s, rating: rated ? Math.round(ratingTotal/rated*100)/100 : null }));
}

export function archivedLeagueLeaders(archive: LeagueSeasonArchive): CompetitionLeader[] {
  return (archive.playerStats ?? []).map(p => ({ id: p.id, name: p.name, clubId: p.clubId, leagueId: archive.leagueId,
    appearances: p.appearances, goals: p.goals, assists: p.assists, cleanSheets: p.position === "GK" ? p.cleanSheets : 0,
    rating: p.appearances ? Math.round(p.performanceScore / 10 * 100) / 100 : null }));
}

export function leadingByMetric(rows: readonly CompetitionLeader[]) {
  const result = new Map<string, CompetitionLeader>();
  for (const metric of ["goals", "assists", "cleanSheets", "rating"] as const)
    for (const row of rankCompetitionLeaders(rows, metric)) result.set(`${row.leagueId}:${row.id}`, row);
  return [...result.values()];
}

const countryRegions = new Map(WORLD_COUNTRIES.map(country => [country.country, country.continent]));

export function competitionRegion(country: string) {
  return countryRegions.get(country);
}

export function rankCompetitionLeaders(rows: readonly CompetitionLeader[], metric: "goals" | "assists" | "cleanSheets" | "rating") {
  // Ratings need a minimum sample; a single excellent appearance should not top the season.
  return rows.filter(r => metric === "rating" ? r.rating !== null && r.appearances >= 5 : r[metric] > 0)
    .sort((a,b) => (b[metric] ?? 0) - (a[metric] ?? 0) || b.appearances-a.appearances || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0,20);
}

export function overviewLeagues(leagues: readonly LeagueDefinition[], region: string, search: string) {
  const query = search.trim().toLocaleLowerCase();
  return leagues.filter(l => (region === "World" || competitionRegion(l.country) === region) &&
    (!query || `${l.name} ${competitionDisplayName(l.name)} ${l.country} ${competitionRegion(l.country) ?? ""}`.toLocaleLowerCase().includes(query)));
}

/** Keep the desk within the current search and region, even after changing filters. */
export function selectOverviewLeague(matches: readonly LeagueDefinition[], topLeagues: readonly LeagueDefinition[], selected: string) {
  return matches.find(league => league.id === selected)
    ?? topLeagues.find(league => matches.some(match => match.id === league.id))
    ?? matches[0];
}
