import test from "node:test";
import assert from "node:assert/strict";
import { exactAgeRange, initialPlayerKnowledge, isPublicSeniorProfile } from "./player-knowledge";
import { clubLeadershipCeiling } from "./world-staff-database";
import { ownerCandidateFit } from "./ownership-shortlist";
import type { StaffMember } from "./world-staff-database";

test("established senior players are public while youth and obscure players retain uncertainty", () => {
  assert.equal(initialPlayerKnowledge("England", { id: "star", age: 27, overall: 88 }), true);
  assert.equal(isPublicSeniorProfile({ id: "academy", age: 17, overall: 90, group: "Academy" }), false);
  assert.equal(isPublicSeniorProfile({ id: "local", age: 25, overall: 62, clubReputation: 40 }), false);
  assert.equal(isPublicSeniorProfile({ id: "regular", age: 25, overall: 77, clubReputation: 82 }), true);
  const known = Array.from({length: 1000}, (_, i) => initialPlayerKnowledge("England", { id: "y" + i, age: 17, group: "Academy" })).filter(Boolean).length;
  assert.ok(known > 30 && known < 120);
});

test("exact age filters reject invalid entries", () => {
  assert.deepEqual(exactAgeRange("23"), { minAge: 23, maxAge: 23 });
  for (const value of ["", "2", "61", "23.5", "abc"]) assert.equal(exactAgeRange(value), undefined);
});

test("leadership ceilings and candidate suitability reflect club stature", () => {
  assert.ok(clubLeadershipCeiling(30, 1) < 55);
  assert.ok(clubLeadershipCeiling(90, 1) > 90);
  const candidate = { ability: 90, experience: 20 } as StaffMember;
  assert.equal(ownerCandidateFit({ reputation: 30, balance: 350000 }, candidate).eligible, false);
  assert.equal(ownerCandidateFit({ reputation: 90, balance: 100000000 }, candidate).eligible, true);
  assert.equal(ownerCandidateFit({ reputation: 99, balance: 1000000000 }, { ...candidate, ability: 99 }).eligible, false);
});
