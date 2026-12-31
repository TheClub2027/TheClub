import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { advanceManagedMatch, createCareer, getManagedMatchDuration, startManagedMatch } from "../src/lib/game";

// Reuse one starting career so every seed faces the same squad and conditions.
// This measures the live engine, including incidents that stop a passage.
const count = Number(process.argv[2] ?? 12);
assert.ok(Number.isInteger(count) && count >= 1 && count <= 200);
const career = createCareer("Match engine audit", "WPR");
type AuditRow = { seed: number; score: number[]; goals: number; shots: number; xg: number;
  passes: number; completed: number; fouls: number; yellows: number; reds: number; offsides: number; corners: number; penalties: number };
const rows: AuditRow[] = [];
for (let i = 0; i < count; i++) {
  const seed = 910000 + i;
  let current = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, seed, true);
  while (current.activeMatch!.minute < getManagedMatchDuration(current.activeMatch!)) {
    const before = current.activeMatch!.minute;
    current = advanceManagedMatch(current, 15);
    assert.ok(current.activeMatch!.minute > before, `seed ${seed} stalled at ${before}`);
  }
  const match = current.activeMatch!;
  const events = match.events;
  const tally = (type: string) => events.filter(e => e.type === type).length;
  const shots = events.filter(e => e.type === "shot");
  const goals = tally("goal");
  assert.equal(goals, match.homeGoals + match.awayGoals);
  assert.ok(shots.every(e => e.expectedGoals === undefined || (e.expectedGoals >= 0 && e.expectedGoals <= 1)));
  const passes = events.filter(e => e.type === "pass" && e.passOutcome);
  rows.push({ seed, score: [match.homeGoals, match.awayGoals], goals, shots: shots.length,
    xg: shots.reduce((sum, e) => sum + (e.expectedGoals ?? 0), 0),
    passes: passes.length, completed: passes.filter(e => e.passOutcome === "completed").length,
    fouls: tally("foul"), yellows: tally("yellow-card"), reds: tally("red-card"),
    offsides: tally("offside"), corners: tally("corner"), penalties: shots.filter(e => e.isPenalty).length });
}
const keys = ["goals", "shots", "xg", "passes", "completed", "fouls", "yellows", "reds", "offsides", "corners", "penalties"] as const;
const totals = Object.fromEntries(keys.map(key => [key, rows.reduce((sum, row) => sum + row[key], 0)]));
const averages = Object.fromEntries(keys.map(key => [key, Number((totals[key] / count).toFixed(3))]));
const report = { count, seedStart: 910000, scope: "One fixed club and opponent; live matches only. Exploratory sample.", averages, rows };
writeFileSync("reports/match-engine-audit.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ count, averages }, null, 2));
