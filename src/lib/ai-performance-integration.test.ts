import test from "node:test";
import assert from "node:assert/strict";
import { selectAIManagerStyle, updateAIClubTactics, type Club } from "./game";

test("AI match reviews survive the next pre-match style selection", () => {
  const club = {
    id: "test-club", dna: { tacticalIdentity: "Possession", styleAdaptation: {} }, tacticalFamiliarity: 60,
    staff: [{ id: "manager", role: "First-Team Manager", ability: 70 }],
    aiTactics: { formation: "4-3-3", style: "Possession", mentality: "Balanced", winlessRun: 0,
      adaptationCooldown: 0, adaptations: 0, managerPressure: 20,
      tacticalPhasePlan: { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" } },
  } as unknown as Club;
  for (let i = 1; i <= 3; i++) {
    assert.equal(updateAIClubTactics(club, "win", 1, i, { fixtureId: String(i), xg: .6, xga: 2, possession: 43, opponentPress: true }), i === 3);
  }
  assert.equal(club.aiTactics?.tacticalPhasePlan?.onBall, "Direct play");
  selectAIManagerStyle(club, "Counter attack", 1, 4);
  assert.equal(club.aiTactics?.tacticalPhasePlan?.onBall, "Direct play");
  assert.equal(club.aiTactics?.performanceReview?.changedFixtureId, "3");
});

test("duplicate fixtures cannot change form or familiarity and new plans get a fresh review", () => {
  const club = {
    id: "review-club", dna: { tacticalIdentity: "Possession", styleAdaptation: {} }, tacticalFamiliarity: 60,
    staff: [{ id: "manager", role: "First-Team Manager", ability: 70 }],
    aiTactics: { formation: "4-3-3", style: "Possession", mentality: "Balanced", winlessRun: 0,
      adaptationCooldown: 0, adaptations: 0, managerPressure: 20,
      tacticalPhasePlan: { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" } },
  } as unknown as Club;
  const evidence = (id: string) => ({ fixtureId: id, xg: .6, xga: 2, possession: 43, opponentPress: true });
  updateAIClubTactics(club, "loss", 1, 1, evidence("one"));
  const before = structuredClone(club);
  assert.equal(updateAIClubTactics(club, "loss", 1, 1, evidence("one")), false);
  assert.deepEqual(club, before);
  club.aiTactics!.tacticalPhasePlan!.onBall = "Direct play";
  updateAIClubTactics(club, "win", 1, 2, evidence("two"));
  assert.deepEqual(club.aiTactics?.performanceReview?.history.map(m => m.fixtureId), ["two"]);
  assert.equal(club.aiTactics?.performanceReview?.reason, undefined);
});
