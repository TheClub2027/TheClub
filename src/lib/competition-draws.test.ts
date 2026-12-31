import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, createContinentalCompetitions, getContinentalStageName } from "./game";
test("domestic cup draws have unique entrants, byes and complete first-round ties", () => {
  const career = createCareer("Alex Morgan", "ARS");
  const clubs = career.clubs.map((c,i) => i < 7 ? {...c, country:"Testland"} : c);
  const result = createContinentalCompetitions(1, clubs, [], [], undefined, [], "England");
  const cup = result.competitions.find(c => c.scope === "national-cup" && c.country === "Testland");
  assert.ok(cup);
  const ties = result.fixtures.filter(f => f.competitionName === cup.name && f.competitionRound === 1);
  const ids = [...ties.flatMap(f => [f.homeClubId,f.awayClubId]), ...(cup.byeClubIds ?? [])];
  assert.equal(ids.length,7);
  assert.equal(new Set(ids).size,7);
  assert.equal(cup.totalRounds,3);
  assert.equal(getContinentalStageName(cup.name,1,3),"Quarter-final");
  assert.equal(getContinentalStageName(cup.name,3,3),"Final");
});
