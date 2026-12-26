import test from "node:test";
import assert from "node:assert/strict";
import { getCreatedChanceXg, getShotConversionChance } from "./shot-execution";

test("created chances vary without inflating average xG", () => {
  const samples = Array.from({ length: 1000 }, (_, i) => getCreatedChanceXg(.12, (i + .5) / 1000));
  assert.equal(new Set(samples).size, 4);
  assert.ok(Math.abs(samples.reduce((a,b) => a+b, 0) / samples.length - .12) < 1e-10);
  assert.equal(getCreatedChanceXg(0, .99), 0);
  assert.ok(getCreatedChanceXg(1, .99) <= .9);
});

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
