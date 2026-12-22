import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, runAIPlayerTrainingWeek, runManagedTrainingWeek, getPlayerTrainingSummary, type PlayerAttributeKey } from "./game";
import { playerFootballQuality } from "./squad-quality";

test("managed and AI goalkeeping sessions develop the full keeper skill set", () => {
  const career = createCareer("Goalkeeping QA", "WPR");
  const rival = career.clubs.find(club => club.id !== career.clubId)!;
  const managed = career.players.find(player => player.clubId === career.clubId && player.position === "GK")!;
  const ai = career.players.find(player => player.clubId === rival.id && player.position === "GK")!;
  const skills: PlayerAttributeKey[] = ["handling", "reactions", "positioning", "kicking", "jumping", "commandOfArea", "shotStopping", "reflexes", "communication"];
  for (const player of [managed, ai]) {
    player.trainingFocus = "Goalkeeping";
    player.injuryWeeksRemaining = 0;
    player.attributeGrowth = {};
    player.attributeTrainingProgress = Object.fromEntries(skills.map(key => [key, .999]));
    assert.deepEqual(getPlayerTrainingSummary(player).focusAttributes, skills.map(key => key[0].toUpperCase() + key.slice(1)));
  }
  runManagedTrainingWeek(career);
  runAIPlayerTrainingWeek(career, rival.id, [ai]);
  for (const key of skills) {
    assert.equal(managed.attributeGrowth?.[key], 1, `managed ${key}`);
    assert.equal(ai.attributeGrowth?.[key], 1, `AI ${key}`);
    assert.ok(Number.isFinite(managed.attributes?.[key]), `reconstructed ${key}`);
  }
  assert.equal(managed.overall, playerFootballQuality(managed));
  assert.equal(ai.overall, playerFootballQuality(ai));
  for (const player of [managed, ai]) {
    player.trainingFocus = "Rest";
    player.overallProgress = 42;
  }
  runManagedTrainingWeek(career, "2026-07-15");
  runAIPlayerTrainingWeek(career, rival.id, [ai], [], undefined, "2026-07-15");
  assert.equal(managed.overallProgress, 42);
  assert.equal(ai.overallProgress, 42);
});
