import assert from "node:assert/strict";
import test from "node:test";
import { advanceCareerDays, createCareer, getClub, normalizeCareer, startStadiumProject } from "./game";
import { getStadiumFamilyPlan } from "./stadium-architecture-plan";
import { defaultStandFacades } from "./stadium-designs";

test("a selected redevelopment survives saving, construction and handover", () => {
  const career = createCareer("Blueprint QA", "WPR");
  const club = getClub(career);
  club.balance = 100_000_000;
  club.boardTrust = 85;
  const plan = getStadiumFamilyPlan(club.id, "Twin roof span")!;
  const upgrades = {
    architecture: plan.architecture, standDesigns: plan.designs, standTiers: plan.tiers,
    standRoofs: plan.roofs, roof: plan.roof, cornerStands: plan.corners,
    standFacades: defaultStandFacades(plan.designs),
  };
  const funded = startStadiumProject(career, "Stadium redevelopment · QA", 1_000_000, 2, upgrades);
  assert.notEqual(funded, career);
  assert.deepEqual(getClub(funded).stadium.project?.upgrades.standDesigns, plan.designs);
  assert.equal(getClub(funded).stadium.architecture, club.stadium.architecture);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(funded)));
  const halfway = advanceCareerDays(restored, 7);
  assert.ok(getClub(halfway).stadium.project);
  const finished = advanceCareerDays(halfway, 7);
  const ground = getClub(finished).stadium;
  assert.equal(ground.project, null);
  assert.equal(ground.architecture, plan.architecture);
  assert.deepEqual(ground.standDesigns, plan.designs);
  assert.deepEqual(ground.standRoofs, plan.roofs);
  assert.deepEqual(ground.cornerStands, plan.corners);
  assert.deepEqual(getClub(normalizeCareer(JSON.parse(JSON.stringify(finished)))).stadium.standDesigns, plan.designs);
});
