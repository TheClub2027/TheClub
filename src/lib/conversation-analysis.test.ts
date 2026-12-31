import test from "node:test";
import assert from "node:assert/strict";
import { analyseConversation, conversationFollowUp } from "./conversation-analysis";
import { createCareer, getNextFixture, getPressConferenceQuestion, answerPressConferenceQuestion, recordMediaOfficeAction, recordPlayerConversation } from "./game";

test("written responses recognise topics, tone and common obfuscation", () => {
  assert.equal(analyseConversation("I trust the players and our tactical plan.").tone, "supportive");
  assert.equal(analyseConversation("You are a f*cking idiot").tone, "hostile");
  assert.equal(analyseConversation("I cannot discuss the transfer.").tone, "evasive");
  assert.match(conversationFollowUp("We will change our formation and press.", ""), /tactical/);
});

test("written interviews and statements affect the career", () => {
  const career = createCareer("Conversation QA", "WPR");
  const fixture = getNextFixture(career)!;
  const question = getPressConferenceQuestion(career, fixture.id)!;
  const next = answerPressConferenceQuestion(career, fixture.id, question.options[0].id, "We will improve our defensive shape.");
  assert.equal(next.pressConferenceSessions?.[fixture.id].answers[0].written, true);
  assert.match(getPressConferenceQuestion(next, fixture.id)!.prompt, /tactical/);
  const hostile = recordMediaOfficeAction(career, "Statement", "You are a fucking idiot.");
  assert.ok((hostile.pressPressure ?? 0) > (career.pressPressure ?? 0));
  assert.match(hostile.news[0].headline, /scrutiny/);
  const player = career.players.find(p => p.clubId === career.clubId && !p.retired)!;
  const talked = recordPlayerConversation(career, player.id, "I trust you and support your development.");
  assert.equal(talked.relationshipMemory?.[0].subjectId, player.id);
});
