import test from "node:test";
import assert from "node:assert/strict";
import { appendOutcome, reviewOutcomes } from "./decision-outcomes";

test("stadium decisions wait for their own project and review actual changed metrics", () => {
  const baseline = { balance: 5000000, boardTrust: 70, supporterConfidence: 60, stadiumCapacity: 12000,
    stadiumMetrics: { capacity: 12000, medicalCentreLevel: 0 } };
  const records = appendOutcome([], { clubId: "c", date: "2026-07-01", kind: "Facility investment",
    subject: "Medical centre", immediate: "Commissioned", baseline, projectId: "p1",
    projectName: "Medical centre", projectTargets: ["medicalCentreLevel"] });
  const evidence = { ...baseline, activeProjectId: "p1", stadiumMetrics: baseline.stadiumMetrics };
  assert.equal(reviewOutcomes(records, "2026-07-20", evidence)[0].reviewed, undefined);
  const finished = reviewOutcomes(records, "2026-07-30", { ...evidence, activeProjectId: "p2",
    stadiumMetrics: { capacity: 12000, medicalCentreLevel: 1 } });
  assert.match(finished[0].reviewed!, /medicalCentreLevel 1 \(\+1\)/);
  assert.deepEqual(reviewOutcomes(finished, "2026-08-01", evidence), finished);
});
