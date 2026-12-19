import test from "node:test";
import assert from "node:assert/strict";
import { browseWorldPlayers, WORLD_PLAYER_COUNT } from "./world-database";
import { competitionDisplayName, nationalTournamentName } from "./competition-names";
import { RECRUITMENT_INTERESTS, interestDescription } from "./recruitment-interest";

test("world editor pages cover distinct records and the end of the database", () => {
  const first = browseWorldPlayers(0, 40);
  const second = browseWorldPlayers(1, 40);
  assert.equal(first.total, WORLD_PLAYER_COUNT);
  assert.equal(first.players.length, 40);
  assert.ok(first.hasMore);
  assert.equal(new Set([...first.players, ...second.players].map(player => player.id)).size, 80);
  const end = browseWorldPlayers(Math.ceil(WORLD_PLAYER_COUNT / 40) - 1, 40);
  assert.equal(end.hasMore, false);
  assert.equal(browseWorldPlayers(Math.ceil(WORLD_PLAYER_COUNT / 40), 40).players.length, 0);
});

test("competition aliases and interest explanations remain available", () => {
  assert.equal(competitionDisplayName("FIFA World Cup"), "The Club World Nations Cup");
  assert.equal(competitionDisplayName("UEFA Champions League"), "The Club Champions Cup");
  assert.equal(nationalTournamentName("Africa"), "The Club African Nations Cup");
  assert.equal(RECRUITMENT_INTERESTS.length, 4);
  assert.ok(RECRUITMENT_INTERESTS.every(interest => interestDescription(interest).length > 0));
});
