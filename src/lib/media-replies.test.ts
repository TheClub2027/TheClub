import test from "node:test";
import assert from "node:assert/strict";
import { evaluateMediaReply, replyToneForAnswer } from "./media-replies";

test("media tone effects depend on form, sensitivity and journalist credibility", () => {
  const context = { poorForm: false, sensitive: false, credibility: 60, trust: 50 };
  assert.ok(evaluateMediaReply("happy", context).morale > 0);
  assert.ok(evaluateMediaReply("happy", { ...context, poorForm: true }).pressure > evaluateMediaReply("happy", context).pressure);
  assert.ok(evaluateMediaReply("humorous", { ...context, sensitive: true }).trust < evaluateMediaReply("humorous", context).trust);
  assert.ok(evaluateMediaReply("angry", { ...context, credibility: 90 }).pressure > evaluateMediaReply("angry", context).pressure);
  assert.equal(replyToneForAnswer("tone-no-comment"), "no-comment");
  assert.equal(replyToneForAnswer("unknown"), undefined);
});
