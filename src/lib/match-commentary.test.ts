import test from "node:test";
import assert from "node:assert/strict";
import { buildMatchCommentary, getCommentaryScores, getLatestCommentaryEvent } from "./match-commentary";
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
