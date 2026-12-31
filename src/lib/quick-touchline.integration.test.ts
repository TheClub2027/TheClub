import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, playMatchday, tacticalPhasePlanForStyle } from "./game";

test("quick world fixtures record late AI decisions and keep goals in their simulated periods", () => {
  const career = createCareer("Quick touchline review", "WPR");
  for (const club of career.clubs) {
    const manager = club.staff?.find(person => person.role === "First-Team Manager");
    if (manager) manager.ability = 85;
    if (club.aiTactics) {
      club.aiTactics.style = "Possession";
      club.aiTactics.tacticalPhasePlan = { ...tacticalPhasePlanForStyle("Possession") };
    }
  }
  const next = playMatchday(career, 815041);
  const fixtures = next.fixtures.filter(f => f.played && f.round === career.round
    && f.homeClubId !== career.clubId && f.awayClubId !== career.clubId);
  assert.ok(fixtures.length > 0);
  const changes = fixtures.flatMap(f => (f.events ?? []).filter(e => e.type === "tactical-change" && [60, 75].includes(e.minute)));
  assert.ok(changes.length > 0, "AI managers make late changes in quick fixtures");
  for (const fixture of fixtures) {
    const goals = (fixture.events ?? []).filter(e => e.type === "goal");
    assert.equal(goals.filter(e => e.clubId === fixture.homeClubId).length, fixture.homeGoals);
    assert.equal(goals.filter(e => e.clubId === fixture.awayClubId).length, fixture.awayGoals);
    for (const event of (fixture.events ?? []).filter(e => e.type === "tactical-change" && [60, 75].includes(e.minute))) {
      assert.ok(fixture.tacticalTimelineByClub?.[event.clubId!]?.some(entry => entry.minute === event.minute));
    }
    assert.equal(fixture.stats!.home.possession + fixture.stats!.away.possession, 100);
  }
});
