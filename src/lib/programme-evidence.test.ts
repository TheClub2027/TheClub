import test from "node:test";
import assert from "node:assert/strict";
import { matchesRecruitmentStatistics, EMPTY_STATISTICS_FILTER } from "./recruitment-statistics";
import { scoutingReportAge } from "./scouting-report-age";
import { articleResponseEffects, ARTICLE_RESPONSES } from "./article-responses";
import { positionMatchEvidence } from "./position-match-evidence";
import type { MatchEvent } from "./game";
import { contextualMediaQuestions, contextualAnswerEffects } from "./contextual-media";
import { additionalMediaReplies, replyToneForAnswer } from "./media-replies";
import { mediaCoverage } from "./media-career";
import { scoutSpecialism, scoutSpecialismBonus } from "./scout-specialism";

test("interviews reference context and previous answers", () => {
  const questions = contextualMediaQuestions("New signing", "Alex Smith", ["We needed a left back."]);
  assert.match(questions[0].prompt, /Alex Smith/);
  assert.match(questions[1].prompt, /We needed a left back/);
  assert.equal(questions.length, 3);
  assert.ok(questions.every(q => q.options.length >= 3));
});

test("interview responses have consequences and recognise additional tones", () => {
  assert.ok(contextualAnswerEffects("Managerial crisis", 0, 0).board > contextualAnswerEffects("Managerial crisis", 2, 0).board);
  for (const reply of additionalMediaReplies) assert.equal(replyToneForAnswer(reply.id), reply.tone);
});

test("coverage rises with club profile and exceptional cup runs", () => {
  assert.ok(mediaCoverage(85, 80, ["L", "L", "L"], true).attention > mediaCoverage(20, 20, []).attention);
  assert.equal(mediaCoverage(20, 20, []).tier, "Local");
  assert.ok(mediaCoverage(40, 40, [], true).attention > mediaCoverage(40, 40, []).attention);
});

test("scout specialisms give a consistent relevant bonus", () => {
  const id = "scout-1";
  assert.equal(scoutSpecialism(id), scoutSpecialism(id));
  assert.equal(scoutSpecialismBonus(id, 17), scoutSpecialism(id) === "Youth" ? 5 : 0);
  assert.equal(scoutSpecialismBonus(id, 25, true), scoutSpecialism(id) === "Opposition" ? 5 : 0);
});

test("statistical filters require evidence and combine constraints", () => {
  const player = { seasonStats: { goals: 10, minutes: 900 }, contractYears: 1, wage: 10000 };
  const filters = { ...EMPTY_STATISTICS_FILTER, goals: "10", minutes: "900", goalsPer90: "0.4", contract: "1", wage: "15000" };
  assert.equal(matchesRecruitmentStatistics(player, filters, true, 12000), true);
  assert.equal(matchesRecruitmentStatistics(player, filters, false, 12000), false);
  assert.equal(matchesRecruitmentStatistics(player, filters, true), false);
  assert.equal(matchesRecruitmentStatistics(player, {...filters, goalsPer90: "1.1"}, true, 12000), false);
});
test("report freshness and article response effects are explicit", () => {
  assert.equal(scoutingReportAge("2026-01-01", "2026-04-01").stale, true);
  assert.equal(scoutingReportAge(undefined, "2026-04-01").stale, true);
  assert.ok(articleResponseEffects("Criticise player", false).squad < 0);
  assert.ok(articleResponseEffects("Defend player", false).squad > 0);
  assert.equal(new Set(ARTICLE_RESPONSES).size, ARTICLE_RESPONSES.length);
});
test("position evidence counts recorded actions and omits unavailable metrics", () => {
  const events = [
    { id: "1", minute: 5, type: "shot", clubId: "c", goalkeeperId: "g", shotOutcome: "saved", expectedGoals: .2, description: "" },
    { id: "2", minute: 8, type: "shot", clubId: "c", goalkeeperId: "g", shotOutcome: "goal", expectedGoals: .4, description: "" },
  ] as MatchEvent[];
  const rows = new Map(positionMatchEvidence(events, "g", "GK"));
  assert.equal(rows.get("Saves"), 1);
  assert.equal(rows.get("Goals conceded"), 1);
  assert.equal(rows.get("Expected goals faced"), "0.60");
  assert.equal(rows.has("Pass accuracy"), false);
});
