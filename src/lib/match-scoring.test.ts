import test from "node:test";
import assert from "node:assert/strict";
import { expectedGoalsPer90, HOME_MATCH_ADVANTAGE, sampleMatchPoisson } from "./match-scoring";
import { expectedMatchGoalsPer90, simulateGoalsFromMatchPower } from "./game";

test("live and quick scoring share bounded expected goals and seeded sampling", () => {
  for (const [attack, defence, advantage, xg] of [[50, 50, HOME_MATCH_ADVANTAGE, 0], [90, 30, 0, .3], [10, 95, 0, -.4]]) {
    assert.equal(expectedMatchGoalsPer90(attack, defence, advantage, xg), expectedGoalsPer90(attack, defence, advantage, xg));
    const draws = [.7, .6, .8, .4, .2, .9];
    let index = 0;
    const quick = simulateGoalsFromMatchPower(attack, defence, advantage, () => draws[index++ % draws.length], 45, xg);
    index = 0;
    const shared = sampleMatchPoisson(expectedGoalsPer90(attack, defence, advantage, xg) / 2, () => draws[index++ % draws.length]);
    assert.equal(quick, shared);
  }
  assert.equal(expectedGoalsPer90(-100, 100, 0), .24);
  assert.equal(expectedGoalsPer90(100, -100, 0), 3.5);
});
