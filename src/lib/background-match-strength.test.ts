import test from "node:test";
import assert from "node:assert/strict";
import { getBackgroundMatchExpectations, simulateWorldCountrySeason } from "./world-season-simulation";
import { getBackgroundRosterMarket, selectBackgroundLineup, backgroundFixtureKey, getBackgroundLeagueLineup, releaseBackgroundLeagueLineups, getBackgroundSubstitutions, backgroundPlayersAtMinute, backgroundGoalMinutes, backgroundFixtureDay } from "./background-roster-market";
import { WORLD_CLUB_SEEDS, WORLD_LEAGUES } from "./world-leagues";
import { expandWorldLeagueArchive } from "./world-league-archive";
import { deriveBackgroundPlayerRecords } from "./historical-football";

test("background match expectations respond to squad quality and venue", () => {
  const clubs = WORLD_CLUB_SEEDS.filter(club => club.country === "Japan");
  const [home, away] = clubs;
  const strengths = getBackgroundRosterMarket("Japan", 2).strengths;
  const baseline = getBackgroundMatchExpectations(home, away, 1, 1, strengths);
  const improved = new Map(strengths);
  improved.set(home.short, strengths.get(home.short)! + 10);
  const after = getBackgroundMatchExpectations(home, away, 1, 1, improved);
  assert.ok(after.home >= baseline.home && after.away <= baseline.away);
  assert.ok(after.home > baseline.home || after.away < baseline.away);
  const neutral = new Map([[home.short, 60], [away.short, 60]]);
  const equal = getBackgroundMatchExpectations(home, away, 1, 1, neutral);
  assert.ok(equal.home > equal.away);
  assert.equal(simulateWorldCountrySeason(2, "Japan")?.summary.rosterMarketVersion, 10);
});

test("background player appearances follow selected starters rather than shirt numbers", () => {
  const season = simulateWorldCountrySeason(2, "Japan")!;
  const archive = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === archive.leagueId)!;
  const expanded = expandWorldLeagueArchive(2, "Japan", league.name, archive, id => id);
  const records = deriveBackgroundPlayerRecords(league, 2, expanded.table, expanded.results!, true, true, true);
  const market = getBackgroundRosterMarket("Japan", 2);
  const rotated = records.playerStats.filter(player => player.shirtNumber > 11 && market.starters.has(player.clubId + ":" + player.shirtNumber));
  assert.ok(rotated.length > 0);
  for (const player of records.playerStats) {
    const selected = market.starters.has(player.clubId + ":" + player.shirtNumber);
    if (selected) assert.ok(player.appearances >= Math.ceil(league.rounds * .72));
    else assert.ok(player.appearances <= Math.floor(league.rounds * .5));
  }
  const ids = new Set(records.playerStats.map(player => player.id));
  assert.equal(ids.size, records.playerStats.length);
});

test("rotated background appearances and clean sheets reconcile with every fixture", () => {
  const season = simulateWorldCountrySeason(3, "Japan")!;
  const archive = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === archive.leagueId)!;
  const expanded = expandWorldLeagueArchive(3, "Japan", league.name, archive, id => id);
  const records = deriveBackgroundPlayerRecords(league, 3, expanded.table, expanded.results!, true, true, true, true, true);
  const market = getBackgroundRosterMarket("Japan", 3);
  const appearances = new Map<string, number>();
  const cleanSheets = new Map<string, number>();
  for (const [round, home, away, hg, ag] of expanded.results!) {
    for (const [index, conceded] of [[home, ag], [away, hg]]) {
      const club = expanded.table[index].clubId;
      const { selected } = getBackgroundLeagueLineup(market, club, league.id, round);
      assert.equal(selected.size, 11);
      for (const key of selected) {
        appearances.set(key, (appearances.get(key) ?? 0) + 1);
        if (!conceded) cleanSheets.set(key, (cleanSheets.get(key) ?? 0) + 1);
      }
    }
  }
  for (const player of records.playerStats) {
    const key = player.clubId + ":" + player.shirtNumber;
    assert.equal(player.appearances, appearances.get(key) ?? 0);
    if (player.position === "GK" || player.position === "DEF") assert.equal(player.cleanSheets, cleanSheets.get(key) ?? 0);
  }
  assert.ok([...appearances.values()].some(count => count < league.rounds * .72));
});

test("background injuries recover and rotation is independent of lookup order", () => {
  const market = getBackgroundRosterMarket("Japan", 4);
  const club = WORLD_CLUB_SEEDS.find(item => item.country === "Japan")!.short;
  const later = getBackgroundLeagueLineup(market, club, "test-recovery", 30);
  const weeks = Array.from({ length: 30 }, (_, index) => getBackgroundLeagueLineup(market, club, "test-recovery", index + 1));
  assert.ok(weeks.some(week => week.unavailable.size > 0));
  for (const week of weeks) {
    assert.equal(week.selected.size, 11);
    for (const key of week.unavailable) assert.ok(!week.selected.has(key));
  }
  assert.ok(weeks.some((week, index) => index > 0 && [...weeks[index - 1].unavailable].some(key => !week.unavailable.has(key))));
  releaseBackgroundLeagueLineups(market);
  assert.deepEqual(getBackgroundLeagueLineup(market, club, "test-recovery", 30), later);
});

test("background substitutions conserve players and match event attribution", () => {
  const season = simulateWorldCountrySeason(4, "Japan")!;
  const archive = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === archive.leagueId)!;
  const expanded = expandWorldLeagueArchive(4, "Japan", league.name, archive, id => id);
  const market = getBackgroundRosterMarket("Japan", 4);
  const records = deriveBackgroundPlayerRecords(league, 4, expanded.table, expanded.results!, true, true, true, true, true, true);
  const appearances = new Map<string, number>();
  const cleanSheets = new Map<string, number>();
  let substitutions = 0;
  for (const [round, home, away, hg, ag] of expanded.results!) {
    for (const [index, scored, conceded, opponent] of [[home, hg, ag, away], [away, ag, hg, home]]) {
      const club = expanded.table[index].clubId;
      const lineup = getBackgroundLeagueLineup(market, club, league.id, round).selected;
      const changes = getBackgroundSubstitutions(market, club, league.id, round);
      substitutions += changes.length;
      const involved = new Set([...lineup, ...changes.map(change => change.in)]);
      const concededMinutes = backgroundGoalMinutes(4, league.id, round, expanded.table[opponent].clubId, conceded);
      assert.equal(backgroundPlayersAtMinute(lineup, changes, 90).size, lineup.size);
      assert.ok(lineup.size >= 7 && lineup.size <= 11, "short-handed selection remains playable");
      assert.ok(changes.length <= 5);
      for (const key of involved) {
        appearances.set(key, (appearances.get(key) ?? 0) + 1);
        const start = lineup.has(key) ? 0 : changes.find(change => change.in === key)!.minute;
        const end = changes.find(change => change.out === key)?.minute ?? 91;
        if (!concededMinutes.some(minute => minute >= start && minute < end)) cleanSheets.set(key, (cleanSheets.get(key) ?? 0) + 1);
      }
      const minutes = backgroundGoalMinutes(4, league.id, round, club, scored);
      const matchIndex = expanded.results!.findIndex(result => result[0] === round && result[1] === home && result[2] === away);
      const side = index === home ? 0 : 1;
      const events = records.playerMatchStats.filter(event => event[0] === matchIndex && event[1] === side);
      events.forEach((event, i) => {
        const active = backgroundPlayersAtMinute(lineup, changes, minutes[i]);
        assert.ok(active.has(club + ":" + event[2]));
        if (event[3]) assert.ok(active.has(club + ":" + event[3]));
      });
    }
  }
  assert.ok(substitutions > 0);
  for (const player of records.playerStats) {
    const key = player.clubId + ":" + player.shirtNumber;
    assert.equal(player.appearances, appearances.get(key) ?? 0);
    if (player.position === "GK" || player.position === "DEF") assert.equal(player.cleanSheets, cleanSheets.get(key) ?? 0);
  }
});

test("minute-based rotation remains deterministic and matches archived appearances", () => {
  const season = simulateWorldCountrySeason(5, "Japan")!;
  const archive = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === archive.leagueId)!;
  const expanded = expandWorldLeagueArchive(5, "Japan", league.name, archive, id => id);
  const market = getBackgroundRosterMarket("Japan", 5);
  const records = deriveBackgroundPlayerRecords(league, 5, expanded.table, expanded.results!, true, true, true, true, true, true, true);
  const appearances = new Map<string, number>();
  for (const [round, home, away] of expanded.results!) {
    for (const index of [home, away]) {
      const club = expanded.table[index].clubId;
      const lineup = getBackgroundLeagueLineup(market, club, league.id, round, true);
      const changes = getBackgroundSubstitutions(market, club, league.id, round, true);
      for (const key of new Set([...lineup.selected, ...changes.map(change => change.in)])) {
        assert.ok(!lineup.unavailable.has(key));
        appearances.set(key, (appearances.get(key) ?? 0) + 1);
      }
    }
  }
  for (const player of records.playerStats) assert.equal(player.appearances, appearances.get(player.clubId + ":" + player.shirtNumber) ?? 0);
  const club = expanded.table[0].clubId;
  const last = getBackgroundLeagueLineup(market, club, league.id, 20, true);
  releaseBackgroundLeagueLineups(market);
  assert.deepEqual(getBackgroundLeagueLineup(market, club, league.id, 20, true), last);
});

test("calendar spacing supports midweeks, breaks and deterministic recovery", () => {
  const days = Array.from({ length: 38 }, (_, i) => backgroundFixtureDay("japan-top", i + 1));
  const gaps = days.slice(1).map((day, i) => day - days[i]);
  assert.ok(gaps.includes(3));
  assert.ok(gaps.includes(11));
  assert.ok(days[19] - days[18] >= 13, "winter break extends the normal interval");
  assert.equal(backgroundFixtureDay("national-cup-Japan", 2) - backgroundFixtureDay("national-cup-Japan", 1), 28);
  const market = getBackgroundRosterMarket("Japan", 6);
  const club = WORLD_CLUB_SEEDS.find(item => item.country === "Japan")!.short;
  const calendar = getBackgroundLeagueLineup(market, club, "japan-top", 30, true, true);
  releaseBackgroundLeagueLineups(market);
  assert.deepEqual(getBackgroundLeagueLineup(market, club, "japan-top", 30, true, true), calendar);
  for (const key of calendar.unavailable) assert.ok(!calendar.selected.has(key));
});

test("calendar-version archives use calendar selections and substitutions", () => {
  const season = simulateWorldCountrySeason(6, "Japan")!;
  assert.equal(season.summary.rosterMarketVersion, 10);
  const archive = season.summary.tables![0];
  const league = WORLD_LEAGUES.find(item => item.id === archive.leagueId)!;
  const expanded = expandWorldLeagueArchive(6, "Japan", league.name, archive, id => id);
  const market = getBackgroundRosterMarket("Japan", 6);
  const records = deriveBackgroundPlayerRecords(league, 6, expanded.table, expanded.results!, true, true, true, true, true, true, true, true);
  const counts = new Map<string, number>();
  for (const [round, home, away] of expanded.results!) {
    for (const index of [home, away]) {
      const club = expanded.table[index].clubId;
      const lineup = getBackgroundLeagueLineup(market, club, league.id, round, true, true);
      const changes = getBackgroundSubstitutions(market, club, league.id, round, true, true);
      for (const key of new Set([...lineup.selected, ...changes.map(change => change.in)])) counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  for (const player of records.playerStats) assert.equal(player.appearances, counts.get(player.clubId + ":" + player.shirtNumber) ?? 0);
});

test("calendar gaps follow the scheduled midweek and recovery pattern", () => {
  const hash = (value: string) => {
    let result = 2166136261;
    for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
    return result >>> 0;
  };
  for (const league of ["japan-top", "spain-top", "france-top"]) {
    for (let round = 2; round <= 46; round++) {
      const offset = hash(league) % 5;
      const expected = ((round + offset) % 6 === 0 ? 3 : (round - 1 + offset) % 6 === 0 ? 11 : 7) + (round === 20 ? 10 : 0);
      assert.equal(backgroundFixtureDay(league, round) - backgroundFixtureDay(league, round - 1), expected);
    }
  }
});
