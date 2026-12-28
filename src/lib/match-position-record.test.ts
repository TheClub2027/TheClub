import test from "node:test";
import assert from "node:assert/strict";
import type { MatchEvent } from "./game";
import { formationSlotPosition, recordedMatchPositions } from "./match-position-record";

test("formation slots record the played line rather than the natural position", () => {
  assert.deepEqual(Array.from({length: 11}, (_, i) => formationSlotPosition("4-2-3-1", i)),
    ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD"]);
  assert.equal(formationSlotPosition("4-3-3", 12), null);
});

test("substitutes inherit the outgoing slot through multiple changes", () => {
  const events = [
    { clubId: "a", type: "substitution", minute: 75, playerId: "c", playerOffId: "b" },
    { clubId: "b", type: "substitution", minute: 50, playerId: "other", playerOffId: "a" },
    { clubId: "a", type: "substitution", minute: 60, playerId: "b", playerOffId: "a" },
    { clubId: "a", type: "substitution", minute: 80, playerId: "invalid", playerOffId: "a" },
  ] as unknown as MatchEvent[];
  const positions = recordedMatchPositions([{ id: "a", position: "DEF" }], events, "a");
  assert.deepEqual([...positions], [["a", "DEF"], ["b", "DEF"], ["c", "DEF"]]);
});
