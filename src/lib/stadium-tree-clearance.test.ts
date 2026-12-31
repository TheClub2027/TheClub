import test from "node:test";
import assert from "node:assert/strict";
import { isStadiumTreeClearOfRoads, clearOfScreenRoads, clearOfStadiumStreets, stadiumFootprintClearsStreets, stadiumFootprintClearsLoop, planStadiumDistrictLots, clearOfIllustratedStadiumRoads, STADIUM_ILLUSTRATED_ROADS } from "./stadium-tree-clearance";
import { getStadiumLandAccessRoads } from "./stadium-facilities";

test("planting clears the forecourt and all four approaches", () => {
  for (const [x,z] of [[151,0],[-151,0],[0,98],[0,-98],[100,65]]) {
    assert.equal(isStadiumTreeClearOfRoads(x,z,100,50), false, String([x,z]));
  }
  assert.equal(isStadiumTreeClearOfRoads(120,20,100,50), false);
  assert.equal(isStadiumTreeClearOfRoads(150,35,100,50), true);
});

test("tree canopies clear street corners and junctions", () => {
  const streets = [{ x: 0, z: 0, width: 10, depth: 80 }, { x: 25, z: 35, width: 60, depth: 8 }];
  assert.equal(clearOfStadiumStreets(6, 0, 1, streets), false);
  assert.equal(clearOfStadiumStreets(9, 39, 1, streets), false);
  assert.equal(clearOfStadiumStreets(15, 10, 1, streets), true);
});

test("building footprints cannot straddle the stadium loop", () => {
  assert.equal(stadiumFootprintClearsLoop({ x: 151, z: 0, width: 12, depth: 15 }, 100, 50), false);
  assert.equal(stadiumFootprintClearsLoop({ x: 160, z: 0, width: 14, depth: 15 }, 100, 50), false);
  assert.equal(stadiumFootprintClearsLoop({ x: 190, z: 0, width: 14, depth: 15 }, 100, 50), true);
  assert.equal(stadiumFootprintClearsLoop({ x: 0, z: 0, width: 12, depth: 15 }, 100, 50), true);
});

test("district planning preserves landmarks and keeps lots off roads, rails and water", () => {
  const lot = (x: number, z: number, landmark = false) => ({ landmark, footprint: { x, z, width: 12, depth: 12 } });
  const candidates = [lot(220, 0), lot(220, 0, true), lot(250, 0), lot(280, 0), lot(310, 0), lot(340, 0)];
  const roads = [{ x: 250, z: 0, width: 8, depth: 100 }];
  const reserved = [{ x: 280, z: 0, width: 10, depth: 100 }, { x: 310, z: 0, width: 20, depth: 100 }];
  assert.deepEqual(planStadiumDistrictLots(candidates, roads, reserved, 100, 50), [candidates[1], candidates[5]]);
});
test("screen preview keeps canopies away from road strokes", () => {
  assert.equal(clearOfScreenRoads(50,50,18,[[0,0,100,100]]), false);
  assert.equal(clearOfScreenRoads(50,90,18,[[0,0,100,100]]), true);
});

test("both illustrated stadium views reserve road width and canopy clearance", () => {
  for (const [ax, ay, bx, by, halfWidth] of STADIUM_ILLUSTRATED_ROADS) {
    const x = (ax + bx) / 2, y = (ay + by) / 2;
    assert.equal(clearOfIllustratedStadiumRoads(x, y, 0), false);
    const length = Math.hypot(bx - ax, by - ay);
    const offset = halfWidth + 8;
    const nearX = x - (by - ay) / length * offset, nearY = y + (bx - ax) / length * offset;
    assert.equal(clearOfIllustratedStadiumRoads(nearX, nearY, 12), false);
  }
  assert.equal(clearOfIllustratedStadiumRoads(500, 100, 12), true);
});

test("new campus access roads reserve space through the surrounding town", () => {
  const roads = (["north", "south", "east", "west"] as const)
    .flatMap(side => getStadiumLandAccessRoads(90, 75, side));
  for (const road of roads) {
    assert.equal(stadiumFootprintClearsStreets({ x: road.x, z: road.z, width: 12, depth: 15 }, roads), false);
    assert.equal(clearOfStadiumStreets(road.x, road.z, 1, roads), false);
  }
  assert.equal(stadiumFootprintClearsStreets({ x: 0, z: 0, width: 12, depth: 15 }, roads), true);
  const street = [{ x: 0, z: 0, width: 8, depth: 50 }];
  assert.equal(stadiumFootprintClearsStreets({ x: 11, z: 0, width: 12, depth: 10 }, street), false);
  assert.equal(stadiumFootprintClearsStreets({ x: 15, z: 0, width: 12, depth: 10 }, street), true);
});
