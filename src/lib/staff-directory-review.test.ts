import test from "node:test";
import assert from "node:assert/strict";
import { searchWorldStaff, getWorldStaffById } from "./world-staff-database";

test("staff browsing includes specialists, varied ratings and stable identities", () => {
  const { people } = searchWorldStaff("", "All roles", "All", 0, 40, {}, [], undefined, false, {}, 1, true);
  assert.ok(people.some(p => p.role === "Scout" || p.role === "Technical Director"));
  assert.ok(new Set(people.map(p => p.role)).size >= 12);
  assert.ok(people.some(p => p.ability < 70) && people.some(p => p.ability >= 80));
  assert.ok(new Set(people.map(p => p.name)).size > 30);
  assert.ok(new Set(people.map(p => p.ability)).size > 12);
  assert.ok(people.filter(p => p.age >= 35 && p.age <= 65).length > 20);
  for (const person of people) {
    assert.equal(getWorldStaffById(person.id)?.name, person.name);
    assert.ok(Object.values(person.attributes ?? {}).every(value => value <= person.ability + 8));
  }
});
