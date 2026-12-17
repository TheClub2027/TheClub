import test from "node:test";
import assert from "node:assert/strict";
import { backgroundMatchAttendance, simulateWorldCountrySeason } from "./world-season-simulation";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { expandWorldLeagueArchive, validateWorldLeagueResults } from "./world-league-archive";

test("background league scorelines reconcile with both final tables", () => {
  const season = simulateWorldCountrySeason(1, "Japan");
  assert.ok(season);
  for (const table of season.summary.tables!) {
    const results = validateWorldLeagueResults(table);
    assert.ok(results);
    assert.equal(results.length, table.rows.length * (table.rows.length - 1));
    const archive = expandWorldLeagueArchive(1, "Japan", "League", table, (id) => id);
    assert.equal(archive.results?.length, results.length);
    assert.equal(archive.records.champion?.clubId, table.rows[0][0]);
    assert.ok(archive.records.biggestVictory);
    assert.ok(archive.records.highestAttendance);
    assert.ok(archive.records.lowestAttendance);
    assert.ok(archive.records.averageAttendance! > 0);
    assert.ok(results.every(result => Number.isInteger(result[5]) && result[5]! > 0));
    const invalidAttendance = structuredClone(table);
    invalidAttendance.results![0][5] = -1;
    assert.equal(validateWorldLeagueResults(invalidAttendance), undefined);
    const damaged = structuredClone(table);
    damaged.results![0][3] += 1;
    assert.equal(validateWorldLeagueResults(damaged), undefined, "corrupt results cannot appear as historical facts");
    const duplicate = structuredClone(table);
    duplicate.results![1] = duplicate.results![0];
    assert.equal(validateWorldLeagueResults(duplicate), undefined);
    assert.equal(validateWorldLeagueResults({ ...table, results: undefined }), undefined, "legacy tables do not invent scores");
  }
});

test("background attendance respects ground capacity and is deterministic", () => {
  const home = WORLD_CLUB_SEEDS.find(club => club.country === "Japan")!;
  const away = WORLD_CLUB_SEEDS.find(club => club.country === "Japan" && club.short !== home.short)!;
  const attendance = backgroundMatchAttendance(home, away, "test", 1, 3, 12);
  assert.equal(attendance, backgroundMatchAttendance(home, away, "test", 1, 3, 12));
  assert.ok(attendance > 0 && attendance <= home.capacity);
  assert.ok(backgroundMatchAttendance(home, away, "test", 2, 3, 12) <= attendance);
});

test("a damaged goals-against total cannot validate against a scoreline ledger", () => {
  const table = {
    leagueId: "test",
    rows: [["a", 2, 0, 0, 3, 0], ["b", 0, 0, 2, 0, 3]] as Array<[string, number, number, number, number, number]>,
    results: [[1, 0, 1, 2, 0], [2, 1, 0, 1, 1]] as Array<[number, number, number, number, number]>,
  };
  // Correct the second fixture to produce a second win for A.
  table.results[1] = [2, 1, 0, 0, 1];
  assert.ok(validateWorldLeagueResults(table));
  const damaged = structuredClone(table);
  damaged.rows[1][5]++;
  assert.equal(validateWorldLeagueResults(damaged), undefined);
});

test("world archive preserves only movement belonging to its own division", () => {
  const table = { leagueId: "top", rows: [
    ["a", 2, 0, 0, 3, 0], ["b", 0, 0, 2, 0, 3],
  ] as Array<[string, number, number, number, number, number]> };
  const archive = expandWorldLeagueArchive(1, "Test", "Top", table, id => id, {
    promotedClubIds: ["outside", "outside"], relegatedClubIds: ["b", "b"],
  });
  assert.deepEqual(archive.promotedClubIds, []);
  assert.deepEqual(archive.relegatedClubIds, ["b"]);
  assert.equal(archive.table[1].relegated, true);
  assert.equal(archive.table[0].relegated, false);
});
