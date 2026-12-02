import assert from "node:assert/strict";
import test from "node:test";
import { getPlayerPhotoPortrait, getPlayerPhotoPortraitPoolSize, getPortraitRegistrationOrder, getStaffPhotoPortrait, registerPlayerPhotoPortraits } from "./player-faces";

test("portrait allocation prioritizes senior squads and keeps under-16s hidden", () => {
  const order = getPortraitRegistrationOrder([
    { id: "academy-15", age: 15, clubId: "club-a", squadLevel: "U16" },
    { id: "world-50000", age: 22, clubId: "club-b", squadLevel: "First team" },
    { id: "managed-keeper", age: 19, clubId: "club-a", squadLevel: "First team" },
    { id: "academy-17", age: 17, clubId: "club-b", squadLevel: "Academy" },
    { id: "retired-keeper", age: 37, retired: true, clubId: "club-a", squadLevel: "First team" },
  ], "club-a");

  assert.deepEqual(order.eligibleIds, ["world-50000", "managed-keeper", "academy-17", "retired-keeper"]);
  assert.deepEqual(order.managedIds, ["managed-keeper"]);
  assert.deepEqual(order.priorityIds, ["managed-keeper", "world-50000", "academy-17", "retired-keeper"]);
});

test("staff portraits are stable and cannot shift player portrait assignments", () => {
  const staffIds = ["staff-00000", "staff-00001", "staff-00002"];
  const staffPortraits = staffIds.map((id) => getStaffPhotoPortrait(id));

  assert.ok(staffPortraits.every(Boolean), "staff with available catalogue slots receive visible portraits");
  assert.equal(new Set(staffPortraits.map((portrait) => portrait?.slot)).size, staffIds.length, "staff identities do not share a face within the staff registry");
  assert.deepEqual(staffIds.map((id) => getStaffPhotoPortrait(id)), staffPortraits, "staff portraits stay the same across repeated renders");

  assert.ok(getStaffPhotoPortrait("staff-35466"), "the last catalogue face can be assigned to staff");
  assert.equal(getStaffPhotoPortrait("staff-35467"), null, "staff beyond the catalogue use the blackout fallback instead of recycling faces");
  const playerId = "world-00001";
  const playerPortrait = getPlayerPhotoPortrait(playerId);
  assert.ok(playerPortrait);
  getStaffPhotoPortrait("staff-00003");
  assert.deepEqual(getPlayerPhotoPortrait(playerId), playerPortrait, "registering more staff cannot shift a player's existing portrait");
});

test("a new career reserves real portraits for its own managed squad", () => {
  const poolSize = getPlayerPhotoPortraitPoolSize();
  const firstCareerIds = Array.from({ length: poolSize }, (_, index) => `world-${String(index + 1).padStart(5, "0")}`);
  registerPlayerPhotoPortraits(firstCareerIds, [], "portrait-career-a:club-a");
  assert.ok(getPlayerPhotoPortrait("world-00001"), "the first career fills the finite portrait catalogue");

  const managedSquadPlayer = `world-${String(poolSize + 100_000).padStart(5, "0")}`;
  const nextCareerIds = [
    ...Array.from({ length: poolSize - 1 }, (_, index) => `world-${String(index + 2).padStart(5, "0")}`),
    managedSquadPlayer,
  ];
  registerPlayerPhotoPortraits(nextCareerIds, [managedSquadPlayer], "portrait-career-b:club-b");

  const managedPortrait = getPlayerPhotoPortrait(managedSquadPlayer);
  const otherPortrait = getPlayerPhotoPortrait(nextCareerIds[0]);
  assert.ok(managedPortrait, "the second career's managed player receives a visible face despite having a high world ID");
  assert.ok(otherPortrait);
  assert.notEqual(managedPortrait.slot, otherPortrait.slot, "faces remain unique within the active save");
  assert.equal(getPlayerPhotoPortrait("world-00001"), null, "the prior save is no longer consuming the active save's finite catalogue");
});

