import test from "node:test";
import assert from "node:assert/strict";
import type { Career } from "./game";
import { assessDressingRoom } from "./dressing-room-assessment";
import { assessTeamTalk } from "./team-talk-reaction";
import { estimateScoutingReport } from "./scouting-estimates";
import { getWorldPlayerDetails, WORLD_FIRST_TEAM_COUNT, WORLD_ACADEMY_COUNT, WORLD_FREE_AGENT_COUNT } from "./world-database";

const career = { clubId: "club", players: [
  { id: "a", clubId: "club", age: 24, squadLevel: "First team", morale: 80, managerRapport: 75, professionalism: 70, leadership: 65, condition: 90 },
  { id: "b", clubId: "club", age: 21, squadLevel: "First team", morale: 40, managerRapport: 45, professionalism: 50, injuryWeeksRemaining: 2 },
  { id: "c", clubId: "club", age: 19, squadLevel: "Reserves", morale: 100 },
], playerRelationships: [{ playerId: "a", linkedPlayerId: "b", type: "Rival", strength: 70 }] } as unknown as Career;

test("dressing room reflects first-team mood and availability", () => {
  const metrics = assessDressingRoom(career);
  assert.equal(metrics.find(m => m.label === "Squad morale")?.value, 60);
  assert.equal(metrics.find(m => m.label === "Availability")?.value, 50);
  assert.ok(metrics.every(m => m.value >= 0 && m.value <= 100));
});
test("team talk reactions respond to score and tone", () => {
  const calm = assessTeamTalk(career, "calm", "half-time", { for: 0, against: 2 });
  const demand = assessTeamTalk(career, "demand", "half-time", { for: 0, against: 2 });
  assert.notEqual(calm.overall, demand.overall);
  assert.ok(demand.topics.every(m => m.value >= 0 && m.value <= 100));
});
test("scouting reports distinguish injury history from current fitness", () => {
  const report = estimateScoutingReport({ playerId: "a", clubId: "c", assignment: 1, ability: 60, potential: 75, value: 10000, scoutQuality: 70, age: 23, position: "MID", careerInjuryWeeks: 24, injuryWeeks: 0 });
  assert.match(report.injuryConcerns, /Elevated injury risk/);
  assert.match(report.injuryConcerns, /No current injury/);
});
test("generated reserves have a meaningful ability gap and diverse preferred roles", () => {
  const reserveStart = WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT + WORLD_FREE_AGENT_COUNT;
  let first = 0, reserve = 0;
  const roles = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const senior = getWorldPlayerDetails("world-" + String(i + 1).padStart(5, "0"))!;
    const junior = getWorldPlayerDetails("world-" + String(reserveStart + i + 1).padStart(5, "0"))!;
    first += senior.overall; reserve += junior.overall;
    roles.add(Object.entries(senior.detailedPositionProficiency).sort((a,b) => b[1]-a[1])[0][0]);
  }
  assert.ok((first - reserve) / 300 > 9);
  assert.ok(roles.size >= 8);
});
