export type ShootoutPlayer = { id: string; name: string; position: string; overall: number; attributes?: { finishing?: number; composure?: number; reactions?: number; positioning?: number; handling?: number } };
export type ShootoutKick = { clubId: string; playerId: string; playerName: string; goalkeeperId?: string; scored: boolean; round: number };
export type ShootoutResult = { home: number; away: number; kicks: ShootoutKick[] };

export function shootoutEligiblePlayers<T extends ShootoutPlayer>(starters: readonly T[],
  substitutions: readonly { minute: number; playerOffId: string; playerOnId: string }[],
  dismissals: readonly { minute: number; playerId?: string }[], lookup: (id: string) => T | undefined) {
  const active = new Map(starters.map(p => [p.id, p]));
  const incidents = [
    ...substitutions.map(s => ({ minute: s.minute, off: s.playerOffId, on: s.playerOnId })),
    ...dismissals.filter(d => d.playerId).map(d => ({ minute: d.minute, off: d.playerId!, on: undefined })),
  ].sort((a, b) => a.minute - b.minute || Number(Boolean(a.on)) - Number(Boolean(b.on)));
  for (const incident of incidents) {
    if (!active.has(incident.off)) continue;
    active.delete(incident.off);
    const incoming = incident.on ? lookup(incident.on) : undefined;
    if (incoming && !active.has(incoming.id)) active.set(incoming.id, incoming);
  }
  return [...active.values()];
}

/** A shootout is taken by eligible players, with the designated taker first.
 * Reduce to equate before choosing the remaining order. */
export function shootoutOrder(players: readonly ShootoutPlayer[], size: number, designated?: string) {
  const quality = (p: ShootoutPlayer) => (p.attributes?.finishing ?? p.overall) * .58 + (p.attributes?.composure ?? p.overall) * .42;
  const unique = [...new Map(players.map(p => [p.id, p])).values()];
  const ranked = unique.sort((a, b) => Number(b.id === designated) - Number(a.id === designated)
    || Number(a.position === "GK") - Number(b.position === "GK") || quality(b) - quality(a) || a.id.localeCompare(b.id));
  // The goalkeeper remains eligible, even when a team must reduce its numbers.
  if (ranked.length <= size) return ranked;
  const keeper = ranked.find(p => p.position === "GK");
  const reduced = ranked.slice(0, Math.max(0, size));
  if (keeper && size > 0 && !reduced.includes(keeper)) reduced[reduced.length - 1] = keeper;
  return reduced;
}

export function simulatePenaltyShootout(input: {
  homeId: string; awayId: string; homePlayers: readonly ShootoutPlayer[]; awayPlayers: readonly ShootoutPlayer[];
  homeTaker?: string; awayTaker?: string; probability: (taker: ShootoutPlayer, keeper?: ShootoutPlayer) => number; random: () => number;
}): ShootoutResult | null {
  const size = Math.min(new Set(input.homePlayers.map(p => p.id)).size, new Set(input.awayPlayers.map(p => p.id)).size);
  if (!size) return null;
  const home = shootoutOrder(input.homePlayers, size, input.homeTaker), away = shootoutOrder(input.awayPlayers, size, input.awayTaker);
  const homeKeeper = home.find(p => p.position === "GK"), awayKeeper = away.find(p => p.position === "GK");
  const kicks: ShootoutKick[] = [];
  let h = 0, a = 0;
  const take = (side: "home" | "away", round: number, scored?: boolean) => {
    const order = side === "home" ? home : away;
    const player = order[(round - 1) % order.length];
    const keeper = side === "home" ? awayKeeper : homeKeeper;
    const goal = scored ?? input.random() < input.probability(player, keeper);
    kicks.push({ clubId: side === "home" ? input.homeId : input.awayId, playerId: player.id, playerName: player.name,
      ...(keeper ? { goalkeeperId: keeper.id } : {}), scored: goal, round });
    if (goal) side === "home" ? h++ : a++;
  };
  for (let round = 1; round <= 5; round++) {
    take("home", round);
    if (h > a + (6 - round) || a > h + (5 - round)) return { home: h, away: a, kicks };
    take("away", round);
    if (h > a + (5 - round) || a > h + (5 - round)) return { home: h, away: a, kicks };
  }
  for (let round = 6; h === a; round++) {
    if (round < 106) { take("home", round); take("away", round); continue; }
    // Bound pathological random streams. Sample the next pair conditional on
    // one side scoring, preserving an actual decisive pair of kicks.
    const hp = input.probability(home[(round - 1) % home.length], awayKeeper);
    const ap = input.probability(away[(round - 1) % away.length], homeKeeper);
    const homeWins = input.random() < hp * (1 - ap) / Math.max(.000001, hp * (1 - ap) + ap * (1 - hp));
    take("home", round, homeWins); take("away", round, !homeWins);
  }
  return { home: h, away: a, kicks };
}
