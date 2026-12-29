import { allocateQualityRatings, allocateRatingBands, ratingHash } from "./rating-bands";
import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";

export const WORLD_STAFF_COUNT = 75_000;
const STAFF_CLUB_SEEDS = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS];
const STAFF_CLUB_INDEX = new Map(STAFF_CLUB_SEEDS.map((club, index) => [club.short, index]));
const STAFF_CLUB_NAMES = new Map(STAFF_CLUB_SEEDS.map(club => [club.short, club.name]));
const staffCollator = new Intl.Collator("en");
export const BASE_CLUB_STAFF_COUNT = STAFF_CLUB_SEEDS.length * 12;

const LEGACY_STAFF_ROLES = [
  "Assistant Manager",
  "First-Team Coach",
  "Goalkeeping Coach",
  "Fitness Coach",
  "Head Physio",
  "Head Scout",
  "Academy Director",
  "First-Team Manager",
  "Chairperson",
  "Sporting Director",
  "Finance Director",
  "Supporter Director",
] as const;
export const SPECIALIST_STAFF_ROLES = [
  "Technical Director", "Head of Recruitment", "Data Analyst", "Scout", "Physio",
  "Defending Coach", "Attacking Coach", "Pressing Coach", "Possession Coach",
  "Youth Coach", "Reserve Team Manager", "Youth Team Manager",
] as const;
// Append new roles separately to preserve existing generated staff identities.
export const DEVELOPMENT_STAFF_ROLES = [
  "Midfield Coach", "Counter-Attack Coach", "Reserve Assistant Manager",
  "U21 Manager", "U21 Assistant Manager", "U21 Coach",
  "U18 Manager", "U18 Assistant Manager", "U18 Coach", "Recruitment Analyst", "Sports Scientist",
] as const;
export const STAFF_ROLES = [...LEGACY_STAFF_ROLES, ...SPECIALIST_STAFF_ROLES, ...DEVELOPMENT_STAFF_ROLES] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];
export type StaffProfessionalQualification = {
  courseId: string;
  title: string;
  focus: string;
  completedDate: string;
  attempt: number;
};
export type StaffAttributes = {
  coaching: number;
  tacticalKnowledge: number;
  manManagement: number;
  judgingAbility: number;
  judgingPotential: number;
  fitness: number;
  physiotherapy: number;
  scouting: number;
  negotiation: number;
  youthDevelopment: number;
};
export type StaffMember = {
  id: string;
  formerPlayerId?: string;
  mentorStaffId?: string;
  mentorshipStartedSeason?: number;
  mentorshipProgress?: number;
  mentorshipIdea?: string;
  name: string;
  role: StaffRole;
  age: number;
  nationality: string;
  region: string;
  experience: number;
  ability: number;
  wage: number;
  contractYears?: number;
  /** First season in which the appointment has expired. */
  contractExpirySeason?: number;
  lastAgedSeason?: number;
  retired?: boolean;
  /** Kept on the save once a career decision affects this person's morale. */
  morale?: number;
  focus: string;
  attributes?: StaffAttributes;
  professionalQualifications?: StaffProfessionalQualification[];
  clubId: string | null;
  clubName: string | null;
};

const FIRST_NAMES = [
  "Alex", "Amira", "Anya", "Arthur", "Ava", "Ben", "Beth", "Callum", "Cara", "Carys", "Chris", "Clara", "Connor", "Daniel", "Darius", "Eleanor", "Ellis", "Ethan", "Farah", "Freya", "Gabriel", "Hana", "Harriet", "Hassan", "Holly", "Imogen", "Isaac", "Isla", "Jamal", "Jamie", "Jasmine", "Joel", "Jordan", "Joseph", "Kai", "Kara", "Kieran", "Leah", "Lewis", "Lina", "Luca", "Mara", "Maya", "Megan", "Michael", "Morgan", "Nadia", "Nathan", "Niamh", "Noah", "Oliver", "Owen", "Priya", "Ravi", "Reece", "Rhiannon", "Rhys", "Rosa", "Sam", "Sara", "Sean", "Sophie", "Tariq", "Theo", "Toby", "Tom", "Yasmin", "Zara", "Zoe",
];
const LAST_NAMES = [
  "Abbott", "Adebayo", "Ali", "Armstrong", "Atkinson", "Bailey", "Baker", "Barker", "Barnes", "Bell", "Bennett", "Berry", "Booth", "Bowen", "Brooks", "Brown", "Burke", "Campbell", "Carter", "Chapman", "Clarke", "Cole", "Collins", "Cooper", "Cox", "Davies", "Davis", "Dawson", "Dean", "Dixon", "Edwards", "Ellis", "Evans", "Fisher", "Fletcher", "Foster", "Fox", "Fraser", "Gardner", "Gibson", "Graham", "Grant", "Green", "Griffiths", "Hall", "Hamilton", "Harris", "Harrison", "Hart", "Harvey", "Hill", "Hughes", "Hunt", "Jackson", "James", "Jenkins", "Johnson", "Jones", "Khan", "King", "Knight", "Lawrence", "Lee", "Lewis", "Lloyd", "Marshall", "Martin", "Mason", "Matthews", "McCarthy", "Miller", "Mitchell", "Moore", "Morgan", "Morris", "Murphy", "Murray", "Nash", "O'Connor", "O'Neill", "Parker", "Patel", "Pearson", "Perry", "Price", "Quinn", "Reed", "Richards", "Roberts", "Robinson", "Rogers", "Rose", "Russell", "Scott", "Shah", "Shaw", "Simpson", "Singh", "Smith", "Spencer", "Stevens", "Taylor", "Thomas", "Thompson", "Turner", "Walker", "Ward", "Watson", "Webb", "White", "Williams", "Wilson", "Wood", "Wright", "Young",
];
const INTERNATIONAL_FIRST_NAMES = ["Amadou", "Andrei", "Anouk", "Ari", "Carlos", "Diego", "Elena", "Emre", "Fatima", "Giorgio", "Ines", "João", "Kenji", "Lars", "Lucia", "Mateo", "Nabil", "Paulo", "Rafael", "Sofia", "Yuki", "Zola"];
const INTERNATIONAL_LAST_NAMES = ["Almeida", "Andersson", "Bianchi", "Costa", "Da Silva", "Dubois", "Fernández", "Fischer", "García", "Haddad", "Ito", "Kovač", "Larsen", "Martins", "Moreau", "Okafor", "Pereira", "Petrov", "Rossi", "Santos", "Silva", "Tanaka"];
function staffDisplayName(index: number) {
  const international = ratingHash(index, 841) % 3 === 0;
  const first = international ? INTERNATIONAL_FIRST_NAMES : FIRST_NAMES;
  const last = international ? INTERNATIONAL_LAST_NAMES : LAST_NAMES;
  return first[ratingHash(index, 843) % first.length] + " " + last[ratingHash(index, 845) % last.length];
}
const NATIONALITIES = ["English", "Scottish", "Welsh", "Irish", "French", "German", "Spanish", "Italian", "Dutch", "Portuguese", "Danish", "Swedish", "Norwegian", "Nigerian", "Ghanaian", "South African", "American", "Japanese", "Australian", "Canadian", "Polish", "Croatian", "Brazilian", "Argentine"];
const REGIONS = ["North West", "Yorkshire", "North East", "East Midlands", "West Midlands", "East Anglia", "London", "South East", "South Coast", "South West", "Wales", "Scotland", "Ireland", "Western Europe", "West Africa", "North America", "East Asia"];
const FOCUSES: Record<StaffRole, string[]> = {
  "Sports Scientist": ["Performance science", "Workload monitoring"],
  "Midfield Coach": ["Midfield organisation", "Midfield transitions"],
  "Counter-Attack Coach": ["Counter attacking", "Attacking transitions"],
  "Reserve Assistant Manager": ["Reserve development", "Tactical preparation"],
  "U21 Manager": ["Development leadership", "Senior transition"],
  "U21 Assistant Manager": ["Player development", "Tactical preparation"],
  "U21 Coach": ["Technical development", "Player development"],
  "U18 Manager": ["Youth development", "Academy leadership"],
  "U18 Assistant Manager": ["Youth development", "Tactical preparation"],
  "U18 Coach": ["Youth development", "Technical development"],
  "Recruitment Analyst": ["Recruitment analysis", "Player assessment"],
  "Technical Director": ["Football strategy", "Coaching oversight"],
  "Head of Recruitment": ["Recruitment", "Squad planning"],
  "Data Analyst": ["Match analysis", "Recruitment analysis"],
  Scout: ["Player assessment", "Regional scouting"],
  Physio: ["Rehabilitation", "Injury prevention"],
  "Defending Coach": ["Defensive organisation", "Defensive transitions"],
  "Attacking Coach": ["Attacking patterns", "Chance creation"],
  "Pressing Coach": ["Pressing organisation", "Counter pressing"],
  "Possession Coach": ["Possession play", "Build-up play"],
  "Youth Coach": ["Youth development", "Player development"],
  "Reserve Team Manager": ["Reserve development", "Tactical preparation"],
  "Youth Team Manager": ["Youth development", "Academy leadership"],
  "Assistant Manager": ["Man management", "Tactical preparation", "Match analysis"],
  "First-Team Manager": ["Squad leadership", "Tactical identity", "Player development"],
  "First-Team Coach": ["Technical development", "Possession play", "Attacking patterns"],
  "Goalkeeping Coach": ["Shot stopping", "Distribution", "Set-piece organisation"],
  "Fitness Coach": ["Conditioning", "Recovery", "Athletic development"],
  "Head Physio": ["Injury prevention", "Rehabilitation", "Player welfare"],
  "Head Scout": ["Domestic recruitment", "International scouting", "Data-led recruitment"],
  "Academy Director": ["Youth pathway", "Talent identification", "Scholar development"],
  Chairperson: ["Club strategy", "Community ownership", "Investment"],
  "Sporting Director": ["Squad planning", "Football operations", "Recruitment"],
  "Finance Director": ["Budget control", "Commercial growth", "Infrastructure"],
  "Supporter Director": ["Fan engagement", "Community trust", "Matchday experience"],
};

const staffCandidates = Array.from({ length: WORLD_STAFF_COUNT }, (_, index) => {
  const club = STAFF_CLUB_SEEDS[Math.floor(index / LEGACY_STAFF_ROLES.length)];
  return { index, priority: ratingHash(index, 811) / 4294967296 + ((club?.reputation ?? 45) - 60) * .014 };
});
const staffBands = allocateRatingBands(staffCandidates, 813);
for (const [index, value] of allocateQualityRatings(staffCandidates, staffBands, 1000, 817)) staffBands.set(index, value);

function makeWorldStaff(index: number): StaffMember {
  const roleIndex = index % LEGACY_STAFF_ROLES.length;
  const role = LEGACY_STAFF_ROLES[roleIndex];
  const clubIndex = Math.floor(index / LEGACY_STAFF_ROLES.length);
  const seed = STAFF_CLUB_SEEDS[clubIndex];
  const employed = index < BASE_CLUB_STAFF_COUNT && Boolean(seed);
  const ageRoll = ratingHash(index, 821) % 100;
  const age = ageRoll < 12 ? 25 + ratingHash(index, 823) % 10 : ageRoll < 88 ? 35 + ratingHash(index, 825) % 31 : 66 + ratingHash(index, 827) % 7;
  const baseAbility = 38 + ratingHash(index, 815) % 43;
  const reputation = employed ? seed!.reputation : 24 + ((index * 23 + 11) % 68);
  // Staff at established, well-resourced clubs tend to have stronger records;
  // the seed variation still leaves room for exceptional small-club staff.
  const rawAbility = staffBands.get(index) ?? Math.max(30, Math.min(79, baseAbility + (employed ? Math.round((reputation - 55) * 0.22) : 0)));
  // Established clubs can attract stronger leadership. Keep exceptional free agents
  // available without placing them at small clubs when a career begins.
  const ability = employed ? Math.min(rawAbility, clubLeadershipCeiling(reputation, index)) : rawAbility;
  const seniorityPay = role === "Chairperson" ? 1_150 : role === "Sporting Director" || role === "Finance Director" ? 690 : role === "Head Scout" || role === "Academy Director" ? 340 : 210;
  const wage = Math.round((180 + ability * 6.2 + reputation * 4.8 + seniorityPay) / 50) * 50;
  const specialist: Partial<Record<StaffRole, keyof StaffAttributes>> = {
    "First-Team Manager": "tacticalKnowledge", "Assistant Manager": "manManagement", "First-Team Coach": "coaching",
    "Goalkeeping Coach": "coaching", "Fitness Coach": "fitness", "Head Physio": "physiotherapy",
    "Head Scout": "scouting", "Academy Director": "youthDevelopment", Chairperson: "negotiation",
    "Sporting Director": "judgingAbility", "Finance Director": "negotiation", "Supporter Director": "manManagement",
  };
  const attributeKeys: (keyof StaffAttributes)[] = ["coaching", "tacticalKnowledge", "manManagement", "judgingAbility", "judgingPotential", "fitness", "physiotherapy", "scouting", "negotiation", "youthDevelopment"];
  const attributes = Object.fromEntries(attributeKeys.map((key, position) => {
    const variation = ((index * (position * 2 + 7) + position * 13) % 25) - 12;
    return [key, Math.max(15, Math.min(99, ability + 8, ability + variation + (specialist[role] === key ? 10 : 0)))];
  })) as StaffAttributes;
  return {
    id: `staff-${String(index).padStart(5, "0")}`,
    name: staffDisplayName(index),
    role,
    age,
    nationality: employed ? seed!.country ?? "English" : NATIONALITIES[(index * 19 + Math.floor(index / 7)) % NATIONALITIES.length],
    region: employed ? seed!.region : REGIONS[(index * 17 + Math.floor(index / 12)) % REGIONS.length],
    experience: Math.max(1, age - 22),
    ability,
    wage,
    focus: FOCUSES[role][(index * 7 + roleIndex) % FOCUSES[role].length],
    attributes,
    clubId: employed ? seed!.short : null,
    clubName: employed ? seed!.name : null,
  };
}

export function clubLeadershipCeiling(reputation: number, seed: number) {
  return Math.min(98, Math.max(35, Math.round(27 + reputation * .75 + ratingHash(seed, 819) % 7)));
}

const WORLD_STAFF: StaffMember[] = Array.from({ length: WORLD_STAFF_COUNT }, (_, index) => makeWorldStaff(index));

// Keep the original IDs stable. Specialist IDs occupy a separate range.
const SPECIALIST_SLOTS: readonly StaffRole[] = [
  ...SPECIALIST_STAFF_ROLES, "Scout", "Scout", "Scout", "Scout", "Scout", "Scout",
  "Physio", "Youth Coach", "Defending Coach", "Attacking Coach", "Possession Coach",
  "Pressing Coach", "Data Analyst", "Scout", "Scout", "Scout", "Scout", "Scout",
  "Scout", "Scout", "Scout", "Assistant Manager", "Assistant Manager",
  "First-Team Coach", "First-Team Coach", "First-Team Coach", "First-Team Coach",
  "Goalkeeping Coach", "Goalkeeping Coach", "Fitness Coach", "Fitness Coach",
  "Physio", "Physio", "Physio", "Data Analyst", "Youth Coach", "Youth Coach", "Youth Coach",
  "Defending Coach", "Defending Coach", "Defending Coach", "Attacking Coach", "Attacking Coach", "Attacking Coach",
  "Pressing Coach", "Pressing Coach", "Possession Coach", "Possession Coach",
];
const SPECIALIST_START = WORLD_STAFF_COUNT;
const SPECIALIST_ORDINALS = SPECIALIST_SLOTS.map((role, index) =>
  SPECIALIST_SLOTS.slice(0, index + 1).filter(item => item === role).length
  + (LEGACY_STAFF_ROLES.includes(role as typeof LEGACY_STAFF_ROLES[number]) ? 1 : 0));
const SPECIALIST_FREE_COUNT = 12_000;
const DEVELOPMENT_START = SPECIALIST_START + STAFF_CLUB_SEEDS.length * SPECIALIST_SLOTS.length + SPECIALIST_FREE_COUNT;
const DEVELOPMENT_SLOTS: StaffRole[] = [...DEVELOPMENT_STAFF_ROLES, "Midfield Coach", "Counter-Attack Coach", "U21 Coach", "U18 Coach", "Recruitment Analyst"];
export const DEVELOPMENT_STAFF_END = DEVELOPMENT_START + STAFF_CLUB_SEEDS.length * DEVELOPMENT_SLOTS.length + 300;
export const TOTAL_STAFF_COUNT = DEVELOPMENT_STAFF_END;

export function staffPositionLimits(reputation: number): Record<StaffRole, number> {
  const tier = reputation >= 85 ? 4 : reputation >= 72 ? 3 : reputation >= 55 ? 2 : reputation >= 38 ? 1 : 0;
  return {
    "First-Team Manager": 1, "Sporting Director": 1, Chairperson: 1, "Finance Director": 1, "Supporter Director": 1,
    "Technical Director": tier >= 2 ? 1 : 0, "Head of Recruitment": tier >= 1 ? 1 : 0,
    "Head Scout": 1, Scout: 3 + tier * 3, "Data Analyst": 1 + Math.floor(tier / 2),
    "Assistant Manager": 1 + Math.floor(tier / 2), "First-Team Coach": 2 + tier,
    "Goalkeeping Coach": 1 + Math.floor(tier / 2), "Fitness Coach": 1 + Math.floor(tier / 2),
    "Head Physio": 1, Physio: 1 + tier, "Defending Coach": tier, "Attacking Coach": tier,
    "Pressing Coach": Math.max(0, tier - 1), "Possession Coach": Math.max(0, tier - 1),
    "Academy Director": 1, "Youth Coach": 1 + tier, "Reserve Team Manager": 1, "Youth Team Manager": 1,
    "Midfield Coach": tier, "Counter-Attack Coach": Math.max(0, tier - 1),
    "Reserve Assistant Manager": tier >= 1 ? 1 : 0,
    "U21 Manager": 1, "U21 Assistant Manager": tier >= 1 ? 1 : 0, "U21 Coach": 1 + tier,
    "U18 Manager": 1, "U18 Assistant Manager": tier >= 1 ? 1 : 0, "U18 Coach": 1 + tier,
    "Recruitment Analyst": 1 + Math.floor(tier / 2), "Sports Scientist": tier >= 1 ? 1 + Math.floor(tier / 2) : 0,
  };
}

// Specialist slots draw from the same world pool. Avoid cloning its rarest
// ability bands across thousands of appointments.
function specialistAbility(source: number, reputation: number, index: number) {
  const roll = ratingHash(index, 833) % 1000;
  const ceiling = roll < 3 ? 91 + ratingHash(index, 835) % 4
    : roll < 35 ? 84 + ratingHash(index, 837) % 5
    : 44 + Math.floor(reputation * .28) + ratingHash(index, 839) % 19;
  const varied = Math.round(source * .46 + reputation * .54 + ratingHash(index, 841) % 21 - 10);
  if (reputation < 60 && ratingHash(index, 847) % 100 < 2) return 71 + ratingHash(index, 853) % 10;
  return Math.max(24, Math.min(varied, clubLeadershipCeiling(reputation, index), ceiling));
}

function specialistStaff(index: number): StaffMember {
  const offset = index - SPECIALIST_START;
  const clubIndex = Math.floor(offset / SPECIALIST_SLOTS.length);
  const slot = offset % SPECIALIST_SLOTS.length;
  const clubSeed = clubIndex < STAFF_CLUB_SEEDS.length ? STAFF_CLUB_SEEDS[clubIndex] : undefined;
  const role = clubSeed ? SPECIALIST_SLOTS[slot] : SPECIALIST_STAFF_ROLES[(offset - STAFF_CLUB_SEEDS.length * SPECIALIST_SLOTS.length) % SPECIALIST_STAFF_ROLES.length];
  const ordinal = SPECIALIST_ORDINALS[slot];
  const seed = clubSeed && ordinal <= staffPositionLimits(clubSeed.reputation)[role] ? clubSeed : undefined;
  const source = WORLD_STAFF[(index * 17 + 31) % WORLD_STAFF_COUNT];
  const reputation = seed?.reputation ?? 45;
  const ability = specialistAbility(source.ability, reputation, index);
  const attributes = source.attributes ? Object.fromEntries(Object.entries(source.attributes).map(([key, value]) => [key, Math.max(15, Math.min(99, value - Math.max(0, source.ability - ability), ability + 8))])) as StaffAttributes : undefined;
  const specialist: Partial<Record<StaffRole, keyof StaffAttributes>> = {
    "Technical Director": "tacticalKnowledge", "Head of Recruitment": "judgingAbility", "Data Analyst": "tacticalKnowledge",
    Scout: "scouting", Physio: "physiotherapy", "Youth Coach": "youthDevelopment",
    "Fitness Coach": "fitness", "Reserve Team Manager": "manManagement", "Youth Team Manager": "youthDevelopment",
  };
  if (attributes && specialist[role]) attributes[specialist[role]!] = Math.min(99, ability + 8);
  return { ...source, id: `staff-${String(index).padStart(5, "0")}`, name: staffDisplayName(index), role, ability, attributes,
    focus: FOCUSES[role][index % FOCUSES[role].length], clubId: seed?.short ?? null, clubName: seed?.name ?? null };
}

function specialistRoster(clubId: string, reputation: number) {
  const clubIndex = STAFF_CLUB_INDEX.get(clubId);
  if (clubIndex === undefined) return [];
  const limits = staffPositionLimits(reputation);
  return SPECIALIST_SLOTS.flatMap((role, slot) => {
    if (SPECIALIST_ORDINALS[slot] > limits[role]) return [];
    const person = specialistStaff(SPECIALIST_START + clubIndex * SPECIALIST_SLOTS.length + slot);
    const contractYears = 1 + ((clubIndex + slot) % 3);
    return [{ ...person, contractYears, contractExpirySeason: 1 + contractYears }];
  });
}

let specialistDirectory: StaffMember[] | undefined;
let fullStaffDirectory: StaffMember[] | undefined;
let mixedStaffDirectory: StaffMember[] | undefined;

/** Surface a representative mix of disciplines and ability levels when browsing. */
function getMixedStaffDirectory(specialists: StaffMember[]) {
  if (mixedStaffDirectory) return mixedStaffDirectory;
  const all = [...WORLD_STAFF, ...specialists];
  const samples = new Map<StaffRole, StaffMember[][]>();
  for (const person of all) {
    const bands = samples.get(person.role) ?? [[], [], [], []];
    const band = person.ability < 70 ? 0 : person.ability < 80 ? 1 : person.ability < 86 ? 2 : 3;
    if (bands[band].length < 4) bands[band].push(person);
    samples.set(person.role, bands);
  }
  const featured: StaffMember[] = [];
  for (let round = 0; round < 4; round++) {
    for (const role of STAFF_ROLES) {
      const bands = samples.get(role);
      if (!bands) continue;
      for (const band of [0, 1, ...(round % 2 === 0 ? [2] : [3])]) {
        const person = bands[band][round];
        if (person) featured.push(person);
      }
    }
  }
  const shown = new Set(featured.map(person => person.id));
  mixedStaffDirectory = [...featured, ...all.filter(person => !shown.has(person.id))];
  return mixedStaffDirectory;
}
function getSpecialistDirectory() {
  if (!specialistDirectory) {
    specialistDirectory = STAFF_CLUB_SEEDS.flatMap(club => specialistRoster(club.short, club.reputation));
    const freeStart = SPECIALIST_START + STAFF_CLUB_SEEDS.length * SPECIALIST_SLOTS.length;
    for (let index = freeStart; index < DEVELOPMENT_START; index++) specialistDirectory.push(specialistStaff(index));
    for (let index = DEVELOPMENT_START; index < TOTAL_STAFF_COUNT; index++) specialistDirectory.push(developmentStaff(index));
  }
  return specialistDirectory;
}

export function getWorldStaffById(id: string) {
  const index = Number(id.slice(6));
  const person = Number.isInteger(index) && index >= 0 && index < TOTAL_STAFF_COUNT
    ? index < SPECIALIST_START ? WORLD_STAFF[index] : index >= DEVELOPMENT_START ? developmentStaff(index) : specialistStaff(index) : undefined;
  return person?.id === id ? person : null;
}

export function createClubPersonnel(clubId: string, clubName: string, startIndex: number, reputation = 55) {
  const people: StaffMember[] = Array.from({ length: 12 }, (_, offset) => {
    const index = (startIndex + offset) % WORLD_STAFF_COUNT;
    const person = WORLD_STAFF[index];
    const ability = Math.min(person.ability, clubLeadershipCeiling(reputation, index));
    const reduction = person.ability - ability;
    const attributes = person.attributes ? Object.fromEntries(Object.entries(person.attributes)
      .map(([key, value]) => [key, Math.max(15, value - reduction)])) as StaffAttributes : undefined;
    const contractYears = 1 + (index % 3);
    return { ...person, ability, attributes, clubId, clubName, contractYears, contractExpirySeason: 1 + contractYears };
  });
  return { staff: [...people.slice(0, 8), ...specialistRoster(clubId, reputation), ...developmentRoster(clubId, reputation)], board: people.slice(8) };
}

function developmentStaff(index: number): StaffMember {
  const offset = index - DEVELOPMENT_START;
  const clubIndex = Math.floor(offset / DEVELOPMENT_SLOTS.length);
  const slot = offset % DEVELOPMENT_SLOTS.length;
  const club = STAFF_CLUB_SEEDS[clubIndex];
  const role = club ? DEVELOPMENT_SLOTS[slot] : DEVELOPMENT_STAFF_ROLES[slot % DEVELOPMENT_STAFF_ROLES.length];
  const ordinal = club ? DEVELOPMENT_SLOTS.slice(0, slot + 1).filter(r => r === role).length : 1;
  const occupied = club && ordinal <= staffPositionLimits(club.reputation)[role] && (ordinal === 1 || (ratingHash(index, 719) % 100) < 70);
  const source = WORLD_STAFF[(index * 17 + 31) % WORLD_STAFF_COUNT];
  const ability = specialistAbility(source.ability, occupied ? club.reputation : 45, index);
  return { ...source, id: "staff-" + String(index).padStart(5, "0"), name: staffDisplayName(index), role, ability,
    focus: FOCUSES[role][index % FOCUSES[role].length],
    attributes: source.attributes ? { ...Object.fromEntries(Object.entries(source.attributes).map(([key, value]) => [key, Math.max(15, Math.min(99, value - Math.max(0, source.ability - ability), ability + 8))])) as StaffAttributes, coaching: ability, ...(role === "Sports Scientist" ? { fitness: Math.min(99, ability + 7) } : {}) } : undefined,
    clubId: occupied ? club.short : null, clubName: occupied ? club.name : null };
}
function developmentRoster(clubId: string, reputation: number) {
  const clubIndex = STAFF_CLUB_INDEX.get(clubId);
  if (clubIndex === undefined) return [];
  return DEVELOPMENT_SLOTS.flatMap((role, slot) => {
    const ordinal = DEVELOPMENT_SLOTS.slice(0, slot + 1).filter(r => r === role).length;
    if (ordinal > staffPositionLimits(reputation)[role]) return [];
    const person = developmentStaff(DEVELOPMENT_START + clubIndex * DEVELOPMENT_SLOTS.length + slot);
    return person.clubId === clubId ? [{ ...person, contractYears: 2, contractExpirySeason: 3 }] : [];
  });
}
export function staffStartIndexForClub(clubId: string) {
  return (STAFF_CLUB_INDEX.get(clubId) ?? 0) * LEGACY_STAFF_ROLES.length;
}

export type StaffSearchRole = StaffRole | "All roles";
export type StaffSearchStatus = "Available" | "At a club" | "All";
export type StaffSort = "name" | "age" | "role" | "clubName" | "ability" | "experience" | "wage" | "coaching" | "tacticalKnowledge" | "scouting" | "manManagement";
export function searchWorldStaff(query: string, role: StaffSearchRole, status: StaffSearchStatus, offset: number, limit: number, careerOverrides: Record<string, string | null> = {}, additionalStaff: StaffMember[] = [], sort?: StaffSort, descending = false, profiles: Record<string, StaffMember> = {}, season = 1, mixedBrowse = false): { total: number; people: StaffMember[] } {
  const term = query.trim().toLowerCase();
  const specialists = getSpecialistDirectory();
  // Surface both general appointments and specialists in the default directory.
  const mixed = mixedBrowse && !term && role === "All roles" && status === "All" && !sort;
  const baseDirectory = mixed
    ? getMixedStaffDirectory(specialists)
    : (fullStaffDirectory ??= [...WORLD_STAFF, ...specialists]);
  const directory = additionalStaff.length ? [...baseDirectory, ...additionalStaff] : baseDirectory;
  // Filter in one pass. Avoid creating a full-world mapped array for every
  // keystroke, and resolve employer names in constant time.
  const filtered: StaffMember[] = [];
  for (const base of directory) {
    const person = profiles[base.id] ?? base;
    if (person.retired || person.age + Math.max(0, season - (person.lastAgedSeason ?? 1)) >= 75) continue;
    const overridden = Object.prototype.hasOwnProperty.call(careerOverrides, person.id);
    const clubId = overridden ? careerOverrides[person.id] : person.clubId;
    if (role !== "All roles" && person.role !== role) continue;
    if (status === "Available" && clubId !== null) continue;
    if (status === "At a club" && clubId === null) continue;
    if (term) {
      const employer = overridden ? STAFF_CLUB_NAMES.get(clubId ?? "") ?? "Free agent" : person.clubName ?? "Free agent";
      if (!`${person.name} ${person.role} ${person.nationality} ${person.region} ${employer}`.toLowerCase().includes(term)) continue;
    }
    filtered.push(person);
  }
  if (sort) filtered.sort((a, b) => {
    const attribute = (person: StaffMember) => sort === "coaching" || sort === "tacticalKnowledge" || sort === "scouting" || sort === "manManagement";
    const value = (person: StaffMember) => sort === "age" ? person.age + Math.max(0, season - (person.lastAgedSeason ?? 1))
      : attribute(person) ? person.attributes?.[sort as keyof StaffAttributes] ?? person.ability : person[sort as Exclude<StaffSort, keyof StaffAttributes>];
    const first = value(a) ?? "", second = value(b) ?? "";
    const comparison = typeof first === "number" && typeof second === "number" ? first - second : staffCollator.compare(String(first), String(second));
    return (descending ? -comparison : comparison) || staffCollator.compare(a.name, b.name);
  });
  return { total: filtered.length, people: filtered.slice(offset, offset + limit).map((person) => ({
    ...person,
    age: person.age + Math.max(0, season - (person.lastAgedSeason ?? 1)),
    experience: person.experience + Math.max(0, season - (person.lastAgedSeason ?? 1)),
    lastAgedSeason: season,
    clubId: Object.prototype.hasOwnProperty.call(careerOverrides, person.id) ? careerOverrides[person.id] : person.clubId,
    clubName: Object.prototype.hasOwnProperty.call(careerOverrides, person.id)
      ? STAFF_CLUB_NAMES.get(careerOverrides[person.id] ?? "") ?? null : person.clubName,
  })) };
}

export function countWorldStaff(careerOverrides: Record<string, string | null> = {}) {
  let atClub = 0;
  for (const person of WORLD_STAFF) {
    const clubId = Object.prototype.hasOwnProperty.call(careerOverrides, person.id) ? careerOverrides[person.id] : person.clubId;
    if (clubId !== null) atClub += 1;
  }
  for (const person of getSpecialistDirectory()) {
    if (person.clubId === null && (careerOverrides[person.id] ?? null) !== null) atClub++;
    else if (person.clubId !== null && (!Object.prototype.hasOwnProperty.call(careerOverrides, person.id) || careerOverrides[person.id] !== null)) atClub++;
  }
  return { total: WORLD_STAFF_COUNT + getSpecialistDirectory().length, atClub, available: WORLD_STAFF_COUNT + getSpecialistDirectory().length - atClub };
}
