import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

// Read the completed soak checkpoint without copying its private player records.
const path = process.argv[2];
const expected = Number(process.argv[3] ?? 30);
if (!path || !Number.isInteger(expected) || expected < 1) throw new Error('Pass a checkpoint path and season count.');
const career = JSON.parse(readFileSync(path, 'utf8'));
assert.equal(career.season, expected + 1);
const archives = career.leagueHistory ?? [];
const seasons = [...new Set(archives.map(record => record.season))].sort((a, b) => a - b);
assert.deepEqual(seasons, Array.from({ length: expected }, (_, i) => i + 1));
const keys = new Set();
let rows = 0, results = 0;
for (const archive of archives) {
  const key = `${archive.season}:${archive.leagueId}`;
  assert.ok(!keys.has(key), `Duplicate archive ${key}`);
  keys.add(key);
  assert.ok(archive.table.length && archive.results?.length, `Incomplete archive ${key}`);
  let gf = 0, ga = 0;
  for (const row of archive.table) {
    assert.equal(row.played, row.wins + (row.draws ?? 0) + (row.losses ?? 0), `${key} ${row.club} played`);
    assert.equal(row.points, row.wins * 3 + (row.draws ?? 0) - (row.pointsDeducted ?? 0), `${key} ${row.club} points`);
    gf += row.goalsFor ?? 0; ga += row.goalsAgainst ?? 0; rows++;
  }
  assert.equal(gf, ga, `${key} goals`);
  results += archive.results.length;
}
assert.equal(new Set(career.players.map(p => p.id)).size, career.players.length);
assert.ok(career.players.every(p => Number.isFinite(p.overall) && Number.isFinite(p.value) && (!p.retired || p.clubId === null)));
const report = { complete: true, checkpoint: basename(path), seasons: expected, nextSeason: career.season, archives: archives.length, tableRows: rows, archivedResults: results, players: career.players.length };
if (process.argv[4]) writeFileSync(process.argv[4], JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
