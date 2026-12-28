import test from "node:test";
import assert from "node:assert/strict";
import { defaultStandFacades, defaultStandDesigns, getStandDesign, STAND_STRUCTURES, type StandDesignId } from "./stadium-designs";
import { stadiumCanopyHeight, stadiumCanopyRadius } from "./stadium-canopy";
import { getRoofStructure, roofStructureMembers } from "./stadium-roof-structure";
import { generateStandRoofs } from "./stadium-roof-plan";
import { getStadiumArchitecturePlan, STADIUM_FAMILIES } from "./stadium-architecture-plan";
import { getStadiumFamilyPlan, STADIUM_FAMILY_DESCRIPTIONS } from "./stadium-architecture-plan";
import { getRetractableRoofOwner } from "./stadium-retractable-roof";
import { getMainStadiumStand } from "./stadium-main-stand";

test("international stand families have distinct geometry and appropriate structure", () => {
  const ids = ["mediterranean-terraces", "metal-ribbon-envelope", "cable-ring-canopy", "civic-sweep", "urban-grandstand"] as const;
  const designs = ids.map(getStandDesign);
  assert.equal(new Set(designs.map(d => JSON.stringify(STAND_STRUCTURES[d.profile]))).size, ids.length);
  assert.equal(getRoofStructure("a", undefined, "north", "cable-ring", "Continuous bowl"), "tension-ring");
  assert.equal(getRoofStructure("a", undefined, "north", "urban-grandstand", "Cantilever"), "lattice");
  const base = { roof: "Cantilever" as const, halfSpan: 50, along: 17, radial: .5, baseHeight: 20 };
  assert.equal(new Set(designs.map(d => stadiumCanopyHeight({ ...base, profile: d.profile }))).size, ids.length);
  const stands = { ...defaultStandDesigns(), north: ids[0], east: ids[1], south: ids[2], west: ids[3] };
  assert.equal(defaultStandFacades(stands).east, "Ribbed metal");
  const roofs = generateStandRoofs("club", stands, { north: 1, east: 2, south: 1, west: 1 }, "Flat canopy");
  assert.equal(roofs.east, "Flat canopy");
  assert.ok(["Continuous bowl", "Open sky"].includes(roofs.north));
  const heritage: StandDesignId = ids[4];
  assert.equal(defaultStandFacades({ ...stands, west: heritage }).west, "Brick & stone");
});

test("reference-inspired blueprints retain their defining stands across clubs", () => {
  const signatures = [
    ["Mediterranean tiered bowl", "north", "mediterranean-terraces"],
    ["Silver retractable arena", "north", "metal-ribbon-envelope"],
    ["Silver retractable arena", "east", "retractable-shell"],
    ["Wave roof amphitheatre", "east", "cable-ring-canopy"],
    ["Historic expanded theatre", "north", "urban-grandstand"],
    ["Elliptical steel canopy", "north", "twin-span-girder"],
    ["Brick urban enclosure", "south", "urban-grandstand"],
    ["Supporter wall and gallery", "north", "continental-wall"],
  ] as const;
  for (const [name, side, design] of signatures) {
    assert.ok(STADIUM_FAMILY_DESCRIPTIONS[name]);
    for (const id of ["club-a", "club-b", "club-c"]) {
      const plan = getStadiumFamilyPlan(id, name)!;
      assert.equal(plan.designs[side], design);
      assert.equal(new Set(Object.values(plan.designs)).size, 4);
    }
  }
});

test("signature stands survive generation and twin-span roofs remain distinct", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 1500; i++) {
    const plan = getStadiumArchitecturePlan(`signature-${i}`, "major", 4)!;
    const family = STADIUM_FAMILIES.find(item => item.name === plan.name)!;
    seen.add(family.name);
    for (const side of family.signatureSides ?? []) assert.equal(plan.designs[side], family.designs[side]);
  }
  for (const name of ["Silver arena", "Open amphitheatre", "Twin roof span", "Asymmetric kop", "Enclosed grandstand"]) assert.ok(seen.has(name));
  const twin = getStandDesign("twin-span-girder");
  assert.equal(getRoofStructure("a", undefined, "north", twin.profile, twin.roof), "twin-span");
  assert.ok(roofStructureMembers("twin-span").length > 0);
  assert.notEqual(stadiumCanopyHeight({ profile: twin.profile, roof: twin.roof, along: 12, halfSpan: 40, radial: .5, baseHeight: 20 }),
    stadiumCanopyHeight({ profile: "truss", roof: twin.roof, along: 12, halfSpan: 40, radial: .5, baseHeight: 20 }));
});

test("single-tier supporter walls sit behind the goal, opposite the main gallery", () => {
  for (const name of ["North London single-tier arena", "Industrial standing wall"]) {
    for (const club of ["club-a", "club-b", "club-c"]) {
      const plan = getStadiumFamilyPlan(club, name)!;
      assert.equal(getStandDesign(plan.designs.east).profile, "giant-end");
      assert.equal(plan.tiers.east, 1);
      assert.ok(plan.tiers.west >= 1);
      assert.equal(plan.roofs.east, getStandDesign(plan.designs.east).roof);
    }
  }
  const anfield = getStadiumFamilyPlan("club-a", "Four-stand urban ground")!;
  assert.equal(anfield.designs.east, "kop-terrace");
  assert.equal(anfield.corners.northEast, false);
  assert.equal(anfield.designs.south, "executive-gallery");
});

test("reference blueprints preserve whole-ground roof systems", () => {
  const silver = getStadiumFamilyPlan("club-a", "Silver retractable arena")!;
  assert.equal(getRetractableRoofOwner(silver.roofs), "east");
  assert.equal(Object.values(silver.roofs).filter(roof => roof === "Retractable roof").length, 1);
  assert.equal(silver.roofs.north, "Cantilever");
  const arsenal = getStadiumFamilyPlan("club-b", "Elliptical steel canopy")!;
  assert.ok(Object.values(arsenal.roofs).every(roof => roof === "Lattice roof"));
  assert.equal(getRoofStructure("club-b", arsenal.architecture, "south", "glass", arsenal.roofs.south), "lattice");
  const atletico = getStadiumFamilyPlan("club-c", "Wave roof amphitheatre")!;
  assert.equal(atletico.roofs.north, "Wave canopy");
  assert.equal(getRoofStructure("club-c", atletico.architecture, "east", "cable-ring", atletico.roofs.east), "tension-ring");
  for (const name of ["Mediterranean tiered bowl", "Historic expanded theatre", "Brick urban enclosure", "Four-stand urban ground"]) {
    const plan = getStadiumFamilyPlan("club-a", name)!;
    assert.equal(getRetractableRoofOwner(plan.roofs), null);
    assert.equal(plan.roof, plan.roofs[getMainStadiumStand(plan.tiers)]);
  }
});

test("curved canopies bow between their joints without moving corner connections", () => {
  const bounds = { min: -50, max: 70 };
  for (const radial of [0, .3, 1]) {
    const straight = stadiumCanopyRadius("cantilever", 10, bounds, 40, 65, radial);
    assert.equal(stadiumCanopyRadius("cable-ring", bounds.min, bounds, 40, 65, radial), straight);
    assert.equal(stadiumCanopyRadius("cable-ring", bounds.max, bounds, 40, 65, radial), straight);
    assert.ok(stadiumCanopyRadius("cable-ring", 10, bounds, 40, 65, radial) > straight);
  }
});
