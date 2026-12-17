import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, createContinentalCompetitions, getContinentalStageName, getTransferDemand } from "./game";
import { competitionDisplayName, nationalTournamentName } from "./competition-names";

test("competition names and shield use Club branding", () => {
  assert.equal(competitionDisplayName("Crown Division"), "The Club Premier Division");
  assert.equal(competitionDisplayName("Community Shield"), "The Club Champions Shield");
  assert.equal(nationalTournamentName("Africa"), "The Club African Nations Cup");
  assert.equal(getContinentalStageName("The Club Champions Shield", 1), "Final");
});

test("shield qualifies the previous league and cup winners", () => {
  const career = createCareer("Shield QA", "WPR");
  const clubs = career.clubs.filter(club => club.country === "England" && club.leagueId === "premier");
  const [champion, runnerUp, cupWinner] = clubs;
  assert.ok(champion && runnerUp && cupWinner);
  const archive = { season: 1, country: "England", leagueId: "premier", table: [{ clubId: champion.id }, { clubId: runnerUp.id }] };
  const cup = { season: 1, country: "England", name: "National Challenge Cup", round: 1, totalRounds: 1, byeClubIds: [], complete: true, winnerClubId: cupWinner.id };
  const schedule = createContinentalCompetitions(2, career.clubs, [archive as never], [cup]);
  const shield = schedule.competitions.find(item => item.scope === "champions-shield");
  assert.deepEqual(shield?.entrants.map(item => item.clubId), [champion.id, cupWinner.id]);
  assert.equal(schedule.fixtures.filter(item => item.competitionName === shield?.name).length, 1);
});

test("expired and unattached players can receive contract offers", () => {
  const career = createCareer("Contract QA", "WPR");
  const player = career.players.find(item => item.clubId !== career.clubId && item.age >= 18)!;
  player.contractYears = 0;
  assert.equal(getTransferDemand(career, player.id, "pre-contract")?.fee, 0);
  player.clubId = null;
  assert.equal(getTransferDemand(career, player.id, "pre-contract")?.fee, 0);
});
