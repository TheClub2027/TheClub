import test from "node:test";
import assert from "node:assert/strict";
import { estimateMainStandRoofCoverage, getPitchInspection } from "./stadium-inspection";
import type { StandDesigns, StandRoofs, StandTiers } from "./game";

const tiers: StandTiers = { north: 1, east: 1, south: 1, west: 1 };
const designs: StandDesigns = { north: "compact-terrace", east: "compact-terrace", south: "compact-terrace", west: "compact-terrace" };
const open: StandRoofs = { north: "Open sky", east: "Open sky", south: "Open sky", west: "Open sky" };

test("roof estimates account for stand size and exclude absent stands", () => {
  assert.equal(estimateMainStandRoofCoverage(tiers, designs, open), 0);
  const roofed = { ...open, north: "Cantilever" as const };
  const result = estimateMainStandRoofCoverage(tiers, designs, roofed);
  assert.ok(result > 25 && result < 35);
  assert.equal(estimateMainStandRoofCoverage({ north: 1, east: 0, south: 0, west: 0 }, designs, roofed), 100);
  assert.equal(estimateMainStandRoofCoverage({ north: 0, east: 0, south: 0, west: 0 }, designs, roofed), 0);
});

test("pitch inspection distinguishes condition, drainage and heating", () => {
  assert.equal(getPitchInspection(40, 30, false).priority, "Review the playing surface");
  assert.equal(getPitchInspection(90, 40, true).priority, "Review drainage capacity");
  assert.equal(getPitchInspection(90, 85, true).heating, "Installed");
  assert.equal(getPitchInspection(70, 60, false).condition, "Good");
});
