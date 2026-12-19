import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, normalizeCareer } from "./game";
test("calendar advancement pays the manager without touching club cash", () => {
  const career = createCareer("Salary QA", "WPR");
  const wage = career.managerContract!.weeklyWage;
  const cash = career.clubs.find(c => c.id === career.clubId)!.balance;
  const next = advanceCareerDays(career, 7);
  assert.equal(next.managerEarnings!.balance, wage);
  assert.equal(next.clubs.find(c => c.id === career.clubId)!.balance, cash);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  const later = advanceCareerDays(restored, 7);
  assert.equal(later.managerEarnings!.balance, wage * 2);
  assert.equal(career.managerEarnings!.balance, 0);
});
