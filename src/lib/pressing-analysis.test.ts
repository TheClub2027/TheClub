import test from "node:test";
import assert from "node:assert/strict";
import { getPressingAnalysis } from "./match-analysis";
import { createCareer, startManagedMatch, advanceManagedMatch, getCareerFixture, type MatchEvent } from "./game";

test("pressing analysis credits defenders and rotates ends", () => {
  const incident: MatchEvent = { id: "a", minute: 10, type: "pass", clubId: "away", description: "", defensiveContest: { clubId: "home", playerId: "p", kind: "press", won: false, x: 80, y: 30 } };
  const events = [incident, { ...incident, id: "b", minute: 65, defensiveContest: { ...incident.defensiveContest!, kind: "interception" as const, won: true, x: 20 } }];
  const result = getPressingAnalysis(events, "home", true);
  assert.equal(result.attempts, 2);
  assert.equal(result.success, 50);
  assert.deepEqual(result.zones[2], { attempts: 2, wins: 1 });
  assert.equal(result.players[0].interceptions, 1);
  assert.equal(getPressingAnalysis(events, "away", false).success, null);
});

test("live engine records defensive contests for the defending club", () => {
  const career = advanceManagedMatch(startManagedMatch(createCareer("Press analysis QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 7182), 15);
  const match = career.activeMatch!;
  const fixture = getCareerFixture(career, match.fixtureId)!;
  const contests = match.events.filter(event => event.defensiveContest);
  assert.ok(contests.length > 0);
  assert.ok(contests.every(event => event.defensiveContest!.clubId !== event.clubId));
  const home = getPressingAnalysis(match.events, fixture.homeClubId, true);
  const away = getPressingAnalysis(match.events, fixture.awayClubId, false);
  assert.equal(home.attempts + away.attempts, contests.length);
});
