import type { Fixture, PlayerStats } from "./game";

type Sample = PlayerStats & { total: number; rated: number; clubs: Map<string, number> };

/** Count only league appearances and contributions, including players who moved during the season. */
export function leagueAwardEvidence(fixtures: readonly Fixture[], season: number, positions?: ReadonlyMap<string, string>) {
  const leagues = new Map<string, Map<string, Sample>>();
  for (const fixture of fixtures) {
    if (!fixture.played || fixture.season !== season || !fixture.leagueId ||
        (fixture.competition && fixture.competition !== "league") || fixture.homeGoals === null || fixture.awayGoals === null ||
        !fixture.homePlayerIds?.length || !fixture.awayPlayerIds?.length) continue;
    let league = leagues.get(fixture.leagueId);
    if (!league) { league = new Map(); leagues.set(fixture.leagueId, league); }
    const events = (fixture.events ?? []).filter(event => event.type === "goal");
    for (const [club, ids, conceded] of [[fixture.homeClubId, fixture.homePlayerIds, fixture.awayGoals],
      [fixture.awayClubId, fixture.awayPlayerIds, fixture.homeGoals]] as const) {
      const opponentGoals = events.filter(e => e.clubId && e.clubId !== club).map(e => e.minute);
      const contributions = new Map<string, { goals: number; assists: number }>();
      const contribute = (id: string, kind: "goals" | "assists") => {
        const entry = contributions.get(id) ?? { goals: 0, assists: 0 }; entry[kind]++; contributions.set(id, entry);
      };
      const participants = new Set(ids ?? []);
      const starts = new Map<string, number>();
      const ends = new Map<string, number>();
      const starting = club === fixture.homeClubId ? fixture.homeStartingPlayerIds : fixture.awayStartingPlayerIds;
      for (const id of starting ?? ids ?? []) starts.set(id, 0);
      for (const event of fixture.events ?? []) {
        if (event.clubId !== club) continue;
        if (event.type === "substitution") {
          if (event.playerId) { participants.add(event.playerId); starts.set(event.playerId, event.minute); }
          if (event.playerOffId) ends.set(event.playerOffId, event.minute);
        } else if (event.type === "red-card" && event.playerId) ends.set(event.playerId, event.minute);
      }
      for (const event of events) if (event.clubId === club && event.type === "goal") {
        if (event.playerId) { participants.add(event.playerId); contribute(event.playerId, "goals"); }
        if (event.assistPlayerId) { participants.add(event.assistPlayerId); contribute(event.assistPlayerId, "assists"); }
      }
      for (const id of participants) {
        const sample = league.get(id) ?? { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, minutes: 0, total: 0, rated: 0, clubs: new Map<string, number>() };
        sample.appearances++;
        sample.clubs.set(club, (sample.clubs.get(club) ?? 0) + 1);
        const start = starts.get(id) ?? 0, end = ends.get(id) ?? 90;
        const minutes = Math.max(0, Math.min(90, end) - Math.max(0, start));
        sample.minutes += minutes;
        // A defensive clean sheet requires at least an hour without conceding while on the pitch.
        const position = fixture.playerAnalysisContext?.[id]?.position ?? positions?.get(id);
        const concededWhilePlaying = conceded > 0 && (!opponentGoals.length || opponentGoals.some(minute => minute >= start && minute < end));
        if (minutes >= 60 && !concededWhilePlaying && (position === "GK" || position === "DEF")) sample.cleanSheets++;
        const rating = fixture.playerMatchRatings?.[id];
        if (rating !== undefined && Number.isFinite(rating) && rating >= 0 && rating <= 10) { sample.total += rating; sample.rated++; }
        sample.goals += contributions.get(id)?.goals ?? 0;
        sample.assists += contributions.get(id)?.assists ?? 0;
        league.set(id, sample);
      }
    }
  }
  return leagues;
}

export function awardClub(sample: Sample | undefined) {
  return sample ? [...sample.clubs].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] : undefined;
}
