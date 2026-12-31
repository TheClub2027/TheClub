import assert from "node:assert/strict";
import test from "node:test";
import { assignFormationLineup } from "./formation-reassignment";
import { prepareSystemChange, type Career, type Player } from "./game";

test("formation assignment maximises fit across the whole XI", () => {
  const scores: Record<string, Record<string, number>> = { a: { D: 90, M: 89 }, b: { D: 88, M: 30 } };
  assert.deepEqual(assignFormationLineup(["a", "b"], ["D", "M"], (id, slot) => scores[id][slot]), ["b", "a"]);
  assert.deepEqual(assignFormationLineup(["a", "b"], ["D", "M"], () => 50), ["a", "b"]);
  assert.deepEqual(assignFormationLineup(["a", "a"], ["D", "M"], () => 50), ["a", "a"]);
});

test("changing formation preserves selected players and resets obsolete pitch assignments", () => {
  const positions = ["GK","DEF","DEF","DEF","DEF","MID","MID","MID","FWD","FWD","FWD"] as const;
  const players = positions.map((position, i) => ({ id: String(i), clubId: "c", position, overall: 65 })) as Player[];
  const lineup = players.map(p => p.id);
  const before = { id: "career", clubId: "c", formation: "4-3-3", style: "Possession", players, lineup,
    tacticalFamiliarity: 70, playerPositions: { "In possession|1": { x: 20, y: 20 } },
    phasePlayerPlans: { "In possession|1": { role: "CB", instruction: "Balanced", familiarity: 60 }, "In possession|0": { role: "ST", instruction: "Balanced", familiarity: 45 } }
  } as unknown as Career;
  const after = prepareSystemChange(before, { ...before, formation: "4-4-2" });
  assert.deepEqual([...after.lineup].sort(), [...lineup].sort());
  assert.equal(after.lineup[0], "0");
  assert.equal(after.lineup.slice(1,5).filter(id => players[Number(id)].position === "DEF").length, 4);
  assert.equal(after.lineup.slice(5,9).filter(id => players[Number(id)].position === "MID").length, 3);
  assert.deepEqual(after.playerPositions, {});
  assert.equal(after.phasePlayerPlans?.["In possession|1"]?.familiarity, 60);
  assert.equal(after.phasePlayerPlans?.["In possession|0"], undefined);
  assert.equal(before.lineup[5], "5");
  assert.equal(after.tacticalFamiliarity, 30);
  const editedPreset = { ...before, activeTacticalSystemId: "old-preset" };
  const edited = prepareSystemChange(editedPreset, { ...editedPreset, formation: "4-4-2" });
  assert.deepEqual(edited.playerPositions, {});
  assert.equal(edited.activeTacticalSystemId, null);
  const saved = prepareSystemChange(before, { ...before, formation: "4-4-2", activeTacticalSystemId: "saved" });
  assert.deepEqual(saved.playerPositions, before.playerPositions);
});
