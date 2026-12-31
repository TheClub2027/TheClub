import test from "node:test";
import assert from "node:assert/strict";
import { kitClash, kitContrast } from "./kit-contrast";
import { getLeagueForm } from "./league-form";
import { getWorkspaceHelp } from "./workspace-help";
import type { Career } from "./game";

test("kit contrast handles identical, contrasting and invalid colours", () => {
  assert.equal(kitContrast("#ffffff", "#000000"), 21);
  assert.equal(kitClash("#ffffff", "#ffffff").risk, "High");
  assert.equal(kitClash("#ffffff", "#000000").risk, "Low");
  assert.equal(kitClash("invalid", "#000000").risk, "Unknown");
});
test("league form excludes cups and friendlies and retains the latest five", () => {
  const fixtures = Array.from({length: 7}, (_, i) => ({ id: String(i), leagueId: "L", played: true,
    competition: i === 6 ? "friendly" : "league", date: "2026-07-" + String(i+1).padStart(2,"0"),
    round: i+1, homeClubId: "A", awayClubId: "B", homeGoals: i % 2, awayGoals: 0 }));
  const form = getLeagueForm({ fixtures } as unknown as Career, "L");
  assert.deepEqual(form.get("A"), ["W","D","W","D","W"]);
  assert.deepEqual(form.get("B"), ["L","D","L","D","L"]);
});
test("context help covers major workspaces and has a fallback", () => {
  assert.match(getWorkspaceHelp("medical"), /rehabilitation/);
  assert.match(getWorkspaceHelp("unknown"), /workspace controls/);
});
