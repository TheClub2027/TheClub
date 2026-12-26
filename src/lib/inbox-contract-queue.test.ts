import test from "node:test";
import assert from "node:assert/strict";
import { pendingInboxContracts } from "./inbox-contract-queue";

test("resolving high-rated contracts reveals the next eligible decisions", () => {
  const players = Array.from({ length: 12 }, (_, i) => ({ id: String(i), name: `Player ${i}`, clubId: "club", age: 25, contractYears: 1, overall: 90 - i }));
  const first = pendingInboxContracts(players, "club", 2, []);
  assert.equal(first.length, 8);
  const next = pendingInboxContracts(players, "club", 2, first.map(p => `contract:2:${p.id}`));
  assert.deepEqual(next.map(p => p.id), ["8", "9", "10", "11"]);
  assert.equal(pendingInboxContracts(players, "club", 3, ["contract:2:0"])[0].id, "0");
});
