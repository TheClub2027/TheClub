import test from "node:test";
import assert from "node:assert/strict";
import { earnsLiveCleanSheet } from "./clean-sheet";
import { createCareer, startManagedMatch, finishManagedMatch, advanceManagedMatch, getCareerFixture, type MatchEvent } from "./game";

test("clean sheets require 60 minutes without conceding while on the pitch", () => {
  const goal: MatchEvent = { id: "g", type: "goal", clubId: "away", minute: 70, description: "Goal" };
  assert.equal(earnsLiveCleanSheet([goal], "home", 0, 65), true);
  assert.equal(earnsLiveCleanSheet([goal], "home", 0, 90), false);
  assert.equal(earnsLiveCleanSheet([goal], "home", 75, 90), false);
  assert.equal(earnsLiveCleanSheet([{ ...goal, minute: 10 }], "home", 20, 90), true);
});

test("live goal and assist bonuses settle from the saved timeline exactly once", () => {
  const career = startManagedMatch(createCareer("Live accounting QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 1827);
  const live = career.activeMatch!;
  const fixture = getCareerFixture(career, live.fixtureId)!;
  const [scorerId, assistId] = live.startingPlayerIdsByClub![career.clubId]!.slice(-2);
  const scorer = career.players.find(p => p.id === scorerId)!;
  const assister = career.players.find(p => p.id === assistId)!;
  const terms = { clubId: career.clubId, signedSeason: career.season, loyaltyPaidThroughSeason: career.season, agentFee: 0,
    appearanceBonus: 0, goalBonus: 1100, assistBonus: 800, cleanSheetBonus: 0, loyaltyBonus: 0, annualWageRisePercent: 0, relegationWageDropPercent: 0, releaseClause: 0 };
  scorer.contractTerms = { ...terms }; assister.contractTerms = { ...terms };
  const goals = scorer.seasonStats?.goals ?? 0, assists = assister.seasonStats?.assists ?? 0;
  live.minute = 90 + (live.stoppageMinutes ?? 0);
  if (fixture.homeClubId === career.clubId) live.homeGoals = 1; else live.awayGoals = 1;
  live.events.push({ id: "qa-goal", type: "goal", clubId: career.clubId, minute: 35, playerId: scorerId, assistPlayerId: assistId, description: "Goal" });
  const result = finishManagedMatch(career);
  assert.equal(result.players.find(p => p.id === scorerId)!.seasonStats!.goals, goals + 1);
  assert.equal(result.players.find(p => p.id === assistId)!.seasonStats!.assists, assists + 1);
  const payments = result.finance.filter(entry => entry.label.startsWith("Contract bonuses · "));
  assert.equal(payments.reduce((sum, entry) => sum - entry.amount, 0), 1900);
  assert.equal(result.fixtures.find(f => f.id === fixture.id)!.played, true);
});

test("ticker goal identities and minutes survive round settlement", () => {
  let career = startManagedMatch(createCareer("Ticker accounting QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 1827);
  const locked = career.activeMatch!.otherFixtureResults!.find(result => result.events?.some(event => event.type === "goal"));
  assert.ok(locked, "the round includes a scored background fixture");
  const goals = locked.events!.filter(event => event.type === "goal");
  while (career.activeMatch && career.activeMatch.minute < 90 + (career.activeMatch.stoppageMinutes ?? 0)) career = advanceManagedMatch(career, 15);
  const finished = finishManagedMatch(career);
  const fixture = finished.fixtures.find(item => item.id === locked.fixtureId)!;
  assert.deepEqual(fixture.events?.filter(event => event.type === "goal").map(e => [e.id, e.minute, e.clubId, e.playerId, e.assistPlayerId]),
    goals.map(e => [e.id, e.minute, e.clubId, e.playerId, e.assistPlayerId]));
  assert.equal(goals.filter(e => e.clubId === fixture.homeClubId).length, fixture.homeGoals);
  assert.equal(goals.filter(e => e.clubId === fixture.awayClubId).length, fixture.awayGoals);
});
