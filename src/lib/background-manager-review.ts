import { stakeholderTraits } from "./football-stakeholders";
import type { WorldLeagueSeasonSummary } from "./world-season-simulation";

export type BackgroundManagerReview = {
  pressure: number;
  season: number;
  position: number;
  target: number;
  leagueId: string;
};

export type BackgroundLiveStanding = { clubId: string; played: number; wins: number; draws: number; losses: number };

/** Owners allow a new appointment time to settle and differ in their tolerance. */
export function backgroundBoardDecision(clubId: string, pressure: number, reputation: number, vacant: boolean, tenureSeasons: number) {
  if (vacant) return "appoint" as const;
  const traits = stakeholderTraits(`owner:${clubId}`);
  const threshold = Math.max(62, Math.min(94, 84 - (reputation - 50) * .22 + (traits.patience - 55) / 5));
  return tenureSeasons >= 1 && pressure >= threshold ? "dismiss" as const : "continue" as const;
}

/** Assess only matches already played, tempering early-season swings with the prior review. */
export function reviewBackgroundCurrentTable(
  season: number, leagueId: string, rows: readonly BackgroundLiveStanding[],
  previous: ReadonlyMap<string, Pick<BackgroundManagerReview, "pressure">>,
  targetFor: (clubId: string, leagueId: string, size: number) => number,
): Map<string, BackgroundManagerReview> {
  const result = new Map<string, BackgroundManagerReview>();
  rows.forEach((row, index) => {
    if (!row.played) return;
    const target = Math.max(1, Math.min(rows.length, targetFor(row.clubId, leagueId, rows.length)));
    const traits = stakeholderTraits(`owner:${row.clubId}`);
    const prior = previous.get(row.clubId)?.pressure ?? 24;
    const rate = (row.wins * 3 + row.draws) / (row.played * 3);
    const confidence = Math.min(1, row.played / 12);
    const gap = (index + 1 - target) / Math.max(2, rows.length / 5);
    const signal = gap * (11 + traits.ambition / 12) + (.45 - rate) * 10 - (traits.patience - 55) / 8;
    const pressure = Math.round(Math.max(2, Math.min(98, prior * (1 - confidence * .45) + 24 * confidence * .45 + signal * confidence)));
    result.set(row.clubId, { pressure, season, position: index + 1, target, leagueId });
  });
  return result;
}

/** Review completed background seasons using the same archived results shown in club history. */
export function reviewBackgroundManagers(
  history: readonly WorldLeagueSeasonSummary[],
  currentSeason: number,
  targetFor: (clubId: string, leagueId: string, size: number) => number,
): Map<string, BackgroundManagerReview> {
  const reviews = new Map<string, BackgroundManagerReview>();
  const seasons = [...new Set(history.filter(s => s.season < currentSeason && s.tables).map(s => s.season))]
    .sort((a, b) => b - a).slice(0, 4);
  const included = new Set(seasons);
  for (const season of seasons.reverse()) {
    for (const summary of history) {
      if (summary.season !== season || !included.has(season)) continue;
      for (const table of summary.tables ?? []) {
        table.rows.forEach(([clubId, wins, draws, losses], index) => {
          const previous = reviews.get(clubId);
          const traits = stakeholderTraits(`owner:${clubId}`);
          const target = Math.max(1, Math.min(table.rows.length, targetFor(clubId, table.leagueId, table.rows.length)));
          const played = wins + draws + losses;
          if (!played) return;
          const gap = (index + 1 - target) / Math.max(2, table.rows.length / 5);
          const pointsRate = (wins * 3 + draws) / (played * 3);
          const outcome = gap * (11 + traits.ambition / 12) + (0.45 - pointsRate) * 10;
          const patience = (traits.patience - 55) / 8;
          const movement = summary.relegatedClubIds.includes(clubId) ? 12 : summary.promotedClubIds.includes(clubId) ? -10 : 0;
          const pressure = Math.round(Math.max(2, Math.min(98,
            (previous?.pressure ?? 24) * .65 + 24 * .35 + Math.max(-24, Math.min(28, outcome)) - patience + movement)));
          reviews.set(clubId, { pressure, season, position: index + 1, target, leagueId: table.leagueId });
        });
      }
    }
  }
  return reviews;
}
