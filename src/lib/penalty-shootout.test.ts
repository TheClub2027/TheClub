import test from "node:test";
import assert from "node:assert/strict";
import { shootoutEligiblePlayers, shootoutOrder, simulatePenaltyShootout, type ShootoutPlayer } from "./penalty-shootout";

const player = (id: string, position = "MID", finishing = 60): ShootoutPlayer => ({ id, name: id, position, overall: 60, attributes: { finishing, composure: 60 } });

test("shootout eligibility follows substitutions and dismissals in order", () => {
  const [a, b, c, d] = [player("a"), player("b"), player("c"), player("d")];
  const lookup = new Map([a, b, c, d].map(p => [p.id, p]));
  const active = shootoutEligiblePlayers([a, b], [{ minute: 60, playerOffId: "a", playerOnId: "c" },
    { minute: 80, playerOffId: "b", playerOnId: "d" }], [{ minute: 70, playerId: "c" }, { minute: 75, playerId: "b" }], id => lookup.get(id));
  assert.deepEqual(active, []);
});

test("designated taker and goalkeeper affect kicks, with equal numbers and early termination", () => {
  const home = [player("hk", "GK"), player("h1"), player("h2", "MID", 95), player("h3")];
  const away = [player("ak", "GK"), player("a1"), player("a2")];
  assert.deepEqual(shootoutOrder(home, 3, "h1").map(p => p.id), ["h1", "h2", "hk"]);
  const result = simulatePenaltyShootout({ homeId: "h", awayId: "a", homePlayers: home, awayPlayers: away, homeTaker: "h1",
    probability: (p, keeper) => { assert.ok(keeper?.position === "GK"); return p.id.startsWith("h") ? 1 : 0; }, random: () => .5 })!;
  assert.deepEqual([result.home, result.away, result.kicks.length], [3, 0, 6]);
  assert.equal(result.kicks[0].playerId, "h1");
  assert.equal(result.kicks[0].goalkeeperId, "ak");
});

test("sudden death resolves even with a pathological random stream", () => {
  const result = simulatePenaltyShootout({ homeId: "h", awayId: "a", homePlayers: [player("h")], awayPlayers: [player("a")],
    probability: () => .75, random: () => .5 })!;
  assert.notEqual(result.home, result.away);
  assert.equal(result.kicks.filter(k => k.scored).length, result.home + result.away);
  assert.equal(simulatePenaltyShootout({ homeId: "h", awayId: "a", homePlayers: [], awayPlayers: [], probability: () => .5, random: () => .5 }), null);
});
