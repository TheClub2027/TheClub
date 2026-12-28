import test from "node:test";
import assert from "node:assert/strict";
import { ageingAttributeOffsets, annualAgeingLoss, academyAgeGroup, academyDevelopmentAssessment, academyLegacyRecord, academyPotential, shouldPromoteDevelopmentPlayer, shouldReleaseDevelopmentPlayer, youthGrowthResponse, youthMentoringResponse } from "./youth-development";

test("ageing varies by position and preserves technical experience", () => {
  const ids = Array.from({ length: 500 }, (_, i) => "veteran-" + i);
  assert.ok(ids.every(id => annualAgeingLoss(id, 29, "GK", 4) === 0));
  assert.ok(ids.every(id => annualAgeingLoss(id, 31, "DEF", 4) === 0));
  assert.ok(ids.some(id => annualAgeingLoss(id, 30, "FWD", 4) > 0));
  assert.ok(ids.every(id => annualAgeingLoss(id, 36, "MID", 4, 80, 90) >= annualAgeingLoss(id, 36, "MID", 4, 0, 40)));
  assert.ok(ids.every(id => annualAgeingLoss(id, 40, "GK", 4, 90, 60) <= 3));
  assert.deepEqual(ageingAttributeOffsets("GK", 1).handling, 1);
  assert.equal(ageingAttributeOffsets("FWD", 2).pace, -2);
  assert.equal(ageingAttributeOffsets("MID", 0).pace, undefined);
});

test("homegrown honours require recorded origin and count only senior spells at that club", () => {
  const pathway = [{ clubId: "home", age: 12 }, { clubId: "other", age: 19 }];
  const spells = [
    { clubId: "home", squadLevel: "First team", appearances: 100, goals: 30 },
    { clubId: "home", squadLevel: "First team", appearances: 55, goals: 20 },
    { clubId: "home", squadLevel: "Reserves", appearances: 40, goals: 20 },
    { clubId: "other", squadLevel: "First team", appearances: 90, goals: 60 },
  ];
  assert.deepEqual(academyLegacyRecord("home", pathway, spells), { appearances: 155, goals: 50, legend: true });
  assert.equal(academyLegacyRecord("other", pathway, spells), null);
  assert.equal(academyLegacyRecord("home", [{ age: 12 }], spells), null);
  assert.equal(academyLegacyRecord("home", pathway, spells.slice(2)), null);
});

test("academy intake has reproducible low ceilings and rare breakthroughs", () => {
  const ceilings = Array.from({ length: 2000 }, (_, index) => academyPotential("academy-" + index, 40, 28));
  assert.ok(ceilings.every(value => value >= 40 && value <= 99));
  assert.ok(ceilings.filter(value => value < 60).length > 250);
  assert.ok(ceilings.filter(value => value >= 90).length < 5);
  assert.equal(academyPotential("academy-42", 40, 28), ceilings[42]);
  assert.ok(academyPotential("academy-42", 40, 28, 4) >= ceilings[42]);
});

test("academy groups cover the full pathway and younger players receive stable development assessments", () => {
  assert.equal(academyAgeGroup(5), "Under 6s");
  assert.equal(academyAgeGroup(12), "Under 13s");
  assert.equal(academyAgeGroup(15), "Under 16s");
  assert.equal(academyAgeGroup(17), "Under 18s");
  assert.equal(academyAgeGroup(19), "Under 21s");
  assert.equal(academyAgeGroup(22), "Reserves");
  assert.equal(academyAgeGroup(18, true), "First team");
  assert.deepEqual(academyDevelopmentAssessment("young", 8, 35), academyDevelopmentAssessment("young", 8, 35));
  assert.equal(academyDevelopmentAssessment("young", 8, 35).phase, "Foundation");
});

test("senior opportunities and release reviews depend on readiness and squad context", () => {
  const ids = Array.from({ length: 500 }, (_, index) => "prospect-" + index);
  assert.ok(ids.some(id => shouldPromoteDevelopmentPlayer(id, 19, 65, 82, 64, 21, 3)));
  assert.ok(ids.every(id => !shouldPromoteDevelopmentPlayer(id, 19, 65, 82, 64, 26, 3)));
  assert.ok(ids.every(id => !shouldPromoteDevelopmentPlayer(id, 17, 65, 82, 64, 21, 3)));
  assert.ok(ids.some(id => shouldReleaseDevelopmentPlayer(id, 22, 48, 52, 0, 75, 3)));
  assert.ok(ids.filter(id => shouldReleaseDevelopmentPlayer(id, 22, 48, 52, 10, 75, 3)).length
    < ids.filter(id => shouldReleaseDevelopmentPlayer(id, 22, 48, 52, 0, 75, 3)).length);
});

test("growth responds to opportunity, health, professionalism and individual variation", () => {
  const baseline = youthGrowthResponse("player-1", 19, 0, 0, 60);
  assert.ok(youthGrowthResponse("player-1", 19, 16, 0, 60) > baseline);
  assert.ok(youthGrowthResponse("player-1", 19, 0, 8, 60) < baseline);
  assert.ok(youthGrowthResponse("player-1", 19, 0, 0, 90) > baseline);
  assert.notEqual(youthGrowthResponse("player-2", 19, 0, 0, 60), baseline);
  assert.ok(youthMentoringResponse(80, false) > youthMentoringResponse(0, false));
  assert.ok(youthMentoringResponse(80, true) < youthMentoringResponse(80, false));
});

test("development responses stay bounded over age bands and repeated season reviews", () => {
  for (let index = 0; index < 500; index++) {
    const id = "pathway-" + index;
    const ceiling = academyPotential(id, 48, 24, 3);
    let ability = 48;
    for (let season = 1; season <= 8; season++) {
      const age = 16 + season;
      const healthy = youthGrowthResponse(id, age, 16, 0, 80);
      const injured = youthGrowthResponse(id, age, 0, 10, 80);
      assert.ok(Number.isFinite(healthy) && healthy > 0 && healthy < 2);
      assert.ok(injured <= healthy);
      ability = Math.min(ceiling, ability + healthy);
      assert.ok(ability >= 48 && ability <= ceiling);
      assert.equal(shouldPromoteDevelopmentPlayer(id, age, ability, ceiling, 65, 26, season), false);
      if (age > 23) assert.equal(shouldReleaseDevelopmentPlayer(id, age, ability, ceiling, 0, 70, season), false);
    }
  }
});
