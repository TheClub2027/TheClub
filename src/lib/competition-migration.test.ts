import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, normalizeCareer } from "./game";

test("competition names remain stable across repeated save migrations", () => {
  const career = createCareer("Migration QA", "WPR");
  const original = career.continentalCompetitions!.map(c => c.name);
  const legacy = structuredClone(career);
  legacy.continentalCompetitions!.find(c => c.name === "The Club Asian Champions Cup")!.name = "Asian Champions Cup";
  const once = normalizeCareer(legacy);
  assert.deepEqual(once.continentalCompetitions!.map(c => c.name), original);
  const twice = normalizeCareer(once);
  assert.deepEqual(twice.continentalCompetitions!.map(c => c.name), original);
});
