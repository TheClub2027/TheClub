import test from "node:test";
import assert from "node:assert/strict";
import { JOURNALIST_COUNT, PUNDIT_COUNT, JOURNALISTS_PER_COUNTRY, getMediaPerson, selectPressJournalist, updateMediaRelationship } from "./media-personalities";
import { activePressJournalist, answerPressConferenceQuestion, createCareer, getNextFixture, getPressConferenceQuestion, openContextualInterview, answerContextualInterview, getContextualInterviewJournalist, getContextualInterviewQuestion } from "./game";
import { WORLD_COUNTRIES } from "./world-leagues";

test("each country has a stable local press desk", () => {
  assert.ok(WORLD_COUNTRIES.length * JOURNALISTS_PER_COUNTRY <= JOURNALIST_COUNT);
  WORLD_COUNTRIES.forEach(({ country }, index) => {
    const desk = Array.from({ length: JOURNALISTS_PER_COUNTRY }, (_, i) =>
      getMediaPerson("Journalist", index * JOURNALISTS_PER_COUNTRY + i)!);
    assert.ok(desk.every(p => p.country === country && p.languages?.length));
    assert.equal(new Set(desk.map(p => p.name)).size, JOURNALISTS_PER_COUNTRY);
    assert.equal(selectPressJournalist("club", "fixture", country).country, country);
  });
});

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

test("written press answers affect the journalist's trust according to their tone", () => {
  const person = getMediaPerson("Journalist", 20)!;
  const hostile = updateMediaRelationship(undefined, person, "WPR", "one", "written-hostile", "You are an idiot", ["You are an idiot"]);
  const professional = updateMediaRelationship(undefined, person, "WPR", "two", "written-professional", "We will review the match", ["We will review the match"]);
  assert.ok(hostile.trust < 50);
  assert.ok(professional.trust > 50);
});

test("finishing an interview saves the named journalist and their statement", () => {
  let career = createCareer("Media interview audit", "WPR");
  const fixture = getNextFixture(career)!;
  const journalist = activePressJournalist(career, fixture.id);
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

test("contextual interviews preserve the reporter, actual questions and relationship across saves", () => {
  let career = createCareer("Contextual interview audit", "WPR");
  career = openContextualInterview(career, "New signing", "A new midfielder", "signing-test");
  let interview = career.contextualInterviews!.at(-1)!;
  const journalist = getContextualInterviewJournalist(career, interview);
  const id = interview.id;
  const prompts: string[] = [];
  while (!interview.completed) {
    const question = getContextualInterviewQuestion(career, interview)!;
    prompts.push(question.prompt);
    career = answerContextualInterview(career, id, question.options[0]);
    career = JSON.parse(JSON.stringify(career));
    interview = career.contextualInterviews!.at(-1)!;
    assert.ok(interview.answers.length === prompts.length);
  }
  assert.deepEqual(interview.questions, prompts);
  assert.equal(interview.journalistId, journalist.id);
  assert.equal(career.mediaRelationships?.[`${career.clubId}:${journalist.id}`]?.interactions, 1);
  assert.equal(career.news.find(n => n.id === "context-interview:" + id)?.source, journalist.outlet);
  assert.equal(answerContextualInterview(career, id, "No comment"), career);
});
