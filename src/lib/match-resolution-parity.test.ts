import test from "node:test";
import assert from "node:assert/strict";
import { advanceManagedMatch, createCareer, finishManagedMatch, getCareerFixture, getManagedMatchDuration, playMatchday, startManagedMatch } from "./game";

test("quick resolution and watched matches settle the same incidents and scores", () => {
  const career = createCareer("Match parity", "WPR");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const seed = 815029;
  const quick = playMatchday(career, seed, plan);
  let watched = startManagedMatch(career, plan, seed);
  const fixtureId = watched.activeMatch!.fixtureId;
  while (watched.activeMatch!.minute < getManagedMatchDuration(watched.activeMatch!)) {
    watched = advanceManagedMatch(watched, 15);
  }
  const timeline = watched.activeMatch!;
  const final = finishManagedMatch(watched);
  const a = getCareerFixture(quick, fixtureId)!;
  const b = getCareerFixture(final, fixtureId)!;
  assert.deepEqual([a.homeGoals, a.awayGoals], [timeline.homeGoals, timeline.awayGoals]);
  assert.deepEqual([a.homeGoals, a.awayGoals, a.events, a.stats], [b.homeGoals, b.awayGoals, b.events, b.stats]);
  assert.deepEqual(a.events?.filter(e => e.type === "goal").map(e => e.playerId), timeline.events.filter(e => e.type === "goal").map(e => e.playerId));
  assert.equal(a.events?.filter(e => e.type === "goal").length, a.homeGoals! + a.awayGoals!);
  const onTarget = b.events?.filter(e => e.type === "shot" && !e.isPenalty && ["goal", "saved", "rebound"].includes(e.shotOutcome ?? "")) ?? [];
  assert.ok(onTarget.length > 0);
  assert.ok(onTarget.every(e => e.y !== undefined && e.y >= 45 && e.y <= 55), "on-target attempts lie between the posts");
});

test("playback speed does not change the result or incident timeline", () => {
  const career = createCareer("Playback parity", "WPR");
  const start = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 815030, true);
  const finish = (step: number) => {
    let current = start;
    while (current.activeMatch!.minute < getManagedMatchDuration(current.activeMatch!)) current = advanceManagedMatch(current, step);
    return current.activeMatch!;
  };
  const fast = finish(15);
  const normal = finish(5);
  assert.deepEqual([fast.homeGoals, fast.awayGoals, fast.events, fast.stats], [normal.homeGoals, normal.awayGoals, normal.events, normal.stats]);
});
