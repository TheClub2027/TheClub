import { backgroundFixtureDay, backgroundGoalMinutes, getBackgroundLeagueLineup, getBackgroundRosterMarket, getBackgroundSubstitutions, releaseBackgroundLeagueLineups } from "./background-roster-market";
import { getWorldStaffById, staffStartIndexForClub } from "./world-staff-database";
import type { MonthlyFootballAward } from "./competition-rewards";
import type { LeagueSeasonArchive } from "./game";
import type { HistoricalManagerAward } from "./historical-football";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import type { HistoricalManagerIdentity } from "./background-manager-identities";

function managerIdentity(clubId: string, identities?: Readonly<Record<string, HistoricalManagerIdentity | null>>) {
  if (identities && Object.prototype.hasOwnProperty.call(identities, clubId)) return identities[clubId];
  const person = getWorldStaffById("staff-" + String(staffStartIndexForClub(clubId) + 7).padStart(5, "0"));
  return person?.role === "First-Team Manager" ? person : null;
}

/** Select a season manager from the archived table and the club's actual staff identity. */
export function backgroundSeasonManagerAward(archive: LeagueSeasonArchive, identities?: Readonly<Record<string, HistoricalManagerIdentity | null>>): HistoricalManagerAward | undefined {
  if (!archive.results?.length || !archive.table.length) return undefined;
  const reputation = new Map(WORLD_CLUB_SEEDS.filter(c => c.country === archive.country).map(c => [c.short, c.reputation]));
  const ranked = [...archive.table].sort((a,b) => (reputation.get(b.clubId ?? "") ?? 0) - (reputation.get(a.clubId ?? "") ?? 0));
  const expectedPositions = new Map(ranked.map((row, index) => [row.clubId, index + 1]));
  const candidates = archive.table.flatMap((row, index) => {
    if (!row.clubId || !reputation.has(row.clubId)) return [];
    const staff = managerIdentity(row.clubId, identities);
    if (!staff) return [];
    const expected = expectedPositions.get(row.clubId) ?? index + 1;
    const score = row.points + ((row.goalsFor ?? 0) - (row.goalsAgainst ?? 0)) * .18 + (expected - index - 1) * 3.2 + ((getWorldStaffById(staff.id)?.ability ?? 60) - 60) * .08;
    return [{ row, staff, score }];
  }).sort((a,b) => b.score - a.score || a.row.clubId!.localeCompare(b.row.clubId!));
  const best = candidates[0];
  if (!best) return undefined;
  return { id: archive.season + ":" + archive.leagueId + ":manager-of-the-season:" + best.staff.id,
    season: archive.season, award: "Manager of the Season", managerId: best.staff.id, managerName: best.staff.name,
    clubId: best.row.clubId!, clubName: best.row.club, leagueId: archive.leagueId, leagueName: archive.leagueName,
    position: best.row.position, points: best.row.points, wins: best.row.wins ?? 0, draws: best.row.draws ?? 0,
    losses: best.row.losses ?? 0, performanceScore: Math.round(best.score) };
}

/** Derive monthly honours from the same lineups and goal ledger used for the season archive.
 * Older archives lack the evidence needed to reconstruct appearances reliably. */
export function backgroundMonthlyAwards(archive: LeagueSeasonArchive, marketVersion: number, identities?: Readonly<Record<string, HistoricalManagerIdentity | null>>): MonthlyFootballAward[] {
  const { results, playerStats, playerMatchStats, season, leagueId, country, table } = archive;
  if (marketVersion < 10 || !results?.length || !playerStats || !playerMatchStats) return [];
  const market = getBackgroundRosterMarket(country, season, marketVersion);
  const players = new Map(playerStats.map(p => [p.clubId + ":" + p.shirtNumber, p]));
  const goals = new Map<number, typeof playerMatchStats>();
  for (const goal of playerMatchStats) {
    const entries = goals.get(goal[0]) ?? [];
    entries.push(goal); goals.set(goal[0], entries);
  }
  type PlayerSample = { id: string; name: string; clubId: string; position: string; age: number; cleanSheets: number; total: number; games: number };
  type ManagerSample = { clubId: string; score: number };
  type GoalSample = { playerId: string; name: string; clubId: string; score: number; fixtureId: string };
  const months = new Map<string, { players: Map<string, PlayerSample>; managers: Map<string, ManagerSample>; goals: GoalSample[] }>();
  const start = Date.UTC(2026 + season - 1, 7, 8);
  for (const [index, result] of results.entries()) {
    const [round, hi, ai, hg, ag] = result;
    const home = table[hi]?.clubId, away = table[ai]?.clubId;
    if (!home || !away) continue;
    const date = new Date(start + backgroundFixtureDay(leagueId, round) * 86_400_000).toISOString().slice(0, 7);
    let month = months.get(date);
    if (!month) { month = { players: new Map(), managers: new Map(), goals: [] }; months.set(date, month); }
    for (const [side, clubId, scored, conceded] of [[0, home, hg, ag], [1, away, ag, hg]] as const) {
      const lineup = getBackgroundLeagueLineup(market, clubId, leagueId, round, true, true);
      const changes = getBackgroundSubstitutions(market, clubId, leagueId, round, true, true);
      const involved = new Set([...lineup.selected, ...changes.map(c => c.in)]);
      const sideGoals = (goals.get(index) ?? []).filter(g => g[1] === side);
      const goalMinutes = backgroundGoalMinutes(season, leagueId, round, clubId, scored);
      for (const [goalIndex, [, , scorer]] of sideGoals.entries()) {
        const player = players.get(clubId + ":" + scorer);
        if (!player) continue;
        const minute = goalMinutes[goalIndex] ?? 45;
        const impact = scored > conceded && goalIndex === conceded ? 2 : 0;
        month.goals.push({ playerId: player.id, name: player.name, clubId, score: impact + minute / 90,
          fixtureId: leagueId + ":" + season + ":" + round + ":" + home + ":" + away });
      }
      for (const key of involved) {
        const player = players.get(key);
        if (!player) continue;
        const shirt = player.shirtNumber;
        const goalsFor = sideGoals.filter(g => g[2] === shirt).length;
        const assists = sideGoals.filter(g => g[3] === shirt).length;
        const defensive = player.position === "GK" || player.position === "DEF";
        const rating = Math.max(4, Math.min(10, 6.2 + (scored - conceded) * .18 + goalsFor * .8 + assists * .5 + (defensive && !conceded ? .5 : 0)));
        const sample = month.players.get(player.id) ?? { id: player.id, name: player.name, clubId, position: player.position, age: player.age, cleanSheets: 0, total: 0, games: 0 };
        if (player.position === "GK" && conceded === 0) sample.cleanSheets++;
        sample.total += rating; sample.games++; month.players.set(player.id, sample);
      }
      const sample = month.managers.get(clubId) ?? { clubId, score: 0 };
      const strength = market.strengths.get(clubId) ?? 60;
      sample.score += (scored > conceded ? 3 : scored === conceded ? 1 : 0) + (scored - conceded) * .15 - (strength - 60) * .015;
      month.managers.set(clubId, sample);
    }
  }
  const awards: MonthlyFootballAward[] = [];
  for (const [month, samples] of [...months].sort(([a], [b]) => a.localeCompare(b))) {
    const add = (kind: MonthlyFootballAward["kind"], winnerId: string, winnerName: string, clubId: string, score: number, fixtureId?: string) =>
      awards.push({ id: [month, leagueId, kind].join(":"), month, leagueId, kind, winnerId, winnerName, clubId, score, ...(fixtureId ? { fixtureId } : {}) });
    const player = [...samples.players.values()].sort((a,b) => (b.total / b.games + Math.min(1,b.games * .12)) - (a.total / a.games + Math.min(1,a.games * .12)) || a.id.localeCompare(b.id))[0];
    if (player) add("Player of the Month", player.id, player.name, player.clubId, Math.round(player.total / player.games * 10) / 10);
    const candidates = [...samples.players.values()].sort((a,b) => b.total/b.games-a.total/a.games || b.games-a.games || a.id.localeCompare(b.id));
    const young = candidates.find(p => p.age <= 21);
    if (young) add("Young Player of the Month", young.id, young.name, young.clubId, Math.round(young.total/young.games*10)/10);
    const keeper = candidates.filter(p => p.position === "GK" && p.cleanSheets > 0).sort((a,b) => b.cleanSheets-a.cleanSheets || b.total/b.games-a.total/a.games)[0];
    if (keeper) add("Clean Sheets of the Month", keeper.id, keeper.name, keeper.clubId, keeper.cleanSheets);
    const team: NonNullable<MonthlyFootballAward["team"]> = [];
    for (const [position, count] of [["GK",1],["DEF",4],["MID",3],["FWD",3]] as const) {
      for (const p of candidates.filter(p => p.position === position).slice(0,count)) team.push({ playerId: p.id, playerName: p.name, clubId: p.clubId, position, score: Math.round(p.total/p.games*10)/10 });
    }
    if (team.length === 11) {
      add("Team of the Month", `${month}:${leagueId}:XI`, "League Team of the Month", team[0].clubId, Math.round(team.reduce((s,p) => s+p.score,0)/11*10)/10);
      awards[awards.length-1].team = team;
    }
    const manager = [...samples.managers.values()].sort((a,b) => b.score-a.score || a.clubId.localeCompare(b.clubId))[0];
    if (manager) {
      const person = managerIdentity(manager.clubId, identities);
      if (person) add("Manager of the Month", person.id, person.name, manager.clubId, Math.round(manager.score * 10) / 10);
    }
    const goal = samples.goals.sort((a,b) => b.score-a.score || a.fixtureId.localeCompare(b.fixtureId) || a.playerId.localeCompare(b.playerId))[0];
    if (goal) add("Goal of the Month", goal.playerId, goal.name, goal.clubId, Math.round(goal.score * 10) / 10, goal.fixtureId);
  }
  releaseBackgroundLeagueLineups(market);
  return awards;
}
