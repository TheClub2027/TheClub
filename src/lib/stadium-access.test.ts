import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { getCampusAccessPlan, routeCampusPath } from "./stadium-access";
import { defaultFacilityPlan, getStadiumLandParcel, getStadiumSiteDimensions } from "./stadium-facilities";
import { defaultStandDesigns } from "./stadium-designs";

test("walkways detour around a building and reject blocked endpoints", () => {
  const bounds = { left: -20, right: 20, top: -20, bottom: 20 };
  const obstacle = { left: -4, right: 4, top: -8, bottom: 8 };
  const path = routeCampusPath({x:-15,z:0}, {x:15,z:0}, [obstacle], bounds)!;
  assert.ok(path.length >= 4);
  for (let i = 1; i < path.length; i++) {
    const a = path[i-1], b = path[i];
    assert.ok(a.x === b.x || a.z === b.z);
    if (a.x === b.x && a.x > -4 && a.x < 4) assert.ok(Math.max(a.z,b.z) <= -8 || Math.min(a.z,b.z) >= 8);
    if (a.z === b.z && a.z > -8 && a.z < 8) assert.ok(Math.max(a.x,b.x) <= -4 || Math.min(a.x,b.x) >= 4);
  }
  assert.equal(routeCampusPath({x:0,z:0}, {x:15,z:0}, [obstacle], bounds), null);
});

test("purchased plots connect at their entrance and unowned plots are flagged", () => {
  const designs = defaultStandDesigns("Garden bowl");
  const tiers = { north: 1, east: 1, south: 1, west: 1 };
  const dimensions = getStadiumSiteDimensions(20000, tiers, designs);
  const parcel = getStadiumLandParcel(dimensions.x, dimensions.z, "east");
  const plan = defaultFacilityPlan();
  plan.medicalCentre.position = {x: parcel.centerX, z: parcel.centerZ};
  const ground = { name:"Test", capacity:20000, tiers:1, standTiers:tiers, standDesigns:designs,
    facilityPlan:plan, medicalCentreLevel:1, acquiredLand:["east"] } as Stadium;
  const result = getCampusAccessPlan(ground);
  assert.equal(result.connected, 1);
  assert.ok(result.sites[0].path!.every(p => p.x >= parcel.centerX - parcel.width / 2));
  const unowned = getCampusAccessPlan({ ...ground, acquiredLand: [] });
  assert.equal(unowned.connected, 0);
  assert.equal(unowned.sites[0].owned, false);
});

test("multiple facilities have routes around other footprints", () => {
  const designs = defaultStandDesigns("Garden bowl");
  const tiers = { north: 1, east: 1, south: 1, west: 1 };
  const {x,z} = getStadiumSiteDimensions(20000, tiers, designs);
  const plan = defaultFacilityPlan();
  plan.superstore.position = {x: x+43,z:-15};
  plan.medicalCentre.position = {x: x+43,z:20};
  const ground = {name:"Test",capacity:20000,tiers:1,standTiers:tiers,standDesigns:designs,
    facilityPlan:plan,superstoreLevel:1,medicalCentreLevel:1} as Stadium;
  const result = getCampusAccessPlan(ground);
  assert.equal(result.connected, 2);
  assert.ok(result.sites.every(s => s.length !== null && s.length > 0));
});
