import test from "node:test";
import assert from "node:assert/strict";
import type { Player } from "./game";
import { seedInitialTrainingHistory } from "./initial-training-history";
import { isClubTrained, isTrainedAtClub } from "./season-planning";

test("generated training origins distinguish club-trained, association-trained and foreign players", () => {
  const player = { id: "p", clubId: "current", age: 27, academyHistory: [], clubHistory: [] } as unknown as Player;
  const club = seedInitialTrainingHistory(player, "current");
  const domestic = seedInitialTrainingHistory(player, "other");
  const foreign = seedInitialTrainingHistory(player, null);
  const world = { season: 1, clubs: [{ id: "current", country: "England" }, { id: "other", country: "England" }] } as never;
  assert.equal(isTrainedAtClub(club, world), true);
  assert.equal(isTrainedAtClub(domestic, world), false);
  assert.equal(isClubTrained(domestic, world, "England"), true);
  assert.equal(isClubTrained(foreign, world, "England"), false);
  assert.deepEqual(player.academyHistory, []);
  assert.equal(club.academyHistory?.at(-1)?.season, -8);
});
