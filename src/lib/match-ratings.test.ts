import test from "node:test";
import assert from "node:assert/strict";
import { getMatchRatingChanges } from "./match-ratings";
import { projectLivePlayerRatings, type PlaybackStart } from "./live-match-playback";
import type { MatchEvent } from "./game";

test("defensive contributions and dismissals affect the correct player", () => {
  const events: MatchEvent[] = [
    { id: "pass", minute: 20, clubId: "home", type: "pass", playerId: "passer", passOutcome: "intercepted",
      defensiveContest: { clubId: "away", playerId: "defender", kind: "interception", won: true, x: 50, y: 50 }, description: "" },
    { id: "red", minute: 30, clubId: "away", type: "red-card", playerId: "sent-off", description: "" },
  ];
  const ratings = getMatchRatingChanges(events);
  assert.ok(ratings.get("defender")! > 0);
  assert.ok(ratings.get("passer")! < 0);
  assert.equal(ratings.get("sent-off"), -.7);
});

test("ratings reward recorded contributions and penalize mistakes", () => {
  const base = { minute: 12, clubId: "home", description: "" };
  const events: MatchEvent[] = [
    { ...base, id: "p", type: "pass", playerId: "a", passOutcome: "completed" },
    { ...base, id: "g", type: "goal", playerId: "b", assistPlayerId: "a" },
    { ...base, id: "f", type: "foul", playerId: "c" },
    { ...base, id: "y", type: "yellow-card", playerId: "c" },
  ];
  const changes = getMatchRatingChanges(events);
  assert.ok(changes.get("a")! > .35);
  assert.equal(changes.get("b"), .75);
  assert.ok(changes.get("c")! < -.3);
  const start: PlaybackStart = { minute: 10, homeGoals: 0, awayGoals: 0, events: [], stats: {
    home: { shots: 0, shotsOnTarget: 0, possession: 50, corners: 0, expectedGoals: 0 },
    away: { shots: 0, shotsOnTarget: 0, possession: 50, corners: 0, expectedGoals: 0 },
  }, playerRatings: { a: 6.2, b: 6.2 } };
  const players = [{ id: "a", rating: 6.6 }, { id: "b", rating: 7 }];
  assert.equal(projectLivePlayerRatings(players, start, .5, events.slice(0, 1))[1].rating, 6.2);
  assert.equal(projectLivePlayerRatings(players, start, .8, events)[1].rating, 7);
});
