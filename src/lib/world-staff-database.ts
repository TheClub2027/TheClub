import { allocateQualityRatings, allocateRatingBands, ratingHash } from "./rating-bands";
import { ENGLISH_CLUB_SEEDS } from "./league-pyramid";
import { WORLD_CLUB_SEEDS } from "./world-leagues";

export const WORLD_STAFF_COUNT = 75_000;
const STAFF_CLUB_SEEDS = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS];
const STAFF_CLUB_INDEX = new Map(STAFF_CLUB_SEEDS.map((club, index) => [club.short, index]));
export const BASE_CLUB_STAFF_COUNT = STAFF_CLUB_SEEDS.length * 12;

export const STAFF_ROLES = [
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
const NATIONALITIES = ["English", "Scottish", "Welsh", "Irish", "French", "German", "Spanish", "Italian", "Dutch", "Portuguese", "Danish", "Swedish", "Norwegian", "Nigerian", "Ghanaian", "South African", "American", "Japanese", "Australian", "Canadian", "Polish", "Croatian", "Brazilian", "Argentine"];
const REGIONS = ["North West", "Yorkshire", "North East", "East Midlands", "West Midlands", "East Anglia", "London", "South East", "South Coast", "South West", "Wales", "Scotland", "Ireland", "Western Europe", "West Africa", "North America", "East Asia"];
const FOCUSES: Record<StaffRole, string[]> = {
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
  const club = STAFF_CLUB_SEEDS[Math.floor(index / STAFF_ROLES.length)];
  return { index, priority: ratingHash(index, 811) / 4294967296 + ((club?.reputation ?? 45) - 60) * .014 };
});
const staffBands = allocateRatingBands(staffCandidates, 813);
for (const [index, value] of allocateQualityRatings(staffCandidates, staffBands, 1000, 817)) staffBands.set(index, value);

function makeWorldStaff(index: number): StaffMember {
  const roleIndex = index % STAFF_ROLES.length;
  const role = STAFF_ROLES[roleIndex];
  const clubIndex = Math.floor(index / STAFF_ROLES.length);
  const seed = STAFF_CLUB_SEEDS[clubIndex];
  const employed = index < BASE_CLUB_STAFF_COUNT && Boolean(seed);
  const age = 25 + ((index * 17 + Math.floor(index / 8)) % 43);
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
    name: `${FIRST_NAMES[(index * 13 + 7) % FIRST_NAMES.length]} ${LAST_NAMES[(index * 31 + Math.floor(index / FIRST_NAMES.length) * 7) % LAST_NAMES.length]}`,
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

export function getWorldStaffById(id: string) {
  const index = Number(id.slice(6));
  const person = Number.isInteger(index) && index >= 0 ? WORLD_STAFF[index] : undefined;
  return person?.id === id ? person : null;
}

export function createClubPersonnel(clubId: string, clubName: string, startIndex: number, reputation = 55) {
  const people = Array.from({ length: 12 }, (_, offset) => {
    const index = (startIndex + offset) % WORLD_STAFF_COUNT;
    const person = WORLD_STAFF[index];
    const ability = Math.min(person.ability, clubLeadershipCeiling(reputation, index));
    const reduction = person.ability - ability;
    const attributes = person.attributes ? Object.fromEntries(Object.entries(person.attributes)
      .map(([key, value]) => [key, Math.max(15, value - reduction)])) as StaffAttributes : undefined;
    return { ...person, ability, attributes, clubId, clubName };
  });
  return { staff: people.slice(0, 8), board: people.slice(8) };
}

export function staffStartIndexForClub(clubId: string) {
  return (STAFF_CLUB_INDEX.get(clubId) ?? 0) * STAFF_ROLES.length;
}

export type StaffSearchRole = StaffRole | "All roles";
export type StaffSearchStatus = "Available" | "At a club" | "All";
export type StaffSort = "name" | "age" | "role" | "clubName" | "ability" | "experience" | "wage" | "coaching" | "tacticalKnowledge" | "scouting" | "manManagement";
export function searchWorldStaff(query: string, role: StaffSearchRole, status: StaffSearchStatus, offset: number, limit: number, careerOverrides: Record<string, string | null> = {}, additionalStaff: StaffMember[] = [], sort?: StaffSort, descending = false) {
  const term = query.trim().toLowerCase();
  const filtered = [...WORLD_STAFF, ...additionalStaff].filter((person) => {
    const clubId = Object.prototype.hasOwnProperty.call(careerOverrides, person.id) ? careerOverrides[person.id] : person.clubId;
    if (role !== "All roles" && person.role !== role) return false;
    if (status === "Available" && clubId !== null) return false;
    if (status === "At a club" && clubId === null) return false;
    if (!term) return true;
    return `${person.name} ${person.role} ${person.nationality} ${person.region} ${person.clubName ?? ""}`.toLowerCase().includes(term);
  });
  if (sort) filtered.sort((a, b) => {
    const attribute = (person: StaffMember) => sort === "coaching" || sort === "tacticalKnowledge" || sort === "scouting" || sort === "manManagement";
    const value = (person: StaffMember) => attribute(person) ? person.attributes?.[sort as keyof StaffAttributes] ?? person.ability : person[sort as Exclude<StaffSort, keyof StaffAttributes>];
    const first = value(a) ?? "", second = value(b) ?? "";
    const comparison = typeof first === "number" && typeof second === "number" ? first - second : String(first).localeCompare(String(second), "en");
    return (descending ? -comparison : comparison) || a.name.localeCompare(b.name, "en");
  });
  return { total: filtered.length, people: filtered.slice(offset, offset + limit).map((person) => ({
    ...person,
    clubId: Object.prototype.hasOwnProperty.call(careerOverrides, person.id) ? careerOverrides[person.id] : person.clubId,
  })) };
}

export function countWorldStaff(careerOverrides: Record<string, string | null> = {}) {
  let atClub = 0;
  for (const person of WORLD_STAFF) {
    const clubId = Object.prototype.hasOwnProperty.call(careerOverrides, person.id) ? careerOverrides[person.id] : person.clubId;
    if (clubId !== null) atClub += 1;
  }
  return { total: WORLD_STAFF_COUNT, atClub, available: WORLD_STAFF_COUNT - atClub };
}
