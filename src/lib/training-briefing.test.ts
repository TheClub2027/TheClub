import test from "node:test";
import assert from "node:assert/strict";
import { summarizeTrainingDay, summarizeTrainingEvidence, trainingEvidenceSummary, yesterdayTrainingSummary } from "./training-briefing";
import type { TrainingEvidence } from "./analytics-centre";

const row = (date: string, playerId: string, startOverall: number, endOverall: number, changes: TrainingEvidence["changes"] = {}, clubId = "club"): TrainingEvidence =>
  ({ date, playerId, clubId, focus: "Tactical", startOverall, endOverall, condition: 95, changes });

test("briefings use the latest recorded assessment, excluding future and other-club evidence", () => {
  const report = summarizeTrainingEvidence([
    row("2026-07-06", "a", 60, 61, { passing: 1 }),
    row("2026-07-06", "b", 60, 60, { passing: 2 }),
    row("2026-07-07", "c", 60, 65, { finishing: 5 }, "other"),
    row("2026-07-10", "d", 60, 64, { tackling: 4 })
  ], "club", "2026-07-08");
  assert.equal(report?.date, "2026-07-06");
  assert.equal(report?.players, 2);
  assert.equal(report?.improvedPlayers, 1);
  assert.equal(report?.overallChange, 1);
  assert.deepEqual(report?.gains, [["passing", 3]]);
  assert.match(trainingEvidenceSummary(report), /Latest assessment \(2026-07-06\)/);
});

test("missing evidence and steady development are reported explicitly", () => {
  assert.match(trainingEvidenceSummary(null), /No development assessment/);
  const report = summarizeTrainingEvidence([row("2026-07-06", "a", 60, 60)], "club", "2026-07-06");
  assert.match(trainingEvidenceSummary(report), /0 improved/);
  assert.match(trainingEvidenceSummary(report), /No attribute gains/);
});

test("duplicate player assessments do not inflate the briefing", () => {
  const report = summarizeTrainingEvidence([row("2026-07-06", "a", 60, 61), row("2026-07-06", "a", 60, 62)], "club", "2026-07-07");
  assert.equal(report?.players, 1);
  assert.equal(report?.overallChange, 2);
});

test("daily reports never substitute an older session for yesterday", () => {
  const history = [row("2026-07-04", "a", 60, 61, { passing: 1 }), row("2026-07-07", "b", 60, 62, {}, "other")];
  assert.equal(summarizeTrainingDay(history, "club", "2026-07-06"), null);
  assert.match(yesterdayTrainingSummary(null), /for yesterday/);
  assert.equal(summarizeTrainingDay(history, "club", "2026-07-04")?.overallChange, 1);
  assert.equal(summarizeTrainingEvidence(history, "club", "2026-07-06")?.date, "2026-07-04");
});
