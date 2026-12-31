import assert from "node:assert/strict";
import test from "node:test";
import { createCareer, getClub, getStaffCapacity, hireStaff, releaseStaff, negotiateStaffAppointment, requestManagerBoardSupport, hasNewStadiumApproval } from "./game";
import { createClubPersonnel, searchWorldStaff, STAFF_ROLES, staffPositionLimits, staffStartIndexForClub } from "./world-staff-database";

test("football staff and Director of Football vacancies can be filled", () => {
  const career = createCareer("Staff position QA", "WPR");
  const club = getClub(career);
  const scout = club.staff!.find(person => person.role === "Scout")!;
  const released = releaseStaff(career, scout.id);
  const candidate = searchWorldStaff("", "Scout", "Available", 0, 1, released.staffChanges ?? {}).people[0];
  assert.ok(candidate);
  const next = hireStaff(released, candidate.id, true);
  assert.notEqual(next, released);
  assert.equal(next.staffChanges?.[candidate.id], club.id);
  for (const reputation of [30, 45, 60, 75, 90]) {
    const roster = createClubPersonnel("WPR", "Westport", staffStartIndexForClub("WPR"), reputation);
    const limits = staffPositionLimits(reputation);
    for (const role of STAFF_ROLES) {
      const count = [...roster.staff, ...roster.board].filter(person => person.role === role).length;
      assert.ok(count <= limits[role], `${role}: ${count} exceeds ${limits[role]}`);
    }
  }
});

test("staff allocations scale and board approval creates additional places", () => {
  assert.equal(staffPositionLimits(30).Scout, 3);
  assert.equal(staffPositionLimits(90).Scout, 15);
  const career = createCareer("Board staffing QA", "WPR");
  const club = getClub(career);
  const requested = requestManagerBoardSupport(career, "staff", 2, "Scout");
  const updated = getClub(requested);
  assert.equal(updated.managerBoardRequests?.[0]?.status, "Approved");
  assert.equal(getStaffCapacity(updated, "Scout").limit, getStaffCapacity(club, "Scout").limit + 2);
  const stadium = requestManagerBoardSupport(requested, "stadium", 1);
  assert.equal(hasNewStadiumApproval(getClub(stadium)), true);
  const candidate = searchWorldStaff("", "Scout", "Available", 0, 1).people[0];
  assert.ok(candidate);
  const counter = negotiateStaffAppointment(requested, candidate.id, 1, 2);
  assert.equal(counter.status, "Countered");
});

test("staff club search follows appointments and releases", () => {
  const candidate = searchWorldStaff("", "Scout", "Available", 0, 1).people[0];
  assert.ok(candidate);
  const appointed = searchWorldStaff(candidate.name, "Scout", "At a club", 0, 20, { [candidate.id]: "WPR" });
  assert.ok(appointed.people.some(person => person.id === candidate.id && person.clubId === "WPR"));
  const clubName = appointed.people.find(person => person.id === candidate.id)!.clubName!;
  const byClub = searchWorldStaff(clubName, "Scout", "At a club", 0, 100, { [candidate.id]: "WPR" });
  assert.ok(byClub.people.some(person => person.id === candidate.id));
  const released = searchWorldStaff(candidate.name, "Scout", "Available", 0, 20, { [candidate.id]: null });
  assert.ok(released.people.some(person => person.id === candidate.id && person.clubId === null));
});

test("approaching employed staff repairs responsibilities at both clubs", () => {
  const career = createCareer("Staff movement QA", "WPR");
  const destination = getClub(career);
  destination.reputation = 99;
  destination.balance = 100_000_000;
  destination.wageBudget = 10_000_000;
  const source = career.clubs.find(club => club.id !== destination.id && club.staff?.some(person => person.role === "Head Scout"))!;
  const candidate = source.staff!.find(person => person.role === "Head Scout")!;
  source.responsibilities!.scouting = candidate.id;
  const replaced = destination.staff!.find(person => person.role === "Head Scout")!;
  destination.responsibilities!.scouting = replaced.id;
  const result = negotiateStaffAppointment(career, candidate.id, 1_000_000, 2, true, replaced.id);
  assert.equal(result.status, "Accepted");
  const formerClub = getClub(result.career, source.id);
  const newClub = getClub(result.career);
  assert.ok(!formerClub.staff!.some(person => person.id === candidate.id));
  assert.notEqual(formerClub.responsibilities?.scouting, candidate.id);
  assert.equal(newClub.responsibilities?.scouting, candidate.id);
  assert.equal(result.career.staffChanges?.[replaced.id], null);
});
