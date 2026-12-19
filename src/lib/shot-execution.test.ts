import test from "node:test";
import assert from "node:assert/strict";
import { getShotConversionChance } from "./shot-execution";

test("shot conversion responds to finishing, composure, keeping and fatigue", () => {
  const baseline = getShotConversionChance(.18, 55, 55, 55, 100);
  assert.equal(baseline, .18);
  assert.ok(getShotConversionChance(.18, 80, 55, 55, 100) > baseline);
  assert.ok(getShotConversionChance(.18, 55, 80, 55, 100) > baseline);
  assert.ok(getShotConversionChance(.18, 55, 55, 80, 100) < baseline);
  assert.ok(getShotConversionChance(.18, 55, 55, 55, 50) < baseline);
  assert.equal(getShotConversionChance(0, 99, 99, 1, 100), 0);
  assert.ok(getShotConversionChance(1, 100, 100, 0, 100) <= 1);
});
