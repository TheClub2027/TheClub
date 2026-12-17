import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, getClub, normalizeCareer, playMatchday, runManagedTrainingWeek } from "./game";

test("managed development follows calendar weeks and survives saving without duplicate sessions", () => {
  const career = createCareer("Calendar training QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && p.age < 24 && p.potential > p.overall)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = {};
  const before = player.attributeTrainingProgress;
  const first = advanceCareerDays(career, 1);
  const trained = first.players.find(p => p.id === player.id)!;
  assert.ok((trained.attributeTrainingProgress?.passing ?? 0) > 0);
  assert.deepEqual(player.attributeTrainingProgress, before, "calendar advancement leaves the input untouched");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(first)) as typeof first);
  const second = advanceCareerDays(restored, 1);
  assert.deepEqual(second.players.find(p => p.id === player.id)!.attributeTrainingProgress, trained.attributeTrainingProgress);
  assert.equal(getClub(second).lastTrainingWeek, getClub(first).lastTrainingWeek);
  const later = advanceCareerDays(second, 14);
  assert.ok((later.players.find(p => p.id === player.id)!.attributeTrainingProgress?.passing ?? 0) > (trained.attributeTrainingProgress?.passing ?? 0));
  const snapshot = structuredClone(trained.attributeTrainingProgress);
  runManagedTrainingWeek(first);
  assert.deepEqual(trained.attributeTrainingProgress, snapshot);
});

test("multiple matches in the same week do not award additional managed training", () => {
  const career = createCareer("Matchweek training QA", "WPR");
  const fixture = career.fixtures.find(f => f.round === career.round && [f.homeClubId, f.awayClubId].includes(career.clubId))!;
  const first = advanceCareerDays({ ...career, calendarDate: fixture.date }, 1);
  const player = first.players.find(p => p.clubId === first.clubId && p.trainingFocus === "Technical");
  if (!player) {
    const candidate = first.players.find(p => p.clubId === first.clubId && p.age < 24)!;
    candidate.trainingFocus = "Technical";
  }
  const selected = player ?? first.players.find(p => p.clubId === first.clubId && p.trainingFocus === "Technical")!;
  const result = playMatchday(first, 57319);
  assert.deepEqual(result.players.find(p => p.id === selected.id)!.attributeTrainingProgress, selected.attributeTrainingProgress);
});
