import test from "node:test";
import assert from "node:assert/strict";
import { createCareer } from "./game";
import { getMedicalInsights } from "./medical-insights";

test("medical briefing separates injury estimates, fitness and suspensions", () => {
  const c = createCareer("Medical QA", "WPR");
  const p = c.players.find(x => x.clubId === c.clubId && x.age >= 16)!;
  const changed = { ...c, lineup: [p.id], players: c.players.map(x => x.id === p.id
    ? { ...x, injuryWeeksRemaining: 2, suspensionMatchesRemaining: 1, condition: 60 } : x) };
  const report = getMedicalInsights(changed);
  assert.ok(report.injured.some(x => x.id === p.id));
  assert.ok(report.suspended.some(x => x.id === p.id));
  assert.ok(report.selectedInjured.some(x => x.id === p.id));
  assert.ok(!report.recovering.some(x => x.id === p.id));
  assert.equal(Date.parse(report.returnDate(changed.players.find(x => x.id === p.id)!)!) - Date.parse(report.today), 14 * 86400000);
  assert.equal(c.players.find(x => x.id === p.id)?.injuryWeeksRemaining ?? 0, 0);
});
