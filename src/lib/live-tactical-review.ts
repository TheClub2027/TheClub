import type { MatchEvent, LiveMatchTacticalChanges, TacticalPhasePlan } from "./game";
import { getAnalystSummary, getPressingAnalysis } from "./match-analysis";

export type LiveTacticalReview = {
  title: string;
  evidence: string;
  caution: string;
  changes: LiveMatchTacticalChanges;
};

/** Combine independently suggested changes without restoring another phase's old instruction. */
export function mergeLiveTacticalAdvice(
  previous: LiveMatchTacticalChanges | null, incoming: LiveMatchTacticalChanges, baseline: TacticalPhasePlan,
): LiveMatchTacticalChanges {
  const merged = { ...previous, ...incoming };
  if (incoming.tacticalPhasePlan && previous?.tacticalPhasePlan) {
    const plan = { ...previous.tacticalPhasePlan };
    for (const phase of ["onBall", "transition", "offBall"] as const) {
      if (incoming.tacticalPhasePlan[phase] !== baseline[phase]) {
        Object.assign(plan, { [phase]: incoming.tacticalPhasePlan[phase] });
      }
    }
    merged.tacticalPhasePlan = plan;
  }
  return merged;
}

/** Suggestions are deliberately small, evidence-gated and never applied automatically. */
export function getLiveTacticalReviews(input: {
  events: readonly MatchEvent[]; clubId: string; opponentId: string; isHome: boolean;
  minute: number; goalDifference: number; plan: TacticalPhasePlan; pressing: number; line: number;
}): LiveTacticalReview[] {
  const { events, clubId, opponentId, isHome, minute, goalDifference, plan, pressing, line } = input;
  const recent = events.filter(e => e.minute > Math.max(0, minute - 15) && e.minute <= minute);
  const ours = getAnalystSummary(recent, clubId, isHome);
  const theirs = getAnalystSummary(recent, opponentId, !isHome);
  const pressure = getPressingAnalysis(recent, clubId, isHome);
  const suggestions: LiveTacticalReview[] = [];
  if (ours.classifiedPasses >= 6 && ours.passAccuracy !== null && ours.passAccuracy < 70 && plan.onBall !== "Patient build-up") {
    suggestions.push({ title: "Make passing safer", evidence: `${ours.passAccuracy}% of ${ours.classifiedPasses} classified passes were completed in the last 15 minutes.`,
      caution: "Shorter options may slow attacks and reduce space behind the defence.", changes: { tacticalPhasePlan: { ...plan, onBall: "Patient build-up" } } });
  }
  if (theirs.shots >= 2 && theirs.expectedGoals >= .45 && (plan.offBall !== "Low block" || line > 35)) {
    suggestions.push({ title: "Protect the defensive third", evidence: `The opposition produced ${theirs.shots} shots worth ${theirs.expectedGoals.toFixed(2)} xG in the last 15 minutes.`,
      caution: "Dropping deeper can invite pressure and leave fewer outlets.", changes: { defensiveLine: Math.min(line, 35), tacticalPhasePlan: { ...plan, offBall: "Low block" } } });
  }
  if (pressure.attempts >= 5 && pressure.success !== null && pressure.success < 30 && pressing > 45) {
    suggestions.push({ title: "Reduce the press", evidence: `Only ${pressure.wins} of ${pressure.attempts} recorded pressure contests were won.`,
      caution: "A lower press gives the opposition more time on the ball.", changes: { pressingIntensity: Math.max(35, pressing - 15) } });
  }
  if (minute >= 70 && recent.filter(e => e.type === "pass" || e.type === "carry" || e.type === "shot").length >= 8
    && goalDifference < 0 && ours.shots < 2 && plan.transition !== "Release quickly") {
    suggestions.push({ title: "Release the ball earlier", evidence: `Your side has ${ours.shots} shots in the last 15 minutes and trails by ${Math.abs(goalDifference)}.`,
      caution: "Earlier releases can increase turnovers.", changes: { tacticalPhasePlan: { ...plan, transition: "Release quickly" } } });
  }
  return suggestions;
}
