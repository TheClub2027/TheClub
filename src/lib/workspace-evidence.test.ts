import test from "node:test";
import assert from "node:assert/strict";
import { createCareer } from "./game";
import { getWorkspaceEvidence } from "./workspace-evidence";

test("evidence is bounded and does not invent results or reports", () => {
  const career = createCareer("Evidence QA", "WPR");
  const clean = { ...career, scoutingReports: [], matchArchive: [], fixtures: [] };
  assert.equal(getWorkspaceEvidence(clean, "scouting")?.rows.length, 0);
  assert.equal(getWorkspaceEvidence(clean, "tactics")?.rows.length, 0);
  for (const view of ["squad", "medical", "finance", "fixtures", "academy", "board", "newsroom"] as const) {
    const evidence = getWorkspaceEvidence(career, view);
    assert.ok(evidence, view);
    assert.ok(evidence.rows.length <= 5, view);
  }
});
