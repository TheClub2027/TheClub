import type { InternationalFixture, Player } from "./game";

/** International goals are recorded on fixtures, including multiple goals by one player. */
export function internationalGoalLeaders(fixtures: readonly InternationalFixture[], players: readonly Pick<Player, "id" | "name" | "nationality">[], countries?: ReadonlySet<string>) {
  const directory = new Map(players.map(p => [p.id, p]));
  const goals = new Map<string, { id: string; name: string; country: string; goals: number }>();
  for (const fixture of fixtures) {
    if (!fixture.played) continue;
    for (const [ids, country] of [[fixture.homeScorerIds, fixture.homeCountry], [fixture.awayScorerIds, fixture.awayCountry]] as const) {
      if (countries && !countries.has(country)) continue;
      for (const id of ids ?? []) {
        const player = directory.get(id);
        const entry = goals.get(id) ?? { id, name: player?.name ?? "Unknown player", country, goals: 0 };
        entry.goals++;
        goals.set(id, entry);
      }
    }
  }
  return [...goals.values()].sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).slice(0, 20);
}
