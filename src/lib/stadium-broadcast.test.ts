import assert from "node:assert/strict";
import test from "node:test";
import { getBroadcastPlayerMotion, getStadiumBroadcastFrame } from "./stadium-broadcast";

test("broadcast camera fits a small lower-league ground and keeps a visible pitch-side angle", () => {
  const frame = getStadiumBroadcastFrame({ innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7 });

  assert.equal(frame.viewAngleDegrees, 27);
  assert.ok(frame.viewAngleDegrees > 20 && frame.viewAngleDegrees < 32, "the pitch is framed from a clear touchline broadcast view rather than a top-down architect view");
  assert.ok(frame.targetY >= 8 && frame.targetY <= 18);
  assert.ok(frame.distance < 150, "the view frames the ground without fitting the full exterior campus");
  assert.ok(frame.position[0] > 0, "the camera has a slight broadcast-side offset instead of a flat head-on view");
  assert.ok(frame.minDistance < frame.distance && frame.maxDistance > frame.distance);
});

test("broadcast camera pulls back for a wider multi-tier stadium while preserving zoom bounds", () => {
  const small = getStadiumBroadcastFrame({ innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7 });
  const large = getStadiumBroadcastFrame({ innerWidth: 158, innerDepth: 124, maxStandHeight: 68, viewportAspect: 1.7 });

  assert.ok(large.distance > small.distance, "taller stands receive extra breathing room in the broadcast frame");
  assert.ok(large.distance < 400, "the broadcast camera fits a large multi-tier ground");
  assert.ok(large.maxDistance > large.distance);
  assert.ok(large.minDistance < large.distance);
});

test("broadcast player motion gives the ball carrier, support runners and defensive line distinct jobs", () => {
  const action = { clubId: "home", playerId: "carrier", targetPlayerId: "runner", type: "pass" as const, x: 56, y: 28, targetX: 73, targetY: 17 };
  const carrier = getBroadcastPlayerMotion({ id: "carrier", clubId: "home", position: "MID", attacksRight: true, baseX: 3, baseZ: -4, phase: 0.2 }, action, 0.55);
  const runner = getBroadcastPlayerMotion({ id: "runner", clubId: "home", position: "FWD", attacksRight: true, baseX: 23, baseZ: -10, phase: 1.4 }, action, 0.55);
  const supportingDefender = getBroadcastPlayerMotion({ id: "left-back", clubId: "home", position: "DEF", attacksRight: true, baseX: -24, baseZ: -20, phase: 2.7 }, action, 0.55);
  const opposingCentreBack = getBroadcastPlayerMotion({ id: "opponent-cb", clubId: "away", position: "DEF", attacksRight: false, baseX: 23, baseZ: -3, phase: 3.1 }, action, 0.55);
  const opposingKeeper = getBroadcastPlayerMotion({ id: "opponent-gk", clubId: "away", position: "GK", attacksRight: false, baseX: 44, baseZ: 0, phase: 4.6 }, action, 0.55);

  assert.ok(carrier.x > 3 && carrier.x < 23, "the carrier moves with the pass action while retaining control until release");
  assert.ok(runner.x > 23, "a forward moves beyond the ball to meet a progressive pass");
  assert.ok(supportingDefender.x > -24, "the back line steps up behind a progressing attack");
  assert.ok(opposingCentreBack.x < 23, "the nearest defending line closes toward the ball rather than copying attacking movement");
  assert.ok(opposingKeeper.x < 48.5 && opposingKeeper.x > 38, "the opposing keeper tracks the attack while staying in their box");
  assert.notDeepEqual(runner, supportingDefender, "different positions retain distinct movement responsibilities");
  for (const point of [carrier, runner, supportingDefender, opposingCentreBack, opposingKeeper]) {
    assert.ok(point.x >= -52 && point.x <= 52 && point.z >= -34 && point.z <= 34, "movement remains within the playable ground bounds");
  }

  const settled = getBroadcastPlayerMotion({ id: "runner", clubId: "home", position: "FWD", attacksRight: true, baseX: 23, baseZ: -10, phase: 1.4 }, action, 0.55, 1);
  assert.deepEqual(settled, { x: 23, z: -10 }, "players recover their formation anchors when a passage ends");
});

