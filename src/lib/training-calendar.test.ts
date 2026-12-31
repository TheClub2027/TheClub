import test from "node:test";
import { getTrainingSessionDetails, resetTrainingDay, runAIPlayerTrainingWeek } from "./game";
import assert from "node:assert/strict";
import { addCalendarDays, advanceCareerDays, createCareer, getClub, normalizeCareer, playMatchday, setTrainingDay, startManagedMatch } from "./game";
import { indexTrainingFixtures } from "./training-planner";

test("indexed training dates match the full calendar for match, recovery and custom days", () => {
  let career = createCareer("Indexed calendar QA", "WPR");
  const fixture = career.fixtures.find(f => [f.homeClubId, f.awayClubId].includes(career.clubId))!;
  career = setTrainingDay(career, addCalendarDays(fixture.date, 2), { focus: "Finishing", afternoon: "Recovery", load: "Light" });
  const index = indexTrainingFixtures([...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]);
  for (let offset = -4; offset <= 4; offset++) {
    const day = addCalendarDays(fixture.date, offset);
    assert.deepEqual(getTrainingSessionDetails(career, day, index.get(career.clubId) ?? []), getTrainingSessionDetails(career, day));
  }
});

test("manager plans override automatic recovery and can be reset, while matchdays remain protected", () => {
  const career = createCareer("Fixture training QA", "WPR");
  const fixture = career.fixtures.find(f => [f.homeClubId, f.awayClubId].includes(career.clubId))!;
  const day = addCalendarDays(fixture.date, 1);
  assert.equal(getTrainingSessionDetails(career, day).reason, "Post-match recovery");
  const plan = { focus: "Conditioning", afternoon: "Finishing", load: "Intense" } as const;
  const edited = setTrainingDay(setTrainingDay(career, day, plan), fixture.date, plan);
  assert.equal(getTrainingSessionDetails(edited, day).reason, "Manager plan");
  assert.equal(getTrainingSessionDetails(edited, fixture.date).reason, "Matchday");
  assert.equal(getTrainingSessionDetails(resetTrainingDay(edited, day), day).reason, "Post-match recovery");
  assert.deepEqual(edited.trainingSchedule?.[day], plan);
});

test("rival training uses the club's fixture load", () => {
  const career = createCareer("Rival workload QA", "WPR");
  const rival = career.clubs.find(c => c.id !== career.clubId && career.players.some(p => p.clubId === c.id && p.age < 24))!;
  const player = career.players.find(p => p.clubId === rival.id && p.age < 24)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = {};
  const date = "2026-07-06";
  const ordinary = structuredClone(player);
  const congested = structuredClone(player);
  runAIPlayerTrainingWeek(career, rival.id, [ordinary], [], undefined, date, []);
  const matchEveryDay = Array.from({ length: 7 }, (_, i) => addCalendarDays(date, i));
  runAIPlayerTrainingWeek(career, rival.id, [congested], [], undefined, date, matchEveryDay);
  assert.ok((ordinary.attributeTrainingProgress?.passing ?? 0) > 0);
  assert.equal(congested.attributeTrainingProgress?.passing ?? 0, 0);
});

test("managed development follows calendar weeks and survives saving without duplicate sessions", () => {
  const career = createCareer("Calendar training QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId && p.age < 24 && p.potential > p.overall)!;
  player.trainingFocus = "Technical";
  player.condition = 60;
  player.attributeTrainingProgress = {};
  const before = player.attributeTrainingProgress;
  const first = advanceCareerDays(career, 1);
  const trained = first.players.find(p => p.id === player.id)!;
  assert.ok((trained.attributeTrainingProgress?.passing ?? 0) > 0);
  assert.deepEqual(player.attributeTrainingProgress, before, "calendar advancement leaves the input untouched");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(first)) as typeof first);
  const second = advanceCareerDays(restored, 1);
  const restDay = setTrainingDay(first, first.calendarDate!, { focus: "Recovery", afternoon: "Recovery", load: "Light" });
  const rested = advanceCareerDays(restDay, 1);
  assert.deepEqual(rested.players.find(p => p.id === player.id)!.attributeTrainingProgress, trained.attributeTrainingProgress, "an edited day changes the next training outcome");
  assert.ok(rested.players.find(p => p.id === player.id)!.condition! > second.players.find(p => p.id === player.id)!.condition!, "recovery sessions restore more fitness than active sessions");
  assert.ok((second.players.find(p => p.id === player.id)!.attributeTrainingProgress?.passing ?? 0) > (trained.attributeTrainingProgress?.passing ?? 0), "the next day trains once");
  assert.equal(getClub(second).lastTrainingWeek, getClub(first).lastTrainingWeek);
  const later = advanceCareerDays(second, 14);
  assert.ok((later.players.find(p => p.id === player.id)!.attributeTrainingProgress?.passing ?? 0) > (trained.attributeTrainingProgress?.passing ?? 0));
});

test("multi-day coaching reports use the previous day's recorded understanding", () => {
  const career = createCareer("Daily coaching evidence QA", "WPR");
  const start = career.calendarDate!;
  const result = advanceCareerDays(career, 3);
  for (let offset = 1; offset <= 3; offset++) {
    const date = addCalendarDays(start, offset);
    const previous = addCalendarDays(date, -1);
    const report = result.managerDailyBriefings?.find(item => item.id === `training-office-${career.id}-${date}`);
    assert.ok(report);
    const snapshot = result.trainingBriefingSnapshots?.[previous];
    if (snapshot) assert.ok(report.body.includes(`Team system understanding: ${snapshot.team}%`));
    else assert.match(report.body, /No prior system assessment recorded/);
  }
  assert.equal(career.trainingBriefingSnapshots, undefined, "calendar advancement preserves the input");
});

test("legacy saves do not receive a second credit for an already processed week", () => {
  const career = createCareer("Legacy training QA", "WPR");
  const player = career.players.find(p => p.clubId === career.clubId)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = { passing: .25 };
  getClub(career).lastTrainingWeek = String(Math.floor((Math.floor(Date.parse(career.calendarDate! + "T12:00:00Z") / 86400000) + 3) / 7));
  const next = advanceCareerDays(career, 1);
  assert.deepEqual(next.players.find(p => p.id === player.id)!.attributeTrainingProgress, { passing: .25 });
});

test("opening a match directly credits the same elapsed training as the calendar", () => {
  const career = createCareer("Direct kickoff training QA", "WPR");
  const fixture = career.fixtures.find(f => f.round === career.round && [f.homeClubId, f.awayClubId].includes(career.clubId))!;
  career.calendarDate = addCalendarDays(fixture.date, -3);
  const player = career.players.find(p => p.clubId === career.clubId)!;
  player.trainingFocus = "Technical";
  player.attributeTrainingProgress = {};
  const calendar = advanceCareerDays(career, 3);
  const kickoff = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 1432, true);
  assert.ok(kickoff.activeMatch);
  assert.deepEqual(kickoff.players.find(p => p.id === player.id)!.attributeTrainingProgress, calendar.players.find(p => p.id === player.id)!.attributeTrainingProgress);
  assert.deepEqual(player.attributeTrainingProgress, {});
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
