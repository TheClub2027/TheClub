import type { Fixture } from "./game";

/** Match ratings are captured at full time. Keep separate league samples for transfers. */
export function leagueSeasonRatings(fixtures: readonly Fixture[], season: number) {
  const leagues = new Map<string, Map<string, { total: number; appearances: number }>>();
  for (const fixture of fixtures) {
    if (!fixture.played || fixture.season !== season || !fixture.leagueId ||
        (fixture.competition && fixture.competition !== "league")) continue;
    if (!fixture.playerMatchRatings) continue;
    let players = leagues.get(fixture.leagueId);
    if (!players) { players = new Map(); leagues.set(fixture.leagueId, players); }
    for (const [id, rating] of Object.entries(fixture.playerMatchRatings)) {
      if (!Number.isFinite(rating) || rating < 0 || rating > 10) continue;
      const sample = players.get(id) ?? { total: 0, appearances: 0 };
      sample.total += rating; sample.appearances++; players.set(id, sample);
    }
  }
  return leagues;
}

/** Shrink small samples toward a neutral rating. Legacy saves retain their fallback. */
export function seasonRatingScore(sample: { total: number; appearances: number } | undefined, fallback: number) {
  if (!sample?.appearances) return fallback;
  const average = sample.total / sample.appearances * 10;
  const confidence = Math.min(1, sample.appearances / 10);
  return Math.round(Math.max(35, Math.min(99, average * confidence + 62 * (1 - confidence))));
}
