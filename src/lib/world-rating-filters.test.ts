import test from "node:test";
import assert from "node:assert/strict";
import { getWorldPlayerDetails, getWorldFirstTeamPlayerId, searchWorldDatabase } from "./world-database";

test("rating filters include known and reported players using reported values", () => {
  const id = getWorldFirstTeamPlayerId(0);
  const player = getWorldPlayerDetails(id)!;
  const criteria = {
    nameQuery: player.name,
    knownRatings: new Map([[id, { currentAbility: 85, potential: 91 }]]),
    abilityRange: { min: 80, max: 101 },
    potentialRange: { min: 90, max: 101 },
  };
  const result = searchWorldDatabase("", "All players", 0, 50, criteria);
  assert.ok(result.players.some(item => item.id === id));
  assert.equal(searchWorldDatabase("", "All players", 0, 50, { ...criteria, knownRatings: new Map() }).total, 0);
});
