import test from "node:test";
import assert from "node:assert/strict";
import { worldCrownPerformance } from "./world-crown-scoring";

test("world honours compare the same evidence on a single bounded scale", () => {
  const forward = { position: "FWD", appearances: 30, goals: 25, assists: 8, cleanSheets: 0 };
  const keeper = { position: "GK", appearances: 30, goals: 0, assists: 0, cleanSheets: 20 };
  assert.equal(worldCrownPerformance(forward, 1), worldCrownPerformance({...forward}, 1));
  assert.ok(worldCrownPerformance(forward, 1) > worldCrownPerformance({...forward, goals: 2}, 1));
  assert.ok(worldCrownPerformance(keeper, 1) > worldCrownPerformance({...keeper, cleanSheets: 3}, 1));
  assert.ok(worldCrownPerformance(forward, 1) > worldCrownPerformance(forward, 3));
  assert.ok(worldCrownPerformance({...forward, appearances: 10, goals: 8}, 1) < worldCrownPerformance(forward, 1));
  assert.ok(worldCrownPerformance({...forward, goals: 10000}, 1) <= 99);
});
