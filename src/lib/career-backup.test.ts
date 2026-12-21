import test from "node:test";
import assert from "node:assert/strict";
import { parseCareerBackup } from "./career-backup";

const backup = { id: "career-1", manager: "Alex", clubId: "club-1", season: 2026,
  clubs: [{ id: "club-1" }], players: [{ id: "player-1" }], fixtures: [{ id: "fixture-1" }] };

test("career backup parser accepts existing JSON exports without changing their content", () => {
  assert.deepEqual(parseCareerBackup(JSON.stringify(backup)), backup);
});

test("invalid and incomplete backups fail before migration", () => {
  assert.throws(() => parseCareerBackup("{broken"), /valid JSON/);
  assert.throws(() => parseCareerBackup("null"), /not a career/);
  assert.throws(() => parseCareerBackup(JSON.stringify({ ...backup, clubId: "missing" })), /managed club/);
  assert.throws(() => parseCareerBackup(JSON.stringify({ ...backup, players: [null] })), /incomplete/);
  assert.throws(() => parseCareerBackup(JSON.stringify({ ...backup, fixtures: [{}] })), /incomplete/);
  assert.throws(() => parseCareerBackup(JSON.stringify({ ...backup, season: "2026" })), /missing/);
});
