import test from "node:test";
import assert from "node:assert/strict";
import { stadiumCanopyHeight, stadiumFacilitiesCamera, stadiumRoofFinish } from "./stadium-canopy";
import { generateStandRoofs } from "./stadium-roof-plan";
import { defaultStandDesigns, STAND_DESIGN_OPTIONS } from "./stadium-designs";

test("aerial and pitch views face the chosen main stand", () => {
  for (const side of ["north", "east", "south", "west"] as const) {
    for (const view of ["Aerial", "Pitch"] as const) {
      const [x, y, z] = stadiumFacilitiesCamera(side, view);
      assert.ok(y > 0);
      assert.ok(side === "north" ? z < 0 : side === "south" ? z > 0 : side === "east" ? x > 0 : x < 0);
    }
  }
  assert.ok(stadiumFacilitiesCamera("south", "Aerial")[1] > stadiumFacilitiesCamera("south", "Pitch")[1]);
});

test("roof profiles have finite, distinct surfaces and bounded input", () => {
  const base = { roof: "Flat canopy" as const, along: 20, halfSpan: 50, radial: .5, baseHeight: 15 };
  const heights = STAND_DESIGN_OPTIONS.map(({ profile }) => stadiumCanopyHeight({ ...base, profile }));
  assert.ok(heights.every(Number.isFinite));
  assert.ok(new Set(heights).size >= 5);
  assert.equal(stadiumCanopyHeight({ ...base, profile: "bowl", radial: 2 }),
    stadiumCanopyHeight({ ...base, profile: "bowl", radial: 1 }));
  assert.notEqual(stadiumCanopyHeight({ ...base, profile: "asymmetric", along: -20 }),
    stadiumCanopyHeight({ ...base, profile: "asymmetric", along: 20 }));
});

test("generated roofs preserve the main specification and vary by stand design", () => {
  const designs = { ...defaultStandDesigns(), north: "open-bank-terrace" as const, east: "glass-gallery" as const };
  const tiers = { north: 1, east: 1, south: 3, west: 1 };
  const roofs = generateStandRoofs("club-a", designs, tiers, "Cantilever");
  assert.equal(roofs.south, "Cantilever");
  assert.equal(roofs.north, "Open sky");
  assert.ok(["Glazed shell", "Wave canopy"].includes(roofs.east));
  assert.deepEqual(roofs, generateStandRoofs("club-a", designs, tiers, "Cantilever"));
});

test("roof finishes distinguish construction eras and architectural families", () => {
  const old = stadiumRoofFinish("old", "Clocktower brick", "north", "Flat canopy", 1948, 32);
  const modern = stadiumRoofFinish("new", "Riverside glass", "north", "Glazed shell", 2021, 84);
  assert.notEqual(old.color, modern.color);
  assert.ok(old.roughness > modern.roughness);
  assert.deepEqual(old, stadiumRoofFinish("old", "Clocktower brick", "north", "Flat canopy", 1948, 32));
  assert.ok(old.panelOffset >= 0 && old.panelOffset < 1);
});

test("ground-specific canopy profiles vary inside the roof while preserving its edges", () => {
  const base = { profile: "cantilever" as const, roof: "Cantilever" as const, along: 13, halfSpan: 50, baseHeight: 20 };
  const a = { id: "rail-1", architecture: "Railway truss" as const, side: "north" as const };
  const b = { id: "glass-1", architecture: "Riverside glass" as const, side: "north" as const };
  for (const radial of [0, 1]) {
    const plain = stadiumCanopyHeight({ ...base, radial });
    assert.ok(Math.abs(stadiumCanopyHeight({ ...base, radial, identity: a }) - plain) < 1e-9);
  }
  assert.notEqual(stadiumCanopyHeight({ ...base, radial: .5, identity: a }), stadiumCanopyHeight({ ...base, radial: .5, identity: b }));
  assert.equal(stadiumCanopyHeight({ ...base, radial: .5, identity: a }), stadiumCanopyHeight({ ...base, radial: .5, identity: a }));
  const open = { ...base, roof: "Open sky" as const, radial: .5 };
  assert.equal(stadiumCanopyHeight({ ...open, identity: a }), stadiumCanopyHeight(open));
});
