import test from "node:test";
import assert from "node:assert/strict";
import { calculatePlayerMarketValue, playerPublicRecognition } from "./player-economy";

test("local markets offer value while elite export demand narrows the discount", () => {
  const domestic = calculatePlayerMarketValue(67, 75, 21, "England");
  const local = calculatePlayerMarketValue(67, 75, 21, "nigeria");
  assert.ok(local < domestic * .6);
  assert.equal(local, calculatePlayerMarketValue(67, 75, 21, "Nigeria"));
  const eliteRatio = calculatePlayerMarketValue(90, 94, 21, "Nigeria") / calculatePlayerMarketValue(90, 94, 21, "England");
  assert.ok(eliteRatio > local / domestic);
  assert.equal(calculatePlayerMarketValue(67, 75, 15, "Nigeria"), 0);
});

test("club visibility changes valuation without changing ability", () => {
  const obscure = calculatePlayerMarketValue(75, 84, 21, "Nigeria", 35);
  const prominent = calculatePlayerMarketValue(75, 84, 21, "England", 85);
  assert.ok(prominent > obscure * 2);
  assert.ok(calculatePlayerMarketValue(75, 84, 21, "England", 85) >
    calculatePlayerMarketValue(75, 84, 21, "England", 35));
});

test("international and senior recognition add a bounded premium", () => {
  const recognition = playerPublicRecognition({ internationalCaps: 80, careerStats: { appearances: 300, goals: 100 } });
  assert.ok(recognition > 0 && recognition <= 1);
  const baseline = calculatePlayerMarketValue(80, 85, 25, "England", 70);
  const recognised = calculatePlayerMarketValue(80, 85, 25, "England", 70, recognition);
  assert.ok(recognised > baseline && recognised <= baseline * 1.301);
});
