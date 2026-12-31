import assert from "node:assert/strict";
import test from "node:test";
import { getMatchPassageOpportunityShare, getMatchWindowOpportunityWeight } from "./match-opportunity-budget";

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

test("uneven and single-minute playback steps conserve the attacking budget", () => {
  for (const interval of [1, 2, 3, 5, 15]) {
    const windows = interval === 1 ? [1] : [Math.floor(interval / 2), Math.ceil(interval / 2)];
    const total = windows.reduce((sum, minutes) => sum + getMatchWindowOpportunityWeight(minutes, interval), 0);
    assert.ok(Math.abs(total - windows.length) < 1e-9);
    assert.ok(Math.abs(total / windows.length - 1) < 1e-9);
  }
  assert.equal(getMatchWindowOpportunityWeight(0, 5), 0);
  assert.equal(getMatchWindowOpportunityWeight(1, Number.NaN), 0);
  assert.ok(getMatchWindowOpportunityWeight(3, 5) > getMatchWindowOpportunityWeight(2, 5));
});
