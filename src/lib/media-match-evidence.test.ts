import test from "node:test";
import assert from "node:assert/strict";
import { youthMatchMinutes } from "./media-match-evidence";
import { reviewMediaCommitment } from "./media-personalities";
import type { Fixture } from "./game";

test("youth pledges use match-date ages, substitutions and dismissals", () => {
  const fixture = { season: 1, date: "2026-08-10", homeClubId: "a", awayClubId: "b",
    homePlayerIds: ["starter", "sub", "older", "starter"], events: [
      { type: "substitution", clubId: "a", playerId: "sub", playerOffId: "starter", minute: 60 },
      { type: "red-card", clubId: "a", playerId: "sub", minute: 75 },
    ] } as unknown as Fixture;
  const players = new Map([
    ["starter", { age: 22, dateOfBirth: "2004-11-01" }],
    ["sub", { age: 20, dateOfBirth: "2006-01-01" }],
    ["older", { age: 22, dateOfBirth: "2004-05-01" }],
  ]);
  assert.equal(youthMatchMinutes(fixture, "a", players, 3), 75);
  assert.equal(youthMatchMinutes(fixture, "b", players, 3), undefined);
  players.delete("sub");
  assert.equal(youthMatchMinutes(fixture, "a", players, 3), undefined);
});

test("pledges use the earliest three eligible matches even when archives are unordered", () => {
  const matches = [4, 2, 1, 3].map(day => ({ date: `2026-08-0${day}`, possession: day === 4 ? 10 : 60 }));
  assert.deepEqual(reviewMediaCommitment({ id: "p", topic: "possession", date: "2026-07-31" }, matches),
    { delivered: true, value: 60, count: 3 });
});
