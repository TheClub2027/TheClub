import assert from "node:assert/strict";
import test from "node:test";
import { createCareer, getCalendarDate, getClub, negotiateIncomingTransferBid, resolveClubTransferBid } from "./game";

test("incoming bids validate terms, preserve negotiated clauses and complete the sale", () => {
  const career = createCareer("Transfer test", "WPR");
  const club = getClub(career);
  const player = career.players.find(p => p.clubId === club.id && p.age >= 18 && !career.lineup.includes(p.id))!;
  const buyer = career.clubs.find(c => c.id !== club.id && c.balance > 1000000)!;
  assert.ok(player && buyer);
  const date = getCalendarDate(career);
  buyer.transferBudget = Math.max(buyer.transferBudget, 110000);
  career.incomingTransferOffers = [{ id: "test-bid", playerId: player.id, bidderClubId: buyer.id, fee: 100000, date, expiresDate: date, season: career.season, round: career.round, status: "Pending" }];
  const invalid = negotiateIncomingTransferBid(career, "test-bid", { fee: 100000, sellOnPercent: 51, milestoneAppearances: 10, milestoneFee: 10000 });
  assert.equal(invalid.career, career);
  const negotiated = negotiateIncomingTransferBid(career, "test-bid", { fee: 110000, upfrontPercent: 50, installments: 2, performanceBonuses: [{ trigger: "Goals", threshold: 5, amount: 12000 }], sellOnPercent: 10, milestoneAppearances: 20, milestoneFee: 10000 });
  assert.equal(negotiated.accepted, true);
  assert.equal(negotiated.career.incomingTransferOffers![0].status, "Pending");
  const completed = resolveClubTransferBid(negotiated.career, "test-bid", "Accept");
  assert.equal(completed.players.find(p => p.id === player.id)?.clubId, buyer.id);
  assert.equal(completed.transferContingencies?.[0].sellOnPercent, 10);
  assert.equal(completed.transferContingencies?.[0].milestoneFee, 10000);
  assert.equal(completed.transferContingencies?.[0].performanceBonuses?.[0].amount, 12000);
  assert.equal(completed.transferInstallments?.find(p => p.id === "test-bid")?.installmentAmount, 27500);
  assert.equal(getClub(completed, club.id).balance, club.balance + 55000);
  assert.equal(resolveClubTransferBid(negotiated.career, "test-bid", "Reject").players.find(p => p.id === player.id)?.clubId, club.id);
});

test("a revised bid cannot commit more than the buying club's transfer budget", () => {
  const career = createCareer("Budget test", "WPR");
  const club = getClub(career);
  const player = career.players.find(p => p.clubId === club.id && p.age >= 18 && !career.lineup.includes(p.id))!;
  const buyer = career.clubs.find(c => c.id !== club.id && c.balance > 1000000)!;
  buyer.transferBudget = 50000;
  const date = getCalendarDate(career);
  career.incomingTransferOffers = [{ id: "budget-bid", playerId: player.id, bidderClubId: buyer.id, fee: 45000, date, expiresDate: date, season: career.season, round: career.round, status: "Pending" }];
  const terms = { fee: 60000, upfrontPercent: 50, installments: 2, sellOnPercent: 0, milestoneAppearances: 0, milestoneFee: 0 };
  assert.equal(negotiateIncomingTransferBid(career, "budget-bid", terms).accepted, false);
  career.incomingTransferOffers[0].terms = terms;
  career.incomingTransferOffers[0].fee = terms.fee;
  assert.equal(resolveClubTransferBid(career, "budget-bid", "Accept"), career);
});
