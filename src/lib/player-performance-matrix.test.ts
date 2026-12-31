import test from "node:test";
import assert from "node:assert/strict";
import { isMatrixAttributeRelevant, matrixAttributeValue, PERFORMANCE_GROUPS } from "./player-performance-matrix";

test("matrix has six unique sections and attribute keys", () => {
  assert.deepEqual(PERFORMANCE_GROUPS.map(group => group.title), ["Goalkeeping","Defensive","Attacking","Technical","Character","Physical"]);
  const keys = PERFORMANCE_GROUPS.flatMap(group => group.items.map(item => item.key));
  assert.equal(new Set(keys).size, keys.length);
});

test("ratings use available source attributes and never invent missing values", () => {
  const passing = PERFORMANCE_GROUPS[3].items.find(item => item.label === "Passing")!;
  const tackle = PERFORMANCE_GROUPS[1].items[0];
  assert.equal(matrixAttributeValue(passing, () => 81, () => undefined), 81);
  assert.equal(matrixAttributeValue(tackle, key => key === "tackling" ? 80 : 70, () => undefined), 75);
  assert.equal(matrixAttributeValue(tackle, key => key === "tackling" ? 80 : undefined, () => undefined), undefined);
  const attitude = PERFORMANCE_GROUPS[4].items[0];
  assert.equal(matrixAttributeValue(attitude, () => undefined, key => key === "professionalism" ? 77 : undefined), 77);
});

test("role highlights change with the selected position", () => {
  const passing = PERFORMANCE_GROUPS[3].items.find(item => item.label === "Passing")!;
  const handling = PERFORMANCE_GROUPS[0].items[0];
  assert.equal(isMatrixAttributeRelevant(passing, "CM"), true);
  assert.equal(isMatrixAttributeRelevant(handling, "CM"), false);
  assert.equal(isMatrixAttributeRelevant(handling, "GK"), true);
});
