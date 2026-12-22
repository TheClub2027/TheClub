import test from "node:test";
import assert from "node:assert/strict";
import { recordStakeholderSnapshot, stakeholderTrend } from "./stakeholder-history";
import { negotiateManagerOffer, type Career } from "./game";

test("stakeholder history is idempotent and scoped to the club", () => {
  const base = { id: "a", clubId: "one", date: "2026-07-01", reason: "Result", board: 60, supporters: 65, squad: 70, media: 55, pressure: 20 };
  const history = recordStakeholderSnapshot([base], base);
  assert.equal(history.length, 1);
  const updated = recordStakeholderSnapshot(history, { ...base, id: "b", date: "2026-07-09", board: 66 });
  assert.equal(stakeholderTrend(updated, "one", "2026-07-09").change?.board, 6);
  assert.equal(stakeholderTrend(updated, "two", "2026-07-09").entries.length, 0);
});

test("invalid negotiations cannot change a career", () => {
  const career = { pendingJobInterview: { status: "offered" } } as Career;
  assert.equal(negotiateManagerOffer(career, 1000, 2), career);
});
