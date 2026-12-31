import test from "node:test";
import assert from "node:assert/strict";
import type { Career, MatchEvent } from "./game";
import { playerPositionTrends } from "./player-position-trends";
import { playerPerformanceHistory } from "./player-performance-history";

function fixture(index: number, position: "MID" | "FWD" | null, minutes: number, completed: number) {
  const events = Array.from({ length: completed }, (_, i) => ({ id: `${index}-${i}`, minute: i + 1, type: "pass", playerId: "p", passOutcome: "completed", description: "Pass" } as MatchEvent));
  return { fixture: { id: `f${index}`, date: `2026-08-${String(index).padStart(2, "0")}`, played: true, events,
    playerAnalysisContext: position ? { p: { position } } : {} },
    row: { id: `f${index}`, date: `2026-08-${String(index).padStart(2, "0")}`, position, minutes } };
}

test("position trends use recorded roles, weighted minutes and equal recent samples", () => {
  const data = Array.from({ length: 6 }, (_, i) => fixture(i + 1, "MID", i < 3 ? 45 : 90, i < 3 ? 1 : 4));
  data.push(fixture(7, "FWD", 30, 2), fixture(8, null, 90, 1));
  const career = { fixtures: data.map(d => d.fixture) } as unknown as Career;
  const rows = data.map(d => d.row) as unknown as ReturnType<typeof playerPerformanceHistory>;
  const result = playerPositionTrends(career, "p", [...rows, rows[0]]);
  assert.equal(result.unclassified, 1);
  const mid = result.groups.find(g => g.position === "MID")!;
  assert.equal(mid.appearances, 6);
  assert.equal(mid.minutes, 405);
  assert.equal(mid.comparisonSize, 3);
  assert.equal(mid.metrics[0].per90, 15 * 90 / 405);
  assert.equal(mid.metrics[0].change, 2);
  assert.equal(result.groups.find(g => g.position === "FWD")!.comparisonSize, 0);
});

test("headline-only legacy matches and unknown minutes do not create zero action rates", () => {
  const data = [fixture(1, "MID", 90, 0), fixture(2, "MID", 0, 1)];
  const career = { fixtures: data.map(d => d.fixture) } as unknown as Career;
  const rows = data.map(d => d.row) as unknown as ReturnType<typeof playerPerformanceHistory>;
  const group = playerPositionTrends(career, "p", rows).groups[0];
  assert.equal(group.measured, 0);
  assert.equal(group.metrics[0].per90, null);
  assert.equal(group.metrics[0].change, null);
});
