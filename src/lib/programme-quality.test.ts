import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, setScoutingBudget, setClubTrainingCulture, advanceCareerDays, normalizeCareer } from "./game";
import { appendOutcome, reviewOutcomes } from "./decision-outcomes";
import { searchWorldDatabase, WORLD_PLAYER_COUNT } from "./world-database";
import { assessTeamTalk } from "./team-talk-reaction";

test("decision outcomes persist and review once after the due date", () => {
  const input = { clubId: "a", date: "2026-07-01", kind: "Scouting budget" as const, subject: "Allocation", immediate: "Updated" };
  const history = appendOutcome(appendOutcome([], input), input);
  assert.notEqual(history[0].id, history[1].id);
  assert.equal(history[0].reviewDate, "2026-07-15");
  const evidence = { balance: 1000, boardTrust: 60, supporterConfidence: 70 };
  assert.equal(reviewOutcomes(history, "2026-07-14", evidence)[0].reviewed, undefined);
  const reviewed = reviewOutcomes(history, "2026-07-15", evidence);
  assert.match(reviewed[0].reviewed!, /scouting £0, transfers £0/);
  assert.deepEqual(reviewOutcomes(reviewed, "2026-07-16", { ...evidence, boardTrust: 10 }), reviewed);
  const ticket = appendOutcome([], { ...input, kind: "Ticket price", baseline: { ...evidence, boardTrust: 55 } });
  assert.match(reviewOutcomes(ticket, "2026-07-15", evidence)[0].reviewed!, /60\/100 \(\+5\)/);
});

test("management changes conserve budgets, persist and influence training", () => {
  const initial = createCareer("Programme QA", "WPR");
  const club = getClub(initial);
  const updated = setScoutingBudget(initial, 50000);
  const changedClub = getClub(updated);
  assert.equal(changedClub.transferBudget + changedClub.scoutingBudget!, club.transferBudget + (club.scoutingBudget ?? 0));
  assert.equal(initial.decisionOutcomes, undefined);
  const trained = setClubTrainingCulture(updated, "High-performance");
  assert.equal(getClub(trained).trainingCulture, "High-performance");
  assert.equal(trained.decisionOutcomes?.length, 2);
  const advanced = advanceCareerDays(trained, 15);
  assert.ok(advanced.decisionOutcomes?.every(item => item.reviewed));
  assert.deepEqual(normalizeCareer(JSON.parse(JSON.stringify(advanced))).decisionOutcomes, advanced.decisionOutcomes);
});

test("team talks vary with match context and remain bounded", () => {
  const squad = { clubId: "a", players: [{ id: "p", clubId: "a", age: 25, morale: 60, managerRapport: 50, professionalism: 65 }] } as unknown as Parameters<typeof assessTeamTalk>[0];
  const leading = assessTeamTalk(squad, "praise", "post-match", { for: 3, against: 0 });
  const losing = assessTeamTalk(squad, "praise", "post-match", { for: 0, against: 3 });
  assert.ok(leading.overall > losing.overall);
  assert.ok([...leading.topics, ...losing.topics].every(t => t.value >= 0 && t.value <= 100));
});

test("default directory pages are disjoint and respect exclusions", () => {
  const first = searchWorldDatabase("", "All players", 0, 5);
  const second = searchWorldDatabase("", "All players", 1, 5);
  assert.equal(first.total, WORLD_PLAYER_COUNT);
  assert.equal(new Set([...first.players, ...second.players].map(p => p.id)).size, 10);
  const filtered = searchWorldDatabase("", "All players", 0, 5, { excludePlayerIds: new Set([first.players[0].id]) });
  assert.equal(filtered.total, first.total - 1);
  assert.ok(filtered.players.every(p => p.id !== first.players[0].id));
});
