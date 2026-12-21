import test from "node:test";
import assert from "node:assert/strict";
import { createCareer } from "./game";
import { balanceNewsEdition, getRegionalNewsDesk, isUnplayedTableStory } from "./news-desk";

test("exclude unplayed standings reports without suppressing genuine results", () => {
  assert.equal(isUnplayedTableStory({ id: "weekly-desk-s1-w1", headline: "Club set the pace", body: "After 0 of 46 rounds, Club sit first." }), true);
  assert.equal(isUnplayedTableStory({ id: "old", headline: "Club sits top of the league after 0 games", body: "" }), true);
  assert.equal(isUnplayedTableStory({ id: "weekly-desk-s1-w2", headline: "Club set the pace", body: "After 2 of 46 rounds, Club sit first." }), false);
  assert.equal(isUnplayedTableStory({ id: "preview", headline: "Club prepare for the league", body: "The season starts next week." }), false);
});

test("front page balances clubs and retains the full archive", () => {
  const stories = [
    { id: "1", type: "transfer", relatedClubIds: ["A"] },
    { id: "2", type: "transfer", relatedClubIds: ["A"] },
    { id: "3", type: "match", relatedClubIds: ["B"] },
    { id: "4", type: "press", relatedClubIds: ["C"] },
  ];
  const edition = balanceNewsEdition(stories);
  assert.equal(edition.length, stories.length);
  assert.equal(edition[0].id, "1");
  assert.notEqual(edition[1].id, "2");
});

test("regional desk covers distinct clubs and labels its scope", () => {
  const career = createCareer("News desk QA", "WPR");
  const stories = getRegionalNewsDesk(career);
  assert.ok(stories.length >= 1);
  const ids = stories.flatMap(story => story.relatedClubIds ?? []);
  assert.equal(new Set(ids).size, ids.length);
  for (const story of stories) {
    assert.ok(story.headline && story.body.includes("prepare") || story.body.includes("looks ahead"));
    assert.ok(story.relatedClubIds?.every(id => id !== career.clubId));
    assert.ok(["local", "national", "world"].includes(story.scope));
    assert.doesNotMatch(story.body, /\d+\/100 club reputation/);
  }
});
