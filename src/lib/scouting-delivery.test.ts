import test from "node:test";
import assert from "node:assert/strict";
import { advanceCareerDays, createCareer, getClub, getScoutingAssignment, getScoutingReport, scoutPlayer } from "./game";

test("player reports are withheld until delivery and remain in the club file", () => {
  const career = createCareer("Scouting delivery QA", "WPR");
  const club = getClub(career);
  club.balance = Math.max(club.balance, 1_000_000);
  club.scoutingBudget = 100_000;
  const target = career.players.find(player => player.clubId && player.clubId !== club.id && player.age >= 21)!;
  assert.ok(target);
  const commissioned = scoutPlayer(career, target.id);
  const assignment = getScoutingAssignment(commissioned, target.id);
  assert.ok(assignment);
  assert.equal(getScoutingReport(commissioned, target.id), null);
  const restored = JSON.parse(JSON.stringify(commissioned)) as typeof career;
  assert.equal(getScoutingAssignment(restored, target.id)?.availableDate, assignment.availableDate);
  assert.ok(assignment.schedule);
  const delivered = advanceCareerDays(restored, assignment.schedule.days);
  assert.ok(getScoutingReport(delivered, target.id));
  assert.equal(getScoutingAssignment(delivered, target.id), null);
  assert.ok(delivered.news.some(item => item.id === `scout-complete-${assignment.id}`));
});
