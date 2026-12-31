import test from "node:test";
import assert from "node:assert/strict";
import { stadiumDeckBow, stadiumDeckTangent } from "./stadium-deck-curve";
import { createCurvedStadiumDeck } from "../app/stadium-curved-deck";

test("curved decks retain their joints and ordered rows at every ground size", () => {
  const bounds = { min: -48, max: 48 };
  for (const run of [4, 12, 24]) {
    assert.equal(stadiumDeckBow("crescent", -48, bounds, .5, run), 0);
    assert.equal(stadiumDeckBow("crescent", 48, bounds, .5, run), 0);
    assert.ok(Math.abs(stadiumDeckBow("crescent", 0, bounds, 1, run)) < 1e-10);
    assert.equal(stadiumDeckBow("cantilever", 0, bounds, .5, run), 0);
    assert.ok(stadiumDeckBow("crescent", 0, bounds, .5, run) > 0);
    assert.equal(stadiumDeckTangent("crescent", 0, bounds, .5, run), 0);
    assert.ok(stadiumDeckTangent("crescent", -24, bounds, .5, run) > 0);
    assert.ok(stadiumDeckTangent("crescent", 24, bounds, .5, run) < 0);
    let previous = -Infinity;
    for (let row = 0; row <= 100; row++) {
      const t = row / 100;
      const radius = t * run + stadiumDeckBow("crescent", 0, bounds, t, run);
      assert.ok(radius > previous);
      previous = radius;
    }
  }
});

test("curved deck meshes are finite, closed at ground level and face each side", () => {
  for (const side of ["north", "east", "south", "west"] as const) {
    const geometry = createCurvedStadiumDeck({ profile: "crescent", side, bounds: { min: -40, max: 40 },
      radius: 42, baseY: 1.5, rows: 9, run: 1, rise: .5 });
    const positions = geometry.getAttribute("position");
    assert.ok(positions.count > 0);
    let groundVertices = 0;
    for (let i = 0; i < positions.count; i++) {
      assert.ok(Number.isFinite(positions.getX(i) + positions.getY(i) + positions.getZ(i)));
      if (Math.abs(positions.getY(i) - .45) < .001) groundVertices++;
      const radial = side === "north" || side === "south" ? positions.getZ(i) : positions.getX(i);
      assert.ok(side === "north" || side === "west" ? radial < 0 : radial > 0);
    }
    assert.ok(groundVertices > 0);
    geometry.dispose();
  }
});
