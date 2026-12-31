import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getCalendarDate, addCalendarDays } from "./game";
import { applyManagerPhilosophy, getConversationContext, getLoanDesk, getMatchDebrief, getOppositionDesk, getStaffMeeting, holdManagementConversation, saveManagerPhilosophy } from "./management-desk";

test("private meetings persist effects, respect cooldown and create real promises", () => {
  const career = createCareer("Meeting QA", "WPR");
  const playerId = career.lineup[0];
  const next = holdManagementConversation(career, playerId, "Playing time", "Promise starts");
  assert.notEqual(next, career);
  assert.equal(career.managementConversations, undefined);
  assert.equal(getConversationContext(next, playerId)?.promise?.kind, "Regular starts");
  assert.equal(getConversationContext(next, playerId)?.cooldown, true);
  assert.equal(holdManagementConversation(next, playerId, "Form", "Encourage"), next);
  const later = { ...next, calendarDate: addCalendarDays(getCalendarDate(next), 3) };
  assert.equal(getConversationContext(later, playerId)?.cooldown, false);
});

test("philosophy is scoped and explicitly applied to tactics", () => {
  const career = createCareer("Philosophy QA", "WPR");
  const saved = saveManagerPhilosophy(career, { identity: "Counter attack", pathway: "Youth first", recruitment: "Develop talent" });
  assert.equal(saved.style, career.style);
  const applied = applyManagerPhilosophy(saved);
  assert.equal(applied.style, "Counter attack");
  assert.equal(applied.tacticalPhasePlan?.offBall, "Low block");
  assert.equal(applyManagerPhilosophy({ ...saved, clubId: "other" }).style, career.style);
});

test("management desks handle an opening season without invented match evidence", () => {
  const career = createCareer("Desk QA", "WPR");
  assert.equal(getStaffMeeting(career).length, 5);
  assert.ok(getOppositionDesk(career));
  assert.equal(getMatchDebrief(career), null);
  assert.deepEqual(getLoanDesk(career), []);
});
