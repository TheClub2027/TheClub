import test from "node:test";
import { indexTrainingFixtures, isTrainingDate, isEditableTrainingPlan, type TrainingDayPlan } from "./training-planner";
import assert from "node:assert/strict";
import { defaultTrainingDay, fixtureAwareTrainingDay, individualSystemScore, learnSystemScore, systemKey, teamSystemScore, trainingWeekDates, withPriorSystemExperience } from "./training-planner";
import { recommendIndividualTraining } from "./training-advice";
import { createCareer, getSystemFamiliarity, getTrainingSessionForDate, getTrainingFocusAttributes, prepareSystemChange, runManagedTrainingWeek, setTrainingDay, setPlayerTraining, setIndividualTrainingPlan } from "./game";

test("calendar weeks and match days are stable", () => {
  assert.deepEqual(trainingWeekDates("2026-07-08"), ["2026-07-06","2026-07-07","2026-07-08","2026-07-09","2026-07-10","2026-07-11","2026-07-12"]);
  assert.equal(defaultTrainingDay("2026-07-11", true).focus, "Matchday");
  assert.equal(defaultTrainingDay("2026-07-12", false).focus, "Recovery");
});

test("training edits reject impossible dates, invalid sessions and manual matchdays", () => {
  const career = createCareer("Training validation QA", "WPR");
  const plan = { focus: "Possession", afternoon: "Recovery", load: "Normal" } as const;
  assert.equal(isTrainingDate("2028-02-29"), true);
  for (const date of ["2026-02-30", "2026-13-01", "2026-7-01", "invalid"]) {
    assert.equal(isTrainingDate(date), false);
    assert.equal(setTrainingDay(career, date, plan), career);
  }
  const invalid = { ...plan, afternoon: "Matchday" } as const;
  assert.equal(isEditableTrainingPlan(invalid), false);
  assert.equal(setTrainingDay(career, "2026-07-06", invalid), career);
  assert.equal(isEditableTrainingPlan({ ...plan, focus: "Unknown" } as unknown as TrainingDayPlan), false);
});
test("automatic training adapts to midweek matches and congestion across weeks", () => {
  const fixtures = ["2026-07-08", "2026-07-11"];
  assert.equal(fixtureAwareTrainingDay("2026-07-08", fixtures).plan.focus, "Matchday");
  assert.equal(fixtureAwareTrainingDay("2026-07-09", fixtures).reason, "Post-match recovery");
  assert.equal(fixtureAwareTrainingDay("2026-07-10", fixtures).plan.load, "Light");
  assert.equal(fixtureAwareTrainingDay("2026-07-07", fixtures).reason, "Pre-match preparation");
  assert.equal(fixtureAwareTrainingDay("2026-07-12", fixtures).plan.focus, "Recovery");
  assert.equal(fixtureAwareTrainingDay("2026-07-08", ["2026-07-07", "2026-07-09"]).reason, "Post-match recovery");
  assert.equal(fixtureAwareTrainingDay("2026-07-06", ["2026-07-20"]).reason, "Weekly programme");
  assert.equal(fixtureAwareTrainingDay("2026-07-07", ["bad-date"]).plan.load, "Intense");
});

test("fixture index includes both clubs and retains played dates for recovery", () => {
  const index = indexTrainingFixtures([
    { homeClubId: "a", awayClubId: "b", date: "2026-07-08" },
    { homeClubId: "b", awayClubId: "c", date: "2026-07-11" },
  ]);
  assert.deepEqual(index.get("b"), ["2026-07-08", "2026-07-11"]);
  assert.equal(fixtureAwareTrainingDay("2026-07-09", index.get("a")!).reason, "Post-match recovery");
  assert.equal(index.get("missing"), undefined);
});

test("system understanding varies by player and improves with practice", () => {
  const key = systemKey("4-3-3", "Possession");
  assert.equal(individualSystemScore({[key]: 90}, key),90);
  assert.ok(individualSystemScore({"4-4-2|High press":85},key) < 50);
  assert.ok(teamSystemScore(80,[90,90]) > teamSystemScore(80,[30,30]));
  assert.ok(learnSystemScore(40,2,80) > 40);
  assert.ok(learnSystemScore(99.9,10,99) <= 100);
});

test("new arrivals retain prior tactical education without overwriting recorded experience", () => {
  const prior = withPriorSystemExperience(undefined, "4-3-3", "Possession", 85, 8)!;
  assert.ok(prior["4-3-3|Possession"] >= 75);
  assert.ok(individualSystemScore(prior, "5-3-2|Counter attack") < prior["4-3-3|Possession"]);
  assert.equal(withPriorSystemExperience(prior, "4-4-2", "High press", 90, 1), prior);
  assert.equal(withPriorSystemExperience(undefined, undefined, undefined, 55, 1), undefined);
  const newcomer = individualSystemScore(prior, "5-3-2|Counter attack");
  assert.ok(teamSystemScore(85, [85, 85, newcomer]) < teamSystemScore(85, [85, 85, 85]));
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
  const advice = recommendIndividualTraining(updated,player);
  assert.ok(advice.reason.length);
  if (advice.priority) assert.ok(getTrainingFocusAttributes(advice.focus).includes(advice.priority));
  const keeper = updated.players.find(p => p.clubId === updated.clubId && p.position === "GK")!;
  const keeperAdvice = recommendIndividualTraining(updated, { ...keeper, attributes: { ...keeper.attributes!, commandOfArea: 1 } });
  assert.equal(keeperAdvice.focus, "Goalkeeping");
  assert.equal(keeperAdvice.priority, "commandOfArea");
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
