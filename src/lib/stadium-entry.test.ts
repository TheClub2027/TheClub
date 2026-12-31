import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { getStadiumEntryPlan } from "./stadium-entry";
import { assessMatchdayConditions, matchdayCapacity } from "./stadium-operations";
import { defaultStandDesigns } from "./stadium-designs";

const ground = { name: "Entry Test", capacity: 40000, tiers: 2, standDesigns: defaultStandDesigns("Garden bowl"),
  securityLevel: 1, concourseLevel: 1, siteRoadLevel: 0, drainage: 65, roof: "Open sky", project: null } as Stadium;

test("road upgrades increase peak entry capacity and reduce queues", () => {
  const basic = getStadiumEntryPlan(ground);
  const upgraded = getStadiumEntryPlan({ ...ground, siteRoadLevel: 3, securityLevel: 3, concourseLevel: 3 });
  assert.equal(basic.bottleneck, "Road crossings");
  assert.ok(upgraded.entryLimit > basic.entryLimit);
  assert.ok(upgraded.queue < basic.queue);
  assert.equal(getStadiumEntryPlan(ground, 1000).queue, 0);
  assert.equal(basic.standForecasts.reduce((n, s) => n + s.queue, 0), basic.queue);
  assert.ok(basic.standForecasts.some(s => s.queue > 0 && s.constraint === "Road crossings"));
  assert.ok(upgraded.standForecasts.every(s => s.queue >= 0 && s.throughput <= s.peakThroughput));
});

test("dated matchday capacity respects entry limits and construction", () => {
  const project = { name: "Stand redevelopment", weeksLeft: 5, totalWeeks: 10, cost: 1000000,
    upgrades: { standTiers: { north: 3, east: 2, south: 2, west: 2 } } };
  const tiers = { north: 2, east: 2, south: 2, west: 2 };
  const conditions = assessMatchdayConditions({ ...ground, standTiers: tiers, project }, "2026-08-08", "England", 40000);
  assert.ok(conditions.constructionClosedSeats > 0);
  assert.ok(matchdayCapacity(conditions) <= conditions.entry.entryLimit);
  assert.ok(conditions.entry.totalSeats < ground.capacity);
});
