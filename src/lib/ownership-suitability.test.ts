import test from "node:test";
import assert from "node:assert/strict";
import { assessOwnershipSuitability } from "./ownership-suitability";

const input = { reputation: 70, arrears: 0, fundingAvailable: 100, fundingRequired: 90, competingHolding: null, loanWithinLimit: true };

test("league suitability checks each financial and integrity condition", () => {
  assert.ok(assessOwnershipSuitability(input).every(check => check.passed));
  for (const changed of [{ reputation: 40 }, { arrears: 1 }, { fundingAvailable: 80 }, { competingHolding: "Club A" }, { loanWithinLimit: false }]) {
    const checks = assessOwnershipSuitability({ ...input, ...changed });
    assert.equal(checks.filter(check => !check.passed).length, 1);
    assert.ok(checks.find(check => !check.passed)?.detail);
  }
});
