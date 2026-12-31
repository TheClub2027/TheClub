import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { advanceManagedMatch, createCareer, getManagedMatchDuration, startManagedMatch, tacticalPhasePlanForStyle, type FootballStyle } from "../src/lib/game";

const stylePairs: readonly FootballStyle[] = ["Possession", "High press", "Counter attack"];
const seedCount = Number(process.argv[2] ?? 6);
assert.ok(Number.isInteger(seedCount) && seedCount >= 2 && seedCount <= 20, "choose 2–20 paired seeds");
const baseCareer = createCareer("Paired match audit", "WPR");
type Row = { style: FootballStyle; seed: number; score: [number, number]; shots: number; xg: number;
  passes: number; completed: number; fouls: number; cards: number; corners: number; offsides: number; penalties: number;
  penaltyContacts: Array<{ minute: number; x: number; y: number }> };
const rows: Row[] = [];
for (const style of stylePairs) {
  for (let index = 0; index < seedCount; index++) {
    const seed = 930_000 + index;
    const career = structuredClone(baseCareer);
    career.style = style;
    career.tacticalPhasePlan = tacticalPhasePlanForStyle(style);
    let state = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, seed, true);
    while (state.activeMatch!.minute < getManagedMatchDuration(state.activeMatch!)) {
      const before = state.activeMatch!.minute;
      state = advanceManagedMatch(state, 15);
      assert.ok(state.activeMatch!.minute > before, `${style} seed ${seed} stalled at ${before}′`);
    }
    const match = state.activeMatch!;
    const events = match.events;
    const shots = events.filter(event => event.type === "shot");
    const passes = events.filter(event => event.type === "pass" && event.passOutcome !== undefined);
    const goals = events.filter(event => event.type === "goal").length;
    assert.equal(goals, match.homeGoals + match.awayGoals, `${style} seed ${seed} goal accounting`);
    assert.ok(shots.every(event => event.expectedGoals === undefined || (Number.isFinite(event.expectedGoals) && event.expectedGoals >= 0 && event.expectedGoals <= 1)));
    assert.ok(events.every(event => event.x === undefined || (Number.isFinite(event.x) && event.x >= 0 && event.x <= 100)));
    assert.ok(shots.filter(event => !event.isPenalty && ["goal", "saved", "rebound"].includes(event.shotOutcome ?? ""))
      .every(event => event.y !== undefined && Math.abs(event.y - 50) <= 100 * 7.32 / 68 / 2 + .5),
    `${style} seed ${seed} on-target shots stay inside the posts`);
    const penaltyContacts = shots.filter(event => event.isPenalty).map(event => {
      const foul = events.find(source => source.id === event.sourceEventId && source.type === "foul");
      return { minute: event.minute, x: foul?.x ?? event.x ?? 50, y: foul?.y ?? event.y ?? 50 };
    });
    rows.push({ style, seed, score: [match.homeGoals, match.awayGoals], shots: shots.length,
      xg: Number(shots.reduce((sum, event) => sum + (event.expectedGoals ?? 0), 0).toFixed(3)),
      passes: passes.length, completed: passes.filter(event => event.passOutcome === "completed").length,
      fouls: events.filter(event => event.type === "foul").length,
      cards: events.filter(event => event.type === "yellow-card" || event.type === "red-card").length,
      corners: events.filter(event => event.type === "corner").length,
      offsides: events.filter(event => event.type === "offside").length,
      penalties: penaltyContacts.length, penaltyContacts });
  }
}
const metrics = ["shots", "xg", "passes", "completed", "fouls", "cards", "corners", "offsides", "penalties"] as const;
const summary = Object.fromEntries(stylePairs.map(style => {
  const selected = rows.filter(row => row.style === style);
  return [style, Object.fromEntries(metrics.map(metric => [
    metric, Number((selected.reduce((sum, row) => sum + row[metric], 0) / selected.length).toFixed(3)),
  ]))];
}));
const paired = Array.from({ length: seedCount }, (_, index) => {
  const seed = 930_000 + index;
  const selected = rows.filter(row => row.seed === seed);
  return { seed, styles: Object.fromEntries(selected.map(row => [row.style, { score: row.score, shots: row.shots, xg: row.xg, passes: row.passes }])) };
});
const report = { count: rows.length, seedCount, club: "WPR", scope: "Same club, opponent and seed per style. Exploratory paired sample, not a balance certification.", summary, paired, rows };
writeFileSync(process.env.MATCH_AUDIT_OUTPUT ?? "reports/match-engine-paired-audit.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify({ count: rows.length, summary }, null, 2));
