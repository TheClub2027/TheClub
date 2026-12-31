import test from "node:test";
import assert from "node:assert/strict";
import { getOwnerGroundInvestment, type Career } from "./game";

test("owner quotes do not charge for upgrades already at their limits", () => {
  const ground = { capacity: 120000, tiers: 4, pitchQuality: 5, pitchCondition: 100, floodlights: 20,
    standCapacities: { north: 30000, east: 30000, south: 30000, west: 30000 },
    standDesigns: { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" } };
  const career = { clubs: [{ id: "test", stadium: ground }] } as unknown as Career;
  assert.equal(getOwnerGroundInvestment(career, "test", "Pitch renewal"), null);
  assert.equal(getOwnerGroundInvestment(career, "test", "Floodlight upgrade"), null);
  assert.equal(getOwnerGroundInvestment(career, "test", "Seating expansion"), null);
  ground.pitchCondition = 70;
  assert.equal(getOwnerGroundInvestment(career, "test", "Pitch renewal")?.upgrades.pitchCondition, 100);
});
