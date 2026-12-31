import type { Career } from "./game";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES } from "./world-leagues";
import { competitionRegion } from "./competition-overview";

export type RegionalTableRow = { clubId: string; club: string; played: number; wins?: number; draws?: number; losses?: number; goalsFor: number; goalsAgainst: number; points: number };

/** Pre-season standings need only the club directory, so they can render immediately. */
export function regionalOpeningTables(overrides: Readonly<Record<string, string>> = {}) {
  const leagueCountries = new Map(WORLD_LEAGUES.map(l => [l.id, l.country]));
  const tables = new Map<string, RegionalTableRow[]>();
  for (const club of WORLD_CLUB_SEEDS) {
    const override = overrides[club.short];
    const leagueId = override && leagueCountries.get(override) === club.country ? override : club.leagueId;
    const rows = tables.get(leagueId) ?? [];
    rows.push({ clubId: club.short, club: club.name, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 });
    tables.set(leagueId, rows);
  }
  for (const rows of tables.values()) rows.sort((a, b) => a.club.localeCompare(b.club));
  return tables;
}

/** Read archived world tables directly from their compact records, without expanding player histories. */
export function regionalArchivedTables(career: Pick<Career, "worldLeagueHistory" | "leagueHistory">, season: number, region: string, names: ReadonlyMap<string, string>) {
  const tables = new Map<string, RegionalTableRow[]>();
  for (const summary of career.worldLeagueHistory ?? []) {
    if (summary.season !== season || (region !== "World" && WORLD_COUNTRIES[summary.countryIndex]?.continent !== region)) continue;
    for (const table of summary.tables ?? []) tables.set(table.leagueId, table.rows.map(([clubId, wins, draws, losses, goalsFor, goalsAgainst]) => ({
      clubId, club: names.get(clubId) ?? clubId, played: wins + draws + losses, wins, draws, losses, goalsFor, goalsAgainst, points: wins * 3 + draws,
    })));
  }
  for (const archive of career.leagueHistory ?? []) {
    if (archive.season !== season || (region !== "World" && competitionRegion(archive.country) !== region)) continue;
    tables.set(archive.leagueId, archive.table.map(r => ({ clubId: r.clubId ?? "", club: r.club, played: r.played ?? r.wins + (r.draws ?? 0) + (r.losses ?? 0), wins: r.wins, draws: r.draws, losses: r.losses,
      goalsFor: r.goalsFor ?? 0, goalsAgainst: r.goalsAgainst ?? 0, points: r.points })));
  }
  return tables;
}
