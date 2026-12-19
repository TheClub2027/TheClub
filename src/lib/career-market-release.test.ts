import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getTransferDemand, negotiateTransferOffer } from "./game";
import { assessOfferedInterest } from "./recruitment-interest";
import { getMarketNewsDesk } from "./news-desk";

test("interest bands require progressively stronger offers and no-interest decisions are stable", () => {
  const offer = { playerId: "p1", clubId: "c1", season: 1, weeklyWage: 1000, expectedWage: 1000 };
  assert.equal(assessOfferedInterest("Interested", offer), true);
  assert.equal(assessOfferedInterest("Possible", offer), false);
  assert.equal(assessOfferedInterest("Possible", { ...offer, weeklyWage: 1100 }), true);
  assert.equal(assessOfferedInterest("Doubtful", { ...offer, weeklyWage: 1349 }), false);
  assert.equal(assessOfferedInterest("Doubtful", { ...offer, weeklyWage: 1350 }), true);
  assert.equal(assessOfferedInterest("No interest", offer), false);
  const decisions = Array.from({ length: 1000 }, (_, i) => assessOfferedInterest("No interest", { ...offer, playerId: `player-${i}`, weeklyWage: 2000 }));
  assert.ok(decisions.filter(Boolean).length > 0 && decisions.filter(Boolean).length < 30);
});

test("expired contracts use free-agent terms even when the old club remains on file", () => {
  const career = createCareer("Expiry QA", "WPR");
  const player = career.players.find(p => p.clubId && p.clubId !== career.clubId && p.age >= 23 && p.overall < 65)!;
  assert.ok(player);
  player.contractYears = 0;
  const demand = getTransferDemand(career, player.id, "pre-contract");
  assert.ok(demand);
  assert.equal(demand.fee, 0);
  const result = negotiateTransferOffer(career, player.id, { ...demand, weeklyWage: demand.weeklyWage * 2 }, "pre-contract");
  assert.notEqual(result.message, "A free agent has no selling club, so the transfer fee must be zero.");
  if (result.status === "accepted") assert.equal(result.career.players.find(p => p.id === player.id)?.clubId, career.clubId);
});

test("market headlines do not repeat clubs within an edition", () => {
  const career = createCareer("News diversity QA", "WPR");
  const stories = getMarketNewsDesk(career);
  const ids = stories.flatMap(story => story.relatedClubIds ?? []);
  assert.ok(stories.length > 1);
  assert.equal(new Set(ids).size, ids.length);
});
