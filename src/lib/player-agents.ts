export type AgentPersonality = "Pragmatic" | "Ambitious" | "Loyal" | "Commercial";
export type PlayerAgent = { id: string; name: string; reputation: number; personality: AgentPersonality; feeRate: number };
export type AgentInteraction = {
  agentId: string; playerId: string; managerId: string; clubId: string; season: number; date: string;
  kind: "Contract" | "Transfer" | "Pre-contract"; outcome: "Accepted" | "Rejected"; impact: number;
};
export type AgentProposal = {
  discussionAnswers?: string[];
  id: string; agentId: string; playerId: string; clubId: string; date: string;
  kind: "Transfer suggestion" | "Contract review"; status: "Pending" | "Discussed" | "Declined";
};

function hash(value: string) {
  let result = 2166136261;
  for (const character of value) result = Math.imul(result ^ character.charCodeAt(0), 16777619);
  return result >>> 0;
}

/** Several players share an agent within a nationality and career population. */
export function getPlayerAgent(playerId: string, nationality = "International"): PlayerAgent {
  const group = hash(playerId) % 17;
  const id = `${nationality.toLowerCase()}-agency-${group}`;
  const seed = hash(id);
  const first = ["Alex", "Morgan", "Daniel", "Sam", "Jordan", "Andrea", "Robin", "Casey"][seed % 8];
  const last = ["Mercer", "Vale", "Ashford", "Hartley", "Sterling", "Foster", "Reed", "Bennett", "Ellis", "Marin", "Costa"][Math.floor(seed / 8) % 11];
  const personality = (["Pragmatic", "Ambitious", "Loyal", "Commercial"] as const)[Math.floor(seed / 88) % 4];
  return { id, name: `${first} ${last}`, reputation: 42 + seed % 53, personality,
    feeRate: personality === "Commercial" ? 0.085 : personality === "Loyal" ? 0.045 : 0.065 };
}

export function getAgentRelationship(events: AgentInteraction[], agentId: string, managerId: string, season: number) {
  const relevant = events.filter(event => event.agentId === agentId && event.managerId === managerId);
  const trust = Math.max(0, Math.min(100, Math.round(50 + relevant.reduce((sum, event) =>
    sum + event.impact * Math.pow(0.8, Math.max(0, season - event.season)), 0))));
  return { trust, interactions: relevant.length, recent: relevant.slice(0, 6) };
}

/** A representative may raise an issue occasionally, based on the client's circumstances. */
export function suggestAgentProposal(input: {
  playerId: string; nationality: string; clubId: string; date: string; age: number;
  ability: number; potential: number; morale: number; contractYears: number; transferListed: boolean;
}): AgentProposal | null {
  const agent = getPlayerAgent(input.playerId, input.nationality);
  const roll = hash(`${input.playerId}:${input.date}:proposal`) % 1000;
  const contractNeed = input.contractYears <= 1 && input.age >= 18;
  const moveInterest = input.transferListed || input.morale < 48
    || (agent.personality === "Ambitious" && input.potential - input.ability >= 8 && input.age >= 18);
  const kind = contractNeed && roll < 55 ? "Contract review" : moveInterest && roll < 28 ? "Transfer suggestion" : null;
  if (!kind) return null;
  return { id: `agent-${input.clubId}-${input.playerId}-${input.date.slice(0, 7)}`, agentId: agent.id,
    playerId: input.playerId, clubId: input.clubId, date: input.date, kind, status: "Pending" };
}

export type AgentClient = { id: string; name: string; age: number; overall: number; clubId: string | null; retired?: boolean; nationality?: string; country?: string };
const portfolioCache = new WeakMap<AgentClient[], { length: number; index: Map<string, AgentClient[]> }>();
/** Show only clients already present in the career world. */
export function getAgencyPortfolio(players: AgentClient[], agentId: string) {
  const cached = portfolioCache.get(players);
  let index = cached?.length === players.length ? cached.index : undefined;
  if (!index) {
    index = new Map<string, AgentClient[]>();
    for (const player of players) {
      if (player.retired || player.age < 16) continue;
      const id = getPlayerAgent(player.id, player.nationality ?? player.country ?? "International").id;
      const group = index.get(id) ?? [];
      group.push(player);
      index.set(id, group);
    }
    portfolioCache.set(players, { length: players.length, index });
  }
  const clients = (index.get(agentId) ?? []).filter(p => !p.retired && p.age >= 16);
  return {
    clientCount: clients.length,
    contracted: clients.filter(p => p.clubId !== null).length,
    freeAgents: clients.filter(p => p.clubId === null).length,
    clients: clients.sort((a,b) => b.overall-a.overall || a.name.localeCompare(b.name))
      .map(p => ({ id: p.id, name: p.name, age: p.age, clubId: p.clubId })),
  };
}
