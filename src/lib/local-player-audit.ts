import type { Career } from "./game";
import { isClubTrained, isTrainedAtClub } from "./season-planning";

/** German licensing requirements concern local training, not nationality. */
export function germanLocalPlayerAudit(career: Career, clubId: string) {
  const club = career.clubs.find(c => c.id === clubId);
  if (club?.country !== "Germany") return null;
  const players = career.players.filter(p => p.clubId === clubId && !p.retired && p.age >= 18
    && (!p.squadLevel || p.squadLevel === "First team"));
  const countries = new Map(career.clubs.map(c => [c.id, c.country]));
  const clubTrained = players.filter(p => isTrainedAtClub(p, career));
  const associationTrained = players.filter(p => !clubTrained.includes(p) && isClubTrained(p, career, "Germany", countries));
  return { clubTrained, associationTrained, missingClub: Math.max(0, 4 - clubTrained.length),
    missingLocal: Math.max(0, 8 - clubTrained.length - Math.min(4, associationTrained.length)) };
}
