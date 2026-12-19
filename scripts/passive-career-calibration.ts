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

const clubId = process.argv[2] ?? "ASH118";
const seasons = Number(process.argv[3] ?? 6);
const firstSeed = Number(process.argv[4] ?? 12_000_000);
assert.ok(Number.isInteger(seasons) && seasons >= 1 && seasons <= 30, "choose 1–30 consecutive seasons");
assert.ok(Number.isInteger(firstSeed), "choose an integer deterministic seed");

const career = createCareer("TC-002 Passive Career", clubId);
career.id = `tc002-passive-${clubId}-${firstSeed}`;
const targetClub = getClub(career, clubId);
const tacticalFingerprint = (value: typeof career) => JSON.stringify({
  formation: value.formation,
  mentality: value.mentality,
  style: value.style,
  pressingIntensity: value.pressingIntensity,
  defensiveLine: value.defensiveLine,
  passingTempo: value.passingTempo,
  attackingWidth: value.attackingWidth,
});
const originalTactics = tacticalFingerprint(career);
const rows: Record<string, unknown>[] = [];

for (let seasonIndex = 0; seasonIndex < seasons; seasonIndex += 1) {
  const season = career.season;
  const club = getClub(career, clubId);
  const leagueId = club.leagueId;
  const seniorSquad = career.players.filter((player) => player.clubId === clubId && player.age >= 18 && !player.retired);
  const startingXI = career.lineup.map((id) => career.players.find((player) => player.id === id)).filter((player) => player?.clubId === clubId);
  let rounds = 0;
  while (!isSeasonComplete(career)) {
    const round = career.round;
    const next = playMatchday(career, firstSeed + seasonIndex * 100 + round);
    assert.ok(next.round > round, `season ${season} advances beyond round ${round}`);
    Object.assign(career, next);
    rounds += 1;
    assert.ok(rounds <= getSeasonWeekCount(career), `season ${season} cannot loop past its calendar`);
    if (rounds % 10 === 0 || rounds === getSeasonWeekCount(career)) {
      console.error(`calibration progress · season ${season} · round ${rounds}/${getSeasonWeekCount(career)}`);
    }
  }

  const league = leagueDefinition(leagueId);
  const table = getTable(career, leagueId);
  const result = table.find((entry) => entry.clubId === clubId);
  const playedFixtures = career.fixtures.filter((fixture) => fixture.season === season
    && fixture.leagueId === leagueId
    && fixture.played
    && (fixture.homeClubId === clubId || fixture.awayClubId === clubId)).length;
  const seasonSignings = (career.transferHistory ?? []).filter((transfer) => transfer.season === season && transfer.toClubId === clubId);
  const managerAppointment = career.managerCareerHistory?.find((appointment) => appointment.clubId === clubId);
  const seasonRecord = {
    season,
    leagueId,
    leagueName: league.name,
    tier: league.tier,
    position: result ? table.findIndex((entry) => entry.clubId === clubId) + 1 : null,
    clubCountInTable: table.length,
    played: result?.played ?? 0,
    wins: result?.wins ?? 0,
    draws: result?.draws ?? 0,
    losses: result?.losses ?? 0,
    points: result?.points ?? 0,
    seniorRosterSize: seniorSquad.length,
    seniorSquadAverageOverall: seniorSquad.length ? Number((seniorSquad.reduce((sum, player) => sum + player.overall, 0) / seniorSquad.length).toFixed(1)) : 0,
    startingXIIds: startingXI.map((player) => player!.id),
    startingXIaverageOverall: startingXI.length ? Number((startingXI.reduce((sum, player) => sum + player!.overall, 0) / startingXI.length).toFixed(1)) : 0,
    targetClubTransfersThisSeason: seasonSignings.map(({ playerName, fromClubName }) => ({ playerName, fromClubName })),
    managerUnemployed: Boolean(career.unemployed),
    managerExitReason: managerAppointment?.endReason ?? null,
    managerExitSeason: managerAppointment?.endSeason ?? null,
    managerExitRound: managerAppointment?.endRound ?? null,
    managedMatches: managerAppointment?.matches ?? null,
  };
  assert.equal(rounds, getSeasonWeekCount(career), `season ${season} resolves the complete competition calendar`);
  assert.equal(new Set(career.players.map((player) => player.id)).size, career.players.length, `season ${season} preserves unique player identities`);
  assert.ok(career.players.every((player) => Number.isFinite(player.age) && player.age >= 5 && player.age <= 100
    && Number.isFinite(player.overall) && Number.isFinite(player.value)), `season ${season} retains valid player records`);
  for (const activeLeague of ENGLISH_LEAGUES) {
    const rows = getTable(career, activeLeague.id);
    assert.equal(rows.length, activeLeague.clubs, `season ${season} keeps all ${activeLeague.name} clubs in its table`);
    assert.ok(rows.every((row) => row.played === activeLeague.rounds), `season ${season} completes ${activeLeague.name}`);
    assert.equal(rows.reduce((sum, row) => sum + row.goalsFor, 0), rows.reduce((sum, row) => sum + row.goalsAgainst, 0), `season ${season} reconciles ${activeLeague.name} goals`);
  }
  rows.push(seasonRecord);
  console.error(`season ${season}/${seasons} · ${league.name} · ${result ? `${result.wins}-${result.draws}-${result.losses}, ${seasonRecord.position}/${table.length}` : "no active regional fixture table"} · ${playedFixtures} club fixtures · ${seasonSignings.length} incoming transfers · ${career.unemployed ? "manager unemployed" : "manager employed"}`);

  const next = beginNextSeason(career);
  assert.equal(next.season, season + 1, `season ${season} rolls over once`);
  assert.equal(new Set(next.players.map((player) => player.id)).size, next.players.length, `season ${season + 1} adds youth without duplicating player identities`);
  assert.equal(new Set(next.clubs.map((club) => club.id)).size, next.clubs.length, `season ${season + 1} preserves unique clubs`);
  assert.ok(next.players.some((player) => player.age === 5 && !player.retired), `season ${season + 1} adds a new academy intake`);
  for (const activeLeague of ENGLISH_LEAGUES) {
    const archive = getLeagueSeasonHistory(next, activeLeague.id).find((entry) => entry.season === season);
    assert.ok(archive, `season ${season} archives ${activeLeague.name}`);
    assert.equal(archive.results?.length, activeLeague.clubs * activeLeague.rounds / 2, `season ${season} archives all ${activeLeague.name} fixtures`);
  }
  Object.assign(career, next);
}

const tacticalConfigurationUnchanged = originalTactics === tacticalFingerprint(career);
console.log(JSON.stringify({
  calibration: "consecutive hands-off career seasons without manager transfers or tactical actions",
  manager: career.manager,
  club: { id: targetClub.id, name: targetClub.name },
  seasons,
  firstSeed,
  manualSignings: 0,
  tacticalConfigurationUnchanged,
  note: "AI-controlled recruitment after a dismissal is reported separately; this run does not add user actions.",
  rows,
}, null, 2));
