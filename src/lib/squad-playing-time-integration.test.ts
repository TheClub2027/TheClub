import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getSquadPlayingTimeReviews, normalizeCareer, playMatchday } from "./game";

test("competitive match records eligible players and preserves playing-time evidence on save/load", () => {
  const career = createCareer("Minutes QA", "WPR");
  const played = playMatchday(career, 67421, undefined, undefined, undefined, true);
  const fixture = played.fixtures.find(f => f.played && f.selectionEligiblePlayerIdsByClub?.[played.clubId]);
  assert.ok(fixture);
  const eligible = fixture.selectionEligiblePlayerIdsByClub![played.clubId];
  const starters = fixture.homeClubId === played.clubId ? fixture.homeStartingPlayerIds : fixture.awayStartingPlayerIds;
  assert.ok(starters?.length);
  assert.ok(starters.every(id => eligible.includes(id)));
  const player = played.players.find(p => p.id === starters[0])!;
  const review = getSquadPlayingTimeReviews(played, [player]).get(player.id)!;
  assert.equal(review.matches, 1);
  assert.equal(review.starts, 1);
  assert.ok(review.minutes > 0 && review.minutes <= 90);
  assert.equal(review.status, "Insufficient evidence");
  assert.deepEqual(getSquadPlayingTimeReviews(normalizeCareer(played), [player]).get(player.id), review);
});
