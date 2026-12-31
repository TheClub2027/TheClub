import type { AIManagerChange } from "./game";

export type HistoricalManagerIdentity = { id: string; name: string };

/** Resolve the manager in charge during a season, including changes recorded at rollover. */
export function backgroundManagersForSeason(changes: readonly AIManagerChange[], season: number, round = Infinity): Record<string, HistoricalManagerIdentity | null> {
  const byClub = new Map<string, AIManagerChange[]>();
  for (const change of changes) {
    const list = byClub.get(change.clubId) ?? [];
    list.push(change); byClub.set(change.clubId, list);
  }
  return Object.fromEntries([...byClub].map(([clubId, list]) => {
    list.sort((a, b) => a.season - b.season || a.round - b.round || a.id.localeCompare(b.id));
    const latest = list.findLast(change => change.season < season || (change.season === season && change.round <= round));
    const id = latest ? latest.incomingManagerId : list[0].outgoingManagerId;
    const name = latest ? latest.incomingManagerName : list[0].outgoingManagerName;
    return [clubId, id === "vacant" ? null : { id, name }];
  }));
}
