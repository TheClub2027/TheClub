import test from "node:test";
import assert from "node:assert/strict";
import { JOURNALIST_COUNT, PUNDIT_COUNT, getMediaPerson, selectPressJournalist, updateMediaRelationship } from "./media-personalities";
import { answerPressConferenceQuestion, createCareer, getNextFixture, getPressConferenceQuestion } from "./game";

test("the fictional media directory has stable identities and bounded credibility", () => {
  const people = [...Array.from({ length: JOURNALIST_COUNT }, (_, i) => getMediaPerson("Journalist", i)!),
    ...Array.from({ length: PUNDIT_COUNT }, (_, i) => getMediaPerson("Pundit", i)!)];
  assert.equal(new Set(people.map(person => person.id)).size, 6000);
  assert.equal(new Set(people.map(person => person.name)).size, 6000);
  assert.ok(people.every(person => !person.name.includes("undefined") && person.credibility >= 35 && person.credibility <= 96));
  assert.ok(new Set(people.map(person => person.personality)).size >= 5);
  assert.equal(getMediaPerson("Journalist", JOURNALIST_COUNT), null);
  assert.deepEqual(selectPressJournalist("WPR", "fixture-1"), selectPressJournalist("WPR", "fixture-1"));
});

test("media relationships retain statements and avoid counting a completed interview twice", () => {
  const person = getMediaPerson("Journalist", 20)!;
  const first = updateMediaRelationship(undefined, person, "WPR", "one", "honest-market", "We will be honest");
  assert.ok(first.trust > 50);
  assert.deepEqual(updateMediaRelationship(first, person, "WPR", "one", "no-comment", "No comment"), first);
  const second = updateMediaRelationship(first, person, "WPR", "two", "no-comment", "No comment");
  assert.equal(second.interactions, 2);
  assert.ok(second.trust < first.trust);
  assert.equal(second.lastStatement, "No comment");
});

test("finishing an interview saves the named journalist and their statement", () => {
  let career = createCareer("Media interview audit", "WPR");
  const fixture = getNextFixture(career)!;
  const journalist = selectPressJournalist(career.clubId, fixture.id);
  for (let i = 0; i < 7; i++) {
    const question = getPressConferenceQuestion(career, fixture.id);
    if (!question) break;
    assert.ok(question);
    career = answerPressConferenceQuestion(career, fixture.id, question.options[0].id);
  }
  const relationship = career.mediaRelationships?.[`${career.clubId}:${journalist.id}`];
  assert.equal(relationship?.interactions, 1);
  assert.ok(relationship?.lastStatement);
  assert.equal(career.news.find(item => item.id === `conference-response:${fixture.id}`)?.source, journalist.outlet);
});
