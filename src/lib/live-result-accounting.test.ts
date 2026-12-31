import test from "node:test";
import assert from "node:assert/strict";
import { earnsLiveCleanSheet } from "./clean-sheet";
import { createCareer, startManagedMatch, finishManagedMatch, advanceManagedMatch, getCareerFixture, getLiveMatchSubstitutionOptions, makeStoppageSubstitution, type MatchEvent } from "./game";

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

test("live injury is recorded once and caps the player's appearance minutes", () => {
  const career = startManagedMatch(createCareer("Live injury accounting QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 1827);
  const live = career.activeMatch!;
  const player = career.players.find(p => p.id === live.startingPlayerIdsByClub![career.clubId]![0])!;
  const minutesBefore = player.seasonStats?.minutes ?? 0;
  const weeksBefore = player.careerInjuryWeeks ?? 0;
  player.injury = "muscle strain";
  player.injuryWeeksRemaining = 2;
  player.injuryInitialWeeks = 2;
  player.careerInjuryWeeks = weeksBefore + 2;
  live.events.push({ id: "qa-injury", type: "injury", clubId: career.clubId, minute: 30, playerId: player.id, description: "Injury" });
  live.minute = 90 + (live.stoppageMinutes ?? 0);
  const result = finishManagedMatch(career);
  const settled = result.players.find(p => p.id === player.id)!;
  assert.equal(settled.seasonStats!.minutes, minutesBefore + 30);
  assert.equal(settled.careerInjuryWeeks, weeksBefore + 2);
  assert.equal(result.news.filter(n => n.id === `${live.fixtureId}-${player.id}-injury-news`).length, 1);
});

test("a dismissed player cannot be replaced at a stoppage", () => {
  const career = startManagedMatch(createCareer("Dismissal replacement QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 1827);
  const live = career.activeMatch!;
  const playerId = live.startingPlayerIdsByClub![career.clubId]![0];
  live.minute = 30;
  live.events.push({ id: "qa-red", type: "red-card", clubId: career.clubId, minute: 30, playerId, description: "Dismissed" });
  const options = getLiveMatchSubstitutionOptions(career);
  assert.equal(options.starting.some(p => p.id === playerId), false);
  const replacement = options.bench.find(p => (p.position === "GK") === (career.players.find(s => s.id === playerId)!.position === "GK"));
  assert.ok(replacement);
  assert.equal(makeStoppageSubstitution(career, playerId, replacement.id), career);
});

test("ticker goal identities and minutes survive round settlement", () => {
  let career = startManagedMatch(createCareer("Ticker accounting QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 1827);
  const locked = career.activeMatch!.otherFixtureResults!.find(result => result.events?.some(event => event.type === "goal"));
  assert.ok(locked, "the round includes a scored background fixture");
  const goals = locked.events!.filter(event => event.type === "goal");
  while (career.activeMatch && career.activeMatch.minute < 90 + (career.activeMatch.stoppageMinutes ?? 0)) career = advanceManagedMatch(career, 15);
  const finished = finishManagedMatch(career);
  const fixture = finished.fixtures.find(item => item.id === locked.fixtureId)!;
  assert.ok(locked.stats, "the ticker locks the statistics alongside its score");
  assert.ok(locked.homeTacticalSnapshot && locked.awayTacticalSnapshot, "the ticker locks both tactical plans");
  assert.deepEqual(fixture.homeTacticalSnapshot, locked.homeTacticalSnapshot);
  assert.deepEqual(fixture.awayTacticalSnapshot, locked.awayTacticalSnapshot);
  assert.deepEqual(fixture.tacticalTimelineByClub, locked.tacticalTimelineByClub, "settlement preserves the tactical evidence");
  assert.equal(new Set(fixture.events?.map(e => e.id)).size, fixture.events?.length, "events are not duplicated");
  assert.deepEqual(fixture.stats, locked.stats, "settlement preserves the same match statistics");
  assert.deepEqual(fixture.events?.filter(event => event.type === "goal").map(e => [e.id, e.minute, e.clubId, e.playerId, e.assistPlayerId]),
    goals.map(e => [e.id, e.minute, e.clubId, e.playerId, e.assistPlayerId]));
  assert.equal(goals.filter(e => e.clubId === fixture.homeClubId).length, fixture.homeGoals);
  assert.equal(goals.filter(e => e.clubId === fixture.awayClubId).length, fixture.awayGoals);
});
