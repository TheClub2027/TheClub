import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { recoverPitch, wearPitch } from "./stadium-pitch-maintenance";
import { forecastStadiumAtDate } from "./stadium-construction-forecast";

const ground = { name: "Maintenance Park", capacity: 18000, tiers: 1, pitchCondition: 55,
  pitchQuality: 3, groundskeepingLevel: 2, drainage: 65, underfloorHeating: false, project: null } as Stadium;

test("rest restores the surface gradually and respects the maintained standard", () => {
  const first = recoverPitch(ground, "2026-07-01", "2026-07-08");
  const second = recoverPitch({ ...ground, pitchCondition: first }, "2026-07-08", "2026-07-15");
  assert.ok(Math.abs(second - recoverPitch(ground, "2026-07-01", "2026-07-15")) < 1e-8);
  assert.ok(first > 55);
  assert.ok(recoverPitch({ ...ground, groundskeepingLevel: 4 }, "2026-07-01", "2026-07-08") > first);
  assert.equal(recoverPitch({ ...ground, pitchCondition: 100 }, "2026-07-01", "2026-08-01"), 100);
  assert.equal(recoverPitch(ground, "2026-07-08", "2026-07-01"), 55);
});

test("redevelopment preserves the evolving pitch while a relay restores it", () => {
  const project = { name: "Stadium redevelopment", totalWeeks: 1, weeksLeft: 1, cost: 100,
    lastProgressDate: "2026-07-01", upgrades: { pitchCondition: 100, capacity: 20000 } };
  const redevelopment = forecastStadiumAtDate({ ...ground, project }, "2026-07-01", "2026-07-08");
  assert.equal(redevelopment.capacity, 20000);
  assert.equal(redevelopment.pitchCondition, recoverPitch(ground, "2026-07-01", "2026-07-08"));
  const relay = forecastStadiumAtDate({ ...ground, project: { ...project, name: "Pitch relay and grounds renewal" } }, "2026-07-01", "2026-07-08");
  assert.equal(relay.pitchCondition, 100);
});

test("match wear reflects drainage and pitch quality and forecasts leave the ground unchanged", () => {
  const date = "2026-01-12";
  assert.ok(wearPitch(ground, date, "England") < 55);
  assert.ok(wearPitch({ ...ground, pitchQuality: 5 }, date, "England") > wearPitch({ ...ground, pitchQuality: 1 }, date, "England"));
  const forecast = forecastStadiumAtDate(ground, "2026-07-01", "2026-07-15");
  assert.equal(forecast.pitchCondition, recoverPitch(ground, "2026-07-01", "2026-07-15"));
  assert.equal(ground.pitchCondition, 55);
});
