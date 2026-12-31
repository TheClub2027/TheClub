import test from "node:test";
import assert from "node:assert/strict";
import { calculateSupporterAtmosphere, type AtmosphereInputs } from "./supporter-atmosphere";

const base: AtmosphereInputs = { occupancy: 0.65, loyalty: 60, confidence: 60, standing: false, covered: false, awayShare: 0.05, rivalry: false, stakes: 0.3, recentForm: 0 };

test("crowd, rivalry, form and stadium features affect atmosphere and home advantage", () => {
  const quiet = calculateSupporterAtmosphere(base);
  const loud = calculateSupporterAtmosphere({ ...base, occupancy: 1, loyalty: 90, confidence: 85, standing: true, covered: true, rivalry: true, stakes: 1, recentForm: 1 });
  assert.ok(loud.rating > quiet.rating);
  assert.ok(loud.homeAdvantage > quiet.homeAdvantage);
  assert.ok(calculateSupporterAtmosphere({ ...base, awayShare: 0.3 }).rating < quiet.rating);
});

test("partial roof coverage contributes proportionally to crowd acoustics", () => {
  const uncovered = calculateSupporterAtmosphere({ ...base, coveredShare: 0 });
  const partial = calculateSupporterAtmosphere({ ...base, coveredShare: .5 });
  const covered = calculateSupporterAtmosphere({ ...base, coveredShare: 1 });
  assert.equal(partial.factors.acoustics, 1.5);
  assert.ok(uncovered.factors.acoustics < partial.factors.acoustics);
  assert.ok(partial.factors.acoustics < covered.factors.acoustics);
});

test("extreme inputs cannot create an excessive home advantage", () => {
  for (const input of [base, { ...base, occupancy: 100, loyalty: 1000, confidence: 1000, rivalry: true, standing: true, covered: true, stakes: 100, recentForm: 100 },
    { ...base, occupancy: -100, loyalty: -100, confidence: -100, awayShare: 100, recentForm: -100 }]) {
    const result = calculateSupporterAtmosphere(input);
    assert.ok(result.rating >= 15 && result.rating <= 95);
    assert.ok(result.homeAdvantage >= 0.12 && result.homeAdvantage <= 0.23);
  }
});
