import test from "node:test";
import assert from "node:assert/strict";
import { assessChairmanFit, chairmanPriorities, managerAdvert, assessFinalManagerCompetition, managerContractTerms, assessManagerTerms } from "./manager-recruitment";

test("final interviews compete against the recorded field and preserve legacy thresholds", () => {
  assert.equal(assessFinalManagerCompetition(60, 80).successful, true);
  const strongField = { count: 4, strongest: 88, shortlistThreshold: 80 };
  const close = assessFinalManagerCompetition(75, 78, strongField);
  assert.equal(close.required, 83);
  assert.equal(close.successful, false);
  assert.equal(assessFinalManagerCompetition(90, 85, strongField).successful, true);
  assert.equal(assessFinalManagerCompetition(99, 65, strongField).successful, false);
});

test("operating margins influence financial assessment only when recorded", () => {
  const evidence = { matches: 30, wins: 15, draws: 5, titles: 0, promotions: 0, youthDebuts: 0,
    transferProfit: 0, qualifications: 1, reputation: 65 };
  const priorities = chairmanPriorities("test-club");
  const financial = (operating?: { income: number; expenditure: number; wages: number; statements: number }) =>
    assessChairmanFit({ ...evidence, operating }, priorities, 65, 0, true).evidence.find(e => e.label === "Financial Record")!.value;
  assert.equal(financial(), 55);
  assert.ok(financial({ income: 100, expenditure: 70, wages: 40, statements: 10 }) > 55);
  assert.ok(financial({ income: 100, expenditure: 150, wages: 80, statements: 10 }) < 55);
  assert.ok(financial({ income: 100, expenditure: 70, wages: 40, statements: 1 }) < 65);
});
import { createUnemployedCareer, advanceCareerCalendarDay, getCalendarDate, normalizeCareer, negotiateManagerOffer, getManagerJobVacancies } from "./game";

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
  const clubId = getManagerJobVacancies(career, true)[0].id;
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

test("contract negotiations reflect remaining employment and board confidence", () => {
  const input = { clubReputation: 70, managerReputation: 70, assessment: 80, season: 3 };
  const unemployed = managerContractTerms(input);
  const employed = managerContractTerms({ ...input, currentContract: { weeklyWage: 10000, endSeason: 5 } });
  assert.equal(unemployed.compensation, 0);
  assert.equal(employed.compensation, 390000);
  assert.equal(managerContractTerms({ ...input, currentContract: { weeklyWage: 10000, endSeason: 10 } }).compensation, 520000);
  assert.equal(assessManagerTerms(employed, employed.baseWage, 3, 0).accepted, true);
  assert.equal(assessManagerTerms(employed, Math.round(employed.baseWage * 1.1), 3, 0).accepted, false);
  assert.equal(assessManagerTerms(managerContractTerms({ ...input, assessment: 55 }), employed.baseWage, 3, 0).accepted, false);
  assert.equal(assessManagerTerms(employed, employed.baseWage, 2, 3).accepted, true);
  assert.equal(assessManagerTerms(employed, employed.baseWage * 2, 2, 0).accepted, false);
});
