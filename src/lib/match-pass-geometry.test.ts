import test from "node:test";
import assert from "node:assert/strict";
import { getOnsideReceiverReleaseX, getPassGeometry, isOffsideExemptRestart } from "./match-pass-geometry";

test("short passes reach the receiver in either direction", () => {
  for (const direction of [1, -1] as const) {
    const receiver = { x: 50 + direction * 6, y: 29 };
    const pass = getPassGeometry({ source: { x: 50, y: 32 }, receiver, direction, runBehind: false, pace: 60, direct: false, movingForward: false });
    assert.equal(pass.releaseX, receiver.x);
    assert.equal(pass.targetX, receiver.x);
    assert.equal(pass.targetY, receiver.y);
  }
});

test("through balls lead the run without changing the offside position at release", () => {
  for (const direction of [1, -1] as const) {
    const receiver = { x: 50 + direction * 20, y: 30 };
    const pass = getPassGeometry({ source: { x: 50, y: 32 }, receiver, direction, runBehind: true, pace: 80, direct: true, movingForward: true });
    assert.equal(pass.releaseX, receiver.x);
    assert.ok((pass.targetX - pass.releaseX) * direction > 0);
    assert.ok(Math.abs(pass.targetX - pass.releaseX) <= 10);
  }
});

test("only direct throw-ins, corners and goal kicks are offside exempt", () => {
  for (const restart of ["throw-in", "corner", "goal-kick"]) assert.equal(isOffsideExemptRestart(restart), true);
  for (const action of ["pass", "carry", "free-kick", "kickoff", undefined]) assert.equal(isOffsideExemptRestart(action), false);
});

test("a run can begin before release, independently of the lead on the pass", () => {
  for (const direction of [1, -1] as const) {
    const pass = getPassGeometry({ source: { x: 50, y: 32 }, receiver: { x: 50 + direction * 20, y: 30 },
      direction, runBehind: true, pace: 70, direct: true, movingForward: true, runStartAdvance: 4 });
    assert.equal(pass.releaseX, 50 + direction * 24);
    assert.ok((pass.targetX - pass.releaseX) * direction > 0);
  }
});

test("routine and well-timed runs adjust to the live line while early runs retain offside risk", () => {
  const input = { receiverX: 82, ballX: 60, opponentXs: [8, 70, 73, 76], direction: 1 as const };
  assert.equal(getOnsideReceiverReleaseX({ ...input, runBehind: false }), 71.5);
  assert.equal(getOnsideReceiverReleaseX({ ...input, runBehind: true }), 71.5);
  assert.equal(getOnsideReceiverReleaseX({ ...input, runBehind: true, earlyRun: true }), 82);
  assert.equal(getOnsideReceiverReleaseX({ ...input, receiverX: 73, runBehind: true }), 71.5);
  assert.equal(getOnsideReceiverReleaseX({ ...input, receiverX: 73, runBehind: false }), 73);
});

test("onside line adjustment also works when attacking the other way", () => {
  assert.equal(getOnsideReceiverReleaseX({ receiverX: 18, ballX: 40, opponentXs: [92, 70, 73, 76], direction: -1, runBehind: false }), 41.5);
});

test("the ball becomes the offside line when it is ahead of the second-last defender", () => {
  assert.equal(getOnsideReceiverReleaseX({ receiverX: 88, ballX: 82, opponentXs: [65, 68, 70, 72], direction: 1, runBehind: false }), 80.5);
});

test("the ball is still the offside line when only one opponent remains", () => {
  assert.equal(getOnsideReceiverReleaseX({ receiverX: 72, ballX: 66, opponentXs: [68], direction: 1, runBehind: true }), 64.5);
});

test("a final ball leads the striker toward the penalty area without changing release position", () => {
  for (const direction of [1, -1] as const) {
    const receiver = { x: 50 + direction * 25, y: 20 };
    const pass = getPassGeometry({ source: { x: 50, y: 32 }, receiver, direction, runBehind: false,
      pace: 75, direct: false, movingForward: false, finishRun: true });
    assert.equal(pass.releaseX, receiver.x);
    assert.ok((pass.targetX - receiver.x) * direction > 8);
    assert.ok(Math.abs(pass.targetY - 32) < Math.abs(receiver.y - 32));
    assert.ok(direction === 1 ? pass.targetX <= 93 : pass.targetX >= 7);
  }
});
