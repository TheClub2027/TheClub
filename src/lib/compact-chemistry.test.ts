import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getTacticalChemistry, normalizeCareer, playMatchday } from "./game";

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

test("matchdays preserve established AI chemistry without materialising every pair", () => {
  const career = createCareer("Chemistry Matchday", "WPR");
  const next = playMatchday(career, 1234);
  assert.ok((next.playerPairChemistry?.length ?? 0) < 12_000);
  const club = next.clubs.find(item => item.id !== next.clubId && next.players.filter(p => p.clubId === item.id && p.initialChemistryClubId === item.id).length >= 2)!;
  const ids = next.players.filter(p => p.clubId === club.id && p.initialChemistryClubId === club.id).slice(0, 2).map(p => p.id);
  assert.ok(getTacticalChemistry(next, ids, club.id).links[0].sharedMinutes >= 3000);
});
