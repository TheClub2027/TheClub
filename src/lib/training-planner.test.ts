import test from "node:test";
import assert from "node:assert/strict";
import { defaultTrainingDay, individualSystemScore, learnSystemScore, systemKey, teamSystemScore, trainingWeekDates } from "./training-planner";
import { recommendIndividualTraining } from "./training-advice";
import { createCareer, getSystemFamiliarity, getTrainingSessionForDate, prepareSystemChange, runManagedTrainingWeek, setTrainingDay, setPlayerTraining, setIndividualTrainingPlan } from "./game";

test("calendar weeks and match days are stable", () => {
  assert.deepEqual(trainingWeekDates("2026-07-08"), ["2026-07-06","2026-07-07","2026-07-08","2026-07-09","2026-07-10","2026-07-11","2026-07-12"]);
  assert.equal(defaultTrainingDay("2026-07-11", true).focus, "Matchday");
  assert.equal(defaultTrainingDay("2026-07-12", false).focus, "Recovery");
});
test("system understanding varies by player and improves with practice", () => {
  const key = systemKey("4-3-3", "Possession");
  assert.equal(individualSystemScore({[key]: 90}, key),90);
  assert.ok(individualSystemScore({"4-4-2|High press":85},key) < 50);
  assert.ok(teamSystemScore(80,[90,90]) > teamSystemScore(80,[30,30]));
  assert.ok(learnSystemScore(40,2,80) > 40);
  assert.ok(learnSystemScore(99.9,10,99) <= 100);
});
test("plans persist, guide training and preserve previous systems", () => {
  const career = createCareer("Training QA","WPR");
  const date = "2026-07-06";
  const plan = { focus:"Tactical shape" as const, afternoon:"Possession" as const, load:"Normal" as const };
  const updated = setTrainingDay(career,date,plan);
  assert.deepEqual(getTrainingSessionForDate(updated,date),plan);
  assert.equal(setTrainingDay(career,"invalid",plan),career);
  const changed = prepareSystemChange(career,{...career,formation:"4-4-2"});
  assert.equal(changed.tacticalFamiliarity,30);
  assert.equal(prepareSystemChange(changed,{...changed,formation:career.formation}).tacticalFamiliarity,career.tacticalFamiliarity);
  const player = updated.players.find(p => p.clubId === updated.clubId && p.squadLevel === "First team")!;
  assert.ok(recommendIndividualTraining(updated,player).reason.length);
  assert.equal(recommendIndividualTraining(updated,{...player,condition:40}).focus,"Rest");
  const focused = setPlayerTraining(updated, player.id, "Technical");
  const tailored = setIndividualTrainingPlan(focused, player.id, "passing", "Intensive");
  const trainee = tailored.players.find(p => p.id === player.id)!;
  assert.equal(trainee.individualTrainingPlan?.priority, "passing");
  assert.equal(setIndividualTrainingPlan(tailored, player.id, "handling", "Focused"), tailored);
  const phaseKey = "In possession|" + player.id;
  tailored.phasePlayerPlans = { ...tailored.phasePlayerPlans, [phaseKey]: { role: "CM", instruction: "Balanced", familiarity: 40 } };
  const previousPlans = tailored.phasePlayerPlans;
  runManagedTrainingWeek(tailored,date);
  assert.ok((tailored.phasePlayerPlans[phaseKey]?.familiarity ?? 0) > 40);
  assert.equal(previousPlans[phaseKey].familiarity, 40);
  assert.ok((trainee.attributeTrainingProgress?.passing ?? 0) > (trainee.attributeTrainingProgress?.dribbling ?? 0));
  assert.ok(trainee.systemFamiliarity?.[systemKey(tailored.formation,tailored.style)] !== undefined);
  const reset = setPlayerTraining(tailored, player.id, "Rest");
  assert.equal(reset.players.find(p => p.id === player.id)?.individualTrainingPlan, undefined);
  assert.ok(getSystemFamiliarity(updated).team >= 0);
});
