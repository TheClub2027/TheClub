import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getClubArchive } from "./game";
import { getPreCareerChampionsShields, getPreCareerCountryHistory, getPreCareerCupHistory } from "./historical-football";

test("opening shield and historical honours share the previous season ledger", () => {
  const career = createCareer("History QA", "WPR");
  const shields = getPreCareerChampionsShields(career.preCareerHistorySeed);
  const leagues = getPreCareerCountryHistory(career.preCareerHistorySeed, "England").filter(item => item.leagueId === "premier");
  const cups = getPreCareerCupHistory(career.preCareerHistorySeed, "England");
  assert.equal(shields.length, 30);
  for (const shield of shields) {
    const league = leagues.find(item => item.season === shield.season - 1)!;
    const cup = cups.find(item => item.season === shield.season - 1)!;
    assert.equal(shield.final.homeClubId, league.table[0].clubId);
    assert.equal(shield.final.awayClubId, cup.winnerClubId === league.table[0].clubId ? league.table[1].clubId : cup.winnerClubId);
  }
  const opening = shields.find(item => item.season === 1)!;
  const fixture = career.continentalFixtures!.find(item => item.competitionName === "The Club Champions Shield")!;
  assert.deepEqual([fixture.homeClubId, fixture.awayClubId], [opening.final.homeClubId, opening.final.awayClubId]);
  const past = shields.find(item => item.season < 1)!;
  assert.ok(getClubArchive(career, past.winnerClubId).cupHonours.some(item => item.season === past.season && item.competition === past.competition && item.result === "Winner"));
});
