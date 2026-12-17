import test from "node:test";
import assert from "node:assert/strict";
import { appendSupporterSnapshot, supporterTrend, type SupporterSnapshot } from "./supporter-history";

const point = (date: string, extra: Partial<SupporterSnapshot> = {}): SupporterSnapshot => ({ date, season: 1, manager: 55, ownership: 62, confidence: 60, followers: 12000, loyalty: 75, attendance: 5000, ...extra });

test("weekly updates replace observations while preserving season-end records", () => {
  let history = appendSupporterSnapshot([], point("2026-07-01"));
  history = appendSupporterSnapshot(history, point("2026-07-03", { manager: 58 }));
  history = appendSupporterSnapshot(history, point("2026-07-03", { seasonEnd: true }));
  history = appendSupporterSnapshot(history, point("2026-07-04", { manager: 61 }));
  assert.equal(history.length, 2);
  assert.equal(history[0].manager, 61);
  assert.equal(history[1].seasonEnd, true);
});

test("trends aggregate actual observations and preserve permanent season records", () => {
  const history = [point("2026-07-01"), point("2026-07-12", { manager: 68 }), point("2026-08-01", { seasonEnd: true, manager: 72 }), point("2026-08-03", { season: 2 })];
  assert.equal(supporterTrend(history, "Weekly").length, 4);
  assert.equal(supporterTrend(history, "Monthly").length, 2);
  assert.deepEqual(supporterTrend(history, "Seasonal").map(p => p.manager), [72, 55]);
  const retained = appendSupporterSnapshot(history, point("2031-01-01", { season: 6 }));
  assert.ok(retained.some(p => p.seasonEnd));
});

test("older weeks roll into monthly archives without losing season ends", () => {
  let history: SupporterSnapshot[] = [point("2026-07-01", { seasonEnd: true })];
  for (let week = 0; week < 165; week++) {
    const date = new Date(Date.UTC(2026, 6, 6 + week * 7)).toISOString().slice(0, 10);
    history = appendSupporterSnapshot(history, point(date));
  }
  assert.equal(history.filter(p => !p.seasonEnd && !p.monthlyArchive).length, 156);
  assert.ok(history.some(p => p.monthlyArchive));
  assert.ok(history.some(p => p.seasonEnd));
  assert.equal(supporterTrend(history, "Weekly").length, 157);
  assert.ok(supporterTrend(history, "Monthly").length >= 38);
});
