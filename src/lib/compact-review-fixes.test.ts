import test from "node:test";
import assert from "node:assert/strict";
import { getWorldPlayerName, isPlayerNameCompatible, removeGeneratedMiddleInitials } from "./player-names";
import { transferColumns } from "./transfer-columns";
import { hasUnresolvedPlayerListingConcern, setPlayerMarketListing, type Career } from "./game";

test("world names use ordinary names and old generated initials can be removed", () => {
  for (const country of ["England", "Spain", "Japan", "Brazil", "Nigeria"]) {
    for (const index of [0, 97, 1000, 100000, 300000]) {
      const name = getWorldPlayerName(index, country);
      assert.doesNotMatch(name, /\b[A-Z]{1,4}\./);
      assert.ok(isPlayerNameCompatible(name, country));
    }
  }
  assert.equal(removeGeneratedMiddleInitials("Gonzalo CG. Alonso"), "Gonzalo Alonso");
  assert.equal(removeGeneratedMiddleInitials("Jean De Smet"), "Jean De Smet");
});

test("transfer defaults keep position visible and club reputation optional", () => {
  const columns = transferColumns();
  assert.equal(columns.find(c => c.key === "position")?.visible, true);
  assert.equal(columns.find(c => c.key === "clubReputation")?.visible, false);
});

test("listing an important player raises a concern once", () => {
  const career = { id: "test", clubId: "club", manager: "Alex", season: 1, round: 1, calendarDate: "2026-07-01",
    players: [{ id: "p", clubId: "club", name: "Test Player", age: 25, morale: 70, contractRole: "Important" }],
    relationshipMemory: [] } as unknown as Career;
  const listed = setPlayerMarketListing(career, "p", "Transfer listed");
  assert.equal(listed.players[0].transferListed, true);
  assert.equal(listed.players[0].morale, 66);
  assert.equal(hasUnresolvedPlayerListingConcern(listed, "p"), true);
  assert.equal(setPlayerMarketListing(listed, "p", "Transfer listed"), listed);
  const cleared = setPlayerMarketListing(listed, "p", "Available");
  assert.equal(cleared.players[0].transferListed, false);
});
