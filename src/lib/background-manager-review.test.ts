import test from "node:test";
import assert from "node:assert/strict";
import { backgroundBoardDecision, reviewBackgroundManagers, reviewBackgroundCurrentTable } from "./background-manager-review";
import type { WorldLeagueSeasonSummary } from "./world-season-simulation";

const summary: WorldLeagueSeasonSummary = {
  season: 2026, countryIndex: 1, champions: ["a", "b"], promotedClubIds: ["a"], relegatedClubIds: ["d"],
  tables: [{ leagueId: "league", rows: [["a", 25, 8, 5, 70, 30], ["b", 18, 10, 10, 50, 40],
    ["c", 13, 9, 16, 40, 48], ["d", 5, 7, 26, 25, 75]] }, { leagueId: "second", rows: [] }],
};

test("background pressure reflects actual results and expectations", () => {
  const reviews = reviewBackgroundManagers([summary], 2027, () => 2);
  assert.ok(reviews.get("d")!.pressure > reviews.get("a")!.pressure);
  assert.equal(reviews.get("d")!.position, 4);
  assert.equal(reviews.get("a")!.season, 2026);
  assert.deepEqual(reviews, reviewBackgroundManagers([summary], 2027, () => 2));
});

test("reviews exclude unfinished seasons and retain prior pressure across seasons", () => {
  assert.equal(reviewBackgroundManagers([summary], 2026, () => 2).size, 0);
  const next = { ...summary, season: 2027 };
  const one = reviewBackgroundManagers([summary], 2028, () => 2);
  const two = reviewBackgroundManagers([next, summary], 2028, () => 2);
  assert.ok(two.get("d")!.pressure > one.get("d")!.pressure);
  assert.deepEqual(two, reviewBackgroundManagers([summary, next], 2028, () => 2));
});

test("live assessments use played results and preserve prior pressure without accumulating on refresh", () => {
  const rows = [{ clubId: "a", played: 12, wins: 9, draws: 2, losses: 1 },
    { clubId: "d", played: 12, wins: 1, draws: 1, losses: 10 },
    { clubId: "new", played: 0, wins: 0, draws: 0, losses: 0 }];
  const prior = new Map([["a", { pressure: 40 }], ["d", { pressure: 40 }]]);
  const live = reviewBackgroundCurrentTable(2027, "league", rows, prior, () => 1);
  assert.ok(live.get("d")!.pressure > live.get("a")!.pressure);
  assert.equal(live.has("new"), false);
  assert.deepEqual(live, reviewBackgroundCurrentTable(2027, "league", rows, prior, () => 1));
  assert.equal(live.get("d")!.position, 2);
});

test("boards fill vacancies and give new managers time before dismissing them", () => {
  assert.equal(backgroundBoardDecision("a", 99, 85, true, 0), "appoint");
  assert.equal(backgroundBoardDecision("a", 99, 85, false, 0), "continue");
  assert.equal(backgroundBoardDecision("a", 99, 85, false, 2), "dismiss");
  assert.equal(backgroundBoardDecision("a", 20, 85, false, 2), "continue");
});
