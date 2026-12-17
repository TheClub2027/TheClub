import test from "node:test";
import assert from "node:assert/strict";
import { getBroadcastPlayerMotion, type BroadcastActionMotion, type BroadcastPlayerMotion } from "./stadium-broadcast";
import { normalizeConditionalTactics, selectConditionalTactic, type ConditionalTacticRule } from "./conditional-tactics";

test("dismissal conditions combine with score and time", () => {
  const rule: ConditionalTacticRule = { id: "red", enabled: true, fromMinute: 10, score: "Losing", dismissals: "Our red card", plan: { onBall: "Direct play", transition: "Regroup", offBall: "Low block" } };
  assert.deepEqual(normalizeConditionalTactics([rule]), [rule]);
  assert.equal(selectConditionalTactic([rule], 20, -1), undefined);
  assert.equal(selectConditionalTactic([rule], 9, -1, { ours: true, theirs: false }), undefined);
  assert.equal(selectConditionalTactic([rule], 20, 0, { ours: true, theirs: false }), undefined);
  assert.equal(selectConditionalTactic([rule], 20, -1, { ours: true, theirs: false })?.id, "red");
});

test("individual movement changes support runs and defensive pressure", () => {
  const player: BroadcastPlayerMotion = { id: "p", clubId: "home", position: "MID", attacksRight: true, baseX: -10, baseZ: 10, phase: 1 };
  const action: BroadcastActionMotion = { id: "a", clubId: "home", playerId: "carrier", type: "carry", x: 55, y: 36, targetX: 60, targetY: 36 };
  const ordinary = getBroadcastPlayerMotion(player, action, 0.65);
  const forward = getBroadcastPlayerMotion({ ...player, instruction: "Get forward" }, action, 0.65);
  const wider = getBroadcastPlayerMotion({ ...player, instruction: "Stay wider" }, action, 0.65);
  assert.ok(forward.x > ordinary.x);
  assert.ok(wider.z > ordinary.z);
  const defending = { ...action, clubId: "away" };
  const hold = getBroadcastPlayerMotion({ ...player, instruction: "Hold position" }, defending, 0.65);
  const press = getBroadcastPlayerMotion({ ...player, instruction: "Press aggressively" }, defending, 0.65);
  assert.ok(press.x > hold.x);
  const carrier = { ...action, playerId: "p" };
  assert.deepEqual(getBroadcastPlayerMotion({ ...player, instruction: "Get forward" }, carrier, 0.65), getBroadcastPlayerMotion(player, carrier, 0.65));
});
