import test from "node:test";
import assert from "node:assert/strict";
import { initialClubAmbition, movedClubAmbition, leagueClubAmbitions, ambitionForTarget } from "./club-ambition";
import { ownerCandidateFit } from "./ownership-shortlist";
import type { StaffMember } from "./world-staff-database";
import { createCareer, normalizeCareer } from './game';

test('league mandates reflect relative strength and actual promotion and relegation places', () => {
  const clubs = Array.from({ length: 24 }, (_, i) => ({ id: `club-${i}`, reputation: 90 - i * 2 }));
  const league = { clubs: 24, automaticPromotion: 2, promotionPlaces: 3, playoffPlaces: 6, relegationPlaces: 4 };
  const mandates = leagueClubAmbitions(clubs, league);
  assert.deepEqual(mandates.get('club-0'), { title: 'Win the League', target: 1 });
  assert.equal(mandates.get('club-1')?.title, 'Automatic Promotion');
  assert.equal(mandates.get('club-4')?.title, 'Reach the Play-Offs');
  assert.equal(mandates.get('club-23')?.title, 'Avoid Relegation');
  assert.ok(new Set([...mandates.values()].map(m => m.title)).size >= 6);
  assert.deepEqual([...leagueClubAmbitions([...clubs].reverse(), league)], [...mandates]);
  assert.equal(ambitionForTarget(10, 20), 'Mid-Table');
  const closed = leagueClubAmbitions(clubs, { ...league, automaticPromotion: 0, promotionPlaces: 0, playoffPlaces: 0 });
  assert.ok(![...closed.values()].some(m => m.title === 'Automatic Promotion' || m.title === 'Reach the Play-Offs'));
});

test('new and legacy careers retain division-specific mandates without overriding owner choices', () => {
  const career = createCareer('Ambition migration QA', 'WPR');
  assert.equal(career.clubAmbitionModelVersion, 1);
  for (const leagueId of new Set(career.clubs.map(c => c.leagueId))) {
    const clubs = career.clubs.filter(c => c.leagueId === leagueId);
    assert.equal(clubs.filter(c => c.ambition === 'Win the League').length, 1, leagueId);
    assert.ok(clubs.every(c => c.targetPosition >= 1));
  }
  const legacy = { ...career, clubAmbitionModelVersion: undefined };
  const migrated = normalizeCareer(legacy);
  assert.equal(migrated.clubAmbitionModelVersion, 1);
  assert.deepEqual(migrated.clubs.map(c => [c.id, c.ambition, c.targetPosition]), career.clubs.map(c => [c.id, c.ambition, c.targetPosition]));
  assert.deepEqual(normalizeCareer(migrated).clubs.map(c => c.targetPosition), migrated.clubs.map(c => c.targetPosition));
});

test("ambitions vary by stature and reflect actual promotion places", () => {
  const ambitions = [25, 42, 51, 58, 65, 72, 90].map(r => initialClubAmbition("club", r, 24, 2, 7));
  assert.equal(ambitions[0].title, "Avoid Relegation");
  assert.equal(ambitions.at(-1)?.title, "Win the League");
  assert.ok(new Set(ambitions.map(a => a.title)).size >= 5);
  const playoff = Array.from({length: 100}, (_, i) => initialClubAmbition("club" + i, 65, 24, 2, 7)).find(a => a.title === "Reach the Play-Offs");
  assert.deepEqual(playoff, { title: "Reach the Play-Offs", target: 7 });
  assert.equal(movedClubAmbition("club", 50, 20, 0, 0, "promoted").title, "Avoid Relegation");
  assert.equal(movedClubAmbition("club", 75, 24, 2, 6, "relegated").title, "Win the League");
});

test("owner recruitment rejects elite candidates for small clubs and distant moves", () => {
  const candidate = { ability: 88 } as StaffMember;
  assert.equal(ownerCandidateFit({ reputation: 30, balance: 100000 }, candidate).eligible, false);
  assert.equal(ownerCandidateFit({ reputation: 85, balance: 100000000 }, candidate).eligible, true);
  assert.equal(ownerCandidateFit({ reputation: 35, balance: 100000 }, { ability: 50 } as StaffMember, 85).eligible, false);
});
