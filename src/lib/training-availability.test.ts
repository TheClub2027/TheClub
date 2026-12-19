import test from "node:test";
import assert from "node:assert/strict";
import { canParticipateInTraining, createCareer, getCalendarDate, playMatchday, runAIPlayerTrainingWeek, runAIPositionDevelopmentWeek } from "./game";

test("training respects injury and approved leave through the return date", () => {
  const career = createCareer("Training availability QA", "WPR");
  const rival = career.clubs.find(club => club.id !== career.clubId)!;
  const roster = career.players.filter(player => player.clubId === rival.id && player.age >= 16);
  const injured = roster[0], onLeave = roster[1], available = roster[2];
  const date = getCalendarDate(career);
  for (const player of [injured, onLeave, available]) {
    player.trainingFocus = "Technical";
    player.overallProgress = 0;
    player.attributeTrainingProgress = {};
  }
  injured.injuryWeeksRemaining = 2;
  onLeave.compassionateLeaveUntil = "2026-08-01";
  available.injuryWeeksRemaining = 0;
  available.compassionateLeaveUntil = undefined;
  assert.equal(canParticipateInTraining(injured, date), false);
  assert.equal(canParticipateInTraining(onLeave, "2026-07-31"), false);
  assert.equal(canParticipateInTraining(onLeave, "2026-08-01"), true);
  runAIPlayerTrainingWeek(career, rival.id, [injured, onLeave, available]);
  assert.equal(injured.overallProgress, 0);
  assert.equal(onLeave.overallProgress, 0);
  assert.deepEqual(injured.attributeTrainingProgress, {});
  assert.deepEqual(onLeave.attributeTrainingProgress, {});
  assert.ok(Object.keys(available.attributeTrainingProgress ?? {}).length > 0);
  injured.trainingFocus = "Position: MID";
  onLeave.trainingFocus = "Balanced";
  runAIPositionDevelopmentWeek(career, rival.id, [injured]);
  assert.equal(injured.positionTrainingProgress?.MID ?? 0, 0);
  const managed = career.players.filter(player => player.clubId === career.clubId && player.age >= 16);
  const managedInjured = managed[0], managedLeave = managed[1];
  for (const player of [managedInjured, managedLeave]) {
    player.trainingFocus = "Technical";
    player.overallProgress = 12;
    player.attributeTrainingProgress = {};
  }
  managedInjured.injuryWeeksRemaining = 3;
  managedLeave.compassionateLeaveUntil = "2027-08-01";
  const result = playMatchday(career, 9182);
  for (const original of [managedInjured, managedLeave]) {
    const trained = result.players.find(player => player.id === original.id)!;
    assert.equal(trained.overallProgress, 12);
    assert.deepEqual(trained.attributeTrainingProgress, {});
  }
});
