import test from "node:test";
import assert from "node:assert/strict";
import { assessChairmanFit, chairmanPriorities, managerAdvert } from "./manager-recruitment";
import { createUnemployedCareer, advanceCareerCalendarDay, getCalendarDate, normalizeCareer, negotiateManagerOffer } from "./game";

test("unemployed careers can advance and survive a reload", () => {
  const career = createUnemployedCareer("Unemployed QA", "WPR");
  assert.equal(career.unemployed, true);
  assert.equal(career.managerContract, null);
  assert.deepEqual(career.managerCareerHistory, []);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)));
  assert.deepEqual(restored.managerCareerHistory, []);
  const next = advanceCareerCalendarDay(restored);
  assert.ok(getCalendarDate(next.career) > getCalendarDate(career));
  assert.equal(next.career.unemployed, true);
  const clubId = career.clubId;
  const offered = { ...career, pendingJobInterview: { clubId, status: "offered" as const, questionIndex: 10, answers: [],
    offer: { weeklyWage: 20000, years: 2, compensation: 0, attempts: 0 } } };
  const rejected = negotiateManagerOffer(offered, 1000000, 3);
  assert.equal(rejected.pendingJobInterview?.offer?.attempts, 1);
  assert.equal(rejected.pendingJobInterview?.offer?.weeklyWage, 20000);
  assert.match(rejected.pendingJobInterview?.offer?.response ?? "", /declined/);
});

test("chairman priorities vary and experience gates prevent unearned jumps", () => {
  const evidence = { matches: 20, wins: 15, draws: 3, titles: 0, promotions: 0, youthDebuts: 8, transferProfit: 5e6, qualifications: 1, reputation: 70 };
  const priorities = chairmanPriorities("club-a");
  assert.notDeepEqual(priorities, chairmanPriorities("club-b"));
  assert.ok(assessChairmanFit(evidence, priorities, 90, 3, true).score <= 35);
  assert.equal(assessChairmanFit({ ...evidence, qualifications: 0 }, priorities, 90, 0, true).licenceGate, true);
  const fit = assessChairmanFit(evidence, { ...priorities, youth: 100 }, 65, 0, true);
  const less = assessChairmanFit({ ...evidence, youthDebuts: 0 }, { ...priorities, youth: 100 }, 65, 0, true);
  assert.ok(fit.score > less.score);
});
test("adverts have stable deadlines and salary ranges within the month", () => {
  const club = { id: "a", reputation: 65, targetPosition: 6, transferBudget: 500000 };
  const advert = managerAdvert(club, "2026-07-01");
  assert.deepEqual(advert, managerAdvert(club, "2026-07-02"));
  assert.ok(advert.salary[1] > advert.salary[0]);
  assert.equal(advert.budget, 500000);
});
