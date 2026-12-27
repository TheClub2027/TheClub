import test from "node:test";
import assert from "node:assert/strict";
import type { Player } from "./game";
import { reviewSquadDepth } from "./squad-depth-review";

function player(id: string, fields: Partial<Player> = {}): Player {
  return { id, name: id, age: 25, position: "DEF", overall: 65, potential: 70,
    wage: 1000, value: 10000, contractYears: 2, morale: 70, clubId: "club", trainingFocus: "Balanced", ...fields };
}
test("depth review distinguishes senior availability, youth cover and contract risk", () => {
  const players = [player("senior", { squadLevel: "First team", contractYears: 1 }),
    player("injured", { squadLevel: "First team" }), player("youth", { age: 18, squadLevel: "U18" })];
  const units = reviewSquadDepth(players, ["senior"], () => [{ position: "DC", proficiency: 90 }, { position: "DR", proficiency: 70 }], p => p.id === "injured");
  const cb = units.find(u => u.name === "Centre-backs")!;
  assert.equal(cb.status, "Critical");
  assert.equal(cb.senior, 1);
  assert.equal(cb.available, 2);
  assert.equal(cb.unavailable, 1);
  assert.equal(cb.expiring, 1);
  assert.equal(cb.selected, 1);
  assert.equal(units.find(u => u.name === "Full-backs")!.available, 2);
  assert.equal(units.find(u => u.name === "Goalkeepers")!.status, "Critical");
});
test("low proficiency and retired players do not inflate coverage", () => {
  const units = reviewSquadDepth([player("retired", { retired: true }), player("weak")], [],
    p => [{ position: "DC", proficiency: p.id === "weak" ? 64 : 100 }], () => false);
  assert.equal(units.find(u => u.name === "Centre-backs")!.candidates.length, 0);
});
