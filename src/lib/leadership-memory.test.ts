import test from "node:test";
import assert from "node:assert/strict";
import { appointClubCaptain, appointViceCaptain, createCareer, getClub, getPlayerRelationshipMemory, normalizeCareer } from "./game";

test("leadership appointments record both players without repeated trust farming", () => {
  const career = createCareer("Leadership QA", "WPR");
  const club = getClub(career);
  const previous = club.captainId!;
  const candidate = career.players.find(player => player.clubId === club.id && player.age >= 16 && player.id !== previous && player.id !== club.viceCaptainId)!;
  const next = appointClubCaptain(career, candidate.id);
  assert.equal(getPlayerRelationshipMemory(next, candidate.id).events[0].outcome, "Supported");
  assert.equal(getPlayerRelationshipMemory(next, previous).events[0].outcome, "Disappointed");
  const reversed = appointClubCaptain(next, previous);
  assert.equal(getPlayerRelationshipMemory(reversed, previous).interactionCount, 1);
  const viceCandidate = career.players.find(player => player.clubId === club.id && player.age >= 16 && player.id !== candidate.id && player.id !== previous && player.id !== getClub(next).viceCaptainId)!;
  const vice = appointViceCaptain(next, viceCandidate.id);
  assert.equal(getClub(vice).viceCaptainId, viceCandidate.id);
  assert.equal(getPlayerRelationshipMemory(vice, viceCandidate.id).events[0].interaction, "Leadership");
  const restored = normalizeCareer(next);
  assert.deepEqual(getPlayerRelationshipMemory(restored, candidate.id), getPlayerRelationshipMemory(next, candidate.id));
  const replacementManager = { ...next, manager: "Another Manager" };
  assert.equal(getPlayerRelationshipMemory(replacementManager, candidate.id).trust, 50);
  assert.equal(getPlayerRelationshipMemory(replacementManager, candidate.id).interactionCount, 1);
});
