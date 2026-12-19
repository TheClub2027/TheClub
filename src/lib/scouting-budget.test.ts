import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClub, getScoutingBudget, setScoutingBudget, scoutPlayer, getScoutingCost } from "./game";

test("clubs have separate scouting allocations and budget changes conserve funds", () => {
  const career = createCareer("Scouting QA", "WPR");
  assert.ok(career.clubs.every(club => typeof club.scoutingBudget === "number" && club.scoutingBudget >= 0));
  assert.ok((career.aiClubScouting ?? []).length > 0, "AI clubs commission and retain scouting assessments");
  assert.ok(career.aiClubScouting!.every(report => report.cost > 0 && report.confidence >= 48 && report.estimatedAbility >= 1));
  assert.ok(career.aiClubScouting!.every(report => report.clubId !== career.clubId));
  const club = getClub(career);
  const total = club.transferBudget + getScoutingBudget(career);
  const adjusted = setScoutingBudget(career, Math.floor(total / 2));
  assert.equal(getClub(adjusted).transferBudget + getScoutingBudget(adjusted), total);
  assert.equal(getScoutingBudget(career), club.scoutingBudget);
  const target = adjusted.players.find(player => player.clubId && player.clubId !== club.id)!;
  const cost = getScoutingCost(adjusted, target.id);
  assert.ok(cost > 0);
  const commissioned = scoutPlayer(adjusted, target.id);
  assert.equal(getScoutingBudget(commissioned), getScoutingBudget(adjusted) - cost);
  assert.equal(getClub(commissioned).balance, getClub(adjusted).balance - cost);
  const unfunded = setScoutingBudget(adjusted, 0);
  assert.equal(scoutPlayer(unfunded, target.id), unfunded);
});
