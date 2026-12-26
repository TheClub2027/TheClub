import assert from "node:assert/strict";
import test from "node:test";
import { getMatchPassageOpportunityShare } from "./match-opportunity-budget";

test("two balanced possession windows spend one per-90 chance budget per interval", () => {
  const xgPer90 = 1.45;
  const intervalMinutes = 15;
  for (const passageCount of [6, 8]) {
    let allocated = 0;
    const share = getMatchPassageOpportunityShare(passageCount);
    for (let window = 0; window < 2; window += 1) {
      for (let passage = 0; passage < passageCount / 2; passage += 1)
        allocated += xgPer90 * intervalMinutes / 90 * share;
    }
    assert.ok(Math.abs(allocated - xgPer90 * intervalMinutes / 90) < 1e-9);
  }
});

test("chance shares remain finite for malformed or empty passage counts", () => {
  assert.equal(getMatchPassageOpportunityShare(0), 1);
  assert.equal(getMatchPassageOpportunityShare(-4), 1);
  assert.equal(getMatchPassageOpportunityShare(Number.NaN), 1);
  assert.equal(getMatchPassageOpportunityShare(4), 0.25);
});
