import test from "node:test";
import assert from "node:assert/strict";
import { backgroundCountryCups, backgroundCountryStandings, simulateWorldCountrySeason } from "./world-season-simulation";
import { regionalArchivedTables, regionalOpeningTables } from "./regional-competition-tables";
import { backgroundRegionalAwards, backgroundRegionalLeaders } from "./regional-live-leaders";
import { archivedRegionalLeagueLeaders } from "./competition-archive-leaders";
import { WORLD_CLUB_SEEDS } from "./world-leagues";

test("opening regional tables contain the clubs and respect valid league moves", () => {
  const club = WORLD_CLUB_SEEDS.find(c => c.country === "Spain")!;
  const destination = WORLD_CLUB_SEEDS.find(c => c.country === club.country && c.leagueId !== club.leagueId)!.leagueId;
  const tables = regionalOpeningTables({ [club.short]: destination });
  assert.ok(tables.get(destination)?.some(r => r.clubId === club.short));
  assert.ok(!tables.get(club.leagueId)?.some(r => r.clubId === club.short));
  assert.ok([...tables.values()].every(rows => rows.every(r => r.played === 0 && r.points === 0)));
});

test("regional snapshots use the same scorelines as the completed season", () => {
  const season = simulateWorldCountrySeason(1, "Spain")!;
  const early = backgroundCountryStandings(1, "Spain", 2);
  const final = backgroundCountryStandings(1, "Spain", 100);
  for (const table of early) {
    assert.ok(table.rows.every(r => r.played <= 2 && r.points === r.wins * 3 + r.draws));
    assert.equal(table.rows.reduce((n,r) => n+r.goalsFor, 0), table.rows.reduce((n,r) => n+r.goalsAgainst, 0));
  }
  assert.deepEqual(final[0].rows.map(r => [r.clubId,r.points]), season.tables.top.map(r => [r.clubId,r.points]));
  const tables = regionalArchivedTables({ worldLeagueHistory: [season.summary] }, 1, "Europe", new Map());
  assert.equal(tables.get(final[0].leagueId)?.length, final[0].rows.length);
  assert.equal(regionalArchivedTables({ worldLeagueHistory: [season.summary] }, 1, "Asia", new Map()).size, 0);
});

test("regional cup draws and winners match season rollover without revealing future ties", () => {
  const season = simulateWorldCountrySeason(1, "Spain")!;
  const early = backgroundCountryCups(1, "Spain", 21);
  const complete = backgroundCountryCups(1, "Spain", 1000);
  assert.ok(early.every(c => c.ties.every(t => t[0] <= 1) && !c.championClubId));
  assert.equal(complete[0].championClubId, season.summary.nationalCup?.championClubId);
  assert.equal(complete[1].championClubId, season.summary.leagueCup?.championClubId);
  assert.deepEqual(complete[0].ties, season.summary.nationalCupTies);
});

test("regional leaders and monthly honours use the same current competition evidence", () => {
  const tables = backgroundCountryStandings(1, "Spain", 8);
  const leagueId = tables[0].leagueId;
  const leaders = backgroundRegionalLeaders(1, "Spain", 8, {}, leagueId);
  assert.ok(leaders.length > 0);
  assert.ok(leaders.every(p => p.leagueId === leagueId && p.appearances > 0));
  assert.equal(new Set(leaders.map(p => p.id)).size, leaders.length);
  const { awards } = backgroundRegionalAwards(1, "Spain", 8, {}, leagueId, "2026-10");
  assert.ok(awards.length > 0);
  assert.ok(awards.every(a => a.leagueId === leagueId && a.month < "2026-10"));
  assert.deepEqual(backgroundRegionalLeaders(1, "Spain", 0, {}), []);
});

test("archived regional rankings are isolated by league and reject unsupported records", () => {
  const season = simulateWorldCountrySeason(1, "Spain")!;
  const leagueId = season.summary.tables![0].leagueId;
  const rows = archivedRegionalLeagueLeaders(season.summary, leagueId);
  assert.ok(rows.length > 0);
  assert.ok(rows.every(r => r.leagueId === leagueId));
  assert.deepEqual(archivedRegionalLeagueLeaders(season.summary, "missing"), []);
  assert.deepEqual(archivedRegionalLeagueLeaders({ ...season.summary, rosterMarketVersion: 1 }, leagueId), []);
});
