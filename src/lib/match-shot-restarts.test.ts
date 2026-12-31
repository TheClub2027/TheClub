import test from "node:test";
import assert from "node:assert/strict";
import { isCornerFromShot } from "./match-shot-restarts";

test("only eligible shots can go behind for a corner", () => {
  assert.equal(isCornerFromShot("deflected", .99), true);
  assert.equal(isCornerFromShot("blocked", .23), true);
  assert.equal(isCornerFromShot("blocked", .24), false);
  assert.equal(isCornerFromShot("saved", .11), true);
  assert.equal(isCornerFromShot("saved", .12), false);
  for (const outcome of ["goal", "missed", "rebound", undefined])
    assert.equal(isCornerFromShot(outcome, 0), false);
});
