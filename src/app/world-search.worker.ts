import { searchWorldPlayerNames } from "../lib/world-database";

self.onmessage = async (event: MessageEvent<{ query: string; excluded: string[]; requestId: number }>) => {
  const { query, excluded, requestId } = event.data;
  try {
    if (query.length < 3 || query.length > 100) {
      self.postMessage({ requestId, query, players: [] });
      return;
    }
    const players = await searchWorldPlayerNames(query, new Set(excluded), 8);
    self.postMessage({ requestId, query, players: players.map(p => ({
      id: p.id, name: p.name, position: p.position, nationality: p.nationality,
    })) });
  } catch {
    self.postMessage({ requestId, error: true });
  }
};
