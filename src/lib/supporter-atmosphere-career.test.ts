import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getFixtureAtmosphere, getQuickMatchInputs } from "./game";

test("fixture crowd influence is shared with quick-match inputs and responds to ticket pricing", () => {
  const career = createCareer("Atmosphere review", "WPR");
  const fixture = career.fixtures.find(f => f.round === career.round && (f.homeClubId === career.clubId || f.awayClubId === career.clubId))!;
  const home = getClub(career, fixture.homeClubId), away = getClub(career, fixture.awayClubId);
  const baseline = getFixtureAtmosphere(career, home, away, fixture.competition);
  assert.equal(getQuickMatchInputs(career, home.id, away.id, { competition: fixture.competition }).homeAdvantage, baseline.homeAdvantage);
  const expensive = getFixtureAtmosphere(career, { ...home, ticketPrice: 80, supporterConfidence: 15 }, away, fixture.competition);
  assert.ok(expensive.rating < baseline.rating);
  assert.ok(expensive.homeAdvantage < baseline.homeAdvantage);
});
