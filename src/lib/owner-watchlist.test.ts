import test from "node:test";
import assert from "node:assert/strict";
import { createOwnershipCareer, setOwnerManagerWatchlist, normalizeCareer } from "./game";
import { getOwnerStaffShortlist } from "./ownership-shortlist";

test("private manager watchlists persist and reject other clubs and duplicate saves", () => {
  const career = createOwnershipCareer("Watchlist QA", "WPR");
  const candidate = getOwnerStaffShortlist(career, career.clubId, "First-Team Manager")[0];
  assert.ok(candidate);
  assert.equal(setOwnerManagerWatchlist(career, "unowned", candidate.id, true), career);
  const saved = setOwnerManagerWatchlist(career, career.clubId, candidate.id, true);
  assert.deepEqual(saved.ownershipCareer?.managerWatchlists?.[career.clubId], [candidate.id]);
  assert.equal(setOwnerManagerWatchlist(saved, career.clubId, candidate.id, true), saved);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored.ownershipCareer?.managerWatchlists?.[career.clubId], [candidate.id]);
  assert.deepEqual(setOwnerManagerWatchlist(restored, career.clubId, candidate.id, false).ownershipCareer?.managerWatchlists?.[career.clubId], []);
});
