import test from "node:test";
import assert from "node:assert/strict";
import { combinePossessionControl, possessionRetentionChance } from "./match-possession-retention";
import type { TacticalPhasePlan } from "./game";

const patient: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" };
const press: TacticalPhasePlan = { onBall: "Quick combinations", transition: "Counter-press", offBall: "High press" };
const low: TacticalPhasePlan = { ...press, offBall: "Low block" };

test("a stronger press disrupts patient buildup more than direct play", () => {
  const base = { plan: patient, oppositionPlan: press, pressing: 85, defensiveLine: 75, compactness: 75 };
  const high = possessionRetentionChance(base);
  const lowBlock = possessionRetentionChance({ ...base, oppositionPlan: low });
  const direct = possessionRetentionChance({ ...base, plan: { ...patient, onBall: "Direct play", transition: "Counter-attack" } });
  const directLow = possessionRetentionChance({ ...base, oppositionPlan: low, plan: { ...patient, onBall: "Direct play", transition: "Counter-attack" } });
  assert.ok(high < lowBlock);
  assert.ok(lowBlock - high > directLow - direct);
  assert.ok(high >= .2 && direct >= .2);
});

test("possession totals preserve each window's elapsed control", () => {
  assert.deepEqual(combinePossessionControl([{ home: 6, away: 2 }, { home: 1, away: 6 }]), { home: 7, away: 8 });
  assert.deepEqual(combinePossessionControl([]), { home: 0, away: 0 });
});

test("a coordinated fresh press disrupts buildup more than a tired unfamiliar one", () => {
  const base = { plan: patient, oppositionPlan: press, pressing: 85, defensiveLine: 75, compactness: 75 };
  assert.ok(possessionRetentionChance({ ...base, defensiveFamiliarity: 95, defensiveFatigue: 0 })
    < possessionRetentionChance({ ...base, defensiveFamiliarity: 30, defensiveFatigue: 80 }));
});

test("technical quality, familiarity and fatigue affect buildup under pressure", () => {
  const base = { plan: patient, oppositionPlan: press, pressing: 85, defensiveLine: 75, compactness: 75 };
  assert.ok(possessionRetentionChance({ ...base, buildupQuality: 80, attackingFamiliarity: 90 })
    > possessionRetentionChance({ ...base, buildupQuality: 40, attackingFamiliarity: 30, attackingFatigue: 70 }));
});
