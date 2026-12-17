import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getTacticalChemistry, normalizeCareer } from "./game";

test("new careers retain established chemistry without a world of redundant pairs", () => {
  const career = createCareer("Chemistry Test", "WPR");
  assert.ok((career.playerPairChemistry?.length ?? 0) < 3000);
  const other = career.clubs.find(club => club.id !== career.clubId
    && career.players.filter(player => player.clubId === club.id && player.initialChemistryClubId === club.id).length >= 2)!;
  const players = career.players.filter(player => player.clubId === other.id && player.initialChemistryClubId === other.id).slice(0, 2);
  const link = getTacticalChemistry(career, players.map(player => player.id), other.id).links[0];
  assert.equal(link.sharedMinutes, 3000);
  const restored = normalizeCareer(career);
  assert.equal(getTacticalChemistry(restored, players.map(player => player.id), other.id).links[0].sharedMinutes, 3000);
  players[0].initialChemistryClubId = "another-club";
  assert.equal(getTacticalChemistry(career, players.map(player => player.id), other.id).links[0].sharedMinutes, 0);
});
