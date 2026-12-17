import test from "node:test";
import assert from "node:assert/strict";
import { getLivePlaybackAction, getLiveSimulationFrameDelta, LIVE_MATCH_SEQUENCE_SECONDS } from "./live-match-simulation";

test("broadcast action schedule respects order, distance, and restart preparation", () => {
  const actions = [
    {type:"pass", x:40, y:30, targetX:42, targetY:30},
    {type:"corner", x:0, y:0, targetX:12, targetY:32},
    {type:"carry", x:50, y:32, targetX:55, targetY:32},
  ];
  assert.equal(getLivePlaybackAction(actions, 0).index, 0);
  assert.equal(getLivePlaybackAction(actions, 1).index, 2);
  assert.equal(getLivePlaybackAction(actions, 1).progress, 1);
  const counts = [0,0,0];
  let previous = -1;
  for (let i=0;i<1000;i++) {
    const frame = getLivePlaybackAction(actions, i/1000);
    assert.ok(frame.index >= previous && frame.progress >= 0 && frame.progress <= 1);
    counts[frame.index]++; previous=frame.index;
  }
  assert.ok(counts[1] > counts[0] * 1.5);
  assert.equal(getLivePlaybackAction([], .5).index,-1);
});

test("all supported speeds play the complete segment and pausing consumes no time", () => {
  for (const speed of [1,2,4,8,16]) {
    let elapsed = 0, frames = 0;
    while (elapsed < LIVE_MATCH_SEQUENCE_SECONDS) {
      elapsed += getLiveSimulationFrameDelta(1/60, speed, true);
      elapsed += getLiveSimulationFrameDelta(1/60, speed, false);
      frames++;
    }
    assert.ok(Math.abs(frames / 60 * speed - LIVE_MATCH_SEQUENCE_SECONDS) < speed/60 + .00001);
  }
});
