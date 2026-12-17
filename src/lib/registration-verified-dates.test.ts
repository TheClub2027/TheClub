import test from "node:test";
import assert from "node:assert/strict";
import { isRegistrationOpen, isClubTrainedLoanWindowOpen, registrationPeriods } from "./registration-calendar";
import { createCareer, getLoanRegistrationDecision, getRegistrationDecision, isClubTrainedForLoan } from "./game";

// Liga Portugal / SJPF 2026–27 general periods, and LFP's published deadline.
test("Portuguese general windows exclude the restricted loan extension", () => {
  assert.equal(registrationPeriods("Portugal", 2026).find(period => period.window === "Summer")?.closes, "2026-09-04");
  assert.equal(isRegistrationOpen("Portugal", "2026-09-07"), false);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-01", 1439), true);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-02"), false);
});

test("French registration closes at 20:00 local time", () => {
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1199), true);
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1200), false);
});

test("Portuguese loan extension requires three completed eligible parent-club seasons", () => {
  const record = { clubId: "parent", clubName: "Parent", country: "Portugal", fromSeason: 1, toSeason: null, squadLevel: "Reserves" as const, appearances: 0, goals: 0, assists: 0, cleanSheets: 0 };
  const player = { clubId: "parent", age: 19, clubHistory: [record] };
  assert.equal(isClubTrainedForLoan(player, 4), true);
  assert.equal(isClubTrainedForLoan(player, 3), false);
  assert.equal(isClubTrainedForLoan({ ...player, age: 28 }, 4), false);
  assert.equal(isClubTrainedForLoan({ ...player, clubId: "other" }, 4), false);
  assert.equal(isClubTrainedLoanWindowOpen("Portugal", "2026-09-05", true), true);
  assert.equal(isClubTrainedLoanWindowOpen("Portugal", "2026-09-08", false), false);
  assert.equal(isClubTrainedLoanWindowOpen("Portugal", "2026-09-09", true), false);
  assert.equal(isClubTrainedLoanWindowOpen("England", "2026-09-07", true), false);
});

test("the Portuguese extension allows a domestic loan without reopening transfers", () => {
  const career = createCareer("Loan window QA", "WPR");
  career.season = 4;
  career.calendarDate = "2026-09-07";
  const parent = career.clubs[0];
  const borrower = career.clubs[1];
  parent.country = borrower.country = "Portugal";
  const player = { ...career.players[0], clubId: parent.id, age: 19, clubHistory: [{
    clubId: parent.id, clubName: parent.name, country: "Portugal", fromSeason: 1, toSeason: null,
    squadLevel: "Reserves" as const, appearances: 0, goals: 0, assists: 0, cleanSheets: 0,
  }] };
  assert.equal(getRegistrationDecision(career, player, borrower.id).allowed, false);
  assert.equal(getLoanRegistrationDecision(career, player, borrower.id).allowed, true);
  borrower.country = "Spain";
  assert.equal(getLoanRegistrationDecision(career, player, borrower.id).allowed, false);
});
