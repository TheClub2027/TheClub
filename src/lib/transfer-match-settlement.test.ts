import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, playMatchday, advanceCareerDays } from "./game";

test("appearance bonuses settle at full time and cannot be paid twice", () => {
  const career = createCareer("Settlement Test", "WPR");
  const buyer = getClub(career);
  const seller = career.clubs.find(c => c.id !== buyer.id)!;
  const player = career.players.find(p => p.id === career.lineup[0])!;
  const appearances = (player.clubHistory ?? []).filter(s => s.clubId === buyer.id).reduce((n,s) => n+s.appearances, 0);
  career.transferContingencies = [{id:"test-clause", playerId:player.id, buyerClubId:buyer.id, sellerClubId:seller.id,
    agreedDate:"2026-07-01", agreedSeason:career.season, startingAppearances:appearances,
    milestoneAppearances:1, milestoneFee:25000, milestonePaid:false, sellOnPercent:0}];
  const result = playMatchday(career, 741);
  // Matchday also changes club balances through gate receipts and expenses.
  // The managed buyer's ledger isolates the transfer payment.
  assert.ok(result.finance.some(entry => entry.label === "Appearance bonus · " + player.name && entry.amount === -25000));
  assert.equal(result.transferContingencies?.some(c => c.id === "test-clause") ?? false, false);
  assert.equal(getClub(career, seller.id).balance, seller.balance);
  const later = advanceCareerDays(result, 1);
  assert.equal(later.finance.filter(entry => entry.label === "Appearance bonus · " + player.name && entry.amount === -25000).length, 1);
});
