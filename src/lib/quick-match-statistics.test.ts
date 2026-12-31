import test from "node:test";
import assert from "node:assert/strict";
import type { MatchTacticalSnapshot } from "./game";
import { getQuickMatchStatistics } from "./quick-match-statistics";

const patient: MatchTacticalSnapshot = { style: "Possession", formation: "4-3-3", mentality: "Balanced",
  tacticalPhasePlan: { onBall: "Patient build-up", transition: "Secure possession", offBall: "Mid block" } };
const direct: MatchTacticalSnapshot = { style: "Counter attack", formation: "4-4-2", mentality: "Balanced",
  tacticalPhasePlan: { onBall: "Direct play", transition: "Counter-attack", offBall: "Low block" } };
const input = { home: patient, away: direct, homePower: 60, awayPower: 60, homeAdvantage: .18,
  homeSetPieceXg: 0, awaySetPieceXg: 0, homeGoals: 2, awayGoals: 1 };

test("quick reports reflect tactical possession and opposition pressure", () => {
  const normal = getQuickMatchStatistics(input, () => .5);
  const press = getQuickMatchStatistics({ ...input, away: { ...direct, pressingIntensity: 90,
    tacticalPhasePlan: { ...direct.tacticalPhasePlan!, offBall: "High press" } } }, () => .5);
  const reversed = getQuickMatchStatistics({ ...input, home: direct, away: patient }, () => .5);
  assert.ok(normal.home.possession > 50);
  assert.ok(press.home.possession < normal.home.possession);
  assert.ok(reversed.home.possession < 50);
});

test("quick report totals remain plausible and reconcile with the score", () => {
  for (const roll of [0, .25, .5, .75, .999]) {
    const stats = getQuickMatchStatistics({ ...input, homeGoals: 5, awayGoals: 0 }, () => roll);
    assert.equal(stats.home.possession + stats.away.possession, 100);
    for (const [side, goals] of [[stats.home, 5], [stats.away, 0]] as const) {
      assert.ok(side.shots >= side.shotsOnTarget && side.shotsOnTarget >= goals);
      assert.ok(side.expectedGoals > 0 && side.corners >= 0);
      assert.ok(side.possession >= 30 && side.possession <= 70);
    }
  }
});

test("quick reports weight tactical changes by the time spent in each phase", () => {
  const steady = getQuickMatchStatistics(input, () => .5);
  const changed = getQuickMatchStatistics({ ...input, periods: [
    { minutes: 45, home: patient, away: direct, homePower: 60, awayPower: 60 },
    { minutes: 45, home: direct, away: patient, homePower: 60, awayPower: 60 },
  ] }, () => .5);
  assert.ok(changed.home.possession < steady.home.possession);
  assert.equal(changed.home.possession + changed.away.possession, 100);
  const strongerLate = getQuickMatchStatistics({ ...input, periods: [
    { minutes: 45, home: patient, away: direct, homePower: 60, awayPower: 60 },
    { minutes: 45, home: direct, away: patient, homePower: 80, awayPower: 50 },
  ] }, () => .5);
  assert.ok(strongerLate.home.expectedGoals > changed.home.expectedGoals);
  assert.ok(strongerLate.away.expectedGoals < changed.away.expectedGoals);
});

test("quick shot and corner estimates reflect time spent attacking wide", () => {
  const narrow = { ...patient, tacticalPhasePlan: { ...patient.tacticalPhasePlan!, onBall: "Quick combinations" as const } };
  const wide = { ...narrow, tacticalPhasePlan: { ...narrow.tacticalPhasePlan, onBall: "Overload the flanks" as const } };
  const period = (home: MatchTacticalSnapshot, minutes: number) => ({ home, away: direct, minutes, homePower: 60, awayPower: 60 });
  const stats = (first: MatchTacticalSnapshot, second: MatchTacticalSnapshot) => getQuickMatchStatistics({
    ...input, home: narrow, periods: [period(first, 45), period(second, 45)],
  }, () => .5).home;
  const early = stats(wide, narrow);
  const late = stats(narrow, wide);
  assert.deepEqual(early, late, "the duration matters regardless of the final plan");
  assert.ok(stats(wide, wide).corners > stats(narrow, narrow).corners);
});
