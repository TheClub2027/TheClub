import assert from "node:assert/strict";
import {
  beginNextSeason,
  createCareer,
  getClub,
  getLeagueSeasonHistory,
  getSeasonWeekCount,
  getTable,
  isSeasonComplete,
  playMatchday,
} from "../src/lib/game";
import { ENGLISH_LEAGUES, leagueDefinition } from "../src/lib/league-pyramid";

const cohorts = [
  { leagueId: "premier", clubId: "NPA" },
  { leagueId: "championship", clubId: "BRK" },
  { leagueId: "league-one", clubId: "WPR" },
  { leagueId: "league-two", clubId: "MCA" },
  { leagueId: "national", clubId: "WKV" },
  { leagueId: "national-north", clubId: "ALD117" },
  { leagueId: "national-south", clubId: "SBU" },
] as const;

const careerRuns = Number(process.argv[2] ?? 100);
assert.ok(Number.isInteger(careerRuns) && careerRuns >= 1 && careerRuns <= 100, "choose 1–100 complete English career seasons");
const sampleOffset = Number(process.argv[3] ?? 0);
assert.ok(Number.isInteger(sampleOffset) && sampleOffset >= 0, "sample offset must be a non-negative integer");

const templates = new Map<string, ReturnType<typeof createCareer>>();
const firstSeed = 11_000_000;
const results: {
  sample: number;
  seed: number;
  leagueId: string;
  clubId: string;
  finish: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  played: number;
  pointsPerMatch: number;
  promoted: boolean;
  relegated: boolean;
  dismissed: boolean;
  dismissalRound: number | null;
  managerRecord: { wins: number; draws: number; losses: number; matches: number };
  targetClubSigningsAfterKickoff: number;
  injuredAtSeasonEnd: number;
  actualEnglishFixtures: number;
  leagueDistributions: Record<string, {
    matches: number; homeWins: number; draws: number; awayWins: number;
    homeGoals: number; awayGoals: number;
    byReputationGap: Record<string, { matches: number; favouriteWins: number; draws: number; underdogWins: number }>;
    byStyle: Record<string, { matches: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number }>;
  }>;
}[] = [];

for (let sample = 0; sample < careerRuns; sample += 1) {
  const sampleNumber = sampleOffset + sample;
  const cohort = cohorts[sampleNumber % cohorts.length];
  if (!templates.has(cohort.leagueId)) {
    templates.set(cohort.leagueId, createCareer(`TC-002 full-career template ${cohort.leagueId}`, cohort.clubId));
  }
  const career = structuredClone(templates.get(cohort.leagueId)!);
  const seed = firstSeed + sampleNumber * 100;
  career.id = `tc002-career-season-${sampleNumber + 1}`;
  const clubId = career.clubId;
  const originalLeagueId = getClub(career, clubId).leagueId;
  assert.equal(originalLeagueId, cohort.leagueId);
  const league = ENGLISH_LEAGUES.find((item) => item.id === originalLeagueId)!;
  const managerAppointmentId = career.managerCareerHistory?.at(-1)?.id;
  const initialTransferCount = career.transferHistory?.length ?? 0;
  let roundsSimulated = 0;
  let dismissalRound: number | null = null;

  while (!isSeasonComplete(career)) {
    const currentRound = career.round;
    const next = playMatchday(career, seed + currentRound);
    assert.ok(next.round > currentRound, `sample ${sample + 1} advances beyond round ${currentRound}`);
    roundsSimulated += 1;
    if (dismissalRound === null && next.unemployed) dismissalRound = currentRound;
    Object.assign(career, next);
    assert.ok(roundsSimulated <= getSeasonWeekCount(career), `sample ${sample + 1} cannot loop beyond the calendar`);
  }

  assert.equal(roundsSimulated, getSeasonWeekCount(career), `sample ${sample + 1} resolves every scheduled league round`);
  const finalTable = getTable(career, originalLeagueId);
  assert.equal(finalTable.length, league.clubs, `${league.name} has its full final table in sample ${sample + 1}`);
  assert.ok(finalTable.every((row) => row.played === league.rounds), `${league.name} clubs all complete ${league.rounds} matches in sample ${sample + 1}`);
  assert.equal(finalTable.reduce((sum, row) => sum + row.goalsFor, 0), finalTable.reduce((sum, row) => sum + row.goalsAgainst, 0), `${league.name} goal totals reconcile in sample ${sample + 1}`);

  const tableIndex = finalTable.findIndex((row) => row.clubId === clubId);
  assert.ok(tableIndex >= 0, `the managed club remains in the final ${league.name} table`);
  const row = finalTable[tableIndex];
  assert.equal(row.played, row.wins + row.draws + row.losses, `${getClub(career, clubId).name} record reconciles`);
  assert.equal(row.points, row.wins * 3 + row.draws, `${getClub(career, clubId).name} points reconcile`);

  const managerAppointment = career.managerCareerHistory?.find((appointment) => appointment.id === managerAppointmentId);
  assert.ok(managerAppointment, `sample ${sample + 1} retains the original manager appointment`);
  assert.equal(managerAppointment.matches, managerAppointment.wins + managerAppointment.draws + managerAppointment.losses, `sample ${sample + 1} manager record reconciles`);
  const dismissed = managerAppointment.endReason === "Dismissed";
  assert.equal(Boolean(dismissalRound), dismissed, `sample ${sample + 1} records dismissal round and appointment consistently`);

  const allFinalTables = ENGLISH_LEAGUES.map((activeLeague) => {
    const rows = getTable(career, activeLeague.id);
    assert.equal(rows.length, activeLeague.clubs, `${activeLeague.name} has all clubs in sample ${sample + 1}`);
    assert.ok(rows.every((entry) => entry.played === activeLeague.rounds), `${activeLeague.name} clubs complete their full schedule in sample ${sample + 1}`);
    assert.equal(rows.reduce((sum, entry) => sum + entry.goalsFor, 0), rows.reduce((sum, entry) => sum + entry.goalsAgainst, 0), `${activeLeague.name} goal totals reconcile in sample ${sample + 1}`);
    return { league: activeLeague, rows };
  });
  const actualEnglishFixtures = career.fixtures.filter((fixture) => fixture.played && ENGLISH_LEAGUES.some((item) => item.id === fixture.leagueId)).length;
  const expectedEnglishFixtures = ENGLISH_LEAGUES.reduce((sum, activeLeague) => sum + activeLeague.clubs * activeLeague.rounds / 2, 0);
  assert.equal(actualEnglishFixtures, expectedEnglishFixtures, `sample ${sample + 1} resolves every scheduled English fixture`);
  const leagueDistributions: typeof results[number]["leagueDistributions"] = {};
  const clubReputations = new Map(career.clubs.map(club => [club.id, club.reputation]));
  for (const activeLeague of ENGLISH_LEAGUES) {
    const distribution: typeof leagueDistributions[string] = {
      matches: 0, homeWins: 0, draws: 0, awayWins: 0, homeGoals: 0, awayGoals: 0, byStyle: {}, byReputationGap: {},
    };
    for (const fixture of career.fixtures.filter(f => f.played && f.leagueId === activeLeague.id)) {
      assert.notEqual(fixture.homeGoals, null);
      assert.notEqual(fixture.awayGoals, null);
      const home = fixture.homeGoals!, away = fixture.awayGoals!;
      distribution.matches++;
      distribution.homeGoals += home;
      distribution.awayGoals += away;
      if (home > away) distribution.homeWins++;
      else if (home === away) distribution.draws++;
      else distribution.awayWins++;
      const homeReputation = clubReputations.get(fixture.homeClubId)!;
      const awayReputation = clubReputations.get(fixture.awayClubId)!;
      const gap = Math.abs(homeReputation - awayReputation);
      const band = gap === 0 ? "Equal" : gap <= 5 ? "1–5" : gap <= 12 ? "6–12" : "13+";
      const bandTally = distribution.byReputationGap[band] ??= { matches: 0, favouriteWins: 0, draws: 0, underdogWins: 0 };
      bandTally.matches++;
      if (home === away) bandTally.draws++;
      else if (gap > 0 && (home > away) === (homeReputation > awayReputation)) bandTally.favouriteWins++;
      else if (gap > 0) bandTally.underdogWins++;
      for (const [snapshot, goalsFor, goalsAgainst] of [
        [fixture.homeTacticalSnapshot, home, away],
        [fixture.awayTacticalSnapshot, away, home],
      ] as const) {
        const style = snapshot?.style ?? "Unknown";
        const tally = distribution.byStyle[style] ??= { matches: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 };
        tally.matches++;
        tally.goalsFor += goalsFor;
        tally.goalsAgainst += goalsAgainst;
        if (goalsFor > goalsAgainst) tally.wins++;
        else if (goalsFor === goalsAgainst) tally.draws++;
        else tally.losses++;
      }
    }
    assert.equal(distribution.matches, activeLeague.clubs * activeLeague.rounds / 2);
    leagueDistributions[activeLeague.id] = distribution;
  }

  const nextSeason = beginNextSeason(career);
  assert.equal(nextSeason.season, 2, `sample ${sample + 1} rolls over to the next campaign`);
  const archives = ENGLISH_LEAGUES.map((activeLeague) => {
    const archive = getLeagueSeasonHistory(nextSeason, activeLeague.id).find((item) => item.season === 1);
    assert.ok(archive, `sample ${sample + 1} archives ${activeLeague.name}`);
    assert.equal(archive.table.length, activeLeague.clubs);
    assert.equal(archive.results?.length, activeLeague.clubs * activeLeague.rounds / 2, `sample ${sample + 1} archives every ${activeLeague.name} result`);
    return archive;
  });
  assert.equal(archives.length, allFinalTables.length, `sample ${sample + 1} preserves all seven division archives`);
  for (const archivedLeague of archives) {
    const activeLeague = ENGLISH_LEAGUES.find((item) => item.id === archivedLeague.leagueId)!;
    for (const entry of archivedLeague.table) {
      const destinationLeague = leagueDefinition(getClub(nextSeason, entry.clubId!).leagueId);
      assert.equal(entry.promoted, destinationLeague.tier < activeLeague.tier, `sample ${sampleNumber + 1} promotion flag matches the destination tier for ${entry.club}`);
      assert.equal(entry.relegated, destinationLeague.tier > activeLeague.tier, `sample ${sampleNumber + 1} relegation flag matches the destination tier for ${entry.club}`);
    }
  }
  const archive = archives.find((item) => item.leagueId === originalLeagueId)!;
  const archivedClub = archive.table.find((entry) => entry.clubId === clubId)!;
  const nextLeague = getClub(nextSeason, clubId).leagueId;
  const targetClubSigningsAfterKickoff = (nextSeason.transferHistory ?? []).slice(initialTransferCount).filter((transfer) => transfer.toClubId === clubId).length;
  const managerResult = {
    wins: managerAppointment.wins,
    draws: managerAppointment.draws,
    losses: managerAppointment.losses,
    matches: managerAppointment.matches,
  };

  results.push({
    sample: sampleNumber + 1,
    seed,
    leagueId: originalLeagueId,
    clubId,
    finish: tableIndex + 1,
    points: row.points,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    played: row.played,
    pointsPerMatch: Math.round((row.points / row.played) * 100) / 100,
    promoted: archivedClub.promoted ?? false,
    relegated: archivedClub.relegated ?? false,
    dismissed,
    dismissalRound,
    managerRecord: managerResult,
    targetClubSigningsAfterKickoff,
    injuredAtSeasonEnd: career.players.filter((player) => player.clubId === clubId && (player.injuryWeeksRemaining ?? 0) > 0).length,
    actualEnglishFixtures,
    leagueDistributions,
  });

  const result = results.at(-1)!;
  console.error(`career ${sample + 1}/${careerRuns} (sample ${result.sample}) · seed ${seed} · ${result.leagueId}/${result.clubId} · ${result.wins}-${result.draws}-${result.losses} · ${result.finish}/${league.clubs} · ${dismissed ? `dismissed round ${dismissalRound}` : "retained"} · promoted=${result.promoted} relegated=${result.relegated} · ${result.targetClubSigningsAfterKickoff} signings · next-league=${nextLeague}`);
}

const summarizeGroup = (leagueId: string) => {
  const group = results.filter((item) => item.leagueId === leagueId);
  if (!group.length) return null;
  const totalMatches = group.reduce((sum, item) => sum + item.played, 0);
  return {
    careers: group.length,
    matchResults: totalMatches,
    averagePointsPerMatch: Math.round(group.reduce((sum, item) => sum + item.points, 0) / totalMatches * 100) / 100,
    averageWins: Math.round(group.reduce((sum, item) => sum + item.wins, 0) / group.length * 100) / 100,
    averageLosses: Math.round(group.reduce((sum, item) => sum + item.losses, 0) / group.length * 100) / 100,
    averageFinish: Math.round(group.reduce((sum, item) => sum + item.finish, 0) / group.length * 100) / 100,
    dismissed: group.filter((item) => item.dismissed).length,
    promoted: group.filter((item) => item.promoted).length,
    relegated: group.filter((item) => item.relegated).length,
    careersWithNoTargetClubSigning: group.filter((item) => item.targetClubSigningsAfterKickoff === 0).length,
    worldEnglishFixturesSimulated: group.reduce((sum, item) => sum + item.actualEnglishFixtures, 0),
  };
};

assert.equal(results.length, careerRuns, "every complete seeded career season is recorded");
console.log(JSON.stringify({
  calibration: "hands-off complete career seasons through the actual matchday, board, table and rollover paths",
  note: "One unchanged manager-controlled club is followed for a complete season per run; after a dismissal, its club and the rest of the world continue under AI control. Each run simulates all English divisions and rolls over to season two. This is a one-season career sample, not a 30-season soak.",
  careers: results.length,
  seedRange: [firstSeed + sampleOffset * 100, firstSeed + (sampleOffset + careerRuns - 1) * 100],
  totalEnglishFixtures: results.reduce((sum, item) => sum + item.actualEnglishFixtures, 0),
  byLeague: Object.fromEntries(cohorts.map(({ leagueId }) => [leagueId, summarizeGroup(leagueId)])),
  overall: {
    dismissed: results.filter((item) => item.dismissed).length,
    promoted: results.filter((item) => item.promoted).length,
    relegated: results.filter((item) => item.relegated).length,
    careersWithNoTargetClubSigning: results.filter((item) => item.targetClubSigningsAfterKickoff === 0).length,
    averagePointsPerMatch: Math.round(results.reduce((sum, item) => sum + item.points, 0) / results.reduce((sum, item) => sum + item.played, 0) * 100) / 100,
    averageWDL: [
      Math.round(results.reduce((sum, item) => sum + item.wins, 0) / results.length * 100) / 100,
      Math.round(results.reduce((sum, item) => sum + item.draws, 0) / results.length * 100) / 100,
      Math.round(results.reduce((sum, item) => sum + item.losses, 0) / results.length * 100) / 100,
    ],
  },
  samples: results,
}, null, 2));
