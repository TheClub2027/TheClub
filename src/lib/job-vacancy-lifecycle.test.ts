import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getManagerJobVacancies, applyForManagerJob, reviewManagerApplications,
  startJobInterview, answerJobInterviewQuestion, applyForJob, negotiateManagerOffer } from "./game";
import { managerContractTerms } from "./manager-recruitment";

test("a filled vacancy closes an application before interview or appointment", () => {
  const initial = createCareer("Vacancy QA", "PLY");
  const target = initial.clubs.find(c => c.id !== initial.clubId && c.staff?.some(p => p.role === "First-Team Manager"));
  assert.ok(target);
  const open = structuredClone(initial);
  const club = open.clubs.find(c => c.id === target.id)!;
  club.staff = club.staff!.filter(p => p.role !== "First-Team Manager");
  assert.ok(getManagerJobVacancies(open, true).some(c => c.id === club.id));
  const applied = applyForManagerJob(open, club.id);
  assert.equal(applied.pendingJobInterview?.status, "under-review");
  const filled = structuredClone(applied);
  filled.clubs.find(c => c.id === club.id)!.staff!.push({ ...target.staff!.find(p => p.role === "First-Team Manager")! });
  const reviewed = reviewManagerApplications(filled, "9999-12-31");
  assert.equal(reviewed.pendingJobInterview?.status, "closed");
  const shortlisted = { ...filled, pendingJobInterview: { ...applied.pendingJobInterview!, status: "shortlisted" as const } };
  assert.equal(startJobInterview(shortlisted, club.id).pendingJobInterview?.status, "closed");
  const interviewing = { ...filled, pendingJobInterview: { ...applied.pendingJobInterview!, status: "in-progress" as const } };
  assert.equal(answerJobInterviewQuestion(interviewing, 0).pendingJobInterview?.status, "closed");
  const offered = { ...filled, pendingJobInterview: { ...applied.pendingJobInterview!, status: "offered" as const } };
  const rejected = applyForJob(offered, club.id);
  assert.equal(rejected.pendingJobInterview?.status, "closed");
  assert.equal(rejected.clubId, initial.clubId);
});

test("negotiated appointment transfers compensation and preserves agreed terms", () => {
  const initial = createCareer("Contract QA", "PLY");
  const target = initial.clubs.find(c => c.id !== initial.clubId && c.staff?.some(p => p.role === "First-Team Manager"))!;
  const open = structuredClone(initial);
  open.clubs.find(c => c.id === target.id)!.staff = target.staff!.filter(p => p.role !== "First-Team Manager");
  open.clubs.find(c => c.id === target.id)!.balance = 1e9;
  open.managerReputation = 100;
  open.managerContract = { ...open.managerContract!, weeklyWage: 10000, endSeason: open.season + 2 };
  const terms = managerContractTerms({ clubReputation: target.reputation, managerReputation: open.managerReputation,
    assessment: 85, currentContract: open.managerContract, season: open.season });
  open.pendingJobInterview = { clubId: target.id, status: "offered", questionIndex: 10, answers: [],
    offer: { weeklyWage: terms.baseWage, years: terms.years, compensation: terms.compensation, attempts: 0, terms } };
  const agreed = negotiateManagerOffer(open, terms.baseWage, 3);
  assert.equal(agreed.pendingJobInterview?.offer?.years, 3);
  const moved = applyForJob(agreed, target.id);
  assert.equal(moved.clubId, target.id);
  assert.equal(moved.managerContract?.endSeason, open.season + 2);
  assert.equal(moved.clubs.find(c => c.id === target.id)!.balance, 1e9 - terms.compensation);
  assert.equal(moved.clubs.find(c => c.id === initial.clubId)!.balance, open.clubs.find(c => c.id === initial.clubId)!.balance + terms.compensation);
  const former = moved.clubs.find(c => c.id === initial.clubId)!;
  const caretaker = former.staff?.find(p => p.role === "First-Team Manager");
  assert.ok(caretaker);
  assert.equal(moved.staffChanges?.[caretaker.id], former.id);
  assert.equal(moved.aiManagerCareers?.[caretaker.id]?.spells.at(-1)?.clubId, former.id);
});
