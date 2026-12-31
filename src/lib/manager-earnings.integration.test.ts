import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, normalizeCareer } from "./game";
test("calendar advancement pays the manager without touching club cash", () => {
  const career = createCareer("Salary QA", "WPR");
  const wage = career.managerContract!.weeklyWage;
  const cash = career.clubs.find(c => c.id === career.clubId)!.balance;
  const next = advanceCareerDays(career, 7);
  assert.equal(next.managerEarnings!.balance, wage);
  const trading = next.finance.filter(entry => entry.clubId === career.clubId && entry.label.startsWith("Year-round stadium trading"))
    .reduce((total, entry) => total + entry.amount, 0);
  assert.equal(next.clubs.find(c => c.id === career.clubId)!.balance, cash + trading, "only stadium trading changes club cash");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  const later = advanceCareerDays(restored, 7);
  assert.equal(later.managerEarnings!.balance, wage * 2);
  assert.equal(career.managerEarnings!.balance, 0);
});
