import test from "node:test";
import assert from "node:assert/strict";
import type { ActiveManagedMatch, MatchEvent } from "./game";
import { projectLiveMatchPassage, type PlaybackStart } from "./live-match-playback";

const side = () => ({ shots: 0, shotsOnTarget: 0, possession: 50, corners: 0, expectedGoals: 0 });
const actions = [0, 1, 2].map(i => ({ id: String(i), minute: i + 1, type: i === 2 ? "shot" : "pass", clubId: "home", playerId: "p", playerName: "Player", x: 40, y: 30, targetX: 45, targetY: 30, description: "" }));
const events: MatchEvent[] = [
  { id: "pass", minute: 1, type: "pass", clubId: "home", sourceActionId: "0", description: "Pass" },
  { id: "2", minute: 3, type: "shot", clubId: "home", shotOutcome: "goal", description: "Shot" },
  { id: "goal", minute: 3, type: "goal", clubId: "home", shotActionId: "2", description: "Goal" },
  { id: "ht", minute: 45, type: "half-time", clubId: null, description: "Half-time" },
];
const start: PlaybackStart = { minute: 40, homeGoals: 0, awayGoals: 0, events: [], stats: { home: side(), away: side() } };
const match = { ...start, minute: 45, homeGoals: 1, events, playSequence: actions, stats: { home: { ...side(), shots: 1, shotsOnTarget: 1, expectedGoals: .3 }, away: side() } } as unknown as ActiveManagedMatch;

test("score, shots and interval are revealed during the recorded passage", () => {
  const early = projectLiveMatchPassage(match, start, .1, "home");
  assert.equal(early.homeGoals, 0);
  assert.equal(early.stats.home.shots, 0);
  const late = projectLiveMatchPassage(match, start, .99, "home");
  assert.equal(late.homeGoals, 1);
  assert.equal(late.stats.home.shots, 1);
  assert.ok(!late.events.some(event => event.type === "half-time"));
  const end = projectLiveMatchPassage(match, start, 1, "home");
  assert.equal(end.events, match.events);
  assert.equal(end.stats, match.stats);
  assert.equal(start.stats.home.shots, 0);
});

test("real managed passages reconcile scores and shots at the end of playback", async () => {
  const { createCareer, startManagedMatch, advanceManagedMatch, normalizeCareer } = await import("./game");
  let career = startManagedMatch(createCareer("Playback test", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 481516);
  const homeId = career.activeMatch!.fixtureId;
  const fixture = career.fixtures.find(item => item.id === homeId)
    ?? career.domesticCupFixtures?.find(item => item.id === homeId);
  assert.ok(fixture);
  for (let i = 0; i < 10; i++) {
    const before = career.activeMatch!;
    const next = advanceManagedMatch(career, 5);
    const after = next.activeMatch!;
    if (after.minute === before.minute) break;
    if (i === 0) {
      const normalized = advanceManagedMatch(normalizeCareer(career), 5).activeMatch!;
      for (const key of ["minute", "homeGoals", "awayGoals", "stats", "events", "playSequence", "playerRatings"] as const) assert.deepEqual(after[key], normalized[key], key);
    }
    const projected = projectLiveMatchPassage(after, before, .5, fixture.homeClubId);
    assert.ok(projected.homeGoals >= before.homeGoals && projected.homeGoals <= after.homeGoals);
    assert.ok(projected.awayGoals >= before.awayGoals && projected.awayGoals <= after.awayGoals);
    assert.ok(projected.stats.home.shots <= after.stats.home.shots);
    assert.deepEqual(projectLiveMatchPassage(after, before, 1, fixture.homeClubId).stats, after.stats);
    career = next;
  }
});
