
import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { applyRehabPlan, rehabRiskMultiplier } from "./rehab-planning";
import { assessMatchdayConditions, matchdayCapacity, pitchExecutionAdjustment } from "./stadium-operations";
import { financeStressScenarios } from "./finance-stress";
import { analyseConversation, conversationFollowUp } from "./conversation-analysis";
import { registrationWindowEvidence } from "./registration-calendar";
import { assessApplicantCompetition } from "./manager-recruitment";
import { appendOutcome, reviewOutcomes } from "./decision-outcomes";
import { scoutingReportAge } from "./scouting-report-age";

test("rehabilitation is chosen once and concussion cannot be accelerated", () => {
  const injured = { injury: "Hamstring strain", injuryWeeksRemaining: 3 };
  const fast = applyRehabPlan(injured, "Accelerated", "2026-07-01")!;
  assert.equal(fast.injuryWeeksRemaining, 2);
  assert.equal(applyRehabPlan({ ...injured, ...fast }, "Conservative", "2026-07-02"), null);
  assert.equal(applyRehabPlan({ injury: "Concussion", injuryWeeksRemaining: 2 }, "Accelerated", "2026-07-01"), null);
  assert.equal(rehabRiskMultiplier({ ...fast, injuryWeeksRemaining: 1 }, "2026-07-10"), 1);
  assert.equal(rehabRiskMultiplier({ ...fast, injuryWeeksRemaining: 0 }, "2026-07-20"), 1.8);
  assert.equal(rehabRiskMultiplier({ ...fast, injuryWeeksRemaining: 0 }, "2026-08-10"), 1);
});

test("stadium conditions are repeatable and infrastructure affects safe capacity", () => {
  const ground = { name: "Test Ground", capacity: 20000, tiers: 1, roof: "Open sky", pitchCondition: 55, drainage: 30,
    securityLevel: 0, concourseLevel: 0, siteRoadLevel: 0, transportHubLevel: 0, carPark: false } as Stadium;
  const improved = { ...ground, roof: "Cantilever", drainage: 90, securityLevel: 4, concourseLevel: 4,
    siteRoadLevel: 4, transportHubLevel: 4, carParkLevel: 4 } as Stadium;
  const a = assessMatchdayConditions(ground, "2026-07-10", "England");
  const b = assessMatchdayConditions(improved, "2026-07-10", "England");
  assert.deepEqual(a, assessMatchdayConditions(ground, "2026-07-10", "England"));
  assert.equal(a.weather, b.weather);
  assert.ok(matchdayCapacity(b) > matchdayCapacity(a));
  assert.equal(a.coveredShare, 0);
  assert.equal(b.coveredShare, 1);
  assert.ok(b.surface >= a.surface);
  assert.ok(pitchExecutionAdjustment(ground, "2026-07-10", "Possession") < pitchExecutionAdjustment(ground, "2026-07-10", "Counter attack"));
});

test("financial scenarios preserve the base and expose cash shortfalls", () => {
  const scenarios = financeStressScenarios({ closingBalance: 100, income: 1000, expenditure: 900,
    incomeBreakdown: { tickets: 400, programmes: 0, catering: 100, merchandise: 0, broadcast: 400, sponsors: 100 },
    expenditureBreakdown: { playerWages: 800, loanWages: 0, staffWages: 100, boardWages: 0, managerCompensation: 0 } });
  assert.equal(scenarios[1].closingBalance, 100);
  assert.equal(scenarios[0].closingBalance, 100 - 100 - 36);
  assert.equal(scenarios[0].fundingGap, 36);
  assert.ok(scenarios[2].closingBalance > 100);
});

test("media follow-ups reflect the answer and distinguish negated insults", () => {
  assert.equal(analyseConversation("He is not stupid. I trust the team.").abusive, false);
  assert.equal(analyseConversation("The referee is an idiot").tone, "hostile");
  assert.match(conversationFollowUp("Our pressing shape must improve", "Next?"), /tactical/i);
  assert.match(conversationFollowUp("No comment", "Next?"), /publicly/i);
});

test("registration and scouting evidence disclose uncertainty", () => {
  assert.equal(registrationWindowEvidence("England", "2026-07-01").current?.confirmed, true);
  assert.equal(registrationWindowEvidence("England", "2030-07-01").current?.confirmed, false);
  assert.equal(scoutingReportAge("2026-01-01", "2026-07-01").stale, true);
  assert.equal(scoutingReportAge(undefined, "2026-07-01").days, null);
});

test("board shortlists are deterministic and bounded", () => {
  const shortlist = assessApplicantCompetition("club", "2026-07", 70);
  assert.deepEqual(shortlist, assessApplicantCompetition("club", "2026-07", 70));
  assert.ok(shortlist.count >= 1 && shortlist.count <= 4);
  assert.ok(shortlist.shortlistThreshold >= 52 && shortlist.shortlistThreshold <= shortlist.strongest);
});

test("decision reviews wait for evidence and never apply twice", () => {
  const baseline = { balance: 100, boardTrust: 60, supporterConfidence: 50, attendance: 1000, homeMatches: 1 };
  const records = appendOutcome([], { clubId: "c", date: "2026-07-01", kind: "Ticket price", subject: "Home",
    immediate: "Changed", baseline });
  const after = { ...baseline, attendance: 2500, homeMatches: 2 };
  assert.equal(reviewOutcomes(records, "2026-07-10", after)[0].reviewed, undefined);
  const reviewed = reviewOutcomes(records, "2026-07-15", after);
  assert.match(reviewed[0].reviewed!, /1500|1,500/);
  assert.deepEqual(reviewOutcomes(reviewed, "2026-07-20", after), reviewed);
});

import { transferCashSchedule } from "./transfer-cash-schedule";
import { oppositionCounterplan } from "./opposition-counterplan";
import { summarizeOppositionEvidence } from "./opposition-evidence";

test("transfer cash schedules separate dated payments from conditional exposure", () => {
  const career = { players: [], transferInstallments: [
    { id: "p", playerId: "x", playerName: "Player", buyerClubId: "a", sellerClubId: "b",
      installmentAmount: 100, finalInstallmentAmount: 101, installmentsRemaining: 2, nextDueDate: "2026-07-01" }
  ], transferContingencies: [{ id: "c", playerId: "x", buyerClubId: "a", sellerClubId: "b",
    agreedDate: "2026-06-01", agreedSeason: 1, milestonePaid: false, milestoneFee: 500, milestoneAppearances: 20, sellOnPercent: 10 }] };
  const buyer = transferCashSchedule(career, "a", "2026-07-01");
  const seller = transferCashSchedule(career, "b", "2026-07-01");
  assert.equal(buyer.payable, 201);
  assert.equal(seller.receivable, 201);
  assert.equal(buyer.exposure[0].amount, 500);
  assert.equal(buyer.rows.length, 2);
  assert.equal(seller.exposure.length, 0);
});

test("opponent counterplans disclose sample strength and tactical trade-offs", () => {
  const evidence = summarizeOppositionEvidence(Array.from({ length: 4 }, () => ({
    home: true, style: "Possession", formation: "4-3-3", possession: 60
  })));
  const plan = oppositionCounterplan("Possession", evidence, 45);
  assert.equal(plan.confidence, "Moderate");
  assert.match(plan.tradeOff, /fatigue/i);
  assert.match(plan.caution, /familiarity/i);
  assert.equal(oppositionCounterplan("High press", summarizeOppositionEvidence([]), 80).confidence, "Low");
});
