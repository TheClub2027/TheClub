import assert from "node:assert/strict";
import test from "node:test";
import { answerPressConferenceQuestion, createCareer, getNextFixture, getPressConferenceQuestion, getTeamTalkStatement, MANAGER_TEAM_TALK_OPTIONS } from "./game";
import { getConnectedStandBounds } from "./stadium-designs";

test("connected straight decks stop at their own corner joins", () => {
  const corners = { northWest: true, northEast: false, southWest: false, southEast: true };
  assert.deepEqual(getConnectedStandBounds("north", 64, corners), { min: -48, max: 64 });
  assert.deepEqual(getConnectedStandBounds("south", 64, corners), { min: -64, max: 48 });
  assert.deepEqual(getConnectedStandBounds("east", 42, corners), { min: -42, max: 30 });
  assert.deepEqual(getConnectedStandBounds("west", 42, corners), { min: -30, max: 42 });
  assert.deepEqual(getConnectedStandBounds("north", 44, corners), { min: -48, max: 44 });
});

test("dressing room messages have distinct wording for every match phase", () => {
  assert.equal(MANAGER_TEAM_TALK_OPTIONS.length, 15);
  for (const option of MANAGER_TEAM_TALK_OPTIONS) {
    assert.equal(getTeamTalkStatement(option.id, "pre-match"), option.preMatch);
    assert.equal(getTeamTalkStatement(option.id, "half-time"), option.halfTime);
    assert.equal(getTeamTalkStatement(option.id, "post-match"), option.postMatch);
    assert.equal(new Set([option.preMatch, option.halfTime, option.postMatch]).size, 3);
  }
});

test("press interview follows the manager's previous answers", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const fixture = getNextFixture(career)!;
  let a = answerPressConferenceQuestion(career, fixture.id, "demand-more");
  let b = answerPressConferenceQuestion(career, fixture.id, "back-players");
  assert.notEqual(a, career);
  assert.match(getPressConferenceQuestion(a, fixture.id)!.prompt, /stronger response/);
  assert.match(getPressConferenceQuestion(b, fixture.id)!.prompt, /backed the squad/);
  a = answerPressConferenceQuestion(a, fixture.id, "adapt-plan");
  b = answerPressConferenceQuestion(b, fixture.id, "take-game");
  a = answerPressConferenceQuestion(a, fixture.id, "earn-place");
  b = answerPressConferenceQuestion(b, fixture.id, "back-player");
  assert.match(getPressConferenceQuestion(a, fixture.id)!.prompt, /recruitment/);
  assert.match(getPressConferenceQuestion(b, fixture.id)!.prompt, /offer/);
});
