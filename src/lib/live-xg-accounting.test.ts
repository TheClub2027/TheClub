import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, startManagedMatch, advanceManagedMatch } from "./game";

test("live xG accumulates recorded chances without rounding each playback step", () => {
  let career = startManagedMatch(createCareer("Chance accounting", "WPR"),
    { substitutions: [], secondHalfDirective: "Balanced" }, 7821, true);
  for (let step = 0; step < 4; step++) {
    career = advanceManagedMatch(career, 5, true);
    const live = career.activeMatch!;
    const fixture = career.fixtures.find(f => f.id === live.fixtureId)!;
    for (const [side, clubId] of [["home", fixture.homeClubId], ["away", fixture.awayClubId]] as const) {
      const xg = live.events.filter(e => e.type === "shot" && e.clubId === clubId)
        .reduce((total, event) => total + (event.expectedGoals ?? 0), 0);
      assert.ok(Math.abs(live.expectedGoalsRaw![side] - xg) < 1e-8);
      assert.equal(live.stats[side].expectedGoals, Math.round(xg * 10) / 10);
    }
  }
});
