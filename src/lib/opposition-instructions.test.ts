import test from "node:test";
import assert from "node:assert/strict";
import { getManMarkingPoint, getOppositionInstructionPressure, normalizeOppositionInstructions } from "./opposition-instructions";
import { createCareer, normalizeCareer, saveTacticalSystem, loadTacticalSystem, setOppositionInstruction, getNextFixture } from "./game";
import { createLiveSimulationState, stepLiveSimulation, type LiveSimulationPlayer } from "./live-match-simulation";
import type { BroadcastActionMotion } from "./stadium-broadcast";

test("marking follows the target on the goal side and pressure depends on distance and foot", () => {
  const point = getManMarkingPoint({ x: 40, y: 20 }, { x: 60, y: 30 }, 1);
  assert.ok(point.x > 40 && point.x < 62 && point.y > 20 && point.y < 30);
  const instruction = { press: true, forceFoot: "Left" as const };
  assert.ok(getOppositionInstructionPressure(instruction, 2, "Right") > getOppositionInstructionPressure(instruction, 20, "Right"));
  assert.ok(getOppositionInstructionPressure(instruction, 2, "Right") > getOppositionInstructionPressure(instruction, 2, "Left"));
  assert.equal(getOppositionInstructionPressure(undefined, 2), 1);
  assert.deepEqual(normalizeOppositionInstructions({ bad: { invalid: null }, club: { p: { press: true, forceFoot: "invalid" } } }), {
    club: { p: { markerId: undefined, press: true, forceFoot: "Either" } },
  });
});

test("live defenders move towards their assigned opponent and respond to targeted pressure", () => {
  const players: LiveSimulationPlayer[] = [
    { id: "carrier", clubId: "away", position: "MID", attacksRight: false, baseX: 4, baseZ: 10, phase: 0 },
    { id: "marker", clubId: "home", position: "DEF", attacksRight: true, baseX: -18, baseZ: -8, phase: 1,
      markPlayerId: "carrier", pressTargetIds: ["carrier"] },
    { id: "support", clubId: "home", position: "MID", attacksRight: true, baseX: -6, baseZ: 8, phase: 2 },
  ];
  const action: BroadcastActionMotion = { id: "target", clubId: "away", playerId: "carrier", type: "carry", x: 54, y: 41, targetX: 48, targetY: 39 };
  const run = (mark: boolean) => {
    const squad = players.map(p => mark ? p : { ...p, markPlayerId: undefined, pressTargetIds: undefined });
    let state = createLiveSimulationState(squad, { x: action.x, y: action.y });
    for (let i = 0; i < 80; i++) state = stepLiveSimulation(state, squad, action, i / 80);
    return state;
  };
  const marked = run(true), ordinary = run(false);
  const distance = (state: typeof marked) => Math.hypot(state.players.marker.x - state.players.carrier.x, state.players.marker.z - state.players.carrier.z);
  assert.ok(distance(marked) < distance(ordinary), "the assigned defender tracks their opponent");
  const press = (enabled: boolean) => {
    const squad = players.map(p => ({ ...p, markPlayerId: undefined, pressTargetIds: enabled && p.clubId === "home" ? ["carrier"] : undefined,
      tacticalPhasePlan: { onBall: "Patient build-up" as const, transition: "Hold shape" as const, offBall: "Low block" as const } }));
    let state = createLiveSimulationState(squad, { x: action.x, y: action.y });
    for (let i = 0; i < 80; i++) state = stepLiveSimulation(state, squad, action, i / 80);
    return state;
  };
  const pressing = press(true), holding = press(false);
  const supportDistance = (state: typeof pressing) => ["marker", "support"].reduce((sum, id) =>
    sum + Math.hypot(state.players[id].x - state.players.carrier.x, state.players[id].z - state.players.carrier.z), 0);
  assert.ok(supportDistance(pressing) < supportDistance(holding), "targeted pressure brings the defensive unit towards the carrier");
});

test("opposition instructions swap markers and survive career and tactical preset reloads", () => {
  const career = createCareer("Opposition QA", "WPR");
  const fixture = getNextFixture(career)!;
  const opponent = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const targets = career.players.filter(p => p.clubId === opponent && p.age >= 16 && !p.retired);
  const marker = career.players.find(p => p.clubId === career.clubId && p.position === "DEF")!;
  assert.ok(targets.length >= 2 && marker);
  const first = setOppositionInstruction(career, opponent, targets[0].id, { markerId: marker.id, press: true, forceFoot: "Left" });
  const second = setOppositionInstruction(first, opponent, targets[1].id, { markerId: marker.id, press: false, forceFoot: "Either" });
  assert.equal(second.oppositionInstructions?.[opponent]?.[targets[0].id]?.markerId, undefined);
  assert.equal(second.oppositionInstructions?.[opponent]?.[targets[1].id]?.markerId, marker.id);
  assert.equal(setOppositionInstruction(career, career.clubId, marker.id, { press: true, forceFoot: "Left" }), career);
  const saved = saveTacticalSystem(second, "Marking plan");
  const restored = normalizeCareer(saved);
  const loaded = loadTacticalSystem(restored, saved.tacticalSystems!.at(-1)!.id);
  assert.deepEqual(loaded.oppositionInstructions, second.oppositionInstructions);
});
