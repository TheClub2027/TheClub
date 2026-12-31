import assert from "node:assert/strict";
import test from "node:test";
import { positionMatchEvidence } from "./position-match-evidence";
import type { MatchEvent } from "./game";

test("keeper saves include parries and exclude shots off target", () => {
  const events: MatchEvent[] = ["saved", "rebound", "goal", "missed", "deflected", "blocked"].map((shotOutcome, i) => ({
    id: String(i), minute: i + 1, clubId: "opposition", type: "shot", goalkeeperId: "keeper",
    shotOutcome: shotOutcome as MatchEvent["shotOutcome"], expectedGoals: .2, description: ""
  }));
  const rows = new Map(positionMatchEvidence(events, "keeper", "GK"));
  assert.equal(rows.get("Shots faced"), 3);
  assert.equal(rows.get("Saves"), 2);
  assert.equal(rows.get("Goals conceded"), 1);
  assert.equal(rows.get("Save percentage"), "67%");
});
