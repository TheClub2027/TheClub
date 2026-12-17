import test from "node:test";
import assert from "node:assert/strict";
import { createCareer, getQuickMatchInputs, playMatchday, selectAIManagerStyle, validateMatchdayManagementPlan } from "./game";

test("inspecting quick match inputs cannot change either club's saved tactics", () => {
  const career = createCareer("Match input audit", "WPR");
  const fixture = career.fixtures.find(item => item.round === career.round &&
    [item.homeClubId, item.awayClubId].includes(career.clubId))!;
  const home = career.clubs.find(club => club.id === fixture.homeClubId)!;
  const away = career.clubs.find(club => club.id === fixture.awayClubId)!;
  const before = [structuredClone(home), structuredClone(away)];
  const inputs = getQuickMatchInputs(career, home.id, away.id);
  assert.deepEqual([home, away], before, "previewing must not commit AI decisions");
  assert.deepEqual(getQuickMatchInputs(career, home.id, away.id), inputs, "repeated previews are deterministic");
  const committed = { ...career, clubs: career.clubs.map(club => structuredClone(club)) };
  const homeStyle = home.id === career.clubId ? inputs.homeStyle
    : selectAIManagerStyle(committed.clubs.find(club => club.id === home.id)!, away.id === career.clubId ? inputs.awayStyle : away.aiTactics?.style ?? "Possession", career.season, career.round);
  const awayStyle = away.id === career.clubId ? inputs.awayStyle
    : selectAIManagerStyle(committed.clubs.find(club => club.id === away.id)!, home.id === career.clubId ? inputs.homeStyle : home.aiTactics?.style ?? "Possession", career.season, career.round);
  assert.deepEqual(getQuickMatchInputs(committed, home.id, away.id, { styles: { home: homeStyle, away: awayStyle } }), inputs,
    "previewed strength includes the same instructions as a committed selection");
});

test("a manager's half-time directive cannot change an unrelated fixture", () => {
  const career = createCareer("Directive isolation audit", "WPR");
  const managed = career.fixtures.find(fixture => fixture.round === career.round &&
    [fixture.homeClubId, fixture.awayClubId].includes(career.clubId))!;
  const other = career.fixtures.find(fixture => fixture.round === career.round && fixture.id !== managed.id &&
    ![fixture.homeClubId, fixture.awayClubId].some(id => [managed.homeClubId, managed.awayClubId].includes(id)))!;
  assert.ok(other);
  career.fixtures = [managed, other];
  const clubs = new Set([managed.homeClubId, managed.awayClubId, other.homeClubId, other.awayClubId]);
  career.players = career.players.filter(player => player.clubId && clubs.has(player.clubId));
  const balanced = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const press = { substitutions: [], secondHalfDirective: "Raise the press" as const };
  assert.equal(validateMatchdayManagementPlan(career, press), true);
  for (const seed of [19401, 19402, 19403, 19404]) {
    const score = (plan: typeof balanced | typeof press) => {
      const result = playMatchday(career, seed, plan).fixtures.find(fixture => fixture.id === other.id)!;
      assert.equal(result.played, true);
      return [result.homeGoals, result.awayGoals];
    };
    assert.deepEqual(score(press), score(balanced), `unrelated fixture at seed ${seed}`);
  }
});
