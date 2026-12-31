import assert from "node:assert/strict";
import test from "node:test";
import { getRoofStructure, roofStructureMembers } from "./stadium-roof-structure";

test("selected stand designs use distinct structural systems", () => {
  const base = ["club", "Railway truss", "north"] as const;
  assert.equal(getRoofStructure(...base, "truss", "Lattice roof"), "lattice");
  assert.equal(getRoofStructure(...base, "heritage", "Flat canopy"), "arch");
  assert.equal(getRoofStructure(...base, "glass", "Glazed shell"), "fin");
  assert.equal(getRoofStructure(...base, "truss", "Open sky"), "open");
  assert.equal(getRoofStructure(...base, "cable-ring", "Continuous bowl"), "tension-ring");
  assert.equal(getRoofStructure(...base, "metal-shroud", "Retractable roof"), "fin");
  const ring = roofStructureMembers("tension-ring");
  assert.ok(ring.every(([a, b]) => a[2] <= .2 && b[2] <= .2));
  const systems = ["portal", "lattice", "arch", "cable", "tension-ring", "fin"] as const;
  assert.equal(new Set(systems.map(kind => JSON.stringify(roofStructureMembers(kind)))).size, systems.length);
  for (const kind of systems) for (const [a, b, thickness] of roofStructureMembers(kind)) {
    assert.ok(thickness > 0);
    for (const [, radial] of [a, b]) assert.ok(radial >= 0 && radial <= 1);
  }
  assert.deepEqual(roofStructureMembers("open"), []);
});
