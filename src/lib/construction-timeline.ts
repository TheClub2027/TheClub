import type { Stadium } from "./game";

/** Planning milestones estimated from the funded project's total duration. */
export function getConstructionTimeline(project: NonNullable<Stadium["project"]>, totalWeeks?: number) {
  if (!totalWeeks || totalWeeks < project.weeksLeft) return null;
  const elapsed = project.progressDays === undefined ? totalWeeks - project.weeksLeft : project.progressDays / 7;
  const boundaries = [0, totalWeeks * .25, totalWeeks * .75, totalWeeks];
  return ["Site preparation", "Construction", "Inspection and opening"].map((name, i) => ({
    name, start: boundaries[i], end: boundaries[i + 1],
    status: elapsed >= boundaries[i + 1] ? "Complete" : elapsed >= boundaries[i] ? "In progress" : "Upcoming"
  }));
}
