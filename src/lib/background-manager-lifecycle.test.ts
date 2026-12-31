import test from "node:test";
import assert from "node:assert/strict";
import { beginNextSeason, createCareer, getSeasonWeekCount, getWorldwideManagerPressure, normalizeCareer } from "./game";
import { WORLD_COUNTRIES } from "./world-leagues";

test("background boards review a completed season and retain appointments after loading", () => {
  const career = createCareer("World Board QA", "PLY");
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  const assessments = Object.entries(next.backgroundManagerAssessments ?? {});
  assert.ok(assessments.length > 1000);
  assert.ok(assessments.every(([, a]) => a.reviewedSeason === career.season && a.pressure >= 0 && a.pressure <= 100));
  const changes = (next.managerHistory ?? []).filter(h => h.id.startsWith("background-manager-"));
  assert.ok(changes.length > 0);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)));
  const pressure = new Map(getWorldwideManagerPressure(restored).map(c => [c.id, c]));
  for (const change of changes) {
    assert.equal(restored.staffChanges?.[change.incomingManagerId], change.clubId);
    assert.equal(pressure.get(change.clubId)?.managerName, change.incomingManagerName);
    assert.equal(restored.backgroundManagerAssessments?.[change.clubId].managerId, change.incomingManagerId);
  }
  assert.ok(WORLD_COUNTRIES.some(c => c.country === "Spain"));
});
