import { reviewBackgroundCurrentTable, type BackgroundManagerReview } from "@/lib/background-manager-review";
import { initialClubAmbition } from "@/lib/club-ambition";
import { backgroundCountryStandings } from "@/lib/world-season-simulation";
import { WORLD_CLUB_SEEDS, WORLD_LEAGUES } from "@/lib/world-leagues";

const reputation = new Map(WORLD_CLUB_SEEDS.map(club => [club.short, club.reputation]));
const leagues = new Map(WORLD_LEAGUES.map(league => [league.id, league]));
self.onmessage = (event: MessageEvent<{ country: string; season: number; round: number; overrides: Record<string, string>; previous: [string, Pick<BackgroundManagerReview, "pressure">][] }>) => {
  try {
    const { country, season, round, overrides, previous } = event.data;
    const baseline = new Map(previous);
    const tables = backgroundCountryStandings(season, country, round, overrides);
    const reviews = tables.flatMap(table => [...reviewBackgroundCurrentTable(season, table.leagueId, table.rows, baseline,
      (id, leagueId, size) => {
        const league = leagues.get(leagueId);
        if (!league) return Math.ceil(size / 2);
        return initialClubAmbition(id, reputation.get(id) ?? 50, size, league.automaticPromotion || league.promotionPlaces, league.playoffPlaces).target;
      })]);
    self.postMessage({ reviews });
  } catch { self.postMessage({ reviews: [], error: true }); }
};
