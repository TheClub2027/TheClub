import assert from "node:assert/strict";
import test from "node:test";
import { advanceCareerDays, createCareer, getYouthCandidates, getYouthGuardianConsent, getYouthRegistrationEligibility, getYouthScoutingHistory, normalizeCareer, requestYouthGuardianConsent, scoutPlayer, signYouthPlayer, startAreaScouting, toggleScoutingShortlist } from "./game";
import { getWorldPlayerDetails } from "./world-database";

test("academy briefs retain exact age, position, priority and observation time through save", () => {
  const career = createCareer("Academy Brief", "WPR");
  const club = career.clubs.find(item => item.id === career.clubId)!;
  club.balance = Math.max(club.balance, 1_000_000);
  club.scoutingBudget = 500_000;
  const brief = { age: 14, detailedPosition: "DC" as const, priority: "Development potential" as const, observationDays: 14 };
  const assigned = startAreaScouting(career, "nation", "England", brief);
  const job = assigned.areaScoutingAssignments![0];
  assert.equal(job.age, 14);
  assert.equal(job.detailedPosition, "DC");
  assert.equal(job.priority, "Development potential");
  assert.equal(job.observationDays, 14);
  assert.equal(startAreaScouting(assigned, "nation", "England", brief), assigned);
  assert.equal(startAreaScouting(career, "nation", "England", { ...brief, ageBand: "Senior · 18+" }), career);
  const completed = advanceCareerDays(normalizeCareer(JSON.parse(JSON.stringify(assigned))), 45);
  const result = completed.areaScoutingAssignments!.find(item => item.id === job.id)!;
  assert.equal(result.status, "Complete");
  assert.ok(result.resultPlayerIds.length > 0);
  for (const id of result.resultPlayerIds) {
    const player = getWorldPlayerDetails(id)!;
    assert.equal(player.age, 14);
    assert.ok((player.detailedPositionProficiency?.DC ?? 0) >= 58 || Object.entries(player.detailedPositionProficiency ?? {}).sort((a, b) => Number(b[1]) - Number(a[1]))[0]?.[0] === "DC");
  }
});

test("young prospects require a dated guardian decision and preserve scouting history", () => {
  const career = createCareer("Youth Scout", "WPR");
  const player = getYouthCandidates(career).find(item => item.age === 5 && (!item.country || item.country === career.clubs.find(club => club.id === career.clubId)?.country))!;
  assert.ok(player);
  let state = toggleScoutingShortlist(career, player.id);
  state = advanceCareerDays(scoutPlayer(state, player.id), 14);
  assert.equal(getYouthScoutingHistory(state, player.id).length, 1);
  assert.equal(getYouthRegistrationEligibility(state, player.id).eligible, false);
  assert.equal(signYouthPlayer(state, player.id), state);
  const requested = requestYouthGuardianConsent(state, player.id);
  assert.notEqual(requested, state);
  assert.equal(getYouthGuardianConsent(requested, player.id)?.status, "Pending");
  assert.equal(requestYouthGuardianConsent(requested, player.id), requested);
  const decided = advanceCareerDays(requested, 7);
  const decision = getYouthGuardianConsent(decided, player.id)!;
  assert.ok(["Granted", "Declined"].includes(decision.status));
  assert.equal(getYouthGuardianConsent(requested, player.id)?.status, "Pending");
  assert.equal(getYouthRegistrationEligibility(decided, player.id).eligible, decision.status === "Granted");
  const saved = normalizeCareer(JSON.parse(JSON.stringify(decided)));
  assert.deepEqual(getYouthGuardianConsent(saved, player.id), decision);
  assert.deepEqual(getYouthScoutingHistory(saved, player.id), getYouthScoutingHistory(decided, player.id));
  state = advanceCareerDays(scoutPlayer(saved, player.id, true), 14);
  const history = getYouthScoutingHistory(state, player.id);
  assert.equal(history.length, 2);
  assert.ok(history[0].confidence > history[1].confidence);
  assert.equal(getYouthScoutingHistory(advanceCareerDays(state, 1), player.id).length, 2);
});
