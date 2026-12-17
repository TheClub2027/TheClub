import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getAIHalfTimePhasePlan, getQuickMatchInputs, selectAIManagerStyle, tacticalPhasePlanForStyle } from "./game";

test("AI managers adjust all phases to the score and their ability", () => {
  const original = tacticalPhasePlanForStyle("Possession");
  const snapshot = { ...original };
  assert.deepEqual(getAIHalfTimePhasePlan(original, "Possession", 0, 80), original);
  assert.deepEqual(getAIHalfTimePhasePlan(original, "Possession", -1, 50), original);
  assert.deepEqual(getAIHalfTimePhasePlan(original, "Possession", -1, 80), {
    onBall: "Play through the press", transition: "Counter-press", offBall: "High press",
  });
  assert.deepEqual(getAIHalfTimePhasePlan(original, "Possession", 1, 80), {
    onBall: "Patient build-up", transition: "Secure possession", offBall: "Low block",
  });
  assert.deepEqual(getAIHalfTimePhasePlan(original, "Possession", -1, 60), {
    onBall: "Quick combinations", transition: "Release quickly", offBall: "Mid block",
  });
  assert.deepEqual(original, snapshot, "planning does not mutate the prior instructions");
});

test("counter-attacking managers retain their direct outlet when protecting a lead", () => {
  const plan = getAIHalfTimePhasePlan(undefined, "Counter attack", 2, 75);
  assert.deepEqual(plan, { onBall: "Direct play", transition: "Secure possession", offBall: "Low block" });
});

test("AI phase instructions affect the shared match-strength calculation", () => {
  const career = createCareer("Phase planning audit", "WPR");
  const fixture = career.fixtures.find(item => item.round === career.round
    && [item.homeClubId, item.awayClubId].includes(career.clubId));
  assert.ok(fixture);
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const opponent = career.clubs.find(club => club.id === opponentId)!;
  assert.ok(opponent.aiTactics);
  opponent.aiTactics.style = "Possession";
  opponent.aiTactics.passingTempo = 50;
  opponent.aiTactics.pressingIntensity = 70;
  opponent.aiTactics.defensiveLine = 60;
  opponent.aiTactics.tacticalPhasePlan = tacticalPhasePlanForStyle("Possession");
  const options = { styles: { home: "Possession" as const, away: "Possession" as const } };
  const before = getQuickMatchInputs(career, fixture.homeClubId, fixture.awayClubId, options);
  opponent.aiTactics.tacticalPhasePlan = getAIHalfTimePhasePlan(opponent.aiTactics.tacticalPhasePlan, "Possession", -1, 80);
  const adapted = { ...opponent.aiTactics.tacticalPhasePlan };
  assert.ok(opponent.dna);
  opponent.dna.tacticalIdentity = "Possession";
  selectAIManagerStyle(opponent, "Counter attack", career.season, career.round);
  assert.equal(opponent.aiTactics.style, "Possession");
  assert.deepEqual(opponent.aiTactics.tacticalPhasePlan, adapted);
  opponent.aiTactics.style = "Possession";
  opponent.aiTactics.tacticalPhasePlan = adapted;
  const after = getQuickMatchInputs(career, fixture.homeClubId, fixture.awayClubId, options);
  const opponentPower = (inputs: typeof before) => fixture.homeClubId === opponentId ? inputs.homePower : inputs.awayPower;
  assert.notEqual(opponentPower(before), opponentPower(after), "phase changes reach the match engine");
});
