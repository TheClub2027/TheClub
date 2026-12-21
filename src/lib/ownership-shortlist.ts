import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";
import type { Career, Club } from "./game";
import { searchWorldStaff, type StaffMember, type StaffRole } from "./world-staff-database";

const directoryReputations = new Map([...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map(c => [c.short, c.reputation]));
export function ownerSourceReputation(c: Career, id: string | null | undefined) {
  return id ? c.clubs.find(x => x.id === id)?.reputation ?? directoryReputations.get(id) ?? 0 : 0;
}

/** Recruitment shortlists reflect the club's resources and the candidate's current level. */
export function ownerCandidateFit(club: Pick<Club,"reputation"|"balance">, person: StaffMember, sourceReputation = 0) {
  const resources = Math.min(8, Math.max(0, Math.log10(Math.max(1, club.balance)) - 5) * 2);
  const ceiling = Math.min(95, 37 + club.reputation * .62 + resources);
  const ambition = Math.max(0, person.ability - ceiling) * 1.8;
  const move = Math.max(0, sourceReputation - club.reputation - 5) * .8;
  return { eligible: person.ability <= ceiling + 4 && move < 19, score: Math.round(75 - ambition - move + (person.ability % 9)) };
}

const shortlistCache = new WeakMap<Career, Map<string, StaffMember[]>>();
export function getOwnerStaffShortlist(c: Career, clubId: string, role: StaffRole, availableOnly = false) {
  const club = c.clubs.find(x => x.id === clubId);
  if (!club || !c.ownershipCareer?.ownedClubIds.includes(clubId)) return [];
  const key = clubId + ":" + role + ":" + availableOnly;
  const cache = shortlistCache.get(c) ?? new Map<string, StaffMember[]>();
  shortlistCache.set(c, cache);
  const cached = cache.get(key);
  if (cached) return cached;
  const reputations = new Map(c.clubs.map(x => [x.id,x.reputation]));
  const result = searchWorldStaff("",role,availableOnly ? "Available" : "All",0,75000,c.staffChanges ?? {}).people
    .filter(p => p.clubId !== clubId && !c.ownershipCareer!.ownedClubIds.includes(p.clubId ?? ""))
    .map(p => ({ person:p, fit:ownerCandidateFit(club,p,reputations.get(p.clubId ?? "") ?? directoryReputations.get(p.clubId ?? "") ?? 0) }))
    .filter(x => x.fit.eligible)
    .sort((a,b) => b.fit.score-a.fit.score || a.person.id.localeCompare(b.person.id))
    .slice(0,8).map(x => x.person);
  cache.set(key, result);
  return result;
}
