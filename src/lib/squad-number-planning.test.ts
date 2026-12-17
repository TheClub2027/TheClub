import test from "node:test";
import assert from "node:assert/strict";
import { canChangeSquadNumbers, confirmSquadNumbers, createCareer, getSquadNumbers, setSquadNumber } from "./game";

test("season numbers swap safely and lock after the first league match", () => {
  const career = createCareer("Numbers QA", "WPR");
  const [first, second] = career.lineup;
  const numbers = getSquadNumbers(career);
  assert.ok(canChangeSquadNumbers(career));
  const swapped = setSquadNumber(career, first, numbers[second]);
  assert.equal(getSquadNumbers(swapped)[first], numbers[second]);
  assert.equal(getSquadNumbers(swapped)[second], numbers[first]);
  assert.equal(getSquadNumbers(career)[first], numbers[first]);
  const confirmed = confirmSquadNumbers(swapped);
  assert.equal(confirmed.confirmedSquadNumbersSeason, career.season);
  assert.equal(setSquadNumber(confirmed, first, numbers[first]).confirmedSquadNumbersSeason, undefined);
  const fixture = career.fixtures.find(f => f.homeClubId === career.clubId || f.awayClubId === career.clubId)!;
  const friendly = { ...confirmed, fixtures: [{ ...fixture, season: career.season, competition: "friendly" as const, played: true }] };
  assert.ok(canChangeSquadNumbers(friendly));
  const league = { ...confirmed, fixtures: [{ ...fixture, season: career.season, competition: "league" as const, played: true }] };
  assert.equal(canChangeSquadNumbers(league), false);
  assert.equal(setSquadNumber(league, first, numbers[first]), league);
});
