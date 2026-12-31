import test from "node:test";
import assert from "node:assert/strict";
import { getBackgroundPlayerProfile, type Career } from "./game";
import { getBackgroundRosterMarket } from "./background-roster-market";
import { simulateWorldCountrySeason } from "./world-season-simulation";

test("background profiles follow the player's identity across transfers", () => {
  const first = simulateWorldCountrySeason(1, "Japan")!.summary;
  const second = simulateWorldCountrySeason(2, "Japan")!.summary;
  const market = getBackgroundRosterMarket("Japan", 2, 10);
  const move = market.moves.find(m => m.fromClubId !== m.toClubId && m.kind !== "Loan return");
  assert.ok(move);
  const career = { worldLeagueHistory: [first, second] } as unknown as Career;
  const profile = getBackgroundPlayerProfile(career, move.playerId);
  assert.ok(profile);
  assert.equal(profile.clubId, move.toClubId);
  assert.equal(profile.careerHistory.at(-1)?.season, 2);
  assert.ok(profile.careerHistory.every(row => row.appearances >= 0));
  assert.equal(getBackgroundPlayerProfile(career, "world-history-player-missing-1-0"), null);
});
