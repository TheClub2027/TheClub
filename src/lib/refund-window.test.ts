import test from "node:test";
import assert from "node:assert/strict";
import { cancellationWindow } from "./refund-window";

test("counts calendar days starting after purchase and includes the final day", () => {
  const purchase = "2026-12-01T15:00:00Z";
  assert.deepEqual(cancellationWindow(purchase, new Date("2026-12-01T16:00:00Z")), { deadline: "2026-12-15", daysRemaining: 14, pastEstimate: false });
  assert.deepEqual(cancellationWindow(purchase, new Date("2026-12-15T23:59:00Z")), { deadline: "2026-12-15", daysRemaining: 0, pastEstimate: false });
  assert.equal(cancellationWindow(purchase, new Date("2026-12-16T00:00:00Z"))?.pastEstimate, true);
});

test("unknown and future purchase dates do not invent a deadline", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  assert.equal(cancellationWindow(null, now), null);
  assert.equal(cancellationWindow("invalid", now), null);
  assert.equal(cancellationWindow("2026-12-02T00:00:00Z", now), null);
});
