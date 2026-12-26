import test from "node:test";
import assert from "node:assert/strict";
import { allocateRatingBands, careerExceptionalRating, ratingBand } from "./rating-bands";
import { academyPotential } from "./youth-development";
import { searchWorldStaff } from "./world-staff-database";

test("exceptional bands have explicit global quotas and stable ratings", () => {
  const candidates = Array.from({ length: 1000 }, (_, index) => ({ index, priority: index }));
  const ratings = allocateRatingBands(candidates, 42);
  const count = (band: string) => [...ratings.values()].filter(x => ratingBand(x) === band).length;
  assert.equal(count("Rare"), 2);
  assert.equal(count("Elite"), 8);
  assert.equal(count("World Class"), 100);
  assert.deepEqual([...ratings], [...allocateRatingBands(candidates, 42)]);
});

test("youth and career generation reserve the highest bands for exceptional cases", () => {
  const youth = Array.from({ length: 100000 }, (_, i) => academyPotential("prospect-" + i, 40, 28));
  const career = Array.from({ length: 100000 }, (_, i) => careerExceptionalRating("player-" + i));
  assert.ok(youth.filter(x => x >= 96).length < 15);
  assert.ok(youth.filter(x => x >= 86).length < 250);
  assert.ok(career.filter(x => x >= 96).length < 25);
  assert.ok(youth.every(x => x >= 40 && x <= 99));
});

test("world staff use the same exceptional bands", () => {
  const staff = searchWorldStaff("", "All roles", "All", 0, 75000).people;
  assert.equal(staff.filter(x => ratingBand(x.ability) === "Rare").length, 2);
  assert.equal(staff.filter(x => ratingBand(x.ability) === "Elite").length, 8);
  assert.equal(staff.filter(x => ratingBand(x.ability) === "World Class").length, 100);
});
