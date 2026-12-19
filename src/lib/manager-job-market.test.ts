import test from "node:test";
import assert from "node:assert/strict";
import { assessJobFit, pressureExplanation } from "./manager-job-market";

const base = { reputation: 65, clubReputation: 65, currentClubReputation: 65,
  currentTier: 3, targetTier: 3, matches: 60, wins: 32, draws: 12,
  titles: 1, promotions: 1, dismissals: 0 };

test("job fit responds to divisional steps, results and honours", () => {
  const same = assessJobFit(base);
  const one = assessJobFit({ ...base, targetTier: 2 });
  const two = assessJobFit({ ...base, targetTier: 1 });
  const poor = assessJobFit({ ...base, wins: 8, draws: 10, titles: 0, promotions: 0, dismissals: 2 });
  assert.ok(same.score > one.score && one.score > two.score);
  assert.ok(same.score > poor.score);
  assert.equal(two.tierJump, 2);
  assert.ok(two.reasons.some(r => r.includes("two levels")));
});

test("pressure bands explain the evidence", () => {
  assert.equal(pressureExplanation(15, 2, 4, "WWW").level, "Low");
  assert.equal(pressureExplanation(50, 8, 4, "LLD").level, "Moderate");
  assert.equal(pressureExplanation(70, null, 4, "").level, "High");
  assert.equal(pressureExplanation(90, 10, 4, "LLL").level, "Critical");
  assert.match(pressureExplanation(70, 8, 4, "LLD").explanation, /position 8.*LLD/);
});
