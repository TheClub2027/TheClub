import test from "node:test";
import assert from "node:assert/strict";
import { getLeagueSeasonHistory, getLeagueSeasonArchive, type Career } from "./game";
import { simulateWorldCountrySeason } from "./world-season-simulation";

test("league history lists background seasons without reconstructing player records", () => {
  const first = simulateWorldCountrySeason(1, "Japan")!.summary;
  const second = { ...first, season: 2 };
  const career = { worldLeagueHistory: [first, second], leagueHistory: [] } as unknown as Career;
  const league = first.tables![0].leagueId;
  const summaries = getLeagueSeasonHistory(career, league, false);
  assert.deepEqual(summaries.map(a => a.season), [2, 1]);
  assert.ok(summaries.every(a => a.table.length > 0 && !a.results && !a.playerStats));
  const selected = getLeagueSeasonArchive(career, league, 1);
  assert.ok(selected?.playerStats?.length);
  assert.equal(selected.season, 1);
  assert.equal(getLeagueSeasonArchive(career, league, 3), undefined);
});
