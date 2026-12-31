import assert from "node:assert/strict";
import test from "node:test";
import { getAnticipatedMatchFoulBall, getMatchFoulDuelLocation, isPlausibleMatchFoulContact } from "./match-foul-location";

test("foul projection stays close to the current duel in either attacking direction", () => {
  assert.deepEqual(getAnticipatedMatchFoulBall({ x: 50, y: 32 }, 1, 0, 0.5), { x: 50.5, y: 32 });
  assert.ok(Math.abs(getAnticipatedMatchFoulBall({ x: 50, y: 32 }, -1, 0.999999, 0.5).x - 48) < 0.001);
});

test("foul projection keeps the duel inside the pitch and bounds the lateral drift", () => {
  assert.deepEqual(getAnticipatedMatchFoulBall({ x: 95, y: 59 }, 1, 1, 1), { x: 96, y: 60 });
  assert.deepEqual(getAnticipatedMatchFoulBall({ x: 5, y: 5 }, -1, 1, 0), { x: 4, y: 4 });
});

test("fouls require a nearby challenge and penalty offences are uncommon", () => {
  const location = getMatchFoulDuelLocation({ x: 50, y: 32 }, { x: 80, y: 32 });
  assert.ok(Math.abs(location.x - 50) < 4 && location.y === 32);
  assert.equal(isPlausibleMatchFoulContact(true, .03), true);
  assert.equal(isPlausibleMatchFoulContact(true, .5), false);
  assert.equal(isPlausibleMatchFoulContact(false, .5), true);
});
