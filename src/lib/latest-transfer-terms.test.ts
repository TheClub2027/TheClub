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
  career.incomingTransferOffers = [{ id: "test-bid", playerId: player.id, bidderClubId: buyer.id, fee: 100000, date, expiresDate: date, season: career.season, round: career.round, status: "Pending" }];
  const invalid = negotiateIncomingTransferBid(career, "test-bid", { fee: 100000, sellOnPercent: 51, milestoneAppearances: 10, milestoneFee: 10000 });
  assert.equal(invalid.career, career);
  const negotiated = negotiateIncomingTransferBid(career, "test-bid", { fee: 110000, sellOnPercent: 10, milestoneAppearances: 20, milestoneFee: 10000 });
  assert.equal(negotiated.accepted, true);
  assert.equal(negotiated.career.incomingTransferOffers![0].status, "Pending");
  const completed = resolveClubTransferBid(negotiated.career, "test-bid", "Accept");
  assert.equal(completed.players.find(p => p.id === player.id)?.clubId, buyer.id);
  assert.equal(completed.transferContingencies?.[0].sellOnPercent, 10);
  assert.equal(completed.transferContingencies?.[0].milestoneFee, 10000);
  assert.equal(resolveClubTransferBid(negotiated.career, "test-bid", "Reject").players.find(p => p.id === player.id)?.clubId, club.id);
});
