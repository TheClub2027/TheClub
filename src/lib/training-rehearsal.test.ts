import test from "node:test";
import assert from "node:assert/strict";
import { rehearsalExposure } from "./training-rehearsal";
import type { TrainingDayPlan } from "./training-planner";

const day = (focus: TrainingDayPlan["focus"], afternoon: TrainingDayPlan["afternoon"] = "Recovery"): TrainingDayPlan => ({ focus, afternoon, load: "Normal" });

test("rehearsal rewards sessions relevant to each style and phase", () => {
  const possession = [day("Possession", "Attacking patterns")];
  assert.ok(rehearsalExposure(possession, "Possession").system > rehearsalExposure(possession, "High press").system);
  const defensive = rehearsalExposure([day("Defensive shape", "Transition")], "Counter attack");
  assert.ok(defensive.phases["Out of possession"] > 0);
  assert.ok(defensive.phases["In transition"] > 0);
  assert.equal(rehearsalExposure(possession, "Possession").phases["Out of possession"], 0);
});

test("recovery and matchday do not count as tactical rehearsal", () => {
  assert.deepEqual(rehearsalExposure([day("Matchday")], "Possession"), {
    system: 0, activeSessions: 0, phases: { "In possession": 0, "In transition": 0, "Out of possession": 0 }
  });
  const normal = rehearsalExposure([day("Tactical shape")], "Possession");
  const light = rehearsalExposure([{ ...day("Tactical shape"), load: "Light" }], "Possession");
  assert.ok(normal.system > light.system);
});
