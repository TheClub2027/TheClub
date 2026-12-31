import test from "node:test";
import assert from "node:assert/strict";
import { backgroundMonthlyAwards, backgroundSeasonManagerAward } from "./background-monthly-awards";
import { deriveBackgroundPlayerRecords } from "./historical-football";
import { simulateWorldCountrySeason } from "./world-season-simulation";
import { WORLD_LEAGUES, WORLD_CLUB_SEEDS } from "./world-leagues";
import { expandWorldLeagueArchive } from "./world-league-archive";

test("background monthly honours use the archived league's actual participants and goals", () => {
  const world = simulateWorldCountrySeason(1, "Japan")!;
  const table = world.summary.tables![0];
  const league = WORLD_LEAGUES.find(l => l.id === table.leagueId)!;
  const names = new Map(WORLD_CLUB_SEEDS.map(c => [c.short, c.name]));
  const archive = expandWorldLeagueArchive(1, "Japan", league.name, table, id => names.get(id) ?? id, world.summary);
  const records = deriveBackgroundPlayerRecords(league, 1, archive.table, archive.results!, true, true, true, true, true, true, true, true, 10);
  const full = { ...archive, ...records };
  const awards = backgroundMonthlyAwards(full, 10);
  assert.ok(awards.length >= 15);
  assert.equal(new Set(awards.map(a => a.id)).size, awards.length);
  assert.deepEqual(backgroundMonthlyAwards(full, 10), awards);
  assert.ok(awards.some(a => a.kind === "Manager of the Month"));
  const players = new Map(records.playerStats.map(p => [p.id, p]));
  for (const award of awards) {
    if (award.kind === "Manager of the Month") continue;
    if (award.kind === "Team of the Month") {
      assert.equal(award.team?.length, 11);
      for (const member of award.team ?? []) assert.equal(players.get(member.playerId)?.clubId, member.clubId);
      continue;
    }
    assert.equal(players.get(award.winnerId)?.clubId, award.clubId);
    if (award.kind === "Goal of the Month") assert.ok((players.get(award.winnerId)?.goals ?? 0) > 0);
  }
  const manager = backgroundSeasonManagerAward(full);
  assert.ok(manager);
  assert.ok(full.table.some(row => row.clubId === manager.clubId && row.points === manager.points));
  const replacements = Object.fromEntries(full.table.map(row => [row.clubId!, {
    id: "new-" + row.clubId, name: "Replacement " + row.clubId,
  }]));
  const replacementAward = backgroundSeasonManagerAward(full, replacements);
  assert.ok(replacementAward);
  assert.equal(replacementAward.managerId, replacements[replacementAward.clubId].id);
  for (const award of backgroundMonthlyAwards(full, 10, replacements).filter(a => a.kind === "Manager of the Month")) {
    assert.equal(award.winnerId, replacements[award.clubId].id);
    assert.equal(award.winnerName, replacements[award.clubId].name);
  }
  assert.equal(backgroundSeasonManagerAward({ ...full, results: undefined }), undefined);
  assert.deepEqual(backgroundMonthlyAwards(full, 9), []);
  assert.deepEqual(backgroundMonthlyAwards({ ...full, playerMatchStats: undefined }, 10), []);
});
