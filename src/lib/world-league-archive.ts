import { deriveLeagueSeasonRecordBook } from "./league-records";
import type { BackgroundLeagueTableArchive } from "./world-season-simulation";

/** Accept a saved scoreline ledger only when it reproduces every table row. */
export function validateWorldLeagueResults(archive: BackgroundLeagueTableArchive): BackgroundLeagueTableArchive["results"] {
  const { rows, results } = archive;
  if (!Array.isArray(results) || rows.length < 2 || results.length !== rows.length * (rows.length - 1)) return undefined;
  const totals = rows.map(() => [0, 0, 0, 0, 0]);
  const pairs = new Set<string>();
  const rounds = new Set<string>();
  for (const result of results) {
    if (!Array.isArray(result) || (result.length !== 5 && result.length !== 6) || !result.every(Number.isInteger)) return undefined;
    const [round, home, away, hg, ag] = result;
    if (result.length === 6 && (result[5] === undefined || result[5] < 0 || result[5] > 500_000)) return undefined;
    if (round < 1 || round > 2 * (rows.length - 1 + rows.length % 2) || home < 0 || away < 0
      || home >= rows.length || away >= rows.length || home === away || hg < 0 || ag < 0 || hg > 20 || ag > 20) return undefined;
    const pair = `${home}:${away}`;
    if (pairs.has(pair) || rounds.has(`${round}:${home}`) || rounds.has(`${round}:${away}`)) return undefined;
    pairs.add(pair);
    rounds.add(`${round}:${home}`);
    rounds.add(`${round}:${away}`);
    const h = totals[home], a = totals[away];
    h[0] += Number(hg > ag); h[1] += Number(hg === ag); h[2] += Number(hg < ag);
    a[0] += Number(ag > hg); a[1] += Number(hg === ag); a[2] += Number(ag < hg);
    h[3] += hg; h[4] += ag; a[3] += ag; a[4] += hg;
  }
  if (rows.some((row, index) => totals[index].some((value, column) => value !== row[column + 1]))) return undefined;
  return results;
}

/** Convert the compact world ledger into the same archive used by active leagues. */
export function expandWorldLeagueArchive(season: number, country: string, leagueName: string,
  archive: BackgroundLeagueTableArchive, clubName: (id: string) => string,
  movement: { promotedClubIds: readonly string[]; relegatedClubIds: readonly string[] } = { promotedClubIds: [], relegatedClubIds: [] }) {
  const ids = new Set(archive.rows.map(row => row[0]));
  const promotedClubIds = [...new Set(movement.promotedClubIds)].filter(id => ids.has(id));
  const relegatedClubIds = [...new Set(movement.relegatedClubIds)].filter(id => ids.has(id));
  const promoted = new Set(promotedClubIds), relegated = new Set(relegatedClubIds);
  const table = archive.rows.map(([clubId, wins, draws, losses, goalsFor, goalsAgainst], index) => ({
    season, clubId, club: clubName(clubId), leagueId: archive.leagueId, leagueName,
    position: index + 1, points: wins * 3 + draws, wins, draws, losses,
    played: wins + draws + losses, goalsFor, goalsAgainst, promoted: promoted.has(clubId), relegated: relegated.has(clubId),
  }));
  const results = validateWorldLeagueResults(archive);
  return {
    season, country, leagueId: archive.leagueId, leagueName, table, results,
    records: deriveLeagueSeasonRecordBook(table, results ?? []),
    promotedClubIds, relegatedClubIds,
  };
}
