import test from "node:test";
import assert from "node:assert/strict";
import { substitutionAllowance } from "./concussion-substitutions";
import type { MatchEvent, MatchdaySubstitution } from "./game";

const event = (clubId: string, substitutionKind: "concussion" | "additional"): MatchEvent => ({
  id: clubId + substitutionKind, minute: 60, type: "substitution", clubId,
  substitutionKind, description: "Replacement",
});
const changes = (count: number): MatchdaySubstitution[] => Array.from({ length: count }, (_, i) => ({
  minute: 45, playerOffId: "off" + i, playerOnId: "on" + i,
}));

test("concussion replacements do not consume normal substitutions", () => {
  const result = substitutionAllowance("home", [event("home", "concussion")], changes(6));
  assert.equal(result.normalRemaining, 0);
  assert.equal(result.concussionAvailable, false);
  assert.equal(result.additionalAvailable, false);
});

test("opposition concussion grants one separate additional replacement", () => {
  const events = [event("away", "concussion")];
  assert.equal(substitutionAllowance("home", events, changes(5)).additionalAvailable, true);
  events.push(event("home", "additional"));
  const result = substitutionAllowance("home", events, changes(6));
  assert.equal(result.additionalAvailable, false);
  assert.equal(result.normalRemaining, 0);
  assert.equal(result.concussionAvailable, true);
});
