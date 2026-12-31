import type { Fixture } from "./game";
import { competitionDisplayName } from "./competition-names";

export type CompetitionPayment = { id: string; season: number; clubId: string; competition: string; reason: string; amount: number };
export type SeasonIncentive = { season: number; clubId: string; competition: string; kind: "League" | "Cup"; target: number; pool: number; playerId?: string; paid?: boolean; resolved?: boolean };

const money = (value: number) => Math.round(value / 1000) * 1000;
/** Relative broadcast markets in the fictional football economy. */
export function leagueMarketFactor(country?: string) {
  if (!country || country === "England") return 1;
  if (["Spain", "Germany", "Italy", "France"].includes(country)) return .82;
  if (["Portugal", "Netherlands", "Brazil", "Argentina", "United States", "Saudi Arabia", "Japan"].includes(country)) return .55;
  if (["Belgium", "Scotland", "Türkiye", "Austria", "Switzerland", "Mexico", "South Korea", "Australia"].includes(country)) return .38;
  return .24;
}

export function leaguePrizeSchedule(tier: number, clubs: number, country?: string) {
  const scale = [0, 80_000_000, 12_000_000, 4_000_000, 1_500_000, 600_000, 250_000][Math.min(6, Math.max(1, tier))];
  const n = Math.max(1, Math.floor(clubs));
  return Array.from({ length: n }, (_, i) => money(scale * leagueMarketFactor(country) * (.18 + .82 * ((n - i) / n) ** 1.65)));
}

export function cupRewardTier(scope?: string, countryTier = 1) {
  return scope === "continental" || !scope ? 0 : scope === "national-cup" ? countryTier : 2;
}

export function cupPrize(tier: number, round: number, totalRounds: number, winner: boolean, final: boolean, name = "", country?: string) {
  const publicName = competitionDisplayName(name);
  const base = /champions cup|crown championship/i.test(publicName) ? 40_000_000 : /continental shield/i.test(publicName) ? 15_000_000 : /conference cup/i.test(publicName) ? 6_000_000 : tier === 0 ? 25_000_000 : [0, 1_200_000, 450_000, 160_000, 65_000, 25_000, 12_000][Math.min(6, Math.max(1, tier))];
  const stage = Math.max(1, Math.min(totalRounds, round));
  return money(base * (tier === 0 ? 1 : leagueMarketFactor(country)) * (.12 + .88 * (stage / Math.max(1, totalRounds)) ** 2) * (final ? winner ? 2 : 1.15 : winner ? 1 : .45));
}

export function competitionPaymentKey(season: number, competition: string, clubId: string, reason: string) {
  return JSON.stringify([season, competition, clubId, reason]);
}

export type MonthlyFootballAward = {
  id: string; month: string; leagueId: string; kind: "Player of the Month" | "Manager of the Month" | "Goal of the Month" | "Young Player of the Month" | "Clean Sheets of the Month" | "Team of the Month";
  winnerId: string; winnerName: string; clubId: string; score: number; fixtureId?: string;
  team?: { playerId: string; playerName: string; clubId: string; position: string; score: number }[];
};

/** Awards use recorded match evidence only, with deterministic tie breaks. */
export function monthlyFootballAwards(fixtures: readonly Fixture[], month: string,
  players: readonly { id: string; name: string; clubId: string | null; age?: number; position?: string }[],
  managers: ReadonlyMap<string, { id: string; name: string }>) {
  const byPlayer = new Map(players.map(p => [p.id, p]));
  const leagues = new Map<string, Fixture[]>();
  for (const f of fixtures) {
    if (!f.played || !f.leagueId || (f.competition && f.competition !== "league") || !f.date.startsWith(month)) continue;
    leagues.set(f.leagueId, [...(leagues.get(f.leagueId) ?? []), f]);
  }
  const awards: MonthlyFootballAward[] = [];
  for (const [leagueId, games] of leagues) {
    const rating = new Map<string, { total: number; count: number; clubId: string }>();
    const results = new Map<string, number>();
    const cleanSheets = new Map<string, number>();
    const goals = new Map<string, { quality: number; fixtureId: string; clubId: string; playerId: string }>();
    for (const f of games) {
      if (f.homeGoals === null || f.awayGoals === null) continue;
      for (const [club, scored, conceded] of [[f.homeClubId, f.homeGoals, f.awayGoals], [f.awayClubId, f.awayGoals, f.homeGoals]] as const)
        results.set(club, (results.get(club) ?? 0) + (scored > conceded ? 3 : scored === conceded ? 1 : 0) + (scored-conceded) * .15);
      for (const [id, value] of Object.entries(f.playerMatchRatings ?? {})) {
        const clubId = f.homePlayerIds?.includes(id) ? f.homeClubId : f.awayPlayerIds?.includes(id) ? f.awayClubId : undefined;
        if (!clubId || !Number.isFinite(value)) continue;
        const r = rating.get(id) ?? { total: 0, count: 0, clubId };
        r.total += value; r.count++; rating.set(id, r);
        if (byPlayer.get(id)?.position === "GK" && (clubId === f.homeClubId ? f.awayGoals : f.homeGoals) === 0)
          cleanSheets.set(id, (cleanSheets.get(id) ?? 0) + 1);
      }
      for (const e of f.events ?? []) if (e.type === "goal" && e.playerId && e.clubId) {
        // Low-xG finishes provide a proxy for exceptional goals when shot detail is available.
        const quality = e.expectedGoals === undefined ? .5 : 1 - Math.max(0, Math.min(1, e.expectedGoals));
        goals.set(e.id, { quality, fixtureId: f.id, clubId: e.clubId, playerId: e.playerId });
      }
    }
    const add = (kind: MonthlyFootballAward["kind"], winnerId: string, winnerName: string, clubId: string, score: number, fixtureId?: string) =>
      awards.push({ id: [month, leagueId, kind].join(":"), month, leagueId, kind, winnerId, winnerName, clubId, score, fixtureId });
    const player = [...rating].filter(([id, r]) => byPlayer.has(id) && r.count >= Math.min(2, games.length))
      .sort((a,b) => (b[1].total / b[1].count + Math.min(1,b[1].count*.12)) - (a[1].total / a[1].count + Math.min(1,a[1].count*.12)) || a[0].localeCompare(b[0]))[0];
    if (player) add("Player of the Month", player[0], byPlayer.get(player[0])!.name, player[1].clubId, Math.round(player[1].total / player[1].count * 10) / 10);
    const young = [...rating].filter(([id]) => (byPlayer.get(id)?.age ?? Infinity) <= 21)
      .sort((a,b) => b[1].total / b[1].count - a[1].total / a[1].count || b[1].count - a[1].count || a[0].localeCompare(b[0]))[0];
    if (young) add("Young Player of the Month", young[0], byPlayer.get(young[0])!.name, young[1].clubId, Math.round(young[1].total / young[1].count * 10) / 10);
    const keeper = [...cleanSheets].sort((a,b) => b[1]-a[1] || ((rating.get(b[0])?.total ?? 0)/(rating.get(b[0])?.count || 1)) - ((rating.get(a[0])?.total ?? 0)/(rating.get(a[0])?.count || 1)) || a[0].localeCompare(b[0]))[0];
    if (keeper && rating.has(keeper[0])) add("Clean Sheets of the Month", keeper[0], byPlayer.get(keeper[0])!.name, rating.get(keeper[0])!.clubId, keeper[1]);
    const team: NonNullable<MonthlyFootballAward["team"]> = [];
    for (const [position, count] of [["GK",1],["DEF",4],["MID",3],["FWD",3]] as const) {
      const candidates = [...rating].filter(([id]) => byPlayer.get(id)?.position === position)
        .sort((a,b) => b[1].total / b[1].count - a[1].total / a[1].count || b[1].count-a[1].count || a[0].localeCompare(b[0])).slice(0,count);
      for (const [id, r] of candidates) team.push({ playerId: id, playerName: byPlayer.get(id)!.name, clubId: r.clubId, position, score: Math.round(r.total/r.count*10)/10 });
    }
    if (team.length === 11) {
      add("Team of the Month", `${month}:${leagueId}:XI`, "League Team of the Month", team[0].clubId, Math.round(team.reduce((sum,p) => sum+p.score,0)/11*10)/10);
      awards[awards.length-1].team = team;
    }
    const manager = [...results].filter(([id]) => managers.has(id)).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0]))[0];
    if (manager) { const m = managers.get(manager[0])!; add("Manager of the Month", m.id, m.name, manager[0], Math.round(manager[1]*10)/10); }
    const goal = [...goals].filter(([, g]) => byPlayer.has(g.playerId)).sort((a,b) => b[1].quality-a[1].quality || a[0].localeCompare(b[0]))[0];
    if (goal) add("Goal of the Month", goal[1].playerId, byPlayer.get(goal[1].playerId)!.name, goal[1].clubId, Math.round(goal[1].quality * 100), goal[1].fixtureId);
  }
  return awards;
}
