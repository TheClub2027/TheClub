import test from "node:test";
import assert from "node:assert/strict";
import type { Stadium } from "./game";
import { constructionPaymentDue, constructionPaymentSchedule, forecastConstructionPayments, getConstructionFinance, getConstructionFunding } from "./stadium-finance";

const project: NonNullable<Stadium["project"]> = { name: "Stand", cost: 1000000, weeksLeft: 10, totalWeeks: 10,
  upgrades: { capacity: 20000 }, finance: { paid: 300000, total: 1000000 } };

test("commissioning preserves reserves and exposes future commitments", () => {
  const funded = getConstructionFunding(1000000, 400000, 100000);
  assert.equal(funded.canCommission, true);
  assert.equal(funded.remaining, 700000);
  assert.equal(funded.shortfall, 0);
  const short = getConstructionFunding(1000000, 399999, 100000);
  assert.equal(short.canCommission, false);
  assert.equal(short.shortfall, 1);
  assert.equal(getConstructionFunding(1000000, 50000, 100000).shortfall, 350000);
});

test("milestone payments reconcile exactly and never charge twice", () => {
  assert.equal(constructionPaymentSchedule(1234567).reduce((n, p) => n + p.amount, 0), 1234567);
  assert.equal(constructionPaymentDue(project, 6), 0);
  assert.equal(constructionPaymentDue(project, 5), 400000);
  const paid = { ...project, weeksLeft: 5, finance: { paid: 700000, total: 1000000 } };
  assert.equal(constructionPaymentDue(paid, 4), 0);
  assert.equal(constructionPaymentDue(paid, 0), 300000);
});

test("forecast assigns calendar milestones and excludes already paid amounts", () => {
  const dates = Array.from({ length: 10 }, (_, i) => `2026-07-${String(i + 1).padStart(2, "0")}`);
  assert.deepEqual(forecastConstructionPayments(project, dates, dates[0]), [
    { date: "2026-08-05", amount: 400000 }, { date: "2026-09-09", amount: 300000 }
  ]);
  const paid = { ...project, weeksLeft: 5, finance: { paid: 700000, total: 1000000 } };
  assert.equal(forecastConstructionPayments(paid, dates, dates[0]).reduce((n, p) => n + p.amount, 0), 300000);
});

test("legacy projects remain fully paid", () => {
  const legacy = { ...project, finance: undefined };
  assert.equal(getConstructionFinance(legacy).paid, legacy.cost);
  assert.equal(constructionPaymentDue(legacy, 0), 0);
});

test("short projects collect all remaining milestones at handover", () => {
  const short = { ...project, weeksLeft: 1, totalWeeks: 1 };
  assert.equal(constructionPaymentDue(short, 0), 700000);
});
