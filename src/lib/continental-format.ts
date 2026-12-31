import type { Fixture } from "./game";

/** A balanced league phase: each club meets different opponents and hosts half. */
export function continentalLeagueDraw(entrants: readonly string[], rounds: 6 | 8) {
  if (entrants.length !== 36 || new Set(entrants).size !== 36) return [];
  // Rotate a round-robin draw from interleaved coefficient pots.
  const order = Array.from({ length: 9 }, (_, i) => Array.from({ length: 4 }, (_, pot) => entrants[pot * 9 + i])).flat();
  const ties: { round: number; home: string; away: string }[] = [];
  for (let round = 1; round <= rounds; round++) {
    for (let i = 0; i < 18; i++) ties.push({ round, home: order[i], away: order[35-i] });
    order.splice(1, 0, order.pop()!);
  }
  // Every club has even degree. Orient each Euler circuit to balance venues.
  const adjacency = new Map<string, number[]>();
  ties.forEach((tie, i) => { for (const id of [tie.home, tie.away]) adjacency.set(id, [...(adjacency.get(id) ?? []), i]); });
  const used = new Set<number>();
  for (const id of entrants) {
    const stack = [id];
    while (stack.length) {
      const from = stack[stack.length-1], edges = adjacency.get(from) ?? [];
      const edge = edges.find(i => !used.has(i));
      if (edge === undefined) { stack.pop(); continue; }
      used.add(edge);
      const tie = ties[edge];
      if (tie.home !== from) [tie.home, tie.away] = [tie.away, tie.home];
      stack.push(tie.away);
    }
  }
  return ties;
}

export function continentalStandings(ids: readonly string[], fixtures: readonly Pick<Fixture, "homeClubId" | "awayClubId" | "played" | "homeGoals" | "awayGoals">[]) {
  const rows = new Map(ids.map((id, seed) => [id, { id, seed, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]));
  for (const f of fixtures) {
    if (!f.played || f.homeGoals === null || f.awayGoals === null) continue;
    const home = rows.get(f.homeClubId), away = rows.get(f.awayClubId);
    if (!home || !away || home === away) continue;
    home.played++; away.played++;
    home.goalsFor += f.homeGoals; home.goalsAgainst += f.awayGoals;
    away.goalsFor += f.awayGoals; away.goalsAgainst += f.homeGoals;
    if (f.homeGoals === f.awayGoals) { home.draws++; away.draws++; home.points++; away.points++; }
    else if (f.homeGoals > f.awayGoals) { home.wins++; away.losses++; home.points += 3; }
    else { away.wins++; home.losses++; away.points += 3; }
  }
  return [...rows.values()].sort((a,b) => b.points-a.points || (b.goalsFor-b.goalsAgainst)-(a.goalsFor-a.goalsAgainst) || b.goalsFor-a.goalsFor || b.wins-a.wins || a.seed-b.seed);
}

export function continentalPhase(round: number, leagueRounds: number) {
  if (round <= leagueRounds) return "League phase";
  const index = round - leagueRounds - 1;
  return ["Knockout play-off · 1st leg", "Knockout play-off · 2nd leg", "Round of 16 · 1st leg", "Round of 16 · 2nd leg", "Quarter-final · 1st leg", "Quarter-final · 2nd leg", "Semi-final · 1st leg", "Semi-final · 2nd leg", "Final"][index] ?? "Final";
}

export function continentalKnockoutPairs(ranked: readonly string[], _playoff: boolean) {
  const count = ranked.length / 2;
  return Array.from({ length: count }, (_, i) => [ranked[i], ranked[ranked.length - 1 - i]] as const)
    .filter(([a,b]) => Boolean(a && b && a !== b));
}
