import test from "node:test";
import assert from "node:assert/strict";
import type { Player, PlayerAttributes, Position } from "./game";
import { calculateSquadQuality } from "./squad-quality";

function makePlayer(id: string, position: Position, overall: number, overrides: Partial<Player> = {}): Player {
  const attributes: PlayerAttributes = {
    pace: overall, shooting: overall, passing: overall, dribbling: overall,
    defending: overall, physical: overall, vision: overall, crossing: overall,
    finishing: overall, tackling: overall, strength: overall, stamina: overall,
    reactions: overall, handling: overall, positioning: overall, composure: overall,
  };
  return {
    id, name: id, age: 25, position, overall, potential: overall, wage: 0, value: 0,
    contractYears: 1, morale: 60, clubId: "club-a", trainingFocus: "Balanced", attributes,
    ...overrides,
  };
}

test("squad quality reports starting XI, reserve depth and availability separately", () => {
  const players = Array.from({ length: 18 }, (_, index) => makePlayer(`p${index}`, (["GK", "DEF", "MID", "FWD"] as Position[])[index % 4], index < 11 ? 60 : 50));
  const report = calculateSquadQuality(players, players.slice(0, 11).map((player) => player.id));

  assert.deepEqual({ startingXI: report.startingXI, depth: report.depth, availability: report.availability, availablePlayers: report.availablePlayers }, {
    startingXI: 60, depth: 50, availability: 100, availablePlayers: 18,
  });
  assert.equal(report.rating, 62);
  assert.equal(report.assessedPlayers, 18);
});

test("position-relevant attributes move ability quality without mixing morale or tactical state", () => {
  const players = Array.from({ length: 18 }, (_, index) => makePlayer(`p${index}`, index === 0 ? "FWD" : "MID", 60, {
    morale: index === 0 ? 0 : 100,
    condition: index === 0 ? 1 : 100,
    roleFamiliarity: index === 0 ? 0 : 100,
  }));
  const ids = players.slice(0, 11).map((player) => player.id);
  const baseline = calculateSquadQuality(players, ids);
  const improved = players.map((player) => player.id === "p0"
    ? { ...player, attributes: { ...player.attributes!, finishing: 100, shooting: 100, pace: 100, dribbling: 100, reactions: 100, physical: 100 } }
    : player);

  assert.ok(calculateSquadQuality(improved, ids).startingXI > baseline.startingXI);
  assert.equal(baseline.availability, 100);
});

test("injuries and suspensions reduce availability, not the separate ability components", () => {
  const players = Array.from({ length: 18 }, (_, index) => makePlayer(`p${index}`, (["GK", "DEF", "MID", "FWD"] as Position[])[index % 4], index < 11 ? 60 : 50));
  const ids = players.slice(0, 11).map((player) => player.id);
  const healthy = calculateSquadQuality(players, ids);
  const unavailable = players.map((player, index) => index < 2
    ? { ...player, injuryWeeksRemaining: index === 0 ? 2 : 0, suspensionMatchesRemaining: index === 1 ? 1 : 0 }
    : player);
  const affected = calculateSquadQuality(unavailable, ids);

  assert.equal(affected.startingXI, healthy.startingXI);
  assert.equal(affected.depth, healthy.depth);
  assert.equal(affected.availability, 89);
  assert.ok(affected.rating < healthy.rating);
});

test("uses distinct selected players, fills short selections, and excludes under-16s", () => {
  const squad = Array.from({ length: 12 }, (_, index) => makePlayer(`p${index}`, "MID", 55 + index));
  squad.push(makePlayer("u15", "FWD", 100, { age: 15 }));
  const report = calculateSquadQuality(squad, ["p0", "p0", "u15", "missing"]);

  assert.equal(report.registeredPlayers, 12);
  assert.equal(report.assessedPlayers, 12);
  assert.equal(report.availability, 100);
  assert.ok(report.startingXI > 0);
});
