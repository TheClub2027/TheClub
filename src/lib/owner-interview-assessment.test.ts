import { getOwnerStaffShortlist } from "./ownership-shortlist";
import test from "node:test";
import assert from "node:assert/strict";
import { advanceOwnerManagerInterview, appointOwnerManager, createOwnershipCareer, dismissOwnerManager, getClubWeeklyPayroll, getOwnerInterviewAssessment, getOwnerManagerContractDemand, getOwnerManagerSettlement, OWNER_MANAGER_INTERVIEW_QUESTIONS, playMatchday, renewOwnerManagerContract, startOwnerManagerInterview } from "./game";
import { searchWorldStaff } from "./world-staff-database";

test("owner interview scores reflect the candidate's fit with each answer", () => {
  const candidate = { ability: 75, focus: "Youth development and possession" };
  const preferred = OWNER_MANAGER_INTERVIEW_QUESTIONS.map(question => question.options[0]);
  const alternative = OWNER_MANAGER_INTERVIEW_QUESTIONS.map(question => question.options[1]);
  assert.ok(getOwnerInterviewAssessment(candidate, preferred) > getOwnerInterviewAssessment(candidate, alternative));
  assert.ok(getOwnerInterviewAssessment({ ability: 100, focus: "Youth development possession" }, preferred) <= 100);
});

test("owner negotiates a contract and pays the recorded settlement on dismissal", () => {
  let career = createOwnershipCareer("Owner QA", "WPR");
  const candidate = getOwnerStaffShortlist(career, career.clubId, "First-Team Manager", true)[0];
  career = startOwnerManagerInterview(career, career.clubId, candidate.id);
  for (const question of OWNER_MANAGER_INTERVIEW_QUESTIONS) career = advanceOwnerManagerInterview(career, question.options[0]);
  const demand = getOwnerManagerContractDemand(career, career.clubId, candidate.id)!;
  assert.equal(appointOwnerManager(career, career.clubId, candidate.id, { ...demand, weeklyWage: 1 }), career);
  const appointed = appointOwnerManager(career, career.clubId, candidate.id, demand);
  assert.equal(appointed.ownershipCareer?.managerTerms?.[career.clubId]?.weeklyWage, demand.weeklyWage);
  assert.equal(getClubWeeklyPayroll(appointed).managerCompensation, demand.weeklyWage);
  assert.equal(renewOwnerManagerContract(appointed, career.clubId, 1, 2), appointed);
  const renewed = renewOwnerManagerContract(appointed, career.clubId, demand.weeklyWage * 2, 4);
  assert.equal(getClubWeeklyPayroll(renewed).managerCompensation, demand.weeklyWage * 2);
  const settlement = getOwnerManagerSettlement(renewed, career.clubId);
  const dismissed = dismissOwnerManager(renewed, career.clubId);
  assert.equal(dismissed.ownershipCareer?.history[0].amount, -settlement);
  const vacant = { ...dismissed, clubs: dismissed.clubs.map(club => club.id === dismissed.clubId
    ? { ...club, staff: club.staff?.filter(person => person.role !== "First-Team Manager") } : club) };
  assert.equal(playMatchday(vacant), vacant, "an owner cannot select or play a team without a manager");
});
