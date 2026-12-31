type KeeperCandidate = {
  id: string; position: string; overall: number;
  attributes?: { handling?: number; reactions?: number; positioning?: number; composure?: number };
};

/** A side still needs a goalkeeper after a dismissal or injury. Keep the
 * selected player's identity and attributes while assigning the match role. */
export function ensureMatchGoalkeeper<T extends KeeperCandidate>(players: readonly T[]): T[] {
  if (!players.length || players.some(player => player.position === "GK")) return [...players];
  const quality = (player: T) => {
    const a = player.attributes;
    return ((a?.handling ?? player.overall) * 2 + (a?.reactions ?? player.overall)
      + (a?.positioning ?? player.overall) + (a?.composure ?? player.overall)) / 5;
  };
  const chosen = [...players].sort((a, b) => quality(b) - quality(a) || a.id.localeCompare(b.id))[0];
  return players.map(player => player.id === chosen.id ? { ...player, position: "GK" } : player);
}
