import type { Position, ResponsibilityArea, SquadLevel } from "./game";
import type { TrainingFocus } from "./training-planner";

/** Assign the relevant specialist to the work being performed. */
export function trainingCoachingAreas(position: Position, focus: string, level?: SquadLevel, age = 25) {
  let specialist: ResponsibilityArea;
  if (focus === "Physical") specialist = "fitnessCoaching";
  else if (focus === "Goalkeeping" || position === "GK") specialist = "goalkeepingCoaching";
  else if (focus === "Finishing") specialist = "attackingCoaching";
  else if (focus === "Technical") specialist = "possessionCoaching";
  else specialist = position === "DEF" ? "defensiveCoaching" : position === "MID" ? "midfieldCoaching" : "attackingCoaching";
  const development: ResponsibilityArea | null = level === "Reserves" ? (age <= 21 ? "u21Development" : "reserveDevelopment")
    : level === "U18" || level === "U16" || level === "Academy" || level === "Foundation" ? "u18Development" : null;
  return { specialist, development };
}

export function coachingDevelopmentFactor(specialist: number, development?: number) {
  const bounded = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 50));
  return 1 + (bounded(specialist) - 50) * .002 + (development === undefined ? 0 : (bounded(development) - 50) * .001);
}
