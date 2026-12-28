import test from "node:test";
import assert from "node:assert/strict";
import { coachingDevelopmentFactor, trainingCoachingAreas } from "./training-coaching";
import { createCareer, getClub, runManagedTrainingWeek, setClubResponsibility } from "./game";

test("specialists follow the training focus and squad pathway", () => {
  assert.deepEqual(trainingCoachingAreas("GK", "Physical"), { specialist: "fitnessCoaching", development: null });
  assert.equal(trainingCoachingAreas("GK", "Goalkeeping").specialist, "goalkeepingCoaching");
  assert.equal(trainingCoachingAreas("DEF", "Tactical").specialist, "defensiveCoaching");
  assert.equal(trainingCoachingAreas("FWD", "Finishing", "Reserves", 20).development, "u21Development");
  assert.equal(trainingCoachingAreas("MID", "Technical", "Reserves", 26).development, "reserveDevelopment");
  assert.ok(coachingDevelopmentFactor(90, 80) > coachingDevelopmentFactor(40, 50));
});

test("assigning a specialist changes the player's training progress", () => {
  const career = createCareer("Specialist coaching QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && p.position === "GK" && p.age < 29)!;
  player.trainingFocus = "Goalkeeping";
  player.attributeTrainingProgress = {};
  player.injuryWeeksRemaining = 0;
  const club = getClub(career);
  const assigned = club.responsibilities?.goalkeepingCoaching;
  assert.ok(assigned);
  const strong = structuredClone(career);
  const weak = setClubResponsibility(career, "goalkeepingCoaching", null);
  const staff = getClub(strong).staff!.find(p => p.id === assigned)!;
  staff.ability = 95;
  runManagedTrainingWeek(strong);
  runManagedTrainingWeek(weak);
  const progress = (save: typeof career) => save.players.find(p => p.id === player.id)!.attributeTrainingProgress?.handling ?? 0;
  assert.ok(progress(strong) > progress(weak));
});
