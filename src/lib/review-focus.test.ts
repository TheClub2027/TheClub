import test from "node:test";
import assert from "node:assert/strict";
import { tacticalPhasePlanForStyle, type Career } from "./game";
import { applyReviewFocus } from "./season-planning";

test("review recommendations replace stale phase instructions with the selected style", () => {
  const career = { tacticalPhasePlan: tacticalPhasePlanForStyle("Possession"), style: "Possession" } as Career;
  for (const style of ["Possession", "High press", "Counter attack"] as const) {
    const updated = applyReviewFocus(career, style);
    assert.equal(updated.style, style);
    assert.deepEqual(updated.tacticalPhasePlan, tacticalPhasePlanForStyle(style));
  }
  assert.deepEqual(career.tacticalPhasePlan, tacticalPhasePlanForStyle("Possession"));
});
