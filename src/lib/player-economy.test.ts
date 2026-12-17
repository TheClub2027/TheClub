import test from "node:test";
import assert from "node:assert/strict";
import { calculatePlayerMarketValue } from "./player-economy";

test("local markets offer value while elite export demand narrows the discount", () => {
  const domestic = calculatePlayerMarketValue(67, 75, 21, "England");
  const local = calculatePlayerMarketValue(67, 75, 21, "nigeria");
  assert.ok(local < domestic * .6);
  assert.equal(local, calculatePlayerMarketValue(67, 75, 21, "Nigeria"));
  const eliteRatio = calculatePlayerMarketValue(90, 94, 21, "Nigeria") / calculatePlayerMarketValue(90, 94, 21, "England");
  assert.ok(eliteRatio > local / domestic);
  assert.equal(calculatePlayerMarketValue(67, 75, 15, "Nigeria"), 0);
});
