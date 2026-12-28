import test from "node:test";
import assert from "node:assert/strict";
import { createOwnershipCareer, getOwnerSponsorOffers, negotiateOwnerSponsor, approveOwnerSponsor, getOwnerGroundInvestment, fundOwnerGroundInvestment, setOwnerTicketPrice, getOwnerLeadershipReview, getOwnerReserve } from "./game";

test("commercial terms, ground works and supporter decisions stay with the selected club", () => {
  let career = createOwnershipCareer("Portfolio Test", "WPR");
  const id = career.clubId;
  const club = career.clubs.find(c => c.id === id)!;
  club.balance = getOwnerReserve(career, id, 3) + 100000000;
  const offer = getOwnerSponsorOffers(career, id)[0];
  const rejected = negotiateOwnerSponsor(career, id, offer.id, offer.annual * 2, 3);
  assert.equal(rejected.ownershipCareer!.sponsorNegotiations![offer.id].status, "Declined");
  assert.equal(approveOwnerSponsor(rejected, id, offer.id), rejected);
  career = negotiateOwnerSponsor(career, id, offer.id, Math.round(offer.annual * 1.05), 3);
  career = approveOwnerSponsor(career, id, offer.id);
  assert.equal(career.clubs.find(c => c.id === id)!.sponsorContracts!.find(c => c.id === offer.id)!.yearsRemaining, 3);
  const quote = getOwnerGroundInvestment(career, id, "Pitch renewal")!;
  const before = career.clubs.find(c => c.id === id)!.balance;
  career = fundOwnerGroundInvestment(career, id, "Pitch renewal");
  const funded = career.clubs.find(c => c.id === id)!;
  const deposit = Math.round(quote.cost * 0.3);
  assert.equal(funded.balance, before - deposit);
  assert.deepEqual(funded.stadium.project?.finance, { paid: deposit, total: quote.cost });
  assert.equal(fundOwnerGroundInvestment(career, id, "Seating expansion"), career);
  career = setOwnerTicketPrice(career, id, 55);
  assert.equal(career.clubs.find(c => c.id === id)!.ticketPrice, 55);
  assert.equal(getOwnerLeadershipReview(career, id)!.played, 0);
  assert.equal(getOwnerLeadershipReview(career, career.clubs.find(c => c.id !== id)!.id), null);
});
