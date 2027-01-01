import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getManagedFormationSlots, getNextMatchAvailability, setMatchSheetPlayer, saveTacticalSystem, loadTacticalSystem, normalizeCareer } from "./game";
import { applyReviewedMatchPlan, getNextMatchBrief, previewMatchPlan } from "./next-match-plan";
import { adjustTacticalPhase } from "./tactical-adjustment";

test("every fixture has a read-only brief and formation preview", () => {
  const career = createCareer("Brief QA", "WPR");
  const before = JSON.stringify({ lineup: career.lineup, formation: career.formation, style: career.style });
  const brief = getNextMatchBrief(career);
  assert.ok(brief);
  assert.equal(brief.fixture.played, false);
  assert.ok(brief.findings.opponentFormation);
  const preview = previewMatchPlan(career, brief.style, "5-3-2");
  assert.equal(preview.career.formation, "5-3-2");
  assert.ok(preview.proposed >= 0 && preview.proposed <= 100);
  assert.ok(preview.averagePositionFit >= 0 && preview.averagePositionFit <= 100);
  assert.ok(preview.changedSlots >= 0 && preview.changedSlots <= preview.reassigned.length);
  assert.ok(preview.mismatches >= 0 && preview.mismatches <= preview.reassigned.length);
  assert.ok(preview.reassigned.every(p => p.role && p.previousRole));
  assert.equal(JSON.stringify({ lineup: career.lineup, formation: career.formation, style: career.style }), before);
  const confirmed = applyReviewedMatchPlan(career, brief.style, "5-3-2");
  assert.equal(confirmed.formation, "5-3-2");
  assert.equal(confirmed.style, brief.style);
  assert.equal(new Set(confirmed.lineup).size, confirmed.lineup.length);
});

test("low block and high press set coherent editable team instructions", () => {
  const career = createCareer("Shape QA", "WPR");
  const plan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" } as const;
  const low = adjustTacticalPhase(career, plan, "offBall", "Low block");
  assert.equal(low.defensiveLine, 30);
  assert.equal(low.pressingIntensity, 35);
  const high = adjustTacticalPhase(low, low.tacticalPhasePlan!, "offBall", "High press");
  assert.equal(high.defensiveLine, 70);
  assert.equal(high.pressingIntensity, 80);
});

test("team sheet identifies injured players without changing selection", () => {
  const career = createCareer("Availability QA", "WPR");
  const id = career.lineup[0];
  const injured = { ...career, players: career.players.map(p => p.id === id ? { ...p, injuryWeeksRemaining: 3 } : p) };
  assert.equal(getNextMatchAvailability(injured).find(p => p.player.id === id)?.reason, "Injured");
  assert.equal(injured.lineup[0], id);
});

test("team sheet swaps the displayed slot in an unordered saved XI", () => {
  const career = createCareer("Slot QA", "WPR");
  const shuffled = { ...career, lineup: [...career.lineup].reverse() };
  const players = shuffled.lineup.map(id => shuffled.players.find(p => p.id === id)!);
  const slots = getManagedFormationSlots(shuffled, players);
  const target = [...slots].find(([,slot]) => slot === 2)!;
  const replacement = shuffled.players.find(p => p.clubId === shuffled.clubId && p.age >= 16 && !shuffled.lineup.includes(p.id)
    && !getNextMatchAvailability(shuffled).find(a => a.player.id === p.id)?.reason)!;
  assert.ok(replacement);
  const next = setMatchSheetPlayer(shuffled, 2, replacement.id);
  const after = getManagedFormationSlots(next, next.lineup.map(id => next.players.find(p => p.id === id)!));
  assert.equal(after.get(replacement.id), 2);
  assert.equal(after.has(target[0]), false);
  assert.equal(shuffled.lineup.includes(replacement.id), false);
  assert.equal(new Set(next.lineup).size, 11);
  const saved = saveTacticalSystem(next, "Slot test");
  const restored = loadTacticalSystem(normalizeCareer(saved), saved.tacticalSystems!.at(-1)!.id);
  assert.equal(restored.lineupSlotAssignments?.[replacement.id], 2);
  assert.equal(setMatchSheetPlayer(next, -1, replacement.id), next);
  const short = { ...next, lineup: next.lineup.filter(id => id !== replacement.id) };
  const moved = setMatchSheetPlayer(short, 2, short.lineup[1]);
  assert.equal(moved.lineupSlotAssignments?.[short.lineup[1]], 2);
  assert.equal(new Set(moved.lineup).size, moved.lineup.length);
});
