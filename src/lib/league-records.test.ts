import test from "node:test";
import assert from "node:assert/strict";
import { deriveLeagueSeasonRecordBook } from "./league-records";

test("historical losses reset on draws and wins, in match order", () => {
  const table = [
    { clubId: "a", club: "Amber", position: 1, points: 9, wins: 3, draws: 0 },
    { clubId: "b", club: "Birch", position: 2, points: 2, wins: 0, draws: 2 },
    { clubId: "c", club: "Cedar", position: 3, points: 0, wins: 0, draws: 0 },
  ];
  const records = deriveLeagueSeasonRecordBook(table, [
    [5, 0, 2, 2, 0], [2, 0, 2, 1, 0], [3, 1, 2, 0, 0],
    [1, 0, 1, 2, 0], [4, 0, 1, 0, 1], [6, 1, 2, 1, 0],
  ]);
  assert.deepEqual(records.longestLosingRun, { clubId: "c", clubName: "Cedar", matches: 2 });
  assert.deepEqual(records.pointsDeductions, []);
});

test("deductions are recorded separately from points earned on the pitch", () => {
  const records = deriveLeagueSeasonRecordBook([
    { clubId: "a", club: "Amber", position: 1, points: 64, wins: 23, draws: 1 },
    { clubId: "b", club: "Birch", position: 2, points: 60, wins: 20, draws: 0, pointsDeducted: 0 },
  ], []);
  assert.deepEqual(records.pointsDeductions, [{ clubId: "a", clubName: "Amber", points: 6 }]);
  assert.equal(records.longestLosingRun, null);
});

test("scoreline indexes follow stored rows even if positions are unsorted", () => {
  const table = [
    { clubId: "b", club: "Birch", position: 2, points: 0 },
    { clubId: "a", club: "Amber", position: 1, points: 6 },
  ];
  const records = deriveLeagueSeasonRecordBook(table, [[1, 0, 1, 0, 2], [2, 1, 0, 1, 0]]);
  assert.equal(records.champion?.clubId, "a");
  assert.deepEqual(records.longestLosingRun, { clubId: "b", clubName: "Birch", matches: 2 });
  assert.equal(records.biggestVictory?.homeClubId, "b");
});
