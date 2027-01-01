import assert from "node:assert/strict";
import test from "node:test";
import type { Career, TacticalPhasePlan } from "./game";
import { adjustTacticalPhase, adjustTacticalSetting } from "./tactical-adjustment";
import { getMatchFormationPoints } from "./game";

test("low block, high press, width and transition instructions move the same match shape", () => {
  const plan: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Low block" };
  const deep = getMatchFormationPoints("5-3-2", true, { phase: "Out of possession", tacticalPhasePlan: plan });
  const high = getMatchFormationPoints("5-3-2", true, { phase: "Out of possession", tacticalPhasePlan: { ...plan, offBall: "High press" } });
  assert.ok(deep[1].x < high[1].x);
  assert.equal(deep.length, 11);
  const narrow = getMatchFormationPoints("4-3-3", true, { phase: "In possession", tacticalPhasePlan: plan });
  const wide = getMatchFormationPoints("4-3-3", true, { phase: "In possession", tacticalPhasePlan: { ...plan, onBall: "Overload the flanks" } });
  assert.ok(Math.abs(wide[1].y - 32) > Math.abs(narrow[1].y - 32));
  const regroup = getMatchFormationPoints("4-3-3", true, { phase: "In transition", tacticalPhasePlan: plan });
  const release = getMatchFormationPoints("4-3-3", true, { phase: "In transition", tacticalPhasePlan: { ...plan, transition: "Release quickly" } });
  assert.ok(release[3].x > regroup[3].x);
});

test("slider familiarity cost depends on distance, not event count", () => {
  const start = { pressingIntensity: 50, tacticalFamiliarity: 80 } as Career;
  const direct = adjustTacticalSetting(start, "pressingIntensity", 70);
  let dragged = start;
  for (let value = 51; value <= 70; value++) dragged = adjustTacticalSetting(dragged, "pressingIntensity", value);
  assert.ok(Math.abs(direct.tacticalFamiliarity! - dragged.tacticalFamiliarity!) < 1e-8);
  assert.equal(adjustTacticalSetting(start, "pressingIntensity", 50), start);
  assert.equal(adjustTacticalSetting(start, "pressingIntensity", NaN), start);
  assert.equal(adjustTacticalSetting(start, "pressingIntensity", 500).pressingIntensity, 100);
  assert.equal(start.tacticalFamiliarity, 80);
});

test("reselecting an existing phase instruction leaves familiarity intact", () => {
  const start = { tacticalFamiliarity: 80 } as Career;
  const plan: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
  assert.equal(adjustTacticalPhase(start, plan, "onBall", "Patient build-up"), start);
  const changed = adjustTacticalPhase(start, plan, "onBall", "Direct play");
  assert.equal(changed.tacticalFamiliarity, 79);
  assert.equal(changed.tacticalPhasePlan?.onBall, "Direct play");
  assert.equal(plan.onBall, "Patient build-up");
});
