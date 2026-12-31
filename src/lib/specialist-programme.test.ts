import test from "node:test";
import assert from "node:assert/strict";
import { estimatePostShotXg, specialistMovementEvidence, specialistPassEvidence, specialistTotals } from "./match-specialist-evidence";
import { alternateCoverage, editorialLength, resolveTransferRumours } from "./media-storylines";
import { distinctHeadlines } from "./news-desk";
import { contextualMediaQuestions, interviewLength } from "./contextual-media";
import type { MatchEvent, NewsItem } from "./game";

test("specialist measurements use direction and contested actions", () => {
  assert.equal(specialistPassEvidence(10, 8, 90, 45, 1).cross, true);
  assert.equal(specialistPassEvidence(10, 8, 90, 45, -1).cross, false);
  assert.equal(specialistMovementEvidence({ startX: 20, startY: 10, endX: 40, endY: 12, direction: 1, position: "DEF", contested: false, won: false, type: "carry" }).overlap, true);
  assert.ok(estimatePostShotXg(.2, 55) > estimatePostShotXg(.2, 50));
  const events = [{ id: "a", type: "pass", playerId: "p", passOutcome: "completed", specialist: { cross: true, aerial: [{ playerId: "q", won: false }] } }] as MatchEvent[];
  assert.equal(specialistTotals(events, "p").passRatio("cross"), "1 / 1");
  assert.equal(specialistTotals(events, "q").contests[0].won, false);
});

test("rumour resolution distinguishes the reported destination from another move", () => {
  const story: NewsItem = { id: "rumour", date: "01 Aug", type: "transfer", editorial: "rumour",
    headline: "Player linked", body: "Unconfirmed", relatedPlayerIds: ["p"], relatedClubIds: ["a", "b"] };
  const date = "2026-08-02";
  assert.equal(resolveTransferRumours([story], [{ playerId: "p", toClubId: "c", date }], date)[0].headline, "Transfer report needs correction");
  assert.equal(resolveTransferRumours([story], [{ playerId: "p", toClubId: "b", date }], date)[0].headline, "Transfer link confirmed");
  assert.equal(resolveTransferRumours([story], [{ playerId: "p", toClubId: "b", date: "2025-08-02" }], date).length, 0);
});

test("delayed rumour processing resolves dated and legacy transfers without crossing seasons or loan returns", () => {
  const story: NewsItem = { id: "rumour", date: "01 Aug", publishedAt: "2026-08-01T10:00:00Z", type: "transfer", editorial: "rumour",
    headline: "Player linked", body: "Unconfirmed", relatedPlayerIds: ["p"], relatedClubIds: ["a", "b"] };
  const move = { playerId: "p", fromClubId: "a", toClubId: "b", date: "03 Aug", season: 1 };
  assert.equal(resolveTransferRumours([story], [move], "2026-08-07")[0].headline, "Transfer link confirmed");
  assert.equal(resolveTransferRumours([story], [{ ...move, season: 2 }], "2026-08-07").length, 0);
  assert.equal(resolveTransferRumours([story], [{ ...move, fromClubId: "other" }], "2026-08-07").length, 0);
  assert.equal(resolveTransferRumours([story], [{ ...move, movementKind: "Loan return" }], "2026-08-07").length, 0);
  assert.equal(resolveTransferRumours([story, { ...story, id: "rumour-resolution:rumour", type: "press", editorial: undefined }], [move], "2026-08-07").length, 0);
});

test("editorial coverage preserves source facts and interviews vary", () => {
  const article: NewsItem = { id: "a", date: "Today", type: "club", headline: "Club update", body: "First fact. Second fact. Third fact.", source: "Wire" };
  assert.equal(alternateCoverage(article).length, 2);
  assert.ok(alternateCoverage(article).every(a => a.body.includes("First fact.")));
  assert.ok(editorialLength(article).length <= article.body.length);
  assert.notEqual(distinctHeadlines([article, { ...article, id: "b" }])[1].headline, article.headline);
  assert.ok([5,6,7,8].includes(interviewLength("Post-match", "Club")));
  assert.equal(contextualMediaQuestions("Post-match", "Club").length, interviewLength("Post-match", "Club"));
});
