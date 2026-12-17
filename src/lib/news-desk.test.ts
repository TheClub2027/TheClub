import test from "node:test";
import assert from "node:assert/strict";
import { createCareer } from "./game";
import { getRegionalNewsDesk } from "./news-desk";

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
  }
});
