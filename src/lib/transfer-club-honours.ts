/** Count recorded honours since an agreement, including simulated world leagues. */
export function transferClubHonours(
  clubId: string, fromSeason: number,
  leagues: readonly { season: number; leagueId: string; table: readonly { clubId?: string; position: number }[] }[],
  cups: readonly { season: number; name: string; winnerClubId?: string; final?: { date: string } }[],
  world: readonly { season: number; champions: readonly string[]; nationalCup?: { competition: string; championClubId: string }; leagueCup?: { competition: string; championClubId: string } }[],
  agreedDate?: string
) {
  const titles = new Set<string>();
  const cupWins = new Set<string>();
  for (const league of leagues) {
    if (league.season >= fromSeason && league.table.some(row => row.clubId === clubId && row.position === 1))
      titles.add(`${league.season}:${league.leagueId}`);
  }
  for (const summary of world) {
    if (summary.season < fromSeason) continue;
    // Only one title per club per season is possible in the league pyramid.
    if (summary.champions.includes(clubId) && ![...titles].some(key => key.startsWith(summary.season + ":")))
      titles.add(`${summary.season}:world:${clubId}`);
    for (const cup of [summary.nationalCup, summary.leagueCup]) {
      if (cup?.championClubId === clubId) cupWins.add(`${summary.season}:${cup.competition}`);
    }
  }
  for (const cup of cups) {
    if (cup.season >= fromSeason && cup.winnerClubId === clubId
      && !(cup.season === fromSeason && agreedDate && cup.final?.date && cup.final.date < agreedDate)) cupWins.add(`${cup.season}:${cup.name}`);
  }
  return { leagueTitles: titles.size, cupWins: cupWins.size };
}
