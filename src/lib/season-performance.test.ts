import test from "node:test";
import assert from "node:assert/strict";
import { leagueSeasonRatings, seasonRatingScore } from "./season-performance";
import type { Fixture } from "./game";

test("season ratings use only played league matches in the requested season", () => {
  const base = { id:"f", season:2, leagueId:"one", competition:"league", played:true,
    playerMatchRatings:{p:8,q:6,bad:NaN} } as unknown as Fixture;
  const ratings = leagueSeasonRatings([base, {...base, id:"g", leagueId:"two", playerMatchRatings:{p:5}},
    {...base, competition:"national-cup"}, {...base, season:1}, {...base, played:false}],2);
  assert.deepEqual(ratings.get("one")?.get("p"), {total:8, appearances:1});
  assert.deepEqual(ratings.get("two")?.get("p"), {total:5, appearances:1});
  assert.equal(ratings.get("one")?.has("bad"),false);
});
test("ratings reward sustained performances and retain legacy fallback", () => {
  assert.equal(seasonRatingScore(undefined,71),71);
  assert.equal(seasonRatingScore({total:80,appearances:10},50),80);
  assert.ok(seasonRatingScore({total:8,appearances:1},50) < 80);
});
