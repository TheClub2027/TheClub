import test from "node:test";
import assert from "node:assert/strict";
import { advanceManagedMatch, chooseAIHalfTimeDirective, createCareer, getCareerFixture, getSecondHalfDirectiveEffects, getTwoTeamIntervalPowers, startManagedMatch } from "./game";

const tactics = { style: "Possession", formation: "4-3-3", mentality: "Balanced", pressingIntensity: 65,
  defensiveLine: 42, attackingWidth: 65, tacticalFamiliarity: 70 };

test("AI chooses interval instructions from the manager's available options", () => {
  assert.equal(chooseAIHalfTimeDirective("Possession", 1, 80), "Keep possession");
  assert.equal(chooseAIHalfTimeDirective("High press", -1, 80), "Raise the press");
  assert.equal(chooseAIHalfTimeDirective("Counter attack", -1, 80), "Overload the wings");
  assert.equal(chooseAIHalfTimeDirective("High press", 1, 50), "Balanced");
});

test("each side receives its own interval effects in either venue", () => {
  const instruction = getSecondHalfDirectiveEffects(tactics, "Protect the lead");
  const other = getSecondHalfDirectiveEffects(tactics, "Raise the press");
  const powers = getTwoTeamIntervalPowers(80, 75, instruction, other);
  assert.deepEqual(powers, { homeAttack: 80 + instruction.attack, homeDefence: 80 + instruction.defence,
    awayAttack: 75 + other.attack, awayDefence: 75 + other.defence });
  const reversed = getTwoTeamIntervalPowers(75, 80, other, instruction);
  assert.equal(reversed.awayAttack, powers.homeAttack);
  assert.equal(reversed.awayDefence, powers.homeDefence);
  assert.equal(reversed.homeAttack, powers.awayAttack);
  assert.equal(reversed.homeDefence, powers.awayDefence);
});

test("live AI interval decisions are recorded and survive the next passage", () => {
  let career = startManagedMatch(createCareer("Interval QA", "WPR"), { substitutions: [], secondHalfDirective: "Balanced" }, 2183);
  const fixture = getCareerFixture(career, career.activeMatch!.fixtureId)!;
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const manager = career.clubs.find(club => club.id === opponentId)!.staff!.find(person => person.role === "First-Team Manager")!;
  manager.ability = 80;
  while (career.activeMatch!.minute < 45) career = advanceManagedMatch(career, 15);
  const directive = career.clubs.find(club => club.id === opponentId)!.aiTactics!.halfTimeDirective;
  assert.ok(directive);
  if (directive !== "Balanced") assert.ok(career.activeMatch!.events.some(event => event.clubId === opponentId && event.minute === 45 && event.type === "tactical-change"));
  career = advanceManagedMatch(career, 5);
  assert.equal(career.clubs.find(club => club.id === opponentId)!.aiTactics!.halfTimeDirective, directive);
});
