import test from "node:test";
import assert from "node:assert/strict";
import { transferPlayerSeasonAwards } from "./transfer-award-evidence";

test("season award clauses include background leagues without counting duplicate seasons", () => {
  const award = { award: "Player of the Season", playerId: "p", clubId: "buyer" };
  const active = [{ ...award, season: 2 }, { ...award, season: 1 }, { ...award, season: 4, clubId: "other" }];
  const background = [{ season: 2, playerAwards: [award] }, { season: 3, playerAwards: [award] },
    { season: 4, playerAwards: [{ ...award, award: "Golden Boot" }, { ...award, playerId: "other" }] }, { season: 5 }];
  assert.equal(transferPlayerSeasonAwards("p", "buyer", 2, active, background), 2);
  assert.equal(transferPlayerSeasonAwards("p", "other", 2, active, background), 1);
  assert.equal(transferPlayerSeasonAwards("p", "buyer", 4, active, background), 0);
  assert.equal(transferPlayerSeasonAwards("p", "buyer", 2, active, background, 2), 1);
});
