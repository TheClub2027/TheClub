import { getOwnerStaffShortlist } from "./ownership-shortlist";
import test from "node:test";
import assert from "node:assert/strict";
import { createOwnershipCareer, loadOwnershipMarketCountry, getOwnershipCountryConflict, startOwnershipDueDiligence, allocateOwnerCapital, appointOwnerStaff, setOwnerWageBudget, repayOwnerLoan, getClubWeeklyPayroll, getOwnerReserve } from "./game";
import { searchWorldStaff } from "./world-staff-database";

test("country limit covers different leagues and minority stakes", () => {
  const career = createOwnershipCareer("Country Test", "WPR");
  const club = career.clubs.find(c => c.id === career.clubId)!;
  const domestic = career.clubs.find(c => c.country === club.country && c.id !== club.id && c.leagueId !== club.leagueId)!;
  assert.ok(domestic);
  assert.equal(getOwnershipCountryConflict(career, domestic.id)?.id, club.id);
  assert.equal(startOwnershipDueDiligence(career, domestic.id), career);
  const expanded = loadOwnershipMarketCountry(career, "Spain");
  const foreign = expanded.clubs.find(c => c.country === "Spain")!;
  expanded.ownershipCareer!.minorityHoldings = [{ clubId: foreign.id, percent: 10, purchaseCost: 100, acquiredSeason: 1 }];
  const secondForeign = expanded.clubs.find(c => c.country === foreign.country && c.id !== foreign.id)!;
  assert.ok(secondForeign);
  assert.equal(getOwnershipCountryConflict(expanded, secondForeign.id)?.id, foreign.id);
  assert.equal(startOwnershipDueDiligence(expanded, secondForeign.id, 10), expanded);
});

test("capital and staff appointments affect only the owned club", () => {
  let career = createOwnershipCareer("Finance Test", "WPR");
  const id = career.clubId;
  const owner = career.ownershipCareer!;
  const capital = owner.capital;
  const club = career.clubs.find(c => c.id === id)!;
  const before = { balance: club.balance, debt: club.debt, transfer: club.transferBudget };
  assert.equal(allocateOwnerCapital(career, id, 1000000, 70, 50), career);
  career = allocateOwnerCapital(career, id, 1000000, 25, 40);
  const after = career.clubs.find(c => c.id === id)!;
  assert.equal(career.ownershipCareer!.capital, capital - 1000000);
  assert.equal(after.debt, before.debt - Math.min(before.debt, 250000));
  assert.equal(after.transferBudget, before.transfer + 400000);
  assert.equal(after.balance, before.balance + 1000000 - Math.min(before.debt, 250000));
  after.balance = getOwnerReserve(career, id, 3) + 10000000;
  const person = getOwnerStaffShortlist(career, id, "Head Scout", true)[0];
  assert.ok(person);
  career = appointOwnerStaff(career, id, "Head Scout", person.id);
  assert.equal(career.clubs.find(c => c.id === id)!.staff!.find(p => p.role === "Head Scout")?.id, person.id);
  assert.equal(career.staffChanges![person.id], id);
  assert.equal(appointOwnerStaff(career, id, "Head Scout", person.id), career);
  const payroll = getClubWeeklyPayroll(career, id).total;
  assert.equal(setOwnerWageBudget(career, id, Math.max(0, payroll - 100)), career);
  career.ownershipCareer!.loans = [{ id: "test-loan", clubId: id, clubName: after.name, originalAmount: 100000, outstandingBalance: 100000, annualInterestRate: .05, annualPrincipalPayment: 20000, termSeasonsRemaining: 5, issuedSeason: 1, lastServicedSeason: 0, status: "current" }];
  assert.equal(repayOwnerLoan(career, "test-loan", 100001).ownershipCareer!.loans![0].status, "repaid");
  assert.equal(repayOwnerLoan(career, "test-loan", 0), career);
});
