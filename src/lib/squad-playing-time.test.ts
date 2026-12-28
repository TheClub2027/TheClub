import test from "node:test";
import assert from "node:assert/strict";
import { reviewPlayingTime, reviewSquadPlayingTime } from "./squad-playing-time";
import type { Fixture } from "./game";

function fixture(n: number, started: boolean, eligible = true, events: unknown[] = []): Fixture {
  return { id: String(n), season: 1, round: n, date: `2026-08-${String(n).padStart(2, "0")}`,
    homeClubId: "a", awayClubId: "b", played: true, homeGoals: 0, awayGoals: 0,
    homeStartingPlayerIds: started ? ["p"] : ["q"],
    ...(eligible ? { selectionEligiblePlayerIdsByClub: { a: ["p", "q"] } } : {}),
    events: events as Fixture["events"] };
}

test("substitute minutes count and unavailable or legacy matches do not count against a player", () => {
  const matches = [fixture(1, true), fixture(2, true),
    fixture(3, false, true, [{ type: "substitution", clubId: "a", playerId: "p", minute: 60 }]),
    fixture(4, false, false), fixture(5, false)];
  const result = reviewPlayingTime({ id: "p", contractRole: "Important" }, "a", matches);
  assert.deepEqual([result.matches, result.starts, result.substituteAppearances, result.minutes], [4, 2, 1, 210]);
  assert.equal(result.status, "Below expectation");
  assert.equal(reviewPlayingTime({ id: "p", contractRole: "Star" }, "a", matches, "2026-08-04").status, "Insufficient evidence");
});

test("reviews use only six latest opportunities and account for early exits", () => {
  const matches = Array.from({ length: 8 }, (_, i) => fixture(i + 1, true));
  matches[7].events = [{ type: "red-card", clubId: "a", playerId: "p", minute: 30 } as NonNullable<Fixture["events"]>[number]];
  const result = reviewPlayingTime({ id: "p", contractRole: "Star" }, "a", matches);
  assert.equal(result.matches, 6);
  assert.equal(result.minutes, 480);
  assert.equal(result.status, "On track");
  assert.equal(reviewPlayingTime({ id: "p" }, "b", matches).matches, 0);
});

test("squad reviews share evidence while respecting individual role dates and substitute dismissals", () => {
  const first = fixture(1, true);
  const second = fixture(2, false, true, [
    { type: "substitution", clubId: "a", playerId: "p", playerOffId: "q", minute: 55 },
    { type: "red-card", clubId: "a", playerId: "p", minute: 72 },
  ]);
  const third = fixture(3, true);
  const away = { ...third, homeClubId: "b", awayClubId: "a", homeStartingPlayerIds: [], awayStartingPlayerIds: ["q"] };
  const reviews = reviewSquadPlayingTime([{ id: "p", contractRole: "Star" }, { id: "q", contractRole: "Rotation" }], "a",
    [first, second, away], new Map([["q", "2026-08-02"]]));
  assert.deepEqual([reviews.get("p")?.matches, reviews.get("p")?.minutes, reviews.get("p")?.substituteAppearances], [3, 107, 1]);
  assert.deepEqual([reviews.get("q")?.matches, reviews.get("q")?.minutes, reviews.get("q")?.status], [2, 145, "Insufficient evidence"]);
  assert.equal(reviews.get("p")?.status, "Below expectation");
});

test("older match events are not inspected after the review window is filled", () => {
  const matches = Array.from({ length: 8 }, (_, i) => fixture(i + 1, true));
  Object.defineProperty(matches[0], "events", { get() { throw new Error("Old events should not be read"); } });
  assert.equal(reviewPlayingTime({ id: "p" }, "a", matches).matches, 6);
});
