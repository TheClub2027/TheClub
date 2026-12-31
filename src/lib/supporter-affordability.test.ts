import test from "node:test";
import assert from "node:assert/strict";
import { affordableTicketDemand, localTicketAffordability } from "./supporter-affordability";

test("local purchasing power changes the price threshold for attendance", () => {
  assert.equal(localTicketAffordability(" England "), 1);
  assert.equal(localTicketAffordability("Nigeria"), 0.55);
  assert.equal(localTicketAffordability("Brazil"), 0.75);
  assert.ok(affordableTicketDemand(20, 20, 0.55, 75) < affordableTicketDemand(20, 20, 1, 75));
  assert.equal(affordableTicketDemand(11, 20, 0.55, 75), 1);
});

test("demand remains bounded and responds to concessions", () => {
  assert.ok(affordableTicketDemand(8, 20, 0.55, 75) > affordableTicketDemand(11, 20, 0.55, 75));
  assert.ok(affordableTicketDemand(1000, 20, 0.55, 100) >= 0.05);
  assert.ok(affordableTicketDemand(0, 20, 1, 100) <= 1.18);
  assert.ok(affordableTicketDemand(80, 20, 1, 90) * 80 < affordableTicketDemand(20, 20, 1, 90) * 20);
});
