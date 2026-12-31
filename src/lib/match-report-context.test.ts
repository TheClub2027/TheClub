import test from "node:test";
import assert from "node:assert/strict";
import { competitionReportContext, ordinalPosition } from "./match-report-context";

const tie = { competition: "national-cup", competitionName: "National Challenge Cup", homeClubId: "a", awayClubId: "b", homeGoals: 1, awayGoals: 1 };

test("league positions use correct ordinal suffixes", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 23].map(ordinalPosition),
    ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd"]);
});

test("cup reports distinguish shootout winners, first legs and league phases", () => {
  const decided = { ...tie, winnerClubId: "b", homePenalties: 3, awayPenalties: 4 };
  assert.match(competitionReportContext(decided, "b")!.detail, /advances.*3–4/);
  assert.match(competitionReportContext(decided, "a")!.detail, /eliminated/);
  assert.match(competitionReportContext({ ...tie, competitionLeg: 1 }, "a")!.detail, /return leg/);
  assert.match(competitionReportContext({ ...tie, competition: "continental-cup", competitionPhase: "league" }, "a")!.detail, /standings/);
  assert.equal(competitionReportContext({ ...tie, competition: "league" }, "a"), null);
});
