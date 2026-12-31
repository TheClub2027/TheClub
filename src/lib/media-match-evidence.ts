import type { Fixture, Player } from "./game";

/** Measure under-22 minutes using the player's age on the match date. */
export function youthMatchMinutes(fixture: Fixture, clubId: string, players: ReadonlyMap<string, Pick<Player, "age" | "dateOfBirth">>, currentSeason: number): number | undefined {
  const home = fixture.homeClubId === clubId;
  if (!home && fixture.awayClubId !== clubId) return undefined;
  const ids = home ? fixture.homePlayerIds : fixture.awayPlayerIds;
  if (!ids?.length) return undefined;
  const date = new Date(fixture.date + "T12:00:00Z");
  if (!Number.isFinite(date.getTime())) return undefined;
  let total = 0;
  for (const id of new Set(ids)) {
    const player = players.get(id);
    if (!player) return undefined;
    const born = player.dateOfBirth ? new Date(player.dateOfBirth + "T12:00:00Z") : null;
    const age = born && Number.isFinite(born.getTime())
      ? date.getUTCFullYear() - born.getUTCFullYear() - Number(date.getUTCMonth() < born.getUTCMonth()
        || date.getUTCMonth() === born.getUTCMonth() && date.getUTCDate() < born.getUTCDate())
      : player.age - Math.max(0, currentSeason - fixture.season);
    if (!Number.isFinite(age) || age < 0 || age > 80) return undefined;
    if (age > 21) continue;
    const events = (fixture.events ?? []).filter(e => e.clubId === clubId);
    const entered = events.filter(e => e.type === "substitution" && e.playerId === id).reduce((n,e) => Math.min(n, e.minute), 90);
    const isSub = events.some(e => e.type === "substitution" && e.playerId === id);
    const left = events.filter(e => e.type === "substitution" && e.playerOffId === id || e.type === "red-card" && e.playerId === id)
      .reduce((n,e) => Math.min(n, e.minute), 90);
    total += Math.max(0, Math.min(90, left) - (isSub ? Math.max(0, entered) : 0));
  }
  return total;
}
