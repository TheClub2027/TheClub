import { deriveBackgroundPlayerRecords, type TeamOfSeasonCandidate } from "./historical-football";
import { worldCrownPerformance } from "./world-crown-scoring";
import { getBackgroundRosterMarket, releaseBackgroundLeagueLineups } from "./background-roster-market";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES } from "./world-leagues";

const clubNames = new Map(WORLD_CLUB_SEEDS.map(club => [club.short, club.name]));
import { expandWorldLeagueArchive } from "./world-league-archive";
import type { WorldLeagueSeasonSummary } from "./world-season-simulation";
import type { Career, SeasonAward } from "./game";

export type WorldCrownJob = { season: number; summaries: WorldLeagueSeasonSummary[]; activeWinner?: CrownCandidate };
export type CrownCandidate = Omit<SeasonAward, "id" | "award" | "leagueId" | "leagueName"> & { leagueId: string; leagueName: string };
export type WorldHonourCandidate = CrownCandidate & { position: TeamOfSeasonCandidate["position"]; age: number; continent: string };

/** Keep the strongest candidates per position and continent between worker batches. */
export function compactWorldHonours(rows: WorldHonourCandidate[]) {
  const compare = (a: WorldHonourCandidate, b: WorldHonourCandidate) => b.performanceScore-a.performanceScore || b.appearances-a.appearances || a.playerId.localeCompare(b.playerId);
  const eligible = [...new Map(rows.filter(r => r.appearances >= 10).map(r => [r.playerId,r])).values()].sort(compare);
  const selected = new Map<string,WorldHonourCandidate>();
  for (const position of ["GK","DEF","MID","FWD"] as const) for (const r of eligible.filter(p => p.position === position).slice(0,4)) selected.set(r.playerId,r);
  for (const continent of new Set(eligible.map(p => p.continent))) { const r = eligible.find(p => p.continent === continent)!; selected.set(r.playerId,r); }
  return [...selected.values()];
}

export function backgroundWorldHonours(summary: WorldLeagueSeasonSummary): WorldHonourCandidate[] {
  const entry = WORLD_COUNTRIES[summary.countryIndex], country = entry?.country;
  if (!country || !summary.tables || (summary.rosterMarketVersion ?? 1) < 10) return [];
  const candidates: WorldHonourCandidate[] = [];
  for (const table of summary.tables) {
    const league = WORLD_LEAGUES.find(l => l.id === table.leagueId && l.country === country);
    if (!league || !table.results?.length) continue;
    const archive = expandWorldLeagueArchive(summary.season, country, league.name, table, id => clubNames.get(id) ?? id, summary);
    if (!archive.results) continue;
    const version = summary.rosterMarketVersion ?? 1;
    const records = deriveBackgroundPlayerRecords(league, summary.season, archive.table, archive.results, true,true,true,true,true,true,true,true,version);
    candidates.push(...records.playerStats.filter(p => p.appearances >= 10).map(p => ({ season: summary.season, playerId: p.id, playerName: p.name,
      clubId: p.clubId, clubName: p.clubName, leagueId: league.id, leagueName: league.name, appearances: p.appearances, goals: p.goals,
      assists: p.assists, cleanSheets: p.cleanSheets, performanceScore: backgroundCrownScore(p,league.tier), position: p.position, age: p.age, continent: entry.continent })));
    releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, summary.season, version));
  }
  return compactWorldHonours(candidates);
}

/** Compare like-for-like season scores, then sustained appearances and a stable identity. */
export function chooseWorldCrown(candidates: CrownCandidate[]) {
  return candidates.filter(p => p.appearances >= 10).sort((a,b) =>
    b.performanceScore - a.performanceScore || b.appearances - a.appearances || a.playerId.localeCompare(b.playerId))[0];
}

/** Background and active candidates use the same season-performance scale. */
export const backgroundCrownScore = worldCrownPerformance;

/** Reconstruct only recorded seasons. Run in a worker so the game remains responsive. */
export function backgroundCrownCandidate(summary: WorldLeagueSeasonSummary): CrownCandidate | undefined {
  const country = WORLD_COUNTRIES[summary.countryIndex]?.country;
  if (!country || !summary.tables || (summary.rosterMarketVersion ?? 1) < 10) return undefined;
  let best: CrownCandidate | undefined;
  for (const table of summary.tables) {
    const league = WORLD_LEAGUES.find(l => l.id === table.leagueId && l.country === country);
    if (!league || !table.results?.length) continue;
    const archive = expandWorldLeagueArchive(summary.season, country, league.name, table, id => clubNames.get(id) ?? id, summary);
    if (!archive.results) continue;
    const version = summary.rosterMarketVersion ?? 1;
    const records = deriveBackgroundPlayerRecords(league, summary.season, archive.table, archive.results,
      true, true, true, true, true, true, true, true, version);
    const candidate = chooseWorldCrown(records.playerStats.map(p => ({
      season: summary.season, playerId: p.id, playerName: p.name, clubId: p.clubId, clubName: p.clubName,
      leagueId: league.id, leagueName: league.name, appearances: p.appearances, goals: p.goals,
      assists: p.assists, cleanSheets: p.cleanSheets, performanceScore: backgroundCrownScore(p, league.tier),
    })));
    best = chooseWorldCrown([...(best ? [best] : []), ...(candidate ? [candidate] : [])]);
    releaseBackgroundLeagueLineups(getBackgroundRosterMarket(country, summary.season, version));
  }
  return best;
}

export function worldCrownAward(job: WorldCrownJob): SeasonAward | undefined {
  const winner = chooseWorldCrown([
    ...(job.activeWinner ? [job.activeWinner] : []),
    ...job.summaries.flatMap(s => { const p = backgroundCrownCandidate(s); return p ? [p] : []; }),
  ]);
  return winner ? { ...winner, id: job.season + "-career-world-world-player-of-the-year-" + winner.playerId,
    award: "World Player of the Year", leagueId: "career-world", leagueName: "World football" } : undefined;
}
