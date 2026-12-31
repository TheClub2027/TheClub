import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, prepareAutomaticMatchdaySquad, getEnglishMatchTeamSheet } from "./game";

test("automatic matchday calls up reserves when injuries deplete the senior eleven", () => {
  const career = createCareer("Squad availability QA", "WPR");
  const seniors = career.players.filter(p => p.clubId === career.clubId && p.squadLevel === "First team");
  const injured = new Set(seniors.slice(0, Math.max(0, seniors.length - 9)).map(p => p.id));
  const depleted = { ...career, players: career.players.map(p => injured.has(p.id) ? { ...p, injuryWeeksRemaining: 4 } : p) };
  const prepared = prepareAutomaticMatchdaySquad(depleted);
  assert.equal(prepared.lineup.length, 11);
  assert.equal(new Set(prepared.lineup).size, 11);
  assert.ok(prepared.lineup.every(id => !injured.has(id)));
  assert.ok(prepared.players.filter(p => p.clubId === career.clubId && p.squadLevel === "First team").length > seniors.length);
  const sheet = getEnglishMatchTeamSheet(prepared);
  if (sheet) assert.equal(sheet.starters.length, 11);
  assert.equal(depleted.players.filter(p => p.clubId === career.clubId && p.squadLevel === "First team").length, seniors.length);

  // A full senior XI can still be unable to satisfy the match-sheet quota.
  const reserves = career.players.filter(p => p.clubId === career.clubId && p.squadLevel === "Reserves").slice(0, 7);
  const reserveIds = new Set(reserves.map(p => p.id));
  const quotaCase = { ...career, registrationPlan: undefined, registrationPlansByClub: undefined,
    players: career.players.map(p => p.clubId !== career.clubId ? p : reserveIds.has(p.id)
      ? { ...p, age: 20, clubHistory: [], academyHistory: [0, 1, 2].map(n => ({ season: career.season - n, age: 20 - n, squadLevel: "Reserves" as const, academyLevel: 2, clubId: career.clubId })) }
      : { ...p, clubHistory: [], academyHistory: [] }) };
  const quotaPrepared = prepareAutomaticMatchdaySquad(quotaCase);
  const quotaSheet = getEnglishMatchTeamSheet(quotaPrepared);
  if (quotaSheet) {
    assert.ok(reserves.length >= 7);
    assert.ok(quotaSheet.homegrownCount >= 7);
    assert.deepEqual(quotaSheet.errors, []);
    assert.ok(quotaSheet.starters.some(p => reserveIds.has(p.id)) || quotaSheet.bench.some(p => reserveIds.has(p.id)));
  }
});
