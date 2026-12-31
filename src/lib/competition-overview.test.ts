import test from "node:test";
import assert from "node:assert/strict";
import { aggregateCompetitionLeaders, liveLeagueLeaders, rankCompetitionLeaders, competitionRegion, overviewLeagues, selectOverviewLeague } from "./competition-overview";
import type { Fixture, Career } from "./game";
import { ENGLISH_LEAGUES } from "./league-pyramid";
import { WORLD_LEAGUES } from "./world-leagues";

test("regional coverage and combined rankings preserve transfers and weighted ratings", () => {
  for (const continent of ["Europe", "Asia", "Africa", "North America", "South America", "Oceania"]) {
    const leagues = overviewLeagues([...ENGLISH_LEAGUES, ...WORLD_LEAGUES], continent, "");
    assert.ok(leagues.length > 0, continent);
    assert.ok(leagues.every(league => competitionRegion(league.country) === continent));
  }
  const base = { id: "p", name: "Player", clubId: "a", leagueId: "league", appearances: 6, goals: 3, assists: 2, cleanSheets: 0, rating: 8 };
  const [combined] = aggregateCompetitionLeaders([base, { ...base, clubId: "b", leagueId: "cup", appearances: 2, goals: 1, rating: 6 }]);
  assert.equal(combined.appearances, 8);
  assert.equal(combined.goals, 4);
  assert.equal(combined.rating, 7.5);
  assert.equal(combined.leagueId, "Multiple competitions");
});

test("regional league desk opens the strongest available league and respects filtered selections", () => {
  const european = overviewLeagues([...ENGLISH_LEAGUES, ...WORLD_LEAGUES], "Europe", "");
  const spanish = overviewLeagues(european, "Europe", "Spain");
  assert.ok(spanish.length > 0);
  assert.equal(selectOverviewLeague(european, [spanish[0]], "")?.id, spanish[0].id);
  assert.equal(selectOverviewLeague(spanish, [european[0]], european[0].id)?.id, spanish[0].id);
  assert.equal(selectOverviewLeague(spanish, [], spanish[1].id)?.id, spanish[1].id);
  assert.equal(selectOverviewLeague([], european, european[0].id), undefined);
});

test("regional searches respect country, public league names and continent", () => {
  const leagues = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES];
  assert.ok(overviewLeagues(leagues, "Europe", "England").length > 0);
  assert.ok(overviewLeagues(leagues, "Europe", "Spain").every(l => l.country === "Spain"));
  assert.equal(overviewLeagues(leagues, "Asia", "Spain").length, 0);
  assert.ok(overviewLeagues(leagues, "Europe", "The Club Premier Division").length > 0);
});

test("league rankings exclude cups, other seasons and small rating samples", () => {
  const f = {id:"f",season:1,round:1,leagueId:"l",competition:"league",date:"2026-09-01",played:true,homeClubId:"a",awayClubId:"b",homeGoals:1,awayGoals:0,homePlayerIds:["p"],awayPlayerIds:["q"],playerMatchRatings:{p:8,q:6},events:[{id:"g",type:"goal",clubId:"a",playerId:"p",minute:20,description:"Goal"}]} as Fixture;
  const players = [{id:"p",name:"Pat",position:"FWD"},{id:"q",name:"Quinn",position:"GK"}] as Career["players"];
  const rows = liveLeagueLeaders([f,{...f,competition:"continental-cup"},{...f,season:2}],players,1);
  assert.equal(rows.find(p => p.id === "p")?.goals,1);
  assert.equal(rankCompetitionLeaders(rows,"goals")[0].id,"p");
  assert.equal(rankCompetitionLeaders(rows,"rating").length,0);
  assert.equal(competitionRegion("England"),"Europe");
  assert.equal(overviewLeagues([],"World","England").length,0);
});

test("goalkeeper rankings respect substitutions and the clean-sheet minute threshold", () => {
  const f = { id: "f", season: 1, round: 1, leagueId: "l", competition: "league", played: true,
    homeClubId: "a", awayClubId: "b", homeGoals: 0, awayGoals: 1, homePlayerIds: ["g", "sub"], awayPlayerIds: ["p"],
    events: [{ id: "s", type: "substitution", clubId: "a", playerId: "sub", playerOffId: "g", minute: 65 },
      { id: "g", type: "goal", clubId: "b", playerId: "p", minute: 80 }] } as Fixture;
  const players = [{ id: "g", name: "Starter", position: "GK" }, { id: "sub", name: "Reserve", position: "GK" },
    { id: "p", name: "Scorer", position: "FWD" }] as Career["players"];
  const rows = liveLeagueLeaders([f], players, 1);
  assert.equal(rows.find(p => p.id === "g")?.cleanSheets, 1);
  assert.equal(rows.find(p => p.id === "sub")?.cleanSheets, 0);
});
