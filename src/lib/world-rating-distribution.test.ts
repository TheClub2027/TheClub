import test from "node:test";
import assert from "node:assert/strict";
import { getWorldExceptionalRatingCounts, getWorldPlayerDetails } from "./world-database";
import { ratingBand } from "./rating-bands";

test("world player ratings and potential share the global exceptional limits", () => {
  const counts = getWorldExceptionalRatingCounts();
  assert.deepEqual(counts.current, { rare: 2, elite: 8, worldClass: 100 });
  assert.deepEqual(counts.potential, { rare: 2, elite: 8, worldClass: 100 });
  for (const id of ["world-00001", "world-115001", "world-200001"]) {
    const p = getWorldPlayerDetails(id);
    assert.ok(p && p.potential >= p.overall && p.potential <= 99);
  }
});

test("rating boundaries are consistent", () => {
  assert.deepEqual([39,40,69,70,79,80,85,86,90,91,95,96,99].map(ratingBand),
    ["Developing","Average","Average","Good","Good","Quality","Quality","World Class","World Class","Elite","Elite","Rare","Rare"]);
});
