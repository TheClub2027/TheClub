import test from "node:test";
import assert from "node:assert/strict";
import { appointAIManager, endAIManagerSpell, recordAIManagerResult, recordAIManagerSeason, retireAvailableAIManager, aiManagerHiringScore, assessAIManagerApproach } from "./ai-manager-careers";

const appointment = { id: "m1", name: "Morgan Reed", ability: 70, style: "Possession", clubId: "A", clubName: "A", season: 1, round: 1, wage: 1500 };
test("manager spells retain results, achievements and dismissal history across moves", () => {
  let record = appointAIManager(undefined, appointment);
  for (const result of ["win", "draw", "loss"] as const) record = recordAIManagerResult(record, result);
  record = recordAIManagerSeason(record, 1, "A", "Division", true, ["t1"], ["p1"]);
  record = recordAIManagerSeason(record, 1, "A", "Division", true, ["t1"], ["p1"]);
  record = endAIManagerSpell(record, 2, 8, "Dismissed");
  record = appointAIManager(record, { ...appointment, clubId: "B", clubName: "B", season: 3 });
  assert.equal(record.spells.length, 2);
  assert.deepEqual([record.spells[0].matches, record.spells[0].wins, record.spells[0].draws, record.spells[0].losses], [3, 1, 1, 1]);
  assert.equal(record.spells[0].promotions, 1);
  assert.equal(record.spells[0].titles.length, 1);
  assert.equal(record.spells[0].endReason, "Dismissed");
  assert.equal(record.spells[1].contractEndSeason, 6);
});

test("approaches account for ambition, results and compensation", () => {
  const input = { reputation: 75, clubReputation: 80, currentClubReputation: 65, wins: 16, matches: 25, wage: 2000, offeredWage: 2500, dismissed: 0, seed: .5 };
  assert.equal(assessAIManagerApproach(input).accepted, true);
  assert.equal(assessAIManagerApproach({ ...input, offeredWage: 1000 }).willing, false);
  assert.equal(assessAIManagerApproach({ ...input, clubReputation: 45 }).willing, false);
  assert.ok(aiManagerHiringScore(75, 15, 75, 75, true, 0) > aiManagerHiringScore(75, 15, 75, 75, false, 2));
  const employed = appointAIManager(undefined, appointment);
  assert.equal(retireAvailableAIManager(employed, 75, 5, 0).status, "Employed");
  assert.equal(retireAvailableAIManager(endAIManagerSpell(employed, 3, 1, "Dismissed"), 75, 5, 0).status, "Retired");
});

import { reviewAIManagerContract, renewAIManagerContract } from "./ai-manager-careers";

test("contract reviews renew successful managers and expire poor results only when due", () => {
  let record = appointAIManager(undefined, appointment);
  for (let i = 0; i < 20; i++) record = recordAIManagerResult(record, "win");
  const review = { season: 4, boardTrust: 85, position: 2, target: 4, clubReputation: 70, roll: .5 };
  assert.equal(reviewAIManagerContract(record, { ...review, season: 3 }).decision, "Continue");
  assert.equal(reviewAIManagerContract(record, review).decision, "Renew");
  const renewed = renewAIManagerContract(record, 4, 1700);
  assert.equal(renewed.spells[0].contractEndSeason, 7);
  assert.equal(renewed.spells[0].weeklyWage, 1700);
  assert.equal(record.spells[0].contractEndSeason, 4);
  assert.equal(reviewAIManagerContract(record, { ...review, boardTrust: 5, position: 20 }).decision, "Expire");
  assert.equal(reviewAIManagerContract(endAIManagerSpell(record, 4, 1, "Dismissed"), review).decision, "Continue");
});
