import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { advanceConstructionClock } from "./stadium-construction-clock";
import { forecastConstructionPayments } from "./stadium-finance";

const project = (): NonNullable<Stadium["project"]> => ({
  name: "Stand", weeksLeft: 3, totalWeeks: 3, cost: 1000000, upgrades: { capacity: 25000 },
  finance: { paid: 300000, total: 1000000 }, lastProgressDate: "2026-07-01"
});

test("calendar construction is independent of calls and pays exact milestones", () => {
  const batch = project(), daily = project();
  const result = advanceConstructionClock(batch, "2026-07-01", "2026-07-22", 700000);
  let paid = 0;
  for (let i = 1; i < 22; i++) {
    const from = "2026-07-" + String(i).padStart(2, "0");
    const to = "2026-07-" + String(i + 1).padStart(2, "0");
    paid += advanceConstructionClock(daily, from, to, 700000 - paid).paid;
  }
  assert.equal(result.completed, true);
  assert.equal(result.completedDate, "2026-07-22");
  assert.equal(result.paid, 700000);
  assert.equal(paid, result.paid);
  assert.equal(daily.progressDays, batch.progressDays);
  assert.equal(daily.finance?.paid, 1000000);
  assert.equal(advanceConstructionClock(daily, "2026-07-22", "2026-07-22", 0).paid, 0);
});

test("unfunded milestones pause work and do not accrue progress while stalled", () => {
  const p = project();
  assert.equal(advanceConstructionClock(p, "2026-07-01", "2026-07-12", 0).paid, 0);
  assert.equal(p.progressDays, 10);
  assert.equal(p.finance?.stalled, true);
  assert.equal(advanceConstructionClock(p, "2026-07-12", "2026-07-13", 400000).paid, 400000);
  assert.equal(p.progressDays, 11);
  assert.equal(p.finance?.stalled, false);
});

test("forecast uses calendar dates even when fixtures are clustered", () => {
  assert.deepEqual(forecastConstructionPayments(project(), ["2026-07-02", "2026-07-03"], "2026-07-01"), [
    { date: "2026-07-12", amount: 400000 }, { date: "2026-07-22", amount: 300000 }
  ]);
});

test("trading receipts can restart a stalled project during a bulk advance", () => {
  const batch = project(), daily = project();
  const accrued = (date: string) => Math.max(0, (Date.parse(date) - Date.parse("2026-07-01")) / 86400000) * 40000;
  const result = advanceConstructionClock(batch, "2026-07-01", "2026-08-10", 0, accrued);
  let paid = 0;
  for (let i = 1; i <= 40; i++) {
    const date = (n: number) => new Date(Date.UTC(2026, 6, 1 + n)).toISOString().slice(0, 10);
    paid += advanceConstructionClock(daily, date(i - 1), date(i), accrued(date(i - 1)) - paid,
      day => accrued(day) - accrued(date(i - 1))).paid;
  }
  assert.equal(result.completed, true);
  assert.equal(result.paid, paid);
  assert.equal(batch.progressDays, daily.progressDays);
});
