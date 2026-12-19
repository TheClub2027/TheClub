import test from "node:test";
import assert from "node:assert/strict";
import { requiresEuropeanRegistration, type Career, type Fixture } from "./game";

test("European registration applies only to the matching European continental competition", () => {
  const career = { continentalCompetitions: [
    { season: 2, name: "European Trophy", continent: "Europe", scope: "continental" },
    { season: 2, name: "League Cup", continent: "Europe", scope: "league-cup" },
    { season: 2, name: "Asian Trophy", continent: "Asia", scope: "continental" },
  ] } as unknown as Career;
  const fixture = (competitionName: string, season = 2) => ({
    competition: "continental-cup", competitionName, season,
  } as Fixture);
  assert.equal(requiresEuropeanRegistration(career, fixture("European Trophy")), true);
  assert.equal(requiresEuropeanRegistration(career, fixture("League Cup")), false);
  assert.equal(requiresEuropeanRegistration(career, fixture("Asian Trophy")), false);
  assert.equal(requiresEuropeanRegistration(career, fixture("European Trophy", 1)), false);
  assert.equal(requiresEuropeanRegistration(career, { ...fixture("European Trophy"), competition: "friendly" }), false);
});
