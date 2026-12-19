import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getTransferDemand, negotiateTransferOffer, advanceCareerDays } from "./game";

test("outgoing offers validate and retain conditional clauses through settlement", () => {
  const career = createCareer("Transfer Test", "WPR");
  // Test the clause settlement with a plausible destination. Willingness is
  // covered separately by recruitment-interest tests.
  const buyer = getClub(career);
  const player = career.players.find(p => p.age >= 30 && p.clubId && p.clubId !== career.clubId
    && p.value < 500_000 && career.clubs.some(c => c.id === p.clubId && c.leagueId === buyer.leagueId))!;
  const demand = getTransferDemand(career, player.id)!;
  buyer.transferBudget = demand.fee * 3 + 100_000;
  buyer.balance = buyer.transferBudget + demand.signingBonus + (demand.agentFee ?? 0);
  assert.equal(negotiateTransferOffer(career, player.id, { ...demand, sellOnPercent: 51 }).status, "rejected");
  const result = negotiateTransferOffer(career, player.id, { ...demand, sellOnPercent: 15, milestoneAppearances: 10, milestoneFee: 50_000 });
  assert.equal(result.status, "accepted", result.message);
  const clause = result.career.transferContingencies?.find(item => item.playerId === player.id);
  assert.equal(clause?.sellOnPercent, 15);
  assert.equal(clause?.milestoneFee, 50_000);
  assert.equal(advanceCareerDays(result.career, 1).transferContingencies?.find(item => item.playerId === player.id)?.sellOnPercent, 15);
  const completed = structuredClone(result.career);
  const signed = completed.players.find(item => item.id === player.id)!;
  const spell = signed.clubHistory!.filter(item => item.clubId === buyer.id).at(-1)!;
  spell.appearances += 10;
  const seller = getClub(completed, player.clubId!);
  const before = seller.balance;
  const settled = advanceCareerDays(completed, 1);
  assert.equal(getClub(settled, seller.id).balance, before + 50_000);
  assert.equal(getClub(completed, seller.id).balance, before, "settlement preserves the previous snapshot");
  assert.equal(settled.transferContingencies?.find(item => item.playerId === player.id)?.milestonePaid, true);
});
