import * as g from "../src/lib/game";
import assert from "node:assert/strict";
const teams = Array.from(
  new Map(g.CLUB_OPTIONS.map((t) => [t.leagueId, t])).values(),
);
for (const [i, t] of teams.entries()) {
  if (process.argv[2] !== undefined && i % 2 !== Number(process.argv[2]))
    continue;
  let step = "create";
  try {
    let c = g.createCareer("QA Manager", t.id);
    assert.equal(g.getCurrentLeague(c).id, t.leagueId);
    let size = 0,
      dismissed = 0,
      played = 0;
    const count = i < 8 ? 6 : 1;
    for (let year = 1; year <= count; year++) {
      const league = g.getCurrentLeague(c);
      for (let r = 1; r <= g.getSeasonWeekCount(); r++) {
        step = year + " week " + r;
        const f = g.getNextFixture(c);
        const ch: g.Chance[] = [];
        const before = g.getClub(c).balance;
        c = g.playMatchday(c, 100000 * i + year * 100 + r, ch);
        assert.equal(c.round, r + 1);
        assert.equal(g.getClub(c).balance, before + c.finance[0].amount);
        assert(Number.isFinite(g.getClub(c).balance));
        assert.equal(ch.length, f ? 18 : 0);
        if (f) played++;
        if (c.unemployed && !dismissed) dismissed = r;
      }
      step = "table " + year;
      assert(c.fixtures.every((f) => f.played));
      const table = g.getTable(c);
      assert.equal(table.length, league.clubs);
      assert(
        table.every(
          (row) =>
            row.played === league.rounds &&
            row.points === row.wins * 3 + row.draws,
        ),
      );
      assert.equal(
        table.reduce((n, r) => n + r.goalsFor - r.goalsAgainst, 0),
        0,
      );
      step = "rollover " + year;
      c = g.beginNextSeason(c);
      assert.equal(c.season, year + 1);
      assert.equal(c.round, 1);
      assert.equal(c.history.length, year);
      assert.equal(new Set(c.players.map((p) => p.id)).size, c.players.length);
      assert.equal(c.lineup.length, 11);
      const save = JSON.stringify(c);
      size = Math.max(size, save.length);
      if (i < 8) {
        c = g.normalizeCareer(JSON.parse(save));
        assert.equal(c.clubId, t.id);
      }
      console.log(
        JSON.stringify({
          i,
          team: t.name,
          league: t.leagueName,
          country: t.country,
          year,
          played,
          size,
          dismissed,
          balance: g.getClub(c).balance,
        }),
      );
    }
  } catch (e) {
    process.exitCode = 1;
    console.log(JSON.stringify({ i, team: t.name, step, error: String(e) }));
  }
}
