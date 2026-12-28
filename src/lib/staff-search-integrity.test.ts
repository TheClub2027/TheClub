import assert from "node:assert/strict";
import test from "node:test";
import { searchWorldStaff } from "./world-staff-database";

test("staff search respects saved employer and profile changes across pages", () => {
  const first = searchWorldStaff("", "All roles", "All", 0, 2, {}, [], undefined, false, {}, 1, true).people[0];
  const profiles = { [first.id]: { ...first, name: "Unique Test Appointment", ability: 72 } };
  const overrides = { [first.id]: null };
  const found = searchWorldStaff("Unique Test Appointment", "All roles", "Available", 0, 10, overrides, [], undefined, false, profiles);
  assert.equal(found.total, 1);
  assert.equal(found.people[0].id, first.id);
  assert.equal(found.people[0].clubId, null);
  assert.equal(found.people[0].clubName, null);
  const hidden = searchWorldStaff("Unique Test Appointment", "All roles", "At a club", 0, 10, overrides, [], undefined, false, profiles);
  assert.equal(hidden.total, 0);
});
