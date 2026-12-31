import test from "node:test";
import assert from "node:assert/strict";
import { validTransferBonuses, transferBonusEarned } from "./transfer-performance-clauses";
test("performance clauses validate thresholds and pay only at the milestone", () => {
  const clause = {trigger:"Goals" as const, threshold:15, amount:10000};
  const evidence = {goals:14,assists:3,leagueTitles:0,cupWins:0,teamSelections:0};
  assert.ok(validTransferBonuses([clause]));
  assert.equal(validTransferBonuses([{...clause,threshold:0}]),false);
  assert.equal(validTransferBonuses([{...clause,amount:-1}]),false);
  assert.equal(transferBonusEarned(clause,evidence),false);
  assert.equal(transferBonusEarned(clause,{...evidence,goals:15}),true);
  assert.equal(transferBonusEarned({trigger:"Team of the season",amount:100}, {...evidence,teamSelections:1}),true);
});

test("new counted and honour clauses use distinct evidence and reject duplicate milestones", () => {
  const evidence = { goals: 4, assists: 2, leagueTitles: 1, cupWins: 0, teamSelections: 1,
    appearances: 20, cleanSheets: 8, internationalCaps: 3, playerAwards: 1 };
  for (const trigger of ["Appearances", "Clean sheets", "International caps"] as const) {
    assert.ok(validTransferBonuses([{ trigger, threshold: 3, amount: 100 }]));
    assert.ok(transferBonusEarned({ trigger, threshold: 3, amount: 100 }, evidence));
  }
  assert.ok(transferBonusEarned({ trigger: "Player of the season", amount: 100 }, evidence));
  assert.equal(transferBonusEarned({ trigger: "Cup win", amount: 100 }, evidence), false);
  assert.equal(validTransferBonuses([{ trigger: "Goals", threshold: 5, amount: 100 },
    { trigger: "Goals", threshold: 5, amount: 200 }]), false);
});
