import test from "node:test";
import assert from "node:assert/strict";
import { buildMatchCommentary, getCommentaryScores, getGoalDetail, getLatestCommentaryEvent, orderCommentaryEvents } from "./match-commentary";
import type { MatchEvent } from "./game";

test("penalty and shot commentary describes the recorded outcome", () => {
  const events: MatchEvent[] = [
    { id: "s", minute: 10, type: "shot", clubId: "home", playerName: "Jones", shotOutcome: "rebound", description: "Old text" },
    { id: "g", minute: 20, type: "goal", clubId: "home", playerName: "Smith", isPenalty: true, description: "Goal" },
  ];
  const text = buildMatchCommentary(events, () => "Town");
  assert.match(text.get("s")!, /parries it back into play/);
  assert.match(text.get("g")!, /Smith converts the penalty/);
  assert.doesNotMatch(text.get("g")!, /final pass/);
});

test("commentary uses recorded scorers, assists and club names", () => {
  const events: MatchEvent[] = [{ id: "g", minute: 18, type: "goal", clubId: "home",
    playerName: "Jones", assistPlayerName: "Smith", description: "Goal!" }];
  const text = buildMatchCommentary(events, id => id === "home" ? "Town" : "Away").get("g");
  assert.match(text!, /GOAL for Town/);
  assert.match(text!, /Jones/);
  assert.match(text!, /Smith/);
  assert.equal(events[0].description, "Goal!");
});

test("commentary scores follow recorded goals without counting shots", () => {
  const events: MatchEvent[] = [
    { id: "s", minute: 4, type: "shot", clubId: "home", shotOutcome: "goal", description: "" },
    { id: "g", minute: 4, type: "goal", clubId: "home", description: "" },
    { id: "a", minute: 12, type: "goal", clubId: "away", description: "" },
    { id: "h", minute: 20, type: "goal", clubId: "home", description: "" },
  ];
  const scores = getCommentaryScores(events, "home", "away");
  assert.deepEqual(scores.get("s"), { home: 0, away: 0 });
  assert.deepEqual(scores.get("g"), { home: 1, away: 0 });
  assert.deepEqual(scores.get("h"), { home: 2, away: 1 });
});

test("broadcast headline follows the latest incident independently of the feed filter", () => {
  const events: MatchEvent[] = [
    { id: "g", minute: 12, type: "goal", clubId: "home", description: "Goal" },
    { id: "c", minute: 15, type: "corner", clubId: "away", description: "Corner" },
    { id: "p", minute: 16, type: "pass", clubId: "away", description: "Pass" },
  ];
  assert.equal(getLatestCommentaryEvent(events)?.id, "c");
  assert.equal(getLatestCommentaryEvent([]), undefined);
  assert.equal(getLatestCommentaryEvent(events.slice(2))?.id, "p");
});

test("linked incidents appear in causal order before the interval without mutating the archive", () => {
  const events: MatchEvent[] = [
    { id: "goal", minute: 45, type: "goal", clubId: "home", shotActionId: "shot", description: "Goal" },
    { id: "interval", minute: 45, type: "half-time", clubId: null, description: "Half-time" },
    { id: "shot", minute: 45, type: "shot", clubId: "home", sourceEventId: "foul", description: "Shot" },
    { id: "card", minute: 45, type: "yellow-card", clubId: "away", sourceEventId: "foul", description: "Booking" },
    { id: "foul", minute: 45, type: "foul", clubId: "away", description: "Foul" },
    { id: "earlier", minute: 44, type: "pass", clubId: "home", description: "Pass" },
    { id: "change", minute: 45, type: "tactical-change", clubId: "home", description: "Interval instruction" },
  ];
  const original = events.map(event => event.id);
  const ordered = orderCommentaryEvents(events);
  const ids = ordered.map(event => event.id);
  assert.equal(ids[0], "earlier");
  assert.equal(ids.at(-1), "change");
  assert.ok(ids.indexOf("goal") < ids.indexOf("interval"));
  assert.ok(ids.indexOf("interval") < ids.indexOf("change"));
  assert.ok(ids.indexOf("foul") < ids.indexOf("shot"));
  assert.ok(ids.indexOf("shot") < ids.indexOf("goal"));
  assert.ok(ids.indexOf("foul") < ids.indexOf("card"));
  assert.deepEqual(events.map(event => event.id), original);
  assert.deepEqual(getCommentaryScores(ordered, "home", "away").get("goal"), { home: 1, away: 0 });
});

test("malformed circular links in legacy saves still show every incident", () => {
  const events: MatchEvent[] = [
    { id: "a", minute: 10, type: "pass", clubId: "home", sourceActionId: "b", description: "" },
    { id: "b", minute: 10, type: "carry", clubId: "home", sourceActionId: "a", description: "" },
  ];
  assert.deepEqual(orderCommentaryEvents(events).map(event => event.id), ["a", "b"]);
});

test("goal detail uses the linked shot and rejects unrelated or invalid evidence", () => {
  const goal: MatchEvent = { id: "g", minute: 10, type: "goal", clubId: "home", shotActionId: "s", assistPlayerName: "Jones", description: "" };
  const shot: MatchEvent = { id: "s", minute: 10, type: "shot", clubId: "home", expectedGoals: .76, isPenalty: true, description: "" };
  assert.deepEqual(getGoalDetail(goal, [shot, goal]), { assist: "Jones", penalty: true, xg: .76 });
  assert.deepEqual(getGoalDetail(goal, [{ ...shot, clubId: "away" }]), { assist: "Jones", penalty: false, xg: null });
  assert.equal(getGoalDetail(goal, [{ ...shot, expectedGoals: NaN }])?.xg, null);
  assert.equal(getGoalDetail(shot, [shot]), null);
});
