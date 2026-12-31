import test from "node:test";
import assert from "node:assert/strict";
import { transferClubHonours } from "./transfer-club-honours";

test("transfer honours include background leagues and cups without duplicate active records", () => {
  const leagues = [{season: 2, leagueId: "top", table: [{clubId: "A", position: 1}]}];
  const cups = [{season: 2, name: "National", winnerClubId: "A"}];
  const world = [
    {season: 1, champions: ["A", "B"], nationalCup: {competition: "Old", championClubId: "A"}},
    {season: 2, champions: ["A", "B"], nationalCup: {competition: "National", championClubId: "A"}},
    {season: 3, champions: ["B", "A"], leagueCup: {competition: "Shield", championClubId: "A"}},
  ];
  assert.deepEqual(transferClubHonours("A", 2, leagues, cups, world), {leagueTitles: 2, cupWins: 2});
  assert.deepEqual(transferClubHonours("B", 3, leagues, cups, world), {leagueTitles: 1, cupWins: 0});
  const earlierCup = [{season: 2, name: "National", winnerClubId: "A", final: {date: "2026-05-20"}}];
  assert.equal(transferClubHonours("A", 2, [], earlierCup, [], "2026-06-01").cupWins, 0, "a prior cup win cannot trigger a new agreement");
  assert.equal(transferClubHonours("A", 2, [], earlierCup, [], "2026-05-01").cupWins, 1);
});
