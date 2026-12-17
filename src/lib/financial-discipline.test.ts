import test from "node:test";
import assert from "node:assert/strict";
import { determineFinancialDiscipline } from "./financial-discipline";
const base = { repeatedCostBreach: true, rollingLossBreach: false, squadCostRatio: .95, squadCostLimit: .9, rollingLoss: 0, lossAllowance: 100, previousSanctions: 0 };
test("financial sanctions escalate for severe or repeated breaches", () => {
  assert.equal(determineFinancialDiscipline({ ...base, repeatedCostBreach: false }), null);
  assert.equal(determineFinancialDiscipline(base)?.pointsDeducted, 6);
  assert.equal(determineFinancialDiscipline({ ...base, squadCostRatio: 1.2 })?.pointsDeducted, 9);
  assert.equal(determineFinancialDiscipline({ ...base, previousSanctions: 1 })?.pointsDeducted, 9);
  assert.equal(determineFinancialDiscipline({ ...base, repeatedCostBreach: false, rollingLossBreach: true, rollingLoss: 160, previousSanctions: 2 })?.pointsDeducted, 12);
});
