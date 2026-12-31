import test from "node:test";
import { compareTacticalStyles } from "./manager-studio";
import assert from "node:assert/strict";
import { createCareer, getClub, getTeamTacticalExecution } from "./game";
import { evaluateTacticalExecution, type ExecutionInput } from "./tactical-execution";
import { getChallengeProgress, setCareerChallenge, saveStudioWidgets, saveDevelopmentPlan, saveRecruitmentNote, setSharedOperators, handoffControl, runMatchCalibration } from "./manager-studio";

const base: ExecutionInput = { id: "p", skillFit: 70, positionFit: 75, roleFamiliarity: 65,
  instructionFit: 65, instructionActive: false, tacticalTraining: false, condition: 90, teamwork: 70, pressureHandling: 65 };
test("execution responds to familiarity, fitness and demanding instructions within a small bound", () => {
  const strong = evaluateTacticalExecution([base], 85, 50, 50);
  const weak = evaluateTacticalExecution([{ ...base, condition: 55, positionFit: 35 }], 40, 95, 90);
  assert.ok(strong.average > weak.average);
  assert.ok(Math.abs(strong.matchImpact) <= .8 && Math.abs(weak.matchImpact) <= .8);
  assert.equal(evaluateTacticalExecution([], 55, 50, 50).individuals.length, 0);
});
test("studio decisions persist immutably and local handoff cycles", () => {
  const c = createCareer("Studio QA", "WPR");
  const challenged = setCareerChallenge(c, "Financial Recovery");
  assert.equal(getChallengeProgress(challenged)?.kind, "Financial Recovery");
  assert.equal(challenged.managerStudio?.challenge?.startingBalance, getClub(c).balance);
  assert.equal(c.managerStudio, undefined);
  const widgets = saveStudioWidgets(challenged, ["Ground", "Ground", "Finances"]);
  assert.deepEqual(widgets.managerStudio?.widgets, ["Ground", "Finances"]);
  const plan = saveDevelopmentPlan(widgets, c.lineup[0], "Fitness");
  assert.ok(plan.managerStudio?.developmentPlans?.[c.lineup[0]]);
  const note = saveRecruitmentNote(plan, "DEF", "Review left backs");
  assert.equal(note.managerStudio?.recruitmentNotes?.length, 1);
  const shared = setSharedOperators(note, ["Alex", "Sam"]);
  const handoff = handoffControl(shared);
  assert.equal(shared.managerStudio?.shared?.active, 0);
  assert.equal(handoff.managerStudio?.shared?.active, 1);
  assert.equal(handoffControl(handoff).managerStudio?.shared?.active, 0);
  assert.equal(setSharedOperators(handoff, []).managerStudio?.shared, undefined);
});
test("scoreline calibration is deterministic and leaves the career untouched", () => {
  const c = createCareer("Calibration QA", "WPR");
  const next = c.fixtures.find(f => !f.played && (f.homeClubId === c.clubId || f.awayClubId === c.clubId))!;
  const before = JSON.stringify(c);
  const sample = runMatchCalibration(c, next.homeClubId, next.awayClubId, 1000);
  assert.deepEqual(sample, runMatchCalibration(c, next.homeClubId, next.awayClubId, 1000));
  assert.equal(sample.home + sample.away + sample.draws, 1000);
  const styles = compareTacticalStyles(c,next.homeClubId,next.awayClubId,100);
  assert.equal(styles.length,3);
  assert.ok(styles.every(s => s.wins+s.draws+s.losses === 100));
  assert.deepEqual(styles,compareTacticalStyles(c,next.homeClubId,next.awayClubId,100));
  assert.ok(Math.abs(sample.homeGoals - sample.expectedHome) < .25);
  assert.equal(getTeamTacticalExecution(c).individuals.length, 11);
  assert.equal(JSON.stringify(c), before);
});
