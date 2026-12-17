import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { editClubIdentity, editClubStaff, editPlayerPositions } from "./editor-world-records";
import { getPlayerDetailedPositions, editPlayerAttribute, setEditedPlayerAttributes } from "./game";

const badge = { shape: "shield", emblem: "star", colors: ["#112233", "#ffffff"], foundingYear: 1900 } as const;
const staff = { id: "s", name: "Alex", role: "Assistant Manager" as const, age: 40, ability: 65, wage: 800 };
const world = { clubs: [{ id: "a", staff: [staff], board: [] }, { id: "b", rivals: [] }], aiManagerCareers: { s: { name: "Alex", reputation: 65 } } } as unknown as Career;

test("identity editing validates and maintains reciprocal rivalries", () => {
  const edit = { nickname: "The Stars", badge: { ...badge, colors: [...badge.colors] as [string, string] }, rivals: ["b"], history: [{ year: 1900, title: "Founded", detail: "First season" }] };
  const next = editClubIdentity(world, "a", edit);
  assert.deepEqual(next.clubs[1].rivals, ["a"]);
  assert.equal(next.clubs[0].foundedYear, 1900);
  assert.throws(() => editClubIdentity(world, "a", { ...edit, rivals: ["a"] }));
  assert.equal(world.clubs[0].nickname, undefined);
});

test("staff role changes move records to the correct group and retain manager history", () => {
  const next = editClubStaff(world, "a", "s", { ...staff, role: "Finance Director", name: "Morgan", attributes: undefined });
  assert.equal(next.clubs[0].staff?.length, 0);
  assert.equal(next.clubs[0].board?.[0].name, "Morgan");
  assert.equal(next.aiManagerCareers?.s.name, "Morgan");
  assert.throws(() => editClubStaff(world, "a", "s", { ...staff, role: "Assistant Manager", ability: 100 }));
});

test("detailed position edits preserve the chosen preference and reject mixed keepers", () => {
  const source = { ...world, players: [{ id: "p", position: "FWD", overall: 70 }] } as unknown as Career;
  const next = editPlayerPositions(source, "p", "F9", ["ST", "CAM"]);
  assert.equal(next.players[0].position, "FWD");
  assert.deepEqual(getPlayerDetailedPositions(next.players[0]).map(p => p.position), ["F9", "ST", "CAM"]);
  assert.throws(() => editPlayerPositions(source, "p", "GK", ["ST"]));
});

test("edited attributes retain a generated-baseline adjustment for future development", () => {
  const source = { ...world, players: [{ id: "p", position: "GK", overall: 70 }] } as unknown as Career;
  const next = editPlayerAttribute(source, "p", "handling", 42);
  assert.equal(next.players[0].attributes?.handling, 42);
  assert.equal(typeof next.players[0].attributeAdjustments?.handling, "number");
  assert.equal(source.players[0].attributes, undefined);
  setEditedPlayerAttributes(next.players[0], { handling: 45 });
  assert.equal(next.players[0].attributes?.handling, 45);
});
