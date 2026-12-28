import test from "node:test";
import assert from "node:assert/strict";
import { STAND_DESIGN_OPTIONS, getStandMaxTiers, getStandRowCount, getStandBuildCost, getStandTierChangeCost } from "./stadium-designs";
import { getStadiumSiteDimensions } from "./stadium-facilities";
import { getStadiumApproachStreets, stadiumFootprintClearsPlazaAndApproaches, isStadiumTreeClearOfRoads } from "./stadium-tree-clearance";

test("wall stands use a deep uninterrupted deck and cannot acquire extra tiers", () => {
  for (const id of ["terrace-wall", "continental-wall"] as const) {
    assert.equal(getStandMaxTiers(id), 1);
    assert.ok(getStandRowCount("giant-end", 9) >= 36);
    assert.equal(getStandBuildCost(id, 4), getStandBuildCost(id, 1));
    assert.equal(getStandTierChangeCost(id, 1, 4), 0);
    const design = { north: id, east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" } as const;
    assert.deepEqual(getStadiumSiteDimensions(30_000, { north: 4, east: 1, south: 1, west: 1 }, design),
      getStadiumSiteDimensions(30_000, { north: 1, east: 1, south: 1, west: 1 }, design));
  }
  assert.equal(getStandMaxTiers("deep-bowl-four-tier"), 4);
  assert.ok(STAND_DESIGN_OPTIONS.length >= 26);
});

test("access streets are separate and planting clears the forecourt and approaches", () => {
  const streets = getStadiumApproachStreets(100, 50);
  assert.equal(streets.length, 4);
  for (const street of streets) {
    assert.equal(isStadiumTreeClearOfRoads(street.x, street.z, 100, 50), false);
    assert.equal(stadiumFootprintClearsPlazaAndApproaches({ ...street, width: 4, depth: 4 }, 100, 50), false);
  }
  assert.equal(isStadiumTreeClearOfRoads(150, 80, 100, 50), true);
  assert.equal(stadiumFootprintClearsPlazaAndApproaches({ x: 150, z: 100, width: 8, depth: 8 }, 100, 50), true);
});
