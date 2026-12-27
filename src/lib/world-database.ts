import type { AcademyRecord, DetailedPosition, Player, PlayerAttributes, PlayerClubRecord, PlayerStats, Position, SquadLevel, TacticalRole } from "./game";
import { ENGLISH_CLUB_SEEDS, ENGLISH_LEAGUES } from "./league-pyramid";
import { WORLD_CLUB_COUNT, WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, type WorldContinent } from "./world-leagues";
import { calculatePlayerMarketValue } from "./player-economy";
import { getWorldPlayerName as makeWorldPlayerName } from "./player-names";
import { isPublicSeniorProfile } from "./player-knowledge";
import { playerRatingBase } from "./player-rating";
import { generatePositionAttributes, naturalAttributeRole, POSITION_ATTRIBUTE_VERSION } from "./position-attribute-model";
import { allocateQualityRatings, allocateRatingBands, ratingHash } from "./rating-bands";
import { compareDirectoryValues, directoryFeeRange, DirectoryTopResults, type DirectorySortValue } from "./directory-sort";

export const WORLD_FIRST_TEAM_COUNT = 115_000;
export const WORLD_ACADEMY_COUNT = 70_000;
export const WORLD_FREE_AGENT_COUNT = 15_000;
export const WORLD_RESERVE_COUNT = 65_000;
const LEGACY_WORLD_PLAYER_COUNT = WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT + WORLD_FREE_AGENT_COUNT + WORLD_RESERVE_COUNT;
const WORLD_CLUB_COUNT_WITH_ENGLAND = ENGLISH_CLUB_SEEDS.length + WORLD_CLUB_COUNT;
// Append senior squad places so existing player IDs and saved careers remain stable.
export const WORLD_EXTRA_FIRST_TEAM_COUNT = WORLD_CLUB_COUNT_WITH_ENGLAND * 4;
export const WORLD_PLAYER_COUNT = LEGACY_WORLD_PLAYER_COUNT + WORLD_EXTRA_FIRST_TEAM_COUNT;
export const WORLD_TOTAL_FIRST_TEAM_COUNT = WORLD_FIRST_TEAM_COUNT + WORLD_EXTRA_FIRST_TEAM_COUNT;

export function getWorldFirstTeamPlayerId(offset: number) {
  const index = offset < WORLD_FIRST_TEAM_COUNT ? offset : LEGACY_WORLD_PLAYER_COUNT + offset - WORLD_FIRST_TEAM_COUNT;
  return "world-" + String(index + 1).padStart(5, "0");
}

export type WorldPlayerGroup = "First team" | "Reserve team" | "Academy" | "Free agent";
export type WorldPlayerFilter = "All players" | WorldPlayerGroup;
export type WorldMarketStatus = "Transfer listed" | "Loan listed" | "Expiring contract" | "Expired contract" | "Free agent" | "Available";

export type WorldPlayerListing = {
  publicProfile?: boolean;
  id: string;
  name: string;
  gender: "male";
  age: number;
  position: Position;
  positionProficiency?: Partial<Record<Position, number>>;
  detailedPositionProficiency: Partial<Record<DetailedPosition, number>>;
  role: TacticalRole;
  nationality: string;
  clubId: string | null;
  clubName: string;
  clubReputation?: number;
  country: string;
  continent: WorldContinent;
  region: string;
  leagueName: string;
  group: WorldPlayerGroup;
  marketStatus: WorldMarketStatus;
};

export type WorldDirectorySort = "name" | "age" | "club" | "clubReputation" | "position" | "competent" | "ability" | "potential" | "reputation" | "value";

export type WorldPlayerDetail = WorldPlayerListing & Pick<Player, "retired" | "overall" | "potential" | "wage" | "value" | "contractYears" | "trainingFocus" | "squadLevel" | "morale" | "managerRapport" | "role" | "positionAttributeVersion"> & { dateOfBirth?: string; birthPlace?: string; clubHistory?: PlayerClubRecord[]; academyHistory?: AcademyRecord[]; careerStats?: PlayerStats; seasonStats?: PlayerStats; attributes?: PlayerAttributes };
export type MarketInterestCandidate = Pick<WorldPlayerDetail,"overall"|"age"|"morale"|"clubId"|"clubReputation"|"leagueName"|"marketStatus">;
export type WorldPlayerCriteria = { marketInterest?: (player: MarketInterestCandidate) => boolean; matches?: (player: WorldPlayerDetail) => boolean; sampleSeed?: number; regionalProgramme?: boolean; position?: Position | "Any"; detailedPosition?: DetailedPosition; competentPosition?: DetailedPosition; includeSecondaryPositions?: boolean; role?: TacticalRole; minAge?: number; maxAge?: number; country?: string | "All countries"; nationality?: string; excludeClubId?: string; continent?: WorldContinent; region?: string; clubId?: string; clubNameQuery?: string; nameQuery?: string; leagueName?: string; marketStatus?: WorldMarketStatus | "Any status"; includePlayerIds?: ReadonlySet<string>; excludePlayerIds?: ReadonlySet<string>; initialKnowledge?: (player: WorldPlayerListing) => boolean; knownRatings?: ReadonlyMap<string, { currentAbility: number; potential: number; marketValue?: number }>; abilityRange?: { min: number; max: number }; potentialRange?: { min: number; max: number } };

/** Some academy players attend the regional development network as well as their club. */
export function isRegionalProgrammePlayer(id: string) {
  const index = Number(id.slice(6)) - 1;
  return id.startsWith("world-") && Number.isInteger(index) && index >= 0 && hash(index, 211) % 3 === 0;
}
export type WorldSearchPage = { players: WorldPlayerListing[]; hasMore: boolean; total: number };

/** Browse the complete database without generating every record on each page. */
export function browseWorldPlayers(page = 0, pageSize = 40): WorldSearchPage {
  const start = Math.max(0, Math.floor(page)) * Math.max(1, Math.floor(pageSize));
  const end = Math.min(WORLD_PLAYER_COUNT, start + Math.max(1, Math.floor(pageSize)));
  const players: WorldPlayerListing[] = [];
  for (let index = start; index < end; index++) players.push(toListing(worldPlayer(index)));
  return { players, hasMore: end < WORLD_PLAYER_COUNT, total: WORLD_PLAYER_COUNT };
}

const COUNTRIES = WORLD_COUNTRIES.map((entry) => ({ ...entry, league: "", cities: [] as string[] }));
export const WORLD_PLAYER_COUNTRIES = COUNTRIES.map((entry) => entry.country);
const NATIONALITIES = COUNTRIES.map((entry) => entry.country);
const POSITIONS: Position[] = ["GK", "DEF", "MID", "FWD"];
const ROLES_BY_POSITION: Record<Position, TacticalRole[]> = {
  GK: ["Goalkeeper", "Sweeper keeper"],
  DEF: ["Defender", "Centre-back", "Ball-playing defender", "Full-back", "Wing-back"],
  MID: ["Midfielder", "Holding midfielder", "Box-to-box", "Playmaker", "Wide midfielder"],
  FWD: ["Forward", "Pressing forward", "Target forward", "Inside forward"],
};
const GLOBAL_CLUBS = [
  ...ENGLISH_CLUB_SEEDS.map((club) => ({ ...club, country: "England", continent: "Europe" as const, leagueName: ENGLISH_LEAGUES.find((league) => league.id === club.leagueId)?.name ?? "English pyramid" })),
  ...WORLD_CLUB_SEEDS.map((club) => ({ ...club, leagueName: WORLD_LEAGUES.find((league) => league.id === club.leagueId)?.name ?? club.country })),
];
const ENGLISH_TIER_BY_LEAGUE = new Map(ENGLISH_LEAGUES.map((league) => [league.id, league.tier]));
const CITIES_BY_COUNTRY = new Map<string, string[]>();
const CLUBS_BY_COUNTRY = new Map<string, typeof GLOBAL_CLUBS>();
for (const club of GLOBAL_CLUBS) {
  const places = CITIES_BY_COUNTRY.get(club.country) ?? [];
  if (!places.includes(club.city)) places.push(club.city);
  CITIES_BY_COUNTRY.set(club.country, places);
  const countryClubs = CLUBS_BY_COUNTRY.get(club.country) ?? [];
  countryClubs.push(club);
  CLUBS_BY_COUNTRY.set(club.country, countryClubs);
}

function hash(index: number, salt: number) {
  let value = Math.imul(index + 1, 0x45d9f3b) ^ Math.imul(salt + 17, 0x27d4eb2d);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
}

function pick<T>(items: readonly T[], index: number, salt: number): T {
  return items[hash(index, salt) % items.length];
}

function groupFor(index: number): WorldPlayerGroup {
  if (index >= LEGACY_WORLD_PLAYER_COUNT) return "First team";
  if (index < WORLD_FIRST_TEAM_COUNT) return "First team";
  if (index < WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT) return "Academy";
  if (index < WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT + WORLD_FREE_AGENT_COUNT) return "Free agent";
  return "Reserve team";
}

function ageFor(index: number, group: WorldPlayerGroup) {
  const ageRoll = hash(index, 3);
  if (group === "Reserve team") return 18 + ageRoll % 5;
  if (group === "Academy") return 5 + (ageRoll % 16);
  if (group === "Free agent") return ageRoll % 3 === 0 ? 5 + (hash(index, 5) % 16) : 21 + (hash(index, 7) % 19);
  return 18 + (ageRoll % 18);
}

function clubFor(index: number, group: WorldPlayerGroup) {
  const freeCountry = COUNTRIES[index % COUNTRIES.length];
  if (group === "Free agent") {
    const regions = [...new Set((CLUBS_BY_COUNTRY.get(freeCountry.country) ?? []).map((club) => club.region).filter((region): region is string => Boolean(region)))];
    const region = regions.length ? regions[hash(index, 11) % regions.length] : freeCountry.country;
    return { id: null, name: "Free agent", country: freeCountry.country, continent: freeCountry.continent, region, leagueName: "Free agency", reputation: 36, tier: 7 };
  }
  const rosterIndex = index >= LEGACY_WORLD_PLAYER_COUNT ? index - LEGACY_WORLD_PLAYER_COUNT : group === "Academy" ? index - WORLD_FIRST_TEAM_COUNT : group === "Reserve team" ? index - WORLD_FIRST_TEAM_COUNT - WORLD_ACADEMY_COUNT - WORLD_FREE_AGENT_COUNT : index;
  const club = GLOBAL_CLUBS[rosterIndex % GLOBAL_CLUBS.length];
  const tier = club.country === "England"
    ? ENGLISH_TIER_BY_LEAGUE.get(club.leagueId) ?? 7
    : WORLD_LEAGUES.find((league) => league.id === club.leagueId)?.tier ?? 1;
  return { id: club.short, name: group === "Academy" ? `${club.name} Academy` : club.name, country: club.country, continent: club.continent, region: club.region ?? club.country, leagueName: club.leagueName, reputation: club.reputation, tier };
}

function firstTeamOverall(index: number, group: WorldPlayerGroup, reputation: number, tier: number, country: string) {
  if (group === "Academy") return Math.max(16, Math.min(60, 12 + ageFor(index, group) * 2 + (hash(index, 37) % 14)));
  if (group === "Free agent") return 44 + (hash(index, 41) % 25);

  const baseByTier = playerRatingBase(reputation, tier, country);
  const bell = ((hash(index, 41) % 100) + (hash(index, 43) % 100)) / 100 - 0.99;
  const rareElite = 0;
  if (group === "Reserve team") {
    const breakthrough = hash(index, 181) % 35 === 0;
    return Math.max(30, Math.min(96, Math.round(baseByTier + bell * 5.5 - (breakthrough ? 2 : 13 + hash(index, 183) % 7))));
  }
  return worldRatingBands().current.get(index) ?? Math.max(34, Math.min(79, Math.round(baseByTier + bell * 5.5 + rareElite)));
}

let worldBands: { current: Map<number, number>; potential: Map<number, number> } | undefined;
function worldRatingBands() {
  if (worldBands) return worldBands;
  const senior: { index: number; priority: number }[] = [];
  const prospects: { index: number; priority: number }[] = [];
  for (let index = 0; index < WORLD_PLAYER_COUNT; index++) {
    const group = groupFor(index);
    const rosterIndex = index >= LEGACY_WORLD_PLAYER_COUNT ? index - LEGACY_WORLD_PLAYER_COUNT : group === "Academy" ? index - WORLD_FIRST_TEAM_COUNT : group === "Reserve team" ? index - WORLD_FIRST_TEAM_COUNT - WORLD_ACADEMY_COUNT - WORLD_FREE_AGENT_COUNT : index;
    const club = GLOBAL_CLUBS[rosterIndex % GLOBAL_CLUBS.length];
    if (!club || group === "Free agent") continue;
    const reputation = club.reputation;
    const leagueStrength = playerRatingBase(70, 1, club.country) - playerRatingBase(70, 1);
    const priority = ratingHash(index, 701) / 4294967296 + (reputation - 65) * .012 + leagueStrength * .012;
    if (group === "First team" && reputation >= 65) senior.push({ index, priority });
    if ((group === "Academy" || group === "Reserve team" || group === "First team") && ageFor(index, group) <= 23 && ratingHash(index, 709) % 12 === 0)
      prospects.push({ index, priority: ratingHash(index, 703) / 4294967296 + (reputation - 60) * .006 });
  }
  const current = allocateRatingBands(senior, 705);
  for (const [index, value] of allocateQualityRatings(senior, current, 4000, 711)) current.set(index, value);
  // Give current world-class players their minimum potential before allocating future stars.
  const potential = new Map(current);
  const counts = [0, 0, 0];
  for (const value of current.values()) if (value >= 86) counts[value >= 96 ? 0 : value >= 91 ? 1 : 2]++;
  const ranked = prospects.filter(p => !current.has(p.index)).sort((a,b) => b.priority-a.priority || a.index-b.index);
  let cursor = 0;
  for (const [band, limit] of [[0, 2], [1, 8], [2, 100]] as const) {
    const min = [96, 91, 86][band], max = [99, 95, 90][band];
    while (counts[band] < limit && cursor < ranked.length) {
      const index = ranked[cursor++].index;
      potential.set(index, min + ratingHash(index, 707) % (max - min + 1));
      counts[band]++;
    }
  }
  return worldBands = { current, potential };
}

/** Counts the explicitly allocated exceptional ratings in the world database. */
export function getWorldExceptionalRatingCounts() {
  const bands = worldRatingBands();
  const count = (values: Iterable<number>) => {
    const counts = { rare: 0, elite: 0, worldClass: 0 };
    for (const value of values) {
      if (value < 86) continue;
      if (value >= 96) counts.rare++;
      else if (value >= 91) counts.elite++;
      else if (value >= 86) counts.worldClass++;
    }
    return counts;
  };
  return { current: count(bands.current.values()), potential: count(bands.potential.values()) };
}

function positionProfile(index: number, natural: Position, overall: number): Partial<Record<Position, number>> {
  const profile: Partial<Record<Position, number>> = { [natural]: 100 };
  for (const target of POSITIONS) {
    if (target === natural) continue;
    if (target === "GK" || natural === "GK") {
      profile[target] = 7 + hash(index, 181 + POSITIONS.indexOf(target)) % 14;
      continue;
    }
    const adjacent = natural === "DEF" && target === "MID" || natural === "MID" && (target === "DEF" || target === "FWD") || natural === "FWD" && target === "MID";
    const base = adjacent ? 27 + overall * 0.45 : 14 + overall * 0.34;
    profile[target] = Math.max(12, Math.min(82, Math.round(base + (hash(index, 191 + POSITIONS.indexOf(target)) % 13) - 6)));
  }
  return profile;
}

function detailedPositionProfile(index: number, natural: Position, overall: number): Partial<Record<DetailedPosition, number>> {
  if (natural === "GK") return hash(index, 223) % 3 === 0 ? { GK: 100, SGK: 78 } : { GK: 100 };
  const roleBase: Record<Exclude<Position, "GK">, Partial<Record<Exclude<DetailedPosition, "GK">, number>>> = {
    DEF: { DC: 78, DL: 66, DR: 66, CDM: 50 },
    MID: { CDM: 67, CM: 78, CAM: 66, LW: 56, RW: 56 },
    FWD: { CAM: 65, LW: 70, RW: 70, ST: 80 },
  };
  const profile: Partial<Record<DetailedPosition, number>> = {};
  for (const [position, base] of Object.entries(roleBase[natural] ?? {}) as [Exclude<DetailedPosition, "GK">, number][]) {
    const variation = hash(index, 211 + ["DL", "DC", "DR", "CDM", "CM", "CAM", "LW", "RW", "ST"].indexOf(position)) % 17 - 8;
    profile[position] = Math.max(36, Math.min(96, Math.round(base + (overall - 55) * 0.18 + variation)));
  }
  const variants: Partial<Record<DetailedPosition, DetailedPosition[]>> = { DC: ["WCB"], CAM: ["CAP"], LW: ["LF"], RW: ["RF"], ST: ["DST", "Po", "F9"] };
  for (const [base, alternatives] of Object.entries(variants) as [DetailedPosition, DetailedPosition[]][]) {
    if (profile[base] === undefined) continue;
    alternatives.forEach((variant, offset) => {
      const variation = hash(index, 227 + ["DC","CAM","LW","RW","ST"].indexOf(base) * 13 + offset) % 13 - 6;
      profile[variant] = Math.max(35, Math.min(96, (profile[base] ?? overall) - 3 + variation - offset));
    });
  }
  const choices: Record<Exclude<Position, "GK">, DetailedPosition[]> = {
    DEF: ["DC", "DC", "DL", "DR", "WCB", "DL", "DR"],
    MID: ["CM", "CDM", "CAM", "CAP", "CM", "LW", "RW"],
    FWD: ["ST", "ST", "LW", "RW", "DST", "Po", "F9", "LF", "RF"],
  };
  const preferred = choices[natural][hash(index, 239) % choices[natural].length];
  for (const key of Object.keys(profile) as DetailedPosition[]) profile[key] = Math.min(87, profile[key] ?? 50);
  profile[preferred] = 100;
  return profile;
}

function levelForAge(age: number): SquadLevel {
  if (age <= 8) return "Foundation";
  if (age <= 11) return "Academy";
  if (age <= 15) return "U16";
  if (age <= 17) return "U18";
  if (age <= 20) return "Reserves";
  return "First team";
}

function playerNationality(index: number, group: WorldPlayerGroup, clubCountry: string) {
  if (group === "Free agent") return pick(NATIONALITIES,index,9);
  // A minority of players have international backgrounds. Preserve existing name identities.
  return hash(index, 307) % 100 < 18 ? pick(NATIONALITIES,index,311) : clubCountry;
}

function worldPlayer(index: number): WorldPlayerDetail {
  const group = groupFor(index);
  const age = ageFor(index, group);
  const club = clubFor(index, group);
  const nationality = playerNationality(index,group,club.country);
  const name = getWorldPlayerName(index, group === "Free agent" ? nationality : club.country);
  const agePotentialBonus = Math.max(0, Math.min(20, 26 - age));
  const overall = firstTeamOverall(index, group, club.reputation, club.tier, club.country);
  const prospectUpside = (group === "Academy" || group === "Reserve team") && hash(index, 193) % 12 === 0 ? 12 : 0;
  const potential = Math.max(overall, worldRatingBands().potential.get(index) ?? 0, Math.min(85, overall + agePotentialBonus + (hash(index, 43) % 18) + prospectUpside));
  const value = calculatePlayerMarketValue(overall, potential, age, club.country, club.reputation);
  const wage = age < 16 ? 0 : Math.round((overall * (age < 18 ? 6 : 42) + (age > 30 ? 450 : 0)) / 100) * 100;
  const position = POSITIONS[hash(index, 47) % POSITIONS.length];
  const positionProficiency = positionProfile(index, position, overall);
  const detailedPositionProficiency = detailedPositionProfile(index, position, overall);
  const role = pick(ROLES_BY_POSITION[position], index, 71);
  const contractYears = age < 16 || group === "Free agent" ? 0 : 1 + hash(index, 53) % 5;
  const marketStatus: WorldMarketStatus = age < 16 ? "Available" : group === "Free agent" ? (hash(index, 53) % 3 === 0 ? "Expired contract" : "Free agent")
      : contractYears === 1 ? "Expiring contract"
        : hash(index, 173) % 37 === 0 ? "Transfer listed"
          : hash(index, 179) % 53 === 0 ? "Loan listed" : "Available";
  return {
    id: `world-${String(index + 1).padStart(5, "0")}`,
    name,
    gender: "male",
    age,
    position,
    positionProficiency,
    detailedPositionProficiency,
    nationality,
    clubId: club.id,
    clubName: club.name,
    clubReputation: club.reputation,
    country: club.country,
    continent: club.continent,
    region: club.region,
    leagueName: club.leagueName,
    group,
    marketStatus,
    overall,
    potential,
    wage,
    value,
    contractYears,
    trainingFocus: age < 18 ? "Fundamentals" : "Balanced",
    squadLevel: group === "Reserve team" ? "Reserves" : group === "First team" ? "First team" : levelForAge(age),
    morale: 55 + (hash(index, 59) % 36),
    managerRapport: 55,
    role,
  };
}

export function getWorldPlayerName(index: number, nationality = "England") {
  return makeWorldPlayerName(index, nationality);
}

function toListing(player: WorldPlayerDetail): WorldPlayerListing {
  const { id, name, gender, age, position, positionProficiency, detailedPositionProficiency, role, nationality, clubId, clubName, clubReputation, country, continent, region, leagueName, group, marketStatus } = player;
  return { id, name, gender, age, position, positionProficiency, detailedPositionProficiency, role, nationality, clubId, clubName, clubReputation, country, continent, region, leagueName, group, marketStatus,
    publicProfile: isPublicSeniorProfile(player) };
}

let directoryNameOrder: number[] | undefined;
function getDirectoryNameOrder() {
  if (!directoryNameOrder) {
    const names = Array.from({ length: WORLD_PLAYER_COUNT }, (_, index) => {
      const group = groupFor(index);
      const rosterIndex = index >= LEGACY_WORLD_PLAYER_COUNT ? index - LEGACY_WORLD_PLAYER_COUNT
        : group === "Academy" ? index - WORLD_FIRST_TEAM_COUNT
        : group === "Reserve team" ? index - WORLD_FIRST_TEAM_COUNT - WORLD_ACADEMY_COUNT - WORLD_FREE_AGENT_COUNT : index;
      const nationality = group === "Free agent" ? pick(NATIONALITIES, index, 9) : GLOBAL_CLUBS[rosterIndex % GLOBAL_CLUBS.length].country;
      return { index, name: getWorldPlayerName(index, nationality) };
    });
    const collator = new Intl.Collator();
    names.sort((a, b) => collator.compare(a.name, b.name) || a.index - b.index);
    directoryNameOrder = names.map(entry => entry.index);
  }
  return directoryNameOrder;
}

export function getWorldPlayerDetails(playerId: string): WorldPlayerDetail | null {
  if (!playerId.startsWith("world-")) return null;
  const index = Number(playerId.slice(6)) - 1;
  if (!Number.isInteger(index) || index < 0 || index >= WORLD_PLAYER_COUNT) return null;
  const player = worldPlayer(index);
  const birthplace = pick(CITIES_BY_COUNTRY.get(player.nationality ?? "") ?? CITIES_BY_COUNTRY.get("England") ?? ["Aldervane"], index, 61);
  const month = 1 + hash(index, 63) % 6;
  const day = 1 + hash(index, 67) % 27;
  const appearances = player.age >= 18 ? hash(index, 71) % 151 : hash(index, 71) % 35;
  const goals = Math.round(appearances * (player.position === "FWD" ? 0.24 : player.position === "MID" ? 0.09 : player.position === "DEF" ? 0.025 : 0.002));
  const assists = Math.round(appearances * (player.position === "FWD" ? 0.13 : player.position === "MID" ? 0.15 : player.position === "DEF" ? 0.045 : 0));
  const stats: PlayerStats = { appearances, goals, assists, cleanSheets: player.position === "GK" || player.position === "DEF" ? Math.round(appearances * 0.28) : 0, minutes: appearances * 73 };
  const pathway = ([{ age: 5, squadLevel: "Foundation" }, { age: 9, squadLevel: "Academy" }, { age: 12, squadLevel: "U16" }, { age: 16, squadLevel: "U18" }, { age: 18, squadLevel: "Reserves" }, { age: 21, squadLevel: "First team" }] as { age: number; squadLevel: SquadLevel }[]).filter((stage) => stage.age <= player.age);
  const academyHistory: AcademyRecord[] = pathway.map((stage) => ({ season: Math.max(1, 2026 - player.age + stage.age - 2005), age: stage.age, squadLevel: stage.squadLevel, academyLevel: stage.age <= 11 ? 1 : 2, ...(player.group === "Academy" && player.clubId ? { clubId: player.clubId } : {}) }));
  const formerClubRegion = pick(COUNTRIES, index, 73);
  const formerCountryClubs = CLUBS_BY_COUNTRY.get(formerClubRegion.country) ?? [];
  const formerClub = formerCountryClubs.length ? formerCountryClubs[index % formerCountryClubs.length] : null;
  const formerClubName = formerClub?.name ?? "Unattached";
  const records: PlayerClubRecord[] = player.clubId ? [{ clubId: player.clubId, clubName: player.clubName, country: player.country, fromSeason: Math.max(1, 2026 - Math.max(1, player.age - 18) - 2025), toSeason: null, squadLevel: player.squadLevel ?? "First team", ...stats }] : [{ clubId: formerClub?.short ?? null, clubName: formerClubName, country: player.country, fromSeason: Math.max(1, 2026 - Math.max(1, player.age - 18) - 2025), toSeason: 2026, squadLevel: "First team", ...stats }];
  return {
    ...player,
    dateOfBirth: `${String(2026 - player.age).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    birthPlace: birthplace,
    clubHistory: records,
    academyHistory,
    careerStats: stats,
    seasonStats: { appearances: Math.min(31, appearances), goals: Math.round(goals / 5), assists: Math.round(assists / 5), cleanSheets: Math.min(12, Math.round(stats.cleanSheets / 5)), minutes: Math.min(2_790, appearances * 73) },
    attributes: generatePositionAttributes(player.id, player.overall, player.position, {}, naturalAttributeRole(player)),
    positionAttributeVersion: POSITION_ATTRIBUTE_VERSION,
  };
}

export function getWorldPlayerListing(playerId: string): WorldPlayerListing | null {
  const player = getWorldPlayerDetails(playerId);
  return player ? toListing(player) : null;
}

export function getWorldPlayerCounts() {
  return { firstTeam: WORLD_FIRST_TEAM_COUNT + WORLD_EXTRA_FIRST_TEAM_COUNT, reserves: WORLD_RESERVE_COUNT, academy: WORLD_ACADEMY_COUNT, freeAgents: WORLD_FREE_AGENT_COUNT, total: WORLD_PLAYER_COUNT };
}

export function getWorldSquadDepth() {
  const clubCount = ENGLISH_CLUB_SEEDS.length + WORLD_CLUB_COUNT;
  return {
    clubs: clubCount,
    firstTeamMinimum: Math.floor(WORLD_FIRST_TEAM_COUNT / clubCount) + 4,
    reserveMinimum: Math.floor(WORLD_RESERVE_COUNT / clubCount),
    academyMinimum: Math.floor(WORLD_ACADEMY_COUNT / clubCount),
  };
}

/** Returns the generated database squad assigned to a fictional club without scanning the whole world. */
export function listWorldPlayersForClub(clubId: string, group: WorldPlayerGroup, query = "", page = 0, pageSize = 24, excludePlayerIds: ReadonlySet<string> = new Set()): WorldSearchPage {
  const clubIndex = GLOBAL_CLUBS.findIndex((club) => club.short === clubId);
  if (clubIndex < 0 || group === "Free agent") return { players: [], hasMore: false, total: 0 };
  const reserveStart = WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT + WORLD_FREE_AGENT_COUNT;
  const start = group === "Academy" ? WORLD_FIRST_TEAM_COUNT + clubIndex : group === "Reserve team" ? reserveStart + clubIndex : clubIndex;
  const end = group === "Academy" ? WORLD_FIRST_TEAM_COUNT + WORLD_ACADEMY_COUNT : group === "Reserve team" ? LEGACY_WORLD_PLAYER_COUNT : WORLD_FIRST_TEAM_COUNT;
  const cleanQuery = query.trim().toLocaleLowerCase();
  const offset = Math.max(0, page) * pageSize;
  const players: WorldPlayerListing[] = [];
  let matched = 0;
  for (let index = start; index < end; index += GLOBAL_CLUBS.length) {
    const player = worldPlayer(index);
    if (excludePlayerIds.has(player.id)) continue;
    if (cleanQuery && !`${player.name} ${player.position} ${player.nationality} ${player.clubName}`.toLocaleLowerCase().includes(cleanQuery)) continue;
    if (matched >= offset && players.length < pageSize) players.push(toListing(player));
    matched += 1;
  }
  if (group === "First team") {
    for (let index = LEGACY_WORLD_PLAYER_COUNT + clubIndex; index < WORLD_PLAYER_COUNT; index += GLOBAL_CLUBS.length) {
      const player = worldPlayer(index);
      if (excludePlayerIds.has(player.id) || (cleanQuery && !`${player.name} ${player.position} ${player.nationality} ${player.clubName}`.toLocaleLowerCase().includes(cleanQuery))) continue;
      if (matched >= offset && players.length < pageSize) players.push(toListing(player));
      matched++;
    }
  }
  return { players, hasMore: offset + players.length < matched, total: matched };
}

// Build names in batches so the first global search does not block the UI.
type SearchName = { name: string; folded: string };
let searchNames: SearchName[] | undefined;
let searchNamesBuilding: Promise<SearchName[]> | undefined;
const foldSearchName = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
function buildSearchNames() {
  if (searchNames) return Promise.resolve(searchNames);
  if (!searchNamesBuilding) searchNamesBuilding = (async () => {
    const names: SearchName[] = [];
    for (let index = 0; index < WORLD_PLAYER_COUNT; index++) {
      const group = groupFor(index), club = clubFor(index, group);
      const nationality = group === "Free agent" ? pick(NATIONALITIES, index, 9) : club.country;
      const name = getWorldPlayerName(index, nationality);
      names.push({ name, folded: foldSearchName(name) });
      if (index > 0 && index % 8000 === 0) await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    searchNames = names;
    return names;
  })().catch(error => { searchNamesBuilding = undefined; throw error; });
  return searchNamesBuilding;
}
export async function searchWorldPlayerNames(query: string, excluded: ReadonlySet<string>, limit = 8) {
  const q = foldSearchName(query.trim());
  if (q.length < 2) return [];
  const names = await buildSearchNames();
  const results: { id: string; name: string; position: Position; nationality?: string }[] = [];
  for (let index = 0; index < names.length && results.length < limit; index++) {
    if (!names[index].folded.includes(q)) continue;
    const id = "world-" + String(index + 1).padStart(5, "0");
    if (excluded.has(id)) continue;
    const player = worldPlayer(index);
    results.push({ id: player.id, name: player.name, position: player.position, nationality: player.nationality });
  }
  return results;
}

const directoryTextMatches = new Map<string, number[]>();
function matchingDirectoryText(name: string, clubName: string): number[] | null {
  if (!name && !clubName) return null;
  const key = JSON.stringify([name, clubName]);
  const cached = directoryTextMatches.get(key);
  if (cached) return cached;
  const indices: number[] = [];
  for (let index = 0; index < WORLD_PLAYER_COUNT; index++) {
    const group = groupFor(index), club = clubFor(index, group);
    if (clubName && !club.name.toLocaleLowerCase().includes(clubName)) continue;
    const nationality = group === "Free agent" ? pick(NATIONALITIES, index, 9) : club.country;
    if (name && !getWorldPlayerName(index, nationality).toLocaleLowerCase().includes(name)) continue;
    indices.push(index);
  }
  if (directoryTextMatches.size >= 12) directoryTextMatches.delete(directoryTextMatches.keys().next().value!);
  directoryTextMatches.set(key, indices);
  return indices;
}

type MarketIndexEntry = MarketInterestCandidate & { id:string; name:string; clubName:string; country:string; nationality:string; continent:WorldContinent; region:string; group:WorldPlayerGroup; fee:number };
let marketIndex: MarketIndexEntry[] | undefined;
/** Compact market metadata is reused across geography and interest searches. */
function getMarketIndex() {
  if (!marketIndex) {
    marketIndex = Array.from({length:WORLD_PLAYER_COUNT}, (_,index) => {
      const group=groupFor(index), age=ageFor(index,group), club=clubFor(index,group);
      const overall=firstTeamOverall(index,group,club.reputation,club.tier,club.country);
      const upside=(group === "Academy" || group === "Reserve team") && hash(index,193)%12===0 ? 12 : 0;
      const potential=Math.max(overall,worldRatingBands().potential.get(index)??0,Math.min(85,overall+Math.max(0,Math.min(20,26-age))+hash(index,43)%18+upside));
      const value=calculatePlayerMarketValue(overall,potential,age,club.country,club.reputation);
      const marketStatus:WorldMarketStatus=age<16?"Available":group==="Free agent"?(hash(index,53)%3===0?"Expired contract":"Free agent"):hash(index,53)%5===0?"Expiring contract":hash(index,173)%37===0?"Transfer listed":hash(index,179)%53===0?"Loan listed":"Available";
      const nationality=playerNationality(index,group,club.country);
      const name=getWorldPlayerName(index,group==="Free agent"?nationality:club.country);
      return {id:"world-"+String(index+1).padStart(5,"0"),name,clubName:club.name,overall,age,morale:55+hash(index,59)%36,clubId:club.id,clubReputation:club.reputation,
        leagueName:club.leagueName,marketStatus,country:club.country,nationality,continent:club.continent,
        region:club.region,group,fee:!club.id || marketStatus === "Expired contract" ? 0 : directoryFeeRange(value).low};
    }).sort((a,b)=>b.fee-a.fee || a.id.localeCompare(b.id));
  }
  return marketIndex;
}

export function searchWorldDatabase(query: string, group: WorldPlayerFilter, page: number, pageSize = 20, criteria: WorldPlayerCriteria & {
  sort?: WorldDirectorySort; direction?: 1 | -1; secondarySort?: WorldDirectorySort; secondaryDirection?: 1 | -1;
} = {}): WorldSearchPage {
  const cleanQuery = query.trim().toLocaleLowerCase();
  const cleanNameQuery = criteria.nameQuery?.trim().toLocaleLowerCase() ?? "";
  const cleanClubNameQuery = criteria.clubNameQuery?.trim().toLocaleLowerCase() ?? "";
  const offset = Math.max(0, page) * pageSize;
  // Reuse a compact value-ranked index for the default global market view.
  if (criteria.sort === "value" && criteria.direction === -1 && !criteria.secondarySort
    && !criteria.matches && !criteria.detailedPosition && !criteria.competentPosition && !criteria.role && (!criteria.position || criteria.position === "Any")
    && criteria.minAge === undefined && criteria.maxAge === undefined && !criteria.abilityRange && !criteria.potentialRange
    && !criteria.includePlayerIds && !criteria.regionalProgramme && criteria.sampleSeed === undefined) {
    const index = criteria.knownRatings?.size ? [...getMarketIndex()].map(p=>({...p,fee:!p.clubId || p.marketStatus === "Expired contract" ? 0 : criteria.knownRatings?.get(p.id)?.marketValue ?? p.fee})).sort((a,b)=>b.fee-a.fee || a.id.localeCompare(b.id)) : getMarketIndex();
    const matches = index.filter(p => (!cleanQuery || [p.name,p.clubName,p.nationality,p.country,p.region].join(" ").toLocaleLowerCase().includes(cleanQuery))
      && (!cleanNameQuery || p.name.toLocaleLowerCase().includes(cleanNameQuery)) && (!cleanClubNameQuery || p.clubName.toLocaleLowerCase().includes(cleanClubNameQuery)) && (!criteria.excludePlayerIds?.has(p.id))
      && (group === "All players" || p.group === group) && (!criteria.country || criteria.country === "All countries" || p.country === criteria.country)
      && (!criteria.excludeClubId || p.clubId !== criteria.excludeClubId) && (!criteria.nationality || p.nationality === criteria.nationality) && (!criteria.continent || p.continent === criteria.continent)
      && (!criteria.region || p.region === criteria.region) && (!criteria.clubId || p.clubId === criteria.clubId)
      && (!criteria.leagueName || p.leagueName === criteria.leagueName) && (!criteria.marketStatus || criteria.marketStatus === "Any status" || p.marketStatus === criteria.marketStatus)
      && (!criteria.marketInterest || criteria.marketInterest(p)));
    const players = matches.slice(offset,offset+pageSize).map(p=>toListing(worldPlayer(Number(p.id.slice(6))-1)));
    return {players,total:matches.length,hasMore:offset+players.length < matches.length};
  }
  // The initial directory needs only the visible rows. Avoid generating and
  // sorting the entire world before the manager has applied a filter.
  if (group === "All players" && !cleanQuery && !cleanNameQuery && !cleanClubNameQuery && (!criteria.sort || criteria.sort === "name") && !criteria.secondarySort
    && criteria.sampleSeed === undefined && !criteria.regionalProgramme && !criteria.abilityRange && !criteria.potentialRange
    && (!criteria.position || criteria.position === "Any") && !criteria.detailedPosition && !criteria.competentPosition
    && !criteria.role && criteria.minAge === undefined && criteria.maxAge === undefined
    && (!criteria.country || criteria.country === "All countries") && !criteria.nationality && !criteria.continent && !criteria.region
    && !criteria.clubId && !criteria.excludeClubId && !criteria.leagueName && !criteria.matches && !criteria.marketInterest && !criteria.includePlayerIds
    && (!criteria.marketStatus || criteria.marketStatus === "Any status")) {
    const excluded = criteria.excludePlayerIds;
    const skipped = new Set<number>();
    for (const id of excluded ?? []) {
      if (!/^world-\d+$/.test(id)) continue;
      const index = Number(id.slice(6)) - 1;
      if (index >= 0 && index < WORLD_PLAYER_COUNT) skipped.add(index);
    }
    const players: WorldPlayerListing[] = [];
    let seen = 0;
    const order = criteria.sort === "name" ? getDirectoryNameOrder() : null;
    for (let cursor = 0; cursor < WORLD_PLAYER_COUNT && players.length < pageSize; cursor++) {
      const index = order ? order[criteria.direction === -1 ? WORLD_PLAYER_COUNT - 1 - cursor : cursor] : cursor;
      if (skipped.has(index)) continue;
      if (seen++ >= offset) players.push(toListing(worldPlayer(index)));
    }
    const total = WORLD_PLAYER_COUNT - skipped.size;
    return { players, total, hasMore: offset + players.length < total };
  }
  const players: WorldPlayerListing[] = [];
  let matched = 0;
  let sampleState = (criteria.sampleSeed ?? 0) >>> 0;
  const sample = criteria.sampleSeed !== undefined && page === 0;
  const sort = criteria.sort;
  const direction = criteria.direction ?? 1;
  const top = sort && !sample ? new DirectoryTopResults<{ player: WorldPlayerDetail; value: DirectorySortValue }>(
    offset + pageSize, (a, b) => compareDirectoryValues(a.value, b.value, direction) || (criteria.secondarySort ? compareDirectoryValues(sortValue(a.player, criteria.secondarySort), sortValue(b.player, criteria.secondarySort), criteria.secondaryDirection ?? 1) : 0) || a.player.id.localeCompare(b.player.id)
  ) : null;
  function sortValue(player: WorldPlayerDetail, key: WorldDirectorySort | undefined = sort): DirectorySortValue {
    const report = criteria.knownRatings?.get(player.id);
    const known = Boolean(report || criteria.initialKnowledge?.(player));
    const positions = () => Object.entries(player.detailedPositionProficiency).sort((a,b) => b[1] - a[1]);
    switch (key) {
      case "name": return player.name;
      case "age": return player.age;
      case "club": return player.clubName;
      case "clubReputation": return player.clubReputation ?? null;
      case "position": return positions()[0]?.[0] ?? player.position;
      case "competent": return positions().slice(1).filter(([,fit]) => fit >= 58).map(([position]) => position).join(", ");
      case "ability": return report?.currentAbility ?? (known ? player.overall : null);
      case "potential": return null;
      case "reputation": return known ? Math.round((report?.currentAbility ?? player.overall) * .72 + (player.clubReputation ?? 36) * .28) : null;
      case "value": return !player.clubId || player.marketStatus === "Expired contract" ? 0 : report?.marketValue ?? directoryFeeRange(player.value).low;
      default: return null;
    }
  }
  const textMatches = matchingDirectoryText(cleanNameQuery, cleanClubNameQuery);
  for (let cursor = 0; cursor < (textMatches?.length ?? WORLD_PLAYER_COUNT); cursor += 1) {
    const index = textMatches ? textMatches[cursor] : cursor;
    const playerGroup = groupFor(index);
    if (group !== "All players" && playerGroup !== group) continue;
    if (criteria.regionalProgramme && (playerGroup !== "Academy" || !isRegionalProgrammePlayer(`world-${String(index + 1).padStart(5, "0")}`))) continue;
    const player = worldPlayer(index);
    if (criteria.abilityRange || criteria.potentialRange) {
      const report = criteria.knownRatings?.get(player.id);
      if (!report && !criteria.initialKnowledge?.(player)) continue;
      const ability = report?.currentAbility ?? player.overall;
      const potential = report?.potential;
      if (criteria.abilityRange && !(ability >= criteria.abilityRange.min && ability < criteria.abilityRange.max)) continue;
      if (criteria.potentialRange && (potential === undefined || !(potential >= criteria.potentialRange.min && potential < criteria.potentialRange.max))) continue;
    }
    if (cleanNameQuery && !player.name.toLocaleLowerCase().includes(cleanNameQuery)) continue;
    if (cleanClubNameQuery && !player.clubName.toLocaleLowerCase().includes(cleanClubNameQuery)) continue;
    if (criteria.excludePlayerIds?.has(player.id) || (criteria.excludeClubId && player.clubId === criteria.excludeClubId)) continue;
    if (criteria.includePlayerIds && !criteria.includePlayerIds.has(player.id)) continue;
    if (criteria.position && criteria.position !== "Any" && player.position !== criteria.position
      && (!criteria.includeSecondaryPositions || (player.positionProficiency?.[criteria.position] ?? 0) < 56)) continue;
    if (criteria.competentPosition) {
      const fit = player.detailedPositionProficiency ?? {};
      const primary = (Object.entries(fit).sort((a, b) => b[1] - a[1])[0] ?? [])[0];
      if (primary === criteria.competentPosition || (fit[criteria.competentPosition] ?? 0) < 58) continue;
    }
    if (criteria.detailedPosition) {
      const fit = player.detailedPositionProficiency ?? {};
      const primaryPosition = Object.entries(fit).sort((first, second) => Number(second[1]) - Number(first[1]))[0]?.[0];
      const proficiency = fit[criteria.detailedPosition] ?? 0;
      if (primaryPosition !== criteria.detailedPosition && (!criteria.includeSecondaryPositions || proficiency < 58)) continue;
    }
    if (criteria.role && player.role !== criteria.role) continue;
    if (criteria.minAge !== undefined && player.age < criteria.minAge) continue;
    if (criteria.maxAge !== undefined && player.age > criteria.maxAge) continue;
    if (criteria.country && criteria.country !== "All countries" && player.country !== criteria.country) continue;
    if (criteria.nationality && player.nationality !== criteria.nationality) continue;
    if (criteria.continent && player.continent !== criteria.continent) continue;
    if (criteria.region && player.region !== criteria.region) continue;
    if (criteria.clubId && player.clubId !== criteria.clubId) continue;
    if (criteria.leagueName && player.leagueName !== criteria.leagueName) continue;
    if (criteria.marketInterest && !criteria.marketInterest(player)) continue;
    if (criteria.matches && !criteria.matches(player)) continue;
    if (criteria.marketStatus && criteria.marketStatus !== "Any status" && player.marketStatus !== criteria.marketStatus) continue;
    if (cleanQuery && !`${player.name} ${player.position} ${player.nationality} ${player.clubName} ${player.country} ${player.region}`.toLocaleLowerCase().includes(cleanQuery)) continue;
    if (top) top.add({ player, value: sortValue(player) });
    else if (sample) {
      if (players.length < pageSize) players.push(toListing(player));
      else {
        // Reservoir sampling gives every matching player a chance of observation.
        sampleState = (Math.imul(sampleState, 1664525) + 1013904223) >>> 0;
        const slot = Math.floor(sampleState / 4294967296 * (matched + 1));
        if (slot < pageSize) players[slot] = toListing(player);
      }
    } else if (matched >= offset && players.length < pageSize) players.push(toListing(player));
    matched += 1;
  }
  if (top) players.push(...top.sorted().slice(offset, offset + pageSize).map(entry => toListing(entry.player)));
  const hasMore = offset + players.length < matched;
  return { players, hasMore, total: matched };
}

export function worldGroupCount(group: WorldPlayerFilter) {
  if (group === "All players") return WORLD_PLAYER_COUNT;
  if (group === "First team") return WORLD_FIRST_TEAM_COUNT + WORLD_EXTRA_FIRST_TEAM_COUNT;
  if (group === "Academy") return WORLD_ACADEMY_COUNT;
  if (group === "Reserve team") return WORLD_RESERVE_COUNT;
  return WORLD_FREE_AGENT_COUNT;
}
