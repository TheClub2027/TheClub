import assert from "node:assert/strict";
import { createCareer, getTable, playMatchday } from "../src/lib/game";

const cohorts = [
  { leagueId: "premier", clubId: "NPA" },
  { leagueId: "championship", clubId: "BRK" },
  { leagueId: "league-one", clubId: "WPR" },
  { leagueId: "league-two", clubId: "MCA" },
  { leagueId: "national", clubId: "WKV" },
  { leagueId: "national-north", clubId: "ALD117" },
  { leagueId: "national-south", clubId: "SBU" },
] as const;

const matchdays = Number(process.argv[2] ?? 130);
assert.ok(Number.isInteger(matchdays) && matchdays >= 1 && matchdays <= 500, "choose 1–500 independent opening matchdays");

type Outcome = { matches: number; homeWins: number; draws: number; awayWins: number; homeGoals: number; awayGoals: number; favouriteMatches: number; favouriteWins: number; favouriteDraws: number; favouriteLosses: number; underdogWins: number };
type LeagueTally = { leagueId: string; clubs: number; managedSamples: number; matchdays: number; rounds: Set<number>; fixtureIds: Set<string>; overall: Outcome; strengthBands: Record<string, Outcome> };
const strengthBandNames = ["balanced · 0–5 reputation", "modest gap · 6–12", "large gap · 13+"];
const makeOutcome = (): Outcome => ({ matches: 0, homeWins: 0, draws: 0, awayWins: 0, homeGoals: 0, awayGoals: 0, favouriteMatches: 0, favouriteWins: 0, favouriteDraws: 0, favouriteLosses: 0, underdogWins: 0 });
const tallies = new Map<string, LeagueTally>();
const templates = new Map<string, ReturnType<typeof createCareer>>();
for (const cohort of cohorts) {
  const template = createCareer(`TC-002 match sample ${cohort.leagueId}`, cohort.clubId);
  templates.set(cohort.leagueId, template);
  assert.equal(template.clubs.find((item) => item.id === cohort.clubId)?.leagueId, cohort.leagueId, `${cohort.clubId} represents ${cohort.leagueId}`);
  const clubs = template.clubs.filter((club) => club.leagueId === cohort.leagueId).length;
  tallies.set(cohort.leagueId, {
    leagueId: cohort.leagueId,
    clubs,
    managedSamples: 0,
    matchdays: 0,
    rounds: new Set<number>(),
    fixtureIds: new Set<string>(),
    overall: makeOutcome(),
    strengthBands: Object.fromEntries(strengthBandNames.map((name) => [name, makeOutcome()])),
  });
}

const firstSeed = 9_300_000;
const sampleSet = new Set<number>();
const managedSamplesByTier = new Map(cohorts.map(({ leagueId }) => [leagueId, 0]));

for (let sample = 0; sample < matchdays; sample += 1) {
  const managedCohort = cohorts[sample % cohorts.length];
  const career = structuredClone(templates.get(managedCohort.leagueId)!);
  career.id = `tc002-world-matchday-${sample + 1}`;
  career.round = 1 + sample % 38;
  const seed = firstSeed + sample;
  sampleSet.add(seed);
  const resolved = playMatchday(career, seed);

  for (const cohort of cohorts) {
    const tally = tallies.get(cohort.leagueId)!;
    const leagueFixtures = resolved.fixtures.filter((fixture) => fixture.round === career.round && fixture.leagueId === cohort.leagueId && fixture.played);
    assert.equal(leagueFixtures.length, tally.clubs / 2, `${cohort.leagueId} completes every opening fixture for seed ${seed}`);
    const table = getTable(resolved, cohort.leagueId);
    assert.equal(table.length, tally.clubs, `${cohort.leagueId} has a complete table for seed ${seed}`);

    for (const fixture of leagueFixtures) {
      const home = resolved.clubs.find((club) => club.id === fixture.homeClubId);
      const away = resolved.clubs.find((club) => club.id === fixture.awayClubId);
      assert.ok(home && away, `fixture ${fixture.id} resolves both clubs`);
      const homeGoals = fixture.homeGoals!;
      const awayGoals = fixture.awayGoals!;
      const outcome = homeGoals > awayGoals ? "homeWins" : homeGoals === awayGoals ? "draws" : "awayWins";
      const repGap = Math.abs(home.reputation - away.reputation);
      const bandIndex = repGap <= 5 ? 0 : repGap <= 12 ? 1 : 2;
      const band = tally.strengthBands[strengthBandNames[bandIndex]];
      const hasReputationFavourite = home.reputation !== away.reputation;
      const favouriteAtHome = home.reputation > away.reputation;
      const favouriteWon = favouriteAtHome ? outcome === "homeWins" : outcome === "awayWins";
      const favouriteDrew = outcome === "draws";

      for (const target of [tally.overall, band]) {
        target.matches += 1;
        target[outcome] += 1;
        target.homeGoals += homeGoals;
        target.awayGoals += awayGoals;
        if (hasReputationFavourite) {
          target.favouriteMatches += 1;
          if (favouriteWon) target.favouriteWins += 1;
          else if (favouriteDrew) target.favouriteDraws += 1;
          else target.favouriteLosses += 1;
          if (!favouriteWon && !favouriteDrew) target.underdogWins += 1;
        }
      }

      const homeRow = table.find((row) => row.clubId === home.id);
      const awayRow = table.find((row) => row.clubId === away.id);
      assert.equal(homeRow?.played, 1, `${home.name} records one match for seed ${seed}`);
      assert.equal(awayRow?.played, 1, `${away.name} records one match for seed ${seed}`);
      assert.equal(homeRow?.points, homeGoals > awayGoals ? 3 : homeGoals === awayGoals ? 1 : 0, `${fixture.id} home points reconcile for seed ${seed}`);
      assert.equal(awayRow?.points, awayGoals > homeGoals ? 3 : homeGoals === awayGoals ? 1 : 0, `${fixture.id} away points reconcile for seed ${seed}`);
    }

    tally.matchdays += 1;
    tally.rounds.add(career.round);
    if (managedCohort.leagueId === cohort.leagueId) tally.managedSamples += 1;
    for (const fixture of leagueFixtures) tally.fixtureIds.add(fixture.id);
  }
  managedSamplesByTier.set(managedCohort.leagueId, managedSamplesByTier.get(managedCohort.leagueId)! + 1);
}

assert.equal(sampleSet.size, matchdays, "every matchday uses an independent deterministic seed");
for (const tally of tallies.values()) {
  assert.equal(tally.matchdays, matchdays, `${tally.leagueId} is sampled on every independent matchday`);
  assert.equal(tally.overall.matches, matchdays * tally.clubs / 2, `${tally.leagueId} includes every fixture, not only the managed club`);
  assert.equal(tally.fixtureIds.size, Math.min(matchdays, 38) * tally.clubs / 2, `${tally.leagueId} covers all fixtures across the 38 sampled rounds`);
}

const percent = (value: number, total: number) => total ? Math.round((value / total) * 10_000) / 100 : null;
const summarize = (outcome: Outcome) => ({
  matches: outcome.matches,
  homeDrawAwayPercent: [percent(outcome.homeWins, outcome.matches), percent(outcome.draws, outcome.matches), percent(outcome.awayWins, outcome.matches)],
  goalsPerMatch: [Math.round((outcome.homeGoals / outcome.matches) * 100) / 100, Math.round((outcome.awayGoals / outcome.matches) * 100) / 100],
  reputationFavouriteMatches: outcome.favouriteMatches,
  favouriteResultPercent: [percent(outcome.favouriteWins, outcome.favouriteMatches), percent(outcome.favouriteDraws, outcome.favouriteMatches), percent(outcome.favouriteLosses, outcome.favouriteMatches)],
  underdogWinPercent: percent(outcome.underdogWins, outcome.favouriteMatches),
});

console.log(JSON.stringify({
  calibration: "complete sampled matchdays through the actual full-world match engine",
  note: "Each independently seeded snapshot simulates all English divisions at a rotating league round; every fixture is counted and reconciled to both clubs' table points. Reputation bands are descriptive proxies, not player-strength tiers. Equal-reputation matches are excluded from favourite results. This is not a continuous full season, promotion/relegation, dismissal or 30-season calibration.",
  independentWorldMatchdays: matchdays,
  matchdaySeeds: [firstSeed, firstSeed + matchdays - 1],
  totalEnglishFixtures: [...tallies.values()].reduce((sum, item) => sum + item.overall.matches, 0),
  managedControlSamplesByTier: Object.fromEntries(managedSamplesByTier),
  perLeague: [...tallies.values()].map((tally) => ({
    leagueId: tally.leagueId,
    clubs: tally.clubs,
    independentMatchdays: tally.matchdays,
    roundsCovered: [...tally.rounds].sort((first, second) => first - second),
    distinctFixtures: tally.fixtureIds.size,
    controlledClubSamples: tally.managedSamples,
    overall: summarize(tally.overall),
    strengthBands: Object.fromEntries(Object.entries(tally.strengthBands).map(([name, outcome]) => [name, summarize(outcome)])),
  })),
}, null, 2));
