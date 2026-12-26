import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getManagerJobVacancies, applyForManagerJob, reviewManagerApplications,
  startJobInterview, answerJobInterviewQuestion, applyForJob } from "./game";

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
