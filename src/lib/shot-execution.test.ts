import test from "node:test";
import assert from "node:assert/strict";
import { getCreatedChanceXg, getLocatedShotXg, getShotLocationXgMultiplier, getShotConversionChance, getPlacedShotConversionChance } from "./shot-execution";
import { goalMouthTargetY } from "./match-specialist-evidence";

test("placement increases conversion at the corners while preserving the mean", () => {
  const base = .2;
  assert.ok(getPlacedShotConversionChance(base, 55) > getPlacedShotConversionChance(base, 50));
  assert.ok(Math.abs(getPlacedShotConversionChance(base, 45) - getPlacedShotConversionChance(base, 55)) < 1e-10);
  const average = Array.from({ length: 1000 }, (_, i) => getPlacedShotConversionChance(base, goalMouthTargetY((i + .5) / 1000)))
    .reduce((a, b) => a + b, 0) / 1000;
  assert.ok(Math.abs(average - base) < 1e-8);
  assert.equal(getPlacedShotConversionChance(0, 55), 0);
});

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

test("shot quality reflects distance, angle and defensive pressure in both directions", () => {
  const central = getShotLocationXgMultiplier(85, 32, 1);
  assert.ok(central > getShotLocationXgMultiplier(85, 4, 1));
  assert.ok(central > getShotLocationXgMultiplier(55, 32, 1));
  assert.equal(central, getShotLocationXgMultiplier(15, 32, -1));
  assert.ok(getLocatedShotXg(.2, 85, 32, 1, 1) < getLocatedShotXg(.2, 85, 32, 1, 20));
  assert.ok(getLocatedShotXg(1, 99, 32, 1, 20) <= .9);
  assert.equal(getLocatedShotXg(0, 85, 32, 1, 20), 0);
});
