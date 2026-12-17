import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getNextFixture, getPressConferenceQuestion, answerPressConferenceQuestion, normalizeCareer } from "./game";

test("press replies change the next question and persist through saves", () => {
  let career = createCareer("Press tone test", "WPR");
  const fixture = getNextFixture(career)!;
  assert.ok(getPressConferenceQuestion(career, fixture.id)!.options.some(option => option.id === "tone-angry"));
  career = answerPressConferenceQuestion(career, fixture.id, "tone-angry");
  career = normalizeCareer(JSON.parse(JSON.stringify(career)));
  assert.match(getPressConferenceQuestion(career, fixture.id)!.prompt, /anger/);
  assert.equal(career.pressConferenceSessions![fixture.id].answers[0].answerId, "tone-angry");
  assert.equal(answerPressConferenceQuestion(career, fixture.id, "invalid"), career);
});
