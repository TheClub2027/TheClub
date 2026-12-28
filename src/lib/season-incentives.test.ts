import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getCurrentLeague, setSeasonIncentive, resolveSeasonIncentive, normalizeCareer } from "./game";

test("individual and squad incentives reserve cash, affect the intended players and settle once", () => {
  const career = createCareer("Incentive QA", "ARS");
  const club = getClub(career);
  club.balance = 1000000;
  club.wageBudget = 100000;
  const players = career.players.filter(p => p.clubId === club.id && p.age >= 16);
  assert.ok(players.length >= 2);
  for (const p of players) p.morale = 50;
  const league = getCurrentLeague(career).id;
  const individual = setSeasonIncentive(career, "League", league, 4, 5000, players[0].id);
  assert.notEqual(individual, career);
  assert.ok(individual.players.find(p => p.id === players[0].id)!.morale > 50);
  assert.equal(individual.players.find(p => p.id === players[1].id)!.morale, 50);
  assert.equal(setSeasonIncentive(individual, "League", league, 4, 5000, players[0].id), individual);
  assert.equal(setSeasonIncentive(individual, "League", league, 4, 5000, "not-a-player"), individual);
  const squad = setSeasonIncentive(individual, "League", league, 4, 10000);
  const restored = normalizeCareer(structuredClone(squad));
  assert.equal(restored.seasonIncentives?.length, 2);
  const balance = getClub(restored).balance;
  resolveSeasonIncentive(restored, restored.season, league, club.id, 3);
  assert.equal(getClub(restored).balance, balance - 15000);
  assert.ok(restored.seasonIncentives?.every(i => i.resolved && i.paid));
  resolveSeasonIncentive(restored, restored.season, league, club.id, 3);
  assert.equal(getClub(restored).balance, balance - 15000);
});

test("missed targets do not pay and a player leaving does not charge the former club", () => {
  const career = createCareer("Incentive QA", "ARS");
  const club = getClub(career); club.balance = 1000000; club.wageBudget = 100000;
  const player = career.players.find(p => p.clubId === club.id && p.age >= 16)!;
  const league = getCurrentLeague(career).id;
  const next = setSeasonIncentive(career, "League", league, 1, 5000, player.id);
  next.players.find(p => p.id === player.id)!.clubId = null;
  resolveSeasonIncentive(next, next.season, league, club.id, 2);
  assert.equal(getClub(next).balance, club.balance);
  assert.equal(next.seasonIncentives?.[0].paid, undefined);
});
