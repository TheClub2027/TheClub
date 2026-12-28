import test from "node:test";
import assert from "node:assert/strict";
import { assessScoutingTarget, latestScoutingReports, rankScoutingTarget } from "./scouting-target-ranking";
import type { getSquadNeeds } from "./season-planning";

const needs: ReturnType<typeof getSquadNeeds> = [
  { position: "GK", count: 0, expiring: 0, young: 0, priority: "Critical" },
  { position: "DEF", count: 4, expiring: 0, young: 1, priority: "Covered" }
];
const report = { currentAbility: 65, potential: 75, availableDate: "2026-07-01", confidence: 90 };
test("ranking prioritises gaps, recent evidence and reliable reports", () => {
  assert.ok(rankScoutingTarget(report, "GK", needs, "2026-07-02") > rankScoutingTarget(report, "DEF", needs, "2026-07-02"));
  assert.ok(rankScoutingTarget(report, "GK", needs, "2027-07-02") < rankScoutingTarget(report, "GK", needs, "2026-07-02"));
  assert.ok(rankScoutingTarget({ ...report, confidence: 45 }, "GK", needs, "2026-07-02") < rankScoutingTarget(report, "GK", needs, "2026-07-02"));
});
test("concerns lower the rank and are explained", () => {
  const result = assessScoutingTarget({ ...report, recommendation: "Pass", injuryConcerns: "Elevated injury risk" }, "GK", needs, "2026-07-02");
  assert.ok(result.score < rankScoutingTarget(report, "GK", needs, "2026-07-02"));
  assert.deepEqual(result.reasons, ["Critical squad gap", "Fitness concern", "Scout advises against"]);
});
test("latest completed report wins regardless of storage order", () => {
  const rows = [
    { playerId: "a", availableDate: "2026-07-03", season: 1, round: 2 },
    { playerId: "a", availableDate: "2026-07-01", season: 1, round: 1 },
    { playerId: "a", availableDate: "2026-08-01", season: 1, round: 3 },
    { playerId: "b", availableDate: "2026-08-01", season: 1, round: 3 }
  ];
  assert.deepEqual(latestScoutingReports(rows, "2026-07-04"), [rows[0]]);
});
