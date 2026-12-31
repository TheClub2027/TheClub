import test from "node:test";
import assert from "node:assert/strict";
import { careerCupSearchTargets, findCupSearchTargets } from "./competition-search";
import type { Career } from "./game";

test("cup search distinguishes jurisdictions and finds public and legacy names", () => {
  const career = {
    domesticCup: { country: "England", name: "National Challenge Cup" },
    continentalCompetitions: [
      { country: "France", continent: "Europe", name: "National Challenge Cup", scope: "national-cup" },
      { continent: "Europe", name: "European Champions Cup", scope: "continental" },
    ],
  } as Pick<Career, "domesticCup" | "continentalCompetitions">;
  const targets = careerCupSearchTargets(career);
  assert.equal(new Set(targets.map(t => t.id)).size, 3);
  assert.equal(findCupSearchTargets(targets, "challenge cup").length, 2);
  assert.equal(findCupSearchTargets(targets, "France")[0].scope, "continental");
  assert.equal(findCupSearchTargets(targets, "European Champions")[0].name, "The Club Champions Cup");
  assert.deepEqual(findCupSearchTargets(targets, "c"), []);
});
