import test from "node:test";
import assert from "node:assert/strict";
import { simulateWorldCountrySeason, worldLeagueIdForClub } from "./world-season-simulation";

test("world divisions preserve promotion and results across successive seasons", () => {
  for (const country of ["Spain", "Japan", "Brazil"]) {
    let overrides: Record<string, string> = {};
    for (let season = 1; season <= 3; season++) {
      const result = simulateWorldCountrySeason(season, country, overrides);
      assert.ok(result, `${country} season ${season} is available`);
      const tables = result.summary.tables!;
      const ids = tables.flatMap(table => table.rows.map(row => row[0]));
      assert.equal(new Set(ids).size, ids.length, "a club appears in only one division");
      for (const table of [result.tables.top, result.tables.second]) {
        for (const row of table) {
          assert.equal(row.played, row.wins + row.draws + row.losses);
          assert.equal(row.points, 3 * row.wins + row.draws);
        }
        assert.equal(table.reduce((sum, row) => sum + row.goalsFor, 0), table.reduce((sum, row) => sum + row.goalsAgainst, 0));
      }
      for (const id of result.summary.promotedClubIds) assert.equal(worldLeagueIdForClub(id, result.overrides), tables[0].leagueId);
      for (const id of result.summary.relegatedClubIds) assert.equal(worldLeagueIdForClub(id, result.overrides), tables[1].leagueId);
      overrides = result.overrides;
    }
  }
});
