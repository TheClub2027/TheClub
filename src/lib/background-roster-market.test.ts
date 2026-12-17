import test from "node:test";
import assert from "node:assert/strict";
import { BACKGROUND_ROSTER_POSITIONS, getBackgroundRosterMarket } from "./background-roster-market";
import { WORLD_CLUB_SEEDS } from "./world-leagues";

test("background transfers move unique players between clubs and preserve squad sizes", () => {
  const first = getBackgroundRosterMarket("Japan", 1);
  const second = getBackgroundRosterMarket("Japan", 2);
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
  const later = getBackgroundRosterMarket("Japan", 8);
  assert.deepEqual(getBackgroundRosterMarket("Japan", 2), second, "older snapshots reconstruct identically after eviction");
  assert.ok(later.slots.size > 0);
});

test("background strength follows age-adjusted players in the starting squad", () => {
  const first = getBackgroundRosterMarket("Japan", 1);
  const second = getBackgroundRosterMarket("Japan", 2);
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
