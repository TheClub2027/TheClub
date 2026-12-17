import test from "node:test";
import assert from "node:assert/strict";
import { accrueManagerEarnings } from "./manager-earnings";
test("salary accrues by elapsed days once and stops while unemployed", () => {
  const contract = { clubId: "a", weeklyWage: 7000 };
  const first = accrueManagerEarnings(undefined, "2026-07-01", "2026-07-08", contract);
  assert.equal(first.balance, 7000);
  assert.equal(accrueManagerEarnings(first, "2026-07-01", "2026-07-08", contract), first);
  const unemployed = accrueManagerEarnings(first, "2026-07-08", "2026-07-15", null);
  const moved = accrueManagerEarnings(unemployed, "2026-07-15", "2026-07-22", { clubId: "b", weeklyWage: 14000 });
  assert.equal(moved.lifetimeGross, 21000);
  assert.equal(moved.entries[0].clubId, "b");
  assert.equal(moved.entries.length, 2);
});
