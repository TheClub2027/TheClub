import type { Career, Club, Player } from "./game";

export const DATABASE_PACK_VERSION = 1;
type ClubEdit = Pick<Club, "id" | "name" | "shortName" | "city" | "country" | "region" | "colors" | "reputation" | "targetPosition"> & { bio?: string };
type PlayerEdit = Pick<Player, "id" | "name" | "age" | "position" | "overall" | "potential" | "wage" | "contractYears"> & { clubId?: string | null; nationality?: string; attributes?: Player["attributes"] };
export type DatabasePack = {
  format: "the-club-database-pack"; version: 1; name: string; creator: string; description: string;
  clubs: ClubEdit[]; players: PlayerEdit[];
};

export function createDatabasePack(career: Career, clubIds: string[], metadata: { name: string; creator: string; description: string }): DatabasePack {
  const ids = new Set(clubIds);
  return {
    format: "the-club-database-pack", version: 1, ...metadata,
    clubs: career.clubs.filter(c => ids.has(c.id)).map(({ id, name, shortName, city, country, region, colors, reputation, targetPosition, bio }) =>
      ({ id, name, shortName, city, country, region, colors: [...colors] as [string, string], reputation, targetPosition, bio })),
    players: career.players.filter(p => p.clubId && ids.has(p.clubId)).map(({ id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes }) =>
      ({ id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes })),
  };
}

export function parseDatabasePack(input: unknown): DatabasePack {
  if (!input || typeof input !== "object") throw new Error("Choose a valid database pack.");
  const p = input as Record<string, unknown>;
  if (p.format !== "the-club-database-pack" || p.version !== DATABASE_PACK_VERSION) throw new Error("This database pack version is unsupported.");
  const string = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
  const number = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  if (!string(p.name, 100) || !string(p.creator, 100) || !string(p.description, 2000) || !Array.isArray(p.clubs) || !Array.isArray(p.players) || p.clubs.length > 5000 || p.players.length > 100000) throw new Error("Invalid pack details.");
  for (const c of p.clubs) {
    if (!c || !string(c.id, 100) || !string(c.name, 60) || !string(c.shortName, 60) || !string(c.city, 48) || !string(c.country, 48) || !string(c.region, 48)
      || !Array.isArray(c.colors) || c.colors.length !== 2 || !c.colors.every((v: unknown) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v))
      || !number(c.reputation, 1, 100) || !number(c.targetPosition, 1, 100) || (c.bio !== undefined && !string(c.bio, 5000))) throw new Error("Invalid club record.");
  }
  const positions = ["GK", "DEF", "MID", "FWD"];
  const attributeKeys = ["pace", "shooting", "passing", "dribbling", "defending", "physical", "vision", "crossing", "finishing", "tackling", "strength", "stamina", "reactions", "handling", "positioning", "composure", "kicking", "jumping", "commandOfArea", "shotStopping", "reflexes", "communication"];
  for (const player of p.players) {
    if (!player || !string(player.id, 100) || !string(player.name, 48) || !number(player.age, 5, 100) || !positions.includes(player.position)
      || !number(player.overall, 1, 99) || !number(player.potential, player.overall, 99) || !number(player.wage, 0, 10000000) || !number(player.contractYears, 0, 8)
      || (player.clubId !== undefined && player.clubId !== null && !string(player.clubId, 100))
      || (player.nationality !== undefined && !string(player.nationality, 48))
      || (player.attributes !== undefined && (!player.attributes || typeof player.attributes !== "object" || Array.isArray(player.attributes)
        || Object.entries(player.attributes).some(([k,v]) => !attributeKeys.includes(k) || !number(v, 0, 100))))) throw new Error("Invalid player record.");
  }
  if (new Set(p.clubs.map(c => c.id)).size !== p.clubs.length || new Set(p.players.map(p => p.id)).size !== p.players.length) throw new Error("Duplicate record IDs.");
  return p as DatabasePack;
}

/** Apply only editable fields to existing identities. Career history and finances remain intact. */
export function applyDatabasePack(career: Career, input: unknown) {
  const pack = parseDatabasePack(input);
  const next = structuredClone(career);
  const clubs = new Map(next.clubs.map(c => [c.id, c]));
  const players = new Map(next.players.map(p => [p.id, p]));
  let appliedClubs = 0, appliedPlayers = 0, skipped = 0;
  for (const { id, name, shortName, city, country, region, colors, reputation, targetPosition, bio } of pack.clubs) {
    const club = clubs.get(id);
    if (!club) { skipped++; continue; }
    Object.assign(club, { name, shortName, city, country, region, colors, reputation, targetPosition, ...(bio !== undefined ? { bio } : {}) });
    appliedClubs++;
  }
  for (const { id, name, age, position, overall, potential, wage, contractYears, clubId, nationality, attributes } of pack.players) {
    let player = players.get(id);
    if (!player) {
      // New identities must be namespaced to the pack and reference an existing club.
      if (!id.startsWith("pack-") || (clubId && !clubs.has(clubId))) { skipped++; continue; }
      player = { id, name, age, position, overall, potential, wage, contractYears, clubId: clubId ?? null,
        morale: 65, trainingFocus: "Balanced", value: 0, nameLocaleVersion: 1,
        ...(nationality !== undefined ? { nationality } : {}), ...(attributes !== undefined ? { attributes } : {}) };
      next.players.push(player);
      players.set(id, player);
    }
    Object.assign(player, { name, age, position, overall, potential, wage, contractYears, nameLocaleVersion: 1,
      ...(nationality !== undefined ? { nationality } : {}), ...(attributes !== undefined ? { attributes } : {}) });
    appliedPlayers++;
  }
  return { career: next, appliedClubs, appliedPlayers, skipped };
}
