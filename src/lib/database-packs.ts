import type { Career, Club, Player } from "./game";
import { stageCompetitionRule, type CompetitionRules } from "./competition-rules";
import { CLUB_BADGE_EMBLEMS, CLUB_BADGE_FIELDS, CLUB_BADGE_SHAPES, setEditedPlayerAttributes, type DetailedPosition } from "./game";
import { DETAILED_POSITION_ORDER } from "./detailed-position-order";
import { applyPlayerPositions } from "./editor-world-records";
import { applyClubStaffEdit } from "./editor-world-records";
import { STAFF_ROLES, type StaffMember } from "./world-staff-database";

export const DATABASE_PACK_VERSION = 1;
type ClubEdit = Pick<Club, "id" | "name" | "shortName" | "city" | "country" | "region" | "colors" | "reputation" | "targetPosition"> & Pick<Club, "bio" | "nickname" | "badge" | "rivals" | "history">;
type PlayerEdit = Pick<Player, "id" | "name" | "age" | "position" | "overall" | "potential" | "wage" | "contractYears"> & { clubId?: string | null; nationality?: string; attributes?: Player["attributes"]; positions?: DetailedPosition[] };
export type DatabasePack = {
  format: "the-club-database-pack"; version: 1; name: string; creator: string; description: string;
  clubs: ClubEdit[]; players: PlayerEdit[]; competitions?: CompetitionRules;
  staff?: { clubId: string; member: Pick<StaffMember, "id" | "name" | "age" | "ability" | "wage" | "role" | "attributes"> }[];
};

export function createDatabasePack(career: Career, clubIds: string[], metadata: { name: string; creator: string; description: string }): DatabasePack {
  const ids = new Set(clubIds);
  const competitions = Object.fromEntries(Object.entries({ ...career.competitionRules, ...career.pendingCompetitionRules })
    .filter(([leagueId]) => career.clubs.some(c => c.leagueId === leagueId) && career.clubs.filter(c => c.leagueId === leagueId).every(c => ids.has(c.id))));
  return {
    format: "the-club-database-pack", version: 1, ...metadata, ...(Object.keys(competitions).length ? { competitions } : {}),
    staff: career.clubs.filter(c => ids.has(c.id)).flatMap(c => [...(c.staff ?? []), ...(c.board ?? [])].map(({ id, name, age, ability, wage, role, attributes }) => ({ clubId: c.id, member: { id, name, age, ability, wage, role, attributes } }))),
    clubs: career.clubs.filter(c => ids.has(c.id)).map(({ id, name, shortName, city, country, region, colors, reputation, targetPosition, bio, nickname, badge, rivals, history }) =>
      ({ id, name, shortName, city, country, region, colors: [...colors] as [string, string], reputation, targetPosition, bio, nickname, badge, rivals, history })),
    players: career.players.filter(p => p.clubId && ids.has(p.clubId)).map(({ id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes, editorPositionOrder }) =>
      ({ id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes, positions: editorPositionOrder })),
  };
}

export function parseDatabasePack(input: unknown): DatabasePack {
  if (!input || typeof input !== "object") throw new Error("Choose a valid database pack.");
  const p = input as Record<string, unknown>;
  if (p.format !== "the-club-database-pack" || p.version !== DATABASE_PACK_VERSION) throw new Error("This database pack version is unsupported.");
  const string = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
  const number = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (!string(p.name, 100) || !string(p.creator, 100) || !string(p.description, 2000) || !Array.isArray(p.clubs) || !Array.isArray(p.players) || p.clubs.length > 5000 || p.players.length > 100000) throw new Error("Invalid pack details.");
  if (p.competitions !== undefined) {
    if (!p.competitions || typeof p.competitions !== "object" || Array.isArray(p.competitions) || Object.keys(p.competitions).length > 1000) throw new Error("Invalid competition records.");
    for (const [id, rule] of Object.entries(p.competitions as Record<string, unknown>)) {
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id) || !rule || typeof rule !== "object" || Array.isArray(rule)) throw new Error("Invalid competition record.");
      const value = rule as Record<string, unknown>;
      if (!string(value.name, 60) || (value.name as string).trim().length < 3 || (value.legs !== 1 && value.legs !== 2)
        || (value.winPoints !== undefined && (!number(value.winPoints, 1, 10) || !Number.isInteger(value.winPoints)))
        || (value.drawPoints !== undefined && (!number(value.drawPoints, 0, (value.winPoints as number | undefined) ?? 3) || !Number.isInteger(value.drawPoints)))) throw new Error("Invalid competition record.");
    }
  }
  if (p.staff !== undefined) {
    if (!Array.isArray(p.staff) || p.staff.length > 50000) throw new Error("Invalid staff records.");
    const seen = new Set<string>();
    const keys = ["coaching", "tacticalKnowledge", "manManagement", "judgingAbility", "judgingPotential", "fitness", "physiotherapy", "scouting", "negotiation", "youthDevelopment"];
    for (const row of p.staff) {
      const m = row?.member;
      if (!row || !string(row.clubId, 100) || !m || !string(m.id, 100) || seen.has(m.id) || !string(m.name, 60) || !m.name.trim()
        || !number(m.age, 18, 85) || !Number.isInteger(m.age) || !number(m.ability, 1, 99) || !Number.isInteger(m.ability)
        || !number(m.wage, 0, 1000000) || !STAFF_ROLES.includes(m.role)
        || (m.attributes !== undefined && (!m.attributes || typeof m.attributes !== "object" || Array.isArray(m.attributes)
          || Object.keys(m.attributes).length !== keys.length || Object.entries(m.attributes).some(([k, v]) => !keys.includes(k) || !number(v, 1, 99) || !Number.isInteger(v))))) throw new Error("Invalid staff record.");
      seen.add(m.id);
    }
  }
  for (const c of p.clubs) {
    if (!c || !string(c.id, 100) || !string(c.name, 60) || !string(c.shortName, 60) || !string(c.city, 48) || !string(c.country, 48) || !string(c.region, 48)
      || !Array.isArray(c.colors) || c.colors.length !== 2 || !c.colors.every((v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v))
      || !number(c.reputation, 1, 100) || !number(c.targetPosition, 1, 100) || (c.bio !== undefined && !string(c.bio, 5000))) throw new Error("Invalid club record.");
    if ((c.nickname !== undefined && !string(c.nickname, 60))
      || (c.rivals !== undefined && (!Array.isArray(c.rivals) || c.rivals.length > 100 || !c.rivals.every((id: unknown) => string(id, 100) && id !== c.id)))
      || (c.history !== undefined && (!Array.isArray(c.history) || c.history.length > 100 || !c.history.every((h: Record<string, unknown>) => h && number(h.year, 1800, 2100) && string(h.title, 100) && string(h.detail, 1000))))) throw new Error("Invalid club identity.");
    if (c.badge !== undefined) {
      const b = c.badge;
      if (!b || !CLUB_BADGE_SHAPES.includes(b.shape) || !CLUB_BADGE_EMBLEMS.includes(b.emblem) || (b.field !== undefined && !CLUB_BADGE_FIELDS.includes(b.field))
        || !number(b.foundingYear, 1800, 2100) || !Array.isArray(b.colors) || b.colors.length !== 2 || !b.colors.every((v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v))
        || (b.accent !== undefined && (typeof b.accent !== "string" || !/^#[0-9a-f]{6}$/i.test(b.accent)))) throw new Error("Invalid club badge.");
    }
  }
  const positions = ["GK", "DEF", "MID", "FWD"];
  const attributeKeys = ["pace", "shooting", "passing", "dribbling", "defending", "physical", "vision", "crossing", "finishing", "tackling", "strength", "stamina", "reactions", "handling", "positioning", "composure", "kicking", "jumping", "commandOfArea", "shotStopping", "reflexes", "communication"];
  for (const player of p.players) {
    if (!player || !string(player.id, 100) || !string(player.name, 48) || !number(player.age, 5, 100) || !positions.includes(player.position)
      || !number(player.overall, 1, 99) || !number(player.potential, player.overall, 99) || !number(player.wage, 0, 10000000) || !number(player.contractYears, 0, 8)
      || (player.clubId !== undefined && player.clubId !== null && !string(player.clubId, 100))
      || (player.nationality !== undefined && !string(player.nationality, 48))
      || (player.positions !== undefined && (!Array.isArray(player.positions) || !player.positions.length || player.positions.length > 4 || new Set(player.positions).size !== player.positions.length
        || !player.positions.every((v: DetailedPosition) => DETAILED_POSITION_ORDER.includes(v)) || player.positions.some((v: DetailedPosition) => ["GK", "SGK"].includes(v) !== ["GK", "SGK"].includes(player.positions[0]))))
      || (player.attributes !== undefined && (!player.attributes || typeof player.attributes !== "object" || Array.isArray(player.attributes)
        || Object.entries(player.attributes).some(([k,v]) => !attributeKeys.includes(k) || !number(v, 0, 100))))) throw new Error("Invalid player record.");
  }
  if (new Set(p.clubs.map(c => c.id)).size !== p.clubs.length || new Set(p.players.map(p => p.id)).size !== p.players.length) throw new Error("Duplicate record IDs.");
  return p as DatabasePack;
}

/** Apply only editable fields to existing identities. Career history and finances remain intact. */
export function applyDatabasePack(career: Career, input: unknown) {
  const pack = parseDatabasePack(input);
  let next = structuredClone(career);
  const clubs = new Map(next.clubs.map(c => [c.id, c]));
  const players = new Map(next.players.map(p => [p.id, p]));
  let appliedClubs = 0, appliedPlayers = 0, appliedStaff = 0, appliedCompetitions = 0, skipped = 0;
  for (const [id, rule] of Object.entries(pack.competitions ?? {})) {
    try {
      next = stageCompetitionRule(next, id, rule);
      appliedCompetitions++;
    } catch { skipped++; }
  }
  for (const { id, name, shortName, city, country, region, colors, reputation, targetPosition, bio, nickname, badge, rivals, history } of pack.clubs) {
    const club = clubs.get(id);
    if (!club) { skipped++; continue; }
    Object.assign(club, { name, shortName, city, country, region, colors, reputation, targetPosition, ...(bio !== undefined ? { bio } : {}),
      ...(nickname !== undefined ? { nickname } : {}), ...(badge !== undefined ? { badge, foundedYear: badge.foundingYear } : {}),
      ...(rivals !== undefined ? { rivals: rivals.filter(r => r !== id && clubs.has(r)) } : {}), ...(history !== undefined ? { history } : {}) });
    appliedClubs++;
  }
  const playerIndexes = new Map(next.players.map((p, index) => [p.id, index]));
  for (const { id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes, positions } of pack.players) {
    let player = players.get(id);
    if (!player) {
      // New identities must be namespaced to the pack and reference an existing club.
      if (!id.startsWith("pack-") || (clubId && !clubs.has(clubId))) { skipped++; continue; }
      player = { id, name, age, position, overall, potential, wage, contractYears, clubId: clubId ?? null,
        morale: 65, trainingFocus: "Balanced", value: 0, nameLocaleVersion: 1,
        ...(nationality !== undefined ? { nationality } : {}), ...(attributes !== undefined ? { attributes } : {}) };
      next.players.push(player);
      players.set(id, player);
      playerIndexes.set(id, next.players.length - 1);
    }
    Object.assign(player, { name, age, position, overall, potential, wage, contractYears, nameLocaleVersion: 1,
      ...(nationality !== undefined ? { nationality } : {}) });
    if (attributes) setEditedPlayerAttributes(player, attributes);
    if (positions?.length) applyPlayerPositions(next, id, positions[0], positions.slice(1), playerIndexes.get(id));
    appliedPlayers++;
  }
  for (const { clubId, member } of pack.staff ?? []) {
    const { id, ...edit } = member;
    try { applyClubStaffEdit(next, clubId, id, edit); appliedStaff++; } catch { skipped++; }
  }
  return { career: next, appliedClubs, appliedPlayers, appliedStaff, appliedCompetitions, skipped };
}
