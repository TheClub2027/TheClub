import assert from "node:assert/strict";
import test from "node:test";
import { advanceManagedMatch, createCareer, getLiveMatchSubstitutionOptions, getLiveNormalSubstitutionWindow, makeLiveTacticalSubstitution, normalizeCareer, recordManagedMatchIncident, startManagedMatch, type Career, type MatchEvent } from "./game";

function careerAt(minute: number, minutes: number[]): Career {
  const substitutions = minutes.map((value, index) => ({ minute: value, playerOffId: `off${index}`, playerOnId: `on${index}` }));
  return { activeMatch: { minute, plan: { substitutions }, executedSubstitutions: substitutions } } as unknown as Career;
}

test("a saved managed incident must be resolved before play can continue", () => {
  const career = startManagedMatch(createCareer("Incident save QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 827351, true);
  assert.ok(career.activeMatch);
  const incident: MatchEvent = { id: "test-injury", minute: 12, type: "injury", clubId: career.clubId, description: "A player is injured." };
  career.activeMatch.events.push(incident);
  const stopped = recordManagedMatchIncident(career, incident);
  const loaded = normalizeCareer(JSON.parse(JSON.stringify(stopped)));
  assert.equal(loaded.activeMatch?.pendingIncident?.id, incident.id);
  assert.equal(advanceManagedMatch(loaded, 5), loaded);
  const resumed = recordManagedMatchIncident(loaded, null);
  assert.equal(resumed.activeMatch?.pendingIncident, null);
  assert.notEqual(advanceManagedMatch(resumed, 5), resumed);
  assert.equal(recordManagedMatchIncident(career, { ...incident, clubId: "other" }), career);
});

test("normal substitutions share windows and half-time remains available", () => {
  assert.equal(getLiveNormalSubstitutionWindow(careerAt(75, [50, 60, 70])).allowed, false);
  assert.equal(getLiveNormalSubstitutionWindow(careerAt(70, [50, 60, 70])).allowed, true);
  assert.equal(getLiveNormalSubstitutionWindow(careerAt(45, [30, 35, 40])).allowed, true);
  assert.equal(getLiveNormalSubstitutionWindow(careerAt(45, [20, 25, 30, 35, 40])).allowed, false);
  assert.equal(getLiveNormalSubstitutionWindow(careerAt(0, [])).allowed, false);
});

test("live changes allow different outfield positions and prevent re-entry", () => {
  const career = createCareer("Live substitution QA", "WPR");
  const started = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 827351, true);
  assert.ok(started.activeMatch);
  started.activeMatch.minute = 50;
  const options = getLiveMatchSubstitutionOptions(started);
  const off = options.starting.find(player => player.position === "DEF");
  const on = options.bench.find(player => player.position === "MID");
  assert.ok(off && on);
  const changed = makeLiveTacticalSubstitution(started, off.id, on.id);
  assert.notEqual(changed, started);
  assert.equal(changed.activeMatch?.executedSubstitutions.at(-1)?.playerOnId, on.id);
  assert.equal(makeLiveTacticalSubstitution(changed, on.id, off.id), changed);
});
