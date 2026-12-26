import test from "node:test";
import assert from "node:assert/strict";
import { appendMediaEvent, delegatedMediaEvent, mediaAttention, mediaSentiment, mediaForClub, updateClubMedia } from "./media-career";
import { activePressJournalist, answerPressConferenceQuestion, createCareer, delegatePressConference, getMediaOffice, getNextFixture, getPressConferenceQuestion, normalizeCareer, recordMediaOfficeAction } from "./game";

test("attention rises with stature, losses and cup runs", () => {
  assert.ok(mediaAttention(85, 80, []) > mediaAttention(35, 30, []));
  assert.ok(mediaAttention(35, 30, ["L", "L"], true) > mediaAttention(35, 30, []));
});
test("delegation escalates and events are idempotent", () => {
  let state = delegatedMediaEvent(undefined, "a", "2026-07-01");
  state = delegatedMediaEvent(state, "b", "2026-07-02");
  state = delegatedMediaEvent(state, "c", "2026-07-03");
  assert.equal(state.delegated, 3);
  assert.ok(state.events[2].scrutiny > 0);
  assert.deepEqual(delegatedMediaEvent(state, "c", "2026-07-03"), state);
  assert.deepEqual(appendMediaEvent(state, state.events[2]), state);
  assert.ok(mediaSentiment(state, "2026-07-03", 75).score < 75);
  const later = delegatedMediaEvent(state, "d", "2026-09-01");
  assert.equal(later.events.at(-1)?.scrutiny, 0);
});

test("media history and bans stay with the club after a move", () => {
  const event = { id: "ban", date: "2026-07-01", kind: "Ban" as const, detail: "Boundary", sentiment: -3, board: 0, supporters: 0, squad: 0, scrutiny: 3 };
  let state = updateClubMedia(undefined, "first", event, "journalist-12");
  state = updateClubMedia(state, "second", { ...event, id: "statement", kind: "Statement", sentiment: 0 });
  assert.deepEqual(mediaForClub(state, "first").bannedIds, ["journalist-12"]);
  assert.deepEqual(mediaForClub(state, "second").bannedIds, []);
  assert.equal(mediaSentiment(mediaForClub(state, "second"), "2026-07-01", 75).score, 75);
});
test("interviews, bans and apologies survive save migration", () => {
  let career = createCareer("Media office QA", "WPR");
  const fixture = getNextFixture(career)!;
  const journalist = activePressJournalist(career, fixture.id);
  career = recordMediaOfficeAction(career, "Ban", "A boundary has been set.", journalist.id);
  assert.notEqual(activePressJournalist(career, fixture.id).id, journalist.id);
  career = recordMediaOfficeAction(career, "Apology", "I regret my comments.");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)));
  assert.deepEqual(restored.mediaCareer, career.mediaCareer);
  assert.equal(getMediaOffice(restored).drivers.length, 2);
  assert.notEqual(delegatePressConference(restored, fixture.id), restored);
  let interview = restored;
  for (let i = 0; i < 7; i++) {
    const q = getPressConferenceQuestion(interview, fixture.id);
    if (!q) break;
    interview = answerPressConferenceQuestion(interview, fixture.id, q.options[0].id);
  }
  assert.ok(interview.mediaCareer?.events.some(e => e.id === `interview:${fixture.id}`));
});
