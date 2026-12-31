import test from "node:test";
import assert from "node:assert/strict";
import type { Career, Player } from "./game";
import { englishTeamSheetRules, englishTeamSheetReport, englishAutomaticBench, balanceEnglishTeamSheet, englishDevelopedExemption } from "./english-team-sheet";

const career = { season: 1, clubs: [{ id: "c", country: "England", leagueId: "championship" },
  { id: "e", country: "England" },
  { id: "f", country: "France" }] } as unknown as Career;
function player(id: string, home: boolean, position: string, developed = false): Player {
  return { id, clubId: "c", age: 25, position, overall: 80 - Number(id) % 20,
    academyHistory: developed ? [{ clubId: "c", age: 17, season: -7 }, { clubId: "c", age: 18, season: -6 }] : [],
    clubHistory: [{ clubId: home ? "e" : "f", fromSeason: -7, toSeason: -4 }] } as unknown as Player;
}
test("EFL bench limits depend on club development and homegrown nominations", () => {
  const starters = Array.from({ length: 11 }, (_, i) => player(String(i), i < 4, i === 0 ? "GK" : "DEF"));
  const bench = Array.from({ length: 9 }, (_, i) => player(String(i+11), true, i === 0 ? "GK" : "MID"));
  assert.equal(englishTeamSheetRules(career, "c")?.benchMaximum, 9);
  const short = englishTeamSheetReport(career, "c", starters, bench)!;
  assert.equal(short.benchLimit, 8);
  assert.equal(short.errors.length, 1);
  bench[1] = player("12", true, "MID", true);
  const full = englishTeamSheetReport(career, "c", starters, bench)!;
  assert.equal(full.benchLimit, 9);
  assert.deepEqual(full.errors, []);
  assert.ok(englishAutomaticBench(career, "c", starters, bench).some(full.developed));
});
test("automatic balancing replaces non-homegrown starters when a legal bench alone is insufficient", () => {
  const starters = Array.from({ length: 11 }, (_, i) => player(String(i), false, i === 0 ? "GK" : "DEF"));
  const available = Array.from({ length: 12 }, (_, i) => player(String(i+20), true, i === 0 ? "GK" : "DEF", i === 1));
  const result = balanceEnglishTeamSheet(career, "c", starters, available);
  assert.equal(result.starters.length, 11);
  assert.equal(new Set([...result.starters, ...result.bench].map(p => p.id)).size, result.starters.length + result.bench.length);
  assert.deepEqual(englishTeamSheetReport(career, "c", result.starters, result.bench)?.errors, []);
});

test("league-specific limits do not apply to cup or non-English clubs", () => {
  const lower = { ...career, clubs: [{ id: "c", country: "England", leagueId: "league-one" }] } as unknown as Career;
  assert.equal(englishTeamSheetRules(lower, "c")?.benchMaximum, 7);
  assert.equal(englishTeamSheetRules(lower, "c")?.reducedBench, 6);
  assert.equal(englishTeamSheetRules(career, "f"), null);
});

test("two qualifying developed transfers restore the full bench", () => {
  const players = ["1", "2"].map(id => ({
    ...player(id, true, "MID", true), clubId: "destination", age: 21, dateOfBirth: "2005-06-01",
  }));
  const qualifying = {
    ...career, calendarDate: "2026-08-01",
    clubs: [...career.clubs, { id: "destination", country: "England", leagueId: "premier" }],
    players, transferHistory: players.map(p => ({
      playerId: p.id, fromClubId: "c", toClubId: "destination", season: 1, fee: 15000,
    })),
  } as unknown as Career;
  assert.equal(englishDevelopedExemption(qualifying, "c"), true);
  assert.equal(englishTeamSheetReport(qualifying, "c", [], [])?.benchLimit, 9);
  assert.equal(englishDevelopedExemption({ ...qualifying, transferHistory: qualifying.transferHistory!.slice(0, 1) }, "c"), false);
  assert.equal(englishDevelopedExemption({ ...qualifying, transferHistory: qualifying.transferHistory!.map(t => ({ ...t, upfrontFee: 9999 })) }, "c"), false);
  assert.equal(englishDevelopedExemption({ ...qualifying, players: qualifying.players.map(p => ({ ...p, dateOfBirth: "2000-01-01" })) }, "c"), false);
});
