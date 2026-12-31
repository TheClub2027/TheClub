import test from "node:test";
import assert from "node:assert/strict";
import { splitStadiumTrading, stadiumTradingAccrual, stadiumTradingMonths } from "./stadium-trading";
import { advanceCareerDays, createCareer, getClub, getClubFinancialForecast, getStadiumTrading, normalizeCareer } from "./game";
import { leagueDefinition } from "./league-pyramid";

test("calendar trading reconciles across daily, bulk and leap-year boundaries", () => {
  const split = splitStadiumTrading([{ key: "Hotel", amount: 1000, yearRoundShare: .8 }, { key: "Boards", amount: 100, yearRoundShare: 0 }], 20);
  assert.equal(split.matchday, 300);
  assert.equal(split.yearRound, 16000);
  const annual = 1234567;
  const days = ["2028-12-29", "2028-12-30", "2028-12-31", "2029-01-01", "2029-01-02"];
  assert.equal(days.slice(1).reduce((sum, date, i) => sum + stadiumTradingAccrual(annual, days[i], date), 0), stadiumTradingAccrual(annual, days[0], days.at(-1)!));
  assert.equal(stadiumTradingAccrual(annual, "2028-01-01", "2029-01-01"), annual);
  assert.equal(stadiumTradingAccrual(annual, "invalid", "2029-01-01"), 0);
  const months = stadiumTradingMonths(annual, "2028-11-14", "2029-02-03");
  assert.equal(months.length, 4);
  assert.equal(months.reduce((sum, row) => sum + row.amount, 0), stadiumTradingAccrual(annual, "2028-11-14", "2029-02-03"));
});

test("year-round trading is paid once on calendar advancement and survives a save", () => {
  const career = createCareer("Stadium trading QA", "WPR");
  const club = getClub(career);
  club.stadium.hotelLevel = 2;
  const annual = getStadiumTrading(club.stadium, club.reputation, Math.floor(38 / 2)).yearRound;
  assert.ok(annual > 0);
  const forecast = getClubFinancialForecast(career, club.id, 1)[0];
  assert.ok(forecast.incomeBreakdown.stadiumYearRound > 0);
  const next = advanceCareerDays(career, 2);
  const received = next.finance.filter(entry => entry.label === "Year-round stadium trading" && entry.clubId === club.id).reduce((sum, entry) => sum + entry.amount, 0);
  const costs = next.finance.filter(entry => entry.label === "Year-round stadium trading costs" && entry.clubId === club.id).reduce((sum, entry) => sum - entry.amount, 0);
  assert.equal(received - costs, getClub(next).balance - club.balance);
  assert.ok(costs > 0 && costs < received);
  assert.ok(received > 0);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  assert.equal(getClub(restored).stadium.tradingLastDate, getClub(next).stadium.tradingLastDate);
  const later = advanceCareerDays(restored, 1);
  assert.ok(getClub(later).balance > getClub(restored).balance);
  assert.equal(getClub(career).balance, club.balance);

  // A new facility only trades from its actual handover, even when time is skipped.
  const site = getClub(later);
  const date = later.calendarDate!;
  const addDays = (n: number) => new Date(Date.parse(date + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  site.stadium.hotelLevel = 0;
  site.stadium.project = { name: "Hotel", weeksLeft: 1, totalWeeks: 1, progressDays: 5, cost: 100,
    upgrades: { hotelLevel: 1 }, finance: { paid: 100, total: 100 }, lastProgressDate: date };
  const matches = Math.floor(leagueDefinition(site.leagueId).rounds / 2);
  const before = getStadiumTrading(site.stadium, site.reputation, matches);
  const after = getStadiumTrading({ ...site.stadium, hotelLevel: 1 }, site.reputation, matches);
  const jumped = advanceCareerDays(later, 5);
  const net = (trading: typeof before, from: string, to: string) => stadiumTradingAccrual(trading.yearRound, from, to) - stadiumTradingAccrual(trading.operatingCost, from, to);
  assert.equal(getClub(jumped).balance - site.balance, net(before, date, addDays(2)) + net(after, addDays(2), addDays(5)));
  assert.equal(getClub(jumped).stadium.hotelLevel, 1);
});
