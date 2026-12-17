import { getWorldPlayerName } from "./player-names";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { calculatePlayerMarketValue } from "./player-economy";

export const BACKGROUND_ROSTER_POSITIONS = ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD", "GK", "DEF", "MID", "FWD", "DEF", "MID", "FWD"] as const;
type Slot = { clubId: string; shirt: number; position: typeof BACKGROUND_ROSTER_POSITIONS[number] };
type Identity = { id: string; name: string; age: number; ability: number };
export type BackgroundRosterMove = { season: number; playerId: string; playerName: string; fromClubId: string; toClubId: string; fee: number };
type Snapshot = { season: number; slots: Map<string, Identity>; moves: BackgroundRosterMove[]; strengths: Map<string, number>; starters: Set<string> };
type CountryState = { origins: Map<string, Slot>; slots: Slot[]; season: number; snapshots: Map<number, Snapshot> };
const states = new Map<string, CountryState>();
const reputationByClub = new Map(WORLD_CLUB_SEEDS.map(club => [club.short, club.reputation]));

function hash(value: string) {
  let result = 2166136261;
  for (let index = 0; index < value.length; index++) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  return result >>> 0;
}
const key = (slot: Slot) => `${slot.clubId}:${slot.shirt}`;
function playerQuality(origin: Slot) {
  return Math.max(38, Math.min(88, 34 + (reputationByClub.get(origin.clubId) ?? 45) * 0.42
    + hash(`${key(origin)}:quality`) % 18 + (origin.shirt <= 11 ? 5 : 0)));
}
/** Age-adjusted ability follows the player identity through transfers. */
function playerAbility(origin: Slot, season: number) {
  const offset = hash(`${origin.clubId}:${origin.shirt}:career-offset`) % 15;
  const age = 18 + ((season + offset) % 15 + 15) % 15;
  const development = age < 23 ? (age - 18) * 0.85 - 2 : age > 29 ? -(age - 29) * 1.1 : 2;
  return Math.max(35, Math.min(92, playerQuality(origin) + development));
}

function transferFee(player: Identity, origin: Slot, country: string) {
  const ability = playerQuality(origin);
  return calculatePlayerMarketValue(ability, Math.min(99, ability + (player.age < 24 ? 9 : 3)), player.age, country);
}
function identity(origin: Slot, season: number, country: string): Identity {
  const offset = hash(`${origin.clubId}:${origin.shirt}:career-offset`) % 15;
  const cycle = Math.floor((season + offset) / 15);
  const id = `world-history-player-${origin.clubId}-${origin.shirt}-${cycle}`;
  return { id, name: getWorldPlayerName(1_000_000 + hash(id), country), age: 18 + ((season + offset) % 15 + 15) % 15, ability: playerAbility(origin, season) };
}

/** Resolve a deterministic, country-wide roster before the season is played.
 * Like-for-like exchanges preserve squad sizes and carry identities between clubs. */
export function getBackgroundRosterMarket(country: string, season: number): Snapshot {
  if (!Number.isInteger(season) || season < 1) return { season, slots: new Map(), moves: [], strengths: new Map(), starters: new Set() };
  let state = states.get(country);
  if (!state || season < state.season && !state.snapshots.has(season)) {
    const slots = WORLD_CLUB_SEEDS.filter(club => club.country === country).sort((a, b) => a.short.localeCompare(b.short))
      .flatMap(club => BACKGROUND_ROSTER_POSITIONS.map((position, index) => ({ clubId: club.short, shirt: index + 1, position })));
    state = { slots, origins: new Map(slots.map(slot => [key(slot), slot])), season: 0, snapshots: new Map() };
    states.set(country, state);
  }
  while (state.season < season) {
    const year = ++state.season;
    const moves: BackgroundRosterMove[] = [];
    for (const position of ["GK", "DEF", "MID", "FWD"] as const) {
      const candidates = state.slots.filter(slot => slot.position === position
        && identity(state!.origins.get(key(slot))!, year, country).age > 18
        && identity(state!.origins.get(key(slot))!, year, country).age < 32)
        .sort((a, b) => hash(`${country}:${year}:market:${key(a)}`) - hash(`${country}:${year}:market:${key(b)}`) || key(a).localeCompare(key(b)));
      const target = Math.floor(candidates.length * (position === "GK" ? 0.07 : 0.12));
      let exchanges = 0;
      while (candidates.length > 1 && exchanges < target) {
        const first = candidates.shift()!;
        const firstOrigin = state.origins.get(key(first))!;
        // Stronger clubs favour higher-quality recruits, while players may
        // accept a move down the pyramid when their current role is limited.
        let index = -1;
        let bestFit = -Infinity;
        for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex++) {
          const candidate = candidates[candidateIndex];
          if (candidate.clubId === first.clubId) continue;
          const destination = reputationByClub.get(first.clubId) ?? 45;
          const source = reputationByClub.get(candidate.clubId) ?? 45;
          const quality = playerQuality(state.origins.get(key(candidate))!);
          const fit = -Math.abs(quality - (destination * .42 + 42))
            - Math.max(0, source - destination - 15) * .35
            + (hash(`${country}:${year}:${key(first)}:${key(candidate)}`) % 100) / 18;
          if (fit > bestFit) { bestFit = fit; index = candidateIndex; }
        }
        if (index < 0) continue;
        const second = candidates.splice(index, 1)[0];
        const secondOrigin = state.origins.get(key(second))!;
        const firstPlayer = identity(firstOrigin, year, country), secondPlayer = identity(secondOrigin, year, country);
        state.origins.set(key(first), secondOrigin);
        state.origins.set(key(second), firstOrigin);
        moves.push({ season: year, playerId: firstPlayer.id, playerName: firstPlayer.name, fromClubId: first.clubId, toClubId: second.clubId, fee: transferFee(firstPlayer, firstOrigin, country) },
          { season: year, playerId: secondPlayer.id, playerName: secondPlayer.name, fromClubId: second.clubId, toClubId: first.clubId, fee: transferFee(secondPlayer, secondOrigin, country) });
        exchanges++;
      }
    }
    const strengths = new Map<string, number>();
    const starters = new Set<string>();
    const slots = new Map(state.slots.map(slot => [key(slot), identity(state!.origins.get(key(slot))!, year, country)]));
    const groups = new Map<string, Slot[]>();
    for (const slot of state.slots) {
      const group = `${slot.clubId}:${slot.position}`;
      groups.set(group, [...(groups.get(group) ?? []), slot]);
    }
    const totals = new Map<string, number>();
    for (const group of groups.values()) {
      const required = group.filter(slot => slot.shirt <= 11).length;
      const ordered = [...group].sort((a, b) => slots.get(key(b))!.ability - slots.get(key(a))!.ability || a.shirt - b.shirt);
      for (const slot of ordered.slice(0, required)) {
        starters.add(key(slot));
        totals.set(slot.clubId, (totals.get(slot.clubId) ?? 0) + slots.get(key(slot))!.ability);
      }
    }
    for (const [clubId, total] of totals) strengths.set(clubId, total / 11);
    state.snapshots.set(year, { season: year, slots, moves, strengths, starters });
    // Bound memory while retaining recent seasons for history screens.
    if (state.snapshots.size > 4) state.snapshots.delete(state.snapshots.keys().next().value!);
  }
  return state.snapshots.get(season)!;
}

/** Select a balanced matchday eleven with deterministic rotation for recovery. */
export function selectBackgroundLineup(market: Snapshot, clubId: string, fixture: string) {
  const groups = new Map<string, Array<{ key: string; ability: number; shirt: number; score: number }>>();
  BACKGROUND_ROSTER_POSITIONS.forEach((position, index) => {
    const shirt = index + 1;
    const slotKey = clubId + ":" + shirt;
    const player = market.slots.get(slotKey);
    if (!player) return;
    // A small readiness variation allows close competitors to rotate.
    const readiness = (hash(fixture + ":" + clubId + ":" + player.id + ":readiness") % 1000) / 1000;
    const score = player.ability + readiness * 9;
    const group = groups.get(position) ?? [];
    group.push({ key: slotKey, ability: player.ability, shirt, score });
    groups.set(position, group);
  });
  const selected = new Set<string>();
  let total = 0;
  for (const [position, group] of groups) {
    const count = position === "GK" ? 1 : position === "FWD" ? 2 : 4;
    group.sort((a, b) => b.score - a.score || a.shirt - b.shirt);
    for (const player of group.slice(0, count)) {
      selected.add(player.key);
      total += player.ability;
    }
  }
  return { selected, strength: selected.size ? total / selected.size : 0 };
}

export function backgroundFixtureKey(leagueId: string, round: number) {
  return leagueId + ":round:" + round;
}

type LeagueRotation = {
  lineups: Array<{ selected: Set<string>; strength: number; unavailable: Set<string> }>;
  load: Map<string, number>;
};
const rotationCache = new WeakMap<Snapshot, Map<string, LeagueRotation>>();

/** Reconstruct a club's season in chronological order, including recovery and injuries.
 * The same schedule is used for results and archived player records. */
export function getBackgroundLeagueLineup(market: Snapshot, clubId: string, leagueId: string, round: number, minuteLoad = false, calendarDays = false) {
  if (!Number.isInteger(round) || round < 1) throw new RangeError("Round must be a positive integer");
  let cache = rotationCache.get(market);
  if (!cache) { cache = new Map(); rotationCache.set(market, cache); }
  const cacheKey = leagueId + ":" + clubId + (minuteLoad ? ":minutes" : ":starts") + (calendarDays ? ":calendar" : "");
  let rotation = cache.get(cacheKey);
  if (!rotation) { rotation = { lineups: [], load: new Map() }; cache.set(cacheKey, rotation); }
  if (rotation.lineups.length >= round) return rotation.lineups[round - 1];
  const players = BACKGROUND_ROSTER_POSITIONS.flatMap((position, index) => {
    const key = clubId + ":" + (index + 1);
    const player = market.slots.get(key);
    return player ? [{ key, player, position, shirt: index + 1 }] : [];
  });
  const load = rotation.load;
  // Injury dates are derived from the calendar, so a request for any round
  // produces the same result even after the cache has been cleared.
  const unavailableAt = (week: number) => {
    const day = calendarDays ? backgroundFixtureDay(leagueId, week) : 0;
    return new Set(players.filter(({ player }) => {
    if (calendarDays) {
      const block = Math.floor(day / 35);
      for (let period = Math.max(0, block - 1); period <= block; period++) {
        const seed = market.season + ":" + player.id + ":medical-block:" + period;
        if (hash(seed) % 10000 >= 630) continue;
        const onset = period * 35 + hash(seed + ":onset") % 35;
        const duration = 3 + hash(seed + ":duration") % 32;
        if (onset <= day && onset + duration > day) return true;
      }
      return false;
    }
    for (let onset = Math.max(1, week - 4); onset <= week; onset++) {
      const roll = hash(market.season + ":" + leagueId + ":" + player.id + ":injury:" + onset) % 1000;
      const duration = 1 + hash(market.season + ":" + player.id + ":duration:" + onset) % 5;
      if (roll < 24 && onset + duration > week) return true;
    }
    return false;
  }).map(({ key }) => key));
  };
  // Rebuild load from cached selections. Injury availability is independent
  // of selection, including for players who were already on the bench.
  while (rotation.lineups.length < round) {
    const week = rotation.lineups.length + 1;
    const unavailable = unavailableAt(week);
    const gap = calendarDays && week > 1 ? backgroundFixtureDay(leagueId, week) - backgroundFixtureDay(leagueId, week - 1) : 7;
    const recoveryFactor = Math.pow(.56, gap / 7);
    const selected = new Set<string>();
    let total = 0;
    for (const position of ["GK", "DEF", "MID", "FWD"] as const) {
      const count = position === "GK" ? 1 : position === "FWD" ? 2 : 4;
      const candidates = players.filter(item => item.position === position && !unavailable.has(item.key))
        .map(item => ({ ...item, score: item.player.ability - (load.get(item.key) ?? 0) * 4
          + (hash(market.season + ":" + leagueId + ":" + week + ":" + item.player.id + ":form") % 1000) / 250 }))
        .sort((a, b) => b.score - a.score || a.shirt - b.shirt);
      for (const item of candidates.slice(0, count)) selected.add(item.key);
    }
    // Emergency players fill vacant positions where possible.
    if (selected.size < 11) {
      const bench = players.filter(item => !unavailable.has(item.key) && !selected.has(item.key))
        .sort((a, b) => b.player.ability - a.player.ability || a.shirt - b.shirt);
      for (const item of bench.slice(0, 11 - selected.size)) selected.add(item.key);
    }
    const changes = minuteLoad ? planBackgroundSubstitutions(market, clubId, leagueId, week, { selected, unavailable }) : [];
    for (const { key, player } of players) {
      if (selected.has(key)) total += player.ability;
      const entering = changes.find(change => change.in === key);
      const leaving = changes.find(change => change.out === key);
      const minutes = selected.has(key) ? (leaving?.minute ?? 90) : entering ? 90 - entering.minute : 0;
      load.set(key, (load.get(key) ?? 0) * recoveryFactor + minutes / 90);
    }
    rotation.lineups.push({ selected, strength: selected.size ? total / 11 : 0, unavailable });
  }
  return rotation.lineups[round - 1];
}

/** Release temporary fixture selections after a country has been simulated. */
export function releaseBackgroundLeagueLineups(market: Snapshot) {
  rotationCache.delete(market);
}

export type BackgroundSubstitution = { minute: number; out: string; in: string };
/** Build a deterministic substitution schedule from available squad players. */
export function getBackgroundSubstitutions(market: Snapshot, clubId: string, leagueId: string, round: number, minuteLoad = false, calendarDays = false) {
  const lineup = getBackgroundLeagueLineup(market, clubId, leagueId, round, minuteLoad, calendarDays);
  return planBackgroundSubstitutions(market, clubId, leagueId, round, lineup);
}

function planBackgroundSubstitutions(market: Snapshot, clubId: string, leagueId: string, round: number, lineup: { selected: ReadonlySet<string>; unavailable: ReadonlySet<string> }) {
  const active = new Set(lineup.selected);
  const bench = BACKGROUND_ROSTER_POSITIONS.flatMap((position, index) => {
    const key = clubId + ":" + (index + 1);
    const player = market.slots.get(key);
    return player && !active.has(key) && !lineup.unavailable.has(key) ? [{ key, position, player }] : [];
  }).sort((a, b) => b.player.ability - a.player.ability || a.key.localeCompare(b.key));
  const changes: BackgroundSubstitution[] = [];
  const seed = market.season + ":" + leagueId + ":" + round + ":" + clubId;
  const count = 2 + hash(seed + ":count") % 4;
  for (let index = 0; index < count; index++) {
    const choices = bench.filter(item => item.position !== "GK" && !changes.some(change => change.in === item.key));
    if (!choices.length) break;
    const incoming = choices[hash(seed + ":bench:" + index) % Math.min(choices.length, 3)];
    const outgoing = [...active].filter(key => {
      const shirt = Number(key.split(":").at(-1));
      return shirt >= 1 && BACKGROUND_ROSTER_POSITIONS[shirt - 1] === incoming.position && !changes.some(change => change.in === key);
    }).sort((a, b) => (market.slots.get(a)?.ability ?? 0) - (market.slots.get(b)?.ability ?? 0) || a.localeCompare(b));
    if (!outgoing.length) continue;
    const minute = Math.min(89, 57 + index * 6 + hash(seed + ":minute:" + index) % 5);
    const change = { minute, out: outgoing[0], in: incoming.key };
    changes.push(change);
    active.delete(change.out);
    active.add(change.in);
  }
  return changes;
}

export function backgroundPlayersAtMinute(starters: ReadonlySet<string>, changes: readonly BackgroundSubstitution[], minute: number) {
  const active = new Set(starters);
  for (const change of changes) {
    if (change.minute > minute) break;
    active.delete(change.out);
    active.add(change.in);
  }
  return active;
}

/** Stable goal times allow both teams' substitutions and clean sheets to agree. */
export function backgroundGoalMinutes(season: number, leagueId: string, round: number, clubId: string, goals: number) {
  return Array.from({ length: goals }, (_, index) => 1 + hash(season + ":" + leagueId + ":" + round + ":" + clubId + ":goal:" + index) % 90).sort((a, b) => a - b);
}

/** Relative season days, including midweek rounds and a winter break. */
export function backgroundFixtureDay(leagueId: string, round: number) {
  if (!Number.isInteger(round) || round < 1) throw new RangeError("Round must be positive");
  if (leagueId.startsWith("national-cup-")) return 21 + (round - 1) * 28;
  const offset = hash(leagueId) % 5;
  const intervals = round - 1;
  const shortResidue = ((4 - offset) % 6 + 6) % 6;
  const longResidue = (shortResidue + 1) % 6;
  const count = (residue: number) => intervals < residue + 1 ? 0 : 1 + Math.floor((intervals - residue - 1) / 6);
  return intervals * 7 - count(shortResidue) * 4 + count(longResidue) * 4 + (round >= 20 ? 10 : 0);
}
