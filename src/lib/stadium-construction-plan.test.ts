import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium, StandTiers, StandDesigns, StandRoofs } from "./game";
import { getStadiumWorkSchedule } from "./stadium-construction-plan";
import { constructionSeatClosures } from "./stadium-operations";

const tiers: StandTiers = { north: 1, east: 1, south: 1, west: 1 };
const designs: StandDesigns = { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" };
const roofs: StandRoofs = { north: "Open sky", east: "Open sky", south: "Open sky", west: "Open sky" };
const ground = { name: "Test Park", capacity: 20000, tiers: 1, standTiers: tiers, standDesigns: designs, standRoofs: roofs, roof: "Open sky", project: null } as Stadium;
const project = { name: "Redevelopment", totalWeeks: 20, weeksLeft: 20, cost: 1000000, upgrades: { standTiers: { ...tiers, north: 2, south: 2 } } };

test("stand works are sequenced and the matchday model uses the same closures", () => {
  const early = getStadiumWorkSchedule(ground, { ...project, weeksLeft: 14 })!;
  const late = getStadiumWorkSchedule(ground, { ...project, weeksLeft: 6 })!;
  assert.deepEqual(early.rows.map(r => r.status), ["In progress", "Upcoming"]);
  assert.deepEqual(late.rows.map(r => r.status), ["Complete", "In progress"]);
  assert.equal(early.rows.filter(r => r.closedSeats > 0).length, 1);
  assert.equal(constructionSeatClosures({ ...ground, project: { ...project, weeksLeft: 14 } }), early.closedSeats);
  assert.ok(early.closedSeats < ground.capacity);
});

test("preparation, handover, separate grounds and non-stand works preserve seating", () => {
  for (const weeksLeft of [20, 1, 0]) {
    assert.equal(getStadiumWorkSchedule(ground, { ...project, weeksLeft })!.closedSeats, 0);
  }
  assert.equal(getStadiumWorkSchedule(ground, { ...project, name: "New stadium · Test" })!.separateGround, true);
  assert.equal(getStadiumWorkSchedule(ground, { ...project, upgrades: { pitchCondition: 100 } })!.rows.length, 0);
  assert.equal(getStadiumWorkSchedule(ground), null);
});

test("older saves recover a stable estimated duration", () => {
  const legacy = { name: "Redevelopment", weeksLeft: 4, cost: 4200000, upgrades: project.upgrades };
  const plan = getStadiumWorkSchedule(ground, legacy)!;
  assert.equal(plan.total, 5);
  assert.equal(plan.elapsed, 1);
  assert.ok(getStadiumWorkSchedule(ground, { ...legacy, weeksLeft: 2 })!.progress > plan.progress);
});

test("roof-only work is tracked and a one-stand project has a closure peak", () => {
  const roofProject = { ...project, weeksLeft: 10, upgrades: { standRoofs: { ...roofs, north: "Cantilever" as const } } };
  const plan = getStadiumWorkSchedule(ground, roofProject)!;
  assert.deepEqual(plan.rows[0].work, ["Roof works"]);
  assert.ok(plan.closedSeats > 0);
  assert.ok(plan.closedSeats <= plan.rows[0].peakClosedSeats);
});
