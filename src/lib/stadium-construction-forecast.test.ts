import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { forecastStadiumAtDate } from "./stadium-construction-forecast";
import { constructionSeatClosures } from "./stadium-operations";

test("kickoff forecast tracks closures and handover without mutating the saved ground", () => {
  const tiers = { north: 1, east: 1, south: 1, west: 1 };
  const ground = { name: "Test", capacity: 20000, tiers: 1, standTiers: tiers,
    project: { name: "North works", totalWeeks: 4, weeksLeft: 4, cost: 1000000,
      lastProgressDate: "2026-07-01", finance: { paid: 300000, total: 1000000 },
      upgrades: { standTiers: { ...tiers, north: 2 }, capacity: 24000 } } } as Stadium;
  const during = forecastStadiumAtDate(ground, "2026-07-01", "2026-07-15");
  assert.ok(constructionSeatClosures(during) > 0);
  const after = forecastStadiumAtDate(ground, "2026-07-01", "2026-07-29");
  assert.equal(after.capacity, 24000);
  assert.equal(after.project, null);
  assert.equal(ground.project?.weeksLeft, 4);
  assert.equal(ground.project?.finance?.paid, 300000);
});
