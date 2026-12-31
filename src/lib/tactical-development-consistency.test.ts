import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getMatchShapeReadiness, runManagedTrainingWeek, selectAIManagerStyle, setTrainingDay, type Club } from "./game";
import { individualSystemScore, systemKey, trainingWeekDates } from "./training-planner";

test("a recovery-only week cannot teach a tactical system", () => {
  let career = createCareer("Recovery rehearsal QA", "WPR");
  const date = "2026-07-08";
  for (const day of trainingWeekDates(date)) career = setTrainingDay(career, day, { focus: "Recovery", afternoon: "Recovery", load: "Light" });
  const player = career.players.find(p => p.id === career.lineup[0])!;
  player.trainingFocus = "Tactical";
  player.attributeTrainingProgress = {};
  player.overallProgress = 0;
  const key = systemKey(career.formation, career.style);
  const before = individualSystemScore(player.systemFamiliarity, key, player.roleFamiliarity ?? 55);
  const teamBefore = career.tacticalFamiliarity;
  runManagedTrainingWeek(career, date);
  assert.equal(career.tacticalFamiliarity, teamBefore);
  assert.equal(player.systemFamiliarity?.[key], before);
  assert.equal(player.overallProgress, 0, "recovery cannot award ability development");
  assert.ok(Object.values(player.attributeTrainingProgress ?? {}).every(value => value === 0), "recovery cannot award attribute development");
});

test("AI systems retain prior learning when switching styles", () => {
  const club = { id: "qa", name: "QA", reputation: 60, tacticalFamiliarity: 82,
    dna: { tacticalIdentity: "Possession", styleAdaptation: {} },
    aiTactics: { formation: "4-3-3", style: "High press", winlessRun: 0 }, staff: [] } as unknown as Club;
  assert.equal(selectAIManagerStyle(club, "Counter attack", 1, 1), "Possession");
  assert.equal(club.tacticalFamiliarity, 30);
  assert.equal(club.aiSystemFamiliarity?.["4-3-3|High press"], 82);
  club.tacticalFamiliarity = 57;
  club.dna!.tacticalIdentity = "High press";
  assert.equal(selectAIManagerStyle(club, "Possession", 1, 2), "High press");
  assert.equal(club.tacticalFamiliarity, 82);
  assert.equal(club.aiSystemFamiliarity?.["4-3-3|Possession"], 57);
});

test("match readiness reflects the selected players' understanding", () => {
  const career = createCareer("Shape understanding QA", "WPR");
  const key = systemKey(career.formation, career.style);
  for (const player of career.players.filter(p => career.lineup.includes(p.id))) player.systemFamiliarity = { [key]: 25 };
  const unfamiliar = getMatchShapeReadiness(career, career.clubId).tacticalFamiliarity;
  for (const player of career.players.filter(p => career.lineup.includes(p.id))) player.systemFamiliarity = { [key]: 95 };
  const familiar = getMatchShapeReadiness(career, career.clubId).tacticalFamiliarity;
  assert.ok(familiar > unfamiliar);
  assert.equal(getClub(career).id, career.clubId);
});
