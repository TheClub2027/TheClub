import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, getClub, normalizeCareer, playMatchday } from "./game";

test("AI clubs train during fixture-free calendar weeks and preserve the input", () => {
  const career = createCareer("World training QA", "WPR");
  const rival = career.clubs.find(club => club.id !== career.clubId)!;
  const player = career.players.find(p => p.clubId === rival.id && p.age < 24 && p.potential > p.overall)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = {};
  const first = advanceCareerDays(career, 2);
  const trained = first.players.find(p => p.id === player.id)!;
  assert.ok((trained.attributeTrainingProgress?.passing ?? 0) > 0);
  assert.deepEqual(player.attributeTrainingProgress, {});
  assert.equal(getClub(first, rival.id).lastTrainingWeek, getClub(first).lastTrainingWeek);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(first)) as typeof first);
  const sameWeek = advanceCareerDays(restored, 1);
  assert.deepEqual(sameWeek.players.find(p => p.id === player.id)!.attributeTrainingProgress, trained.attributeTrainingProgress);
  const later = advanceCareerDays(sameWeek, 14);
  assert.ok((later.players.find(p => p.id === player.id)!.attributeTrainingProgress?.passing ?? 0) > (trained.attributeTrainingProgress?.passing ?? 0));
});

test("AI matchday does not award a second weekly development cycle", () => {
  const career = createCareer("World match training QA", "WPR");
  const fixture = career.fixtures.find(f => f.round === career.round && [f.homeClubId, f.awayClubId].includes(career.clubId))!;
  const rivalId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const player = career.players.find(p => p.clubId === rivalId && p.age < 24 && p.potential > p.overall)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = {};
  const first = advanceCareerDays({ ...career, calendarDate: fixture.date }, 1);
  const before = first.players.find(p => p.id === player.id)!.attributeTrainingProgress;
  const played = playMatchday(first, 1123);
  assert.deepEqual(played.players.find(p => p.id === player.id)!.attributeTrainingProgress, before);
});
