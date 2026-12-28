import assert from "node:assert/strict";
import test from "node:test";
import { createCareer, getClub, normalizeCareer, renewStaffContract, settleStaffContractExpiries, resolveStaffCareerRequest } from "./game";
import { searchWorldStaff } from "./world-staff-database";

test("approved staff promotions appear in the directory after save normalization", () => {
  const career = createCareer("Staff promotion QA", "WPR");
  const club = getClub(career);
  const coach = club.staff!.find(person => person.role === "First-Team Coach")!;
  assert.ok(coach);
  club.balance = 10_000_000;
  club.wageBudget = 10_000_000;
  career.staffCareerRequests = [{
    id: "promotion-test", clubId: club.id, staffId: coach.id, kind: "Promotion",
    status: "Awaiting manager", date: "2026-07-01", requestedWeeklyWage: coach.wage,
    currentRole: coach.role, targetRole: "Assistant Manager", reason: "Leadership qualification",
  }];
  const promoted = resolveStaffCareerRequest(career, "promotion-test", "Approve");
  assert.notEqual(promoted, career);
  const loaded = normalizeCareer(JSON.parse(JSON.stringify(promoted)));
  const roster = getClub(loaded).staff!.find(person => person.id === coach.id)!;
  assert.equal(roster.role, "Assistant Manager");
  const directory = searchWorldStaff(coach.name, "Assistant Manager", "At a club", 0, 100, loaded.staffChanges, [], undefined, false, loaded.staffProfiles, loaded.season);
  assert.equal(directory.people.find(person => person.id === coach.id)?.role, roster.role);
});

test("renewals survive season expiry and expired football staff leave cleanly", () => {
  const career = createCareer("Staff lifecycle QA", "WPR");
  const club = getClub(career);
  const staff = club.staff!.find(person => person.role === "Scout")!;
  assert.ok(staff);
  assert.equal(renewStaffContract(career, staff.id, 1, 2), career);
  const renewed = renewStaffContract(career, staff.id, Math.ceil(staff.wage * 1.05), 2);
  assert.notEqual(renewed, career);
  const renewedClub = getClub(renewed);
  const member = renewedClub.staff!.find(person => person.id === staff.id)!;
  assert.equal(member.contractExpirySeason, renewed.season + 2);
  renewed.season += 1;
  settleStaffContractExpiries(renewed);
  assert.ok(renewedClub.staff!.some(person => person.id === staff.id));
  renewed.season += 1;
  settleStaffContractExpiries(renewed);
  assert.ok(!renewedClub.staff!.some(person => person.id === staff.id));
  assert.equal(renewed.staffChanges?.[staff.id], null);
  const directory = searchWorldStaff(staff.name, "Scout", "Available", 0, 20, renewed.staffChanges, [], undefined, false, renewed.staffProfiles);
  assert.equal(directory.people.find(person => person.id === staff.id)?.age, staff.age + 2);
  assert.ok(renewed.news.some(item => item.id === `staff-expiry-${renewed.season}-${staff.id}`));
  const count = renewed.news.length;
  settleStaffContractExpiries(renewed);
  assert.equal(renewed.news.length, count);
});

test("legacy staff expiry migration is stable and AI vacancies are reconciled", () => {
  const career = createCareer("Legacy staff QA", "WPR");
  const club = getClub(career);
  const scout = club.staff!.find(person => person.role === "Scout")!;
  delete scout.contractExpirySeason;
  const normalized = normalizeCareer(career);
  const migrated = getClub(normalized).staff!.find(person => person.id === scout.id)!;
  assert.ok(migrated.contractExpirySeason! > normalized.season);
  assert.equal(getClub(normalizeCareer(normalized)).staff!.find(person => person.id === scout.id)?.contractExpirySeason, migrated.contractExpirySeason);
  const other = normalized.clubs.find(item => item.id !== normalized.clubId && item.staff?.some(person => person.role === "Scout"))!;
  assert.ok(other);
  const expiring = other.staff!.find(person => person.role === "Scout")!;
  const priorAge = expiring.age;
  normalized.season += 1;
  expiring.contractExpirySeason = normalized.season;
  settleStaffContractExpiries(normalized);
  const retained = other.staff!.find(person => person.id === expiring.id);
  assert.equal(expiring.age, priorAge + 1);
  settleStaffContractExpiries(normalized);
  assert.equal(expiring.age, priorAge + 1);
  if (retained) assert.ok(retained.contractExpirySeason! > normalized.season);
  else {
    const employer = normalized.staffChanges?.[expiring.id];
    assert.ok(employer !== other.id, "the departed scout is no longer employed by the former club");
    if (employer) assert.ok(normalized.clubs.find(team => team.id === employer)?.staff?.some(person => person.id === expiring.id));
  }
  assert.ok(new Set(other.staff!.map(person => person.id)).size === other.staff!.length);
});
