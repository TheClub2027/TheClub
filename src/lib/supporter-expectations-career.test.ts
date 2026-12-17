import test from "node:test";
import assert from "node:assert/strict";
import { beginNextSeason, createCareer, getClub, getSeasonWeekCount, getSupporterExpectation, normalizeCareer } from "./game";

test("season rollover records supporter expectations from the archived table", () => {
  const career = createCareer("Expectation review", "WPR");
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  const club = getClub(next);
  assert.ok(club.supporterAchievements?.some(item => item.season === career.season));
  assert.equal(club.supporterExpectationPosition, getSupporterExpectation(next, club).position);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  assert.deepEqual(getSupporterExpectation(restored, getClub(restored)), getSupporterExpectation(next, club));
});
