import test from "node:test";
import assert from "node:assert/strict";
import { activateCompetitionRules, competitionDefinition, stageCompetitionRule } from "./competition-rules";
import { generateCareerFixtures, getSeasonWeekCount } from "./game";

const clubs = Array.from({ length: 4 }, (_, index) => ({ id: `club-${index}`, leagueId: "premier" }));

test("competition edits stage and activate for next season", () => {
  const world = { clubs };
  const staged = stageCompetitionRule(world, "premier", { name: "Regional Crown", legs: 1 });
  assert.equal(competitionDefinition(staged, "premier").name, "The Club Premier Division");
  const active = activateCompetitionRules(staged);
  assert.equal(competitionDefinition(active, "premier").rounds, 3);
  assert.equal(generateCareerFixtures(2, clubs, active.competitionRules).length, 6);
  assert.equal(staged.competitionRules, undefined);
});
test("double round robin produces home and away fixtures", () => {
  const active = activateCompetitionRules(stageCompetitionRule({ clubs }, "premier", { name: "Regional Crown", legs: 2 }));
  const fixtures = generateCareerFixtures(1, clubs, active.competitionRules);
  assert.equal(fixtures.length, 12);
  assert.equal(new Set(fixtures.map((f) => f.homeClubId + "-" + f.awayClubId)).size, 12);
  assert.equal(getSeasonWeekCount(active), 6);
});
test("invalid edits are rejected", () => {
  assert.throws(() => stageCompetitionRule({ clubs }, "premier", { name: "X", legs: 2 }));
  assert.throws(() => stageCompetitionRule({ clubs: clubs.slice(1) }, "premier", { name: "Valid", legs: 2 }));
  assert.throws(() => stageCompetitionRule({ clubs }, "premier", { name: "Valid", legs: 3 as 2 }));
});
