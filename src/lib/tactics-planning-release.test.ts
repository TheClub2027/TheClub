import test from "node:test";
import assert from "node:assert/strict";
import { applyOppositionTacticalAdvice, commissionOppositionScouting, createCareer, advanceCareerDays, getMatchPreparation, getClub, setPlayerInLineupSlot, getOppositionTacticalAdvice } from "./game";
import { calculatePlayerMarketValue } from "./player-economy";

test("generated squads have varied, balanced first and reserve teams", () => {
  const career = createCareer("Squad planning QA", "WPR");
  const sizes = career.clubs.map(club => {
    const players = career.players.filter(player => player.clubId === club.id && !player.retired);
    const first = players.filter(player => player.squadLevel === "First team");
    const reserves = players.filter(player => player.squadLevel === "Reserves");
    assert.ok(first.length >= 20 && first.length <= 25, club.id);
    assert.ok(reserves.length >= 10 && reserves.length <= 20, club.id);
    assert.ok(["GK", "DEF", "MID", "FWD"].every(position => first.some(player => player.position === position)), club.id);
    return first.length;
  });
  assert.ok(new Set(sizes).size > 1);
  assert.equal(calculatePlayerMarketValue(60, 80, 12, "England"), 0);
  assert.ok(calculatePlayerMarketValue(65, 75, 20, "Nigeria") < calculatePlayerMarketValue(65, 75, 20, "England"));
});

test("opposition advice requires a filed report and applies a next-match plan", () => {
  const career = createCareer("Tactical advice QA", "WPR");
  assert.equal(applyOppositionTacticalAdvice(career), career);
  const first = career.lineup[0], second = career.lineup[1];
  career.playerPositions = { ["In possession|" + first]: { x: 20, y: 30 }, ["In possession|" + second]: { x: 60, y: 70 } };
  career.tacticalPositionAssignments = { [first]: "GK", [second]: "DC" };
  const swapped = setPlayerInLineupSlot(career, 0, second);
  assert.equal(swapped.lineup[0], second);
  assert.equal(swapped.lineup[1], first);
  assert.deepEqual(swapped.playerPositions?.["In possession|" + second], { x: 20, y: 30 });
  assert.equal(swapped.tacticalPositionAssignments?.[second], "GK");
  assert.equal(career.lineup[0], first);
  const club = getClub(career);
  const fixture = getMatchPreparation(career)!.fixture;
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  career.fixtures.push({ ...fixture, id: "observed-opponent-match", date: "2026-06-20", played: true,
    homeClubId: opponentId, awayClubId: career.clubId, homeGoals: 1, awayGoals: 0,
    homeTacticalSnapshot: { style: "Counter attack", formation: "4-4-2", mentality: "Defensive" },
  });
  club.balance = Math.max(club.balance, 1_000_000);
  club.scoutingBudget = 1_000_000;
  const commissioned = commissionOppositionScouting(career);
  assert.notEqual(commissioned, career);
  const advanced = advanceCareerDays(commissioned, 7);
  const preparation = getMatchPreparation(advanced);
  assert.ok(preparation?.report);
  assert.equal(preparation.opponentStyle, "Counter attack");
  assert.equal(preparation.opponentFormation, "4-4-2");
  assert.equal(preparation.opponentMentality, "Defensive");
  const advised = applyOppositionTacticalAdvice(advanced);
  const advice = getOppositionTacticalAdvice(advanced);
  assert.ok(advice);
  assert.equal(advised.formation, advice.formation);
  assert.equal(advised.defensiveLine, advice.defensiveLine);
  assert.deepEqual([...advised.lineup].sort(), [...advanced.lineup].sort());
  assert.equal(advised.style, preparation.recommendedStyle);
  assert.equal(advised.matchPreparation?.fixtureId, preparation.fixture.id);
  assert.ok(advised.defensiveLine !== undefined && advised.pressingIntensity !== undefined);
});
