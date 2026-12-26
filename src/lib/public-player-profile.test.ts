import test from "node:test";
import assert from "node:assert/strict";
import { getWorldPlayerDetails } from "./world-database";
import { publicPlayerProfile } from "./public-player-profile";

test("public player responses allowlist fields and never expose potential", () => {
  const player = getWorldPlayerDetails("world-00001")!;
  const response = publicPlayerProfile(player);
  assert.deepEqual(Object.keys(response).sort(), ["ability", "age", "clubId", "clubName", "id", "name", "nationality", "position", "preferredPosition"].sort());
  assert.equal(JSON.stringify(response).includes("potential"), false);
  assert.equal(publicPlayerProfile({ ...player, publicProfile: false, age: 17 }).ability, null);
  assert.equal(publicPlayerProfile({ ...player, publicProfile: true }).ability, player.overall);
});
