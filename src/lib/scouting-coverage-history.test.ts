import test from "node:test";
import assert from "node:assert/strict";
import { mergeScoutingCoverageHistory } from "./scouting-coverage-history";
import type { AreaScoutingAssignment } from "./game";
const survey = (targetId: string, availableDate: string, status: AreaScoutingAssignment["status"] = "Complete") => ({
  id: targetId, clubId: "club", scope: "nation", targetId, targetLabel: targetId,
  commissionedDate: "2026-01-01", availableDate, managerId: "manager", status, resultPlayerIds: []
} as AreaScoutingAssignment);
test("coverage survives assignment pruning and JSON migration", () => {
  const original = mergeScoutingCoverageHistory(undefined, [survey("England", "2026-07-01"), survey("France", "2026-08-01", "In progress")]);
  const restored = mergeScoutingCoverageHistory(JSON.parse(JSON.stringify(original)), [survey("Spain", "2027-01-01"), survey("England", "2025-01-01")]);
  assert.equal(restored.length, 2);
  assert.equal(restored.find(x => x.targetId === "England")?.availableDate, "2026-07-01");
  assert.deepEqual(mergeScoutingCoverageHistory(restored, []), restored);
});
