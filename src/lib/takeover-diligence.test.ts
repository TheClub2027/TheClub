import test from "node:test";
import assert from "node:assert/strict";
import { assessTakeoverRisks } from "./takeover-diligence";
const base = { reviewedSeason: 1, cash: 100000, debt: 0, weeklyPayroll: 10000, wageBudget: 12000, transferBudget: 50000, transferPayables: 0, transferReceivables: 0, stadiumCapacity: 5000, groundCondition: 80, squadSize: 25, operatingNet: 10000 };
test("diligence identifies cash, payroll, debt, ground and operating risks", () => {
  const report = assessTakeoverRisks({ ...base, cash: 100, debt: 500000, wageBudget: 5000, groundCondition: 40, operatingNet: -100 });
  assert.equal(report.findings.filter(f => f.severity === "high").length, 4);
  assert.equal(report.findings.at(-1)?.severity, "medium");
  assert.equal(assessTakeoverRisks(base).findings.find(f => f.label === "Pitch condition")?.severity, "low");
});
