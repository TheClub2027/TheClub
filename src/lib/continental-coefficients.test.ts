import test from "node:test";
import assert from "node:assert/strict";
import { associationCoefficients, europeanQualificationSlots, type CoefficientCompetition } from "./continental-coefficients";

test("association points use all entrants, stage bonuses and a rolling five seasons", () => {
  const cup: CoefficientCompetition = { season: 5, name: "The Club Champions Cup", continent: "Europe",
    entrants: [{clubId:"a",country:"England"},{clubId:"b",country:"Spain"},{clubId:"c",country:"England"}],
    matches: [{homeClubId:"a",awayClubId:"b",homeGoals:2,awayGoals:1,competitionRound:2}] };
  const rows = associationCoefficients([cup, cup, {...cup,season:0}, {...cup,scope:"league-cup"}], () => undefined, 5);
  assert.equal(rows.find(r => r.country === "England")?.total, 1.75);
  assert.equal(rows.find(r => r.country === "Spain")?.total, 1.5);
  assert.equal(rows[0].seasons.length, 1);
});

test("shootouts are draws and unfinished fixtures do not score", () => {
  const rows = associationCoefficients([{season:1,name:"Conference Cup",continent:"Europe",
    entrants:[{clubId:"a",country:"A"},{clubId:"b",country:"B"}],
    matches:[{homeClubId:"a",awayClubId:"b",homeGoals:1,awayGoals:1,competitionRound:1},
      {homeClubId:"a",awayClubId:"b",homeGoals:3,awayGoals:0,played:false}]}], () => undefined, 1);
  assert.deepEqual(rows.map(r=>r.total), [1,1]);
});

test("national performance influences extra qualifying places within the quota", () => {
  const fields = ["England", "Spain", "Belgium", "Other"].map((country, i) => ({
    country, clubs: Array(8).fill(null), strength: [100, 70, 35, 10][i],
  }));
  const slots = europeanQualificationSlots(fields, 10);
  assert.equal([...slots.values()].reduce((a,b) => a+b, 0), 10);
  assert.equal(slots.get("England"), 4);
  assert.ok((slots.get("Spain") ?? 0) > (slots.get("Other") ?? 0));
  assert.ok([...slots.values()].every(count => count <= 4));
});

test("a cup title earns a bonus even when the final is decided on penalties", () => {
  const cup: CoefficientCompetition = { season: 2, name: "Champions Cup", continent: "Europe",
    entrants: [{ clubId: "a", country: "A" }, { clubId: "b", country: "B" }],
    matches: [{ homeClubId: "a", awayClubId: "b", homeGoals: 1, awayGoals: 1, competitionRound: 5 }] };
  const before = associationCoefficients([cup], () => undefined, 2);
  const after = associationCoefficients([{ ...cup, winnerClubId: "b" }], () => undefined, 2);
  assert.equal(after.find(r => r.country === "B")!.total - before.find(r => r.country === "B")!.total, 1.5);
  assert.equal(after.find(r => r.country === "A")!.total, before.find(r => r.country === "A")!.total);
});
