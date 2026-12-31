import test from "node:test";
import assert from "node:assert/strict";
import { developmentOpinion } from "./development-opinion";
import { transferColumns } from "./transfer-columns";
import { createRecruitmentList, updateRecruitmentList } from "./recruitment-lists";

test("development opinions never reveal numerical potential", () => {
  assert.match(developmentOpinion(90, 40), /uncertain/);
  assert.match(developmentOpinion(90, 80), /excellent/);
  assert.doesNotMatch(developmentOpinion(70, 80), /\d/);
});
test("table layouts retain required columns and clamp widths", () => {
  const columns = transferColumns([{ key: "age", width: 900, visible: false }, { key: "name", width: 1, visible: false }]);
  assert.equal(columns[0].key, "name");
  assert.equal(columns[0].visible, true);
  assert.equal(columns.find(c => c.key === "age")?.width, 400);
  assert.equal(columns.at(-1)?.key, "actions");
  assert.equal(new Set(columns.map(c => c.key)).size, columns.length);
});
test("recruitment lists support independent membership and deduplication", () => {
  let lists = createRecruitmentList(undefined, "  Targets ");
  lists = createRecruitmentList(lists, "Youth");
  lists = updateRecruitmentList(lists, lists[0].id, "p1", true);
  lists = updateRecruitmentList(lists, lists[0].id, "p1", true);
  lists = updateRecruitmentList(lists, lists[1].id, "p1", true);
  assert.deepEqual(lists.map(l => l.playerIds), [["p1"], ["p1"]]);
  lists = updateRecruitmentList(lists, lists[0].id, "p1", false);
  assert.deepEqual(lists.map(l => l.playerIds), [[], ["p1"]]);
  assert.equal(createRecruitmentList(lists, "targets").length, 2);
});
