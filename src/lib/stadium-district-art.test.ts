import test from "node:test";
import assert from "node:assert/strict";
import { getStadiumDistrictArt } from "./stadium-district-art";

test("districts remain stable and vary by club and saved setting", () => {
  const railway = getStadiumDistrictArt("north-rail", "Railway quarter", 45000);
  assert.deepEqual(railway, getStadiumDistrictArt("north-rail", "Railway quarter", 45000));
  assert.notDeepEqual(railway, getStadiumDistrictArt("south-rail", "Railway quarter", 45000));
  assert.ok(railway.buildings.some(b => b.kind === "station"));
  assert.ok(railway.buildings.some(b => b.kind === "hotel"));
  assert.ok(railway.buildings.some(b => b.kind === "office"));
  assert.ok(getStadiumDistrictArt("mills", "Industrial fringe", 3500).buildings.some(b => b.kind === "warehouse"));
  const park = getStadiumDistrictArt("park", "Parkland", 3500);
  assert.ok(park.trees.length > railway.trees.length);
  assert.ok(park.buildings.every(b => b.kind === "house"));
  for (const district of [railway, park]) for (const b of district.buildings) {
    assert.ok(b.width > 0 && b.height > 0 && b.base >= b.height);
  }
});
