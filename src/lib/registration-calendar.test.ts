import test from "node:test";
import assert from "node:assert/strict";
import { isRegistrationOpen, nextRegistrationOpening, registrationPeriods, registrationClosingMinute } from "./registration-calendar";
import { createCareer, getNextTransferDeadline, getRegistrationDecision, advanceTransferDeadline, advanceCareerDays, getCalendarDate, getClub, getTransferDemand, negotiateTransferOffer } from "./game";

test("Dutch deadlines and the Belgian split summer window use published dates", () => {
  assert.equal(isRegistrationOpen("Netherlands", "2026-06-21"), false);
  assert.equal(isRegistrationOpen("Netherlands", "2026-09-02", 1439), true);
  assert.equal(isRegistrationOpen("Netherlands", "2026-09-02", 1440), false);
  assert.equal(isRegistrationOpen("Netherlands", "2027-01-03"), false);
  assert.equal(isRegistrationOpen("Netherlands", "2027-02-02", 1439), true);
  assert.equal(isRegistrationOpen("Netherlands", "2027-02-03"), false);
  assert.equal(isRegistrationOpen("Belgium", "2026-07-07"), true);
  assert.equal(isRegistrationOpen("Belgium", "2026-09-04"), false);
  assert.equal(nextRegistrationOpening("Belgium", "2026-09-04"), "2026-09-08");
  assert.equal(isRegistrationOpen("Belgium", "2026-10-05", 1439), true);
  assert.equal(isRegistrationOpen("Belgium", "2026-10-06"), false);
  assert.ok(registrationPeriods("Belgium", 2027).every(period => !period.confirmed));
});

test("Italian winter registration crosses the calendar year and closes at 20:00", () => {
  assert.equal(isRegistrationOpen("Italy", "2026-12-27"), false);
  assert.equal(isRegistrationOpen("Italy", "2026-12-28"), true);
  assert.equal(isRegistrationOpen("Italy", "2027-01-01"), true);
  assert.equal(isRegistrationOpen("Italy", "2027-02-01", 1199), true);
  assert.equal(isRegistrationOpen("Italy", "2027-02-01", 1200), false);
  assert.equal(isRegistrationOpen("Italy", "2027-02-02"), false);
});

test("the next opening skips a deadline that has already passed today", () => {
  assert.equal(nextRegistrationOpening("England", "2026-09-01", 1379), "2026-09-01");
  assert.equal(nextRegistrationOpening("England", "2026-09-01", 1380), "2027-01-01");
  assert.equal(nextRegistrationOpening("Italy", "2027-02-01", 1200), "2027-06-29");
});

test("published registration periods include opening and closing dates", () => {
  assert.equal(isRegistrationOpen("England", "2026-06-14"), false);
  assert.equal(isRegistrationOpen("England", "2026-06-15"), true);
  assert.equal(isRegistrationOpen("England", "2026-09-01"), true);
  assert.equal(isRegistrationOpen("England", "2026-09-02"), false);
  assert.equal(isRegistrationOpen("England", "2027-02-01"), true);
  assert.equal(isRegistrationOpen("England", "2027-02-02"), false);
  assert.equal(isRegistrationOpen("Japan", "2027-03-03"), true);
  assert.equal(isRegistrationOpen("Japan", "2027-03-04"), false);
  assert.equal(isRegistrationOpen("Brazil", "2026-04-01"), false);
  assert.equal(isRegistrationOpen("Brazil", "2026-07-06"), true);
  assert.equal(isRegistrationOpen("Spain", "2027-01-01"), false);
  assert.equal(isRegistrationOpen("Spain", "2027-01-02"), true);
  assert.equal(isRegistrationOpen("Spain", "2027-02-01"), true);
  assert.equal(isRegistrationOpen("Spain", "2027-02-01"), true);
  assert.equal(isRegistrationOpen("Spain", "2027-02-02"), false);
  assert.equal(isRegistrationOpen("England", "2027-02-02"), false);
  assert.equal(isRegistrationOpen("France", "2027-02-02"), false);
  assert.equal(registrationPeriods("England", 2027).find(period => period.window === "Winter")?.confirmed, true);
  assert.equal(isRegistrationOpen("Italy", "2026-12-27"), false);
  assert.equal(isRegistrationOpen("Italy", "2026-12-28"), true);
  assert.equal(isRegistrationOpen("Italy", "2027-01-02"), true);
  assert.equal(isRegistrationOpen("Italy", "2027-02-01"), true);
  assert.equal(isRegistrationOpen("Italy", "2027-02-02"), false);
  assert.equal(nextRegistrationOpening("Italy", "2026-10-01"), "2026-12-28");
  assert.equal(isRegistrationOpen("Italy", "2027-02-01", 1200), false);
  assert.equal(isRegistrationOpen("Germany", "2026-09-01", 1199), true);
  assert.equal(isRegistrationOpen("Germany", "2026-09-01", 1200), false);
  assert.equal(nextRegistrationOpening("England", "2026-10-01"), "2027-01-01");
  assert.equal(registrationPeriods("England", 2026).length, 2);
  assert.equal(registrationClosingMinute("France"), 1200);
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1199), true);
  assert.equal(isRegistrationOpen("France", "2027-02-01", 1200), false);
  assert.equal(isRegistrationOpen("England", "2027-02-01", 1380), false);
  assert.equal(isRegistrationOpen("Spain", "2027-02-01", 1439), true);
  assert.equal(isRegistrationOpen("Spain", "2027-02-02", 0), false);
  assert.equal(isRegistrationOpen("Portugal", "2027-01-03"), false);
  assert.equal(isRegistrationOpen("Portugal", "2027-01-04"), true);
  assert.equal(isRegistrationOpen("Portugal", "2026-09-15"), false);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-01"), true);
  assert.equal(isRegistrationOpen("Portugal", "2027-02-02"), false);
  assert.equal(isRegistrationOpen("Poland", "2027-01-17"), false);
  assert.equal(isRegistrationOpen("Poland", "2027-01-18"), true);
  assert.equal(isRegistrationOpen("Czechia", "2027-02-12"), true);
  assert.equal(isRegistrationOpen("Czechia", "2027-02-13"), false);
  assert.equal(registrationPeriods("Turkey", 2026).find(period => period.window === "Summer")?.opens, "2026-06-22");
});

test("a closed-window transfer reserves funds and completes once at reopening", () => {
  const career = createCareer("Transfer QA", "WPR");
  career.calendarDate = "2026-10-15";
  const buyer = getClub(career);
  buyer.balance = 2_000_000_000;
  buyer.transferBudget = 1_000_000_000;
  const target = career.players.find(player => player.age >= 26 && player.clubId && player.clubId !== buyer.id
    && career.clubs.find(club => club.id === player.clubId)?.leagueId === buyer.leagueId)!;
  assert.ok(target);
  const demand = getTransferDemand(career, target.id)!;
  const result = negotiateTransferOffer(career, target.id, demand);
  assert.equal(result.status, "accepted", result.message);
  assert.equal(result.career.scheduledTransfers?.[0].dueDate, "2027-01-01");
  assert.equal(result.career.players.find(player => player.id === target.id)?.clubId, target.clubId);
  assert.equal(getClub(result.career).transferBudget, buyer.transferBudget - demand.fee);
  const reopened = advanceCareerDays(result.career, 78);
  assert.equal(reopened.scheduledTransfers?.[0].status, "Completed");
  assert.equal(reopened.players.find(player => player.id === target.id)?.clubId, buyer.id);
  assert.equal(reopened.transferHistory?.filter(record => record.playerId === target.id && record.toClubId === buyer.id).length, 1);
  assert.equal(result.career.scheduledTransfers?.[0].status, "Agreed", "calendar advance leaves the previous save unchanged");
});

test("registration closes on deadline and permits unattached players", () => {
  const career = createCareer("Test Manager", "WPR");
  career.calendarDate = "2026-09-01";
  const contracted = { clubId: "other", contractYears: 2 };
  assert.equal(getRegistrationDecision(career, contracted).allowed, true);
  assert.equal(getNextTransferDeadline(career).date, getCalendarDate(career));
  const closed = advanceTransferDeadline(career, 14 * 60);
  assert.equal(getRegistrationDecision(closed, contracted).allowed, false);
  assert.equal(getRegistrationDecision(closed, { clubId: null, contractYears: 0 }).allowed, true);
  assert.equal(getNextTransferDeadline(closed).date, "2027-02-01");
  career.calendarDate = "2026-10-15";
  assert.equal(getRegistrationDecision(career, contracted).allowed, false);
});
