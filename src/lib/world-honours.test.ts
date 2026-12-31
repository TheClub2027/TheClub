import test from "node:test";
import assert from "node:assert/strict";
import { compactWorldHonours, type WorldHonourCandidate } from "./world-crown";

test("world review retains positional leaders and every continental winner", () => {
  const rows: WorldHonourCandidate[] = Array.from({length:60}, (_,i) => ({ season:1, playerId:`p${i}`, playerName:`Player ${i}`, clubId:`c${i}`, clubName:"Club", leagueId:"l", leagueName:"League", appearances:20, goals:0, assists:0, cleanSheets:0, performanceScore:99-i, position:(["GK","DEF","MID","FWD"] as const)[i%4], age:23, continent:i<40?"Europe":"Asia" }));
  const selected = compactWorldHonours(rows);
  assert.ok(selected.some(p => p.playerId === "p0"));
  assert.ok(selected.some(p => p.playerId === "p40"));
  assert.ok(selected.length <= 18);
  assert.deepEqual(compactWorldHonours(selected),selected);
});
