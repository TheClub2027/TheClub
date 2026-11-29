import assert from "node:assert/strict";
import test from "node:test";
import { getStadiumBroadcastFrame } from "./stadium-broadcast";

test("broadcast camera fits a small lower-league ground and keeps a visible pitch-side angle", () => {
  const frame = getStadiumBroadcastFrame({ innerWidth: 82, innerDepth: 62, maxStandHeight: 20, viewportAspect: 1.7 });

  assert.equal(frame.viewAngleDegrees, 52);
  assert.ok(frame.viewAngleDegrees > 45 && frame.viewAngleDegrees < 60, "the pitch is visible over the near stand roof without switching to a top-down architect view");
  assert.ok(frame.targetY >= 5 && frame.targetY <= 10);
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
