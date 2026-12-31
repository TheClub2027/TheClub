import test from "node:test";
import assert from "node:assert/strict";
import { BACKGROUND_ROSTER_POSITIONS, getBackgroundRosterMarket } from "./background-roster-market";
import { WORLD_CLUB_SEEDS } from "./world-leagues";

test("legacy background transfers preserve historical squad sizes", () => {
  const first = getBackgroundRosterMarket("Japan", 1, 9);
  const second = getBackgroundRosterMarket("Japan", 2, 9);
  const clubs = WORLD_CLUB_SEEDS.filter(club => club.country === "Japan");
  assert.ok(second.moves.length > 0);
  assert.equal(new Set([...second.slots.values()].map(player => player.id)).size, clubs.length * BACKGROUND_ROSTER_POSITIONS.length);
  for (const club of clubs) {
    assert.equal([...second.slots.keys()].filter(key => key.startsWith(club.short + ":")).length, BACKGROUND_ROSTER_POSITIONS.length);
  }
  for (const move of second.moves) {
    assert.notEqual(move.fromClubId, move.toClubId);
    assert.ok(Number.isInteger(move.fee) && move.fee > 0);
    assert.ok([...first.slots.entries()].some(([slot, player]) => slot.startsWith(move.fromClubId + ":") && player.id === move.playerId));
    assert.ok([...second.slots.entries()].some(([slot, player]) => slot.startsWith(move.toClubId + ":") && player.id === move.playerId && player.name === move.playerName));
  }
  const previous = new Map([...first.slots.values()].map(player => [player.id, player]));
  for (const player of second.slots.values()) {
    const old = previous.get(player.id);
    if (old) assert.equal(player.age, old.age + 1);
  }
  const later = getBackgroundRosterMarket("Japan", 8, 9);
  assert.deepEqual(getBackgroundRosterMarket("Japan", 2, 9), second, "older snapshots reconstruct identically after eviction");
  assert.ok(later.slots.size > 0);
});

test("background strength follows age-adjusted players in the starting squad", () => {
  const first = getBackgroundRosterMarket("Japan", 1, 9);
  const second = getBackgroundRosterMarket("Japan", 2, 9);
  for (const club of WORLD_CLUB_SEEDS.filter(item => item.country === "Japan")) {
    const starters = [...second.starters].filter(key => key.startsWith(club.short + ":")).map(key => second.slots.get(key)!);
    assert.equal(starters.length, 11);
    assert.ok(Math.abs(second.strengths.get(club.short)! - starters.reduce((sum, player) => sum + player.ability, 0) / 11) < 1e-9);
    for (const [numbers, count] of [[[1,12],1], [[2,3,4,5,13,16],4], [[6,7,8,9,14,17],4], [[10,11,15,18],2]] as const) {
      const selected = numbers.filter(n => second.starters.has(club.short + ":" + n));
      const omitted = numbers.filter(n => !second.starters.has(club.short + ":" + n));
      assert.equal(selected.length, count);
      for (const a of selected) for (const b of omitted) {
        assert.ok(second.slots.get(club.short + ":" + a)!.ability >= second.slots.get(club.short + ":" + b)!.ability);
      }
    }
  }
  const prior = new Map([...first.slots.values()].map(player => [player.id, player]));
  const continuing = [...second.slots.values()].filter(player => prior.has(player.id));
  assert.ok(continuing.some(player => player.ability !== prior.get(player.id)!.ability));
  for (const player of continuing) assert.equal(player.age, prior.get(player.id)!.age + 1);
});

test("modern background transfers allow different squad sizes without duplicating players", () => {
  const first = getBackgroundRosterMarket("Japan", 1);
  const second = getBackgroundRosterMarket("Japan", 2);
  assert.ok(second.moves.length > 0);
  assert.equal(new Set([...second.slots.values()].map(p => p.id)).size, second.slots.size);
  assert.ok([...second.rosters.values()].some(r => r.length !== BACKGROUND_ROSTER_POSITIONS.length));
  const previous = new Map([...first.slots].map(([slot, player]) => [player.id, slot.split(":")[0]]));
  for (const move of second.moves) {
    assert.equal(previous.get(move.playerId), move.fromClubId);
    assert.ok([...second.slots].some(([slot, p]) => slot.startsWith(move.toClubId + ":") && p.id === move.playerId));
    assert.ok((move.fee > 0 || move.kind === "Free transfer" || move.kind === "Loan return") && move.fromClubId !== move.toClubId);
  }
  for (const roster of second.rosters.values()) {
    assert.ok(roster.length >= 15 && roster.length <= 22);
    assert.ok(roster.filter(p => p.position === "GK").length >= 1);
  }
});

test("modern markets retain viable and unique squads across 25 seasons", () => {
  for (const country of ["Japan", "Brazil", "England"]) {
    let previous = getBackgroundRosterMarket(country, 1);
    for (let season = 2; season <= 25; season++) {
      const current = getBackgroundRosterMarket(country, season);
      assert.equal(new Set([...current.slots.values()].map(p => p.id)).size, current.slots.size);
      const old = new Map([...previous.slots.values()].map(p => [p.id, p]));
      for (const p of current.slots.values()) {
        assert.ok(p.age >= 17 && p.age <= 37);
        if (old.has(p.id)) assert.equal(p.age, old.get(p.id)!.age + 1);
      }
      for (const roster of current.rosters.values()) {
        assert.ok(roster.length >= 15 && roster.length <= 22);
        assert.ok(roster.some(p => p.position === "GK"));
      }
      previous = current;
    }
  }
});

test("background fees reconcile and temporary registrations return", () => {
  let loans = 0, returns = 0, free = 0;
  for (let season = 1; season <= 12; season++) {
    const market = getBackgroundRosterMarket("Brazil", season);
    const paid = [...(market.accounts?.values() ?? [])].reduce((n, a) => n + a.paid, 0);
    const received = [...(market.accounts?.values() ?? [])].reduce((n, a) => n + a.received, 0);
    assert.equal(paid, received);
    assert.equal(paid, market.moves.reduce((n, m) => n + m.fee, 0));
    for (const account of market.accounts?.values() ?? []) assert.equal(account.closing, account.opening - account.paid + account.received);
    loans += market.moves.filter(m => m.kind === "Loan").length;
    returns += market.moves.filter(m => m.kind === "Loan return").length;
    free += market.moves.filter(m => m.kind === "Free transfer").length;
  }
  assert.ok(loans > 0 && returns > 0 && free > 0);
});
