
import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, resolveClubTransferBid, makeManagerPromise, upgradeClubFacility } from "./game";

test("competing offers close when a player is sold and only one fee is paid", () => {
  const career = createCareer("Rival bid QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && !career.lineup.includes(p.id) && p.age >= 18)!;
  assert.ok(player);
  const buyers = career.clubs.filter(c => c.id !== career.clubId && c.country === getClub(career).country).slice(0, 2);
  assert.equal(buyers.length, 2);
  for (const buyer of buyers) { buyer.balance = 100000000; buyer.transferBudget = 100000000; }
  const date = career.calendarDate!;
  career.incomingTransferOffers = buyers.map((buyer, i) => ({ id: "qa-bid-" + i, playerId: player.id,
    bidderClubId: buyer.id, fee: 10000, date, expiresDate: "2099-12-31", season: career.season, round: career.round, status: "Pending" }));
  const before = getClub(career).balance;
  const next = resolveClubTransferBid(career, "qa-bid-0", "Accept");
  assert.notEqual(next, career);
  assert.equal(getClub(next).balance, before + 10000);
  assert.equal(next.incomingTransferOffers?.[1].status, "Expired");
  assert.equal(resolveClubTransferBid(next, "qa-bid-1", "Accept"), next);
  assert.equal(career.incomingTransferOffers[1].status, "Pending");
});

test("promises and facility investments retain dated review baselines", () => {
  const career = createCareer("Decision evidence QA", "WPR");
  const promised = makeManagerPromise(career, "League target");
  assert.equal(promised.decisionOutcomes?.at(-1)?.kind, "Manager promise");
  const funded = upgradeClubFacility(promised, "scoutLevel");
  assert.equal(funded.decisionOutcomes?.at(-1)?.kind, "Facility investment");
  assert.ok(funded.decisionOutcomes?.at(-1)?.baseline);
});
