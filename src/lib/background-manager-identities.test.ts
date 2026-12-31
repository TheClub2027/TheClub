import test from "node:test";
import assert from "node:assert/strict";
import { backgroundManagersForSeason } from "./background-manager-identities";
import type { AIManagerChange } from "./game";

test("honours resolve the incumbent at the time, including before a dismissal", () => {
  const changes: AIManagerChange[] = [
    { id: "two", clubId: "a", clubName: "A", season: 3, round: 12, outgoingManagerId: "b", outgoingManagerName: "B", incomingManagerId: "c", incomingManagerName: "C", reason: "Review" },
    { id: "one", clubId: "a", clubName: "A", season: 2, round: 1, outgoingManagerId: "a", outgoingManagerName: "A", incomingManagerId: "b", incomingManagerName: "B", reason: "Review" },
  ];
  assert.deepEqual(backgroundManagersForSeason(changes, 1).a, { id: "a", name: "A" });
  assert.deepEqual(backgroundManagersForSeason(changes, 3, 11).a, { id: "b", name: "B" });
  assert.deepEqual(backgroundManagersForSeason(changes, 3, 12).a, { id: "c", name: "C" });
});
