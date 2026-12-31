import test from "node:test";
import assert from "node:assert/strict";
import { compareDirectoryValues, DirectoryTopResults, directoryFeeRange } from "./directory-sort";

test("directory ordering leaves unknown ratings last in either direction", () => {
  for (const direction of [1, -1] as const) {
    assert.ok(compareDirectoryValues(null, 80, direction) > 0);
    assert.ok(compareDirectoryValues(80, null, direction) < 0);
  }
  assert.ok(compareDirectoryValues(18, 30, 1) < 0);
  assert.ok(compareDirectoryValues(18, 30, -1) > 0);
  assert.deepEqual(directoryFeeRange(100_000), { low: 60_000, high: 140_000 });
});

test("bounded directory results match a full sort, including ties and page offsets", () => {
  const items = Array.from({ length: 500 }, (_, id) => ({ id, value: id % 13 === 0 ? null : (id * 71) % 83 }));
  for (const direction of [1, -1] as const) {
    const compare = (a: typeof items[number], b: typeof items[number]) => compareDirectoryValues(a.value, b.value, direction) || a.id - b.id;
    const top = new DirectoryTopResults(70, compare);
    for (const item of items) top.add(item);
    assert.deepEqual(top.sorted().slice(40, 70), [...items].sort(compare).slice(40, 70));
  }
});
