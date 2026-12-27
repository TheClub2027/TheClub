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

