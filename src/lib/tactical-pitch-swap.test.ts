import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, swapTacticalPitchPlayers } from "./game";

test("pitch swaps exchange slot coordinates without moving other phases", () => {
  const career = createCareer("Pitch swap QA", "WPR");
  const first = career.lineup[1], second = career.lineup[2];
  career.playerPositions = {
    ["In possession|" + first]: { x: 80, y: 460 },
    ["In possession|" + second]: { x: 210, y: 460 },
    ["Out of possession|" + first]: { x: 90, y: 480 },
    ["Out of possession|" + second]: { x: 205, y: 480 },
  };
  career.tacticalPositionAssignments = { [first]: "DL", [second]: "DC" };
  const next = swapTacticalPitchPlayers(career, first, second, "In possession", { x: 80, y: 460 }, { x: 210, y: 460 }, "DL", "DC");
  assert.equal(next.lineup[1], second);
  assert.equal(next.lineup[2], first);
  assert.deepEqual(next.playerPositions?.["In possession|" + first], { x: 210, y: 460 });
  assert.deepEqual(next.playerPositions?.["In possession|" + second], { x: 80, y: 460 });
  assert.deepEqual(next.playerPositions?.["Out of possession|" + first], { x: 205, y: 480 });
  assert.equal(next.tacticalPositionAssignments?.[first], "DC");
  assert.equal(next.tacticalPositionAssignments?.[second], "DL");
  assert.equal(career.lineup[1], first);
});

test("pitch swaps leave the goalkeeper and invalid targets untouched", () => {
  const career = createCareer("Goalkeeper swap QA", "WPR");
  const point = { x: 220, y: 590 };
  assert.equal(swapTacticalPitchPlayers(career, career.lineup[0], career.lineup[1], "In possession", point, point, "GK", "DC"), career);
  assert.equal(swapTacticalPitchPlayers(career, career.lineup[1], career.lineup[0], "In possession", point, point, "DC", "GK"), career);
  assert.equal(swapTacticalPitchPlayers(career, career.lineup[1], "missing", "In possession", point, point, "DC", "ST"), career);
});
