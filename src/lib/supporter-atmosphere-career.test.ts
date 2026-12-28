import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getFixtureAtmosphere, getQuickMatchInputs, getMatchdayAtmosphere, estimateMatchdayGate } from "./game";
import { calculateSupporterAtmosphere } from "./supporter-atmosphere";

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

test("dated atmosphere uses the same construction-limited attendance as the fixture gate", () => {
  const career = createCareer("Construction crowd review", "WPR");
  const fixture = career.fixtures.find(f => f.round === career.round && (f.homeClubId === career.clubId || f.awayClubId === career.clubId))!;
  const home = getClub(career, fixture.homeClubId), away = getClub(career, fixture.awayClubId);
  const tiers = home.stadium.standTiers ?? { north: 1, east: 1, south: 1, west: 1 };
  const today = "2026-07-01";
  const during = "2026-07-15";
  const ground = { ...home.stadium, standTiers: tiers, project: {
    name: "Stand works", totalWeeks: 4, weeksLeft: 4, cost: 1000000,
    lastProgressDate: today, finance: { paid: 300000, total: 1000000 },
    upgrades: { standTiers: { ...tiers, north: tiers.north + 1 } }
  } };
  const club = { ...home, stadium: ground };
  const gate = estimateMatchdayGate(club, away, during);
  const expected = calculateSupporterAtmosphere({
    occupancy: gate.attendance / ground.capacity, loyalty: gate.loyalty,
    confidence: club.supporterConfidence, standing: ground.standing, covered: ground.roof !== "Open sky", coveredShare: gate.conditions?.coveredShare,
    awayShare: club.rivals?.includes(away.id) || away.rivals?.includes(club.id) ? .10 : .055,
    rivalry: Boolean(club.rivals?.includes(away.id) || away.rivals?.includes(club.id)),
    stakes: .3, recentForm: 0
  });
  assert.equal(getMatchdayAtmosphere(club, away, { date: during }).homeAdvantage, expected.homeAdvantage);
  assert.equal(getQuickMatchInputs(career, home.id, away.id, { fixtureDate: during, competition: fixture.competition }).homeAdvantage,
    getFixtureAtmosphere(career, home, away, fixture.competition, during).homeAdvantage);
});
