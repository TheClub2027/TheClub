import test from "node:test";
import assert from "node:assert/strict";
import { ensureMatchGoalkeeper } from "./emergency-keeper";

test("an emergency keeper is selected by keeping skills without changing the roster", () => {
  const players = [
    { id: "a", position: "DEF", overall: 80, attributes: { handling: 30, reactions: 50, positioning: 55, composure: 55 } },
    { id: "b", position: "MID", overall: 65, attributes: { handling: 65, reactions: 65, positioning: 65, composure: 65 } },
  ];
  const onPitch = ensureMatchGoalkeeper(players);
  assert.equal(onPitch.find(p => p.position === "GK")?.id, "b");
  assert.equal(players[1].position, "MID");
  assert.equal(onPitch.length, players.length);
  assert.deepEqual(ensureMatchGoalkeeper(onPitch), onPitch);
  assert.deepEqual(ensureMatchGoalkeeper([]), []);
});
