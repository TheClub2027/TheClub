import test from "node:test";
import assert from "node:assert/strict";
import { getHistoricalChampionsShield, type HistoricalClubSeed } from "./historical-football";

const teams = new Map(["a", "b", "c"].map((id, index) => [id, {
  id, name: id, country: "England", region: "National", leagueId: "premier", reputation: 70 - index * 5
} satisfies HistoricalClubSeed]));

test("historical shield uses actual previous champions and resolves draws", () => {
  const league = { table: ["a", "b"].map(clubId => ({ clubId })) } as never;
  const tie = getHistoricalChampionsShield(1, league, { winnerClubId: "c" }, teams)!;
  assert.equal(tie.homeClubId, "a");
  assert.equal(tie.awayClubId, "c");
  assert.ok([tie.homeClubId, tie.awayClubId].includes(tie.winnerClubId));
  if (tie.homeGoals === tie.awayGoals) assert.notEqual(tie.homePenalties, tie.awayPenalties);
  assert.deepEqual(tie, getHistoricalChampionsShield(1, league, { winnerClubId: "c" }, teams));
  const double = getHistoricalChampionsShield(1, league, { winnerClubId: "a" }, teams)!;
  assert.equal(double.awayClubId, "b");
});
