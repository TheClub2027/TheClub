import assert from "node:assert/strict";
import test from "node:test";
import { buildMonthlyProfitAndLoss } from "./finance-report";

test("debt principal reduces statement cash without reducing operating profit", () => {
  const [period] = buildMonthlyProfitAndLoss([{ date: "2026-08-08", breakdown: [
    { category: "Income", label: "Gate receipts", amount: 1000 },
    { category: "Expenditure", label: "Player wages", amount: 600 },
    { category: "Expenditure", label: "Debt repayment", amount: 150 },
  ] }], "2026-08-09");
  assert.equal(period.net, 400);
  assert.equal(period.expenditure, 600);
  assert.equal(period.financingOutflow, 150);
  assert.equal(period.cashMovement, 250);
  assert.deepEqual(period.financingLines, [{ label: "Debt repayment", amount: 150 }]);
});

test("groups itemised operating statements by month and reconciles income less expenditure", () => {
  const report = buildMonthlyProfitAndLoss([
    { date: "08 Aug", breakdown: [
      { category: "Income", label: "Gate receipts", amount: 1_000 },
      { category: "Expenditure", label: "Player wages", amount: 600 },
    ] },
    { date: "01 Aug", breakdown: [
      { category: "Income", label: "Gate receipts", amount: 500 },
      { category: "Income", label: "Sponsorship income", amount: 300 },
      { category: "Expenditure", label: "Player wages", amount: 200 },
    ] },
  ], "2026-08-09");

  assert.equal(report.length, 1);
  assert.equal(report[0].label, "Aug 2026");
  assert.equal(report[0].income, 1_800);
  assert.equal(report[0].expenditure, 800);
  assert.equal(report[0].net, 1_000);
  assert.equal(report[0].statements, 2);
  assert.deepEqual(report[0].incomeLines, [
    { label: "Gate receipts", amount: 1_500 },
    { label: "Sponsorship income", amount: 300 },
  ]);
});

test("infers year rollover for legacy day and month dates in a newest-first ledger", () => {
  const report = buildMonthlyProfitAndLoss([
    { date: "05 Jan", breakdown: [{ category: "Income", label: "Gate receipts", amount: 800 }] },
    { date: "20 Dec", breakdown: [{ category: "Income", label: "Gate receipts", amount: 500 }] },
  ], "2027-01-06");

  assert.deepEqual(report.map((month) => [month.label, month.income]), [
    ["Jan 2027", 800],
    ["Dec 2026", 500],
  ]);
});

test("excludes non-itemised financing and out-of-period statements from operating P&L", () => {
  const report = buildMonthlyProfitAndLoss([
    { date: "Today", breakdown: [{ category: "Income", label: "Gate receipts", amount: 700 }] },
    { date: "Today", breakdown: undefined },
    { date: "01 Jan 2025", breakdown: [{ category: "Income", label: "Gate receipts", amount: 900 }] },
  ], "2026-07-01", 12);

  assert.equal(report.length, 1);
  assert.equal(report[0].label, "Jul 2026");
  assert.equal(report[0].income, 700);
});

test("returns no periods for an invalid career date or window", () => {
  assert.deepEqual(buildMonthlyProfitAndLoss([], "not-a-date"), []);
  assert.deepEqual(buildMonthlyProfitAndLoss([], "2026-07-01", 0), []);
});
