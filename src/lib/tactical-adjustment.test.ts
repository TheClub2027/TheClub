import assert from "node:assert/strict";
import test from "node:test";
import type { Career, TacticalPhasePlan } from "./game";
import { adjustTacticalPhase, adjustTacticalSetting } from "./tactical-adjustment";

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
