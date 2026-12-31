import test from "node:test";
import assert from "node:assert/strict";
import { getEuropeanCoefficients, type Career } from "./game";

test("the live coefficient table reads played fixtures before a cup is completed", () => {
  const career = {
    season: 1,
    clubs: [{ id: "eng", country: "England" }, { id: "esp", country: "Spain" }],
    continentalCompetitions: [{ season: 1, continent: "Europe", scope: "continental", name: "The Club Champions Cup",
      entrants: [{ clubId: "eng", country: "England" }, { clubId: "esp", country: "Spain" }] }],
    continentalFixtures: [
      { season: 1, competitionName: "The Club Champions Cup", competitionRound: 1, homeClubId: "eng", awayClubId: "esp", homeGoals: 2, awayGoals: 0, played: true },
      { season: 1, competitionName: "The Club Champions Cup", competitionRound: 2, homeClubId: "esp", awayClubId: "eng", homeGoals: null, awayGoals: null, played: false },
    ],
  } as unknown as Career;
  const rows = getEuropeanCoefficients(career);
  assert.deepEqual(rows.map(row => [row.country, row.total]), [["England", 2], ["Spain", 0]]);
});
