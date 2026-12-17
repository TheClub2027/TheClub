import test from "node:test";
import assert from "node:assert/strict";
import type { LiveMatchAction } from "./game";
import { getRecordedPossession } from "./match-possession";

const action = (clubId: string, type: LiveMatchAction["type"], targetX = 50): LiveMatchAction => ({
  id: clubId, minute: 1, clubId, type, playerId: "p", playerName: "Player",
  x: 50, y: 32, targetX, targetY: 32, description: "",
});

test("control follows recorded touches, including carries and longer deliveries", () => {
  const result = getRecordedPossession([action("home", "carry", 65), action("away", "pass", 55)], "home", "away", 10, "home");
  assert.ok(result.home > result.away);
  assert.ok(Math.abs(result.home + result.away - 10) < 1e-8);
  assert.deepEqual(getRecordedPossession([], "home", "away", 3, "away"), { home: 0, away: 3 });
});

test("partial playback excludes future possession and respects the current action fraction", () => {
  const actions = [action("home", "pass", 70), action("away", "carry", 65)];
  const early = getRecordedPossession(actions.slice(0, 1), "home", "away", 2, "home", .5);
  assert.equal(early.home, 2);
  const later = getRecordedPossession(actions, "home", "away", 4, "home", .5);
  const full = getRecordedPossession(actions, "home", "away", 4, "home");
  assert.ok(later.home > full.home);
});
