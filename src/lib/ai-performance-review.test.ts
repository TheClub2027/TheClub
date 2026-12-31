import test from "node:test";
import assert from "node:assert/strict";
import { reviewAIExecution, type AIReviewMatch } from "./ai-performance-review";
import type { TacticalPhasePlan } from "./game";

const plan: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" };
const match = (id: string, xg: number, xga: number, possession: number, opponentPress = false): AIReviewMatch => ({ fixtureId: id, xg, xga, possession, opponentPress });

test("a manager reviews recurring press exposure even after fortunate wins", () => {
  const games = [match("1", .6, 2, 42, true), match("2", .8, 2.2, 45, true)];
  assert.equal(reviewAIExecution("manager", games.slice(0,1), games[1], plan).reason, null);
  const review = reviewAIExecution("manager", games, match("3", .7, 1.8, 44, true), plan);
  assert.equal(review.plan.onBall, "Direct play");
  assert.equal(review.plan.transition, "Release quickly");
  assert.match(review.reason!, /pressured build-up/);
  assert.equal(plan.onBall, "Patient build-up");
});

test("sterile possession and exposed pressing get different responses", () => {
  const history = [match("1", .5, .7, 62), match("2", .6, .8, 60)];
  assert.equal(reviewAIExecution("manager", history, match("3", .5, .9, 61), plan).plan.onBall, "Overload the flanks");
  const press: TacticalPhasePlan = { ...plan, onBall: "Quick combinations", offBall: "High press" };
  assert.equal(reviewAIExecution("manager", [match("1", 1, 2.5, 45), match("2", 1, 2.4, 46)], match("3", .8, 2.2, 48), press).plan.offBall, "Mid block");
});

test("review history is bounded and duplicate fixtures do not count twice", () => {
  const history = Array.from({ length: 8 }, (_, i) => match(String(i), 1.5, 1, 55));
  const review = reviewAIExecution("manager", history, history[7], plan);
  assert.equal(review.history.length, 5);
  assert.equal(review.history.filter(m => m.fixtureId === "7").length, 1);
  assert.equal(review.reason, null);
});
