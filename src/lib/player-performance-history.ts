import type { Career, Fixture } from "./game";

export type PerformanceScope = "Last 5" | "Last 10" | "Last 20" | "Current Season" | "Previous Season" | "Previous 3 Seasons" | "All Recorded";
export function playerPerformanceHistory(career: Career, playerId: string, scope: PerformanceScope, venue: "All" | "Home" | "Away", competition: "All" | "League" | "Cup" | "Friendly") {
  const fixtures = new Map<string, Fixture>();
  for (const f of [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? []), ...(career.matchArchive ?? [])]) {
    if (!f.played || !(f.homePlayerIds?.includes(playerId) || f.awayPlayerIds?.includes(playerId))) continue;
    const old = fixtures.get(f.id);
    if (!old || (f.events?.length ?? 0) > (old.events?.length ?? 0)) fixtures.set(f.id, f);
  }
  let rows = [...fixtures.values()].filter(f => {
    const home = f.homePlayerIds?.includes(playerId) ?? false;
    if (venue !== "All" && home !== (venue === "Home")) return false;
    const kind = f.competition ?? "league";
    if (competition === "League" && kind !== "league" || competition === "Cup" && kind !== "national-cup" && kind !== "continental-cup" || competition === "Friendly" && kind !== "friendly") return false;
    if (scope === "Current Season" && f.season !== career.season || scope === "Previous Season" && f.season !== career.season - 1
      || scope === "Previous 3 Seasons" && (f.season >= career.season || f.season < career.season - 3)) return false;
    return true;
  }).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  const limit = scope === "Last 5" ? 5 : scope === "Last 10" ? 10 : scope === "Last 20" ? 20 : Infinity;
  rows = rows.slice(0, limit);
  return rows.map(f => ({
    id: f.id, date: f.date, competition: f.competitionName ?? f.competition ?? "League",
    home: f.homePlayerIds?.includes(playerId) ?? false,
    started: f.homeStartingPlayerIds || f.awayStartingPlayerIds ? Boolean(f.homeStartingPlayerIds?.includes(playerId) || f.awayStartingPlayerIds?.includes(playerId)) : null,
    goals: f.events ? f.events.filter(e => e.type === "goal" && e.playerId === playerId).length : null,
    assists: f.events ? f.events.filter(e => e.type === "goal" && e.assistPlayerId === playerId).length : null,
    opponentId: f.homePlayerIds?.includes(playerId) ? f.awayClubId : f.homeClubId,
  }));
}
