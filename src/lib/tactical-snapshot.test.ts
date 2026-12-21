import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, startManagedMatch, advanceManagedMatch, playMatchday } from "./game";
import { getTacticalEvidence } from "./decision-intelligence";

test("kick-off instructions survive live changes and are recorded in match evidence", () => {
  const career = createCareer("Tactical snapshot QA","WPR");
  career.defensiveLine = 24;
  career.pressingIntensity = 31;
  career.tacticalPhasePlan = { onBall:"Direct play", transition:"Counter-attack", offBall:"Low block" };
  const started = startManagedMatch(career,{ substitutions:[], secondHalfDirective:"Balanced" },1234);
  const snapshot = started.activeMatch!.startingTacticsByClub![career.clubId];
  assert.equal(snapshot.defensiveLine,24);
  assert.equal(snapshot.tacticalPhasePlan?.offBall,"Low block");
  const changed = advanceManagedMatch({ ...started, defensiveLine:80, tacticalPhasePlan:{ ...career.tacticalPhasePlan, offBall:"High press" } },15);
  assert.equal(changed.activeMatch!.startingTacticsByClub![career.clubId].defensiveLine,24);
  const played = playMatchday(career,1234);
  const evidence = getTacticalEvidence(played).find(e => e.settings?.line === 24);
  assert.ok(evidence);
  assert.equal(evidence.instructions?.transition,"Counter-attack");
});
