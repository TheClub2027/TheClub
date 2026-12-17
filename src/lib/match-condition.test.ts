import test from "node:test";
import assert from "node:assert/strict";
import { getMatchConditionLoad } from "./match-condition";

test("match condition reflects minutes, stamina and pressing workload", () => {
  const full = getMatchConditionLoad(90, 55, 55, 1);
  assert.equal(getMatchConditionLoad(0, 55, 55, 1), 0);
  assert.equal(getMatchConditionLoad(45, 55, 55, 1), full / 2);
  assert.ok(getMatchConditionLoad(90, 80, 55, 1) < full);
  assert.ok(getMatchConditionLoad(90, 55, 85, 1.3) > full);
  assert.equal(getMatchConditionLoad(-5, 55, 55, 1), 0);
});
