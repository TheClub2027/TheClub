import test from "node:test";
import assert from "node:assert/strict";
import { PHASES, pitchRoleAt, defaultPhaseRole, normalizePhasePlans, rolePitchPoint } from "./phase-tactics";
import { phaseExecutionImpact } from "./phase-execution";
import type { Career, Player } from "./game";

test("wide channels progress from back to inside forward and keeper stays fixed", () => {
  assert.deepEqual([570, 460, 330, 240, 130].map(y => pitchRoleAt(355, y)), ["RB","RWB","RM","RW","RIF"]);
  assert.deepEqual([570, 460, 330, 240, 130].map(y => pitchRoleAt(85, y)), ["LB","LWB","LM","LW","LIF"]);
  assert.equal(pitchRoleAt(355, 130, true), "GK");
  assert.equal(defaultPhaseRole("DEF", 220, 470), "CB");
  assert.equal(rolePitchPoint("RWB", {x: 220, y: 500}).x, 355);
});

test("saved plans validate phase, player, role, instructions and familiarity", () => {
  const result = normalizePhasePlans({
    "In possession|p": {role:"BCB", instruction:"Take more risks", additionalInstructions:["Hold position","Hold position","invalid"], familiarity: 140},
    "In transition|other": {role:"CM", instruction:"Balanced", familiarity: 50},
    "Bad|p": {role:"CB", instruction:"Balanced"},
    "Out of possession|p": {role:"bad", instruction:"Balanced"}
  }, new Set(["p"]));
  assert.deepEqual(result, {"In possession|p": {role:"BCB", instruction:"Take more risks", additionalInstructions:["Hold position"], familiarity:100}});
});

test("role familiarity and phase instructions affect execution independently", () => {
  const player = { id:"p", position:"DEF", overall:70, detailedPositionProficiency:{DC:90},
    attributes:{ pace:65, dribbling:60, finishing:45, passing:80, vision:80, defending:85, tackling:85, positioning:80, reactions:75, composure:78, crossing:65, physical:70 }
  } as unknown as Player;
  const base = {phasePlayerPlans:{}} as Career;
  const plan = {role:"BCB", instruction:"Take more risks", familiarity:90} as const;
  const high = {...base, phasePlayerPlans: {"In possession|p":plan}};
  const low = {...base, phasePlayerPlans: {"In possession|p":{...plan, familiarity:15}}};
  assert.equal(phaseExecutionImpact(base,[player]), 0);
  assert.ok(phaseExecutionImpact(high,[player]) > phaseExecutionImpact(low,[player]));
  assert.equal(PHASES.length, 3);
});

import { createCareer, saveTacticalSystem, loadTacticalSystem, normalizeCareer } from "./game";

test("phase plans survive career normalization and saved tactic recall", () => {
  const career = createCareer("Phase QA", "WPR");
  const id = career.lineup[1];
  const key = "In possession|" + id;
  career.phasePlayerPlans = { [key]: { role:"BCB", instruction:"Take more risks", additionalInstructions:["Hold position"], familiarity:68 } };
  career.playerPositions = { [key]: { x:210, y:500 } };
  const normalized = normalizeCareer(career);
  assert.equal(normalized.phasePlayerPlans?.[key]?.role, "BCB");
  const saved = saveTacticalSystem(normalized, "Phase test");
  const system = saved.tacticalSystems?.at(-1);
  assert.ok(system);
  const cleared = { ...saved, phasePlayerPlans: {} };
  const loaded = loadTacticalSystem(cleared, system.id);
  assert.deepEqual(loaded.phasePlayerPlans?.[key], career.phasePlayerPlans[key]);
  assert.deepEqual(loaded.playerPositions?.[key], {x:210, y:500});
});
