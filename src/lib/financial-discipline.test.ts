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

test("financial sanctions stay bounded as losses and repeated breaches increase", () => {
  for (const previousSanctions of [0, 1, 2, 10]) {
    let last = 0;
    for (const ratio of [.91, 1, 1.1, 1.3, 2]) {
      const sanction = determineFinancialDiscipline({ ...base, squadCostRatio: ratio, previousSanctions });
      assert.ok(sanction);
      assert.ok(sanction.pointsDeducted >= last && sanction.pointsDeducted <= 12);
      last = sanction.pointsDeducted;
    }
  }
});
