import test from "node:test";
import assert from "node:assert/strict";
import { leagueAwardEvidence, awardClub } from "./league-award-evidence";
import type { Fixture } from "./game";

test("league awards isolate competitions and attribute a transferred player's contributions to the correct league", () => {
  const fixture = { id:"f", season:2, leagueId:"one", competition:"league", played:true, homeClubId:"a", awayClubId:"b",
    homeGoals:1, awayGoals:0, homePlayerIds:["p","keeper"], awayPlayerIds:["q"],
    playerMatchRatings:{p:8,keeper:7,q:6}, events:[{type:"goal",clubId:"a",playerId:"p"}],
    playerAnalysisContext:{keeper:{position:"GK"}} } as unknown as Fixture;
  const moved = { ...fixture, id:"g", homeClubId:"c", homePlayerIds:["p"], playerMatchRatings:{p:7},
    events:[{type:"goal",clubId:"c",playerId:"p"}] } as unknown as Fixture;
  const other = { ...moved, id:"h", leagueId:"two" };
  const evidence = leagueAwardEvidence([fixture,moved,other,{...fixture,competition:"national-cup"},{...fixture,season:1}],2);
  const player = evidence.get("one")?.get("p");
  assert.equal(player?.appearances,2);
  assert.equal(player?.goals,2);
  assert.equal(player?.total,15);
  assert.equal(evidence.get("two")?.get("p")?.goals,1);
  assert.equal(evidence.get("one")?.get("keeper")?.cleanSheets,1);
  assert.equal(awardClub(player),"a");
});

test("minutes and clean sheets account for substitutions and goals conceded after leaving", () => {
  const fixture = { season:1, leagueId:"one", played:true, homeClubId:"a", awayClubId:"b", homeGoals:0, awayGoals:1,
    homeStartingPlayerIds:["keeper","def"], homePlayerIds:["keeper","def","sub"], awayPlayerIds:["q"],
    playerAnalysisContext:{keeper:{position:"GK"},def:{position:"DEF"},sub:{position:"DEF"}},
    events:[{type:"substitution",clubId:"a",playerId:"sub",playerOffId:"def",minute:65},
      {type:"goal",clubId:"b",playerId:"q",minute:80}] } as unknown as Fixture;
  const sample = leagueAwardEvidence([fixture],1).get("one")!;
  assert.equal(sample.get("def")?.minutes,65);
  assert.equal(sample.get("def")?.cleanSheets,1);
  assert.equal(sample.get("keeper")?.cleanSheets,0);
  assert.equal(sample.get("sub")?.minutes,25);
  assert.equal(sample.get("sub")?.cleanSheets,0);
});

test("legacy matches without participant records do not fabricate award evidence", () => {
  const fixture = {season:1,leagueId:"one",played:true,homeGoals:0,awayGoals:0} as Fixture;
  assert.equal(leagueAwardEvidence([fixture],1).size,0);
});
