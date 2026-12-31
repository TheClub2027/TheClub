import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium, StandDesigns, StandTiers, StandRoofs } from "./game";
import { assessMatchdayConditions, constructionSeatClosures, matchdayCapacity } from "./stadium-operations";

const tiers: StandTiers = { north: 1, east: 1, south: 1, west: 1 };
const designs: StandDesigns = { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" };
const roofs: StandRoofs = { north: "Open sky", east: "Open sky", south: "Open sky", west: "Open sky" };
const ground = { name: "Test Park", capacity: 20000, tiers: 1, standTiers: tiers, standDesigns: designs, standRoofs: roofs, roof: "Open sky", project: null } as Stadium;

test("redevelopment restricts affected seating during construction and releases it at completion", () => {
  const project = { name: "Stand redevelopment", weeksLeft: 8, totalWeeks: 10, cost: 1000000, upgrades: { standTiers: { ...tiers, north: 2 } } };
  const site = { ...ground, project };
  assert.ok(constructionSeatClosures(site) > 0);
  assert.ok(constructionSeatClosures({ ...site, project: { ...project, weeksLeft: 5 } }) > constructionSeatClosures(site));
  const conditions = assessMatchdayConditions(site, "2026-08-08");
  assert.ok(matchdayCapacity(conditions) <= ground.capacity - conditions.constructionClosedSeats);
  assert.ok(conditions.notes.some(note => note.includes("Construction")));
  assert.equal(constructionSeatClosures({ ...site, project: null }), 0);
  assert.equal(constructionSeatClosures({ ...site, project: { ...project, name: "New stadium · Test" } }), 0);
  assert.equal(constructionSeatClosures({ ...site, project: { ...project, upgrades: { standTiers: tiers, standDesigns: designs, standRoofs: roofs } } }), 0);
});
