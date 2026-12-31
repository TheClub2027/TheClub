import test from "node:test";
import assert from "node:assert/strict";
import { leaguePrizeSchedule, cupPrize, competitionPaymentKey, monthlyFootballAwards } from "./competition-rewards";
import type { Fixture } from "./game";
test("prize schedules reward higher finishes and stronger divisions", () => {
  const top = leaguePrizeSchedule(1, 20), lower = leaguePrizeSchedule(4, 20);
  assert.equal(top.length, 20);
  assert.ok(top.every((v,i) => i === 0 || v < top[i-1]));
  assert.ok(top[0] > lower[0]);
  assert.ok(leaguePrizeSchedule(1, 20, "England")[0] > leaguePrizeSchedule(1, 20, "Spain")[0]);
  assert.ok(leaguePrizeSchedule(1, 20, "Spain")[0] > leaguePrizeSchedule(1, 20, "Fiji")[0]);
  assert.ok(cupPrize(1, 3, 5, true, false, "The Club Challenge Cup", "England") > cupPrize(1, 3, 5, true, false, "The Club Challenge Cup", "Fiji"));
  assert.equal(cupPrize(0, 5, 5, true, true, "Continental Crown Championship"), cupPrize(0, 5, 5, true, true, "The Club Champions Cup"));
  assert.ok(cupPrize(0,5,5,true,true) > cupPrize(0,4,5,true,false));
  assert.ok(cupPrize(0,2,5,true,false) > cupPrize(0,2,5,false,false));
  assert.notEqual(competitionPaymentKey(1,"A","x","win"), competitionPaymentKey(1,"A","x","loss"));
});
test("monthly awards require recorded league evidence and use stable winners", () => {
  const fixture = {id:"f1", season:1, round:1, leagueId:"l", competition:"league", date:"2026-09-02", played:true,
    homeClubId:"a", awayClubId:"b", homeGoals:2, awayGoals:0, homePlayerIds:["p"], awayPlayerIds:["q"],
    playerMatchRatings:{p:8,q:6}, events:[{id:"g",type:"goal",clubId:"a",playerId:"p",minute:20,description:"Goal",expectedGoals:.1}]} as Fixture;
  const awards = monthlyFootballAwards([fixture], "2026-09", [{id:"p",name:"Pat",clubId:"a"},{id:"q",name:"Quinn",clubId:"b"}], new Map([["a",{id:"m",name:"Manager"}]]));
  assert.equal(awards.length,3);
  assert.ok(awards.every(a => a.clubId === "a"));
  assert.equal(monthlyFootballAwards([fixture],"2026-10",[],new Map()).length,0);
});
