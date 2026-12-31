import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getAIManagerStartingXI, getRequiredManagerInboxActions } from "./game";
import { assessTacticalEvidence, decisionDestination, getDecisionQueue, getFinancialVariance, getTacticalEvidence, saveFinancialBaseline, type DecisionRoute } from "./decision-intelligence";

test("decision links open the workspace responsible for each action", () => {
  const routes: DecisionRoute[] = ["overview", "newsroom", "tactics", "fixtures", "transfers", "finance", "academy", "commercial", "people", "stadium", "squad", "manager-career", "calendar", "ownership", "medical"];
  for (const route of routes) assert.equal(decisionDestination(route), route === "people" ? "staff" : route === "ownership" ? "board" : route);
});

test("tactical evidence distinguishes missing and small samples from recorded observations", () => {
  const snapshot = { style: "High press" as const, formation: "4-3-3", mentality: "Balanced",
    defensiveLine: 70, tacticalPhasePlan: { onBall: "Quick combinations" as const, transition: "Counter-press" as const, offBall: "High press" as const } };
  const evidence = { passes: 8, accuracy: 75, progressive: 2, pressureAttempts: 4, pressureSuccess: 25, line: null, shapeSamples: 0 };
  assert.deepEqual(assessTacticalEvidence(undefined, evidence), []);
  const findings = assessTacticalEvidence(snapshot, evidence);
  assert.equal(findings.length, 2);
  assert.ok(findings.every(f => f.confidence === "Limited"));
  assert.match(findings[0].observation, /75%/);
  const recorded = assessTacticalEvidence(snapshot, { ...evidence, passes: 40, pressureAttempts: 12, line: 42, shapeSamples: 15 });
  assert.ok(recorded.every(f => f.confidence === "Recorded"));
  assert.match(recorded[2].observation, /42 m/);
  const missing = assessTacticalEvidence(snapshot, { ...evidence, accuracy: null, pressureSuccess: null });
  assert.ok(missing.every(f => f.observation.startsWith("No classified")));
});

test("decision desk uses live requirements and persists a season-scoped forecast baseline", () => {
  const career = createCareer("Evidence desk QA", "WPR");
  const club = career.clubs.find(c=>c.id === career.clubId)!;
  const aiClub = career.clubs.find(c=>c.id !== career.clubId)!;
  const aiLineup = getAIManagerStartingXI(career,aiClub.id);
  assert.equal(aiLineup.length,11);
  assert.ok(aiLineup.every(p=>!p.squadLevel || p.squadLevel === "First team"));
  for (const id of career.lineup) {
    const player = career.players.find(p=>p.id === id);
    assert.ok(player && (!player.squadLevel || player.squadLevel === "First team"));
  }
  for (const id of [club.captainId,club.viceCaptainId]) {
    const player = career.players.find(p=>p.id === id);
    assert.ok(player && player.clubId === club.id && (!player.squadLevel || player.squadLevel === "First team"));
  }
  const queue = getDecisionQueue(career);
  for (const message of getRequiredManagerInboxActions(career)) {
    assert.ok(queue.some(item => item.id === message.id && item.required));
  }
  const saved = saveFinancialBaseline(career);
  assert.equal(career.financialBaselines, undefined);
  const forecast = getFinancialVariance(saved);
  assert.equal(forecast.baseline?.net, forecast.net);
  assert.equal(forecast.income - forecast.expenditure, forecast.net);
  assert.deepEqual(forecast.incomeChanges, []);
  assert.deepEqual(forecast.expenditureChanges, []);
  const baseline = saved.financialBaselines![saved.clubId];
  const previous = { ...baseline, income:baseline.income-100, net:baseline.net-100, incomeBreakdown:{...baseline.incomeBreakdown, tickets:baseline.incomeBreakdown!.tickets-100} };
  const changed = getFinancialVariance({ ...saved, financialBaselines:{...saved.financialBaselines,[saved.clubId]:previous} });
  assert.equal(changed.incomeChanges?.[0].label, "tickets");
  assert.equal(changed.incomeChanges?.reduce((sum,d)=>sum+d.change,0), changed.income-previous.income);
  const removed = { ...baseline, incomeBreakdown: { ...baseline.incomeBreakdown, "Former sponsor": 250 } };
  const removal = getFinancialVariance({ ...saved, financialBaselines: { [saved.clubId]: removed } });
  assert.deepEqual(removal.incomeChanges?.find(d => d.label === "Former sponsor"),
    { label: "Former sponsor", amount: 0, previous: 250, change: -250 });
  const legacy = getFinancialVariance({ ...saved, financialBaselines:{[saved.clubId]:{season:saved.season,date:baseline.date,income:baseline.income,expenditure:baseline.expenditure,net:baseline.net}} });
  assert.equal(legacy.incomeChanges, null);
  assert.equal(getFinancialVariance({ ...saved, season:saved.season+1 }).baseline, null);
  assert.deepEqual(getDecisionQueue({ ...career, unemployed:true }), []);
  assert.ok(Array.isArray(getTacticalEvidence(career)));
});
