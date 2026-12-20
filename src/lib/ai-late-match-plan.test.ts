import test from "node:test";
import assert from "node:assert/strict";
import { getAILateMatchPlan, tacticalPhasePlanForStyle } from "./game";

test("late plans reflect score, ability and time without mutating the original", () => {
  const plan = { ...tacticalPhasePlanForStyle("Possession") };
  assert.deepEqual(getAILateMatchPlan(plan, "Possession", -1, 50, 75), plan);
  assert.deepEqual(getAILateMatchPlan(plan, "Possession", -1, 80, 45), plan);
  assert.deepEqual(getAILateMatchPlan(plan, "Possession", 0, 80, 75), plan);
  assert.deepEqual(getAILateMatchPlan(plan, "Possession", -1, 80, 75), {
    onBall: "Direct play", transition: "Release quickly", offBall: "High press",
  });
  assert.equal(getAILateMatchPlan(plan, "Possession", 1, 80, 75).offBall, "Low block");
  assert.equal(getAILateMatchPlan(plan, "Possession", -1, 80, 60).onBall, "Play through the press");
  assert.equal(plan.onBall, "Patient build-up");
});
