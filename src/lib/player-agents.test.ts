import { getAgencyPortfolio } from "./player-agents";
import test from "node:test";
import assert from "node:assert/strict";
import { getAgentRelationship, getPlayerAgent, suggestAgentProposal, type AgentInteraction } from "./player-agents";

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

test("agent proposals reflect client circumstances and are deterministic", () => {
  const input = { playerId: "player-1", nationality: "England", clubId: "club", date: "2026-07-07",
    age: 24, ability: 70, potential: 75, morale: 70, contractYears: 1, transferListed: false };
  const dates = Array.from({ length: 300 }, (_, i) => ({ ...input, playerId: `player-${i}` }));
  const proposal = dates.map(item => suggestAgentProposal(item)).find(Boolean);
  assert.ok(proposal);
  const source = dates.find(item => item.playerId === proposal.playerId)!;
  assert.deepEqual(suggestAgentProposal(source), proposal);
  assert.equal(proposal.kind, "Contract review");
  assert.equal(suggestAgentProposal({ ...source, contractYears: 4, potential: 70, morale: 80 }), null);
});

test("agency portfolios include shared clients and exclude retired players", () => {
  const id = getPlayerAgent("p1", "England").id;
  const players = Array.from({length: 100}, (_, i) => ({ id: i ? "p" + (i+1) : "p1", name: "Player " + i, age: 23, overall: 65, clubId: i % 2 ? null : "A", nationality: "England" }));
  const portfolio = getAgencyPortfolio(players, id);
  assert.ok(portfolio.clientCount > 1);
  assert.equal(portfolio.contracted + portfolio.freeAgents, portfolio.clientCount);
  assert.ok(portfolio.clients.every(p => getPlayerAgent(p.id, "England").id === id));
  assert.equal(getAgencyPortfolio(players.map(p => ({...p, retired: true})), id).clientCount, 0);
});
