import test from "node:test";
import assert from "node:assert/strict";
import { isRegionalProgrammePlayer, searchWorldDatabase } from "./world-database";

test("regional programme searches return only participating academy players in the region", () => {
  const results = searchWorldDatabase("", "Academy", 0, 20, { country: "England", minAge: 10, maxAge: 14, regionalProgramme: true, sampleSeed: 552 });
  assert.ok(results.players.length > 0);
  assert.ok(results.players.every(player => player.group === "Academy" && player.country === "England"
    && player.age >= 10 && player.age <= 14 && isRegionalProgrammePlayer(player.id)));
});

test("area observation samples across a country reproducibly and respects the brief", () => {
  const criteria = { country: "England", position: "MID" as const, minAge: 18, maxAge: 23, sampleSeed: 9123 };
  const first = searchWorldDatabase("", "First team", 0, 24, criteria);
  const second = searchWorldDatabase("", "First team", 0, 24, criteria);
  assert.deepEqual(first, second);
  assert.equal(first.players.length, 24);
  assert.ok(first.players.every(p => p.country === "England" && p.position === "MID" && p.age >= 18 && p.age <= 23));
  const other = searchWorldDatabase("", "First team", 0, 24, { ...criteria, sampleSeed: 9124 });
  assert.notDeepEqual(first.players.map(p => p.id), other.players.map(p => p.id));
});
