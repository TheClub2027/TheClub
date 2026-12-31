import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { readSoakCheckpoint, writeSoakCheckpoint } from "./soak-checkpoint";
import {
  acceptSponsor,
  advanceCareerCalendarDay,
  advanceToNextCalendarEvent,
  beginNextSeason,
  createCareer,
  getCalendarDate,
  getRequiredManagerInboxActions,
  getSeasonWeekCount,
  hasActiveFinancialRegistrationEmbargo,
  isSeasonComplete,
  normalizeCareer,
  resolveClubTransferBid,
  resolveContractReview,
  resolvePlayerWelfare,
  renewContract,
  respondToPressConference,
  resolveAgentProposal,
} from "../src/lib/game";
import type { Career } from "../src/lib/game";
import { decideClubTarget, setClubDiscipline } from "../src/lib/club-onboarding";

function nextUnemployedEventDate(career: Career) {
  const dates = [
    ...career.fixtures.filter((fixture) => fixture.round === career.round && !fixture.played && fixture.competition !== "national-cup").map((fixture) => fixture.date),
    ...(career.domesticCupFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
    ...(career.continentalFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
    ...(career.internationalFixtures ?? []).filter((fixture) => !fixture.played).map((fixture) => fixture.date),
  ];
  return dates.sort()[0];
}

const inboxDecisionCounts = { pressConferences: 0, transferBidsRejected: 0, contractsRenewed: 0, contractReviewsReleased: 0, sponsorOffersAccepted: 0 };

/** Resolve required decisions with a stable, competent-manager policy so the soak follows the real calendar gate. */
function resolveSoakInboxDecisions(career: Career) {
  for (let batch = 0; batch < 20; batch += 1) {
    const required = getRequiredManagerInboxActions(career);
    if (!required.length) return career;
    const beforeIds = new Set(required.map((message) => message.id));
    for (const message of required) {
      if (message.id.startsWith("club-target:")) {
        career = decideClubTarget(career, career.clubs.find(club => club.id === career.clubId)?.targetPosition ?? 1);
      } else if (message.id.startsWith("club-discipline:")) {
        career = setClubDiscipline(career, "Standard");
      } else if (message.id.startsWith("press-conference:")) {
        career = respondToPressConference(career, message.id.slice("press-conference:".length), "Keep expectations measured");
        inboxDecisionCounts.pressConferences += 1;
      } else if (message.id.startsWith("agent-proposal:")) {
        career = resolveAgentProposal(career, message.id.slice("agent-proposal:".length), "Declined");
      } else if (message.id.startsWith("transfer-bid:")) {
        career = resolveClubTransferBid(career, message.id.slice("transfer-bid:".length), "Reject");
        inboxDecisionCounts.transferBidsRejected += 1;
      } else if (message.id.startsWith("contract:")) {
        const playerId = message.id.split(":").slice(2).join(":");
        const renewal = renewContract(career, playerId);
        const player = renewal.players.find((item) => item.id === playerId);
        if (player?.clubId === renewal.clubId && player.contractYears > 1) {
          career = renewal;
          inboxDecisionCounts.contractsRenewed += 1;
        } else {
          career = resolveContractReview(renewal, playerId);
          inboxDecisionCounts.contractReviewsReleased += 1;
        }
      } else if (message.id.startsWith("news:welfare-")) {
        career = resolvePlayerWelfare(career, message.id.slice("news:".length), "Involve welfare staff");
      } else if (message.id.startsWith("commercial-offers:")) {
        const club = career.clubs.find((item) => item.id === career.clubId);
        for (const offer of club?.sponsorOffers ?? []) {
          career = acceptSponsor(career, offer.id);
          inboxDecisionCounts.sponsorOffersAccepted += 1;
        }
      }
    }
    const remaining = getRequiredManagerInboxActions(career);
    if (remaining.length && remaining.every((message) => beforeIds.has(message.id))) {
      throw new Error(`Soak inbox policy made no progress: ${remaining.map((message) => message.id).join(", ")}`);
    }
  }
  throw new Error(`Soak inbox policy exceeded 20 decision batches: ${getRequiredManagerInboxActions(career).map((message) => message.id).join(", ")}`);
}

function assertSeasonInvariants(career: Career, season: number, activeLeagueIds: string[]) {
  const archived = (career.leagueHistory ?? []).filter((record) => record.season === season);
  assert.deepEqual([...archived.map((record) => record.leagueId)].sort(), [...activeLeagueIds].sort(), `season ${season} archives every active league exactly once`);
  for (const record of archived) {
    assert.ok(record.table.length > 0, `${record.leagueName} has a completed table`);
    assert.ok(record.results?.length, `${record.leagueName} retains its match results`);
    for (const row of record.table) {
      assert.equal(row.played, row.wins + (row.draws ?? 0) + (row.losses ?? 0), `${record.leagueName}: ${row.club} has a reconciled record`);
      assert.equal(row.points, row.wins * 3 + (row.draws ?? 0) - (row.pointsDeducted ?? 0), `${record.leagueName}: ${row.club} has reconciled points`);
    }
    assert.equal(record.table.reduce((sum, row) => sum + (row.goalsFor ?? 0), 0), record.table.reduce((sum, row) => sum + (row.goalsAgainst ?? 0), 0), `${record.leagueName} has balanced league goals`);
  }
  assert.ok(career.players.every((player) => player.age >= 5 && Number.isFinite(player.overall) && Number.isFinite(player.value)), "player ages, ratings and values remain valid");
  assert.equal(new Set(career.players.map((player) => player.id)).size, career.players.length, "all career player IDs stay unique");
  assert.ok(career.players.every((player) => !player.retired || player.clubId === null), "retired players leave active squads");
  const seniorCounts = new Map<string, number>();
  for (const player of career.players) {
    if (player.clubId && player.squadLevel === "First team" && !player.retired) seniorCounts.set(player.clubId, (seniorCounts.get(player.clubId) ?? 0) + 1);
  }
  for (const club of career.clubs) {
    // The human manager controls recruitment and may deliberately leave vacancies.
    if (!career.unemployed && !career.ownershipCareer && club.id === career.clubId) continue;
    const seniors = seniorCounts.get(club.id) ?? 0;
    const minimumSeniorPlayers = hasActiveFinancialRegistrationEmbargo(career, club.id) ? 11 : 18;
    assert.ok(seniors >= minimumSeniorPlayers, `${club.name} (${club.id}) has ${seniors} active senior players after rollover; expected at least ${minimumSeniorPlayers}${minimumSeniorPlayers === 11 ? " under its active registration embargo" : ""}`);
  }
}

const requestedSeasons = Number(process.argv[2] ?? 10);
const chosenClubId = process.argv[3] ?? "WPR";
assert.ok(Number.isInteger(requestedSeasons) && requestedSeasons >= 1 && requestedSeasons <= 100, "choose a soak length from 1 to 100 seasons");

const checkpointPath = process.env.THE_CLUB_SOAK_CHECKPOINT;
const resumeCheckpoint = checkpointPath && process.env.THE_CLUB_SOAK_RESUME === "1";
const eventLimit = Number(process.env.THE_CLUB_SOAK_EVENT_LIMIT ?? 0);
assert.ok(Number.isInteger(eventLimit) && eventLimit >= 0, "event limit must be a non-negative integer");
let eventsThisRun = 0;
const restored = resumeCheckpoint ? readSoakCheckpoint<Career & { __soakCalendarEvents?: number }>(checkpointPath) : null;
let career = restored ? normalizeCareer(restored) : createCareer("Career Durability Soak", chosenClubId);
let resumedEvents = restored?.__soakCalendarEvents ?? 0;
function saveCheckpoint(calendarEvents: number) {
  if (!checkpointPath) return;
  writeSoakCheckpoint(checkpointPath, { ...career, __soakCalendarEvents: calendarEvents });
}
career.id = `career-durability-soak-${chosenClubId}`;
career.managerContract = { ...career.managerContract!, endSeason: 10_000 };
const careerStart = Date.now();
console.log(JSON.stringify({ event: "started", seasons: requestedSeasons, club: chosenClubId, players: career.players.length, clubs: career.clubs.length }));

for (let iteration = career.season - 1; iteration < requestedSeasons; iteration += 1) {
  const finishedSeason = career.season;
  const seasonStart = Date.now();
  const activeLeagueIds = [...new Set(career.fixtures.filter((fixture) => fixture.competition !== "national-cup").map((fixture) => fixture.leagueId).filter((leagueId): leagueId is string => Boolean(leagueId)))];
  let eventCount = resumedEvents;
  const resumedEventCount = resumedEvents;
  resumedEvents = 0;

  while (!isSeasonComplete(career)) {
    eventCount += 1;
    // International windows and additional cup rounds can share match dates.
    // Allow their separate calendar events while retaining a runaway guard.
    assert.ok(eventCount - resumedEventCount <= 300, `season ${finishedSeason} exceeded 300 calendar events since resuming`);
    career = resolveSoakInboxDecisions(career);
    assert.equal(getRequiredManagerInboxActions(career).length, 0, `season ${finishedSeason} resolves every currently visible required inbox decision before advancing`);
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
    if (advance.event === "matchday" && advance.career.round === career.round) {
      const fixtureCount = (c: Career) => [...c.fixtures, ...(c.domesticCupFixtures ?? []), ...(c.continentalFixtures ?? [])].filter(f => f.played).length;
      assert.ok(fixtureCount(advance.career) > fixtureCount(career), `season ${finishedSeason} matchday did not settle a fixture: ${advance.message}`);
    }
    career = advance.career;
    eventsThisRun += 1;
    if (eventLimit && eventsThisRun >= eventLimit) {
      assert.ok(checkpointPath, "an event-limited run needs a checkpoint path");
      saveCheckpoint(eventCount);
      console.log(JSON.stringify({ event: "paused", season: finishedSeason, calendarEvents: eventCount, day: getCalendarDate(career) }));
      process.exit(0);
    }
    if (eventCount % 10 === 0) {
      saveCheckpoint(eventCount);
      console.error(JSON.stringify({ event: "season-progress", season: finishedSeason, calendarEvents: eventCount, day: getCalendarDate(career), round: career.round }));
    }
  }

  assert.ok(career.fixtures.filter((fixture) => fixture.round <= getSeasonWeekCount(career) && fixture.competition !== "national-cup").every((fixture) => fixture.played), `season ${finishedSeason} completes every domestic fixture`);
  assert.ok((career.domesticCupFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every national cup tie`);
  assert.ok((career.continentalFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every continental tie`);
  assert.ok((career.internationalFixtures ?? []).every((fixture) => fixture.played), `season ${finishedSeason} completes every international fixture`);

  const archivedPlayerRecords = new Map(career.players.filter((player) => player.retired).map((player) => [player.id, { age: player.age, overall: player.overall }]));
  const previousPlayerCount = career.players.length;
  const previousRetiredCount = career.retiredPlayerIds?.length ?? 0;
  career = beginNextSeason(career);
  assert.equal(career.season, finishedSeason + 1, "each completed season rolls over once");
  assert.equal(career.round, 1, "new seasons reset the domestic round");
  for (const player of career.players) {
    const archived = archivedPlayerRecords.get(player.id);
    if (archived) {
      assert.equal(player.age, archived.age, "retired player age remains historical");
      assert.equal(player.overall, archived.overall, "retired player ability remains historical");
    }
  }
  try {
    assertSeasonInvariants(career, finishedSeason, activeLeagueIds);
  } catch (error) {
    if (checkpointPath) writeFileSync(checkpointPath + ".failed", JSON.stringify(career));
    throw error;
  }

  if (career.season % 5 === 1 || iteration + 1 === requestedSeasons) {
    career = normalizeCareer(JSON.parse(JSON.stringify(career)) as Career);
    assertSeasonInvariants(career, finishedSeason, activeLeagueIds);
  }

  saveCheckpoint(0);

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

console.log(JSON.stringify({ event: "finished", seconds: Math.round((Date.now() - careerStart) / 100) / 10, seasons: requestedSeasons, players: career.players.length, retiredPlayers: career.retiredPlayerIds?.length ?? 0, archivedSeasons: career.leagueHistory?.length ?? 0, requiredInboxDecisions: inboxDecisionCounts }));
