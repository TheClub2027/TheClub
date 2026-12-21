import test from "node:test";
import assert from "node:assert/strict";
import { playerRatingBase } from "./player-rating";

test("the seven leading European top flights share the leading baseline", () => {
  const baseline = playerRatingBase(75, 1);
  for (const country of ["England", "Spain", "France", "Germany", "Italy", "Netherlands", "Belgium"]) {
    assert.equal(playerRatingBase(75, 1, country), baseline);
  }
  assert.ok(baseline > playerRatingBase(75, 1, "Portugal"));
  assert.ok(playerRatingBase(75, 1, "Portugal") > playerRatingBase(75, 1, "Ghana"));
});

test("club stature still matters within a market and lower tiers keep their own scale", () => {
  assert.ok(playerRatingBase(85, 1, "Belgium") > playerRatingBase(40, 1, "Belgium"));
  assert.equal(playerRatingBase(55, 2, "England"), playerRatingBase(55, 2, "Ghana"));
  assert.ok(playerRatingBase(75, 1, "Ghana") < playerRatingBase(75, 1, "England"));
});
