import test from "node:test";
import assert from "node:assert/strict";
import { canOpenSupporterEvent, getSupporterConcern, type SupporterEvent } from "./supporter-events";

test("concerns distinguish ticket protests, leadership disputes and celebrations", () => {
  const base = { ticketRatio: 1, manager: 60, ownership: 60, confidence: 60 };
  assert.equal(getSupporterConcern(base), null);
  assert.equal(getSupporterConcern({ ...base, ticketRatio: 1.5 }), "ticket-prices");
  assert.equal(getSupporterConcern({ ...base, ownership: 30 }), "ownership");
  assert.equal(getSupporterConcern({ ...base, manager: 30 }), "results");
  assert.equal(getSupporterConcern({ ...base, manager: 80, confidence: 90 }), "celebration");
});

test("supporter requests cannot spam the club or reopen immediately", () => {
  const event: SupporterEvent = { id: "a", date: "2026-07-01", kind: "ticket-prices", status: "Open" };
  assert.equal(canOpenSupporterEvent([event], "results", "2026-08-01"), false);
  const resolved = { ...event, status: "Resolved" as const };
  assert.equal(canOpenSupporterEvent([resolved], "ticket-prices", "2026-07-20"), false);
  assert.equal(canOpenSupporterEvent([resolved], "ticket-prices", "2026-07-29"), true);
});
