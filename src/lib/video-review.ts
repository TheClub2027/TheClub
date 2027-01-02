import type { MatchEvent } from "./game";

// Presentation only. Use the adjudicated incident so skipping a review cannot
// change the match, the replay or the suspension ledger.
export function reviewIncident(event: MatchEvent) {
  if (event.type === "red-card" && event.dismissalType === "straight-red") return "Straight red";
  if (event.isPenalty && ["shot", "goal", "save"].includes(event.type)) return "Penalty";
  if (event.type === "goal" && (event.defensiveContest || (event.expectedGoals ?? 1) <= .12)) return "Goal";
  return null;
}
