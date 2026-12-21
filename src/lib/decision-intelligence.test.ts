import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getAIManagerStartingXI, getRequiredManagerInboxActions } from "./game";
import { getDecisionQueue, getFinancialVariance, getTacticalEvidence, saveFinancialBaseline } from "./decision-intelligence";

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
  const legacy = getFinancialVariance({ ...saved, financialBaselines:{[saved.clubId]:{season:saved.season,date:baseline.date,income:baseline.income,expenditure:baseline.expenditure,net:baseline.net}} });
  assert.equal(legacy.incomeChanges, null);
  assert.equal(getFinancialVariance({ ...saved, season:saved.season+1 }).baseline, null);
  assert.deepEqual(getDecisionQueue({ ...career, unemployed:true }), []);
  assert.ok(Array.isArray(getTacticalEvidence(career)));
});
