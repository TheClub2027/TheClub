import assert from "node:assert/strict";
import test from "node:test";
import { createCareer, createOwnershipCareer, getClub, normalizeCareer, playMatchday, purchaseStadiumLand, startStadiumProject } from "./game";
import { defaultFacilityPlan, findStadiumParcelPosition, getFacilityFootprint, getStadiumLandParcel, getStadiumSiteDimensions, campusPlotIsOwned, normalizeFacilityPlan, siteParcelAcquisitionCost, validateStadiumFacilityPlots } from "./stadium-facilities";
import { defaultStandDesigns } from "./stadium-designs";

test("land purchase is immediate, charged once and survives save normalization", () => {
  const career = createCareer("Campus QA", "WPR"); const club = getClub(career);
  club.balance = 50_000_000; club.boardTrust = 85;
  const price = siteParcelAcquisitionCost(club.stadium.siteSetting, "north", club.stadium.capacity);
  const next = purchaseStadiumLand(career, "north");
  assert.notEqual(next, career); assert.equal(getClub(next).balance, club.balance - price);
  assert.deepEqual(getClub(next).stadium.acquiredLand, ["north"]);
  assert.equal(next.finance[0].amount, -price); assert.equal(purchaseStadiumLand(next, "north"), next);
  assert.deepEqual(getClub(normalizeCareer(JSON.parse(JSON.stringify(next)))).stadium.acquiredLand, ["north"]);
  club.balance = price - 1; assert.equal(purchaseStadiumLand(career, "north"), career);
  club.balance = price; club.boardTrust = 34; assert.equal(purchaseStadiumLand(career, "north"), career);
});

test("owned parcels fit facilities, reject overlap and preserve distant coordinates", () => {
  const x = 90, z = 75, plot = getStadiumLandParcel(x, z, "east");
  const footprint = getFacilityFootprint("trainingPitches", 2, "Flagship", 25000);
  const first = findStadiumParcelPosition("east", x, z, footprint.width, footprint.depth, [], "trainingPitches")!;
  assert.ok(first); assert.equal(campusPlotIsOwned(first.x, first.z, footprint.width, footprint.depth, x, z), false);
  assert.equal(campusPlotIsOwned(first.x, first.z, footprint.width, footprint.depth, x, z, ["east"]), true);
  const site = { key: "trainingPitches" as const, ...first, ...footprint };
  const second = findStadiumParcelPosition("east", x, z, 25, 18, [site], "medicalCentre")!;
  assert.ok(second); assert.equal(validateStadiumFacilityPlots(25000, x, z, ["east"], [site, { key: "medicalCentre", ...second, width: 25, depth: 18 }]), null);
  assert.match(validateStadiumFacilityPlots(25000, x, z, ["east"], [site, { key: "medicalCentre", ...first, width: 25, depth: 18 }])!, /overlaps/);
  const plan = defaultFacilityPlan(); plan.medicalCentre.position = { x: plot.centerX, z: plot.centerZ };
  assert.deepEqual(normalizeFacilityPlan(plan).medicalCentre.position, plan.medicalCentre.position);
});

test("medical centre construction completes and is retained in saves", () => {
  const career = createCareer("Medical QA", "WPR"); const club = getClub(career); club.balance = 50_000_000; club.boardTrust = 85;
  const dimensions = getStadiumSiteDimensions(club.stadium.capacity, club.stadium.standTiers!, club.stadium.standDesigns ?? defaultStandDesigns(club.stadium.architecture, club.id));
  assert.ok(dimensions.x > 0 && dimensions.z > 0);
  const funded = startStadiumProject(career, "Medical centre", 1_250_000, 1, { medicalCentreLevel: 1 });
  assert.notEqual(funded, career); const finished = playMatchday(funded, 41882);
  assert.equal(getClub(finished).stadium.medicalCentreLevel, 1);
  assert.equal(getClub(normalizeCareer(JSON.parse(JSON.stringify(finished)))).stadium.medicalCentreLevel, 1);
});
