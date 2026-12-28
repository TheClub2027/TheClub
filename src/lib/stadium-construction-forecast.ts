import type { Stadium } from "./game";
import { advanceConstructionClock } from "./stadium-construction-clock";
import { recoverPitch } from "./stadium-pitch-maintenance";

/** Forecast the venue at kickoff assuming remaining milestones can be funded. */
export function forecastStadiumAtDate(stadium: Stadium, today: string, date: string): Stadium {
  if (date <= today) return stadium;
  const recovered = { ...stadium, pitchCondition: recoverPitch(stadium, today, date) };
  if (!stadium.project) return recovered;
  const project = { ...stadium.project, finance: stadium.project.finance ? { ...stadium.project.finance } : undefined };
  const result = advanceConstructionClock(project, today, date, Infinity);
  if (!result.completed) return { ...recovered, project };
  const upgrades = { ...project.upgrades };
  if (!project.name.startsWith("New stadium ·") && !project.name.toLowerCase().includes("pitch relay")) delete upgrades.pitchCondition;
  return { ...recovered, ...upgrades, project: null };
}
