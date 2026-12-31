import test from "node:test";
import assert from "node:assert/strict";
import { continentalOverviewData, indexContinentalFixtures } from "./continental-overview";
import type { Career, ContinentalCompetitionSeason, Fixture } from "./game";

test("continental overview isolates season and competition and separates league standings from knockouts", () => {
  const competition = { name: "European Crown", season: 2, continent: "Europe", format: "league-phase",
    entrants: [{ clubId: "a" }, { clubId: "b" }] } as ContinentalCompetitionSeason;
  const fixture = { id: "f", season: 2, round: 1, date: "2027-09-01", competitionName: "European Crown", competitionPhase: "league", played: true,
    homeClubId: "a", awayClubId: "b", homeGoals: 1, awayGoals: 0, homePlayerIds: ["p"], awayPlayerIds: ["q"],
    playerMatchRatings: { p: 8, q: 6 }, events: [{ id: "g", type: "goal", clubId: "a", playerId: "p", minute: 20, description: "Goal" }] } as Fixture;
  const players = [{ id: "p", name: "Pat", position: "FWD" }, { id: "q", name: "Quinn", position: "GK" }] as Career["players"];
  const data = continentalOverviewData(competition, [fixture, { ...fixture, id: "other", competitionName: "Other" },
    { ...fixture, id: "old", season: 1 }, { ...fixture, id: "knockout", competitionPhase: "knockout" }], players, 2, "goals");
  assert.equal(data.matches.length, 2);
  assert.equal(data.standings[0].points, 3);
  assert.equal(data.standings[0].played, 1);
  assert.equal(data.leaders[0].goals, 2);
  const index = indexContinentalFixtures([fixture, { ...fixture, season: 1 }, { ...fixture, competitionName: "Other" }], 2);
  assert.equal(index.get("European Crown")?.length, 1);
  assert.equal(index.get("Other")?.length, 1);
});

test("completed continental rankings retain retired players", () => {
  const competition = { name: "Cup", season: 3, continent: "Europe", round: 1, totalRounds: 1, complete: true, entrants: [], playerStats: [
    { season: 3, competition: "Cup", country: "England", position: "FWD", clubName: "A", playerId: "retired", playerName: "Retired Player", clubId: "a", appearances: 6, goals: 4, assists: 2, cleanSheets: 0, performanceScore: 82 },
    { season: 2, competition: "Cup", country: "England", position: "FWD", clubName: "B", playerId: "old", playerName: "Old", clubId: "b", appearances: 8, goals: 20, assists: 0, cleanSheets: 0, performanceScore: 90 },
  ] } as ContinentalCompetitionSeason;
  const data = continentalOverviewData(competition, [], [], 3, "rating");
  assert.equal(data.leaders.length, 1);
  assert.equal(data.leaders[0].name, "Retired Player");
  assert.equal(data.leaders[0].rating, 8.2);
});
