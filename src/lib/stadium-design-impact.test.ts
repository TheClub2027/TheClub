import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium, StandDesigns, StandTiers } from "./game";
import { projectedGroundCapacity, estimateStandSeats } from "./stadium-design-impact";

const tiers: StandTiers = { north: 1, east: 1, south: 1, west: 1 };
const designs: StandDesigns = { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" };
const corners = { northWest: false, northEast: false, southWest: false, southEast: false };
const ground = { capacity: 12000, tiers: 1, standTiers: tiers, standDesigns: designs, corners: false, seats: true, standing: false } as Stadium;
const draft = { standTiers: tiers, standDesigns: designs, cornerStands: corners, seats: true, standing: false };

test("capacity preview preserves the current ground and responds to tier and corner changes", () => {
  assert.equal(projectedGroundCapacity(ground, draft, designs), 12000);
  assert.ok(projectedGroundCapacity(ground, { ...draft, standTiers: { ...tiers, north: 2 } }, designs) > 12000);
  assert.ok(projectedGroundCapacity(ground, { ...draft, cornerStands: { ...corners, northWest: true } }, designs) > 12000);
  assert.equal(projectedGroundCapacity(ground, draft, designs, []), 0);
  assert.ok(projectedGroundCapacity(ground, draft, designs, ["north", "south"]) < projectedGroundCapacity(ground, draft, designs, ["north", "east", "south", "west"]));
});

test("stand allocation reflects length and tier count", () => {
  const seats = estimateStandSeats(12000, { ...tiers, north: 2 }, designs);
  assert.ok(seats.north > seats.south);
  assert.ok(seats.south > seats.east);
  assert.ok(Math.abs(Object.values(seats).reduce((a,b) => a+b, 0) - 12000) <= 2);
});
