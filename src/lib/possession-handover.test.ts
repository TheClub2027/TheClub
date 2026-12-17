import test from "node:test";
import assert from "node:assert/strict";
import { advanceManagedMatch, buildLooseBallRecovery, createCareer, startManagedMatch, type LiveMatchAction } from "./game";

test("a loose-ball recovery starts at the previous touch and records its cause", () => {
  const previous: LiveMatchAction = {
    id: "pass-1", minute: 12, clubId: "home", type: "pass", playerId: "a",
    playerName: "A", targetPlayerId: "b", x: 30, y: 20, targetX: 48, targetY: 27, description: "Pass",
  };
  for (const direction of [-1, 1]) {
    const result = buildLooseBallRecovery(previous, { id: "c", name: "C" }, "away", direction);
    assert.equal(result.sourceActionId, previous.id);
    assert.equal(result.x, previous.targetX);
    assert.equal(result.y, previous.targetY);
    assert.equal(result.clubId, "away");
    assert.equal(result.playerId, "c");
    assert.ok((result.targetX - result.x) * direction > 0);
    assert.deepEqual(result, buildLooseBallRecovery(previous, { id: "c", name: "C" }, "away", direction));
  }
});

test("live passages link every loose-ball recovery to an on-pitch touch", () => {
  let career = startManagedMatch(createCareer("Handover QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 614203);
  let recoveries = 0;
  for (let i = 0; i < 6; i++) {
    career = advanceManagedMatch(career);
    const actions = career.activeMatch?.playSequence ?? [];
    for (const action of actions.filter(item => item.description.includes("collects the loose ball and carries it forward"))) {
      const previous = [...(career.activeMatch?.playHistory ?? []).flatMap(segment => segment.actions), ...actions].find(item => item.id === action.sourceActionId);
      assert.ok(previous, "recovery has a recorded preceding touch");
      assert.notEqual(previous.clubId, action.clubId);
      assert.equal(action.x, previous.targetX);
      assert.equal(action.y, previous.targetY);
      recoveries++;
    }
  }
  assert.ok(recoveries > 0, "the seeded match exercises a handover");
});
