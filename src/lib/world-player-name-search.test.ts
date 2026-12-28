import test from "node:test";
import assert from "node:assert/strict";
import { getWorldPlayerDetails, searchWorldPlayerNames, searchWorldDatabase } from "./world-database";

test("world search returns real player identities and respects exclusions", async () => {
  const player = searchWorldDatabase("", "All players", 0, 1).players[0];
  assert.ok(player);
  const query = player.name.split(" ")[0];
  const found = await searchWorldPlayerNames(query, new Set(), 8);
  assert.ok(found.some(p => p.id === player.id));
  for (const result of found) {
    const detail = getWorldPlayerDetails(result.id);
    assert.equal(result.name, detail?.name);
    assert.equal(result.position, detail?.position);
  }
  const excluded = await searchWorldPlayerNames(query, new Set(found.map(p => p.id)), 8);
  assert.ok(excluded.every(p => !found.some(previous => previous.id === p.id)));
  assert.deepEqual(await searchWorldPlayerNames(" ", new Set()), []);
});
