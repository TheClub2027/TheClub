import test from "node:test";
import assert from "node:assert/strict";
import { appealClubSuspension, applyClubDiscipline, currentClubOnboarding, decideClubTarget, defaultDisciplineRules, introduceManager, recordClubDismissal, setClubDiscipline, setDisciplineRules } from "./club-onboarding";
import type { Career } from "./game";

function example(): Career {
  return { clubId: "A", season: 1, round: 1, clubs: Array.from({ length: 20 }, (_, i) => ({ id: String.fromCharCode(65+i), leagueId: "league", targetPosition: 1, balance: 1000 })),
    players: [{ id: "p", name: "Player", clubId: "A", age: 24, wage: 1000, morale: 60, managerRapport: 50, suspensionBans: [{ remainingMatches: 3, scope: "domestic", reason: "straight-red" }] }] } as unknown as Career;
}
test("board can counter and accept a revised target", () => {
  const counter = decideClubTarget(example(), 15);
  assert.equal(currentClubOnboarding(counter).boardStatus, "countered");
  const agreed = decideClubTarget(counter, currentClubOnboarding(counter).target);
  assert.equal(currentClubOnboarding(agreed).boardStatus, "agreed");
  assert.equal(agreed.clubs[0].targetPosition, 5);
});
test("introduction and disciplinary sanctions are applied once", () => {
  const career = setClubDiscipline(introduceManager(example(), "Supportive"), "Standard");
  assert.equal(career.players[0].morale, 62);
  const event = { id: "red", clubId: "A", playerId: "p" };
  recordClubDismissal(career, event); recordClubDismissal(career, event);
  assert.equal(career.clubs[0].balance, 1250);
  assert.equal(currentClubOnboarding(career).sanctions.length, 1);
  const appealed = appealClubSuspension(career, "p");
  assert.equal(appealClubSuspension(appealed, "p"), appealed);
  assert.equal(appealed.players[0].suspensionBans?.[0].appealed, true);
});

test("custom discipline fines and demotions persist once", () => {
  const career = setDisciplineRules(setClubDiscipline(example(), "Standard"), { ...defaultDisciplineRules(), "Missed training": "£1,000 fine", AWOL: "Demote to reserves" });
  const fined = applyClubDiscipline(career, { id: "missed", playerId: "p", incident: "Missed training" });
  assert.equal(fined.clubs[0].balance, 2000);
  assert.equal(applyClubDiscipline(fined, { id: "missed", playerId: "p", incident: "Missed training" }), fined);
  const demoted = applyClubDiscipline({ ...fined, lineup: ["p"] }, { id: "awol", playerId: "p", incident: "AWOL" });
  assert.equal(demoted.players[0].squadLevel, "Reserves");
  assert.deepEqual(demoted.lineup, []);
  assert.equal(applyClubDiscipline(career, { id: "yellow", playerId: "p", incident: "Yellow card" }), career);
});
