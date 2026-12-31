import test from "node:test";
import assert from "node:assert/strict";
import { highPressShare, recordTacticalTimeline, dominantTacticalSnapshot } from "./tactical-timeline";
import { reviewMediaCommitment } from "./media-personalities";
import type { MatchTacticalSnapshot } from "./game";

const plan: MatchTacticalSnapshot = { style: "Possession", formation: "4-3-3", mentality: "Balanced",
  tacticalPhasePlan: { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" } };
const press: MatchTacticalSnapshot = { ...plan, tacticalPhasePlan: { ...plan.tacticalPhasePlan!, offBall: "High press" } };

test("dominant plan counts repeated periods and ignores changes beyond full time", () => {
  const timeline = [{ minute: 0, snapshot: plan }, { minute: 30, snapshot: press },
    { minute: 60, snapshot: plan }, { minute: 95, snapshot: press }];
  assert.deepEqual(dominantTacticalSnapshot(timeline), plan);
  assert.deepEqual(dominantTacticalSnapshot(timeline, 50), plan);
  assert.deepEqual(dominantTacticalSnapshot([{ minute: 0, snapshot: plan }, { minute: 20, snapshot: press }], 50), press);
  assert.equal(dominantTacticalSnapshot(timeline.slice(1)), undefined);
  assert.equal(dominantTacticalSnapshot([{ minute: 0, snapshot: plan }, { minute: 0, snapshot: press }]), undefined);
});

test("pressing evidence reflects touchline changes and does not count future minutes", () => {
  let timeline = recordTacticalTimeline(undefined, 0, plan);
  timeline = recordTacticalTimeline(timeline, 60, press);
  timeline = recordTacticalTimeline(timeline, 80, plan);
  assert.equal(highPressShare(timeline), 20/90);
  assert.equal(highPressShare(timeline, 70), 10/70);
  assert.equal(highPressShare(timeline.slice(1)), undefined);
  const sample = [1,2,3].map(i => ({ date: `2026-08-0${i+1}`, possession: 50, offBall: "High press", highPressShare: 20/90 }));
  assert.equal(reviewMediaCommitment({ id: "p", topic: "pressing", date: "2026-08-01" }, sample)?.delivered, false);
  assert.equal(reviewMediaCommitment({ id: "p", topic: "pressing", date: "2026-08-01" }, sample.map(m => ({ ...m, highPressShare: .8 })))?.delivered, true);
});
