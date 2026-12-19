import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getTransferDemand, negotiateTransferOffer } from "./game";

test("expired contracts can receive a fee-free offer even if the former club is still recorded", () => {
  const career = createCareer("Expired contract QA", "WPR");
  const player = career.players.find(p => p.clubId !== career.clubId && p.clubId && p.age >= 23 && !p.retired)!;
  player.contractYears = 0;
  const demand = getTransferDemand(career, player.id, "pre-contract");
  assert.ok(demand);
  assert.equal(demand.fee, 0);
  const result = negotiateTransferOffer(career, player.id, { fee: 0, weeklyWage: demand.weeklyWage * 2, years: 3,
    squadRole: demand.squadRole, signingBonus: 0, agentFee: demand.agentFee }, "pre-contract");
  assert.notEqual(result.message, "Contract terms are available in the final season or after expiry. No transfer fee is payable.");
  assert.ok(["accepted", "countered", "rejected"].includes(result.status));
});
