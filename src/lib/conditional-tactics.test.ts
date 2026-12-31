import test from "node:test";
import assert from "node:assert/strict";
import { normalizeConditionalTactics, selectConditionalTactic, nextConditionalTacticBoundary, type ConditionalTacticRule } from "./conditional-tactics";
import { createCareer, startManagedMatch, advanceManagedMatch, applyLiveMatchTactics, resumeConditionalMatchTactics, normalizeCareer, saveTacticalSystem, loadTacticalSystem, tacticalPhasePlanForStyle } from "./game";

const rule: ConditionalTacticRule = { id: "protect", enabled: true, fromMinute: 60, score: "Winning", plan: tacticalPhasePlanForStyle("Counter attack") };

test("conditional rules validate, respect priority and stop playback at boundaries", () => {
  const any = { ...rule, id: "fallback", score: "Any" as const, fromMinute: 45 };
  assert.deepEqual(normalizeConditionalTactics([null, rule, rule, { ...rule, id: "bad", plan: {} }]), [rule]);
  assert.equal(selectConditionalTactic([rule, any], 61, 1)?.id, "protect");
  assert.equal(selectConditionalTactic([rule, any], 61, -1)?.id, "fallback");
  assert.equal(nextConditionalTacticBoundary([rule, any], 44, 59), 45);
  assert.equal(nextConditionalTacticBoundary([rule, any], 60, 75), 75);
});

test("rules survive presets and manual changes override automatic instructions", () => {
  const career = createCareer("Conditional QA", "WPR");
  const original = tacticalPhasePlanForStyle("Possession");
  const configured = { ...career, tacticalPhasePlan: original, conditionalTactics: [{ ...rule, fromMinute: 5, score: "Any" as const }] };
  const saved = saveTacticalSystem(configured, "Protect lead");
  const loaded = loadTacticalSystem(normalizeCareer(saved), saved.tacticalSystems!.at(-1)!.id);
  assert.deepEqual(loaded.conditionalTactics, configured.conditionalTactics);
  let live = startManagedMatch(loaded, { substitutions: [], secondHalfDirective: "Balanced" }, 1234);
  live = advanceManagedMatch(live, 15);
  assert.equal(live.activeMatch?.minute, 5);
  live = advanceManagedMatch(live, 5);
  assert.deepEqual(live.tacticalPhasePlan, rule.plan);
  live = applyLiveMatchTactics(live, { tacticalPhasePlan: { ...original, offBall: "High press" } });
  live = advanceManagedMatch(live, 5);
  assert.equal(live.tacticalPhasePlan?.offBall, "High press");
  assert.equal(live.activeMatch?.conditionalTacticState?.manualOverride, true);
  const manualPlan = live.tacticalPhasePlan;
  live = resumeConditionalMatchTactics(live);
  assert.equal(live.activeMatch?.conditionalTacticState?.manualOverride, undefined);
  assert.deepEqual(live.activeMatch?.conditionalTacticState?.original, manualPlan);
  live = advanceManagedMatch(live, 5);
  assert.deepEqual(live.tacticalPhasePlan, rule.plan);
  assert.deepEqual(live.activeMatch?.conditionalTacticState?.original, manualPlan);
});
