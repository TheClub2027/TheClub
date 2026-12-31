import test from "node:test";
import assert from "node:assert/strict";
import { assessWrittenJobAnswer } from "./job-interview-assessment";

test("board interviews assess relevance to the actual question", () => {
  const answer = "I would review the squad and assess the players before changing the training plan.";
  assert.ok(assessWrittenJobAnswer(2, answer) > assessWrittenJobAnswer(7, answer));
  assert.ok(assessWrittenJobAnswer(7, "I would protect the wage budget and recruit affordable players for weak positions.") >
    assessWrittenJobAnswer(7, "I will spend whatever it costs and ignore the budget."));
  assert.equal(assessWrittenJobAnswer(2, "No comment"), 4);
  assert.equal(assessWrittenJobAnswer(2, "You are an idiot"), 2);
});
