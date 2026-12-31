import type { Career, MatchdaySubstitution, MatchEvent } from "./game";
import { leagueDefinition } from "./league-pyramid";

/** The EFL permits one permanent concussion replacement per team and an
 * additional replacement for the opposition under the IFAB protocol. */
export function usesConcussionProtocol(career: Career, competition?: string) {
  if (competition && competition !== "league" && competition !== "national-cup") return false;
  const club = career.clubs.find(c => c.id === career.clubId);
  const tier = leagueDefinition(club?.leagueId).tier;
  return club?.country === "England" && tier >= 2 && tier <= 4;
}

export function substitutionAllowance(clubId: string, events: MatchEvent[], changes: readonly MatchdaySubstitution[], ownConcussionUsed = false, additionalUsed = false) {
  const own = events.filter(e => e.type === "substitution" && e.clubId === clubId && e.substitutionKind === "concussion").length;
  const opponent = events.some(e => e.type === "substitution" && e.clubId !== clubId && e.substitutionKind === "concussion");
  const extra = events.filter(e => e.type === "substitution" && e.clubId === clubId && e.substitutionKind === "additional").length;
  const normal = Math.max(0, changes.length - own - extra);
  return { normalRemaining: Math.max(0, 5 - normal), concussionAvailable: !own && !ownConcussionUsed,
    additionalAvailable: opponent && !extra && !additionalUsed };
}
