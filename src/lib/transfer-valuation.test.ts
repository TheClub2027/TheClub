import test from "node:test";
import assert from "node:assert/strict";
import { calculatePlayerMarketValue } from "./player-economy";
import { estimateTransferValue, guaranteedOfferValue, sellerReservationPrice } from "./transfer-valuation";

const player = { id: "p1", age: 24, overall: 75, potential: 82, value: 50_000_000, position: "Forward", contractYears: 4, contractRole: "Star" };
const seller = { reputation: 75, balance: 10_000_000, debt: 0, targetPosition: 3, squadDepth: 4, betterReplacements: 0, leagueTier: 2 };

test("age valuation declines smoothly for older players", () => {
  assert.ok(calculatePlayerMarketValue(80, 85, 20) > calculatePlayerMarketValue(80, 85, 35));
  assert.ok(calculatePlayerMarketValue(80, 85, 24) > calculatePlayerMarketValue(80, 85, 25));
});
test("ability bands remain increasing across former price cliffs", () => {
  for (const rating of [40, 60, 70, 80, 90]) {
    const before = calculatePlayerMarketValue(rating - 1, rating - 1, 25);
    const at = calculatePlayerMarketValue(rating, rating, 25);
    assert.ok(at > before && at / before < 4, `smooth boundary at ${rating}`);
  }
});
test("form, injury, minutes and expiry affect public estimates", () => {
  const good = { ...player, seasonStats: { appearances: 20, minutes: 1800, goals: 18, assists: 6, cleanSheets: 0 } };
  assert.ok(estimateTransferValue(good, seller) > estimateTransferValue(player, seller));
  assert.ok(estimateTransferValue({ ...good, injuryWeeksRemaining: 12 }, seller) < estimateTransferValue(good, seller));
  assert.ok(estimateTransferValue({ ...player, contractYears: 1 }, seller) < estimateTransferValue(player, seller));
  assert.ok(estimateTransferValue(player, { ...seller, marketInterest: 4 }) > estimateTransferValue(player, seller));
});
test("seller prices vary with importance, replacement depth and financial need", () => {
  const price = sellerReservationPrice(player, seller);
  assert.ok(price > estimateTransferValue(player, seller));
  assert.ok(sellerReservationPrice(player, { ...seller, balance: 100, betterReplacements: 4 }) < price);
  assert.ok(guaranteedOfferValue(10_000_000, 25, 6) < guaranteedOfferValue(10_000_000));
});
test("editor override changes the private reservation without changing the public estimate", () => {
  const edited = { ...player, editorSellingPrice: 75_000_000 };
  assert.equal(sellerReservationPrice(edited, seller), 75_000_000);
  assert.equal(estimateTransferValue(edited, seller), estimateTransferValue(player, seller));
  assert.equal(sellerReservationPrice({ ...edited, editorSellingPrice: undefined }, seller), sellerReservationPrice(player, seller));
});
