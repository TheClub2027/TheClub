import assert from "node:assert/strict";
import test from "node:test";
import { collectCloudSavePages, readCloudSaveSummary } from "./cloud-save-summary";

test("cloud library reads all pages including an exact page boundary", async () => {
  const ranges: number[][] = [];
  const rows = [1, 2, 3, 4];
  const result = await collectCloudSavePages(async (start, end) => {
    ranges.push([start, end]);
    return rows.slice(start, end + 1);
  }, 2);
  assert.deepEqual(result, rows);
  assert.deepEqual(ranges, [[0, 1], [2, 3], [4, 5]]);
});

test("cloud summaries validate identity and use the database revision", () => {
  const row = { career_id: "a", updated_at: "2026-12-21T12:00:00Z",
    save_summary: { id: "a", manager: "Alex", club: "Vale", country: "England", season: 2, round: 3 } };
  assert.equal(readCloudSaveSummary(row).updatedAt, row.updated_at);
  assert.throws(() => readCloudSaveSummary({ ...row, career_id: "b" }), /incomplete/);
  assert.throws(() => readCloudSaveSummary({ ...row, save_summary: null }), /incomplete/);
  assert.throws(() => readCloudSaveSummary({ ...row, save_summary: { ...row.save_summary, season: null } }), /incomplete/);
});
