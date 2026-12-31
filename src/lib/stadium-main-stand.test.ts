import test from "node:test";
import assert from "node:assert/strict";
import { getMainStadiumStand } from "./stadium-main-stand";

test("main frontage follows the largest stand and resolves ties consistently", () => {
  assert.equal(getMainStadiumStand(), "south");
  assert.equal(getMainStadiumStand({ north: 2, south: 2, east: 1, west: 1 }), "south");
  assert.equal(getMainStadiumStand({ north: 1, south: 1, east: 3, west: 2 }), "east");
  assert.equal(getMainStadiumStand({ north: 4, south: 1, east: 2, west: 1 }), "north");
});
