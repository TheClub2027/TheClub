import test from "node:test";
import assert from "node:assert/strict";
import { deriveBackgroundPlayerRecords } from "./historical-football";
import { simulateWorldCountrySeason } from "./world-season-simulation";
import { WORLD_LEAGUES } from "./world-leagues";

test("background players, awards and teams of the season derive from recorded goals", () => {
  const season = simulateWorldCountrySeason(1, "Japan")!;
  const ledger = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === ledger.leagueId)!;
  const table = ledger.rows.map(([clubId, wins, draws, losses, goalsFor, goalsAgainst], index) => ({
    season: 1, club: clubId, clubId, leagueId: league.id, leagueName: league.name,
    position: index + 1, points: wins * 3 + draws, wins, draws, losses,
    played: wins + draws + losses, goalsFor, goalsAgainst, promoted: false, relegated: false,
  }));
  const records = deriveBackgroundPlayerRecords(league, 1, table, ledger.results!);
  for (const row of table) {
    const players = records.playerStats.filter(player => player.clubId === row.clubId);
    assert.equal(players.reduce((sum, player) => sum + player.goals, 0), row.goalsFor);
    assert.ok(players.every(player => player.assists <= player.goals + row.goalsFor && player.appearances <= row.played));
  }
  assert.equal(records.playerMatchStats.length, table.reduce((sum, row) => sum + row.goalsFor, 0));
  assert.equal(records.teamOfSeason.length, 11);
  for (const award of records.playerAwards) assert.ok(records.playerStats.some(player => player.id === award.playerId && player.goals === award.goals));
  const next = deriveBackgroundPlayerRecords(league, 2, table, ledger.results!);
  const retained = records.playerStats.filter(player => next.playerStats.some(other => other.id === player.id && other.age === player.age + 1));
  assert.ok(retained.length > 0, "roster identities persist between seasons");
});
