import type { Career, Club, Player } from "./game";
import { generateCareerFixtures, getClubArchiveProfile, getTransferPlayer } from "./game";
import type { CompetitionRules } from "./competition-rules";

// Only database fields belong in a reusable pre-game patch. Match results and
// career history always come from the new career.
const CLUB_FIELDS = ["name", "shortName", "city", "country", "region", "foundedYear", "nickname", "bio", "rivals", "history", "colors", "badge", "reputation", "targetPosition", "managerSackingPoint", "stadium", "balance", "transferBudget", "scoutingBudget", "wageBudget", "debt", "boardTrust", "supporterConfidence", "ticketPrice", "matchdayPrices", "sponsor", "sponsorAnnual", "sponsorContracts", "academyLevel", "trainingLevel", "scoutLevel", "staff", "board", "dna", "trainingCulture", "localDevelopment", "ownerWealth", "aiTactics"] as const;
const PLAYER_FIELDS = ["name", "age", "nationality", "dateOfBirth", "birthPlace", "position", "overall", "potential", "wage", "value", "contractYears", "clubId", "squadLevel", "morale", "condition", "preferredFoot", "preferredFlank", "preferredPositions", "preferredRoles", "positionProficiency", "detailedPositionProficiency", "editorPositionOrder", "attributes", "attributeAdjustments", "editorSellingPrice", "transferListed", "loanListed", "injury", "injuryWeeksRemaining", "contractRole", "contractTerms", "trainingFocus", "personality", "professionalism", "leadership", "overallProgress", "seasonStats", "careerStats", "internationalCaps", "internationalGoals", "yellowCardsThisSeason", "suspensionMatchesRemaining"] as const;
type Patch<T> = { id: string; fields: Partial<T>; cleared?: (keyof T)[] };
export type PreGamePatch = { version: 1; clubs: Patch<Club>[]; players: Patch<Player>[]; competitions: CompetitionRules };
export const PRE_GAME_STORAGE_KEY = "the-club-pregame-database-v1";

function changedFields<T extends { id: string }>(before: T | undefined, after: T, keys: readonly (keyof T)[]): Partial<T> {
  return Object.fromEntries(keys.filter(key => after[key] !== undefined && JSON.stringify(before?.[key]) !== JSON.stringify(after[key])).map(key => [key, after[key]])) as Partial<T>;
}

function clearedFields<T extends { id: string }>(before: T | undefined, after: T, keys: readonly (keyof T)[]) {
  return keys.filter(key => before?.[key] !== undefined && after[key] === undefined);
}

export function createPreGamePatch(before: Career, after: Career): PreGamePatch {
  const clubs = new Map(before.clubs.map(c => [c.id, c]));
  const players = new Map(before.players.map(p => [p.id, p]));
  const allClubs = new Map([...Object.values(after.editorClubOverrides ?? {}).map(c => [c.id, c] as const), ...after.clubs.map(c => [c.id, c] as const)]);
  const clubPatches = [...allClubs.values()].flatMap(c => {
    const original = clubs.get(c.id) ?? getClubArchiveProfile(before, c.id);
    const fields = changedFields(original, c, CLUB_FIELDS);
    const cleared = clearedFields(original, c, CLUB_FIELDS);
    return Object.keys(fields).length || cleared.length ? [{ id: c.id, fields, ...(cleared.length ? { cleared } : {}) }] : [];
  });
  const playerPatches = after.players.flatMap(p => {
    if (players.get(p.id) === p) return [];
    const original = players.get(p.id) ?? getTransferPlayer(before, p.id) ?? undefined;
    const fields = changedFields(original, p, PLAYER_FIELDS);
    const cleared = clearedFields(original, p, PLAYER_FIELDS);
    return Object.keys(fields).length || cleared.length ? [{ id: p.id, fields, ...(cleared.length ? { cleared } : {}) }] : [];
  });
  return { version: 1, clubs: clubPatches, players: playerPatches, competitions: { ...after.competitionRules, ...after.pendingCompetitionRules } };
}

export function readPreGamePatch(): PreGamePatch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PRE_GAME_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as PreGamePatch;
    return value.version === 1 && Array.isArray(value.clubs) && Array.isArray(value.players) && value.competitions && typeof value.competitions === "object" ? value : null;
  } catch { return null; }
}

export function preGameClubDirectory<T extends { id: string; name: string; shortName: string; city: string; country: string; region: string; colors: [string, string]; capacity: number }>(clubs: T[], patch: PreGamePatch | null): T[] {
  if (!patch) return clubs;
  const edits = new Map(patch.clubs.map(c => [c.id, c.fields]));
  return clubs.map(club => {
    const edit = edits.get(club.id);
    if (!edit) return club;
    const { name, shortName, city, country, region, colors, stadium } = edit;
    return { ...club, ...(name !== undefined ? { name } : {}), ...(shortName !== undefined ? { shortName } : {}),
      ...(city !== undefined ? { city } : {}), ...(country !== undefined ? { country } : {}),
      ...(region !== undefined ? { region } : {}), ...(colors !== undefined ? { colors } : {}),
      ...(stadium ? { capacity: stadium.capacity } : {}) };
  });
}

export function applyPreGamePatch(career: Career, patch: PreGamePatch | null): Career {
  if (!patch) return career;
  const next = { ...career, clubs: [...career.clubs], players: [...career.players], editorClubOverrides: { ...career.editorClubOverrides } };
  const clubIndex = new Map(next.clubs.map((c, i) => [c.id, i]));
  const playerIndex = new Map(next.players.map((p, i) => [p.id, i]));
  for (const entry of patch.clubs) {
    try {
      const index = clubIndex.get(entry.id);
      const original = index === undefined ? getClubArchiveProfile(next, entry.id) : next.clubs[index];
      const fields = Object.fromEntries(CLUB_FIELDS.filter(k => Object.hasOwn(entry.fields, k)).map(k => [k, entry.fields[k]]));
      const updated = { ...original, ...fields } as Club;
      for (const key of entry.cleared ?? []) if (CLUB_FIELDS.includes(key as typeof CLUB_FIELDS[number])) Reflect.deleteProperty(updated, key);
      if (index === undefined) next.editorClubOverrides[entry.id] = updated;
      else next.clubs[index] = updated;
    } catch { /* Ignore unknown directory identities. */ }
  }
  for (const entry of patch.players) {
    const index = playerIndex.get(entry.id);
    const original = index === undefined ? getTransferPlayer(next, entry.id) : next.players[index];
    if (!original) continue;
    const fields = Object.fromEntries(PLAYER_FIELDS.filter(k => Object.hasOwn(entry.fields, k)).map(k => [k, entry.fields[k]]));
    const updated = { ...original, ...fields } as Player;
    for (const key of entry.cleared ?? []) if (PLAYER_FIELDS.includes(key as typeof PLAYER_FIELDS[number])) Reflect.deleteProperty(updated, key);
    if (index === undefined) { playerIndex.set(entry.id, next.players.length); next.players.push(updated); }
    else next.players[index] = updated;
  }
  const rules = { ...next.competitionRules, ...patch.competitions };
  // Preserve the generated schedule's membership. Directory-only clubs do not
  // enter an active league simply because their identity was edited.
  return { ...next, preGameEditedPlayerIds: patch.players.map(p => p.id).filter(id => id.startsWith("world-")), competitionRules: rules, pendingCompetitionRules: {},
    fixtures: Object.keys(patch.competitions).length ? generateCareerFixtures(next.season, career.clubs, rules) : next.fixtures };
}
