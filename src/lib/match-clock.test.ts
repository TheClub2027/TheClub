import test from "node:test";
import assert from "node:assert/strict";
import { advanceManagedMatch, createCareer, startManagedMatch } from "./game";

test("custom live steps stop at half-time and single-minute steps remain valid", () => {
  let career = startManagedMatch(createCareer("Clock QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 19402);
  assert.equal(Object.keys(career.activeMatch?.startingTacticsByClub ?? {}).length, 2);
  career = advanceManagedMatch(career, 14);
  career = advanceManagedMatch(career, 14);
  career = advanceManagedMatch(career, 14);
  assert.equal(career.activeMatch?.minute, 42);
  career = advanceManagedMatch(career, 15);
  assert.equal(career.activeMatch?.minute, 45);
  assert.equal(career.activeMatch?.events.filter(event => event.type === "half-time").length, 1);
  career = advanceManagedMatch(career, 1);
  assert.equal(career.activeMatch?.minute, 46);
  const actions = career.activeMatch?.playSequence ?? [];
  assert.ok(actions.length > 0);
  assert.ok(actions.every(action => action.minute >= 45 && action.minute <= 46));
  assert.equal(new Set(actions.map(action => action.id)).size, actions.length);
  assert.equal(career.activeMatch?.events.filter(event => event.type === "half-time").length, 1);
  assert.ok(Number.isFinite(career.activeMatch?.stats.home.possession));
  const events = career.activeMatch?.events ?? [];
  for (const action of actions) {
    const event = events.find(item => item.id === action.id);
    if (event) {
      const possibleCoordinates = [action.y, action.targetY].map(y => y * 100 / 64);
      assert.ok(possibleCoordinates.some(y => Math.abs((event.y ?? 50) - y) <= 0.5),
        `${action.type} uses percentage coordinates in the event archive`);
    }
  }
});
