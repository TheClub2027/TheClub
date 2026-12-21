import test from "node:test";
import assert from "node:assert/strict";
import { beginNextSeason, createOwnershipCareer, fundOwnerCapitalProject, getOwnerReserve, getSeasonWeekCount } from "./game";

test("ownership rollover completes funded projects and records loan arrears once", () => {
  let career = createOwnershipCareer("Season lifecycle", "WPR");
  const id = career.clubId;
  const club = career.clubs.find(c => c.id === id)!;
  club.balance = getOwnerReserve(career, id, 3) + 100_000_000;
  const originalLevel = club.academyLevel;
  career = fundOwnerCapitalProject(career, id, "academyLevel");
  const owner = career.ownershipCareer!;
  assert.equal(owner.capitalProjects?.[0].status, "Funded");
  owner.capital = 0;
  owner.loans = [{ id: "arrears-test", clubId: id, clubName: club.name, originalAmount: 100000,
    outstandingBalance: 100000, annualInterestRate: .05, annualPrincipalPayment: 20000,
    termSeasonsRemaining: 5, issuedSeason: career.season, lastServicedSeason: 0, status: "current" }];
  const reputation = owner.reputation;
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  assert.equal(next.ownershipCareer!.capitalProjects![0].status, "Completed");
  assert.equal(next.clubs.find(c => c.id === id)!.academyLevel, originalLevel + 1);
  assert.equal(next.ownershipCareer!.loans![0].status, "arrears");
  assert.equal(next.ownershipCareer!.loans![0].outstandingBalance, 105000);
  assert.ok(next.ownershipCareer!.reputation < reputation);
  assert.equal(beginNextSeason(next), next);
  assert.equal(career.ownershipCareer!.capitalProjects![0].status, "Funded");
});
