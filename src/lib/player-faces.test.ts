import assert from "node:assert/strict";
import test from "node:test";
import { getPlayerPhotoPortrait, getStaffPhotoPortrait } from "./player-faces";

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
