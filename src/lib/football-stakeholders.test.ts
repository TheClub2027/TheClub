import test from "node:test";
import assert from "node:assert/strict";
import { adaptiveCoachingIntent, matchDeskAnalysis, mediaMatchResponse, staffMatchResponse, staffMoraleAdjustment, staffResponsibilityResponse, boardTransferResponse, stakeholderMatchResponse, stakeholderTraits, boardMemberMatchResponse, respondToMatchEvidence, reviewSupporterTactics } from "./football-stakeholders";
import type { TacticalPhasePlan } from "./game";

const match = { result: "draw" as const, ownReputation: 70, opponentReputation: 70, home: true, xg: 2, xga: 0.6, possession: 62 };

test("media scrutiny distinguishes an upset and a poor performance from an unlucky defeat", () => {
  const upset = mediaMatchResponse({ ...match, result: "loss", opponentReputation: 45, xg: .4, xga: 2.4 });
  const unlucky = mediaMatchResponse({ ...match, result: "loss", opponentReputation: 90, home: false, xg: 2.4, xga: .4 });
  assert.ok(upset.scrutiny > unlucky.scrutiny);
  assert.ok(upset.sentiment < unlucky.sentiment);
  const draw = mediaMatchResponse({ ...match, xg: undefined, xga: undefined });
  assert.ok(Number.isFinite(draw.scrutiny));
  assert.ok(Math.abs(upset.scrutiny) <= 16 && Math.abs(upset.sentiment) <= 6);
});

test("supporters respond to repeated tactical evidence and reset when the system changes", () => {
  const evidence = { fixtureId: "1", system: "patient", xg: .7, xga: 2, possession: 60, result: "win" as const };
  const first = reviewSupporterTactics(undefined, evidence);
  const second = reviewSupporterTactics(first.review, { ...evidence, fixtureId: "2" });
  const third = reviewSupporterTactics(second.review, { ...evidence, fixtureId: "3" });
  assert.equal(third.review.signal, "exposed");
  assert.ok(third.change < 0);
  assert.equal(reviewSupporterTactics(third.review, evidence).change, 0);
  const changed = reviewSupporterTactics(third.review, { ...evidence, fixtureId: "4", system: "direct" });
  assert.equal(changed.review.matches.length, 1);
  assert.equal(changed.review.signal, null);
  const sterile = [1,2,3].reduce<ReturnType<typeof reviewSupporterTactics> | undefined>((r, n) =>
    reviewSupporterTactics(r?.review, { ...evidence, fixtureId: String(n), xga: .7 }), undefined);
  assert.equal(sterile?.review.signal, "sterile");
});

test("financial and football directors weigh a sale differently", () => {
  const sale = { kind: "sale" as const, rating: 85, clubReputation: 65, fee: 10000000, balance: -1000, debt: 5000000, captain: true };
  assert.ok(boardTransferResponse("director", "Finance Director", 65, sale) > 65);
  assert.ok(boardTransferResponse("director", "Football Director", 65, sale) < 65);
  assert.equal(boardTransferResponse("director", "Finance Director", 100, sale), 100);
});

test("specialists react to evidence relevant to their responsibilities", () => {
  assert.ok(staffMatchResponse("coach", "First-Team Coach", 5, { ...match, result: "loss", xg: 0, xga: 3 }) < 5);
  assert.equal(staffResponsibilityResponse("coach", 5, 10, true), 0);
  assert.ok(staffMatchResponse("same", "Defending Coach", 65, match) > staffMatchResponse("same", "Defending Coach", 65, { ...match, xga: 2.5 }));
  assert.ok(staffMatchResponse("same", "Possession Coach", 65, match) > staffMatchResponse("same", "Possession Coach", 65, { ...match, possession: 38 }));
  assert.ok(staffMatchResponse("same", "Physio", 65, { ...match, injuries: 0 }) > staffMatchResponse("same", "Physio", 65, { ...match, injuries: 3 }));
  assert.equal(staffMoraleAdjustment(undefined), 0);
  assert.equal(staffMoraleAdjustment(20), -5);
  assert.equal(staffMoraleAdjustment(100), 3);
  assert.ok(staffResponsibilityResponse("same", 65, 5, true) < staffResponsibilityResponse("same", 65, 1, true));
  assert.ok(staffResponsibilityResponse("same", 65, 4, false) > 65);
});

test("directors retain bounded personal confidence and weigh football evidence by role", () => {
  assert.ok(boardMemberMatchResponse("chair", "Football Director", 65, match) > boardMemberMatchResponse("chair", "Finance Director", 65, match));
  assert.equal(boardMemberMatchResponse("chair", "Football Director", 100, { ...match, result:"win" }), 100);
});

test("stakeholders have stable individual traits and bounded reactions", () => {
  assert.deepEqual(stakeholderTraits("chair-1"), stakeholderTraits("chair-1"));
  assert.notDeepEqual(stakeholderTraits("chair-1"), stakeholderTraits("chair-2"));
  assert.ok(stakeholderMatchResponse(match, ["chair-1"]) > stakeholderMatchResponse({ ...match, xg: 0.6, xga: 2 }, ["chair-1"]));
  assert.ok(stakeholderMatchResponse({ ...match, result: "loss" }, ["chair-1"]) < 0);
  assert.equal(staffMatchResponse("coach", "First-Team Coach", 100, { ...match, result: "win" }), 100);
  assert.ok(staffMatchResponse("coach", "First-Team Coach", 65, match) > 65);
});

test("coaches respond to performance and journalists distinguish control from chances", () => {
  const patient = Array.from({ length: 100 }, (_, i) => `manager-${i}`).find(id => stakeholderTraits(id).patience >= 50)!;
  assert.equal(adaptiveCoachingIntent(patient, -1, 45, { xg: 2, xga: .5, possession: 60 }), "persist");
  assert.equal(adaptiveCoachingIntent(patient, -1, 75, { xg: 2, xga: .5, possession: 60 }), "chase");
  assert.match(matchDeskAnalysis({ xg: .8, xga: .7, possession: 64, goals: 0, conceded: 0 }, "Measured"), /64%.*clear chances/);
});

test("journalists frame the same recorded evidence in their own voices", () => {
  const evidence = { xg: .8, xga: .7, possession: 64, goals: 0, conceded: 0 };
  const voices = ["Supportive", "Measured", "Investigative", "Critical", "Sensationalist"]
    .map(personality => matchDeskAnalysis(evidence, personality));
  assert.equal(new Set(voices).size, 5);
  assert.ok(voices.every(voice => voice.includes("64%") && voice.includes("0.8 xG")));
});

test("a manager can bypass a damaging press while preserving a successful plan", () => {
  const patient: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" };
  const press: TacticalPhasePlan = { ...patient, offBall: "High press" };
  const manager = Array.from({ length: 100 }, (_, i) => `manager-${i}`).find(id => stakeholderTraits(id).risk >= 40)!;
  const evidence = { xg: 0.5, xga: 1.6, possession: 42 };
  const adapted = respondToMatchEvidence(manager, patient, patient, press, "chase", evidence);
  assert.equal(adapted.onBall, "Direct play");
  assert.equal(adapted.transition, "Release quickly");
  assert.deepEqual(respondToMatchEvidence(manager, patient, patient, press, "persist", evidence), patient);
  assert.equal(respondToMatchEvidence(manager, patient, patient, patient, "chase", evidence).onBall, "Patient build-up");
});
