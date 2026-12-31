import assert from "node:assert/strict";
import test from "node:test";
import type { MatchEvent } from "./game";
import { positionMatchEvidence } from "./position-match-evidence";
import { chanceAfterPassingError, specialistPassEvidence, goalMouthTargetY, estimatePostShotXg } from "./match-specialist-evidence";

test("on-target placement stays between the posts and rewards placement in keeper evidence", () => {
  const left = goalMouthTargetY(0), right = goalMouthTargetY(1);
  assert.equal(goalMouthTargetY(.5), 50);
  assert.ok(left > 44.5 && right < 55.5);
  assert.equal(left + right, 100);
  assert.equal(goalMouthTargetY(NaN), 50);
  assert.ok(estimatePostShotXg(.2, right) > estimatePostShotXg(.2, 50));
  for (let i = 0; i <= 100; i++) assert.ok(goalMouthTargetY(i / 100) >= left && goalMouthTargetY(i / 100) <= right);
});

function incident(overrides: Partial<MatchEvent>): MatchEvent {
  return { id: "event", minute: 12, type: "pass", clubId: "home", description: "", ...overrides };
}

test("passing errors are attributed in the direction of the team making the pass", () => {
  const pass = incident({ passOutcome: "intercepted", passStartX: 15 });
  const shot = incident({ type: "shot", clubId: "away", shotOutcome: "goal", minute: 13 });
  assert.equal(chanceAfterPassingError([pass, shot], 0, "away", 1), shot);
  assert.equal(chanceAfterPassingError([pass, shot], 0, "away", -1), undefined);
  const mirrored = { ...pass, clubId: "away", passStartX: 85 };
  const otherShot = { ...shot, clubId: "home" };
  assert.equal(chanceAfterPassingError([mirrored, otherShot], 0, "home", -1), otherShot);
  assert.equal(chanceAfterPassingError([mirrored, otherShot], 0, "home", 1), undefined);
});

test("a recovered possession or late shot breaks the error chain", () => {
  const pass = incident({ passOutcome: "loose", passStartX: 10 });
  const recovery = incident({ type: "carry", clubId: "home", minute: 13 });
  const shot = incident({ type: "shot", clubId: "away", minute: 14 });
  assert.equal(chanceAfterPassingError([pass, recovery, shot], 0, "away", 1), undefined);
  assert.equal(chanceAfterPassingError([pass, { ...shot, minute: 15 }], 0, "away", 1), undefined);
  assert.equal(chanceAfterPassingError([{ ...pass, passOutcome: "completed" }, shot], 0, "away", 1), undefined);
});

test("specialist pass classifications are symmetric across the pitch", () => {
  const right = specialistPassEvidence(20, 10, 88, 45, 1);
  const left = specialistPassEvidence(80, 10, 12, 45, -1);
  assert.deepEqual(right, left);
  assert.equal(right.cross, true);
  assert.equal(right.throughBall, true);
});
