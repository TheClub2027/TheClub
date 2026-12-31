import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getNextFixture, playMatchday } from "./game";

test("match settlement records supporter tactical evidence without mutating the prior career", () => {
  const career = createCareer("Supporter tactical review", "WPR");
  const fixture = getNextFixture(career)!;
  const original = career.clubs.find(c => c.id === career.clubId)!;
  const before = structuredClone(original.supporterTacticalReview);
  const result = playMatchday(career, 1827);
  const updated = result.clubs.find(c => c.id === career.clubId)!;
  const played = result.fixtures.find(f => f.id === fixture.id)!;
  assert.deepEqual(original.supporterTacticalReview, before);
  assert.equal(played.played, true);
  assert.equal(updated.supporterTacticalReview?.matches.at(-1)?.fixtureId, played.id);
  const own = played.homeClubId === career.clubId ? played.stats!.home : played.stats!.away;
  assert.equal(updated.supporterTacticalReview?.matches.at(-1)?.xg, own.expectedGoals);
});
