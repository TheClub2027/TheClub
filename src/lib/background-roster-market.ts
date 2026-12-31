import { getBackgroundRosterMarket as getLegacyBackgroundRosterMarket } from "./background-roster-market-legacy";
import { getWorldPlayerName } from "./player-names";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import { calculatePlayerMarketValue } from "./player-economy";

export const BACKGROUND_ROSTER_POSITIONS = ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD", "GK", "DEF", "MID", "FWD", "DEF", "MID", "FWD"] as const;
type Slot = { clubId: string; shirt: number; position: typeof BACKGROUND_ROSTER_POSITIONS[number] };
type Identity = { id: string; name: string; age: number; ability: number };
export type BackgroundRosterMove = { season: number; playerId: string; playerName: string; fromClubId: string; toClubId: string; fee: number; kind?: "Transfer" | "Free transfer" | "Loan" | "Loan return" };
type MarketAccount = { opening: number; allocation: number; paid: number; received: number; closing: number };
type Snapshot = { accounts?: Map<string, MarketAccount>; season: number; slots: Map<string, Identity>; rosters: Map<string, Slot[]>; moves: BackgroundRosterMove[]; strengths: Map<string, number>; starters: Set<string> };
type CountryState = { origins: Map<string, Slot>; slots: Slot[]; season: number; snapshots: Map<number, Snapshot>; cash: Map<string, number>; loans: { origin: Slot; parent: string; borrower: string; returnSeason: number }[] };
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
/** Each original squad place has a staggered career length and a new youth intake after retirement. */
function careerAge(origin: Slot, season: number) {
  const duration = 14 + hash(key(origin) + ":career-length") % 7;
  const offset = hash(key(origin) + ":career-offset") % duration;
  const elapsed = season + offset;
  return { age: 17 + elapsed % duration, generation: Math.floor(elapsed / duration) };
}
/** Age-adjusted ability follows the player identity through transfers. */
function playerAbility(origin: Slot, season: number) {
  const { age } = careerAge(origin, season);
  const development = age < 23 ? (age - 18) * 0.85 - 2 : age > 29 ? -(age - 29) * 1.1 : 2;
  return Math.max(35, Math.min(92, playerQuality(origin) + development));
}

function transferFee(player: Identity, origin: Slot, country: string) {
  const ability = playerQuality(origin);
  return calculatePlayerMarketValue(ability, Math.min(99, ability + (player.age < 24 ? 9 : 3)), player.age, country);
}
function identity(origin: Slot, season: number, country: string): Identity {
  const { age, generation } = careerAge(origin, season);
  const id = `world-history-player-${origin.clubId}-${origin.shirt}-${generation}`;
  return { id, name: getWorldPlayerName(1_000_000 + hash(id), country), age, ability: playerAbility(origin, season) };
}

/** Resolve a deterministic, country-wide roster before the season is played.
 * Independent moves carry identities between clubs and respect squad needs. */
function getModernBackgroundRosterMarket(country: string, season: number): Snapshot {
  if (!Number.isInteger(season) || season < 1) return { season, slots: new Map(), rosters: new Map(), moves: [], strengths: new Map(), starters: new Set() };
  let state = states.get(country);
  if (!state || season < state.season && !state.snapshots.has(season)) {
    const slots = WORLD_CLUB_SEEDS.filter(club => club.country === country).sort((a, b) => a.short.localeCompare(b.short))
      .flatMap(club => BACKGROUND_ROSTER_POSITIONS.map((position, index) => ({ clubId: club.short, shirt: index + 1, position })));
    state = { slots, origins: new Map(slots.map(slot => [key(slot), slot])), season: 0, snapshots: new Map(), cash: new Map(), loans: [] };
    states.set(country, state);
  }
  while (state.season < season) {
    const year = ++state.season;
    const moves: BackgroundRosterMove[] = [];
    // One-way moves let clubs build different squad sizes. Each player can move
    // once per season, and the source and destination must remain viable.
    const byClub = new Map<string, Slot[]>();
    for (const slot of state.slots) byClub.set(slot.clubId, [...(byClub.get(slot.clubId) ?? []), slot]);
    const accounts = new Map<string, MarketAccount>();
    for (const clubId of byClub.keys()) {
      const reputation = reputationByClub.get(clubId) ?? 45;
      const annual = Math.round(Math.max(500000, Math.pow(reputation / 45, 4) * 3500000));
      const opening = (state.cash.get(clubId) ?? annual * 2) + Math.round(annual * .65);
      accounts.set(clubId, { opening, allocation: Math.min(opening, annual), paid: 0, received: 0, closing: opening });
    }
    // Return temporary registrations before the next market opens.
    for (const loan of state.loans.filter(l => l.returnSeason <= year)) {
      const current = state.slots.find(slot => state!.origins.get(key(slot)) === loan.origin);
      if (!current) continue;
      const borrower = byClub.get(current.clubId)!;
      const parent = byClub.get(loan.parent)!;
      const used = new Set(parent.map(s => s.shirt));
      let shirt = 1; while (used.has(shirt)) shirt++;
      const returned: Slot = { clubId: loan.parent, shirt, position: current.position };
      state.origins.delete(key(current)); state.origins.set(key(returned), loan.origin);
      byClub.set(current.clubId, borrower.filter(s => s !== current)); parent.push(returned);
      state.slots = state.slots.filter(s => s !== current); state.slots.push(returned);
      const player = identity(loan.origin, year, country);
      moves.push({ season: year, playerId: player.id, playerName: player.name, fromClubId: current.clubId, toClubId: loan.parent, fee: 0, kind: "Loan return" });
    }
    state.loans = state.loans.filter(l => l.returnSeason > year);
    const clubs = [...byClub.keys()].sort();
    const candidates = [...state.slots].filter(slot => {
      const age = identity(state!.origins.get(key(slot))!, year, country).age;
      return age > 18 && age < 32 && !state!.loans.some(l => l.origin === state!.origins.get(key(slot)));
    }).sort((a,b) => hash(country + ":" + year + ":market:" + key(a)) - hash(country + ":" + year + ":market:" + key(b)) || key(a).localeCompare(key(b)));
    const target = moves.length + Math.floor(candidates.length * .065);
    for (const slot of candidates) {
      if (moves.length >= target) break;
      const source = byClub.get(slot.clubId)!;
      const returning = state.loans.filter(l => l.borrower === slot.clubId);
      if (source.length <= 15 + returning.length || source.filter(x => x.position === slot.position).length <= (slot.position === "GK" ? 1 : 2)) continue;
      const origin = state.origins.get(key(slot))!;
      const player = identity(origin, year, country);
      const marketType = hash(country + ":" + year + ":" + player.id + ":deal") % 100;
      const kind = marketType < 16 && slot.position !== "GK" && player.age < 29 && careerAge(origin, year + 1).generation === careerAge(origin, year).generation && source.filter(s => s.position === slot.position).length >= 4
        ? "Loan" : marketType >= 16 && marketType < 35 && player.age >= 24 && hash(player.id + ":contract-cycle") % 3 === year % 3 ? "Free transfer" : "Transfer";
      const fee = kind === "Free transfer" ? 0 : kind === "Loan" ? Math.round(transferFee(player, origin, country) * .08) : transferFee(player, origin, country);
      let destination: string | undefined;
      let best = -Infinity;
      for (const clubId of clubs) {
        const roster = byClub.get(clubId)!;
        const reserved = state.loans.filter(l => l.parent === clubId).length;
        if (clubId === slot.clubId || roster.length + reserved >= 22) continue;
        const reputation = reputationByClub.get(clubId) ?? 45;
        const account = accounts.get(clubId)!;
        if (account.paid + fee > account.allocation || fee > account.closing) continue;
        const count = roster.filter(x => x.position === slot.position).length;
        const need = slot.position === "GK" ? 2 : slot.position === "DEF" || slot.position === "MID" ? 5 : 3;
        const score = (need - count) * 7 - Math.abs(player.ability - (reputation * .42 + 42))
          - Math.max(0, (reputationByClub.get(slot.clubId) ?? 45) - reputation - 18) * .4
          + hash(country + ":" + year + ":" + player.id + ":" + clubId) % 100 / 16;
        if (score > best) { best = score; destination = clubId; }
      }
      if (!destination || best < -12) continue;
      const dest = byClub.get(destination)!;
      const used = new Set(dest.map(x => x.shirt));
      let shirt = 1;
      while (used.has(shirt)) shirt++;
      const newSlot: Slot = { clubId: destination, shirt, position: slot.position };
      const oldKey = key(slot), newKey = key(newSlot);
      state.origins.delete(oldKey);
      state.origins.set(newKey, origin);
      byClub.set(slot.clubId, source.filter(x => x !== slot));
      dest.push(newSlot);
      const buyerAccount = accounts.get(destination)!;
      const sellerAccount = accounts.get(slot.clubId)!;
      buyerAccount.paid += fee; buyerAccount.closing -= fee;
      sellerAccount.received += fee; sellerAccount.closing += fee;
      state.slots = state.slots.filter(x => x !== slot);
      state.slots.push(newSlot);
      if (kind === "Loan") state.loans.push({ origin, parent: slot.clubId, borrower: destination, returnSeason: year + 1 });
      moves.push({ season: year, playerId: player.id, playerName: player.name, fromClubId: slot.clubId, toClubId: destination, fee, kind });
    }
    const strengths = new Map<string, number>();
    const starters = new Set<string>();
    const slots = new Map(state.slots.map(slot => [key(slot), identity(state!.origins.get(key(slot))!, year, country)]));
    const rosters = new Map<string, Slot[]>();
    for (const slot of state.slots) rosters.set(slot.clubId, [...(rosters.get(slot.clubId) ?? []), slot]);
    const groups = new Map<string, Slot[]>();
    for (const slot of state.slots) {
      const group = `${slot.clubId}:${slot.position}`;
      groups.set(group, [...(groups.get(group) ?? []), slot]);
    }
    const totals = new Map<string, number>();
    for (const group of groups.values()) {
      const required = Math.min(group.length, group[0].position === "GK" ? 1 : group[0].position === "FWD" ? 2 : 4);
      const ordered = [...group].sort((a, b) => slots.get(key(b))!.ability - slots.get(key(a))!.ability || a.shirt - b.shirt);
      for (const slot of ordered.slice(0, required)) {
        starters.add(key(slot));
        totals.set(slot.clubId, (totals.get(slot.clubId) ?? 0) + slots.get(key(slot))!.ability);
      }
    }
    for (const [clubId, total] of totals) strengths.set(clubId, total / 11);
    for (const [clubId, account] of accounts) state.cash.set(clubId, account.closing);
    state.snapshots.set(year, { season: year, slots, rosters, moves, strengths, starters, accounts });
    // Bound memory while retaining recent seasons for history screens.
    if (state.snapshots.size > 4) state.snapshots.delete(state.snapshots.keys().next().value!);
  }
  return state.snapshots.get(season)!;
}

// Saved archives retain the market version that produced their scorelines.
const legacySnapshots = new WeakMap<object, Snapshot>();
export function getBackgroundRosterMarket(country: string, season: number, version = 10): Snapshot {
  if (version >= 10) return getModernBackgroundRosterMarket(country, season);
  const legacy = getLegacyBackgroundRosterMarket(country, season);
  const cached = legacySnapshots.get(legacy);
  if (cached) return cached;
  const rosters = new Map<string, Slot[]>();
  for (const slotKey of legacy.slots.keys()) {
    const separator = slotKey.lastIndexOf(":");
    const clubId = slotKey.slice(0, separator), shirt = Number(slotKey.slice(separator + 1));
    const position = BACKGROUND_ROSTER_POSITIONS[shirt - 1];
    if (position) rosters.set(clubId, [...(rosters.get(clubId) ?? []), { clubId, shirt, position }]);
  }
  const snapshot = { ...legacy, rosters };
  legacySnapshots.set(legacy, snapshot);
  return snapshot;
}

/** Select a balanced matchday eleven with deterministic rotation for recovery. */
export function selectBackgroundLineup(market: Snapshot, clubId: string, fixture: string) {
  const groups = new Map<string, Array<{ key: string; ability: number; shirt: number; score: number }>>();
  (market.rosters.get(clubId) ?? []).forEach(({ position, shirt }) => {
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
  const players = (market.rosters.get(clubId) ?? []).flatMap(({ position, shirt }) => {
    const key = clubId + ":" + shirt;
    const player = market.slots.get(key);
    return player ? [{ key, player, position, shirt }] : [];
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
  const bench = (market.rosters.get(clubId) ?? []).flatMap(({ position, shirt }) => {
    const key = clubId + ":" + shirt;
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
      const slot = market.rosters.get(clubId)?.find(item => clubId + ":" + item.shirt === key);
      return slot?.position === incoming.position && !changes.some(change => change.in === key);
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
