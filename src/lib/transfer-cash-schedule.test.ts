import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { transferCashSchedule } from "./transfer-cash-schedule";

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
