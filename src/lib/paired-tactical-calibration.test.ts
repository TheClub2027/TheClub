import test from "node:test";
import assert from "node:assert/strict";
import { getTacticalCarryTackleChance, getTacticalPossessionActionCount, getTacticalPressInterceptionChance, getTacticalPressingWorkload, getLivePassExecutionErrorChance, rankLivePassCandidates, type TacticalPhasePlan } from "./game";
import { getBroadcastPlayerMotion } from "./stadium-broadcast";

// Compare identical situations so changes in intent cannot be masked by a
// different random draw. These are behavioural checks, not match outcomes.

test("explicit phase instructions determine pressing workload even after a style change", () => {
  const low: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Low block" };
  assert.equal(getTacticalPressingWorkload("High press", low), 0);
  assert.equal(getTacticalPressingWorkload("Possession", { ...low, offBall: "High press" }), 1);
  assert.equal(getTacticalPressingWorkload("High press"), 1.4);
  assert.equal(getTacticalPressingWorkload("Possession", { ...low, offBall: "Press on goal kicks" }), 0.3);
  assert.equal(getTacticalPressingWorkload("Possession", { ...low, transition: "Counter-press" }), 0.4);
});

test("paired passing plans choose different outlets in both attacking directions", () => {
  const base: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
  for (const direction of [1, -1] as const) {
    const source = { x: 50, y: 32 };
    const candidates = [
      { id: "short", position: "MID" as const, x: 50 + direction * 8, y: 33 },
      { id: "forward", position: "FWD" as const, x: 50 + direction * 26, y: 32, pace: 80 },
    ];
    const rank = (plan: TacticalPhasePlan) => rankLivePassCandidates(source, candidates, plan, direction, 32)[0].id;
    assert.equal(rank(base), "short");
    assert.equal(rank({ ...base, onBall: "Direct play", transition: "Counter-attack" }), "forward");
    const counter = rankLivePassCandidates(source, candidates, { ...base, onBall: "Direct play", transition: "Counter-attack" }, direction, 32, true);
    assert.equal(counter[0].id, "forward");
    assert.deepEqual(candidates.map(c => c.id), ["short", "forward"], "ranking leaves input intact");
  }
});

test("counter-press benefits require a recent turnover and depend on readiness", () => {
  const settings = { plan: { onBall: "Patient build-up", transition: "Counter-press", offBall: "Mid block" } as const,
    pressingIntensity: 75, defensiveLine: 50, defensiveCompactness: 55, nearestDefenderDistance: 12 };
  const chance = getTacticalPressInterceptionChance;
  const established = chance({ ...settings, transitionActive: false });
  assert.ok(chance({ ...settings, transitionActive: true }) > established);
  assert.ok(chance({ ...settings, transitionActive: false, tacticalFamiliarity: 90, teamFatigue: 5 })
    > chance({ ...settings, transitionActive: false, tacticalFamiliarity: 30, teamFatigue: 75 }));
});

test("paired pass execution risk responds to distance, pressure, quality and fatigue", () => {
  const base = { distance: 12, pressureDistance: 15, passing: 60, technique: 60, composure: 60, condition: 100, risky: false };
  const risk = getLivePassExecutionErrorChance;
  assert.ok(risk({ ...base, distance: 35 }) > risk(base));
  assert.ok(risk({ ...base, pressureDistance: 2 }) > risk(base));
  assert.ok(risk({ ...base, passing: 35, technique: 35, composure: 35 }) > risk(base));
  assert.ok(risk({ ...base, condition: 45, risky: true }) > risk(base));
  assert.ok(risk({ ...base, distance: 70, pressureDistance: 0, condition: 0, risky: true }) <= .32);
});
test("paired tactical settings produce distinct, bounded defensive responses", () => {
  const base: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
  const settings = { pressingIntensity: 75, defensiveLine: 50, defensiveCompactness: 55,
    nearestDefenderDistance: 8, pressingQuality: 65, nearbyDefenderCount: 2 };
  const press = (offBall: TacticalPhasePlan["offBall"]) => getTacticalPressInterceptionChance({ ...settings, plan: { ...base, offBall } });
  assert.ok(press("High press") > press("Mid block"));
  assert.ok(press("Mid block") > press("Low block"));
  assert.ok(getTacticalPressInterceptionChance({ ...settings, plan: { ...base, offBall: "Press on goal kicks" }, isGoalKickLike: true })
    > getTacticalPressInterceptionChance({ ...settings, plan: { ...base, offBall: "Press on goal kicks" }, isGoalKickLike: false }));
  for (const offBall of ["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"] as const) {
    const chance = getTacticalCarryTackleChance({ plan: { ...base, offBall }, pressingIntensity: 75, nearestDefenderDistance: 8 });
    assert.ok(chance >= 0 && chance <= .38);
  }
});

test("paired possession instructions change the number of actions with identical draws", () => {
  const base: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
  const count = (plan: TacticalPhasePlan, tempo: number) => Array.from({ length: 100 }, (_, i) =>
    getTacticalPossessionActionCount(() => i / 100, false, plan, tempo)).reduce((a, b) => a + b, 0);
  assert.ok(count(base, 50) > count({ ...base, onBall: "Direct play" }, 50));
  assert.ok(count(base, 80) > count(base, 25));
  assert.ok(count({ ...base, transition: "Secure possession" }, 50) > count({ ...base, transition: "Counter-attack" }, 50));
});

test("paired live shapes respond to line height in both directions", () => {
  const action = { clubId: "home", playerId: "carrier", type: "pass" as const, x: 50, y: 30, targetX: 66, targetY: 24 };
  for (const attacksRight of [true, false]) {
    const player = { id: "defender", clubId: "away", position: "DEF" as const, attacksRight,
      baseX: attacksRight ? -18 : 18, baseZ: 12, phase: .8, style: "Possession" as const };
    const low = getBroadcastPlayerMotion({ ...player, defensiveLine: 15 }, action, .55);
    const high = getBroadcastPlayerMotion({ ...player, defensiveLine: 85 }, action, .55);
    assert.ok(attacksRight ? low.x < high.x : low.x > high.x);
  }
});

test("paired attacking transitions send runners forward more quickly than holding shape", () => {
  const action = { clubId: "home", playerId: "carrier", type: "pass" as const, x: 50, y: 32, targetX: 65, targetY: 32 };
  for (const attacksRight of [true, false]) {
    const player = { id: "runner", clubId: "home", position: "FWD" as const, attacksRight,
      baseX: attacksRight ? 10 : -10, baseZ: 12, phase: 0.8 };
    const move = (transition: TacticalPhasePlan["transition"]) => getBroadcastPlayerMotion({
      ...player, tacticalPhasePlan: { onBall: "Direct play", offBall: "Low block", transition }
    }, action, .65, 0, "attacking").x;
    assert.ok(attacksRight ? move("Counter-attack") > move("Hold shape") : move("Counter-attack") < move("Hold shape"));
  }
});
