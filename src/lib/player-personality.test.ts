import test from "node:test";
import assert from "node:assert/strict";
import { generatePersonalityTraits, personalityTrainingFactor, personalityTransferAdjustment, relationshipAffinity, peerMoraleInfluence } from "./player-personality";
import { createCareer, evolveManagedDressingRoom, getDressingRoomConnections, getPlayerRelationshipMemory, getManagerInbox, getRequiredManagerInboxActions, normalizeCareer, processAgentProposals, recordSelectionConcerns, resolveAgentProposal } from "./game";

test("individual traits are stable, varied and influence development and decisions", () => {
  const traits = generatePersonalityTraits("one", "Ambitious");
  assert.deepEqual(traits, generatePersonalityTraits("one", "Ambitious"));
  assert.notDeepEqual(traits, generatePersonalityTraits("two", "Ambitious"));
  assert.ok(personalityTrainingFactor("one", "Ambitious", { ...traits, determination: 95, discipline: 95 })
    > personalityTrainingFactor("one", "Ambitious", { ...traits, determination: 35, discipline: 35 }));
  assert.ok(personalityTransferAdjustment({ ...traits, ambition: 95 }, { sportingDifference: -40, payRatio: 1, sameClub: false })
    < personalityTransferAdjustment({ ...traits, ambition: 55 }, { sportingDifference: -40, payRatio: 1, sameClub: false }));
  assert.ok(relationshipAffinity(traits, traits, true) > relationshipAffinity(traits, traits, false));
  assert.ok(peerMoraleInfluence(90, 90, 90, "Mentor") > peerMoraleInfluence(90, 40, 90, "Mentor"));
  assert.ok(peerMoraleInfluence(30, 90, 90, "Friend") < 0);
  assert.ok(peerMoraleInfluence(90, 90, 90, "Rival") < 0);
});

test("weekly dressing room changes persist and cannot be applied twice", () => {
  const career = createCareer("Social QA", "WPR");
  evolveManagedDressingRoom(career, "2026-07-06");
  const links = structuredClone(career.playerRelationships);
  assert.ok(getDressingRoomConnections(career).length > 0);
  evolveManagedDressingRoom(career, "2026-07-07");
  assert.deepEqual(career.playerRelationships, links);
  const restored = normalizeCareer(career);
  assert.deepEqual(getDressingRoomConnections(restored), getDressingRoomConnections(career));
  evolveManagedDressingRoom(restored, "2026-07-13");
  assert.notDeepEqual(restored.playerRelationships, links);
  const squad = restored.players.filter(player => player.clubId === restored.clubId && player.age >= 16);
  const important = squad.find(player => !(player.injuryWeeksRemaining ?? 0))!;
  important.contractRole = "Star";
  const starters = squad.filter(player => player.id !== important.id).slice(0, 11).map(player => player.id);
  recordSelectionConcerns(restored, squad, starters);
  assert.equal(getPlayerRelationshipMemory(restored, important.id).events[0]?.interaction, "Selection");
  const count = getPlayerRelationshipMemory(restored, important.id).interactionCount;
  recordSelectionConcerns(restored, squad, starters);
  assert.equal(getPlayerRelationshipMemory(normalizeCareer(restored), important.id).interactionCount, count);
  restored.calendarDate = "2026-07-07";
  for (const player of squad) player.contractYears = 1;
  processAgentProposals(restored, "2026-07-06");
  const proposal = restored.agentProposals?.find(item => item.status === "Pending");
  assert.ok(proposal);
  assert.ok(getManagerInbox(restored).some(item => item.id === `agent-proposal:${proposal.id}`));
  assert.ok(getRequiredManagerInboxActions(restored).some(item => item.id === `agent-proposal:${proposal.id}`));
  const discussed = resolveAgentProposal(restored, proposal.id, "Discussed");
  assert.ok(!getManagerInbox(discussed).some(item => item.id === `agent-proposal:${proposal.id}`));
  assert.equal(discussed.agentInteractions?.[0].playerId, proposal.playerId);
});
