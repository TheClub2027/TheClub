import assert from "node:assert/strict";
import test from "node:test";
import { assessManagerBoardRequest, createCareer, getClub, getStaffCapacity, requestManagerBoardSupport, startStadiumProject, hasNewStadiumApproval, releaseStaff } from "./game";

test("board assessment explains decisions and prevents duplicate requests", () => {
  const career = createCareer("Board assessment QA", "WPR");
  const club = getClub(career);
  const assessment = assessManagerBoardRequest(club, "staff", 1, "Scout");
  const next = requestManagerBoardSupport(career, "staff", 1, "Scout");
  const updated = getClub(next);
  assert.equal(updated.managerBoardRequests?.[0].status, assessment.approved ? "Approved" : "Declined");
  assert.equal(getStaffCapacity(updated, "Scout").limit, getStaffCapacity(club, "Scout").limit + Number(assessment.approved));
  assert.equal(requestManagerBoardSupport(next, "staff", 1, "Scout"), next);
});

test("unaffordable and invalid requests expose their failed checks", () => {
  const career = createCareer("Board limits QA", "WPR");
  const club = { ...getClub(career), balance: 0, boardTrust: 10 };
  const assessment = assessManagerBoardRequest(club, "transfer", 1_000_000);
  assert.equal(assessment.approved, false);
  assert.ok(assessment.checks.some(check => check.label === "Board confidence" && !check.passed));
  assert.ok(assessment.checks.some(check => check.label === "Unallocated cash" && !check.passed));
  assert.equal(assessManagerBoardRequest(club, "staff", 1, "Chairperson").checks.at(-1)?.passed, false);
});

test("stadium approval is retained when the construction deposit cannot be funded", () => {
  const career = createCareer("Stadium funding QA", "WPR");
  const club = getClub(career);
  club.boardTrust = 80;
  club.balance = 1_000_000;
  const approved = requestManagerBoardSupport(career, "stadium", 1);
  assert.ok(hasNewStadiumApproval(getClub(approved)));
  assert.equal(startStadiumProject(approved, "New stadium · Test Ground", 4_000_000, 12, { capacity: 8000 }), approved);
  assert.ok(hasNewStadiumApproval(getClub(approved)));
  assert.equal(startStadiumProject(approved, "New stadium · Test Ground", -1, 12, {}), approved);
  const built = startStadiumProject(approved, "New stadium · Test Ground", 800_000, 12, { capacity: 8000 });
  assert.notEqual(built, approved);
  assert.equal(getClub(built).balance, 760_000);
  assert.equal(getClub(built).stadium.project?.finance?.paid, 240_000);
  assert.equal(hasNewStadiumApproval(getClub(built)), false);
  assert.equal(getClub(built).stadium.project?.cost, 800_000);
});

test("managers cannot dismiss board directors or the first-team manager", () => {
  const career = createCareer("Governance authority QA", "WPR");
  const club = getClub(career);
  for (const person of [...club.board!.filter(p => ["Chairperson", "Finance Director", "Supporter Director"].includes(p.role)), ...club.staff!.filter(p => p.role === "First-Team Manager")]) {
    assert.equal(releaseStaff(career, person.id), career);
  }
});
