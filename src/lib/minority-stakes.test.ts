import test from "node:test";
import assert from "node:assert/strict";
import { minorityStakePrice, validMinorityPercent, minorityDividend } from "./minority-stakes";

test("minority interests are priced and distributed pro rata", () => {
  assert.equal(minorityStakePrice(10_000_000, 20), 2_120_000);
  assert.equal(validMinorityPercent(49), true);
  for (const percent of [0, 4, 50, 100, 12.5, NaN]) assert.equal(validMinorityPercent(percent), false);
  assert.equal(minorityDividend(1_000_000, 20, 10_000_000), 40_000);
  assert.equal(minorityDividend(-1, 20, 10_000_000), 0);
  assert.equal(minorityDividend(1_000_000, 20, 0), 0);
});
