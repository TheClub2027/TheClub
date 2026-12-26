/** Surface the next outstanding contract decisions after earlier ones are resolved. */
export function pendingInboxContracts<T extends { id: string; clubId: string | null; age: number; contractYears: number; overall: number; name: string }>(
  players: readonly T[], clubId: string, season: number, decisions: readonly string[], limit = 8,
): T[] {
  const resolved = new Set(decisions);
  return players.filter(player => player.clubId === clubId && player.age >= 16 && player.contractYears <= 1 &&
    !resolved.has(`contract:${season}:${player.id}`))
    .sort((a, b) => b.overall - a.overall || a.name.localeCompare(b.name))
    .slice(0, Math.max(0, limit));
}
