import test from "node:test";
import assert from "node:assert/strict";
import { localSupportGrowth } from "./supporter-growth";

const base = { reputation: 65, confidence: 70, metTarget: true, capacity: 80000, localFollowers: 3000, fanZone: 1, transport: 1 };
test("large new grounds build a following gradually through success and facilities", () => {
  const growth = localSupportGrowth(base);
  assert.ok(growth > 0 && growth <= .12);
  assert.ok(growth > localSupportGrowth({ ...base, metTarget: false }));
  assert.ok(growth > localSupportGrowth({ ...base, capacity: 3000 }));
  assert.ok(localSupportGrowth({ ...base, fanZone: 5 }) > growth);
});
