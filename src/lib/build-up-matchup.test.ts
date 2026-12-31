import test from "node:test";
import assert from "node:assert/strict";
import { buildUpMatchup } from "./build-up-matchup";

const base = { attacking: "Patient build-up" as const, defending: "High press" as const, ownThird: true,
  pressureDistance: 3, laneDistance: 2, passDistance: 9, passerQuality: 55, receiverSupport: 1, defensiveLine: 70 };

test("a reachable press disrupts short exits, with quality and support mitigating risk", () => {
  const pressured = buildUpMatchup(base);
  const free = buildUpMatchup({ ...base, pressureDistance: 30, laneDistance: 30 });
  const supported = buildUpMatchup({ ...base, passerQuality: 90, receiverSupport: 3 });
  assert.ok(pressured.interceptionMultiplier > free.interceptionMultiplier);
  assert.ok(pressured.executionRisk > supported.executionRisk);
  assert.equal(buildUpMatchup({ ...base, ownThird: false }).interceptionMultiplier, 1);
  assert.equal(buildUpMatchup({ ...base, defending: "Low block" }).executionRisk, 0);
});

test("a direct exit can bypass the press but an isolated outlet carries risk", () => {
  const direct = buildUpMatchup({ ...base, attacking: "Direct play", passDistance: 40, receiverSupport: 0 });
  const short = buildUpMatchup(base);
  assert.ok(direct.interceptionMultiplier < short.interceptionMultiplier);
  assert.ok(direct.outletRisk > 0);
  assert.equal(buildUpMatchup({ ...base, attacking: "Direct play", passDistance: 40, receiverSupport: 3 }).outletRisk, 0);
});

test("playing through a press carries execution risk under close pressure", () => {
  const pressured = buildUpMatchup({ ...base, attacking: "Play through the press" });
  const free = buildUpMatchup({ ...base, attacking: "Play through the press", pressureDistance: 30, laneDistance: 30 });
  const technical = buildUpMatchup({ ...base, attacking: "Play through the press", passerQuality: 95, receiverSupport: 3 });
  assert.ok(pressured.executionRisk > free.executionRisk);
  assert.ok(pressured.executionRisk > technical.executionRisk);
  assert.ok(pressured.interceptionMultiplier > free.interceptionMultiplier);
});
