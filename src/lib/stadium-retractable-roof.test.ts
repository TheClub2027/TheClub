import test from "node:test";
import assert from "node:assert/strict";
import { defaultStandRoofs } from "./stadium-designs";
import { getRetractableRoofOwner, getRetractableRoofPanels, getRetractableRoofMotion, getRetractableRoofSlats } from "./stadium-retractable-roof";

test("a single moving roof spans the pitch without overlapping its leaves", () => {
  const roofs = defaultStandRoofs("Cantilever");
  assert.equal(getRetractableRoofOwner(roofs), null);
  assert.equal(getRetractableRoofOwner({ ...roofs, east: "Retractable roof", south: "Retractable roof" }), "south");
  for (const side of ["north", "east", "south", "west"] as const) {
    const parked = getRetractableRoofPanels(side, "Open");
    assert.equal(parked.length, 2);
    if (side === "north" || side === "south") assert.ok(parked[0].maxZ <= -41.5 && parked[1].minZ >= 41.5);
    else assert.ok(parked[0].maxX <= -59.5 && parked[1].minX >= 59.5);
    const [first, second] = getRetractableRoofPanels(side, "Closed");
    assert.deepEqual(getRetractableRoofMotion(side, 0), parked);
    assert.deepEqual(getRetractableRoofMotion(side, 1), [first, second]);
    assert.deepEqual(getRetractableRoofMotion(side, -1), parked);
    const midway = getRetractableRoofMotion(side, .5);
    assert.equal(midway.length, 2);
    assert.ok(midway.every(panel => panel.maxX > panel.minX && panel.maxZ > panel.minZ));
    for (const panel of [first, second]) {
      assert.ok(panel.maxX > panel.minX && panel.maxZ > panel.minZ);
    }
    if (side === "north" || side === "south") {
      assert.ok(first.maxZ < second.minZ);
      assert.equal(first.minX, -59.5);
      assert.equal(second.maxX, 59.5);
    } else {
      assert.ok(first.maxX < second.minX);
      assert.equal(first.minZ, -41.5);
      assert.equal(second.maxZ, 41.5);
    }
  }
});

test("sliding roof sections retain their dimensions and stack clear of the opening", () => {
  for (const side of ["north", "south", "east", "west"] as const) {
    const longSide = side === "north" || side === "south";
    const closed = getRetractableRoofSlats(side, 1);
    const parked = getRetractableRoofSlats(side, 0);
    assert.equal(closed.length, 8);
    for (const t of [0, .25, .5, .75, 1]) {
      getRetractableRoofSlats(side, t).forEach(({ bounds }, i) => {
        const original = closed[i].bounds;
        assert.ok(Math.abs((bounds.maxX - bounds.minX) - (original.maxX - original.minX)) < 1e-8);
        assert.ok(Math.abs((bounds.maxZ - bounds.minZ) - (original.maxZ - original.minZ)) < 1e-8);
      });
    }
    for (const { bounds } of parked) {
      const low = longSide ? bounds.minZ : bounds.minX;
      const high = longSide ? bounds.maxZ : bounds.maxX;
      const opening = longSide ? 41.5 : 59.5;
      assert.ok(high <= -opening || low >= opening);
    }
    assert.ok(parked[0].lift < parked[1].lift);
  }
});
