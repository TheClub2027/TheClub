import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { transferCashSchedule, transferCashBetween, transferInstallmentRows } from "./transfer-cash-schedule";

test("scheduled transfer cash separates receipts, payments and contingent exposure", () => {
  const career = { players: [{ id: "p", name: "Player" }], transferInstallments: [
    { buyerClubId: "mine", sellerClubId: "other", playerName: "A", nextDueDate: "2026-07-01", installmentsRemaining: 2, installmentAmount: 100, finalInstallmentAmount: 80 },
    { buyerClubId: "other", sellerClubId: "mine", playerName: "B", nextDueDate: "2026-07-02", installmentsRemaining: 1, installmentAmount: 50, finalInstallmentAmount: 50 }
  ], transferContingencies: [{ buyerClubId: "mine", playerId: "p", milestonePaid: false, milestoneFee: 25, milestoneAppearances: 10 }] } as unknown as Career;
  const result = transferCashSchedule(career, "mine", "2026-07-01");
  assert.equal(result.payable, 180); assert.equal(result.receivable, 50);
  assert.deepEqual(result.rows.map(row => row.amount), [-100, 50, -80]);
  assert.equal(result.exposure[0].amount, 25);
});

test("overdue cash is included once in the first forecast period and never in later periods", () => {
  const plan = { buyerClubId: "mine", sellerClubId: "other", playerName: "A", nextDueDate: "2026-06-15",
    installmentsRemaining: 3, installmentAmount: 100, finalInstallmentAmount: 80 } as NonNullable<Career["transferInstallments"]>[number];
  const career = { transferInstallments: [plan] };
  assert.deepEqual(transferInstallmentRows(plan, "2026-08-31").map(row => row.date), ["2026-06-15", "2026-07-15", "2026-08-14"]);
  assert.deepEqual(transferCashBetween(career, "mine", "2026-07-01", "2026-07-31", true), { receipts: 0, payments: 200 });
  assert.deepEqual(transferCashBetween(career, "other", "2026-07-01", "2026-07-31", true), { receipts: 200, payments: 0 });
  assert.deepEqual(transferCashBetween(career, "mine", "2026-08-01", "2026-08-31"), { receipts: 0, payments: 80 });
  assert.deepEqual(transferInstallmentRows({ ...plan, nextDueDate: "invalid" }, "2026-08-31"), []);
});

test("selling clubs see unpaid conditional receipts separately from guaranteed cash", () => {
  const career = { players: [{ id: "p", name: "Player" }], transferContingencies: [{ buyerClubId: "buyer", sellerClubId: "seller", playerId: "p",
    milestonePaid: false, milestoneFee: 100, milestoneAppearances: 20, paidPerformanceBonuses: [0],
    performanceBonuses: [{ trigger: "Goals", threshold: 5, amount: 50 }, { trigger: "League title", amount: 75 }] }] } as unknown as Career;
  const seller = transferCashSchedule(career, "seller", "2026-07-01");
  assert.equal(seller.receivable, 0);
  assert.deepEqual(seller.contingentReceipts.map(r => [r.trigger, r.amount]), [["Appearances", 100], ["League title", 75]]);
  assert.equal(transferCashSchedule(career, "buyer", "2026-07-01").contingentReceipts.length, 0);
});

test("legacy zero-value instalments do not block the final payment", () => {
  const plan = { id: "t", playerId: "p", buyerClubId: "mine", sellerClubId: "other", playerName: "A",
    nextDueDate: "2026-07-01", installmentsRemaining: 3, installmentAmount: 0, finalInstallmentAmount: 1 };
  assert.deepEqual(transferInstallmentRows(plan, "2026-08-31").map(row => row.amount), [0, 0, 1]);
  assert.deepEqual(transferCashBetween({ transferInstallments: [plan] }, "mine", "2026-07-01", "2026-08-31"), { receipts: 0, payments: 1 });
  const career = { players: [], transferInstallments: [plan] } as unknown as Career;
  assert.deepEqual(transferCashSchedule(career, "mine", "2026-07-01").rows.map(row => row.amount), [-1]);
});
