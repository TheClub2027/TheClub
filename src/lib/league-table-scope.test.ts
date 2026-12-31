import test from "node:test";
import assert from "node:assert/strict";
import { getTable, type Career } from "./game";

test("league standings exclude cups and friendlies even when league IDs match", () => {
  const base = { leagueId: "l", homeClubId: "a", awayClubId: "b", played: true, homeGoals: 1, awayGoals: 0 };
  const career = { season: 1, clubs: [{ id: "a", name: "Alpha", shortName: "Alpha", city: "Alpha", leagueId: "l" }, { id: "b", name: "Beta", shortName: "Beta", city: "Beta", leagueId: "l" }],
    fixtures: [{ ...base, competition: "league" }, { ...base, competition: "continental-cup" },
      { ...base, competition: "friendly" }, { ...base, competition: "national-cup" }] } as unknown as Career;
  const table = getTable(career, "l");
  assert.equal(table[0].played, 1);
  assert.equal(table[0].points, 3);
});
