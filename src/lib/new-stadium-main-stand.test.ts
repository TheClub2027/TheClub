import test from "node:test";
import assert from "node:assert/strict";
import { emptyGroundLayout } from "./new-stadium-layout";
import { getNewGroundMainStand } from "./new-stadium-main-stand";

test("entrance sign only follows placed stands", () => {
  const layout = emptyGroundLayout();
  const tiers = { north: 4, east: 2, south: 1, west: 1 };
  assert.equal(getNewGroundMainStand(layout, tiers), null);
  layout.stands.east = true;
  assert.equal(getNewGroundMainStand(layout, tiers), "east");
  layout.stands.south = true;
  assert.equal(getNewGroundMainStand(layout, tiers), "east");
  layout.stands.north = true;
  assert.equal(getNewGroundMainStand(layout, tiers), "north");
  tiers.south = 4; layout.stands.south = true;
  assert.equal(getNewGroundMainStand(layout, tiers), "south");
});
