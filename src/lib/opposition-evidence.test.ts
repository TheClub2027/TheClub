import test from "node:test";
import assert from "node:assert/strict";
import { summarizeOppositionEvidence } from "./opposition-evidence";

test("empty opposition evidence does not invent statistics", () => {
  const evidence = summarizeOppositionEvidence([]);
  assert.equal(evidence.xG, null);
  assert.equal(evidence.home.possession, null);
  assert.equal(evidence.tacticalMatches, 0);
  assert.equal(evidence.caveats.length, 2);
});

test("opposition evidence separates venues and flags changing tactics", () => {
  const evidence = summarizeOppositionEvidence([
    { home: true, style: "Possession", formation: "4-3-3", possession: 60, expectedGoals: 2, expectedGoalsAgainst: 1 },
    { home: false, style: "High press", formation: "4-4-2", possession: 40, expectedGoals: 1, expectedGoalsAgainst: 2 },
    { home: true, style: "Counter attack", formation: "4-2-3-1", possession: 50, expectedGoals: 1, expectedGoalsAgainst: 0 },
  ]);
  assert.equal(evidence.home.possession, 55);
  assert.equal(evidence.away.xG, 1);
  assert.equal(evidence.xG, 1.33);
  assert.equal(evidence.xGA, 1);
  assert.equal(evidence.consistency, 33);
  assert.ok(evidence.caveats.includes("Frequent tactical changes"));
});

test("missing stats and tactical records stay unavailable", () => {
  const evidence = summarizeOppositionEvidence([{ home: true, style: "Possession" }]);
  assert.equal(evidence.statsMatches, 0);
  assert.equal(evidence.tacticalMatches, 0);
  assert.equal(evidence.xG, null);
});
