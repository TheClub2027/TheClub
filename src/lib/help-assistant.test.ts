import test from "node:test";
import assert from "node:assert/strict";
import { findHelpTopics, localHelpAnswer } from "./help-assistant";

test("support guide routes refunds to human review", () => {
  assert.equal(findHelpTopics("I need a refund")[0]?.title, "Purchases and Refunds");
  assert.match(localHelpAnswer("refund"), /cannot issue a refund/);
});

test("unknown questions offer a support path", () => {
  assert.match(localHelpAnswer("unrecognised question"), /support request/);
  assert.equal(findHelpTopics("restore my save")[0]?.title, "Saving and Recovery");
});
