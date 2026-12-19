import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { WORLD_COUNTRIES, WORLD_LEAGUES } from "../src/lib/world-leagues";
import { simulateWorldCountrySeason, worldLeagueIdForClub } from "../src/lib/world-season-simulation";

const output = process.argv[2] ?? "reports/world-season-audit.json";
const seasons = Number(process.argv[3] ?? 1);
assert.ok(Number.isInteger(seasons) && seasons >= 1 && seasons <= 100);
const failures: { country: string; season: number; error: string }[] = [];
const skipped: string[] = [];
const leagueCounts = new Map<string, number>();
for (const league of WORLD_LEAGUES) leagueCounts.set(league.country, (leagueCounts.get(league.country) ?? 0) + 1);
let countries = 0;
let matches = 0;
const milestones: Record<number, { countries: number; matches: number }> = {};
for (const { country } of WORLD_COUNTRIES) {
  if (country === "England" || (leagueCounts.get(country) ?? 0) < 2) {
    skipped.push(country);
    continue;
  }
  let overrides: Record<string, string> = {};
  let completed = true;
  for (let season = 1; season <= seasons; season++) try {
    const result = simulateWorldCountrySeason(season, country, overrides);
    assert.ok(result, "country simulation unavailable");
    const tables = [result.tables.top, result.tables.second];
    const ids = tables.flatMap(table => table.map(row => row.clubId));
    assert.equal(new Set(ids).size, ids.length, "duplicate club");
    for (const table of tables) {
      for (const row of table) {
        assert.equal(row.played, row.wins + row.draws + row.losses, "unreconciled appearances");
        assert.equal(row.points, row.wins * 3 + row.draws, "unreconciled points");
      }
      assert.equal(table.reduce((n, row) => n + row.goalsFor, 0), table.reduce((n, row) => n + row.goalsAgainst, 0), "unbalanced goals");
    }
    for (const id of result.summary.promotedClubIds) assert.equal(worldLeagueIdForClub(id, result.overrides), result.summary.tables![0].leagueId);
    for (const id of result.summary.relegatedClubIds) assert.equal(worldLeagueIdForClub(id, result.overrides), result.summary.tables![1].leagueId);
    overrides = result.overrides;
    matches += result.matches;
    if ([10, 25, 50, 100].includes(season)) {
      const mark = milestones[season] ??= { countries: 0, matches: 0 };
      mark.countries++;
      mark.matches += result.matches;
    }
  } catch (error) {
    failures.push({ country, season, error: String(error) });
    completed = false;
    break;
  }
  if (completed) countries++;
}
writeFileSync(output, JSON.stringify({ seasons, countries, matches, milestones, skipped, failures }, null, 2));
console.log(JSON.stringify({ seasons, countries, matches, skipped: skipped.length, failures: failures.length, output }));
if (failures.length) process.exitCode = 1;
