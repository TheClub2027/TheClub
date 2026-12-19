import test from "node:test";
import assert from "node:assert/strict";
import { advanceManagedMatch, buildLooseBallRecovery, createCareer, resolveCarryChallenge, startManagedMatch, type LiveMatchAction } from "./game";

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

test("a won tackle links the counter carry to its recorded challenge", () => {
  const settings = {
    seed: 1, fixtureId: "fixture", attackingClubId: "home", defendingClubId: "away",
    from: 0, step: 0, minute: 12, direction: 1,
    carrier: { id: "a", name: "A" }, challenger: { id: "b", name: "B" },
    sourceX: 40, sourceY: 30, targetX: 45, targetY: 30, contactX: 43, contactY: 30,
    plan: { onBall: "Patient build-up" as const, offBall: "High press" as const, transition: "Counter-press" as const },
    pressingIntensity: 100, nearestDefenderDistance: 1, tacklingQuality: 95, carrierControl: 20, nearbyDefenderCount: 3,
  };
  let result = null as ReturnType<typeof resolveCarryChallenge>;
  for (let seed = 1; seed <= 200 && !result; seed++) result = resolveCarryChallenge({ ...settings, seed });
  assert.ok(result);
  assert.equal(result.counterCarry.sourceActionId, result.challengedCarry.id);
  assert.equal(result.counterCarry.x, result.challengedCarry.targetX);
  assert.equal(result.counterCarry.y, result.challengedCarry.targetY);
});

test("live passages link every loose-ball recovery to an on-pitch touch", () => {
  let career = startManagedMatch(createCareer("Handover QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 614203);
  let recordedActions = 0;
  for (let i = 0; i < 6; i++) {
    career = advanceManagedMatch(career);
    const actions = career.activeMatch?.playSequence ?? [];
    recordedActions += actions.length;
    for (const action of actions.filter(item => item.sourceActionId && (item.id.endsWith("-recovery") || item.id.includes("-tackle-carry-")))) {
      const previous = [...(career.activeMatch?.playHistory ?? []).flatMap(segment => segment.actions), ...actions].find(item => item.id === action.sourceActionId);
      assert.ok(previous, "recovery has a recorded preceding touch");
      assert.notEqual(previous.clubId, action.clubId);
      assert.equal(action.x, previous.targetX);
      assert.equal(action.y, previous.targetY);
    }
  }
  assert.ok(recordedActions > 0, "the seeded match records on-pitch actions");
});
