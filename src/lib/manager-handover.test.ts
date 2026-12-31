import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, createUnemployedCareer, getClub, normalizeCareer, playMatchday } from "./game";

test("human appointments release the duplicate incumbent and dismissal installs a caretaker", () => {
  const career = createCareer("Handover QA", "PLY");
  const club = getClub(career);
  assert.equal(club.staff?.filter(p => p.role === "First-Team Manager").length, 0);
  assert.ok(Object.values(career.staffChanges ?? {}).includes(null));
  career.clubs.find(item => item.id === club.id)!.managerSackingPoint = 35;
  career.pressure = 100;
  const dismissed = playMatchday(career, 42, undefined, undefined, undefined, true);
  assert.equal(dismissed.unemployed, true);
  assert.equal(dismissed.managerContract, null);
  assert.equal(dismissed.managerCareerHistory?.at(-1)?.endReason, "Dismissed");
  const caretaker = getClub(dismissed).staff?.find(p => p.role === "First-Team Manager");
  assert.ok(caretaker);
  assert.equal(dismissed.staffChanges?.[caretaker.id], club.id);
  assert.equal(dismissed.aiManagerCareers?.[caretaker.id]?.spells.at(-1)?.clubId, club.id);
  assert.equal(career.unemployed, false);
  const continued = playMatchday(dismissed, 43, undefined, undefined, undefined, true);
  assert.ok(continued.round > dismissed.round);
  assert.ok((continued.aiManagerCareers?.[caretaker.id]?.spells.at(-1)?.matches ?? 0) >= 1);
});

test("unemployed starts retain the world manager and legacy duplicate posts are repaired", () => {
  const career = createUnemployedCareer("Free Agent QA", "PLY");
  assert.equal(career.unemployed, true);
  assert.ok(getClub(career).staff?.some(p => p.role === "First-Team Manager"));
  const legacy = structuredClone(career);
  legacy.unemployed = false;
  const repaired = normalizeCareer(legacy);
  assert.equal(getClub(repaired).staff?.some(p => p.role === "First-Team Manager"), false);
  assert.ok(getClub(career).staff?.some(p => p.role === "First-Team Manager"));
});
