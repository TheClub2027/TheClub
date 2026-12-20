import { leagueDefinition } from "./league-pyramid";
import { competitionDisplayName } from "./competition-names";

export type CompetitionRule = { name: string; legs: 1 | 2; winPoints?: number; drawPoints?: number };
export type CompetitionRules = Record<string, CompetitionRule>;
type CompetitionWorld = { clubs: { leagueId: string }[]; competitionRules?: CompetitionRules; pendingCompetitionRules?: CompetitionRules };

export function competitionDefinition(world: CompetitionWorld, id: string) {
  const base = leagueDefinition(id);
  const rule = world.competitionRules?.[id];
  if (!rule) return { ...base, name: competitionDisplayName(base.name) };
  const count = world.clubs.filter((club) => club.leagueId === id).length;
  return { ...base, name: rule.name, rounds: Math.max(0, count - 1) * rule.legs };
}

export function stageCompetitionRule<T extends CompetitionWorld>(world: T, id: string, input: CompetitionRule): T & CompetitionWorld {
  const name = input.name.trim();
  const clubs = world.clubs.filter((club) => club.leagueId === id);
  if (clubs.length < 4 || clubs.length > 32 || clubs.length % 2) throw new Error("Choose an active league with an even number of 4–32 clubs.");
  if (name.length < 3 || name.length > 60) throw new Error("Use a competition name between 3 and 60 characters.");
  if (input.legs !== 1 && input.legs !== 2) throw new Error("Choose a single or double round robin.");
  if ((input.winPoints !== undefined && (!Number.isInteger(input.winPoints) || input.winPoints < 1 || input.winPoints > 10))
    || (input.drawPoints !== undefined && (!Number.isInteger(input.drawPoints) || input.drawPoints < 0 || input.drawPoints > (input.winPoints ?? 3)))) throw new Error("Check the points awarded for wins and draws.");
  const country = leagueDefinition(id).country;
  for (const other of new Set(world.clubs.map((club) => club.leagueId))) {
    if (other === id || leagueDefinition(other).country !== country) continue;
    const otherName = world.pendingCompetitionRules?.[other]?.name ?? competitionDefinition(world, other).name;
    if (otherName.toLowerCase() === name.toLowerCase()) throw new Error("Another league in this country already uses that name.");
  }
  return { ...world, pendingCompetitionRules: { ...world.pendingCompetitionRules, [id]: { ...input, name, legs: input.legs } } };
}

export function activateCompetitionRules<T extends CompetitionWorld>(world: T): T & CompetitionWorld {
  return { ...world, competitionRules: { ...world.competitionRules, ...world.pendingCompetitionRules }, pendingCompetitionRules: {} };
}
