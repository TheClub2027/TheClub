import test from "node:test";
import assert from "node:assert/strict";
import type { MatchEvent, TacticalPhasePlan } from "./game";
import { getLiveTacticalReviews, mergeLiveTacticalAdvice } from "./live-tactical-review";

const plan: TacticalPhasePlan = { onBall: "Direct play", transition: "Regroup", offBall: "High press" };
const input = { clubId: "home", opponentId: "away", isHome: true, minute: 75, goalDifference: -1, plan, pressing: 75, line: 65 };
const event = (id: string, clubId: string, type: MatchEvent["type"], extra: Partial<MatchEvent> = {}): MatchEvent =>
  ({ id, clubId, type, minute: 70, description: "", ...extra });

test("touchline advice requires recent evidence and preserves unrelated instructions", () => {
  const events = Array.from({ length: 6 }, (_, i) => event(String(i), "home", "pass", { passOutcome: i < 3 ? "completed" : "intercepted" }));
  const advice = getLiveTacticalReviews({ ...input, events });
  assert.equal(advice[0].title, "Make passing safer");
  assert.deepEqual(advice[0].changes.tacticalPhasePlan, { ...plan, onBall: "Patient build-up" });
  assert.equal(plan.onBall, "Direct play");
  assert.deepEqual(getLiveTacticalReviews({ ...input, minute: 20, goalDifference: 0, events }), []);
});

test("defensive and late-game suggestions respect the score and current plan", () => {
  const events = [event("a", "away", "shot", { expectedGoals: .3 }), event("b", "away", "shot", { expectedGoals: .2 }),
    ...Array.from({ length: 6 }, (_, i) => event(String(i), "away", "pass"))];
  const advice = getLiveTacticalReviews({ ...input, events });
  assert.ok(advice.some(a => a.changes.defensiveLine === 35 && a.changes.tacticalPhasePlan?.offBall === "Low block"));
  assert.ok(advice.some(a => a.changes.tacticalPhasePlan?.transition === "Release quickly"));
  assert.ok(!getLiveTacticalReviews({ ...input, goalDifference: 1, events }).some(a => a.title === "Release the ball earlier"));
});

test("press advice counts only the managed team's recorded contests", () => {
  const events = Array.from({ length: 5 }, (_, i) => event(String(i), "away", "pass", {
    defensiveContest: { clubId: "home", playerId: "p", kind: "press", won: false, x: 50, y: 50 },
  }));
  assert.equal(getLiveTacticalReviews({ ...input, events }).find(a => a.title === "Reduce the press")?.changes.pressingIntensity, 60);
  assert.ok(!getLiveTacticalReviews({ ...input, events, pressing: 40 }).some(a => a.title === "Reduce the press"));
});

test("queued advice combines independent phases without reverting prior advice", () => {
  const passing = { tacticalPhasePlan: { ...plan, onBall: "Patient build-up" as const } };
  const defending = { defensiveLine: 35, tacticalPhasePlan: { ...plan, offBall: "Low block" as const } };
  const combined = mergeLiveTacticalAdvice(passing, defending, plan);
  assert.deepEqual(combined, { defensiveLine: 35, tacticalPhasePlan: { ...plan, onBall: "Patient build-up", offBall: "Low block" } });
  assert.deepEqual(mergeLiveTacticalAdvice(combined, { pressingIntensity: 60 }, plan), { ...combined, pressingIntensity: 60 });
  assert.equal(passing.tacticalPhasePlan.offBall, plan.offBall);
});
