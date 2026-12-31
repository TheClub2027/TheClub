import type { MatchTacticalSnapshot, MatchStats } from "./game";
import { expectedGoalsPer90 } from "./match-scoring";

type QuickStatisticsInput = {
  home: MatchTacticalSnapshot;
  away: MatchTacticalSnapshot;
  homePower: number;
  awayPower: number;
  homeAdvantage: number;
  homeSetPieceXg: number;
  awaySetPieceXg: number;
  homeGoals: number;
  awayGoals: number;
  periods?: { minutes: number; home: MatchTacticalSnapshot; away: MatchTacticalSnapshot; homePower: number; awayPower: number;
    homeDefence?: number; awayDefence?: number }[];
};

const bound = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

/** Estimate control from the two plans in the current passage. */
export function quickPossessionShare(home: MatchTacticalSnapshot, away: MatchTacticalSnapshot, homePower: number, awayPower: number, homeAdvantage: number) {
  const control = (t: MatchTacticalSnapshot) => {
    const plan = t.tacticalPhasePlan;
    const buildup = plan?.onBall === "Patient build-up" ? 6
      : plan?.onBall === "Play through the press" ? 3
      : plan?.onBall === "Direct play" ? -5 : 0;
    const transition = plan?.transition === "Secure possession" ? 3
      : plan?.transition === "Counter-attack" || plan?.transition === "Release quickly" ? -2 : 0;
    return buildup + transition - ((t.passingTempo ?? 50) - 50) * .035;
  };
  const disruption = (defender: MatchTacticalSnapshot, attacker: MatchTacticalSnapshot) =>
    defender.tacticalPhasePlan?.offBall === "High press"
      ? ((defender.pressingIntensity ?? 55) - 45) * .09
        * (attacker.tacticalPhasePlan?.onBall === "Patient build-up" || attacker.tacticalPhasePlan?.onBall === "Play through the press" ? 1 : .35)
      : 0;
  return bound(50 + control(home) - control(away) + (homePower - awayPower) * .20 + homeAdvantage * 3
    + disruption(home, away) - disruption(away, home), 30, 70);
}

/** Lightweight match-report estimates for the quick engine. The live engine
 * records individual actions; quick reports condition their estimates on the
 * actual score and the same tactical inputs used to resolve the fixture. */
export function getQuickMatchStatistics(input: QuickStatisticsInput, random: () => number): MatchStats {
  const { home, away, homePower, awayPower, homeGoals, awayGoals } = input;
  const shareFor = (home: MatchTacticalSnapshot, away: MatchTacticalSnapshot, homePower: number, awayPower: number) =>
    quickPossessionShare(home, away, homePower, awayPower, input.homeAdvantage);
  const periods = input.periods?.filter(p => p.minutes > 0);
  const minutes = periods?.reduce((sum, p) => sum + p.minutes, 0) ?? 0;
  const share = minutes && periods ? periods.reduce((sum, p) => sum + p.minutes * shareFor(p.home, p.away, p.homePower, p.awayPower), 0) / minutes
    : shareFor(home, away, homePower, awayPower);
  const homeShare = Math.round(bound(share + (random() - .5) * 8, 30, 70));
  const line = (goals: number, power: number, opponent: number, advantage: number, setPieces: number, tactics: MatchTacticalSnapshot, share: number, isHome: boolean) => {
    const baseline = minutes && periods ? periods.reduce((sum, p) => sum + p.minutes * (isHome
      ? expectedGoalsPer90(p.homePower, p.awayDefence ?? p.awayPower, advantage, setPieces)
      : expectedGoalsPer90(p.awayPower, p.homeDefence ?? p.homePower, advantage, setPieces)), 0) / minutes
      : expectedGoalsPer90(power, opponent, advantage, setPieces);
    // A scoreline is evidence about chance quality, but finishing variance
    // remains substantial. Keep xG independent enough to show overperformance.
    const xg = Math.max(.12, Math.round((baseline * .65 + goals * .20 + (.15 + random() * .7) * .15) * 10) / 10);
    const wide = minutes && periods ? periods.reduce((sum, p) => sum + p.minutes *
      ((isHome ? p.home : p.away).tacticalPhasePlan?.onBall === "Overload the flanks" ? 1 : 0), 0) / minutes
      : tactics.tacticalPhasePlan?.onBall === "Overload the flanks" ? 1 : 0;
    const shots = Math.max(goals, Math.round(bound(5 + baseline * 3 + (share - 50) * .09 + wide + (random() - .5) * 6, 2, 25)));
    const onTarget = bound(Math.round(shots * (.28 + random() * .22)), goals, shots);
    const corners = Math.max(0, Math.round(shots * (.28 + random() * .24) + wide - 1));
    return { shots, shotsOnTarget: onTarget, possession: share, corners, expectedGoals: xg };
  };
  return {
    home: line(homeGoals, homePower, awayPower, input.homeAdvantage, input.homeSetPieceXg, home, homeShare, true),
    away: line(awayGoals, awayPower, homePower, 0, input.awaySetPieceXg, away, 100 - homeShare, false),
  };
}
