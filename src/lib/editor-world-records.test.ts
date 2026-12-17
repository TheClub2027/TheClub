import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { editClubIdentity, editClubStaff } from "./editor-world-records";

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
