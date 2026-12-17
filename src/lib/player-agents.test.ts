import test from "node:test";
import assert from "node:assert/strict";
import { getAgentRelationship, getPlayerAgent, type AgentInteraction } from "./player-agents";

test("representatives are stable, share clients and remember each manager independently", () => {
  const first = getPlayerAgent("player-1", "England");
  assert.deepEqual(getPlayerAgent("player-1", "England"), first);
  const sibling = Array.from({ length: 100 }, (_, i) => `player-${i + 2}`)
    .find(id => getPlayerAgent(id, "England").id === first.id);
  assert.ok(sibling);
  const interaction: AgentInteraction = {
    agentId: first.id, playerId: "player-1", managerId: "manager-a", clubId: "club",
    season: 1, date: "2026-07-01", kind: "Contract", outcome: "Rejected", impact: -2,
  };
  assert.equal(getAgentRelationship([interaction], first.id, "manager-a", 1).trust, 48);
  assert.equal(getAgentRelationship([interaction], first.id, "manager-b", 1).trust, 50);
  assert.ok(getAgentRelationship([interaction], first.id, "manager-a", 6).trust > 48);
});
