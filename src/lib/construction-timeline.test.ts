import test from "node:test";
import assert from "node:assert/strict";
import { getConstructionTimeline } from "./construction-timeline";
import type { Stadium } from "./game";

test("construction milestones are estimates only for known project durations", () => {
  const project: NonNullable<Stadium["project"]> = { name: "Stand", weeksLeft: 8, cost: 100, upgrades: {} };
  assert.equal(getConstructionTimeline(project), null);
  assert.equal(getConstructionTimeline(project, 4), null);
  assert.deepEqual(getConstructionTimeline(project, 8)?.map(p => p.status), ["In progress", "Upcoming", "Upcoming"]);
  assert.equal(getConstructionTimeline({ ...project, weeksLeft: 1 }, 8)?.at(-1)?.status, "In progress");
});
