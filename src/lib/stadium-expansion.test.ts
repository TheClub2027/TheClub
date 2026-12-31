import test from "node:test";
import assert from "node:assert/strict";
import { estimateMatchdayGate, type Club, type Stadium } from "./game";
import { defaultStandDesigns, getPlannedStandRows } from "./stadium-designs";
import { getStadiumSiteDimensions } from "./stadium-facilities";
import { allocateGroundTarget } from "./stadium-design-impact";
import { getStadiumEntryPlan } from "./stadium-entry";

test("expansion increases available places while demand remains tied to the club", () => {
  const corners = { northWest: false, northEast: false, southWest: false, southEast: false };
  const stadium = { name: "Test Ground", capacity: 3000, tiers: 1, corners: false, seats: true,
    standing: false, roof: "Open sky", standDesigns: defaultStandDesigns("Garden bowl"),
    siteRoadLevel: 5, securityLevel: 5, concourseLevel: 5, drainage: 70 } as Stadium;
  const club = { id: "test", country: "England", reputation: 90, supporterConfidence: 80, stadium } as Club;
  const small = estimateMatchdayGate(club);
  const expanded = { ...stadium, capacity: 80000, tiers: 4, standTiers: { north: 4, east: 4, south: 4, west: 4 },
    standCapacities: allocateGroundTarget(80000, corners) };
  const large = estimateMatchdayGate({ ...club, stadium: expanded });
  assert.equal(small.attendance, 3000);
  assert.ok(large.attendance > small.attendance);
  assert.ok(large.attendance <= expanded.capacity);
  assert.equal(getStadiumEntryPlan(expanded).totalSeats, 80000);
  const lowerDemand = estimateMatchdayGate({ ...club, reputation: 35, stadium: expanded });
  assert.ok(lowerDemand.attendance < large.attendance);
});

test("larger planned stands have deeper seating banks and matching site bounds", () => {
  const designs = defaultStandDesigns("Garden bowl");
  const tiers = { north: 4, east: 4, south: 4, west: 4 };
  const sizes = { north: 20000, east: 20000, south: 20000, west: 20000 };
  assert.ok(getPlannedStandRows(designs.north, 13, "north", 80000, 4, 20000) > 13);
  const bounds = getStadiumSiteDimensions(80000, tiers, designs, sizes);
  const legacy = getStadiumSiteDimensions(80000, tiers, designs);
  assert.ok(bounds.x >= legacy.x || bounds.z >= legacy.z);
});

test("ticket prices reduce underlying demand before a sold-out ground reaches its limit", () => {
  const stadium = { name: "Demand Ground", capacity: 10000, tiers: 1, seats: true, standing: false,
    roof: "Open sky", standDesigns: defaultStandDesigns("Garden bowl") } as Stadium;
  const club = { id: "demand", country: "England", reputation: 40, supporterConfidence: 80, stadium,
    supporterGroups: [{ id: "regulars", name: "Regulars", followers: 50000, loyalty: 90,
      priceSensitivity: 90, matchdayTurnout: .9, averageAge: 40 }] } as Club;
  const standard = estimateMatchdayGate({ ...club, ticketPrice: 17 });
  const expensive = estimateMatchdayGate({ ...club, ticketPrice: 30 });
  assert.equal(standard.attendance, stadium.capacity);
  assert.equal(expensive.attendance, stadium.capacity);
  assert.equal(expensive.gate, 300000);
  const scarce = { ...club, supporterGroups: [{ ...club.supporterGroups![0], followers: 16000 }] };
  assert.ok(estimateMatchdayGate({ ...scarce, ticketPrice: 30 }).attendance
    < estimateMatchdayGate({ ...scarce, ticketPrice: 17 }).attendance);
});
