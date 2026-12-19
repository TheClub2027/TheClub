import test from "node:test";
import assert from "node:assert/strict";
import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { getWorldPlayerDetails, getWorldFirstTeamPlayerId, WORLD_TOTAL_FIRST_TEAM_COUNT, getWorldSquadDepth, listWorldPlayersForClub, WORLD_EXTRA_FIRST_TEAM_COUNT, WORLD_PLAYER_COUNT } from "./world-database";

test("every directory club has 24 or 25 first-team players and a reserve squad", () => {
  const clubs = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS];
  assert.equal(WORLD_EXTRA_FIRST_TEAM_COUNT, clubs.length * 4);
  assert.ok(getWorldSquadDepth().firstTeamMinimum >= 24);
  assert.ok(getWorldSquadDepth().reserveMinimum >= 10);
  for (const club of [clubs[0], clubs[100], clubs.at(-1)!]) {
    const first = listWorldPlayersForClub(club.short, "First team", "", 0, 40);
    const reserve = listWorldPlayersForClub(club.short, "Reserve team", "", 0, 40);
    assert.ok(first.total >= 24 && first.total <= 25);
    assert.ok(reserve.total >= 10 && reserve.total <= 20);
    assert.ok(first.players.every(player => player.clubId === club.short));
    assert.equal(new Set([...first.players, ...reserve.players].map(player => player.id)).size, first.total + reserve.total);
  }
  assert.equal(getWorldPlayerDetails("world-" + WORLD_PLAYER_COUNT)?.group, "First team");
});

test("senior recruitment includes appended players", () => {
  for (const offset of [0, 114999, 115000, WORLD_TOTAL_FIRST_TEAM_COUNT - 1]) {
    assert.equal(getWorldPlayerDetails(getWorldFirstTeamPlayerId(offset))?.group, "First team");
  }
});
