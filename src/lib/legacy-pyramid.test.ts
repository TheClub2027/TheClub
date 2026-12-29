import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, normalizeCareer } from "./game";

test("existing English schedules survive legacy club IDs and a second reload", () => {
  const save = createCareer("Legacy QA", "WPR");
  const other = save.clubs.find(c => c.leagueId === "premier")!;
  const id = other.id;
  other.id = "FAL007";
  for (const p of save.players) if (p.clubId === id) p.clubId = other.id;
  for (const f of save.fixtures) {
    if (f.homeClubId === id) f.homeClubId = other.id;
    if (f.awayClubId === id) f.awayClubId = other.id;
    if (f.round === 1) Object.assign(f, { played:true, homeGoals:2, awayGoals:1 });
  }
  save.round = 2;
  save.calendarDate = save.fixtures[0].date;
  const result = normalizeCareer(normalizeCareer(save));
  assert.equal(result.season, save.season);
  assert.equal(result.round, 2);
  assert.equal(getClub(result).balance, getClub(save).balance);
  const ids = new Set(result.clubs.map(c => c.id));
  assert.ok(result.fixtures.every(f => ids.has(f.homeClubId) && ids.has(f.awayClubId)));
  assert.equal(result.fixtures.filter(f=>f.played).length, save.fixtures.filter(f=>f.played).length);
});
