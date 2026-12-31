import test from "node:test";
import assert from "node:assert/strict";
import { simulateWorldCountrySeason } from "./world-season-simulation";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { validBackgroundCupTies, backgroundCompetitionPayments, validatedBackgroundLeagueCup } from "./background-competition-rewards";

test("background cups retain a complete valid bracket and reconcile payments", () => {
  const result = simulateWorldCountrySeason(1,"Japan")!;
  const ids = new Set(WORLD_CLUB_SEEDS.filter(c => c.country === "Japan").map(c => c.short));
  const ties = result.summary.nationalCupTies!;
  assert.equal(ties.length, ids.size - 1);
  assert.ok(validBackgroundCupTies(ties, ids, result.summary.nationalCup!.championClubId));
  const bad = structuredClone(ties); bad[0][5] = "invalid";
  assert.equal(validBackgroundCupTies(bad, ids, result.summary.nationalCup!.championClubId),false);
  assert.ok(result.summary.leagueCupTies?.length);
  assert.ok(result.summary.leagueCup?.championClubId);
  const shield = result.summary.leagueCupTies!;
  assert.deepEqual(validatedBackgroundLeagueCup(shield, ids, "Japan"), result.summary.leagueCup);
  const invalidShield = structuredClone(shield); invalidShield[0][0] = 20;
  assert.equal(validatedBackgroundLeagueCup(invalidShield, ids, "Japan"), undefined);
  const payments = backgroundCompetitionPayments(result.summary);
  assert.equal(payments.filter(p => p.reason.endsWith(" win")).length,ties.length + result.summary.leagueCupTies!.length);
  assert.equal(payments.filter(p => p.reason.startsWith("Position ")).length,ids.size);
  assert.equal(new Set(payments.map(p => p.id)).size,payments.length);
});
