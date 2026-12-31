import test from "node:test";
import assert from "node:assert/strict";
import { emptyGroundLayout, groundIsBuildable, groundPitchPosition, groundStandPosition, GROUND_SIDES } from "./new-stadium-layout";

test("a new ground starts empty and requires a pitch and all four stands", () => {
  const layout = emptyGroundLayout();
  assert.equal(groundIsBuildable(layout), false);
  layout.pitch = groundPitchPosition(0, 0);
  for (const side of GROUND_SIDES) layout.stands[side] = true;
  assert.equal(groundIsBuildable(layout), true);
  layout.stands.east = false;
  assert.equal(groundIsBuildable(layout), false);
});
test("pitch placement stays inside the plot and stands surround the pitch", () => {
  assert.deepEqual(groundPitchPosition(1000, -1000), { x: 30, z: -18, rotation: 0 });
  assert.ok(groundStandPosition("north").z < -34);
  assert.ok(groundStandPosition("south").z > 34);
  assert.ok(groundStandPosition("east").x > 52.5);
  assert.ok(groundStandPosition("west").x < -52.5);
});
