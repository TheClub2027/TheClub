import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, startManagedMatch, advanceManagedMatch } from "./game";

test("a boundary restart occurs once and live play is not reset by an earlier goal", () => {
  const initial = startManagedMatch(createCareer("Restart QA","WPR"), { substitutions:[], secondHalfDirective:"Balanced" }, 2831);
  const played = advanceManagedMatch(initial,5);
  const live = played.activeMatch!;
  const fixture = played.fixtures.find(f => f.id === live.fixtureId)!;
  const withRestart = structuredClone(played);
  withRestart.activeMatch!.pendingKickoffClubId = fixture.awayClubId;
  withRestart.activeMatch!.possessionClubId = fixture.awayClubId;
  const restarted = advanceManagedMatch(withRestart,1).activeMatch!;
  assert.equal(restarted.playSequence?.filter(a => a.type === "kickoff" && a.clubId === fixture.awayClubId).length,1);
  const inPlay = structuredClone(played);
  inPlay.activeMatch!.pendingKickoffClubId = null;
  inPlay.activeMatch!.events.push({ id:"boundary-goal", minute:5, type:"goal", clubId:fixture.homeClubId, description:"Goal" });
  const continued = advanceManagedMatch(inPlay,1).activeMatch!;
  assert.equal(continued.playSequence?.filter(a => a.type === "kickoff").length,0);
});
