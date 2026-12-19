import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, generateInternationalFixtures, simulateInternationalWindow } from "./game";
import { competitionDisplayName, competitionTrophyVariant, nationalTournamentName } from "./competition-names";

test("competition names retain stable internal identifiers", () => {
  assert.equal(competitionDisplayName("National Challenge Cup"), "The Club Challenge Cup");
  assert.equal(competitionDisplayName("Spain National Cup"), "The Club Spain Challenge Cup");
  assert.equal(nationalTournamentName("Africa"), "The Club African Nations Cup");
  assert.equal(competitionDisplayName("Spain Premier Division"), "The Club Spain Premier Division");
  assert.equal(competitionDisplayName("The Club Spain Premier Division"), "The Club Spain Premier Division");
  assert.deepEqual(competitionTrophyVariant("FA Cup"), competitionTrophyVariant("The Club Challenge Cup"));
});

test("international seasons schedule continental and world knockout cups", () => {
  const base = createCareer("Tournament QA", "WPR");
  for (const season of [2, 4]) {
    const career = { ...base, season, internationalFixtures: generateInternationalFixtures(season) };
    const groups = career.internationalFixtures.filter(f => f.competitionStage === "Group");
    const lastDate = groups.map(f => f.date).sort().at(-1)!;
    for (const fixture of groups) {
      if (fixture.date < lastDate) Object.assign(fixture, { played: true, homeGoals: 1, awayGoals: 0 });
    }
    const result = simulateInternationalWindow(career, lastDate);
    const cup = result.internationalFixtures!.filter(f => f.competition === (season === 4 ? "The Club World Nations Cup" : "The Club Continental Nations Cup"));
    assert.ok(cup.length >= (season === 4 ? 8 : 4));
    assert.ok(cup.every(f => f.homeCountry !== f.awayCountry && !f.played));
    const quarterDate = cup[0].date;
    const advanced = simulateInternationalWindow(result, quarterDate);
    assert.ok(advanced.internationalFixtures!.some(f => f.competition === cup[0].competition && f.competitionStage === "Semi-final" || season === 4 && f.competitionStage === "Quarter-final"));
  }
});

test("generic and international competition labels have stable public branding", () => {
  for (const [original, expected] of [
    ["Premier Division", "The Club Premier Division"],
    ["Second Division", "The Club Second Division"],
    ["Spain Second Division", "The Club Spain Second Division"],
    ["Regional Division One", "The Club Regional Division One"],
    ["Northern Counties Division", "The Club Northern Counties Division"],
    ["Portugal National Cup", "The Club Portugal Challenge Cup"],
    ["National Play-offs", "The Club National Play-offs"],
  ]) {
    assert.equal(competitionDisplayName(original), expected);
    assert.equal(competitionDisplayName(expected), expected);
  }
});
