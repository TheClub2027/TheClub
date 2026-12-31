import test from "node:test";
import assert from "node:assert/strict";
import { continentalLeagueDraw, continentalStandings, continentalPhase, continentalKnockoutPairs } from "./continental-format";

for (const rounds of [6,8] as const) test(`${rounds}-match league phase has unique opponents and balanced venues`, () => {
  const ids = Array.from({length:36}, (_,i) => `club${i}`);
  const draw = continentalLeagueDraw(ids, rounds);
  assert.equal(draw.length, 18*rounds);
  for (const id of ids) {
    const games = draw.filter(g => g.home === id || g.away === id);
    assert.equal(games.length, rounds);
    assert.equal(games.filter(g => g.home === id).length, rounds/2);
    assert.equal(new Set(games.map(g => g.home === id ? g.away : g.home)).size, rounds);
    assert.equal(new Set(games.map(g => g.round)).size, rounds);
  }
});
test("standings and knockout stages follow recorded results", () => {
  const rows = continentalStandings(["a","b","c"], [{homeClubId:"a",awayClubId:"b",played:true,homeGoals:2,awayGoals:1}]);
  assert.equal(rows[0].id,"a"); assert.equal(rows[0].points,3);
  assert.equal(continentalPhase(9,8),"Knockout play-off · 1st leg");
  assert.equal(continentalPhase(17,8),"Final");
  assert.deepEqual(continentalKnockoutPairs(["a","b","c","d"],true),[["a","d"],["b","c"]]);
});
