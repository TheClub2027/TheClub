import test from "node:test";
import assert from "node:assert/strict";
import { getDailyTrainingRecovery } from "./training-recovery";
import { defaultTrainingDay } from "./training-planner";

test("daily workload, recovery, medical support and individual intensity affect fitness", () => {
  const base = { injured: false, rest: false, cultureAdjustment: 0, professionalism: 60, medicalLevel: 0 };
  const training = { focus: "Tactical shape", afternoon: "Conditioning", load: "Normal" } as const;
  const recovery = { focus: "Recovery", afternoon: "Recovery", load: "Light" } as const;
  const normal = getDailyTrainingRecovery(training, base);
  assert.ok(getDailyTrainingRecovery(recovery, base) > normal);
  assert.ok(getDailyTrainingRecovery({ ...training, load: "Intense" }, base) < normal);
  assert.ok(getDailyTrainingRecovery(training, { ...base, intensity: "Intensive" }) < normal);
  assert.ok(getDailyTrainingRecovery(training, { ...base, medicalLevel: 3 }) > normal);
  assert.equal(getDailyTrainingRecovery(defaultTrainingDay("2026-07-11", true), base), 0);
});
