import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { germanLocalPlayerAudit } from "./local-player-audit";

test("German licensing distinguishes club and association training", () => {
  const players = Array.from({ length: 8 }, (_, i) => ({
    id: String(i), clubId: "club", age: 25, squadLevel: "First team",
    academyHistory: [0, 1, 2].map(n => ({ clubId: i < 3 ? "club" : "other", age: 18 - n, season: -n })),
  }));
  const career = { season: 1, clubs: [{ id: "club", country: "Germany" }, { id: "other", country: "Germany" }], players } as unknown as Career;
  const audit = germanLocalPlayerAudit(career, "club")!;
  assert.equal(audit.missingClub, 1);
  assert.equal(audit.missingLocal, 1);
  assert.equal(germanLocalPlayerAudit(career, "other")?.missingClub, 4);
});
