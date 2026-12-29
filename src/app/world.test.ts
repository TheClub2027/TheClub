import assert from "node:assert/strict";
import test from "node:test";
import { createCareer, getTable } from "@/lib/game";
import { WORLD_LEAGUES } from "@/lib/world-leagues";
import { standings } from "./world";

test("world tables reconcile with scorers and respect career results", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const domestic = career.clubs[0].leagueId;
  assert.deepEqual(standings(career, domestic).rows, getTable(career, domestic));
  career.round = 6;
  for (const league of WORLD_LEAGUES) {
    const { rows, players } = standings(career, league.id);
    assert.ok(rows.length && players.length, league.name);
    assert.ok(rows.every(row => row.played === 5), league.name);
    assert.equal(rows.reduce((n,r)=>n+r.goalsFor,0),players.reduce((n,p)=>n+(p.goals??0),0),league.name);
  }
});
