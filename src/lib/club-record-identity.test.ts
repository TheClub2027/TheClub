import test from "node:test";
import assert from "node:assert/strict";
import { getClub, type Career, type Club } from "./game";

test("club commands retain changes to the canonical record even with legacy display labels", () => {
  const club = { id: "TEST123", name: "TEST123", shortName: "TEST123", city: "Northport", boardTrust: 60 } as Club;
  const career = { clubId: club.id, clubs: [club] } as Career;
  const resolved = getClub(career);
  assert.equal(resolved, club);
  resolved.boardTrust = 73;
  assert.equal(career.clubs[0].boardTrust, 73);
  assert.equal(getClub(career, "test123"), club);
});
