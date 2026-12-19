import test from "node:test";
import assert from "node:assert/strict";
import { tacticalLearningGain } from "./tactical-learning";
import { createCareer, runManagedTrainingWeek } from "./game";

test("tactical learning depends on attendance, coaching, workload and mastery", () => {
  assert.equal(tacticalLearningGain(55, 0, 20, 70, false), 0);
  assert.equal(tacticalLearningGain(100, 20, 20, 70, false), 0);
  assert.ok(tacticalLearningGain(55, 20, 20, 80, false) > tacticalLearningGain(55, 10, 20, 50, false));
  assert.ok(tacticalLearningGain(55, 20, 20, 70, false) > tacticalLearningGain(90, 20, 20, 70, false));
  assert.ok(tacticalLearningGain(55, 20, 20, 70, false) > tacticalLearningGain(55, 20, 20, 70, true));
});

test("weekly training improves individual and team tactical understanding only once", () => {
  const career = createCareer("Training QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && p.squadLevel === "First team")!;
  player.trainingFocus = "Tactical";
  career.individualInstructions ??= {};
  career.individualInstructions[player.id] = { instruction: "Hold position", familiarity: 42 };
  const before = career.tacticalFamiliarity ?? 55;
  runManagedTrainingWeek(career, "2026-07-06");
  assert.ok((career.tacticalFamiliarity ?? 55) > before);
  assert.ok((career.individualInstructions?.[player.id]?.familiarity ?? 0) > 42);
  const after = career.tacticalFamiliarity;
  runManagedTrainingWeek(career, "2026-07-07");
  assert.equal(career.tacticalFamiliarity, after);
});
