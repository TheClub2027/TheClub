import assert from "node:assert/strict";
import {
  advanceCareerCalendarDay,
  advanceToNextCalendarEvent,
  beginNextSeason,
  createCareer,
  getCalendarDate,
  getSeasonWeekCount,
  isSeasonComplete,
  normalizeCareer,
} from "../src/lib/game";
import type { Career } from "../src/lib/game";

function nextUnemployedEventDate(career: Career) {
  const dates = [
    ...career.fixtures.filter((fixture) => fixture.round === career.round && !fixture.played && fixture.competition !== "national-cup").map((fixture) => fixture.date),
    ...(career.domesticCupFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
    ...(career.continentalFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
    ...(career.internationalFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
  ];
  return dates.sort()[0];
}

function assertSeasonInvariants(career: Career, season: number, activeLeagueIds: string[]) {
  const archived = (career.leagueHistory ?? []).filter((record) => record.season === season);
  assert.deepEqual([...archived.map((record) => record.leagueId)].sort(), [...activeLeagueIds].sort(), `season ${season} archives every active league exactly once`);
  for (const record of archived) {
    assert.ok(record.table.length > 0, `${record.leagueName} has a completed table`);
    assert.ok(record.results?.length, `${record.leagueName} retains its match results`);
    for (const row of record.table) {
      assert.equal(row.played, row.wins + (row.draws ?? 0) + (row.losses ?? 0), `${record.leagueName}: ${row.club} has a reconciled record`);
      assert.equal(row.points, row.wins * 3 + (row.draws ?? 0), `${record.leagueName}: ${row.club} has reconciled points`);
    }
    assert.equal(record.table.reduce((sum, row) => sum + (row.goalsFor ?? 0), 0), record.table.reduce((sum, row) => sum + (row.goalsAgainst ?? 0), 0), `${record.leagueName} has balanced league goals`);
  }
  assert.ok(career.players.every((player) => player.age >= 5 && Number.isFinite(player.overall) && Number.isFinite(player.value)), "player ages, ratings and values remain valid");
  assert.equal(new Set(career.players.map((player) => player.id)).size, career.players.length, "all career player IDs stay unique");
  assert.ok(career.players.every((player) => !player.retired || player.clubId === null), "retired players leave active squads");
  for (const club of career.clubs) {
    const seniors = career.players.filter((player) => player.clubId === club.id && player.age >= 18 && !player.retired);
    assert.ok(seniors.length >= 18, `${club.name} has at least 18 active senior players after rollover`);
  }
}

const requestedSeasons = Number(process.argv[2] ?? 10);
const chosenClubId = process.argv[3] ?? "WPR";
assert.ok(Number.isInteger(requestedSeasons) && requestedSeasons >= 1 && requestedSeasons <= 100, "choose a soak length from 1 to 100 seasons");

let career = createCareer("Career Durability Soak", chosenClubId);
career.id = `career-durability-soak-${chosenClubId}`;
career.managerContract = { ...career.managerContract!, endSeason: 10_000 };
const careerStart = Date.now();
console.log(JSON.stringify({ event: "started", seasons: requestedSeasons, club: chosenClubId, players: career.players.length, clubs: career.clubs.length }));

for (let iteration = 0; iteration < requestedSeasons; iteration += 1) {
  const finishedSeason = career.season;
  const seasonStart = Date.now();
  const activeLeagueIds = [...new Set(career.fixtures.filter((fixture) => fixture.competition !== "national-cup").map((fixture) => fixture.leagueId).filter((leagueId): leagueId is string => Boolean(leagueId)))];
  let eventCount = 0;

  while (!isSeasonComplete(career)) {
    eventCount += 1;
    assert.ok(eventCount <= 160, `season ${finishedSeason} did not make progress through the calendar`);
    const seed = 8_440_000 + finishedSeason * 10_000 + eventCount;
    const advance = career.unemployed
      ? (() => {
          const nextDate = nextUnemployedEventDate(career);
          assert.ok(nextDate, `season ${finishedSeason} has an unplayed world event before pre-season`);
          const currentDate = getCalendarDate(career);
          const eventCareer = { ...career, calendarDate: nextDate! < currentDate ? currentDate : nextDate! };
          return advanceCareerCalendarDay(eventCareer);
        })()
      : advanceToNextCalendarEvent(career, seed);
    assert.notEqual(advance.event, "unavailable", `season ${finishedSeason} stopped at ${advance.message}`);
    assert.notEqual(advance.career, career, `season ${finishedSeason} calendar event made no progress`);
    career = advance.career;
  }

  assert.ok(career.fixtures.filter((fixture) => fixture.round <= getSeasonWeekCount(career) && fixture.competition !== "national-cup").every((fixture) => fixture.played), `season ${finishedSeason} completes every domestic fixture`);
  assert.ok((career.domesticCupFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every national cup tie`);
  assert.ok((career.continentalFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every continental tie`);
  assert.ok((career.internationalFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every international fixture`);

  const previousPlayerCount = career.players.length;
  const previousRetiredCount = career.retiredPlayerIds?.length ?? 0;
  career = beginNextSeason(career);
  assert.equal(career.season, finishedSeason + 1, "each completed season rolls over once");
  assert.equal(career.round, 1, "new seasons reset the domestic round");
  assertSeasonInvariants(career, finishedSeason, activeLeagueIds);

  if (career.season % 5 === 1 || iteration + 1 === requestedSeasons) {
    career = normalizeCareer(JSON.parse(JSON.stringify(career)) as Career);
    assertSeasonInvariants(career, finishedSeason, activeLeagueIds);
  }

  console.log(JSON.stringify({
    event: "season-complete",
    season: finishedSeason,
    seconds: Math.round((Date.now() - seasonStart) / 100) / 10,
    calendarEvents: eventCount,
    players: career.players.length,
    activePlayers: career.players.filter((player) => !player.retired).length,
    retiredPlayers: career.retiredPlayerIds?.length ?? 0,
    newPlayers: career.players.length - previousPlayerCount,
    newRetirements: (career.retiredPlayerIds?.length ?? 0) - previousRetiredCount,
    clubs: career.clubs.length,
    archivedLeagues: (career.leagueHistory ?? []).filter((record) => record.season === finishedSeason).length,
    transferRecords: career.transferHistory?.length ?? 0,
    unemployed: career.unemployed ?? false,
  }));
}

console.log(JSON.stringify({ event: "finished", seconds: Math.round((Date.now() - careerStart) / 100) / 10, seasons: requestedSeasons, players: career.players.length, retiredPlayers: career.retiredPlayerIds?.length ?? 0, archivedSeasons: career.leagueHistory?.length ?? 0 }));
