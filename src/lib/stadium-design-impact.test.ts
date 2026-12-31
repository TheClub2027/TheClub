import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium, StandDesigns, StandTiers } from "./game";
import { allocateGroundTarget, expandStandCapacities, getStandCapacities, includeCornerPlaces, projectedGroundCapacity, estimateStandSeats, resizeStandCapacities, stadiumSeatExpansionCost } from "./stadium-design-impact";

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

test("a small ground can be redeveloped to 80,000 places and retain its size in later projects", () => {
  const small = { ...ground, capacity: 3000 };
  const sizes = allocateGroundTarget(80000, corners);
  const fourTiers = { north: 4, east: 4, south: 4, west: 4 };
  const plan = { ...draft, standTiers: fourTiers, standCapacities: sizes };
  const capacity = projectedGroundCapacity(small, plan, designs);
  assert.equal(capacity, 80000);
  assert.equal(stadiumSeatExpansionCost(3000, capacity, false), 192_500_000);
  const completed = { ...small, ...plan, capacity, tiers: 4 };
  assert.deepEqual(getStandCapacities(completed, designs), sizes);
  assert.equal(projectedGroundCapacity(completed, plan, designs), 80000);
  const resized = resizeStandCapacities(sizes, fourTiers, { ...fourTiers, north: 3 }, designs, designs);
  assert.ok(resized.north < sizes.north);
  assert.equal(resized.east, sizes.east);
});

test("connected corners count toward the target and entry allocations", () => {
  const connected = { northWest: true, northEast: true, southWest: true, southEast: true };
  const sizes = allocateGroundTarget(80000, connected);
  const capacity = projectedGroundCapacity(ground, { ...draft, cornerStands: connected, standCapacities: sizes }, designs);
  assert.ok(Math.abs(capacity - 80000) <= 100);
  assert.equal(Object.values(includeCornerPlaces(capacity, sizes)).reduce((a, b) => a + b, 0), capacity);
});

test("incremental works preserve capacity and respect each stand limit", () => {
  const before = { north: 30000, east: 29900, south: 30000, west: 1000 };
  const after = expandStandCapacities(before, 1500);
  assert.equal(Object.values(after).reduce((a,b) => a+b, 0), 90900 + 1500);
  assert.equal(after.north, 30000);
  assert.equal(after.east, 30000);
  assert.equal(after.south, 30000);
  assert.equal(after.west, 2400);
  assert.deepEqual(expandStandCapacities(after, 100000), { north: 30000, east: 30000, south: 30000, west: 30000 });
  assert.deepEqual(before, { north: 30000, east: 29900, south: 30000, west: 1000 });
});
