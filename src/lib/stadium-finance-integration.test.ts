import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getClubFinancialForecast, normalizeCareer, advanceCareerDays, startStadiumProject } from "./game";

test("construction deposits, forecast, save and milestone settlement reconcile", () => {
  const career = createCareer("Capital works QA", "WPR");
  const club = getClub(career);
  club.balance = 100000000; club.boardTrust = 85;
  const originalBalance = club.balance;
  const funded = startStadiumProject(career, "Medical centre", 1000000, 2, { medicalCentreLevel: 1 });
  assert.notEqual(funded, career);
  assert.equal(getClub(funded).balance, originalBalance - 300000);
  assert.equal(funded.finance[0].amount, -300000);
  const forecast = getClubFinancialForecast(funded, funded.clubId, 1)[0];
  assert.equal(forecast.expenditureBreakdown.stadiumInstallments, 700000);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(funded)));
  assert.equal(getClub(restored).stadium.project?.finance?.paid, 300000);
  const halfway = advanceCareerDays(restored, 7);
  assert.equal(getClub(halfway).stadium.project?.finance?.paid, 700000);
  assert.equal(halfway.finance.find(e => e.label === "Construction instalment · Medical centre")?.amount, -400000);
  getClub(halfway).balance = -1000000000;
  const stalled = advanceCareerDays(halfway, 7);
  assert.equal(getClub(stalled).stadium.project?.weeksLeft, 1);
  assert.equal(getClub(halfway).stadium.project?.finance?.stalled, false);
  assert.equal(getClub(stalled).stadium.project?.finance?.stalled, true);
  assert.notEqual(getClub(stalled).stadium.medicalCentreLevel, 1);
});

test("commissioning needs the deposit and later milestones can be funded separately", () => {
  const career = createCareer("Deposit QA", "WPR");
  const club = getClub(career);
  club.balance = 350000; club.boardTrust = 85;
  const funded = startStadiumProject(career, "Medical centre", 1000000, 2, { medicalCentreLevel: 1 });
  assert.notEqual(funded, career);
  assert.equal(getClub(funded).balance, 50000);
  const stalled = advanceCareerDays(funded, 7);
  assert.equal(getClub(stalled).stadium.project?.finance?.stalled, true);
  assert.equal(getClub(stalled).stadium.project?.finance?.paid, 300000);
  getClub(stalled).balance = 1000000;
  const completed = advanceCareerDays(stalled, 15);
  assert.equal(getClub(completed).stadium.project, null);
  assert.equal(getClub(completed).stadium.medicalCentreLevel, 1);
  club.balance = 299999;
  assert.equal(startStadiumProject(career, "Medical centre", 1000000, 2, { medicalCentreLevel: 1 }), career);
});
