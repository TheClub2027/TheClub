import test from "node:test";
import assert from "node:assert/strict";
import { supporterExpectation, type SupporterAchievement } from "./supporter-expectations";

const finish = (position: number, extra: Partial<SupporterAchievement> = {}): SupporterAchievement => ({ season: 1, position, clubs: 20, tier: 2, promoted: false, relegated: false, ...extra });

test("recent success raises expectations and promotion adjusts to the higher division", () => {
  const successful = supporterExpectation([finish(1, { promoted: true })], 20, 55, 2);
  const struggling = supporterExpectation([finish(17)], 20, 55, 2);
  assert.ok(successful < struggling);
  assert.ok(supporterExpectation([finish(1, { promoted: true })], 20, 55, 1) >= successful);
});

test("historic success remains visible after poor recent finishes", () => {
  const poor = Array.from({ length: 5 }, (_, i) => finish(15, { season: i + 2 }));
  assert.ok(supporterExpectation([finish(1), ...poor], 20, 55, 2) < supporterExpectation(poor, 20, 55, 2));
  assert.ok(supporterExpectation([], 20, 75) < supporterExpectation([], 20, 45));
});
