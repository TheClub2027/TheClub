import test from "node:test";
import assert from "node:assert/strict";
import { getStadiumArchitecturePlan, getStadiumFamilyPlan, identifyStadiumFamily, SIGNATURE_ROOFS, STADIUM_FAMILIES, STADIUM_FAMILY_DESCRIPTIONS } from "./stadium-architecture-plan";
import { getStandDesign, getStandMaxTiers, type StandSide } from "./stadium-designs";
import { getMainStadiumStand } from "./stadium-main-stand";

test("architectural plans coordinate roofs, decks and corners within capacity limits", () => {
  const sides: StandSide[] = ["north", "east", "south", "west"];
  const seen = new Set<string>();
  const combinations = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const plan = getStadiumArchitecturePlan(`club-${i}`, "major", 4)!;
    assert.deepEqual(plan, getStadiumArchitecturePlan(`club-${i}`, "major", 4));
    seen.add(plan.name);
    combinations.add(JSON.stringify(plan.designs));
    assert.equal(new Set(Object.values(plan.designs)).size, 4);
    for (const side of sides) {
      assert.ok(plan.tiers[side] <= getStandMaxTiers(plan.designs[side]));
      assert.equal(plan.roofs[side], SIGNATURE_ROOFS[plan.name]?.[side] ?? getStandDesign(plan.designs[side]).roof);
      assert.ok(getStadiumArchitecturePlan(`club-${i}`, "major", 1)!.tiers[side] <= 1);
    }
    assert.equal(plan.roof, plan.roofs[getMainStadiumStand(plan.tiers)]);
  }
  assert.equal(seen.size, STADIUM_FAMILIES.length);
  assert.ok(combinations.size > 60);
  assert.equal(getStadiumArchitecturePlan("local", "local", 2), null);
  assert.equal(getStadiumArchitecturePlan("local", "community", 1), null);
});

test("every redevelopment blueprint is selectable and respects tier limits", () => {
  for (const family of STADIUM_FAMILIES) {
    const plan = getStadiumFamilyPlan("existing-club", family.name)!;
    assert.equal(plan.name, family.name);
    assert.equal(identifyStadiumFamily("existing-club", plan.designs, plan.architecture), family.name);
    assert.ok(STADIUM_FAMILY_DESCRIPTIONS[family.name]);
    assert.deepEqual(plan, getStadiumFamilyPlan("existing-club", family.name));
    const compact = getStadiumFamilyPlan("existing-club", family.name, 1)!;
    for (const side of ["north", "east", "south", "west"] as const) {
      assert.equal(compact.tiers[side], 1);
      assert.ok(plan.tiers[side] <= getStandMaxTiers(plan.designs[side]));
      assert.equal(plan.roofs[side], SIGNATURE_ROOFS[family.name]?.[side] ?? getStandDesign(plan.designs[side]).roof);
    }
  }
  assert.equal(getStadiumFamilyPlan("club", "unknown"), null);
});

test("inspired blueprints retain their defining architecture across clubs", () => {
  const signatures = [
    ["Mediterranean tiered bowl", "north", "mediterranean-terraces"],
    ["Silver retractable arena", "east", "retractable-shell"],
    ["Wave roof amphitheatre", "east", "cable-ring-canopy"],
    ["Historic expanded theatre", "north", "urban-grandstand"],
    ["Elliptical steel canopy", "north", "twin-span-girder"],
    ["Brick urban enclosure", "west", "urban-brick-end"],
    ["North London single-tier arena", "east", "terrace-wall"],
    ["Industrial standing wall", "east", "continental-wall"],
    ["Four-stand urban ground", "east", "kop-terrace"],
  ] as const;
  for (const [family, side, design] of signatures) for (let index = 0; index < 20; index++) {
    const plan = getStadiumFamilyPlan(`club-${index}`, family)!;
    assert.equal(plan.designs[side], design);
    if (design === "retractable-shell") assert.equal(plan.roofs[side], "Retractable roof");
  }
});
