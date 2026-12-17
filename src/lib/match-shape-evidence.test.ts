import test from "node:test";
import assert from "node:assert/strict";
import { measureMatchShape } from "./match-shape-evidence";
import { getShapeAnalysis } from "./match-analysis";
import { createCareer, startManagedMatch, advanceManagedMatch } from "./game";

test("shape measurements use attacking direction and exclude the goalkeeper", () => {
  const points = [{ x: 8, y: 32, position: "GK" as const }, { x: 25, y: 10, position: "DEF" as const },
    { x: 35, y: 50, position: "DEF" as const }, { x: 70, y: 32, position: "FWD" as const }];
  const shape = measureMatchShape("home", "Out of possession", points, true)!;
  const mirror = measureMatchShape("home", "Out of possession", points.map(p => ({ ...p, x: 100 - p.x })), false)!;
  assert.deepEqual(shape, mirror);
  assert.equal(shape.players, 3);
  assert.equal(shape.lineHeight, 31.5);
  assert.equal(measureMatchShape("home", "In possession", points.slice(0, 1), true), null);
});

test("live play records both teams' shapes without inventing legacy samples", () => {
  const career = advanceManagedMatch(startManagedMatch(createCareer("Shape evidence QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 7182), 15);
  const events = career.activeMatch!.events;
  const clubs = new Set(events.flatMap(e => e.shapeEvidence?.map(s => s.clubId) ?? []));
  assert.equal(clubs.size, 2);
  for (const club of clubs) assert.ok(getShapeAnalysis(events, club).every(s => s.samples > 0 && s.width !== null));
  assert.ok(getShapeAnalysis([], "unknown").every(s => s.samples === 0 && s.width === null));
});
