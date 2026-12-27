import test from "node:test";
import assert from "node:assert/strict";
import { rankScoutingTarget } from "./scouting-target-ranking";
import type { getSquadNeeds } from "./season-planning";

test("scouting ranking prioritises squad gaps and discounts stale reports", () => {
  const needs: ReturnType<typeof getSquadNeeds> = [
    { position: "GK", count: 0, expiring: 0, young: 0, priority: "Critical" },
    { position: "DEF", count: 4, expiring: 0, young: 1, priority: "Covered" }
  ];
  const report = { currentAbility: 65, potential: 75, availableDate: "2026-07-01" };
  assert.ok(rankScoutingTarget(report, "GK", needs, "2026-07-02") > rankScoutingTarget(report, "DEF", needs, "2026-07-02"));
  assert.ok(rankScoutingTarget(report, "GK", needs, "2027-07-02") < rankScoutingTarget(report, "GK", needs, "2026-07-02"));
});
