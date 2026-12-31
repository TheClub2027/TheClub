import test from "node:test";
import assert from "node:assert/strict";
import type { InternationalFixture } from "./game";
import { internationalGoalLeaders } from "./international-overview";

test("international leaders count repeated scorers and ignore unplayed fixtures", () => {
  const fixture: InternationalFixture = { id: "one", season: 1, window: "September", date: "2026-09-01",
    confederation: "Europe", competition: "The Club Nations League", homeCountry: "England", awayCountry: "France",
    played: true, homeGoals: 2, awayGoals: 1, homeScorerIds: ["a", "a"], awayScorerIds: ["b"] };
  const leaders = internationalGoalLeaders([fixture, { ...fixture, id: "two", played: false }],
    [{ id: "a", name: "Alex Smith", nationality: "England" }, { id: "b", name: "Jean Moreau", nationality: "France" }]);
  assert.deepEqual(leaders.map(p => [p.name, p.country, p.goals]), [["Alex Smith", "England", 2], ["Jean Moreau", "France", 1]]);
});
