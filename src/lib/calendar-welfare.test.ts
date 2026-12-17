import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, advanceToNextCalendarEvent, createCareer, getRequiredManagerInboxActions } from "./game";

test("calendar jumps process welfare for intervening months", () => {
  const career = createCareer("Calendar welfare", "WPR");
  career.id = "arrival-welfare-1";
  career.calendarDate = "2026-07-01";
  const single = advanceCareerDays(career, 100);
  let daily = career;
  for (let i = 0; i < 100; i++) daily = advanceCareerDays(daily, 1);
  assert.deepEqual(single.playerWelfareEvents ?? [], daily.playerWelfareEvents ?? []);
  assert.ok((single.playerWelfareEvents ?? []).length > 0, "the interval includes a welfare event");
});

test("calendar stops before playing fixtures when arrival creates a welfare decision", () => {
  const career = createCareer("Arrival welfare", "WPR");
  career.calendarDate = "2026-08-14";
  career.news = [];
  career.contractReviewDecisions = career.players.filter(player => player.clubId === career.clubId).map(player => `contract:${career.season}:${player.id}`);
  career.domesticCupFixtures = [];
  career.continentalFixtures = [];
  career.internationalFixtures = [];
  career.fixtures = career.fixtures.filter(fixture => fixture.competition !== "friendly").map(fixture => fixture.round === career.round ? { ...fixture, date: "2026-08-15" } : fixture);
  for (const fixture of career.fixtures) career.pressConferenceResponses![fixture.id] = "Keep expectations measured";
  assert.equal(getRequiredManagerInboxActions(career).length, 0);
  let triggers = false;
  for (let seed = 0; seed < 100; seed++) {
    career.id = "arrival-welfare-" + seed;
    if ((advanceCareerDays(career, 1).playerWelfareEvents ?? []).some(event => event.status === "Pending")) { triggers = true; break; }
  }
  assert.ok(triggers);
  const result = advanceToNextCalendarEvent(career, 42);
  assert.equal(result.event, "inbox");
  assert.equal(result.career.calendarDate, "2026-08-15");
  assert.equal(result.career.fixtures.filter(fixture => fixture.round === career.round && fixture.played).length, 0);
  assert.ok(getRequiredManagerInboxActions(result.career).some(message => message.id.startsWith("news:welfare-")));
});

test("calendar can reach an international fixture when club fixtures are exhausted", () => {
  const career = createCareer("International arrival", "WPR");
  career.calendarDate = "2026-08-14";
  career.news = [];
  career.contractReviewDecisions = career.players.filter(player => player.clubId === career.clubId).map(player => `contract:${career.season}:${player.id}`);
  career.fixtures = [];
  career.domesticCupFixtures = [];
  career.continentalFixtures = [];
  const international = career.internationalFixtures?.find(fixture => !fixture.played);
  assert.ok(international, "world has an international fixture");
  career.internationalFixtures = [{ ...international, date: "2026-08-15" }];
  const result = advanceToNextCalendarEvent(career, 42);
  assert.ok(["international", "inbox"].includes(result.event));
  assert.equal(result.career.calendarDate, "2026-08-15");
});
