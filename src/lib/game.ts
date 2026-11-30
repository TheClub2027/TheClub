import { getWorldPlayerDetails, searchWorldDatabase, WORLD_FIRST_TEAM_COUNT, WORLD_PLAYER_COUNTRIES } from "./world-database";
import { calculatePlayerMarketValue } from "./player-economy";
import { getPlayerNameParts, isLegacyGeneratedPlayerName, isPlayerNameCompatible } from "./player-names";
import { BASE_CLUB_STAFF_COUNT, createClubPersonnel, getWorldStaffById, searchWorldStaff, staffStartIndexForClub, STAFF_ROLES } from "./world-staff-database";
import type { StaffMember, StaffRole } from "./world-staff-database";
import { ENGLISH_CLUB_SEEDS, ENGLISH_LEAGUES, ENGLISH_REGIONAL_FEEDERS, leagueDefinition } from "./league-pyramid";
import type { LeagueId } from "./league-pyramid";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, type WorldContinent } from "./world-leagues";
import { HISTORICAL_REGIONAL_LEAGUES, getHistoricalLeagueDefinition, getPreCareerClubImpacts, getPreCareerContinentalHistory, getPreCareerCountryHistory, getPreCareerCupHistory, getPreCareerHistorySeed, getPreCareerLeagueHistory, getPreCareerPlayerSeason, type HistoricalContinentalSeason, type HistoricalCupSeason, type HistoricalPlayerAward, type HistoricalPlayerMatchStat, type HistoricalPlayerSeasonStat, type PreCareerPlayerSeason } from "./historical-football";
import type { HistoricalClubSeed, HistoricalPlayoffResult, PreCareerHistorySeed } from "./historical-football";
import { deriveLeagueSeasonRecordBook } from "./league-records";
import type { LeagueSeasonRecordBook } from "./league-records";
import { defaultExecutiveBoxes, defaultStandDesigns, defaultStandFacades, defaultStandFrontages, defaultStandNames, defaultStandRoofs, defaultStandSeatColors } from "./stadium-designs";
import { formatGameCurrency, readGameSettings } from "./game-settings";
import type { ExecutiveBoxesBySide, StandDesigns, StandFacades, StandFrontages, StandNames, StandRoofs, StandSeatColors } from "./stadium-designs";
import { facilityRevenueFactor, normalizeFacilityPlan, STADIUM_LAND_SIDES } from "./stadium-facilities";
import type { StadiumFacilityPlan, StadiumLandSide } from "./stadium-facilities";
import { playerRatingBase } from "./player-rating";
import { simulateBackgroundWorldSeason, worldLeagueIdForClub, type WorldLeagueSeasonSummary as BackgroundWorldLeagueSeasonSummary } from "./world-season-simulation";

const CLUB_SEEDS = ENGLISH_CLUB_SEEDS;
const CLUB_SEED_BY_SHORT = new Map(CLUB_SEEDS.map((club) => [club.short, club]));
const WORLD_CLUB_SEED_BY_SHORT = new Map(WORLD_CLUB_SEEDS.map((club) => [club.short, club]));
const WORLD_CLUB_IDS_BY_COUNTRY = new Map<string, Set<string>>();
for (const seed of WORLD_CLUB_SEEDS) {
  const ids = WORLD_CLUB_IDS_BY_COUNTRY.get(seed.country) ?? new Set<string>();
  ids.add(seed.short);
  WORLD_CLUB_IDS_BY_COUNTRY.set(seed.country, ids);
}

const LEAGUE_ECONOMY: Record<number, { weeklyWageBudget: number; openingBalance: number; startingTransferBudget: number; annualBroadcast: number; annualMerit: number; playerWageMultiplier: number }> = {
  1: { weeklyWageBudget: 1_450_000, openingBalance: 48_000_000, startingTransferBudget: 28_000_000, annualBroadcast: 58_000_000, annualMerit: 42_000_000, playerWageMultiplier: 12 },
  2: { weeklyWageBudget: 430_000, openingBalance: 10_000_000, startingTransferBudget: 4_500_000, annualBroadcast: 7_500_000, annualMerit: 5_000_000, playerWageMultiplier: 5 },
  3: { weeklyWageBudget: 155_000, openingBalance: 3_800_000, startingTransferBudget: 1_450_000, annualBroadcast: 2_300_000, annualMerit: 2_500_000, playerWageMultiplier: 3 },
  4: { weeklyWageBudget: 92_000, openingBalance: 1_800_000, startingTransferBudget: 750_000, annualBroadcast: 900_000, annualMerit: 1_100_000, playerWageMultiplier: 2 },
  5: { weeklyWageBudget: 76_000, openingBalance: 780_000, startingTransferBudget: 260_000, annualBroadcast: 330_000, annualMerit: 430_000, playerWageMultiplier: 1.15 },
  6: { weeklyWageBudget: 66_000, openingBalance: 520_000, startingTransferBudget: 145_000, annualBroadcast: 185_000, annualMerit: 210_000, playerWageMultiplier: 0.92 },
  7: { weeklyWageBudget: 55_000, openingBalance: 380_000, startingTransferBudget: 95_000, annualBroadcast: 95_000, annualMerit: 115_000, playerWageMultiplier: 0.78 },
};

function leagueEconomy(tier: number) {
  return LEAGUE_ECONOMY[Math.max(1, Math.min(7, Math.round(tier)))] ?? LEAGUE_ECONOMY[7];
}

export type Position = "GK" | "DEF" | "MID" | "FWD";
export type TacticalRole = "Goalkeeper" | "Sweeper keeper" | "Defender" | "Centre-back" | "Ball-playing defender" | "Full-back" | "Wing-back" | "Midfielder" | "Holding midfielder" | "Box-to-box" | "Playmaker" | "Wide midfielder" | "Forward" | "Pressing forward" | "Target forward" | "Inside forward";
export type Roof = "Open sky" | "Flat canopy" | "Cantilever" | "Continuous bowl" | "Retractable roof" | "Wave canopy" | "Glazed shell" | "Lattice roof";
export type SquadLevel = "Foundation" | "Academy" | "U16" | "U18" | "Reserves" | "First team";
export type KitPattern = "Stripes" | "Hoops" | "Sash" | "Solid" | "Halves" | "Quarters" | "Chevron" | "Pinstripes" | "Fade" | "Engineered Grid" | "Topographic" | "Pixel Fade" | "Diagonal Motion" | "Contour Lines" | "Split Panel" | "Shadow Gradient" | "Micro Dot" | "Clean Block";
export type KitVariant = "home" | "away" | "third";
export type KitCollarStyle = "Crew neck" | "V-neck" | "Polo collar";
export type KitSleeveStyle = "Classic" | "Contrast cuffs" | "Shoulder flashes" | "Raglan seams";
export type KitDesignDetails = { collar: KitCollarStyle; sleeves: KitSleeveStyle; shorts: string; socks: string };
export type KitDesignCollection = Record<KitVariant, KitDesignDetails>;
const KIT_COLLAR_STYLES: KitCollarStyle[] = ["Crew neck", "V-neck", "Polo collar"];
const KIT_SLEEVE_STYLES: KitSleeveStyle[] = ["Classic", "Contrast cuffs", "Shoulder flashes", "Raglan seams"];

function defaultKitDesignDetails(kit: { home: string; away: string; third: string; trim: string }): KitDesignCollection {
  return {
    home: { collar: "Crew neck", sleeves: "Contrast cuffs", shorts: kit.home, socks: kit.home },
    away: { collar: "V-neck", sleeves: "Classic", shorts: kit.away, socks: kit.trim },
    third: { collar: "Polo collar", sleeves: "Shoulder flashes", shorts: kit.trim, socks: kit.third },
  };
}

function validKitColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}
export type { StandDesignId, StandDesigns, StandRoofs, ExecutiveBoxesBySide, StandSide, StandFacade, StandFrontage, StandFacades, StandFrontages, StandNames, StandSeatColors } from "./stadium-designs";
import type { StandSide } from "./stadium-designs";
export type CornerSide = "northWest" | "northEast" | "southWest" | "southEast";
export type PitchSurface = "Natural grass" | "Hybrid 5G";
export type StadiumSiteSetting = "Dense terraces" | "Railway quarter" | "Waterside quay" | "Industrial fringe" | "Parkland" | "Hillside green" | "Suburban campus" | "Market streets" | "Harbour edge" | "Riverside mills";
export type SponsorSlot = "shirt" | "stadium" | "boards" | "training" | "academy";
export type ClubBadgeShape = "shield" | "roundel" | "diamond" | "crest" | "heater" | "hexagon" | "oval" | "arch" | "banner" | "lozenge";
export type ClubBadgeField = "vertical" | "horizontal" | "diagonal" | "quartered" | "sash" | "chevron" | "hoops" | "saltire";
export type ClubBadgeEmblem = "star" | "oak" | "tower" | "eagle" | "anchor" | "bridge" | "crown" | "ship" | "lighthouse" | "mountain" | "rose" | "wheel" | "flame" | "lion" | "stag" | "compass" | "mill" | "torch";
export const CLUB_BADGE_SHAPES: ClubBadgeShape[] = ["shield", "roundel", "diamond", "crest", "heater", "hexagon", "oval", "arch", "banner", "lozenge"];
export const CLUB_BADGE_FIELDS: ClubBadgeField[] = ["vertical", "horizontal", "diagonal", "quartered", "sash", "chevron", "hoops", "saltire"];
export const CLUB_BADGE_EMBLEMS: ClubBadgeEmblem[] = ["star", "oak", "tower", "eagle", "anchor", "bridge", "crown", "ship", "lighthouse", "mountain", "rose", "wheel", "flame", "lion", "stag", "compass", "mill", "torch"];
export type ClubBadge = { shape: ClubBadgeShape; emblem: ClubBadgeEmblem; field?: ClubBadgeField; accent?: string; colors: [string, string]; foundingYear: number };
export type SponsorContract = { id: string; company: string; slot: SponsorSlot; annual: number; yearsRemaining: number; signedSeason: number };
export type SponsorOffer = { id: string; company: string; slot: SponsorSlot; annual: number; years: number; signingBonus: number };
export type ResponsibilityArea = "matchPreparation" | "firstTeamTraining" | "academyDevelopment" | "scouting" | "commercial" | "supporters";
export type ClubResponsibilities = Record<ResponsibilityArea, string | null>;
export type ClubProjectKind = "league" | "academy" | "stadium" | "finances";
export type ClubProjectStatus = "Active" | "Completed" | "Missed" | "Rejected";
export type BoardProjectVote = { memberId: string; name: string; role: StaffRole; score: number; vote: "For" | "Against" };
export type ClubProject = { id: string; kind: ClubProjectKind; title: string; brief: string; metricLabel: string; unit: string; startSeason: number; duration: number; seasonsReviewed: number; seasonsRemaining: number; baseline: number; target: number; current: number; targetPosition?: number; status: ClubProjectStatus; votes: BoardProjectVote[] };
export type BoardAgendaKind = "results" | "finance" | "supporters" | "dressing-room" | "academy";
export type BoardAgendaChoiceId = "cash-controls" | "working-capital" | "supporter-forum" | "community-day" | "captains-council" | "manager-standards" | "public-backing" | "tactical-review" | "academy-expansion" | "coach-investment";
export type BoardAgendaChoice = { id: BoardAgendaChoiceId; label: string; detail: string; cost: number; votes: BoardProjectVote[] };
export type ClubBoardAgenda = { id: string; clubId: string; season: number; round: number; kind: BoardAgendaKind; title: string; brief: string; reason: string; sponsorName: string; sponsorRole: StaffRole; choices: BoardAgendaChoice[]; status: "Open" | "Resolved"; selectedChoice?: BoardAgendaChoiceId; resolution?: string; resolvedRound?: number };
export type ScoutingReport = { id: string; playerId: string; managerId: string; clubId: string; currentAbility: number; potential: number; marketValue: number; season: number; round: number; availableDate?: string };
export type ScoutingAssignment = { id: string; playerId: string; managerId: string; clubId: string; commissionedDate: string; availableDate: string; season: number; round: number };
export type StandTiers = Record<StandSide, number>;
export type CornerStands = Record<CornerSide, boolean>;
export type StadiumArchitecture = "Dockside steel" | "Clocktower brick" | "Foundry arches" | "Riverside glass" | "Hilltop terraces" | "Railway truss" | "Garden bowl" | "Civic colonnade" | "Lakeside canopy" | "Market hall" | "Beacon tower" | "Southbank lattice";
export type PlayerStats = { appearances: number; goals: number; assists: number; cleanSheets: number; minutes: number };
export type PlayerClubRecord = { clubId: string | null; clubName: string; country: string; fromSeason: number; toSeason: number | null; squadLevel: SquadLevel; appearances: number; goals: number; assists: number; cleanSheets: number };
export type AcademyRecord = { season: number; age: number; squadLevel: SquadLevel; academyLevel: number };
export type PlayerAttributes = { pace: number; shooting: number; passing: number; dribbling: number; defending: number; physical: number; vision: number; crossing: number; finishing: number; tackling: number; strength: number; stamina: number; reactions: number; handling: number; positioning: number; composure: number };
export type PlayerAttributeKey = keyof PlayerAttributes;
export type PlayerAttributeMap = Partial<Record<PlayerAttributeKey, number>>;
const TRAINING_ATTRIBUTE_TARGETS: Record<string, PlayerAttributeKey[]> = {
  Balanced: ["pace", "shooting", "passing", "dribbling", "defending", "physical", "vision", "crossing", "finishing", "tackling", "strength", "stamina", "reactions", "handling", "positioning", "composure"],
  Fundamentals: ["pace", "shooting", "passing", "dribbling", "defending", "physical", "vision", "crossing", "finishing", "tackling", "strength", "stamina", "reactions", "handling", "positioning", "composure"],
  Technical: ["passing", "dribbling", "vision", "crossing", "composure"],
  Tactical: ["positioning", "vision", "composure", "defending", "tackling"],
  Physical: ["pace", "physical", "strength", "stamina"],
  Finishing: ["shooting", "finishing", "composure"],
  Goalkeeping: ["handling", "reactions", "positioning"],
};
const ATTRIBUTE_TRAINING_RATE: Record<string, number> = { Balanced: 0.012, Fundamentals: 0.018, Technical: 0.04, Tactical: 0.04, Physical: 0.045, Finishing: 0.062, Goalkeeping: 0.062 };
export type ClubHistoryMoment = { year: number; title: string; detail: string };
export type PlayerPersonality = "Professional" | "Ambitious" | "Team-first" | "Reserved" | "Fiery" | "Natural leader";
export type ClubTrainingCulture = "Recovery-first" | "Balanced week" | "High-performance";
export type LocalFootballProgrammeId = "schoolLinks" | "communityAffiliates" | "regionalCentres" | "futsalPathway";

export const LOCAL_FOOTBALL_PROGRAMMES: {
  id: LocalFootballProgrammeId;
  name: string;
  shortName: string;
  description: string;
  firstCost: number;
  annualCost: number;
  intakePerLevel: number;
  potentialPerLevel: number;
  earlyGrowthPerLevel: number;
}[] = [
  { id: "schoolLinks", name: "Schools & community coaching", shortName: "School links", description: "Weekly club coaching in local schools, holiday camps and open talent days for children aged five to eleven.", firstCost: 72_000, annualCost: 18_000, intakePerLevel: 1, potentialPerLevel: 0.5, earlyGrowthPerLevel: 0.01 },
  { id: "communityAffiliates", name: "Grassroots affiliate clubs", shortName: "Affiliate clubs", description: "A network of volunteer-run local clubs sharing coaching, facilities and a clear route into the academy.", firstCost: 118_000, annualCost: 32_000, intakePerLevel: 1, potentialPerLevel: 0.75, earlyGrowthPerLevel: 0.015 },
  { id: "regionalCentres", name: "Regional talent centres", shortName: "Talent centres", description: "District assessment hubs widen recruitment reach while keeping travel practical for young players and families.", firstCost: 285_000, annualCost: 74_000, intakePerLevel: 0, potentialPerLevel: 1, earlyGrowthPerLevel: 0.01 },
  { id: "futsalPathway", name: "Futsal & street football", shortName: "Futsal pathway", description: "Small-sided sessions develop close control, scanning and confident decisions before full-sided football.", firstCost: 156_000, annualCost: 41_000, intakePerLevel: 0, potentialPerLevel: 0.55, earlyGrowthPerLevel: 0.035 },
];
export const CLUB_TRAINING_CULTURE_OPTIONS: ClubTrainingCulture[] = ["Recovery-first", "Balanced week", "High-performance"];
export type ContractSquadRole = "Prospect" | "Rotation" | "First team" | "Important" | "Star";
export type PlayerContractOffer = {
  weeklyWage: number;
  years: number;
  squadRole: ContractSquadRole;
  signingBonus: number;
  agentFee?: number;
  appearanceBonus?: number;
  goalBonus?: number;
  assistBonus?: number;
  cleanSheetBonus?: number;
  loyaltyBonus?: number;
  annualWageRisePercent?: number;
  relegationWageDropPercent?: number;
  releaseClause?: number;
};
export type PlayerContractDemand = PlayerContractOffer & { reason: string };
export type PlayerContractNegotiation = { career: Career; accepted: boolean; willingness: number; message: string };
export type PlayerContractTerms = Required<Omit<PlayerContractOffer, "weeklyWage" | "years" | "squadRole" | "signingBonus">> & {
  clubId: string;
  signedSeason: number;
  loyaltyPaidThroughSeason: number;
};
export type PlayerTransferOffer = { fee: number; weeklyWage: number; years: number; squadRole: ContractSquadRole; signingBonus: number; upfrontPercent?: number; installments?: number };
export type PlayerTransferDemand = PlayerTransferOffer & { sellerClubName: string; reason: string };
export type PlayerTransferNegotiation = { career: Career; status: "accepted" | "countered" | "rejected"; message: string; counterOffer?: PlayerTransferOffer };
export type PlayerRelationship = { playerId: string; linkedPlayerId: string; type: "Mentor" | "Friend" | "Rival"; strength: number };
export type PlayerTacticalInstruction = "Balanced" | "Distribute quickly" | "Sweep behind defence" | "Hold position" | "Step into midfield" | "Overlap" | "Tight marking" | "Stay wider" | "Get forward" | "Press aggressively" | "Take more risks" | "Switch play" | "Press from front" | "Run in behind" | "Stay central" | "Roam wide" | "Come short";
export type PlayerTacticalInstructionPlan = { instruction: PlayerTacticalInstruction; familiarity: number };
export type ManagerPromiseKind = "League target" | "Regular starts" | "Winning run";
export type ManagerPromise = { id: string; kind: ManagerPromiseKind; audience: "Board" | "Player" | "Supporters"; season: number; createdRound: number; deadlineRound: number; target: number; progress: number; playerId?: string; status: "Active" | "Kept" | "Broken"; resolvedRound?: number };
export type RelationshipMemoryEvent = { id: string; date: string; season: number; round: number; manager: string; clubId: string; subjectType: "Player" | "Board" | "Supporters"; subjectId?: string; subjectName: string; interaction: "Promise" | "Contract"; outcome: "Made" | "Kept" | "Broken" | "Accepted" | "Rejected"; trustDelta: number; detail: string };
export type FootballStyle = "Possession" | "High press" | "Counter attack";
export type TacticalSystem = {
  id: string;
  name: string;
  savedSeason: number;
  savedRound: number;
  formation: string;
  mentality: "Cautious" | "Balanced" | "Attacking";
  style: FootballStyle;
  pressingIntensity: number;
  defensiveLine: number;
  passingTempo: number;
  attackingWidth: number;
  tacticalFamiliarity: number;
  lineup: string[];
  playerPositions: Record<string, { x: number; y: number }>;
  playerRoles: Record<string, string>;
  playerRoleFamiliarity: Record<string, number>;
  individualInstructions: Record<string, PlayerTacticalInstructionPlan>;
  setPiecePlan: SetPiecePlan;
};
export type CornerDelivery = "Inswinging" | "Outswinging" | "Short routine";
export type CornerRoutine = "Near-post dart" | "Far-post overload" | "Screen goalkeeper";
export type CornerDefence = "Zonal" | "Man marking" | "Hybrid";
export type FreeKickRoutine = "Direct shot" | "Whipped delivery" | "Short combination";
export type SetPieceDuty = "leftCorner" | "rightCorner" | "freeKick" | "penalty" | "throwIn";
export type SetPieceDutyAssignment = { primaryId: string; fallbackIds: string[] };
export type SetPiecePlan = {
  cornerDelivery: CornerDelivery;
  cornerRoutine: CornerRoutine;
  cornerTakerId: string;
  cornerTargetId: string;
  freeKickRoutine: FreeKickRoutine;
  freeKickTakerId: string;
  penaltyTakerId: string;
  cornerDefence: CornerDefence;
  duties: Record<SetPieceDuty, SetPieceDutyAssignment>;
};
export type ClubDNA = {
  tacticalIdentity: FootballStyle;
  recruitmentPolicy: "Academy pathway" | "Regional scouting" | "Value market" | "Proven talent";
  academyTradition: "Technical pathway" | "Local roots" | "Late developers" | "Elite production";
  supporterIdentity: "Front-foot football" | "Homegrown heroes" | "Hard-working side" | "Big-match winners";
  spendingPolicy: "Sustainable growth" | "Balanced investment" | "Bold ambition";
  preferredManager: "Development coach" | "Tactical innovator" | "Man-manager" | "Proven winner";
  identityStrength: number;
  styleAdaptation: Partial<Record<FootballStyle, number>>;
};

export type AIClubTactics = {
  formation: string;
  mentality: "Attacking" | "Balanced" | "Cautious";
  /** The manager's chosen style for the current fixture, learned from club DNA and scouting. */
  style: FootballStyle;
  pressingIntensity?: number;
  defensiveLine?: number;
  passingTempo?: number;
  attackingWidth?: number;
  winlessRun: number;
  adaptationCooldown: number;
  adaptations: number;
  managerPressure: number;
};

export type AIManagerChange = {
  id: string;
  clubId: string;
  clubName: string;
  outgoingManagerId: string;
  outgoingManagerName: string;
  incomingManagerId: string;
  incomingManagerName: string;
  season: number;
  round: number;
  reason: string;
};

const AI_FORMATIONS = ["4-2-3-1", "4-3-3", "4-4-2", "4-1-4-1", "3-5-2", "5-3-2"];

function createAIClubTactics(id: string, reputation: number): AIClubTactics {
  const seed = stableSeed(`${id}:manager-tactics`);
  const style = createClubDNA(id, id, reputation).tacticalIdentity;
  const preferredFormations = style === "Possession" ? ["4-3-3", "4-2-3-1", "4-1-4-1"]
    : style === "High press" ? ["4-3-3", "4-2-3-1", "3-5-2"]
      : ["4-4-2", "5-3-2", "4-2-3-1"];
  const formation = preferredFormations[seed % preferredFormations.length];
  const mentality: AIClubTactics["mentality"] = reputation >= 72 ? "Attacking" : reputation <= 38 ? "Cautious" : "Balanced";
  return { formation, mentality, style, pressingIntensity: 55, defensiveLine: 50, passingTempo: 50, attackingWidth: 50, winlessRun: 0, adaptationCooldown: 0, adaptations: 0, managerPressure: 18 };
}

export type Player = {
  id: string;
  name: string;
  nameLocaleVersion?: number;
  gender?: "male";
  age: number;
  retired?: boolean;
  retiredFromClubId?: string;
  position: Position;
  overall: number;
  potential: number;
  wage: number;
  value: number;
  contractYears: number;
  contractRole?: ContractSquadRole;
  contractTerms?: PlayerContractTerms;
  lastContractTalkSeason?: number;
  lastContractTalkRound?: number;
  injury?: string | null;
  injuryWeeksRemaining?: number;
  /** Career total used to model injury-related early retirement. */
  careerInjuryWeeks?: number;
  yellowCardsThisSeason?: number;
  suspensionMatchesRemaining?: number;
  morale: number;
  condition?: number;
  clubId: string | null;
  trainingFocus: string;
  nationality?: string;
  country?: string;
  squadLevel?: SquadLevel;
  managerRapport?: number;
  role?: string;
  roleFamiliarity?: number;
  dateOfBirth?: string;
  birthPlace?: string;
  clubHistory?: PlayerClubRecord[];
  academyHistory?: AcademyRecord[];
  careerStats?: PlayerStats;
  seasonStats?: PlayerStats;
  attributes?: PlayerAttributes;
  attributeGrowth?: PlayerAttributeMap;
  attributeTrainingProgress?: PlayerAttributeMap;
  personality?: PlayerPersonality;
  /** Hidden-from-scouting career trait; visible on the managed club's squad screen. */
  professionalism?: number;
  leadership?: number;
  internationalCaps?: number;
  internationalGoals?: number;
  parentPlayerId?: string;
  parentPlayerName?: string;
  familyName?: string;
  familyClubId?: string;
  familyJoinedSeason?: number;
  childrenPlayerIds?: string[];
};

const POSITION_ROLE_OPTIONS: Record<Position, TacticalRole[]> = {
  GK: ["Goalkeeper", "Sweeper keeper"],
  DEF: ["Defender", "Centre-back", "Ball-playing defender", "Full-back", "Wing-back"],
  MID: ["Midfielder", "Holding midfielder", "Box-to-box", "Playmaker", "Wide midfielder"],
  FWD: ["Forward", "Pressing forward", "Target forward", "Inside forward"],
};

const POSITION_INSTRUCTION_OPTIONS: Record<Position, PlayerTacticalInstruction[]> = {
  GK: ["Balanced", "Distribute quickly", "Sweep behind defence"],
  DEF: ["Balanced", "Hold position", "Step into midfield", "Overlap", "Tight marking", "Stay wider"],
  MID: ["Balanced", "Hold position", "Get forward", "Press aggressively", "Take more risks", "Switch play"],
  FWD: ["Balanced", "Press from front", "Run in behind", "Stay central", "Roam wide", "Come short"],
};

const INSTRUCTION_ATTRIBUTE_WEIGHTS: Partial<Record<Exclude<PlayerTacticalInstruction, "Balanced">, Partial<Record<PlayerAttributeKey, number>>>> = {
  "Distribute quickly": { passing: .32, vision: .28, composure: .2, reactions: .2 },
  "Sweep behind defence": { pace: .25, reactions: .25, positioning: .25, composure: .15, passing: .1 },
  "Hold position": { positioning: .34, defending: .26, stamina: .2, composure: .2 },
  "Step into midfield": { passing: .3, vision: .24, dribbling: .2, composure: .16, positioning: .1 },
  Overlap: { pace: .25, crossing: .25, stamina: .25, dribbling: .15, positioning: .1 },
  "Tight marking": { defending: .3, tackling: .28, positioning: .24, strength: .18 },
  "Stay wider": { pace: .25, crossing: .25, dribbling: .2, stamina: .2, vision: .1 },
  "Get forward": { stamina: .25, pace: .2, shooting: .2, positioning: .2, vision: .15 },
  "Press aggressively": { stamina: .28, tackling: .25, defending: .2, pace: .15, physical: .12 },
  "Take more risks": { vision: .3, passing: .3, composure: .2, dribbling: .2 },
  "Switch play": { vision: .35, passing: .35, crossing: .18, composure: .12 },
  "Press from front": { stamina: .28, pace: .2, tackling: .18, positioning: .18, physical: .16 },
  "Run in behind": { pace: .3, positioning: .28, finishing: .2, stamina: .12, composure: .1 },
  "Stay central": { positioning: .3, finishing: .28, strength: .18, composure: .14, shooting: .1 },
  "Roam wide": { pace: .24, dribbling: .24, crossing: .2, vision: .16, stamina: .16 },
  "Come short": { passing: .28, vision: .25, composure: .2, dribbling: .17, positioning: .1 },
};

const INSTRUCTION_GUIDANCE: Record<PlayerTacticalInstruction, string> = {
  Balanced: "Keeps a measured approach and follows the team shape.",
  "Distribute quickly": "Looks early for a forward pass to launch transitions.",
  "Sweep behind defence": "Starts higher and covers space behind the defensive line.",
  "Hold position": "Protects the shape and keeps cover behind attacks.",
  "Step into midfield": "Carries out from defence to create an extra midfielder.",
  Overlap: "Makes outside runs to stretch the opponent's wide defence.",
  "Tight marking": "Stays close to opponents and contests their first touch.",
  "Stay wider": "Holds the touchline and opens a passing lane inside.",
  "Get forward": "Joins attacks early and arrives around the edge of the box.",
  "Press aggressively": "Closes the ball quickly, with extra workload and space to cover.",
  "Take more risks": "Attempts ambitious passes to break compact defensive lines.",
  "Switch play": "Looks for longer diagonal passes to the opposite flank.",
  "Press from front": "Leads the first press and tries to force hurried clearances.",
  "Run in behind": "Attacks space beyond the last defensive line.",
  "Stay central": "Pins centre-backs and targets central scoring positions.",
  "Roam wide": "Drifts toward the channels to receive away from centre-backs.",
  "Come short": "Drops toward the ball to connect midfield and attack.",
};

const ROLE_ATTRIBUTE_WEIGHTS: Record<TacticalRole, Partial<Record<PlayerAttributeKey, number>>> = {
  "Goalkeeper": { reactions: .25, handling: .3, positioning: .3, composure: .15 },
  "Sweeper keeper": { reactions: .2, handling: .18, positioning: .2, pace: .15, passing: .15, composure: .12 },
  "Defender": { defending: .28, positioning: .23, tackling: .22, physical: .16, strength: .11 },
  "Centre-back": { defending: .3, positioning: .25, tackling: .2, physical: .15, strength: .1 },
  "Ball-playing defender": { defending: .2, positioning: .15, tackling: .12, passing: .22, vision: .13, composure: .1, physical: .08 },
  "Full-back": { defending: .22, tackling: .15, pace: .18, stamina: .15, crossing: .15, passing: .15 },
  "Wing-back": { pace: .2, crossing: .2, stamina: .18, dribbling: .15, passing: .12, defending: .1, physical: .05 },
  "Midfielder": { passing: .25, vision: .2, positioning: .18, stamina: .12, composure: .15, tackling: .1 },
  "Holding midfielder": { defending: .24, positioning: .2, passing: .19, tackling: .2, strength: .08, composure: .09 },
  "Box-to-box": { stamina: .2, physical: .15, passing: .19, defending: .13, shooting: .1, pace: .1, strength: .07, composure: .06 },
  "Playmaker": { passing: .25, vision: .25, dribbling: .15, composure: .15, crossing: .1, positioning: .1 },
  "Wide midfielder": { pace: .18, crossing: .22, dribbling: .2, stamina: .14, passing: .12, defending: .08, positioning: .06 },
  "Forward": { finishing: .3, positioning: .24, shooting: .2, pace: .12, composure: .14 },
  "Pressing forward": { stamina: .2, pace: .15, strength: .08, finishing: .15, positioning: .12, tackling: .08, physical: .1, composure: .12 },
  "Target forward": { strength: .22, physical: .16, positioning: .2, finishing: .18, shooting: .1, composure: .08, passing: .06 },
  "Inside forward": { pace: .18, dribbling: .2, finishing: .2, shooting: .14, positioning: .12, composure: .1, vision: .06 },
};

const CONTRACT_ROLE_LEVEL: Record<ContractSquadRole, number> = { Prospect: 0, Rotation: 1, "First team": 2, Important: 3, Star: 4 };

function defaultContractSquadRole(player: Pick<Player, "age" | "overall" | "potential">) {
  if (player.age < 21 && player.potential - player.overall >= 12) return "Prospect" as const;
  if (player.overall >= 78) return "Star" as const;
  if (player.overall >= 69) return "Important" as const;
  if (player.overall >= 58) return "First team" as const;
  return "Rotation" as const;
}

export type Stadium = {
  name: string;
  capacity: number;
  tiers: number;
  standing: boolean;
  roof: Roof;
  corners: boolean;
  seats: boolean;
  boxes: number;
  floodlights: number;
  pitchQuality: number;
  drainage: number;
  carPark: boolean;
  superstore: boolean;
  restaurant: boolean;
  hotel: boolean;
  standTiers?: StandTiers;
  standDesigns?: StandDesigns;
  standFacades?: StandFacades;
  standFrontages?: StandFrontages;
  standSeatColors?: StandSeatColors;
  standNames?: StandNames;
  standRoofs?: StandRoofs;
  executiveBoxesBySide?: ExecutiveBoxesBySide;
  cornerStands?: CornerStands;
  underfloorHeating?: boolean;
  pitchSurface?: PitchSurface;
  pitchCondition?: number;
  groundskeepingLevel?: number;
  facilityPlan?: StadiumFacilityPlan;
  carParkLevel?: number;
  superstoreLevel?: number;
  restaurantLevel?: number;
  hotelLevel?: number;
  fanZoneLevel?: number;
  museumLevel?: number;
  transportHubLevel?: number;
  trainingCentreLevel?: number;
  trainingPitchesLevel?: number;
  academyCampusLevel?: number;
  youthStadiumLevel?: number;
  siteRoadLevel?: number;
  concourseLevel?: number;
  scoreboardLevel?: number;
  ledBoardsLevel?: number;
  securityLevel?: number;
  architecture?: StadiumArchitecture;
  siteSetting?: StadiumSiteSetting;
  acquiredLand?: StadiumLandSide[];
  project: { name: string; weeksLeft: number; cost: number; upgrades: Partial<Stadium> } | null;
};

export type Club = {
  id: string;
  name: string;
  shortName: string;
  city: string;
  leagueId: string;
  region: string;
  foundedYear?: number;
  nickname?: string;
  bio?: string;
  rivals?: string[];
  history?: ClubHistoryMoment[];
  country: string;
  colors: [string, string];
  reputation: number;
  targetPosition: number;
  /** Private board tolerance; editable only through the paid in-game editor. */
  managerSackingPoint?: number;
  stadium: Stadium;
  balance: number;
  transferBudget: number;
  wageBudget: number;
  debt: number;
  boardTrust: number;
  supporterConfidence: number;
  supporterGroups?: SupporterGroup[];
  ticketPrice?: number;
  supporterInitiativeSeasons?: Partial<Record<SupporterInitiativeId, number>>;
  sponsor: string;
  sponsorAnnual: number;
  sponsorOffer: { name: string; annual: number } | null;
  academyLevel: number;
  trainingLevel: number;
  scoutLevel: number;
  badge?: ClubBadge;
  sponsorContracts?: SponsorContract[];
  sponsorOffers?: SponsorOffer[];
  staff?: StaffMember[];
  board?: StaffMember[];
  dna?: ClubDNA;
  trainingCulture?: ClubTrainingCulture;
  localDevelopment?: Partial<Record<LocalFootballProgrammeId, number>>;
  localPathwaysFundedSeason?: number;
  captainId?: string;
  viceCaptainId?: string;
  dressingRoomTension?: number;
  tacticalFamiliarity?: number;
  aiTactics?: AIClubTactics;
  ownerWealth?: number;
  responsibilities?: ClubResponsibilities;
  project?: ClubProject;
  projectHistory?: ClubProject[];
  boardAgenda?: ClubBoardAgenda[];
};

export type LocalFootballPathwayEffects = { intakePlayers: number; potentialBonus: number; earlyGrowthMultiplier: number; annualCost: number; active: boolean };

export function getLocalFootballProgrammeLevel(club: Club, id: LocalFootballProgrammeId) {
  return Math.max(0, Math.min(3, Math.floor(club.localDevelopment?.[id] ?? 0)));
}

export function getLocalFootballProgrammeUpgradeCost(club: Club, id: LocalFootballProgrammeId) {
  const programme = LOCAL_FOOTBALL_PROGRAMMES.find((entry) => entry.id === id);
  if (!programme) return Number.POSITIVE_INFINITY;
  const level = getLocalFootballProgrammeLevel(club, id);
  if (level >= 3) return Number.POSITIVE_INFINITY;
  return Math.ceil((programme.firstCost * (1 + level * 0.82)) / 500) * 500;
}

export function getLocalFootballProgrammeInvestmentCost(club: Club, id: LocalFootballProgrammeId, season: number) {
  const programme = LOCAL_FOOTBALL_PROGRAMMES.find((entry) => entry.id === id);
  if (!programme || getLocalFootballProgrammeLevel(club, id) >= 3) return Number.POSITIVE_INFINITY;
  const currentAnnualCost = getLocalFootballPathwayEffects(club).annualCost;
  const firstYearCost = club.localPathwaysFundedSeason === season ? programme.annualCost : currentAnnualCost + programme.annualCost;
  return getLocalFootballProgrammeUpgradeCost(club, id) + firstYearCost;
}

export function getLocalFootballPathwayEffects(club: Club, season?: number): LocalFootballPathwayEffects {
  const entries = LOCAL_FOOTBALL_PROGRAMMES.map((programme) => ({ programme, level: getLocalFootballProgrammeLevel(club, programme.id) }));
  const annualCost = entries.reduce((sum, entry) => sum + entry.level * entry.programme.annualCost, 0);
  const active = annualCost > 0 && (season === undefined || club.localPathwaysFundedSeason === season);
  if (!active) return { intakePlayers: 0, potentialBonus: 0, earlyGrowthMultiplier: 1, annualCost, active: false };
  return {
    intakePlayers: entries.reduce((sum, entry) => sum + entry.level * entry.programme.intakePerLevel, 0),
    potentialBonus: entries.reduce((sum, entry) => sum + entry.level * entry.programme.potentialPerLevel, 0),
    earlyGrowthMultiplier: 1 + entries.reduce((sum, entry) => sum + entry.level * entry.programme.earlyGrowthPerLevel, 0),
    annualCost,
    active: true,
  };
}

export type OwnershipEventKind = "Acquisition" | "Investment" | "Mandate" | "Sale" | "Season review" | "Appointment" | "Dismissal";
export type OwnershipEvent = { id: string; season: number; clubId: string; clubName: string; kind: OwnershipEventKind; title: string; detail: string; amount: number };
export type OwnershipCareer = { ownerName: string; capital: number; reputation: number; ownedClubIds: string[]; mandates: Record<string, number>; history: OwnershipEvent[]; lastReviewedSeason: number };

export type ManagerJobInterview = { clubId: string; questionIndex: number; answers: number[]; status: "in-progress" | "offered" | "unsuccessful" | "declined"; score?: number };
export type JobInterviewQuestion = { prompt: string; options: { label: string; score: number }[] };
export type AreaScoutingScope = "academy" | "region" | "continent" | "nation" | "league";
export type AreaScoutingAgeBand = "Any age" | "Foundation Â· 5â€“8" | "Academy Â· 9â€“11" | "U16 Â· 12â€“15" | "U18 Â· 16â€“17" | "Senior Â· 18+";
export const AREA_SCOUTING_AGE_BANDS: Record<AreaScoutingAgeBand, { minAge?: number; maxAge?: number }> = {
  "Any age": {},
  "Foundation Â· 5â€“8": { minAge: 5, maxAge: 8 },
  "Academy Â· 9â€“11": { minAge: 9, maxAge: 11 },
  "U16 Â· 12â€“15": { minAge: 12, maxAge: 15 },
  "U18 Â· 16â€“17": { minAge: 16, maxAge: 17 },
  "Senior Â· 18+": { minAge: 18, maxAge: 99 },
};
export type AreaScoutingBrief = { position?: Position | "Any"; role?: TacticalRole | "Any"; ageBand?: AreaScoutingAgeBand };
export type AreaScoutingAssignment = {
  id: string;
  scope: AreaScoutingScope;
  targetId: string;
  targetLabel: string;
  commissionedDate: string;
  availableDate: string;
  managerId: string;
  clubId: string;
  scoutId?: string | null;
  scoutName?: string;
  scoutAbility?: number;
  scoutRegionalExpertise?: number;
  playerPosition?: Position | "Any";
  tacticalRole?: TacticalRole | "Any";
  ageBand?: AreaScoutingAgeBand;
  status: "In progress" | "Complete";
  resultPlayerIds: string[];
};
export type PlayerTrial = {
  id: string;
  playerId: string;
  playerName: string;
  age: number;
  managerId: string;
  clubId: string;
  startDate: string;
  availableDate: string;
  status: "In progress" | "Complete" | "Signed";
};

export type SupporterGroup = {
  id: "regulars" | "families" | "under-25s" | "heritage" | "global";
  name: string;
  followers: number;
  averageAge: number;
  loyalty: number;
  priceSensitivity: number;
  matchdayTurnout: number;
  managerApproval?: number;
  ownershipApproval?: number;
};

export type SupporterLeadershipAudience = "manager" | "ownership";

export type MatchdayGateEstimate = {
  attendance: number;
  ticketPrice: number;
  baselinePrice: number;
  priceSensitivity: number;
  loyalty: number;
  gate: number;
};

export const SUPPORTER_INITIATIVES = [
  { id: "open-training-day", name: "Open training day", audience: "Families Â· under-25s", description: "Invite local schools and families to meet the squad and try a coaching session.", baseCost: 18_000, capacityRate: 0.34, reputationRate: 0, groups: ["families", "under-25s"] as const, growth: 0.045, loyalty: 3, confidence: 3 },
  { id: "family-matchday", name: "Family matchday", audience: "Local families", description: "Fund accessible family tickets, a junior fan zone and matchday activities.", baseCost: 12_000, capacityRate: 0.25, reputationRate: 0, groups: ["families"] as const, growth: 0.08, loyalty: 4, confidence: 2 },
  { id: "heritage-weekend", name: "Heritage weekend", audience: "Heritage members Â· regulars", description: "Bring former players and long-standing supporters together to celebrate the club's history.", baseCost: 9_000, capacityRate: 0.16, reputationRate: 0, groups: ["heritage", "regulars"] as const, growth: 0.04, loyalty: 4, confidence: 2 },
  { id: "global-supporter-tour", name: "Global supporter tour", audience: "Wider-world followers", description: "Take the club's story to new audiences with a digital fan event and overseas supporter groups.", baseCost: 30_000, capacityRate: 0, reputationRate: 820, groups: ["global"] as const, growth: 0.12, loyalty: 3, confidence: 1 },
] as const;

export type SupporterInitiativeId = typeof SUPPORTER_INITIATIVES[number]["id"];

export function getSupporterInitiativeCost(club: Club, id: SupporterInitiativeId) {
  const initiative = SUPPORTER_INITIATIVES.find((item) => item.id === id);
  if (!initiative) return Number.POSITIVE_INFINITY;
  return Math.ceil((initiative.baseCost + club.stadium.capacity * initiative.capacityRate + club.reputation * initiative.reputationRate) / 500) * 500;
}

export function fundSupporterInitiative(career: Career, id: SupporterInitiativeId) {
  const next = normalizeCareer(career);
  const club = getClub(next);
  const initiative = SUPPORTER_INITIATIVES.find((item) => item.id === id);
  if (!initiative) return next;
  club.supporterInitiativeSeasons ??= {};
  if (club.supporterInitiativeSeasons[id] === next.season) return next;
  const cost = getSupporterInitiativeCost(club, id);
  if (club.balance < cost) return next;
  const groups = ensureSupporterGroups(club);
  club.balance -= cost;
  for (const group of groups) {
    if (!(initiative.groups as readonly string[]).includes(group.id)) continue;
    group.followers = Math.round(group.followers * (1 + initiative.growth));
    group.loyalty = Math.min(100, group.loyalty + initiative.loyalty);
  }
  changeSupporterApproval(club, "ownership", Math.min(4, initiative.confidence * 0.5 + initiative.loyalty * 0.15), initiative.groups);
  club.supporterConfidence = Math.min(100, club.supporterConfidence + initiative.confidence);
  club.supporterInitiativeSeasons[id] = next.season;
  const date = getCalendarDate(next);
  next.finance.unshift({ date, label: `Supporter programme Â· ${initiative.name}`, amount: -cost });
  next.news.unshift({
    id: `supporter-initiative-${id}-${club.id}-s${next.season}`,
    date,
    headline: `${club.name} launches ${initiative.name.toLowerCase()}`,
    body: `${initiative.description} The programme reached ${initiative.audience.toLowerCase()}, increased their supporter engagement and cost ${formatGameCurrency(cost)}.`,
    type: "club",
    source: "Community office",
    reliability: 100,
    relatedClubIds: [club.id],
  });
  return next;
}

const FOOTBALL_STYLES: FootballStyle[] = ["Possession", "High press", "Counter attack"];

export const CLUB_RESPONSIBILITY_DEFINITIONS: { id: ResponsibilityArea; title: string; roles: StaffRole[]; brief: string }[] = [
  { id: "matchPreparation", title: "Match preparation", roles: ["Assistant Manager", "First-Team Coach", "First-Team Manager"], brief: "Opponent analysis and tactical rehearsal" },
  { id: "firstTeamTraining", title: "First-team training", roles: ["First-Team Coach", "Fitness Coach", "Goalkeeping Coach"], brief: "Player development and weekly training" },
  { id: "academyDevelopment", title: "Academy development", roles: ["Academy Director"], brief: "Youth progression and intake potential" },
  { id: "scouting", title: "Scouting network", roles: ["Head Scout"], brief: "Player reports and recruitment intelligence" },
  { id: "commercial", title: "Commercial strategy", roles: ["Finance Director", "Sporting Director"], brief: "Sponsor bids and commercial planning" },
  { id: "supporters", title: "Supporter relations", roles: ["Supporter Director"], brief: "Confidence and community response" },
];

export const CLUB_PROJECT_BLUEPRINTS: { id: ClubProjectKind; title: string; brief: string }[] = [
  { id: "league", title: "Sustained league performance", brief: "Meet the board's league target across multiple seasons." },
  { id: "academy", title: "Academy pathway", brief: "Build the academy level and make youth development a lasting strength." },
  { id: "stadium", title: "Ground development", brief: "Expand the stadium's capacity through real stand projects." },
  { id: "finances", title: "Financial resilience", brief: "Grow the club's cash balance through sustainable operations." },
];

function createClubDNA(id: string, name: string, reputation: number): ClubDNA {
  const seed = stableSeed(`${id}:${name}`);
  const tacticalIdentity = FOOTBALL_STYLES[seed % FOOTBALL_STYLES.length];
  const pick = <T,>(items: readonly T[], offset: number) => items[Math.floor(seed / offset) % items.length];
  return {
    tacticalIdentity,
    recruitmentPolicy: pick(["Academy pathway", "Regional scouting", "Value market", "Proven talent"], 3),
    academyTradition: pick(["Technical pathway", "Local roots", "Late developers", "Elite production"], 7),
    supporterIdentity: pick(["Front-foot football", "Homegrown heroes", "Hard-working side", "Big-match winners"], 13),
    spendingPolicy: pick(["Sustainable growth", "Balanced investment", "Bold ambition"], 17),
    preferredManager: pick(["Development coach", "Tactical innovator", "Man-manager", "Proven winner"], 23),
    identityStrength: Math.max(35, Math.min(96, 48 + (seed % 41) + Math.round((reputation - 50) * 0.22))),
    styleAdaptation: { [tacticalIdentity]: 100 },
  };
}

export function getStandardTicketPrice(reputation: number) {
  return Math.max(5, Math.round((13 + reputation * 0.11) * 2) / 2);
}

function createSupporterGroups(clubId: string, capacity: number, reputation: number, confidence = 60): SupporterGroup[] {
  const variation = (offset: string) => 0.92 + (stableSeed(`${clubId}:supporters:${offset}`) % 17) / 100;
  const groups: SupporterGroup[] = [
    { id: "regulars", name: "Match-going regulars", followers: Math.round(capacity * 0.42 * variation("regulars")), averageAge: 41, loyalty: 82, priceSensitivity: 33, matchdayTurnout: 0.88 },
    { id: "families", name: "Local families", followers: Math.round(capacity * 0.24 * variation("families")), averageAge: 36, loyalty: 67, priceSensitivity: 78, matchdayTurnout: 0.48 },
    { id: "under-25s", name: "Under-25 supporters", followers: Math.round(capacity * 0.22 * variation("under-25s")), averageAge: 19, loyalty: 61, priceSensitivity: 84, matchdayTurnout: 0.45 },
    { id: "heritage", name: "Heritage members", followers: Math.round(capacity * 0.28 * variation("heritage")), averageAge: 64, loyalty: 91, priceSensitivity: 25, matchdayTurnout: 0.55 },
    { id: "global", name: "Wider-world followers", followers: Math.round(reputation * reputation * 3.2 * variation("global")), averageAge: 31, loyalty: 47, priceSensitivity: 55, matchdayTurnout: 0.015 },
  ];
  for (const group of groups) {
    const variationFor = (audience: SupporterLeadershipAudience) => stableSeed(`${clubId}:supporters:${group.id}:${audience}`) % 11 - 5;
    group.managerApproval = Math.max(0, Math.min(100, confidence + variationFor("manager")));
    group.ownershipApproval = Math.max(0, Math.min(100, confidence + variationFor("ownership")));
  }
  return groups;
}

function ensureSupporterGroups(club: Club) {
  const seededGroups = createSupporterGroups(club.id, club.stadium.capacity, club.reputation, club.supporterConfidence);
  club.supporterGroups ??= seededGroups;
  const seededById = new Map(seededGroups.map((group) => [group.id, group]));
  for (const group of club.supporterGroups) {
    const seeded = seededById.get(group.id);
    group.managerApproval ??= seeded?.managerApproval ?? club.supporterConfidence;
    group.ownershipApproval ??= seeded?.ownershipApproval ?? club.supporterConfidence;
  }
  return club.supporterGroups;
}

function supporterApprovalKey(audience: SupporterLeadershipAudience) {
  return audience === "manager" ? "managerApproval" as const : "ownershipApproval" as const;
}

function supporterAudienceSensitivity(group: SupporterGroup, audience: SupporterLeadershipAudience) {
  if (audience === "manager") return group.id === "under-25s" ? 1.16 : group.id === "regulars" ? 1.08 : group.id === "global" ? 1.03 : 0.86;
  return group.id === "families" ? 1.2 : group.id === "heritage" ? 1.08 : group.id === "under-25s" ? 1.12 : group.id === "regulars" ? 0.94 : 0.76;
}

function supporterMatchResponse(reputation: number, result: "win" | "draw" | "loss") {
  const expectation = 0.86 + reputation / 260;
  if (result === "win") return Math.round(2.2 * expectation * 10) / 10;
  if (result === "draw") return Math.round((0.35 - Math.max(0, reputation - 78) * 0.015) * 10) / 10;
  return -Math.round((2.6 * expectation + Math.max(0, reputation - 65) * 0.025) * 10) / 10;
}

export function getSupporterApproval(club: Club, audience: SupporterLeadershipAudience) {
  const groups = club.supporterGroups?.length ? club.supporterGroups : createSupporterGroups(club.id, club.stadium.capacity, club.reputation, club.supporterConfidence);
  const key = supporterApprovalKey(audience);
  const total = groups.reduce((sum, group) => sum + Math.max(0, group.followers), 0);
  if (!total) return Math.round(club.supporterConfidence);
  return Math.round(groups.reduce((sum, group) => sum + Math.max(0, group.followers) * (group[key] ?? club.supporterConfidence), 0) / total);
}

function changeSupporterApproval(club: Club, audience: SupporterLeadershipAudience, delta: number, groupIds?: readonly SupporterGroup["id"][]) {
  if (!Number.isFinite(delta) || delta === 0) return;
  const groups = ensureSupporterGroups(club);
  const key = supporterApprovalKey(audience);
  for (const group of groups) {
    if (groupIds && !groupIds.includes(group.id)) continue;
    const current = group[key] ?? club.supporterConfidence;
    const adjusted = delta * supporterAudienceSensitivity(group, audience);
    group[key] = Math.round(Math.max(0, Math.min(100, current + adjusted)) * 10) / 10;
  }
}

export function estimateMatchdayGate(club: Club): MatchdayGateEstimate {
  const groups = club.supporterGroups?.length ? club.supporterGroups : createSupporterGroups(club.id, club.stadium.capacity, club.reputation);
  const totalFollowers = groups.reduce((sum, group) => sum + Math.max(0, group.followers), 0);
  const weighted = (key: "loyalty" | "priceSensitivity") => totalFollowers
    ? groups.reduce((sum, group) => sum + Math.max(0, group.followers) * group[key], 0) / totalFollowers
    : 60;
  const loyalty = weighted("loyalty");
  const priceSensitivity = weighted("priceSensitivity");
  const baselinePrice = getStandardTicketPrice(club.reputation);
  const ticketPrice = Math.max(4, Math.min(80, club.ticketPrice ?? baselinePrice));
  const confidenceDemand = club.stadium.capacity * (0.42 + Math.max(0, Math.min(100, club.supporterConfidence)) / 190);
  const groupDemand = groups.reduce((sum, group) => sum + Math.max(0, group.followers) * group.matchdayTurnout * Math.max(0.35, group.loyalty / 75), 0);
  const expectedAttendance = Math.min(club.stadium.capacity, Math.max(0, confidenceDemand * 0.7 + groupDemand * 0.3));
  const priceRatio = ticketPrice / baselinePrice;
  const priceDemandFactor = Math.max(0.55, Math.min(1.18, 1 - (priceRatio - 1) * (priceSensitivity / 100) * 0.85));
  const attendance = Math.max(0, Math.min(club.stadium.capacity, Math.round(expectedAttendance * priceDemandFactor)));
  return { attendance, ticketPrice, baselinePrice, priceSensitivity: Math.round(priceSensitivity), loyalty: Math.round(loyalty), gate: Math.round(attendance * ticketPrice) };
}

function advanceSupporterGenerations(club: Club, metSeasonTarget: boolean) {
  const groups = club.supporterGroups ??= createSupporterGroups(club.id, club.stadium.capacity, club.reputation);
  const regulars = groups.find((group) => group.id === "regulars");
  const families = groups.find((group) => group.id === "families");
  const young = groups.find((group) => group.id === "under-25s");
  const heritage = groups.find((group) => group.id === "heritage");
  const global = groups.find((group) => group.id === "global");
  const confidence = Math.max(0, Math.min(100, club.supporterConfidence));
  if (regulars && young) {
    const graduates = Math.round(young.followers * 0.07);
    young.followers = Math.max(0, young.followers - graduates);
    regulars.followers += graduates;
    regulars.averageAge = Math.min(70, regulars.averageAge + 0.25);
    young.followers += Math.round(young.followers * (0.012 + (club.academyLevel - 1) * 0.002 + (metSeasonTarget ? 0.012 : 0)));
    young.averageAge = Math.min(24, Math.max(16, young.averageAge + 0.18));
  }
  if (families) {
    const familyGrowth = 0.006 + confidence / 10_000 + (metSeasonTarget ? 0.012 : -0.018) + (club.stadium.fanZoneLevel ?? 0) * 0.003;
    families.followers = Math.max(0, Math.round(families.followers * (1 + familyGrowth)));
    families.averageAge = Math.min(48, families.averageAge + 0.12);
  }
  if (heritage) {
    heritage.followers = Math.max(0, Math.round(heritage.followers * 0.992));
    heritage.averageAge = Math.min(90, heritage.averageAge + 1);
  }
  if (global) {
    const globalGrowth = Math.max(-0.02, Math.min(0.08, 0.005 + (club.reputation - 50) / 900 + (metSeasonTarget ? 0.018 : -0.01)));
    global.followers = Math.max(0, Math.round(global.followers * (1 + globalGrowth)));
  }
  for (const group of groups) {
    const confidenceEffect = (confidence - 55) * 0.025;
    group.loyalty = Math.max(20, Math.min(100, Math.round(group.loyalty + (metSeasonTarget ? 1.4 : -1.2) + confidenceEffect)));
  }
}

export function setHomeTicketPrice(career: Career, price: number) {
  if (!Number.isFinite(price)) return career;
  const next = normalizeCareer(career);
  const club = getClub(next);
  const previousPrice = club.ticketPrice ?? getStandardTicketPrice(club.reputation);
  club.ticketPrice = Math.max(4, Math.min(80, Math.round(price)));
  const reference = getStandardTicketPrice(club.reputation);
  changeSupporterApproval(club, "ownership", Math.max(-6, Math.min(4, (previousPrice - club.ticketPrice) / Math.max(1, reference) * 7)));
  return next;
}

function supporterStyleAffinity(dna: ClubDNA, style: string) {
  if (!FOOTBALL_STYLES.includes(style as FootballStyle)) return 50;
  if (dna.supporterIdentity === "Front-foot football") return style === "Counter attack" ? 38 : 100;
  if (dna.supporterIdentity === "Homegrown heroes") return style === "Possession" ? 100 : 52;
  if (dna.supporterIdentity === "Hard-working side") return style === "Possession" ? 42 : 100;
  return style === "Counter attack" ? 100 : style === "High press" ? 72 : 48;
}

function dnaStyleFit(dna: ClubDNA, style: string) {
  if (!FOOTBALL_STYLES.includes(style as FootballStyle)) return 50;
  const activeStyle = style as FootballStyle;
  if (activeStyle === dna.tacticalIdentity) return 100;
  return Math.max(0, Math.min(100, dna.styleAdaptation[activeStyle] ?? 0));
}

function aiFormationFit(style: FootballStyle, formation: string) {
  if (style === "Possession") return ["4-3-3", "4-2-3-1", "4-1-4-1"].includes(formation) ? 0.48 : -0.12;
  if (style === "High press") return ["4-3-3", "4-2-3-1", "3-5-2"].includes(formation) ? 0.48 : -0.12;
  return ["4-4-2", "5-3-2", "4-2-3-1"].includes(formation) ? 0.48 : -0.12;
}

/**
 * The three broad tactical identities form a readable counter cycle. The edge is
 * deliberately modest: player quality still decides most matches, but choosing
 * the right approach can move a close fixture in either direction.
 */
export function tacticalStyleAdvantage(style: FootballStyle, opponentStyle: FootballStyle) {
  if (style === opponentStyle) return 0;
  if ((style === "High press" && opponentStyle === "Possession")
    || (style === "Possession" && opponentStyle === "Counter attack")
    || (style === "Counter attack" && opponentStyle === "High press")) return 1.7;
  return -1.7;
}

function counterStyleFor(style: FootballStyle): FootballStyle {
  if (style === "Possession") return "High press";
  if (style === "High press") return "Counter attack";
  return "Possession";
}

function safeFootballStyle(style: string): FootballStyle {
  return FOOTBALL_STYLES.includes(style as FootballStyle) ? style as FootballStyle : "Possession";
}

export function selectAIManagerStyle(club: Club, opponentStyle: FootballStyle, season: number, round: number) {
  const tactics = club.aiTactics ?? (club.aiTactics = createAIClubTactics(club.id, club.reputation));
  const dna = club.dna ?? createClubDNA(club.id, club.name, club.reputation);
  const identity = dna.tacticalIdentity;
  const counter = counterStyleFor(opponentStyle);
  const managerAbility = (club.staff ?? []).find((person) => person.role === "First-Team Manager")?.ability ?? 50;
  if (counter === identity || tacticalStyleAdvantage(counter, opponentStyle) <= tacticalStyleAdvantage(identity, opponentStyle)) {
    tactics.style = identity;
    return identity;
  }

  const adaptation = dna.styleAdaptation[counter] ?? 0;
  const tacticalReadiness = Math.max(0, Math.min(88, (managerAbility - 50) * 2.2 + adaptation * 0.28 + tactics.winlessRun * 9));
  const decisionRoll = stableSeed(`${club.id}:${season}:${round}:style-read`) % 100;
  const style = managerAbility >= 90 || decisionRoll < tacticalReadiness ? counter : identity;
  tactics.style = style;
  return style;
}

function recordClubStyleResult(club: Club, style: string, outcome: "win" | "draw" | "loss") {
  if (!club.dna || !FOOTBALL_STYLES.includes(style as FootballStyle)) return;
  const activeStyle = style as FootballStyle;
  if (activeStyle === club.dna.tacticalIdentity) return;
  const current = club.dna.styleAdaptation[activeStyle] ?? 0;
  const progress = outcome === "win" ? 5 : outcome === "draw" ? 2 : -1;
  club.dna.styleAdaptation[activeStyle] = Math.max(0, Math.min(100, current + progress));
}

export type MatchEventType = "goal" | "yellow-card" | "red-card" | "injury" | "substitution" | "tactical-change" | "pass" | "carry" | "shot" | "shout" | "half-time" | "full-time";
export type MatchEvent = {
  id: string;
  minute: number;
  type: MatchEventType;
  clubId: string | null;
  playerId?: string;
  playerName?: string;
  playerOffId?: string;
  assistPlayerId?: string;
  assistPlayerName?: string;
  x?: number;
  y?: number;
  description: string;
};
export type MatchTeamStats = { shots: number; shotsOnTarget: number; possession: number; corners: number; expectedGoals: number };
export type MatchStats = { home: MatchTeamStats; away: MatchTeamStats };
export type LiveMatchAction = { id: string; minute: number; clubId: string; type: "pass" | "carry" | "shot"; playerId: string; playerName: string; targetPlayerId?: string; targetPlayerName?: string; x: number; y: number; targetX: number; targetY: number; description: string };

export function getMatchFormationPoints(formation: string, attacksRight: boolean) {
  const lanes = formation.split("-").map(Number).filter((count) => Number.isFinite(count) && count > 0);
  const points: { x: number; y: number; role: string }[] = [{ x: attacksRight ? 8 : 92, y: 32, role: "GK" }];
  lanes.forEach((count, laneIndex) => {
    const x = [25, 48, 72, 84][laneIndex] ?? 84;
    for (let index = 0; index < count; index += 1) {
      points.push({ x: attacksRight ? x : 100 - x, y: 8 + (index + 1) * (48 / (count + 1)), role: laneIndex === 0 ? "DEF" : laneIndex === lanes.length - 1 ? "FWD" : "MID" });
    }
  });
  return points;
}

export type LiveMatchShout = "Encourage" | "Praise" | "Demand more" | "Show frustration" | "Anger" | "Calm down";
export type MatchPreparationPlan = "Press their build-up" | "Break the press" | "Protect against counters";
export type MatchPreparation = { fixtureId: string; plan: MatchPreparationPlan };
export type OppositionScoutingAssignment = {
  id: string;
  fixtureId: string;
  opponentClubId: string;
  commissionedDate: string;
  availableDate: string;
  managerId: string;
  clubId: string;
  status: "In progress" | "Complete";
};
export type OppositionScoutingReport = {
  id: string;
  fixtureId: string;
  opponentClubId: string;
  managerId: string;
  clubId: string;
  commissionedDate: string;
  completedDate: string;
  opponentStyle: FootballStyle;
  opponentFormation: string;
  opponentMentality: string;
  opponentForm: ("W" | "D" | "L")[];
  opponentConfidence: number;
  opponentSampleSize: number;
  opponentPattern: string;
  opponentStrength: string;
  opponentWeakness: string;
  recommendedPlan: MatchPreparationPlan;
  opponentKeyPlayers?: { playerId: string; playerName: string; position?: Position; goals: number; assists: number }[];
  opponentObservedPlayers?: { playerId: string; playerName: string; position: Position; starts: number; currentClubId: string | null }[];
  opponentLineupSampleSize?: number;
  opponentStatsSampleSize?: number;
  opponentAveragePossession?: number;
  opponentAverageShots?: number;
  opponentAverageShotsOnTarget?: number;
};
export type MatchdaySubstitution = { minute: 45 | 60 | 75; playerOffId: string; playerOnId: string };
export type AIManagedMatchSubstitution = MatchdaySubstitution & { clubId: string; reason: "Chasing the game" | "Protecting the lead" | "Fresh legs" };
export type SecondHalfDirective = "Balanced" | "Raise the press" | "Protect the lead" | "Overload the wings" | "Keep possession";
export type MatchAttackingFocus = "Left" | "Middle" | "Right";
export type MatchdayManagementPlan = { substitutions: MatchdaySubstitution[]; secondHalfDirective: SecondHalfDirective; attackingFocus?: MatchAttackingFocus; teamTalk?: "Calm" | "Encouraging" | "Demanding" };
export type LiveMatchTacticalChanges = {
  attackingFocus?: MatchAttackingFocus;
  mentality?: "Attacking" | "Balanced" | "Cautious";
  style?: FootballStyle;
  pressingIntensity?: number;
  defensiveLine?: number;
  passingTempo?: number;
  attackingWidth?: number;
};
export type ActiveManagedMatch = {
  fixtureId: string;
  seed: number;
  minute: number;
  stoppageMinutes?: number;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  playSequence?: LiveMatchAction[];
  playHistory?: { from: number; to: number; actions: LiveMatchAction[] }[];
  stats: MatchStats;
  plan: MatchdayManagementPlan;
  executedSubstitutions: MatchdaySubstitution[];
  aiSubstitutions?: AIManagedMatchSubstitution[];
  startingPlayerIdsByClub?: Record<string, string[]>;
  playerRatings?: Record<string, number>;
  otherFixtureResults?: LockedFixtureResult[];
};

export type LockedFixtureResult = { fixtureId: string; homeGoals: number; awayGoals: number; events?: MatchEvent[] };

export function getManagedMatchDuration(match: Pick<ActiveManagedMatch, "minute" | "stoppageMinutes">) {
  const stoppageMinutes = Number.isFinite(match.stoppageMinutes) ? Math.max(0, Math.min(10, Math.floor(match.stoppageMinutes!))) : 0;
  return 90 + stoppageMinutes;
}

export function isManagedMatchComplete(match: Pick<ActiveManagedMatch, "minute" | "stoppageMinutes">) {
  return match.minute >= getManagedMatchDuration(match);
}

/** Return the saved team build-up that led to a goal, ending at its matching shot. */
export function getManagedGoalReplayActions(match: Pick<ActiveManagedMatch, "playHistory">, event: MatchEvent) {
  if (event.type !== "goal" || !event.clubId || !event.playerId) return [];
  const segment = match.playHistory?.find((item) => event.minute > item.from && event.minute <= item.to);
  if (!segment) return [];
  const actions = segment.actions.filter((action) => action.clubId === event.clubId);
  let shotIndex = -1;
  for (let index = actions.length - 1; index >= 0; index -= 1) {
    if (actions[index].type === "shot" && actions[index].playerId === event.playerId) {
      shotIndex = index;
      break;
    }
  }
  if (shotIndex < 0) return [];
  let previousShotIndex = -1;
  for (let index = shotIndex - 1; index >= 0; index -= 1) {
    if (actions[index].type === "shot") {
      previousShotIndex = index;
      break;
    }
  }
  return actions.slice(Math.max(previousShotIndex + 1, shotIndex - 4), shotIndex + 1);
}

export function formatMatchMinute(minute: number) {
  return minute > 90 ? `90+${minute - 90}â€²` : `${minute}â€²`;
}

export type Fixture = {
  id: string;
  season: number;
  round: number;
  competition?: "league" | "national-cup" | "continental-cup";
  competitionName?: string;
  competitionRound?: number;
  leagueId?: string;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number | null;
  awayGoals: number | null;
  date: string;
  homePenalties?: number;
  awayPenalties?: number;
  winnerClubId?: string;
  events?: MatchEvent[];
  stats?: MatchStats;
  /** Player identities who took part for each side; retained for cup-season records. */
  homePlayerIds?: string[];
  awayPlayerIds?: string[];
  /** Starting XIs at kickoff, kept to give later opposition reports dated personnel evidence. */
  homeStartingPlayerIds?: string[];
  awayStartingPlayerIds?: string[];
};

export type DomesticCupPlayerStat = {
  season: number;
  competition: string;
  country: string;
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  position: Position;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  performanceScore: number;
};
export type DomesticCupAward = DomesticCupPlayerStat & {
  id: string;
  award: Extract<SeasonAwardName, `National Cup ${string}`>;
};

export type DomesticCupSeason = {
  season: number;
  country: string;
  name: string;
  scheduleStartDate?: string;
  round: number;
  totalRounds: number;
  byeClubIds: string[];
  complete: boolean;
  cancelled?: boolean;
  winnerClubId?: string;
  runnerUpClubId?: string;
  final?: { homeClubId: string; awayClubId: string; homeGoals: number; awayGoals: number; homePenalties?: number; awayPenalties?: number; date: string };
  /** Full tie ledger, retained after rollover for every club in the competition. */
  matches?: Fixture[];
  playerStats?: DomesticCupPlayerStat[];
  awards?: DomesticCupAward[];
};

export type ContinentalCompetitionSeason = {
  season: number;
  continent: WorldContinent;
  scope?: "continental" | "league-cup" | "lower-league-cup";
  country?: string;
  name: string;
  round: number;
  totalRounds: 5;
  entrants: { clubId: string; clubName: string; country: string; leagueId: string; leaguePosition: number | null; qualificationRoute: "League champion" | "League position" | "Club coefficient"; qualificationSlot: number; seed: number }[];
  complete: boolean;
  winnerClubId?: string;
  runnerUpClubId?: string;
  final?: { homeClubId: string; awayClubId: string; homeGoals: number; awayGoals: number; homePenalties?: number; awayPenalties?: number; date: string };
  matches?: Fixture[];
  playerStats?: DomesticCupPlayerStat[];
  awards?: ContinentalCupAward[];
};

export type InternationalWindowName = "September" | "October" | "November" | "March";
export type InternationalCompetition = "Confederation Nations League" | "Confederation Nations League Finals" | "International friendly";
export type InternationalCompetitionStage = "Group" | "Semi-final" | "Final" | "Third-place";
export type InternationalFixture = {
  id: string;
  season: number;
  window: InternationalWindowName;
  date: string;
  confederation: string;
  competition: InternationalCompetition;
  competitionStage?: InternationalCompetitionStage;
  competitionGroup?: string;
  competitionRound?: number;
  homeCountry: string;
  awayCountry: string;
  played: boolean;
  homeGoals: number | null;
  awayGoals: number | null;
  homeScorerIds?: string[];
  awayScorerIds?: string[];
  homePenalties?: number;
  awayPenalties?: number;
  winnerCountry?: string;
};
export type InternationalCallup = { country: string; players: Player[] };
export type InternationalStanding = { country: string; played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; goalDifference: number; points: number };
export type InternationalGroupTable = { confederation: string; group: string; standings: InternationalStanding[] };

export type FinanceEntry = { date: string; label: string; amount: number };
export type NewsItem = { id: string; date: string; headline: string; body: string; type: "match" | "club" | "transfer" | "stadium" | "press" | "award"; urgent?: boolean; editorial?: "rumour"; source?: string; reliability?: number; inboxCategory?: ManagerInboxCategory; inboxRoute?: ManagerInboxRoute; inboxPriority?: ManagerInboxPriority; relatedPlayerIds?: string[]; relatedClubIds?: string[] };
export type ManagerInboxRoute = "overview" | "newsroom" | "tactics" | "fixtures" | "transfers" | "finance" | "academy" | "commercial" | "people" | "stadium" | "squad" | "manager-career" | "ownership" | "calendar";
export type ManagerInboxCategory = "Club news" | "Match analysis" | "Press conference" | "Transfer offer" | "Contracts" | "Scouting" | "Commercial" | "Training" | "Player welfare" | "Boardroom";
export type ManagerInboxPriority = "Urgent" | "Action needed" | "Update";
export type ManagerInboxMessage = {
  id: string;
  date: string;
  category: ManagerInboxCategory;
  subject: string;
  body: string;
  priority: ManagerInboxPriority;
  route: ManagerInboxRoute;
  read: boolean;
  choices?: { id: string; label: string }[];
  references?: { kind: "player" | "club"; id: string; label: string }[];
};
export type ClubTransferBid = { id: string; playerId: string; bidderClubId: string; fee: number; date: string; expiresDate: string; season: number; round: number; status: "Pending" | "Accepted" | "Rejected" | "Expired" };
export type PressConferenceChoice = "Back the players" | "Keep expectations measured" | "Demand a response";
export type ContinentalCupAward = DomesticCupPlayerStat & {
  id: string;
  award: Extract<SeasonAwardName, `Continental Cup ${string}` | `League Cup ${string}` | `Lower League Cup ${string}`>;
};

export type SeasonAwardName = "World Player of the Year" | "Player of the Season" | "Top Scorer" | "Golden Boot" | "Young Player of the Season" | "Goalkeeper of the Season" | "National Cup Golden Boot" | "National Cup Player of the Tournament" | "National Cup Goalkeeper of the Tournament" | "League Cup Golden Boot" | "League Cup Player of the Tournament" | "League Cup Goalkeeper of the Tournament" | "Lower League Cup Golden Boot" | "Lower League Cup Player of the Tournament" | "Lower League Cup Goalkeeper of the Tournament" | "Continental Cup Golden Boot" | "Continental Cup Player of the Tournament" | "Continental Cup Goalkeeper of the Tournament";
export type SeasonAward = { id: string; season: number; award: SeasonAwardName; leagueId: string; leagueName: string; playerId: string; playerName: string; clubId: string; clubName: string; appearances: number; goals: number; assists: number; cleanSheets: number; performanceScore: number };
export type TransferRumour = { id: string; date: string; headline: string; body: string; type: "transfer"; source: string; reliability: number; playerId: string; fromClubId: string; toClubId: string };
export type ManagerLeave = { startDate: string; endDate: string; days: number; status: "active" | "completed" | "interrupted"; message: string };
export type MatchReport = { fixtureId: string; result: string; headline: string; notes: string[] };
export type ManagerCareerSeason = {
  season: number;
  leagueId: LeagueId;
  leagueName: string;
  position: number;
  clubCount: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  champion: boolean;
  promoted: boolean;
  relegated: boolean;
  recordTracked: boolean;
};
export type ManagerContract = {
  clubId: string;
  weeklyWage: number;
  startSeason: number;
  endSeason: number;
  targetPosition: number;
};
export type ManagerCareerAppointment = {
  id: string;
  clubId: string;
  clubName: string;
  city: string;
  country: string;
  leagueId: LeagueId;
  startSeason: number;
  startRound: number;
  endSeason: number | null;
  endRound: number | null;
  endReason: "Dismissed" | "Moved" | "Contract Expired" | "Historical" | null;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  contract?: ManagerContract;
  seasons: ManagerCareerSeason[];
};
export type TransferRecord = { id: string; season: number; playerId: string; playerName: string; fromClubId: string | null; fromClubName: string; toClubId: string; toClubName: string; fee: number; upfrontFee?: number; deferredFee?: number; installments?: number; date: string };
export type TransferInstallmentPlan = { id: string; playerId: string; playerName: string; buyerClubId: string; sellerClubId: string; installmentAmount: number; finalInstallmentAmount: number; installmentsRemaining: number; nextDueDate: string };
export type ClubArchiveLeader = { playerId: string; playerName: string; appearances: number; goals: number; assists: number; cleanSheets: number };
export type ClubArchiveSeason = { season: number; club: string; clubId?: string; leagueId?: LeagueId; leagueName?: string; position: number; points: number; wins: number; draws?: number; losses?: number; played?: number; goalsFor?: number; goalsAgainst?: number; promoted?: boolean; relegated?: boolean };
export type ClubArchiveCupHonour = { season: number; competition: string; scope?: "National" | "Continental"; result: "Winner" | "Runner-up"; opponent: string; opponentClubId?: string; score: string; penalties?: string };
/** Match tuple: round, home club index, away club index, home goals, away goals. Club indexes address the archived final table. */
export type LeagueSeasonResult = [number, number, number, number, number];
export type LeagueSeasonArchive = { season: number; leagueId: LeagueId; leagueName: string; country: string; table: ClubArchiveSeason[]; results?: LeagueSeasonResult[]; playerStats?: HistoricalPlayerSeasonStat[]; playerMatchStats?: HistoricalPlayerMatchStat[]; playerAwards?: HistoricalPlayerAward[]; records?: LeagueSeasonRecordBook; promotedClubIds: string[]; relegatedClubIds: string[]; relegationRoutes?: { clubId: string; leagueId: LeagueId }[]; playoffWinnerClubId?: string; playoffResults?: HistoricalPlayoffResult[]; preCareer?: boolean };
export type PlayerLoan = {
  id: string;
  playerId: string;
  playerName: string;
  parentClubId: string;
  parentClubName: string;
  loanClubId: string;
  loanClubName: string;
  startSeason: number;
  startRound: number;
  endSeason: number;
  endRound: number;
  loanFee: number;
  wageContributionPercent: number;
  status: "Active" | "Completed" | "Recalled" | "Returned" | "Released";
  startAppearances?: number;
  startGoals?: number;
  appearances?: number;
  goals?: number;
  returnSeason?: number;
  returnReason?: string;
};
export type PlayerLoanOffer = { loanClubId: string; loanFee: number; wageContributionPercent: number; durationRounds: number };
export type PlayerLoanNegotiation = { career: Career; status: "accepted" | "countered" | "rejected"; message: string; counterOffer?: PlayerLoanOffer };
export type CareerTimelineOrigin = { careerId: string; saveName: string; season: number; round: number; date: string };

export type Career = {
  schemaVersion?: number;
  id: string;
  saveName?: string | null;
  timelineOrigin?: CareerTimelineOrigin | null;
  timelineDepth?: number;
  /** Compact deterministic seed for the 30 completed seasons before a new career. */
  preCareerHistorySeed?: PreCareerHistorySeed;
  manager: string;
  clubId: string;
  season: number;
  round: number;
  calendarDate?: string;
  managerLeave?: ManagerLeave | null;
  clubs: Club[];
  players: Player[];
  fixtures: Fixture[];
  domesticCup?: DomesticCupSeason;
  domesticCupFixtures?: Fixture[];
  domesticCupHistory?: DomesticCupSeason[];
  continentalCompetitions?: ContinentalCompetitionSeason[];
  continentalFixtures?: Fixture[];
  continentalHistory?: ContinentalCompetitionSeason[];
  activeMatch?: ActiveManagedMatch | null;
  matchArchive?: Fixture[];
  internationalFixtures?: InternationalFixture[];
  internationalArchive?: InternationalFixture[];
  matchPreparation?: MatchPreparation;
  setPiecePlan?: SetPiecePlan;
  /** Per-player tactical instructions chosen for the managed club's XI. */
  individualInstructions?: Record<string, PlayerTacticalInstructionPlan>;
  /** Named tactical systems keep a formation, XI, roles, instructions and dead-ball plan together. */
  tacticalSystems?: TacticalSystem[];
  activeTacticalSystemId?: string | null;
  playerRelationships?: PlayerRelationship[];
  managerPromises?: ManagerPromise[];
  relationshipMemory?: RelationshipMemoryEvent[];
  relationshipMemorySequence?: number;
  awardHistory?: SeasonAward[];
  managerHistory?: AIManagerChange[];
  managerCareerHistory?: ManagerCareerAppointment[];
  managerContract?: ManagerContract | null;
  ownershipCareer?: OwnershipCareer | null;
  pendingJobInterview?: ManagerJobInterview | null;
  transferHistory?: TransferRecord[];
  /** Full, permanent final tables for every active domestic division each season. */
  leagueHistory?: LeagueSeasonArchive[];
  /** Compact active-tier map and annual results for leagues simulated outside this save's playable country. */
  worldLeagueOverrides?: Record<string, string>;
  worldLeagueHistory?: BackgroundWorldLeagueSeasonSummary[];
  transferInstallments?: TransferInstallmentPlan[];
  winterTransferSeasons?: number[];
  playerLoans?: PlayerLoan[];
  formation: string;
  mentality: string;
  style: string;
  lineup: string[];
  finance: FinanceEntry[];
  news: NewsItem[];
  history: ClubArchiveSeason[];
  managerReputation: number;
  unemployed: boolean;
  lastReport: MatchReport | null;
  kit: { home: string; away: string; third: string; trim: string };
  kitDesignDetails?: KitDesignCollection;
  pressure?: number;
  pressPressure?: number;
  winlessRun?: number;
  tacticalFamiliarity?: number;
  pressingIntensity?: number;
  defensiveLine?: number;
  passingTempo?: number;
  attackingWidth?: number;
  matchMode?: "Instant result" | "Highlights" | "Full management";
  teamTalk?: "Calm" | "Encouraging" | "Demanding";
  kitDesignReady?: boolean;
  kitPatterns?: { home: KitPattern; away: KitPattern; third: KitPattern };
  playerPositions?: Record<string, { x: number; y: number }>;
  recruitmentPitches?: Record<string, number>;
  kitCollectionSeason?: number;
  scoutingReports?: ScoutingReport[];
  scoutingAssignments?: ScoutingAssignment[];
  areaScoutingAssignments?: AreaScoutingAssignment[];
  scoutingShortlistPlayerIds?: string[];
  oppositionScoutingAssignments?: OppositionScoutingAssignment[];
  oppositionScoutingReports?: OppositionScoutingReport[];
  playerTrials?: PlayerTrial[];
  staffChanges?: Record<string, string | null>;
  inboxReadIds?: string[];
  pressConferenceResponses?: Record<string, PressConferenceChoice>;
  incomingTransferOffers?: ClubTransferBid[];
  retiredPlayerIds?: string[];
};


const STADIUM_IDENTITIES: { name: string; architecture: StadiumArchitecture; roof: Roof; tiers: StandTiers; corners: CornerStands }[] = [
  { name: "Harbourlight Park", architecture: "Dockside steel", roof: "Retractable roof", tiers: { north: 3, east: 2, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: false, southEast: true } },
  { name: "The Old Clock Ground", architecture: "Clocktower brick", roof: "Continuous bowl", tiers: { north: 2, east: 3, south: 2, west: 3 }, corners: { northWest: true, northEast: false, southWest: true, southEast: true } },
  { name: "Foundry End", architecture: "Foundry arches", roof: "Cantilever", tiers: { north: 2, east: 2, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: false } },
  { name: "The Glassbank", architecture: "Riverside glass", roof: "Flat canopy", tiers: { north: 2, east: 2, south: 2, west: 3 }, corners: { northWest: false, northEast: true, southWest: true, southEast: false } },
  { name: "Highfield Terrace", architecture: "Hilltop terraces", roof: "Open sky", tiers: { north: 1, east: 2, south: 1, west: 2 }, corners: { northWest: true, northEast: false, southWest: false, southEast: true } },
  { name: "Railway Crescent", architecture: "Railway truss", roof: "Cantilever", tiers: { north: 2, east: 1, south: 2, west: 2 }, corners: { northWest: false, northEast: true, southWest: true, southEast: true } },
  { name: "Bracken Bowl", architecture: "Garden bowl", roof: "Continuous bowl", tiers: { north: 1, east: 1, south: 2, west: 1 }, corners: { northWest: true, northEast: false, southWest: false, southEast: false } },
  { name: "The Civic Stand", architecture: "Civic colonnade", roof: "Flat canopy", tiers: { north: 1, east: 2, south: 1, west: 1 }, corners: { northWest: false, northEast: true, southWest: false, southEast: true } },
  { name: "Manchester Crescent Ground", architecture: "Clocktower brick", roof: "Continuous bowl", tiers: { north: 3, east: 2, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true } },
  { name: "Birmingham Crown Ground", architecture: "Foundry arches", roof: "Cantilever", tiers: { north: 2, east: 2, south: 2, west: 2 }, corners: { northWest: true, northEast: false, southWest: true, southEast: true } },
  { name: "Beacon Lane", architecture: "Beacon tower", roof: "Cantilever", tiers: { north: 1, east: 1, south: 1, west: 1 }, corners: { northWest: true, northEast: false, southWest: true, southEast: false } },
  { name: "London Docklands Arena", architecture: "Southbank lattice", roof: "Retractable roof", tiers: { north: 1, east: 1, south: 1, west: 1 }, corners: { northWest: false, northEast: true, southWest: false, southEast: true } },
];

const NATIONALITIES = WORLD_PLAYER_COUNTRIES;
const NATIONALITY_CONTINENT = new Map(WORLD_COUNTRIES.map(({ country, continent }) => [country, continent]));
const NATIONALITY_BIRTHPLACES: Record<string, string[]> = {
  English: ["Sunderland", "Reading", "Stoke-on-Trent", "York", "Northampton", "Blackpool", "Plymouth", "Huddersfield", "Manchester", "Birmingham", "Wickford", "London"], Scottish: ["Inverhaven", "Dunross", "Braemar", "Aberloch"], Welsh: ["Brynford", "Llanmere", "Cwmhaven", "Porthwick"], Irish: ["Ardmore", "Kilross", "Dunloe", "Rathwick"],
  French: ["Clairmont", "Douvray", "Montfleur", "Valeroux"], Spanish: ["Almaraz", "Estrella", "Monteluz", "Puerto Real"], German: ["Altenburg", "Dornheim", "Lindenau", "Waldheim"], Dutch: ["Aarden", "Dijkhaven", "Havenwijk", "Veldrecht"],
  Italian: ["Bellacqua", "Fontesole", "Portovivo", "San Celso"], Portuguese: ["Alvorada", "Costa Nova", "Porteluz", "Vale do Sol"], Swedish: ["Alvesta", "Bjorvik", "Hammarby Strand", "Vallvik"], Danish: ["Aalholm", "Egeborg", "Lindholm", "Sonderby"], Belgian: ["Beaufort", "Clairval", "Montclair", "Westerloo"], Norwegian: ["Austvik", "Fjellhamn", "Nordhavn", "Vestfjord"], Polish: ["Czarnow", "Dabrowa", "Nowa Rzeka", "Sokolow"],
};
const WORLD_BIRTHPLACES = new Map<string, string[]>();
for (const seed of [...WORLD_CLUB_SEEDS, ...ENGLISH_CLUB_SEEDS.map((club) => ({ ...club, country: "England" }))]) {
  const places = WORLD_BIRTHPLACES.get(seed.country) ?? [];
  if (!places.includes(seed.city)) places.push(seed.city);
  WORLD_BIRTHPLACES.set(seed.country, places);
}
const FORMATIONS: Record<string, Position[]> = {
  "4-4-2": ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD"],
  "4-3-3": ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "FWD", "FWD", "FWD"],
  "4-2-3-1": ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD"],
  "3-5-2": ["GK", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD", "FWD"],
  "4-1-4-1": ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD"],
  "3-4-3": ["GK", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD", "FWD"],
  "5-3-2": ["GK", "DEF", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "FWD", "FWD"],
  "4-5-1": ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD"],
};

export function createMatchRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomFrom(seed: number) {
  return createMatchRandom(seed);
}

function stableSeed(value: string) {
  return [...value].reduce((seed, character) => Math.imul(seed ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
}

const COACHING_MENTOR_ROLES: StaffRole[] = ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Goalkeeping Coach", "Academy Director"];

function isCoachingMentor(person: StaffMember) {
  return COACHING_MENTOR_ROLES.includes(person.role);
}

function chooseStaffMentor(staff: StaffMember[], apprenticeRole: StaffRole, excludeId?: string) {
  const candidates = staff.filter((person) => person.id !== excludeId && isCoachingMentor(person)
    && (staff.filter((mentee) => mentee.mentorStaffId === person.id).length < 2));
  return candidates.sort((first, second) => {
    const roleScore = (person: StaffMember) => person.role === apprenticeRole ? 18
      : person.role === "First-Team Manager" ? 14
        : person.role === "Assistant Manager" ? 12
          : person.role === "First-Team Coach" ? 10 : 5;
    return roleScore(second) - roleScore(first) || second.ability - first.ability || second.experience - first.experience || first.id.localeCompare(second.id);
  })[0];
}

function advanceStaffMentorship(career: Career) {
  for (const club of career.clubs) {
    const staff = club.staff ?? [];
    for (const apprentice of staff) {
      if (!apprentice.mentorStaffId) continue;
      const mentor = staff.find((person) => person.id === apprentice.mentorStaffId && person.id !== apprentice.id && isCoachingMentor(person));
      if (!mentor) continue;
      const priorProgress = Math.max(0, Math.min(99, apprentice.mentorshipProgress ?? 0));
      const progress = priorProgress + 18 + Math.floor(mentor.ability / 25);
      const completedCycle = progress >= 100;
      apprentice.mentorshipProgress = completedCycle ? progress - 100 : progress;
      apprentice.experience = Math.min(50, apprentice.experience + 1);
      if (completedCycle) {
        const developmentRoll = stableSeed(`${career.id}:${career.season}:coaching-mentorship:${apprentice.id}`) % 100;
        if (mentor.ability >= apprentice.ability + 5 && developmentRoll < 78) apprentice.ability = Math.min(95, apprentice.ability + 1);
        apprentice.wage = Math.max(apprentice.wage, Math.round((250 + apprentice.ability * 12 + club.reputation * 4) / 50) * 50);
        const idea = apprentice.mentorshipIdea && FOOTBALL_STYLES.includes(apprentice.mentorshipIdea as FootballStyle)
          ? apprentice.mentorshipIdea as FootballStyle
          : club.aiTactics?.style ?? club.dna?.tacticalIdentity;
        if (idea && club.dna) club.dna.styleAdaptation[idea] = Math.min(100, (club.dna.styleAdaptation[idea] ?? 0) + 3);
        if (club.id === career.clubId) {
          career.news.unshift({
            id: `staff-mentorship-${career.season}-${apprentice.id}`,
            date: "01 Jul",
            headline: `${apprentice.name}'s coaching apprenticeship advances`,
            body: `${apprentice.name} completes a development phase under ${mentor.name}. Their experience and ${idea ?? "football"} ideas are influencing the club's coaching staff.`,
            type: "club",
          });
        }
      }
      apprentice.mentorshipStartedSeason ??= Math.max(1, career.season - 1);
    }
  }
}

const BADGE_ACCENTS = ["#d9b86c", "#e8e6d4", "#75bdb0", "#c47b55", "#8ea1c2", "#d88caa", "#c9d26c", "#8bbaa0", "#d1a1cf", "#dfd0a5"];
export const STADIUM_SITE_SETTINGS: StadiumSiteSetting[] = ["Dense terraces", "Railway quarter", "Waterside quay", "Industrial fringe", "Parkland", "Hillside green", "Suburban campus", "Market streets", "Harbour edge", "Riverside mills"];

const WORLD_BADGE_CLUB_IDS = [...new Set([...CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map((club) => club.short))].sort((first, second) => first < second ? -1 : first > second ? 1 : 0);
const WORLD_BADGE_CLUB_INDEX = new Map(WORLD_BADGE_CLUB_IDS.map((clubId, index) => [clubId, index]));
const BADGE_DESIGN_COUNT = CLUB_BADGE_SHAPES.length * CLUB_BADGE_FIELDS.length * CLUB_BADGE_EMBLEMS.length * BADGE_ACCENTS.length;
const USED_BADGE_DESIGN_INDICES = new Set(WORLD_BADGE_CLUB_IDS.map((_, index) => index));
const GENERATED_BADGE_DESIGN_INDICES = new Map<string, number>();

function clubBadgeDesignIndex(clubId: string) {
  const catalogueIndex = WORLD_BADGE_CLUB_INDEX.get(clubId);
  if (catalogueIndex !== undefined) return catalogueIndex;
  const assigned = GENERATED_BADGE_DESIGN_INDICES.get(clubId);
  if (assigned !== undefined) return assigned;
  let index = stableSeed(`${clubId}:club-identity:unique-design`) % BADGE_DESIGN_COUNT;
  let searched = 0;
  while (USED_BADGE_DESIGN_INDICES.has(index) && searched < BADGE_DESIGN_COUNT) {
    index = (index + 1) % BADGE_DESIGN_COUNT;
    searched += 1;
  }
  USED_BADGE_DESIGN_INDICES.add(index);
  GENERATED_BADGE_DESIGN_INDICES.set(clubId, index);
  return index;
}

function createClubBadge(clubId: string, colors: [string, string], foundingYear: number): ClubBadge {
  const catalogueIndex = clubBadgeDesignIndex(clubId);
  const shapeIndex = catalogueIndex % CLUB_BADGE_SHAPES.length;
  const fieldIndex = Math.floor(catalogueIndex / CLUB_BADGE_SHAPES.length) % CLUB_BADGE_FIELDS.length;
  const emblemIndex = Math.floor(catalogueIndex / (CLUB_BADGE_SHAPES.length * CLUB_BADGE_FIELDS.length)) % CLUB_BADGE_EMBLEMS.length;
  const accentIndex = Math.floor(catalogueIndex / (CLUB_BADGE_SHAPES.length * CLUB_BADGE_FIELDS.length * CLUB_BADGE_EMBLEMS.length)) % BADGE_ACCENTS.length;
  return {
    shape: CLUB_BADGE_SHAPES[shapeIndex],
    field: CLUB_BADGE_FIELDS[fieldIndex],
    emblem: CLUB_BADGE_EMBLEMS[emblemIndex],
    accent: BADGE_ACCENTS[accentIndex],
    colors: [colors[0], colors[1]],
    foundingYear,
  };
}

function createPreviousSeededClubBadge(clubId: string, colors: [string, string], foundingYear: number): ClubBadge {
  const choose = <T,>(values: T[], part: string) => values[stableSeed(`${clubId}:club-identity:${part}`) % values.length];
  return {
    shape: choose(CLUB_BADGE_SHAPES, "silhouette"),
    field: choose(CLUB_BADGE_FIELDS, "heraldry"),
    emblem: choose(CLUB_BADGE_EMBLEMS, "symbol"),
    accent: choose(BADGE_ACCENTS, "accent"),
    colors: [colors[0], colors[1]],
    foundingYear,
  };
}

function matchesClubBadgeDesign(first: ClubBadge, second: ClubBadge) {
  return first.shape === second.shape && first.field === second.field && first.emblem === second.emblem && first.accent === second.accent
    && first.foundingYear === second.foundingYear && first.colors[0] === second.colors[0] && first.colors[1] === second.colors[1];
}

export function getClubBadgeDesign(clubId: string, colors: [string, string], foundingYear = 1870 + stableSeed(clubId) % 88) {
  return createClubBadge(clubId, colors, foundingYear);
}

export function getStadiumSiteSetting(clubId: string, city: string, region: string, country = "England"): StadiumSiteSetting {
  const seed = stableSeed(`${clubId}:${city}:${region}:${country}:stadium-site`);
  const place = `${city} ${region}`.toLowerCase();
  if (/harbour|harbor|coast|dock|sound|bay|port|estuary|mariner|tide/.test(place)) {
    return (["Waterside quay", "Harbour edge", "Riverside mills", "Dense terraces", "Railway quarter"] as StadiumSiteSetting[])[seed % 5];
  }
  if (/rail|junction|station|exchange/.test(place)) return seed % 2 ? "Railway quarter" : "Market streets";
  return STADIUM_SITE_SETTINGS[seed % STADIUM_SITE_SETTINGS.length];
}

const PLAYER_PERSONALITIES: PlayerPersonality[] = ["Professional", "Ambitious", "Team-first", "Reserved", "Fiery", "Natural leader"];

function personalityForPlayer(id: string): PlayerPersonality {
  return PLAYER_PERSONALITIES[stableSeed(`${id}:personality`) % PLAYER_PERSONALITIES.length];
}

function leadershipForPlayer(id: string, age: number, personality = personalityForPlayer(id)) {
  const traitBonus = personality === "Natural leader" ? 18 : personality === "Professional" || personality === "Team-first" ? 8 : 0;
  return Math.max(18, Math.min(98, 34 + Math.max(0, age - 16) * 0.8 + stableSeed(`${id}:leadership`) % 26 + traitBonus));
}

function professionalismForPlayer(id: string, personality = personalityForPlayer(id)) {
  const traitBase = personality === "Professional" ? 82
    : personality === "Team-first" ? 75
      : personality === "Natural leader" ? 72
        : personality === "Ambitious" ? 68
          : personality === "Reserved" ? 63
            : 54;
  return Math.max(38, Math.min(96, traitBase + stableSeed(`${id}:professionalism`) % 25 - 12));
}

function defaultTrainingCulture(clubId: string, reputation: number): ClubTrainingCulture {
  const signal = stableSeed(`${clubId}:training-culture`) % 7;
  if (reputation >= 82 || reputation >= 72 && signal < 2) return "High-performance";
  if (signal === 0 || reputation < 24 && signal < 4) return "Recovery-first";
  return "Balanced week";
}

function emptyPlayerStats(): PlayerStats {
  return { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, minutes: 0 };
}

function profileAttributes(id: string, overall: number, position: Position, growth: PlayerAttributeMap = {}): PlayerAttributes {
  const random = randomFrom(stableSeed(id));
  const rating = (bias: number) => Math.max(5, Math.min(99, Math.round(overall + bias + Math.floor(random() * 19) - 9)));
  const attacking = position === "FWD" ? 10 : position === "MID" ? 2 : position === "DEF" ? -10 : -22;
  const defending = position === "DEF" ? 11 : position === "GK" ? 5 : position === "MID" ? 0 : -13;
  const keeper = position === "GK" ? 30 : -27;
  const attributes: PlayerAttributes = { pace: rating(position === "FWD" ? 5 : position === "DEF" ? 0 : -2), shooting: rating(attacking), passing: rating(position === "MID" ? 8 : position === "DEF" ? -3 : 0), dribbling: rating(position === "FWD" ? 7 : position === "MID" ? 5 : -4), defending: rating(defending), physical: rating(position === "DEF" ? 5 : position === "MID" ? 1 : -1), vision: rating(position === "MID" ? 9 : position === "FWD" ? 1 : -4), crossing: rating(position === "MID" || position === "DEF" ? 4 : -3), finishing: rating(attacking + 2), tackling: rating(defending + 2), strength: rating(position === "DEF" ? 8 : position === "FWD" ? 3 : 0), stamina: rating(position === "MID" ? 6 : 1), reactions: rating(keeper + (position === "FWD" ? 2 : 0)), handling: rating(keeper + 3), positioning: rating(position === "GK" ? 19 : position === "DEF" ? 7 : position === "FWD" ? 5 : 0), composure: rating(position === "MID" ? 4 : 1) };
  for (const key of Object.keys(attributes) as PlayerAttributeKey[]) {
    attributes[key] = Math.min(99, attributes[key] + Math.max(0, Math.floor(growth[key] ?? 0)));
  }
  return attributes;
}

function addPlayerProfile(player: Player, season = 1) {
  const seed = stableSeed(player.id);
  const gameYear = 2026 + season - 1;
  const month = 1 + seed % 6;
  const day = 1 + Math.floor(seed / 7) % 27;
  const nationality = player.nationality ?? "English";
  const places = NATIONALITY_BIRTHPLACES[nationality] ?? WORLD_BIRTHPLACES.get(nationality) ?? NATIONALITY_BIRTHPLACES.English;
  player.dateOfBirth ??= `${String(gameYear - player.age).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  player.birthPlace ??= places[Math.floor(seed / 13) % places.length];
  player.careerStats ??= emptyPlayerStats();
  player.seasonStats ??= emptyPlayerStats();
  player.attributeGrowth ??= {};
  player.attributeTrainingProgress ??= {};
  player.attributes ??= profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
  const currentClub = CLUB_SEED_BY_SHORT.get(player.clubId ?? "") ?? WORLD_CLUB_SEED_BY_SHORT.get(player.clubId ?? "");
  if (!player.clubHistory) {
    const clubName = player.clubId === null || player.id.startsWith("free-") || player.id.startsWith("scout-") ? "Unattached" : currentClub?.name ?? `${player.clubId} Academy`;
    player.clubHistory = player.clubId && !player.id.startsWith("free-") && !player.id.startsWith("scout-") ? [{ clubId: player.clubId, clubName, country: player.country ?? currentClub?.country ?? "England", fromSeason: season, toSeason: null, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 }] : [];
  }
  if (!player.academyHistory) player.academyHistory = player.age < 21 && player.clubId && !player.id.startsWith("scout-") ? [{ season, age: player.age, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), academyLevel: player.age < 16 ? 1 : 2 }] : [];
  return player;
}

function makeClubStory(seed: (typeof CLUB_SEEDS)[number], index: number) {
  const nicknames = ["the Ironworks", "the Mariners", "the Lanterns", "the Foundry", "the Rovers", "the Ravens", "the Robins", "the Vale", "the Dockers", "the Borough", "the Railwaymen", "the Comets", "the Oaks", "the Harriers", "the Phoenix", "the Pilots"];
  const origin = seed.region.includes("Coast") || seed.region.includes("Harbour") ? "dock workers and shipwrights" : seed.region.includes("Midland") ? "foundry hands and railway families" : seed.region.includes("Yorkshire") || seed.region.includes("North") ? "mill workers and neighbourhood teams" : seed.region.includes("Anglia") || seed.region.includes("East") ? "market traders and village sides" : "local tradespeople and community clubs";
  const foundingYear = 1870 + stableSeed(seed.short) % 88;
  const expansionYear = Math.min(2000, foundingYear + 24 + index % 24);
  const modernYear = Math.min(2025, expansionYear + 12 + (index * 7) % 17);
  const nickname = nicknames[(stableSeed(seed.short) + index) % nicknames.length];
  const companyTypes = ["Renewables", "Freight & Rail", "Mutual", "Digital Works", "Marine Group", "Engineering", "Building Society", "Foods", "Motors", "Telecom", "Steel & Fabrication", "Community Bank"];
  const sponsor = `${seed.city} ${companyTypes[(index * 5 + stableSeed(seed.city)) % companyTypes.length]}`;
  const heritage = `${seed.region} football has always been shaped by close-knit grounds and local pride.`;
  const fallenGiant = seed.short === "MCA" || seed.short === "RCB";
  const bio = fallenGiant
    ? `${seed.name} were formed in ${foundingYear} around ${seed.city}. For generations the club was a fixture in the top division, filling a ground built for bigger nights. Relegation and financial strain brought the old stand's crowds down, but the town still sees a return to the top as part of its story. ${heritage} Today ${sponsor} backs the rebuild.`
    : `${seed.name} were formed in ${foundingYear} by ${origin} around ${seed.city}. The club's ${nickname.toLowerCase()} identity grew alongside the town's working life, and generations of families have made the ground a meeting place on matchday. ${heritage} Today the club remains locally rooted while ${sponsor} backs its next chapter.`;
  const history: ClubHistoryMoment[] = [
    { year: foundingYear, title: "A club takes shape", detail: `${seed.name} begin as a community side for ${seed.city} and its surrounding neighbourhoods.` },
    { year: expansionYear, title: "The town gets behind the side", detail: `A new stand and a growing local following establish ${seed.name} as one of the area's best-known institutions.` },
    { year: modernYear, title: "A modern chapter", detail: `The club refreshes its ground and academy, carrying ${seed.region} traditions into a new generation.` },
  ];
  if (fallenGiant) {
    history.splice(2, 0,
      { year: Math.max(foundingYear + 20, modernYear - 28), title: "A giant of the old division", detail: `${seed.name} win promotion to the top flight and expand the ground to hold more than 18,000 supporters.` },
      { year: Math.max(foundingYear + 24, modernYear - 12), title: "The long fall", detail: `A financial squeeze and successive relegations leave the club playing far below the level its stadium was built for.` },
    );
  }
  return { foundingYear, nickname, sponsor, bio, history };
}

function nearbyRivals(seed: { short: string; region: string }, seeds: readonly { short: string; region: string }[] = CLUB_SEEDS) {
  const regionalMatches = seeds.filter((club) => club.short !== seed.short && club.region === seed.region);
  const broadRegion = seed.region.includes("North") || seed.region.includes("Yorkshire") || seed.region.includes("West Midlands") ? "North" : "South";
  const nearby = regionalMatches.length >= 2 ? regionalMatches : [
    ...regionalMatches,
    ...seeds.filter((club) => club.short !== seed.short && (club.region.includes("North") || club.region.includes("Yorkshire") || club.region.includes("West Midlands") ? "North" : "South") === broadRegion),
  ];
  return [...new Set(nearby.map((club) => club.short))].slice(0, 2);
}

function refreshPlayerProfile(player: Player, season: number) {
  delete player.dateOfBirth;
  delete player.attributes;
  if (player.clubHistory?.length) player.clubHistory = player.clubHistory.map((record) => record.toSeason === null ? { ...record, squadLevel: player.squadLevel ?? squadLevelForAge(player.age) } : record);
  if (player.academyHistory?.length && player.age < 21) player.academyHistory[player.academyHistory.length - 1] = { season, age: player.age, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), academyLevel: player.age < 16 ? 1 : 2 };
  addPlayerProfile(player, season);
  if (player.age < 21 && player.clubId && !player.id.startsWith("scout-") && !player.academyHistory?.length) player.academyHistory = [{ season, age: player.age, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), academyLevel: player.age < 16 ? 1 : 2 }];
  return player;
}

function domesticNationalityShare(country: string, tier: number, reputation: number) {
  const lowerTierShare = country === "England" ? 0.68 : 0.75;
  const tierAdjustment = Math.min(0.15, Math.max(0, tier - 1) * 0.025);
  const reputationAdjustment = Math.min(0.1, Math.max(0, reputation - 68) * 0.003);
  return Math.max(0.58, Math.min(0.9, lowerTierShare + tierAdjustment - reputationAdjustment));
}

function generatedNationality(country: string | undefined, random: () => number, domesticShare: number) {
  if (!country) return NATIONALITIES[Math.floor(random() * NATIONALITIES.length)];
  if (random() < domesticShare) return country;
  const continent = NATIONALITY_CONTINENT.get(country);
  const regionalPool = continent ? WORLD_COUNTRIES.filter((entry) => entry.continent === continent && entry.country !== country).map((entry) => entry.country) : [];
  const foreignPool = regionalPool.length ? regionalPool : NATIONALITIES.filter((nationality) => nationality !== country);
  return foreignPool[Math.floor(random() * foreignPool.length)] ?? country;
}

function createPlayer(id: string, clubId: string, position: Position, base: number, random: () => number, country?: string, domesticShare = 0.78): Player {
  const age = 18 + Math.floor(random() * 17);
  const clubSeed = CLUB_SEED_BY_SHORT.get(clubId) ?? WORLD_CLUB_SEED_BY_SHORT.get(clubId);
  const reputation = clubSeed?.reputation ?? 45;
  const tier = (() => {
    const leagueId = clubSeed?.leagueId;
    return leagueId ? leagueDefinition(leagueId).tier : 7;
  })();
  const rareElite = tier <= 2 && reputation >= 70 && stableSeed(`${id}:rare-elite`) % 2_500 === 0 ? 8 + stableSeed(`${id}:elite-rating`) % 5 : 0;
  const overall = Math.max(34, Math.min(99, Math.round(base + Math.floor(random() * 9) - 4 + rareElite)));
  const potential = Math.min(99, Math.max(overall, overall + Math.floor(random() * Math.max(2, 20 - Math.max(0, age - 20)))));
  const nationality = generatedNationality(country, randomFrom(stableSeed(`${id}:nationality`)), domesticShare);
  const { first, last } = getPlayerNameParts(nationality, random(), random());
  const player: Player = {
    id,
    gender: "male",
    nameLocaleVersion: 1,
    name: `${first} ${last}`,
    age,
    position,
    overall,
    potential,
    wage: Math.round((overall * 42 + (age > 30 ? 450 : 0)) / 100) * 100,
    value: calculatePlayerMarketValue(overall, potential, age),
    contractYears: 1 + Math.floor(random() * 4),
    contractRole: defaultContractSquadRole({ age, overall, potential }),
    injury: null,
    injuryWeeksRemaining: 0,
    yellowCardsThisSeason: 0,
    suspensionMatchesRemaining: 0,
    morale: 55 + Math.floor(random() * 36),
    condition: 100,
    clubId,
    trainingFocus: "Balanced",
    country,
    nationality,
    squadLevel: squadLevelForAge(age),
    managerRapport: 58,
    role: position === "GK" ? "Goalkeeper" : position === "DEF" ? "Defender" : position === "MID" ? "Midfielder" : "Forward",
    roleFamiliarity: 55,
    personality: personalityForPlayer(id),
    professionalism: professionalismForPlayer(id),
    leadership: leadershipForPlayer(id, age),
  };
  // Keep the career's seeded random stream stable after moving nationality
  // selection to a player-specific seed for country-matched naming.
  random();
  return addPlayerProfile(player);
}

export function generateFixtures(season: number, clubIds = CLUB_SEEDS.map((club) => club.short), leagueId?: LeagueId): Fixture[] {
  if (clubIds.length < 2 || clubIds.length % 2 !== 0) throw new Error("A league needs an even number of at least two clubs.");
  const rotation = [...clubIds];
  const rounds: { home: string; away: string }[][] = [];
  for (let round = 0; round < clubIds.length - 1; round += 1) {
    const games: { home: string; away: string }[] = [];
    for (let index = 0; index < clubIds.length / 2; index += 1) {
      const first = rotation[index];
      const second = rotation[rotation.length - 1 - index];
      const flip = (round + index) % 2 === 1;
      games.push(flip ? { home: second, away: first } : { home: first, away: second });
    }
    rounds.push(games);
    rotation.splice(1, 0, rotation.pop()!);
  }
  const fixtureList: Fixture[] = [];
  const scheduledRounds = leagueId ? leagueDefinition(leagueId).rounds : rounds.length * 2;
  for (let round = 0; round < scheduledRounds; round += 1) {
    const returnLeg = Math.floor(round / rounds.length) % 2 === 1;
    const games = rounds[round % rounds.length];
    for (const [index, game] of games.entries()) {
      const date = new Date(Date.UTC(2026 + season - 1, 7, 8 + round * 7));
      fixtureList.push({
        id: `s${season}-${leagueId ?? "league"}-r${round + 1}-m${index + 1}`,
        season,
        round: round + 1,
        leagueId,
        homeClubId: returnLeg ? game.away : game.home,
        awayClubId: returnLeg ? game.home : game.away,
        played: false,
        homeGoals: null,
        awayGoals: null,
        date: date.toISOString().slice(0, 10),
      });
    }
  }
  return fixtureList;
}

export function generateEnglishFixtures(season: number, clubs: Pick<Club, "id" | "leagueId">[]): Fixture[] {
  return [...ENGLISH_LEAGUES, ...ENGLISH_REGIONAL_FEEDERS].flatMap((league) => {
    const clubIds = clubs.filter((club) => club.leagueId === league.id).map((club) => club.id);
    if (clubIds.length < 2 || clubIds.length % 2 !== 0) return [];
    return generateFixtures(season, clubIds, league.id);
  });
}

export function generateCareerFixtures(season: number, clubs: Pick<Club, "id" | "leagueId">[]): Fixture[] {
  const fixtures = generateEnglishFixtures(season, clubs);
  const activeWorldLeagues = [...new Set(clubs.map((club) => club.leagueId).filter((id) => WORLD_LEAGUES.some((league) => league.id === id)))];
  for (const leagueId of activeWorldLeagues) {
    const clubIds = clubs.filter((club) => club.leagueId === leagueId).map((club) => club.id);
    fixtures.push(...generateFixtures(season, clubIds, leagueId));
  }
  return fixtures;
}

function powerOfTwoBelow(value: number) {
  let result = 1;
  while (result * 2 < value) result *= 2;
  return result;
}

function domesticCupRoundDate(season: number, round: number, totalRounds: number, clubs: Pick<Club, "leagueId">[], scheduleStartDate?: string) {
  const startYear = 2026 + season - 1;
  const longestLeague = Math.max(18, ...clubs.map((club) => leagueDefinition(club.leagueId).rounds));
  if (scheduleStartDate) {
    const start = new Date(`${scheduleStartDate}T12:00:00.000Z`);
    const daysUntilWednesday = (3 - start.getUTCDay() + 7) % 7 || 7;
    const firstRound = addCalendarDays(scheduleStartDate, daysUntilWednesday);
    const lastLeagueDate = new Date(Date.UTC(startYear, 7, 8 + (longestLeague - 1) * 7)).toISOString().slice(0, 10);
    const lastCupDate = addCalendarDays(lastLeagueDate, -3);
    const availableWeeks = Math.max(0, Math.floor((new Date(`${lastCupDate}T12:00:00Z`).getTime() - new Date(`${firstRound}T12:00:00Z`).getTime()) / 604_800_000));
    const weekOffset = totalRounds <= 1 ? Math.floor(availableWeeks / 2) : Math.round(((round - 1) / (totalRounds - 1)) * availableWeeks);
    return { date: addCalendarDays(firstRound, weekOffset * 7), weekOffset };
  }
  const progress = totalRounds <= 1 ? 0.46 : 0.12 + ((round - 1) / (totalRounds - 1)) * 0.70;
  const weekOffset = Math.max(2, Math.min(longestLeague - 2, Math.round(longestLeague * progress)));
  const date = new Date(Date.UTC(startYear, 7, 8 + weekOffset * 7 + 3));
  return { date: date.toISOString().slice(0, 10), weekOffset };
}

function createDomesticCupFixtures(season: number, country: string, clubs: Club[], round: number, totalRounds: number, clubIds: string[], scheduleStartDate?: string) {
  const ordered = [...clubIds].sort((first, second) => {
    const drawOrder = stableSeed(`${season}:${country}:national-cup:${round}:${first}`) - stableSeed(`${season}:${country}:national-cup:${round}:${second}`);
    return drawOrder || first.localeCompare(second);
  });
  const { date, weekOffset } = domesticCupRoundDate(season, round, totalRounds, clubs, scheduleStartDate);
  const fixtures: Fixture[] = [];
  for (let index = 0; index + 1 < ordered.length; index += 2) {
    const firstId = ordered[index];
    const secondId = ordered[index + 1];
    const flip = stableSeed(`${season}:${country}:national-cup:${round}:${firstId}:${secondId}:venue`) % 2 === 1;
    fixtures.push({
      id: `s${season}-${country.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-cup-r${round}-m${fixtures.length + 1}`,
      season,
      round: weekOffset + 2,
      competition: "national-cup",
      competitionName: country === "England" ? "National Challenge Cup" : `${country} National Cup`,
      competitionRound: round,
      homeClubId: flip ? secondId : firstId,
      awayClubId: flip ? firstId : secondId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      date,
    });
  }
  return fixtures;
}

export function createDomesticCupSeason(season: number, clubs: Club[], country: string, scheduleStartDate?: string): { cup: DomesticCupSeason; fixtures: Fixture[] } {
  const entrants = clubs.filter((club) => club.country === country).sort((first, second) => second.reputation - first.reputation || first.id.localeCompare(second.id));
  const totalRounds = Math.max(1, Math.ceil(Math.log2(Math.max(2, entrants.length))));
  const isPowerOfTwo = entrants.length > 0 && (entrants.length & (entrants.length - 1)) === 0;
  const byesNeeded = !isPowerOfTwo && entrants.length >= 3 ? Math.max(0, 2 * powerOfTwoBelow(entrants.length) - entrants.length) : 0;
  const byeClubIds = entrants.slice(0, byesNeeded).map((club) => club.id);
  const firstRoundClubIds = entrants.slice(byesNeeded).map((club) => club.id);
  const cup: DomesticCupSeason = {
    season,
    country,
    name: country === "England" ? "National Challenge Cup" : `${country} National Cup`,
    ...(scheduleStartDate ? { scheduleStartDate } : {}),
    round: 1,
    totalRounds,
    byeClubIds,
    complete: entrants.length < 2,
    ...(entrants.length === 1 ? { winnerClubId: entrants[0].id } : {}),
  };
  if (scheduleStartDate && entrants.length > 1) {
    const longestLeague = Math.max(18, ...clubs.map((club) => leagueDefinition(club.leagueId).rounds));
    const start = new Date(`${scheduleStartDate}T12:00:00.000Z`);
    const daysUntilWednesday = (3 - start.getUTCDay() + 7) % 7 || 7;
    const firstRoundDate = addCalendarDays(scheduleStartDate, daysUntilWednesday);
    const lastLeagueDate = new Date(Date.UTC(2026 + season - 1, 7, 8 + (longestLeague - 1) * 7)).toISOString().slice(0, 10);
    const lastCupDate = addCalendarDays(lastLeagueDate, -3);
    const availableWeeks = Math.floor((new Date(`${lastCupDate}T12:00:00Z`).getTime() - new Date(`${firstRoundDate}T12:00:00Z`).getTime()) / 604_800_000);
    if (availableWeeks < totalRounds - 1) {
      cup.complete = true;
      cup.cancelled = true;
      return { cup, fixtures: [] };
    }
  }
  const fixtures = createDomesticCupFixtures(season, country, clubs, 1, totalRounds, firstRoundClubIds, scheduleStartDate);
  return { cup, fixtures };
}

const CONTINENTAL_COMPETITION_NAMES: Record<WorldContinent, string> = {
  Europe: "The Club Champions Cup",
  Asia: "Asian Champions Cup",
  Africa: "African Champions Cup",
  "North America": "North American Champions Cup",
  "South America": "South American Champions Cup",
  Oceania: "Oceania Champions Cup",
};

export const CONTINENTAL_STAGE_NAMES = ["Round of 32", "Round of 16", "Quarter-final", "Semi-final", "Final"] as const;

function continentalRoundDate(season: number, round: number, competition: ContinentalCompetitionSeason) {
  const startYear = 2026 + season - 1;
  const participantClubs = CLUB_OPTIONS.filter((club) => WORLD_COUNTRIES.some((entry) => entry.country === club.country) && leagueDefinition(club.leagueId).tier === 1);
  const longestLeague = Math.max(18, ...participantClubs.map((club) => leagueDefinition(club.leagueId).rounds));
  const firstLeagueDate = new Date(Date.UTC(startYear, 7, 8));
  const firstTarget = new Date(firstLeagueDate.getTime() + 28 * 86_400_000);
  const targetWeekday = competition.scope === "league-cup" ? 0 : competition.scope === "lower-league-cup" ? 1 : competition.name.includes("Europa") ? 4 : competition.name.includes("Conference") ? 5 : 2;
  const daysToTarget = (targetWeekday - firstTarget.getUTCDay() + 7) % 7;
  const firstCupDate = new Date(firstTarget.getTime() + daysToTarget * 86_400_000);
  const finalLeagueDate = new Date(Date.UTC(startYear, 7, 8 + (longestLeague - 1) * 7));
  const lastCupDate = new Date(finalLeagueDate.getTime() - 3 * 86_400_000);
  const progress = (round - 1) / (competition.totalRounds - 1);
  const target = new Date(firstCupDate.getTime() + Math.round((lastCupDate.getTime() - firstCupDate.getTime()) * progress));
  const targetDayOffset = (targetWeekday - target.getUTCDay() + 7) % 7;
  target.setUTCDate(target.getUTCDate() + targetDayOffset);
  if (target > lastCupDate) target.setUTCDate(target.getUTCDate() - 7);
  return target.toISOString().slice(0, 10);
}

function createContinentalCupFixtures(season: number, competition: ContinentalCompetitionSeason, round: number, clubIds: string[]): Fixture[] {
  const competitionSlug = competition.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let orderedClubIds: string[];
  if (round === 1) orderedClubIds = [...competition.entrants].sort((first, second) => first.seed - second.seed).map((entrant) => entrant.clubId);
  else orderedClubIds = [...clubIds].sort((first, second) => stableSeed(`${season}:${competition.name}:continental-round-${round}:${first}`) - stableSeed(`${season}:${competition.name}:continental-round-${round}:${second}`) || first.localeCompare(second));
  const date = continentalRoundDate(season, round, competition);
  const fixtures: Fixture[] = [];
  for (let index = 0; index + 1 < orderedClubIds.length; index += 2) {
    let homeClubId = orderedClubIds[index];
    let awayClubId = orderedClubIds[index + 1];
    if (round === 1) awayClubId = orderedClubIds[orderedClubIds.length - 1 - index];
    else if (stableSeed(`${season}:${competition.name}:${round}:${homeClubId}:${awayClubId}:venue`) % 2 === 1) [homeClubId, awayClubId] = [awayClubId, homeClubId];
    fixtures.push({
      id: `s${season}-${competitionSlug}-r${round}-m${fixtures.length + 1}`,
      season,
      round,
      competition: "continental-cup",
      competitionName: competition.name,
      competitionRound: round,
      homeClubId,
      awayClubId,
      played: false,
      homeGoals: null,
      awayGoals: null,
      date,
    });
  }
  return fixtures;
}

function createContinentalCompetitions(season: number, clubs: Club[], leagueHistory: LeagueSeasonArchive[] = []) {
  const continents = [...new Set(WORLD_COUNTRIES.map((country) => country.continent))];
  const competitions: ContinentalCompetitionSeason[] = [];
  const fixtures: Fixture[] = [];
  const activeClubById = new Map(clubs.map((club) => [club.id, club]));
  const previousLeagueArchives = leagueHistory.filter((archive) => archive.season === season - 1);
  const positionByClub = new Map<string, number>();
  for (const archive of previousLeagueArchives) {
    archive.table.forEach((row, index) => { if (row.clubId) positionByClub.set(row.clubId, index + 1); });
  }
  for (const continent of continents) {
    const eligible = CLUB_OPTIONS.filter((club) => {
      const country = WORLD_COUNTRIES.find((entry) => entry.country === club.country);
      return country?.continent === continent && leagueDefinition(club.leagueId).tier === 1;
    });
    const clubsByCountry = new Map<string, typeof eligible>();
    for (const club of eligible) clubsByCountry.set(club.country, [...(clubsByCountry.get(club.country) ?? []), club]);
    const countryFields = [...clubsByCountry.entries()].map(([country, countryClubs]) => {
      const coefficientRanked = countryClubs.map((club) => ({ club, coefficient: activeClubById.get(club.id)?.reputation ?? club.reputation, leaguePosition: positionByClub.get(club.id) ?? null }))
        .sort((first, second) => (first.leaguePosition ?? Number.MAX_SAFE_INTEGER) - (second.leaguePosition ?? Number.MAX_SAFE_INTEGER)
          || second.coefficient - first.coefficient || first.club.name.localeCompare(second.club.name) || first.club.id.localeCompare(second.club.id));
      const coefficientValues = coefficientRanked.map((entry) => entry.coefficient).sort((first, second) => second - first).slice(0, 4);
      const coefficient = coefficientValues.reduce((sum, value) => sum + value, 0) / Math.max(1, coefficientValues.length);
      return { country, clubs: coefficientRanked, coefficient };
    }).sort((first, second) => second.coefficient - first.coefficient || first.country.localeCompare(second.country));
    const countryRank = new Map(countryFields.map((field, index) => [field.country, index + 1]));
    const slotsByCountry = new Map<string, number>();
    const competitionNames = continent === "Europe"
      ? [CONTINENTAL_COMPETITION_NAMES.Europe, "The Club Europa Trophy", "The Club Conference Trophy"]
      : [CONTINENTAL_COMPETITION_NAMES[continent]];
    const placesRequired = competitionNames.length * 32;
    let allocatedPlaces = 0;
    while (allocatedPlaces < placesRequired) {
      let allocatedThisPass = 0;
      for (const field of countryFields) {
        const currentSlots = slotsByCountry.get(field.country) ?? 0;
        if (currentSlots >= Math.min(4, field.clubs.length) || allocatedPlaces >= placesRequired) continue;
        slotsByCountry.set(field.country, currentSlots + 1);
        allocatedPlaces += 1;
        allocatedThisPass += 1;
      }
      if (allocatedThisPass === 0) break;
    }
    const ranked = countryFields.flatMap((field) => field.clubs.slice(0, slotsByCountry.get(field.country) ?? 0).map((candidate, index) => ({
      ...candidate,
      country: field.country,
      countryCoefficient: field.coefficient,
      countryRank: countryRank.get(field.country) ?? Number.MAX_SAFE_INTEGER,
      qualificationSlot: index + 1,
    }))).sort((first, second) => first.qualificationSlot - second.qualificationSlot || first.countryRank - second.countryRank
      || (first.leaguePosition ?? first.qualificationSlot) - (second.leaguePosition ?? second.qualificationSlot)
      || second.coefficient - first.coefficient || first.club.name.localeCompare(second.club.name));
    for (const [competitionIndex, name] of competitionNames.entries()) {
      const field = ranked.slice(competitionIndex * 32, (competitionIndex + 1) * 32);
      if (field.length < 2) continue;
      const entrants = field.map(({ club, leaguePosition, qualificationSlot }, index) => ({
        clubId: club.id,
        clubName: club.name,
        country: club.country,
        leagueId: club.leagueId,
        leaguePosition,
        qualificationRoute: leaguePosition === 1 ? "League champion" as const : leaguePosition ? "League position" as const : "Club coefficient" as const,
        qualificationSlot,
        seed: index + 1,
      }));
      const competition: ContinentalCompetitionSeason = { season, continent, name, round: 1, totalRounds: 5, entrants, complete: false };
      competitions.push(competition);
      fixtures.push(...createContinentalCupFixtures(season, competition, 1, entrants.map((entrant) => entrant.clubId)));
    }
  }
  const addEnglishKnockoutCup = (name: string, scope: "league-cup" | "lower-league-cup", selectedClubs: (typeof CLUB_OPTIONS)[number][]) => {
    const entrants = selectedClubs.slice(0, 32).map((club, index) => ({
      clubId: club.id,
      clubName: club.name,
      country: club.country,
      leagueId: club.leagueId,
      leaguePosition: positionByClub.get(club.id) ?? null,
      qualificationRoute: positionByClub.has(club.id) ? "League position" as const : "Club coefficient" as const,
      qualificationSlot: positionByClub.get(club.id) ?? index + 1,
      seed: index + 1,
    }));
    if (entrants.length < 2) return;
    const competition: ContinentalCompetitionSeason = { season, continent: "Europe", scope, country: "England", name, round: 1, totalRounds: 5, entrants, complete: false };
    competitions.push(competition);
    fixtures.push(...createContinentalCupFixtures(season, competition, 1, entrants.map((entrant) => entrant.clubId)));
  };
  const englishClubsByTier = new Map<number, (typeof CLUB_OPTIONS)[number][]>();
  for (const club of CLUB_OPTIONS.filter((candidate) => candidate.country === "England")) {
    const tier = leagueDefinition(club.leagueId).tier;
    englishClubsByTier.set(tier, [...(englishClubsByTier.get(tier) ?? []), club]);
  }
  const rankTierClubs = (tier: number) => (englishClubsByTier.get(tier) ?? []).sort((first, second) =>
    (positionByClub.get(first.id) ?? Number.MAX_SAFE_INTEGER) - (positionByClub.get(second.id) ?? Number.MAX_SAFE_INTEGER)
    || (activeClubById.get(second.id)?.reputation ?? second.reputation) - (activeClubById.get(first.id)?.reputation ?? first.reputation)
    || first.name.localeCompare(second.name) || first.id.localeCompare(second.id));
  const leagueCupClubs = [1, 2].flatMap(rankTierClubs);
  addEnglishKnockoutCup("The Club League Cup", "league-cup", leagueCupClubs);
  // The Trophy gives League One, League Two and non-league clubs a separate national knockout path.
  const lowerCupTiers = [3, 4, 5, 6, 7];
  const lowerLeagueClubs = lowerCupTiers.flatMap((tier) => rankTierClubs(tier).slice(0, 4));
  let lowerCupSlot = 4;
  while (lowerLeagueClubs.length < 32) {
    let addedThisPass = false;
    for (const tier of lowerCupTiers) {
      const nextClub = rankTierClubs(tier)[lowerCupSlot];
      if (nextClub) {
        lowerLeagueClubs.push(nextClub);
        addedThisPass = true;
        if (lowerLeagueClubs.length === 32) break;
      }
    }
    if (!addedThisPass) break;
    lowerCupSlot += 1;
  }
  addEnglishKnockoutCup("The Club Trophy", "lower-league-cup", lowerLeagueClubs);
  return { competitions, fixtures };
}

const CONTINENTAL_ROSTER_POSITIONS: Position[] = ["GK", "GK", "DEF", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "MID", "FWD", "FWD", "FWD", "FWD", "FWD"];

function addContinentalCompetitionSquads(players: Player[], competitions: ContinentalCompetitionSeason[], activeClubs: Club[], participatingClubIds: string[]) {
  const activeIds = new Set(activeClubs.map((club) => club.id));
  const playerIds = new Set(players.map((player) => player.id));
  const squadSizes = new Map<string, number>();
  for (const player of players) if (player.clubId && player.age >= 16 && !player.retired) squadSizes.set(player.clubId, (squadSizes.get(player.clubId) ?? 0) + 1);
  const clubDirectory = new Map(CLUB_OPTIONS.map((club) => [club.id, club]));
  const entrants = new Map(competitions.flatMap((competition) => competition.entrants.map((entrant) => [entrant.clubId, entrant] as const)));
  for (const clubId of participatingClubIds) {
    if (activeIds.has(clubId)) continue;
    if (!entrants.has(clubId)) continue;
    const directory = clubDirectory.get(clubId);
    if (!directory) continue;
    const existingCount = squadSizes.get(clubId) ?? 0;
    if (existingCount >= CONTINENTAL_ROSTER_POSITIONS.length) continue;
    const tier = leagueDefinition(directory.leagueId).tier;
    const base = playerRatingBase(directory.reputation, tier);
    const domesticShare = domesticNationalityShare(directory.country, tier, directory.reputation);
    for (let index = 0; index < CONTINENTAL_ROSTER_POSITIONS.length; index += 1) {
      const id = `${clubId}-continental-${String(index + 1).padStart(2, "0")}`;
      if (playerIds.has(id)) continue;
      const random = randomFrom(stableSeed(`${clubId}:continental-roster:${index}`));
      const player = createPlayer(id, clubId, CONTINENTAL_ROSTER_POSITIONS[index], base, random, directory.country, domesticShare);
      player.wage = Math.round(player.wage * leagueEconomy(tier).playerWageMultiplier / 50) * 50;
      players.push(player);
      playerIds.add(id);
    }
    squadSizes.set(clubId, Math.max(existingCount, CONTINENTAL_ROSTER_POSITIONS.length));
  }
}

function calculateCupPlayerStats(career: Career, season: number, competition: string, country: string, fixtures: Fixture[]): DomesticCupPlayerStat[] {
  type AccumulatedStat = DomesticCupPlayerStat & { performanceTotal: number };
  const playerById = new Map(career.players.map((player) => [player.id, player]));
  const stats = new Map<string, AccumulatedStat>();
  const playedFixtures = fixtures.filter((fixture) => fixture.season === season && fixture.played);
  const getStat = (playerId: string, clubId: string) => {
    const player = playerById.get(playerId);
    if (!player) return undefined;
    const club = getClub(career, clubId);
    const key = `${clubId}:${playerId}`;
    let stat = stats.get(key);
    if (!stat) {
      stat = {
        season,
        competition,
        country,
        playerId,
        playerName: player.name,
        clubId,
        clubName: club.name,
        position: player.position,
        appearances: 0,
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        performanceScore: 0,
        performanceTotal: 0,
      };
      stats.set(key, stat);
    }
    return stat;
  };

  for (const fixture of playedFixtures) {
    const homeGoals = fixture.homeGoals ?? 0;
    const awayGoals = fixture.awayGoals ?? 0;
    const events = fixture.events ?? [];
    const participantsFor = (clubId: string, snapshot: string[] | undefined) => new Set([
      ...(snapshot ?? []),
      ...events.filter((event) => event.clubId === clubId).flatMap((event) => [event.playerId, event.assistPlayerId]).filter((id): id is string => Boolean(id)),
    ]);
    const recordAppearance = (clubId: string, opponentGoals: number, ownGoals: number, participants: Set<string>) => {
      for (const playerId of participants) {
        const stat = getStat(playerId, clubId);
        if (!stat) continue;
        const cleanSheet = opponentGoals === 0 && (stat.position === "GK" || stat.position === "DEF");
        stat.appearances += 1;
        if (cleanSheet) stat.cleanSheets += 1;
        stat.performanceTotal += 6.05 + (ownGoals > opponentGoals ? 0.38 : ownGoals === opponentGoals ? 0.12 : -0.18) + (cleanSheet ? 0.2 : 0);
      }
    };
    recordAppearance(fixture.homeClubId, awayGoals, homeGoals, participantsFor(fixture.homeClubId, fixture.homePlayerIds));
    recordAppearance(fixture.awayClubId, homeGoals, awayGoals, participantsFor(fixture.awayClubId, fixture.awayPlayerIds));
    for (const event of events) {
      if (event.type !== "goal" || !event.playerId || !event.clubId) continue;
      const scorer = getStat(event.playerId, event.clubId);
      if (scorer) { scorer.goals += 1; scorer.performanceTotal += 0.62; }
      if (event.assistPlayerId) {
        const assister = getStat(event.assistPlayerId, event.clubId);
        if (assister) { assister.assists += 1; assister.performanceTotal += 0.3; }
      }
    }
  }

  return [...stats.values()].map(({ performanceTotal, ...stat }) => ({
    ...stat,
    performanceScore: Math.max(35, Math.min(99, Math.round(performanceTotal / Math.max(1, stat.appearances) * 10))),
  }));
}

function calculateDomesticCupPlayerStats(career: Career, cup: DomesticCupSeason): DomesticCupPlayerStat[] {
  return calculateCupPlayerStats(career, cup.season, cup.name, cup.country, career.domesticCupFixtures ?? []);
}

function selectDomesticCupAwards(cup: DomesticCupSeason): DomesticCupAward[] {
  const awards: DomesticCupAward[] = [];
  const addLeaders = (
    award: DomesticCupAward["award"],
    candidates: DomesticCupPlayerStat[],
    score: (player: DomesticCupPlayerStat) => number,
  ) => {
    const eligible = candidates.filter((player) => player.appearances > 0);
    if (!eligible.length) return;
    const bestScore = Math.max(...eligible.map(score));
    for (const player of eligible.filter((candidate) => score(candidate) === bestScore).sort((first, second) => first.playerName.localeCompare(second.playerName) || first.playerId.localeCompare(second.playerId))) {
      awards.push({ ...player, id: `${cup.season}:${cup.country}:${award}:${player.clubId}:${player.playerId}`, award });
    }
  };
  const players = cup.playerStats ?? [];
  addLeaders("National Cup Golden Boot", players.filter((player) => player.goals > 0), (player) => player.goals);
  addLeaders("National Cup Player of the Tournament", players.filter((player) => player.appearances >= 2), (player) => player.performanceScore);
  addLeaders("National Cup Goalkeeper of the Tournament", players.filter((player) => player.position === "GK"), (player) => player.cleanSheets * 100 + player.performanceScore);
  return awards;
}

function selectContinentalCupAwards(competition: ContinentalCompetitionSeason): ContinentalCupAward[] {
  const awards: ContinentalCupAward[] = [];
  const addLeaders = (
    award: ContinentalCupAward["award"],
    candidates: DomesticCupPlayerStat[],
    score: (player: DomesticCupPlayerStat) => number,
  ) => {
    const eligible = candidates.filter((player) => player.appearances > 0);
    if (!eligible.length) return;
    const bestScore = Math.max(...eligible.map(score));
    for (const player of eligible.filter((candidate) => score(candidate) === bestScore).sort((first, second) => first.playerName.localeCompare(second.playerName) || first.playerId.localeCompare(second.playerId))) {
      awards.push({ ...player, id: `${competition.season}:${competition.name}:${award}:${player.clubId}:${player.playerId}`, award });
    }
  };
  const players = competition.playerStats ?? [];
  const awardPrefix = competition.scope === "league-cup" ? "League Cup" : competition.scope === "lower-league-cup" ? "Lower League Cup" : "Continental Cup";
  addLeaders(`${awardPrefix} Golden Boot`, players.filter((player) => player.goals > 0), (player) => player.goals);
  addLeaders(`${awardPrefix} Player of the Tournament`, players.filter((player) => player.appearances >= 2), (player) => player.performanceScore);
  addLeaders(`${awardPrefix} Goalkeeper of the Tournament`, players.filter((player) => player.position === "GK"), (player) => player.cleanSheets * 100 + player.performanceScore);
  return awards;
}

export function getDomesticCupPlayerHistory(career: Career, playerId: string): DomesticCupPlayerStat[] {
  const completed = (career.domesticCupHistory ?? []).flatMap((cup) => (cup.playerStats ?? []).filter((stat) => stat.playerId === playerId));
  const activeCup = career.domesticCup && !career.domesticCup.complete
    ? calculateDomesticCupPlayerStats(career, career.domesticCup).filter((stat) => stat.playerId === playerId)
    : [];
  return [...completed, ...activeCup].sort((first, second) => second.season - first.season || first.clubName.localeCompare(second.clubName));
}

export function getContinentalCupPlayerHistory(career: Career, playerId: string): DomesticCupPlayerStat[] {
  const completed = (career.continentalHistory ?? []).flatMap((competition) => (competition.playerStats ?? []).filter((stat) => stat.playerId === playerId));
  const active = (career.continentalCompetitions ?? []).filter((competition) => !competition.complete).flatMap((competition) =>
    calculateCupPlayerStats(career, competition.season, competition.name, competition.continent, career.continentalFixtures ?? []).filter((stat) => stat.playerId === playerId));
  return [...completed, ...active].sort((first, second) => second.season - first.season || first.competition.localeCompare(second.competition));
}

function ensureContinentalCompetitionRecords(career: Career, competition: ContinentalCompetitionSeason) {
  competition.matches ??= (career.continentalFixtures ?? [])
    .filter((fixture) => fixture.competitionName === competition.name && fixture.season === competition.season && fixture.played)
    .map((fixture) => structuredClone(fixture));
  competition.playerStats ??= calculateCupPlayerStats(career, competition.season, competition.name, competition.continent, competition.matches);
  competition.awards ??= selectContinentalCupAwards(competition);
  const knownAwardIds = new Set((career.awardHistory ?? []).map((award) => award.id));
  const leagueId = competition.scope === "league-cup" ? "england-league-cup" : competition.scope === "lower-league-cup" ? "england-lower-league-cup" : `continental-${competition.continent.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const newAwards: SeasonAward[] = competition.awards.filter((award) => !knownAwardIds.has(award.id)).map((award) => ({
    id: award.id,
    season: award.season,
    award: award.award,
    leagueId,
    leagueName: competition.name,
    playerId: award.playerId,
    playerName: award.playerName,
    clubId: award.clubId,
    clubName: award.clubName,
    appearances: award.appearances,
    goals: award.goals,
    assists: award.assists,
    cleanSheets: award.cleanSheets,
    performanceScore: award.performanceScore,
  }));
  if (newAwards.length) career.awardHistory = [...(career.awardHistory ?? []), ...newAwards];
}

function ensureContinentalQualificationData(competition: ContinentalCompetitionSeason) {
  const slotsByCountry = new Map<string, number>();
  for (const entrant of [...competition.entrants].sort((first, second) => first.seed - second.seed)) {
    const countrySlot = slotsByCountry.get(entrant.country) ?? 0;
    if (!entrant.qualificationSlot) entrant.qualificationSlot = entrant.leaguePosition ?? countrySlot + 1;
    if (!entrant.qualificationRoute) entrant.qualificationRoute = entrant.leaguePosition === 1 ? "League champion" : entrant.leaguePosition ? "League position" : "Club coefficient";
    slotsByCountry.set(entrant.country, Math.max(countrySlot + 1, entrant.qualificationSlot));
  }
}

function advanceDomesticCupRound(career: Career, round: number) {
  const cup = career.domesticCup;
  if (!cup || cup.complete || cup.round !== round) return;
  const stage = (career.domesticCupFixtures ?? []).filter((fixture) => fixture.competitionRound === round);
  if (!stage.length || stage.some((fixture) => !fixture.played)) return;
  const winners = stage.map((fixture) => fixture.winnerClubId
    ?? (fixture.homeGoals! > fixture.awayGoals! ? fixture.homeClubId : fixture.awayClubId));
  const advancing = [...cup.byeClubIds, ...winners];
  cup.byeClubIds = [];
  if (advancing.length === 1) {
    cup.complete = true;
    cup.winnerClubId = advancing[0];
    cup.runnerUpClubId = stage[0].homeClubId === advancing[0] ? stage[0].awayClubId : stage[0].homeClubId;
    cup.matches = (career.domesticCupFixtures ?? [])
      .filter((fixture) => fixture.competition === "national-cup" && fixture.season === cup.season && fixture.played)
      .map((fixture) => structuredClone(fixture));
    cup.final = {
      homeClubId: stage[0].homeClubId,
      awayClubId: stage[0].awayClubId,
      homeGoals: stage[0].homeGoals ?? 0,
      awayGoals: stage[0].awayGoals ?? 0,
      ...(stage[0].homePenalties !== undefined ? { homePenalties: stage[0].homePenalties, awayPenalties: stage[0].awayPenalties } : {}),
      date: stage[0].date,
    };
    cup.playerStats = calculateDomesticCupPlayerStats(career, cup);
    cup.awards = selectDomesticCupAwards(cup);
    const clubById = new Map(career.clubs.map((club) => [club.id, club]));
    const cupAwards: SeasonAward[] = cup.awards.map((award) => ({
      id: award.id,
      season: award.season,
      award: award.award,
      leagueId: clubById.get(award.clubId)?.leagueId ?? "national-cup",
      leagueName: cup.name,
      playerId: award.playerId,
      playerName: award.playerName,
      clubId: award.clubId,
      clubName: award.clubName,
      appearances: award.appearances,
      goals: award.goals,
      assists: award.assists,
      cleanSheets: award.cleanSheets,
      performanceScore: award.performanceScore,
    }));
    career.awardHistory = [...(career.awardHistory ?? []), ...cupAwards];
    const winner = getClub(career, advancing[0]);
    career.domesticCupHistory ??= [];
    career.domesticCupHistory.unshift({ ...cup, byeClubIds: [] });
    career.news.unshift({
      id: `cup-winner-${cup.season}-${winner.id}`,
      date: dateLabel(stage[0].date),
      headline: `${winner.name} lift the ${cup.name}`,
      body: `${winner.name} complete a ${cup.totalRounds}-round national cup campaign and add a major trophy to the club archive.`,
      type: "match",
      source: cup.name,
      reliability: 100,
      relatedClubIds: [winner.id],
    });
    for (const award of cup.awards) career.news.unshift({
      id: `cup-award-${award.id}`,
      date: dateLabel(stage[0].date),
      headline: `${award.playerName} wins ${award.award}`,
      body: `${award.playerName} of ${award.clubName} finishes the ${cup.name} with ${award.appearances} appearances, ${award.goals} goals, ${award.assists} assists and a ${award.performanceScore} tournament rating.`,
      type: "award",
      source: cup.name,
      reliability: 100,
      relatedPlayerIds: [award.playerId],
      relatedClubIds: [award.clubId],
    });
    return;
  }
  cup.round += 1;
  career.domesticCupFixtures ??= [];
  career.domesticCupFixtures.push(...createDomesticCupFixtures(cup.season, cup.country, career.clubs, cup.round, cup.totalRounds, advancing, cup.scheduleStartDate));
}

function advanceContinentalRound(career: Career, round: number) {
  for (const competition of career.continentalCompetitions ?? []) {
    if (competition.complete || competition.round !== round) continue;
    const stage = (career.continentalFixtures ?? []).filter((fixture) => fixture.competitionName === competition.name && fixture.competitionRound === round);
    if (!stage.length || stage.some((fixture) => !fixture.played)) continue;
    const winners = stage.map((fixture) => fixture.winnerClubId ?? (fixture.homeGoals! > fixture.awayGoals! ? fixture.homeClubId : fixture.awayClubId));
    if (winners.length === 1) {
      const final = stage[0];
      competition.complete = true;
      competition.winnerClubId = winners[0];
      competition.runnerUpClubId = final.homeClubId === winners[0] ? final.awayClubId : final.homeClubId;
      competition.final = {
        homeClubId: final.homeClubId,
        awayClubId: final.awayClubId,
        homeGoals: final.homeGoals ?? 0,
        awayGoals: final.awayGoals ?? 0,
        ...(final.homePenalties !== undefined ? { homePenalties: final.homePenalties, awayPenalties: final.awayPenalties } : {}),
        date: final.date,
      };
      competition.matches = (career.continentalFixtures ?? []).filter((fixture) => fixture.competitionName === competition.name && fixture.season === competition.season && fixture.played).map((fixture) => structuredClone(fixture));
      ensureContinentalCompetitionRecords(career, competition);
      career.continentalHistory ??= [];
      career.continentalHistory.unshift(structuredClone(competition));
      const winner = getClub(career, winners[0]);
      const runnerUp = getClub(career, competition.runnerUpClubId);
      career.news.unshift({
        id: `continental-winner-${competition.season}-${competition.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        date: dateLabel(final.date),
        headline: `${winner.name} win the ${competition.name}`,
        body: `${winner.name} defeat ${runnerUp.name} ${final.homeGoals}â€“${final.awayGoals}${final.homePenalties === undefined ? "" : ` on penalties ${final.homePenalties}â€“${final.awayPenalties}`} in the ${competition.name} final. The title is added to ${competition.scope === "continental" || !competition.scope ? "the continental" : "the domestic cup"} record book.`,
        type: "match",
        source: competition.scope === "continental" || !competition.scope ? "The Continental Desk" : competition.name,
        reliability: 100,
        relatedClubIds: [winner.id, runnerUp.id],
      });
      for (const award of competition.awards ?? []) career.news.unshift({
        id: `continental-award-${award.id}`,
        date: dateLabel(final.date),
        headline: `${award.playerName} wins ${award.award}`,
        body: `${award.playerName} of ${award.clubName} records ${award.appearances} appearances, ${award.goals} goals, ${award.assists} assists and a ${award.performanceScore} tournament rating in the ${competition.name}.`,
        type: "award",
        source: competition.name,
        reliability: 100,
        relatedPlayerIds: [award.playerId],
        relatedClubIds: [award.clubId],
      });
      career.news = career.news.slice(0, 28);
      continue;
    }
    competition.round += 1;
    career.continentalFixtures ??= [];
    career.continentalFixtures.push(...createContinentalCupFixtures(competition.season, competition, competition.round, winners));
  }
}

const INTERNATIONAL_WINDOWS: { name: InternationalWindowName; month: number; yearOffset: number }[] = [
  { name: "September", month: 8, yearOffset: 0 },
  { name: "October", month: 9, yearOffset: 0 },
  { name: "November", month: 10, yearOffset: 0 },
  { name: "March", month: 2, yearOffset: 1 },
];

function nthWeekdayDate(year: number, month: number, weekday: number, occurrence: number) {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const day = 1 + ((weekday - firstWeekday + 7) % 7) + (occurrence - 1) * 7;
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export function generateInternationalFixtures(season: number): InternationalFixture[] {
  const firstYear = 2026 + season - 1;
  const continents = [...new Set(WORLD_COUNTRIES.map((entry) => entry.continent))];
  const fixtures: InternationalFixture[] = [];
  const groupWindows = INTERNATIONAL_WINDOWS.slice(0, 3);
  for (const confederation of continents) {
    const countries = WORLD_COUNTRIES.filter((entry) => entry.continent === confederation).map((entry) => entry.country);
    const random = randomFrom(stableSeed(`international-groups:${season}:${confederation}`));
    for (let index = countries.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [countries[index], countries[swap]] = [countries[swap], countries[index]];
    }
    const groupCount = Math.ceil(countries.length / 4);
    const groupSize = Math.floor(countries.length / groupCount);
    const largerGroupCount = countries.length % groupCount;
    let countryOffset = 0;
    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      const size = groupSize + (groupIndex < largerGroupCount ? 1 : 0);
      const groupCountries = countries.slice(countryOffset, countryOffset + size);
      countryOffset += size;
      const group = `${confederation} Â· Group ${String.fromCharCode(65 + groupIndex)}`;
      const rotation: (string | null)[] = [...groupCountries];
      if (rotation.length % 2) rotation.push(null);
      const roundCount = rotation.length - 1;
      for (let round = 0; round < roundCount; round += 1) {
        const window = groupWindows[round];
        const date = nthWeekdayDate(firstYear + window.yearOffset, window.month, 3, 2);
        for (let pairIndex = 0; pairIndex < rotation.length / 2; pairIndex += 1) {
          const first = rotation[pairIndex];
          const second = rotation[rotation.length - pairIndex - 1];
          if (!first || !second) continue;
          const homeCountry = (round + pairIndex) % 2 === 0 ? first : second;
          const awayCountry = homeCountry === first ? second : first;
          fixtures.push({
            id: `s${season}-nations-${confederation.replaceAll(" ", "-").toLowerCase()}-${groupIndex + 1}-r${round + 1}-${pairIndex + 1}`,
            season,
            window: window.name,
            date,
            confederation,
            competition: "Confederation Nations League",
            competitionStage: "Group",
            competitionGroup: group,
            competitionRound: round + 1,
            homeCountry,
            awayCountry,
            played: false,
            homeGoals: null,
            awayGoals: null,
          });
        }
        rotation.splice(1, 0, rotation.pop()!);
      }
    }
  }

  const friendlyWindow = INTERNATIONAL_WINDOWS[3];
  const friendlyDate = nthWeekdayDate(firstYear + friendlyWindow.yearOffset, friendlyWindow.month, 3, 2);
  for (const confederation of continents) {
    const countries = WORLD_COUNTRIES.filter((entry) => entry.continent === confederation).map((entry) => entry.country);
    const random = randomFrom(stableSeed(`international-friendly:${season}:${confederation}`));
    for (let index = countries.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [countries[index], countries[swap]] = [countries[swap], countries[index]];
    }
    for (let pairIndex = 0; pairIndex < Math.floor(countries.length / 2); pairIndex += 1) {
      fixtures.push({
        id: `s${season}-intl-${friendlyWindow.name.toLowerCase()}-${confederation.replaceAll(" ", "-").toLowerCase()}-${pairIndex + 1}`,
        season,
        window: friendlyWindow.name,
        date: friendlyDate,
        confederation,
        competition: "International friendly",
        homeCountry: countries[pairIndex * 2],
        awayCountry: countries[pairIndex * 2 + 1],
        played: false,
        homeGoals: null,
        awayGoals: null,
      });
    }
  }
  return fixtures;
}

export function getInternationalTables(career: Career): InternationalGroupTable[] {
  const groups = new Map<string, { confederation: string; standings: Map<string, InternationalStanding> }>();
  for (const fixture of career.internationalFixtures ?? []) {
    if (fixture.competition !== "Confederation Nations League" || !fixture.competitionGroup) continue;
    let group = groups.get(fixture.competitionGroup);
    if (!group) {
      group = { confederation: fixture.confederation, standings: new Map() };
      groups.set(fixture.competitionGroup, group);
    }
    for (const country of [fixture.homeCountry, fixture.awayCountry]) {
      if (!group.standings.has(country)) group.standings.set(country, { country, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0 });
    }
    if (!fixture.played || fixture.homeGoals === null || fixture.awayGoals === null) continue;
    const home = group.standings.get(fixture.homeCountry)!;
    const away = group.standings.get(fixture.awayCountry)!;
    home.played += 1;
    away.played += 1;
    home.goalsFor += fixture.homeGoals;
    home.goalsAgainst += fixture.awayGoals;
    away.goalsFor += fixture.awayGoals;
    away.goalsAgainst += fixture.homeGoals;
    if (fixture.homeGoals > fixture.awayGoals) {
      home.wins += 1;
      away.losses += 1;
      home.points += 3;
    } else if (fixture.homeGoals < fixture.awayGoals) {
      away.wins += 1;
      home.losses += 1;
      away.points += 3;
    } else {
      home.draws += 1;
      away.draws += 1;
      home.points += 1;
      away.points += 1;
    }
  }
  return [...groups.entries()].map(([name, group]) => ({
    confederation: group.confederation,
    group: name,
    standings: [...group.standings.values()].map((standing) => ({ ...standing, goalDifference: standing.goalsFor - standing.goalsAgainst }))
      .sort((first, second) => second.points - first.points || second.goalDifference - first.goalDifference || second.goalsFor - first.goalsFor || first.country.localeCompare(second.country)),
  })).sort((first, second) => first.confederation.localeCompare(second.confederation) || first.group.localeCompare(second.group));
}

function compareInternationalStanding(first: InternationalStanding, second: InternationalStanding) {
  return second.points - first.points || second.goalDifference - first.goalDifference || second.goalsFor - first.goalsFor || first.country.localeCompare(second.country);
}

function getInternationalQualifiers(career: Career, confederation: string) {
  const groups = getInternationalTables(career).filter((group) => group.confederation === confederation);
  const winners = groups.map((group) => group.standings[0]).filter((standing): standing is InternationalStanding => Boolean(standing)).sort(compareInternationalStanding);
  const selected = winners.slice(0, 4);
  if (selected.length < 4) {
    const alreadySelected = new Set(selected.map((standing) => standing.country));
    const nextBest = groups.flatMap((group) => group.standings.slice(1)).filter((standing) => !alreadySelected.has(standing.country)).sort(compareInternationalStanding);
    selected.push(...nextBest.slice(0, 4 - selected.length));
  }
  return selected.map((standing) => standing.country);
}

function createInternationalFixture(input: Pick<InternationalFixture, "id" | "season" | "date" | "confederation" | "homeCountry" | "awayCountry" | "competition" | "competitionStage">): InternationalFixture {
  return {
    ...input,
    window: "March",
    played: false,
    homeGoals: null,
    awayGoals: null,
  };
}

function scheduleInternationalFinals(career: Career, fixtures: InternationalFixture[]) {
  const season = career.season;
  const firstYear = 2026 + season - 1;
  const semifinalDate = nthWeekdayDate(firstYear + 1, 2, 3, 2);
  const friendlyDate = semifinalDate;
  const finalDate = nthWeekdayDate(firstYear + 1, 2, 3, 3);
  const confederations = [...new Set(WORLD_COUNTRIES.map((entry) => entry.continent))];
  const qualifiersByConfederation = new Map<string, Set<string>>();
  for (const confederation of confederations) {
    const qualifiers = getInternationalQualifiers(career, confederation);
    if (qualifiers.length < 4) continue;
    qualifiersByConfederation.set(confederation, new Set(qualifiers));
    const slug = confederation.replaceAll(" ", "-").toLowerCase();
    fixtures.push(createInternationalFixture({
      id: `s${season}-nations-finals-${slug}-semi-1`, season, date: semifinalDate, confederation,
      homeCountry: qualifiers[0], awayCountry: qualifiers[3], competition: "Confederation Nations League Finals", competitionStage: "Semi-final",
    }));
    fixtures.push(createInternationalFixture({
      id: `s${season}-nations-finals-${slug}-semi-2`, season, date: semifinalDate, confederation,
      homeCountry: qualifiers[1], awayCountry: qualifiers[2], competition: "Confederation Nations League Finals", competitionStage: "Semi-final",
    }));
  }

  for (const confederation of confederations) {
    const countries = WORLD_COUNTRIES.filter((entry) => entry.continent === confederation).map((entry) => entry.country);
    const finalists = qualifiersByConfederation.get(confederation) ?? new Set<string>();
    const friendlyCountries = countries.filter((country) => !finalists.has(country));
    const random = randomFrom(stableSeed(`international-finals-friendly:${season}:${confederation}`));
    for (let index = friendlyCountries.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [friendlyCountries[index], friendlyCountries[swap]] = [friendlyCountries[swap], friendlyCountries[index]];
    }
    for (let pairIndex = 0; pairIndex < Math.floor(friendlyCountries.length / 2); pairIndex += 1) {
      fixtures.push(createInternationalFixture({
        id: `s${season}-intl-march-${confederation.replaceAll(" ", "-").toLowerCase()}-${pairIndex + 1}`,
        season,
        date: friendlyDate,
        confederation,
        homeCountry: friendlyCountries[pairIndex * 2],
        awayCountry: friendlyCountries[pairIndex * 2 + 1],
        competition: "International friendly",
      }));
    }
  }
  return finalDate;
}

function scheduleInternationalFinalsMatches(career: Career) {
  const fixtures = career.internationalFixtures ?? [];
  const semifinals = fixtures.filter((fixture) => fixture.competitionStage === "Semi-final" && fixture.played && fixture.winnerCountry);
  const confederations = [...new Set(semifinals.map((fixture) => fixture.confederation))];
  const existingStages = new Set(fixtures.filter((fixture) => fixture.competitionStage === "Final" || fixture.competitionStage === "Third-place").map((fixture) => `${fixture.confederation}:${fixture.competitionStage}`));
  const firstYear = 2026 + career.season - 1;
  const finalDate = nthWeekdayDate(firstYear + 1, 2, 3, 3);
  for (const confederation of confederations) {
    const matches = semifinals.filter((fixture) => fixture.confederation === confederation).sort((first, second) => first.id.localeCompare(second.id));
    if (matches.length < 2) continue;
    const first = matches[0];
    const second = matches[1];
    if (!existingStages.has(`${confederation}:Final`)) {
      fixtures.push(createInternationalFixture({
        id: `s${career.season}-nations-finals-${confederation.replaceAll(" ", "-").toLowerCase()}-final`, season: career.season, date: finalDate, confederation,
        homeCountry: first.winnerCountry!, awayCountry: second.winnerCountry!, competition: "Confederation Nations League Finals", competitionStage: "Final",
      }));
    }
    if (!existingStages.has(`${confederation}:Third-place`)) {
      const firstLoser = first.winnerCountry === first.homeCountry ? first.awayCountry : first.homeCountry;
      const secondLoser = second.winnerCountry === second.homeCountry ? second.awayCountry : second.homeCountry;
      fixtures.push(createInternationalFixture({
        id: `s${career.season}-nations-finals-${confederation.replaceAll(" ", "-").toLowerCase()}-third-place`, season: career.season, date: finalDate, confederation,
        homeCountry: firstLoser, awayCountry: secondLoser, competition: "Confederation Nations League Finals", competitionStage: "Third-place",
      }));
    }
  }
}

function internationalPlayerPools(career: Career) {
  const pools = new Map<string, Player[]>();
  for (const player of career.players) {
    if (!player.nationality || player.age < 16 || player.clubId === null || (player.injuryWeeksRemaining ?? 0) > 0) continue;
    const pool = pools.get(player.nationality) ?? [];
    pool.push(player);
    pools.set(player.nationality, pool);
  }
  for (const pool of pools.values()) pool.sort((first, second) => second.overall - first.overall || (second.internationalCaps ?? 0) - (first.internationalCaps ?? 0) || first.id.localeCompare(second.id));
  return pools;
}

function selectInternationalXI(squad: Player[]) {
  const remaining = [...squad];
  const eleven: Player[] = [];
  const take = (position: Position, count: number) => {
    for (let index = 0; index < count; index += 1) {
      const found = remaining.findIndex((player) => player.position === position);
      if (found < 0) continue;
      eleven.push(remaining.splice(found, 1)[0]);
    }
  };
  take("GK", 1);
  take("DEF", 4);
  take("MID", 3);
  take("FWD", 3);
  while (eleven.length < Math.min(11, squad.length)) eleven.push(remaining.shift()!);
  return eleven;
}

export function getInternationalCallups(career: Career, date?: string): InternationalCallup[] {
  const fixtures = career.internationalFixtures ?? [];
  const targetDate = date ?? fixtures.filter((fixture) => !fixture.played && fixture.date >= getCalendarDate(career)).map((fixture) => fixture.date).sort()[0];
  if (!targetDate) return [];
  const pools = internationalPlayerPools(career);
  const countries = new Set(fixtures.filter((fixture) => fixture.date === targetDate).flatMap((fixture) => [fixture.homeCountry, fixture.awayCountry]));
  return [...countries].map((country) => {
    const selected = (pools.get(country) ?? []).slice(0, 23);
    return { country, players: selected.filter((player) => player.clubId === career.clubId) };
  }).filter((callup) => callup.players.length > 0).sort((first, second) => first.country.localeCompare(second.country));
}

function poissonGoals(random: () => number, expected: number) {
  const threshold = Math.exp(-Math.max(0.1, expected));
  let product = 1;
  let count = 0;
  while (product > threshold && count < 6) {
    count += 1;
    product *= Math.max(Number.EPSILON, random());
  }
  return Math.max(0, count - 1);
}

export function simulateInternationalWindow(career: Career, date: string): Career {
  const next = structuredClone(career);
  const fixtures = next.internationalFixtures ?? [];
  const scheduled = fixtures.filter((fixture) => fixture.date === date && !fixture.played);
  if (!scheduled.length) return career;
  const clubPlayersByCountry = new Map<string, Set<string>>();
  const playerPools = internationalPlayerPools(next);

  for (const fixture of scheduled) {
    const homeSquad = (playerPools.get(fixture.homeCountry) ?? []).slice(0, 23);
    const awaySquad = (playerPools.get(fixture.awayCountry) ?? []).slice(0, 23);
    const homeXI = selectInternationalXI(homeSquad);
    const awayXI = selectInternationalXI(awaySquad);
    const nationalRating = (country: string, xi: Player[]) => {
      const fallback = 44 + stableSeed(`national-team:${country}`) % 31;
      const playerAverage = xi.length ? xi.reduce((sum, player) => sum + player.overall, 0) / xi.length : fallback;
      return playerAverage * 0.82 + fallback * 0.18;
    };
    const homeRating = nationalRating(fixture.homeCountry, homeXI);
    const awayRating = nationalRating(fixture.awayCountry, awayXI);
    const random = randomFrom(stableSeed(`${fixture.id}:${date}:result`));
    const difference = homeRating - awayRating + 2.2;
    const homeGoals = poissonGoals(random, Math.max(0.25, Math.min(2.7, 1.25 + difference / 34)));
    const awayGoals = poissonGoals(random, Math.max(0.2, Math.min(2.5, 1.05 - difference / 36)));
    const homeAppearances = [...homeXI, ...homeSquad.filter((player) => !homeXI.some((starter) => starter.id === player.id)).slice(0, 3)];
    const awayAppearances = [...awayXI, ...awaySquad.filter((player) => !awayXI.some((starter) => starter.id === player.id)).slice(0, 3)];
    const recordAppearances = (country: string, players: Player[]) => {
      const ids = clubPlayersByCountry.get(country) ?? new Set<string>();
      for (const player of players) {
        player.internationalCaps = (player.internationalCaps ?? 0) + 1;
        player.internationalGoals ??= 0;
        player.condition = Math.max(35, (player.condition ?? 100) - 4);
        if (player.clubId === next.clubId) ids.add(player.id);
      }
      clubPlayersByCountry.set(country, ids);
    };
    recordAppearances(fixture.homeCountry, homeAppearances);
    recordAppearances(fixture.awayCountry, awayAppearances);
    const scorerIds = (players: Player[], goals: number) => Array.from({ length: goals }, () => {
      if (!players.length) return undefined;
      const attackOptions = players.filter((player) => player.position === "FWD" || player.position === "MID");
      const scorer = (attackOptions.length ? attackOptions : players)[Math.floor(random() * (attackOptions.length || players.length))];
      scorer.internationalGoals = (scorer.internationalGoals ?? 0) + 1;
      return scorer.id;
    }).filter((id): id is string => Boolean(id));
    fixture.homeGoals = homeGoals;
    fixture.awayGoals = awayGoals;
    fixture.homeScorerIds = scorerIds(homeXI, homeGoals);
    fixture.awayScorerIds = scorerIds(awayXI, awayGoals);
    if (fixture.competitionStage && fixture.competitionStage !== "Group") {
      if (homeGoals === awayGoals) {
        const penaltyRandom = randomFrom(stableSeed(`${fixture.id}:${date}:shootout`));
        let homePenalties = 3 + Math.floor(penaltyRandom() * 3);
        let awayPenalties = 3 + Math.floor(penaltyRandom() * 3);
        if (homePenalties === awayPenalties) {
          const homeWinsShootout = homeRating - awayRating + (penaltyRandom() - 0.5) * 14 >= 0;
          if (homeWinsShootout) homePenalties += 1;
          else awayPenalties += 1;
        }
        fixture.homePenalties = homePenalties;
        fixture.awayPenalties = awayPenalties;
        fixture.winnerCountry = homePenalties > awayPenalties ? fixture.homeCountry : fixture.awayCountry;
      } else {
        fixture.winnerCountry = homeGoals > awayGoals ? fixture.homeCountry : fixture.awayCountry;
      }
    }
    fixture.played = true;
  }

  // `competitionGroup` also recognizes group fixtures in saves created before stage metadata existed.
  const groupFixtures = fixtures.filter((fixture) => fixture.competition === "Confederation Nations League" && (fixture.competitionStage === "Group" || Boolean(fixture.competitionGroup)));
  const finalsAlreadyScheduled = fixtures.some((fixture) => fixture.competitionStage === "Semi-final");
  if (!finalsAlreadyScheduled && groupFixtures.length > 0 && groupFixtures.every((fixture) => fixture.played)) {
    const keepFixtures = fixtures.filter((fixture) => !(fixture.window === "March" && fixture.competition === "International friendly" && !fixture.played));
    next.internationalFixtures = keepFixtures;
    scheduleInternationalFinals(next, keepFixtures);
  }
  if (scheduled.some((fixture) => fixture.competitionStage === "Semi-final")) {
    const allSemifinals = fixtures.filter((fixture) => fixture.competitionStage === "Semi-final");
    if (allSemifinals.length > 0 && allSemifinals.every((fixture) => fixture.played && fixture.winnerCountry)) scheduleInternationalFinalsMatches(next);
  }

  const calledUpIds = [...clubPlayersByCountry.values()].flatMap((ids) => [...ids]);
  const calledUpNames = calledUpIds.map((id) => next.players.find((player) => player.id === id)?.name).filter((name): name is string => Boolean(name));
  const windowName = scheduled[0].window;
  const qualifierCount = scheduled.filter((fixture) => fixture.competitionStage === "Group").length;
  const finalsCount = scheduled.filter((fixture) => fixture.competition === "Confederation Nations League Finals").length;
  const friendlyCount = scheduled.filter((fixture) => fixture.competition === "International friendly").length;
  const homeClub = getClub(next);
  const resultSummary = scheduled.slice(0, 4).map((fixture) => `${fixture.homeCountry} ${fixture.homeGoals}â€“${fixture.awayGoals} ${fixture.awayCountry}`).join(" Â· ");
  next.news.unshift({
    id: `international-${next.season}-${windowName.toLowerCase()}`,
    date: dateLabel(date),
    headline: calledUpNames.length ? `${calledUpNames.length} ${homeClub.name} players represent their countries` : finalsCount ? `${windowName} Nations League finals reach the next stage` : qualifierCount ? `${windowName} Nations League round concludes` : `${windowName} international friendlies conclude`,
    body: calledUpNames.length
      ? `${calledUpNames.slice(0, 5).join(", ")}${calledUpNames.length > 5 ? ` and ${calledUpNames.length - 5} more` : ""} appeared for their national teams. International duty is recorded in each player dossier. ${qualifierCount ? `${qualifierCount} Nations League group results update the continental tables.` : finalsCount ? `${finalsCount} Nations League finals matches were played; tied knockout matches are settled on penalties.` : `${friendlyCount} international friendlies were played.`} ${resultSummary}`
      : `${qualifierCount} Confederation Nations League group fixtures, ${finalsCount} finals fixtures and ${friendlyCount} friendlies were completed across ${new Set(scheduled.flatMap((fixture) => [fixture.homeCountry, fixture.awayCountry])).size} national teams. ${resultSummary}`,
    type: "match",
    source: "The International Desk",
    reliability: 100,
  });
  return next;
}

export function createCareerId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined") crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function createManagerContract(club: Club, managerReputation: number, season: number): ManagerContract {
  const clubReputation = Math.max(5, Math.min(100, club.reputation));
  const reputation = Math.max(20, Math.min(100, managerReputation));
  const term = reputation >= clubReputation + 18 ? 3 : reputation + 12 < clubReputation ? 1 : 2;
  const weeklyWage = Math.round((500 + clubReputation * clubReputation * 8 + reputation * 25) / 250) * 250;
  return {
    clubId: club.id,
    weeklyWage,
    startSeason: season,
    endSeason: season + term - 1,
    targetPosition: club.targetPosition,
  };
}

function createManagerCareerAppointment(careerId: string, club: Club, season: number, round: number, sequence: number, contract?: ManagerContract): ManagerCareerAppointment {
  return {
    id: `${careerId}:appointment:${sequence}:${club.id}`,
    clubId: club.id,
    clubName: club.name,
    city: club.city,
    country: club.country ?? club.region,
    leagueId: club.leagueId,
    startSeason: season,
    startRound: round,
    endSeason: null,
    endRound: null,
    endReason: null,
    matches: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    ...(contract ? { contract: { ...contract } } : {}),
    seasons: [],
  };
}

function migrateManagerCareerHistory(career: Career): ManagerCareerAppointment[] {
  const appointments: ManagerCareerAppointment[] = [];
  const legacySeasons = [...career.history].sort((first, second) => first.season - second.season);
  for (const result of legacySeasons) {
    const club = career.clubs.find((item) => item.name === result.club);
    if (!club) continue;
    let appointment = appointments.at(-1);
    if (!appointment || appointment.clubId !== club.id) {
      if (appointment && appointment.endSeason === null) {
        appointment.endSeason = Math.max(appointment.startSeason, result.season - 1);
        appointment.endReason = "Historical";
      }
      appointment = createManagerCareerAppointment(career.id, club, result.season, 1, appointments.length);
      appointments.push(appointment);
    }
    const league = leagueDefinition(club.leagueId);
    appointment.seasons.push({
      season: result.season,
      leagueId: club.leagueId,
      leagueName: league.name,
      position: result.position,
      clubCount: league.clubs,
      points: result.points,
      wins: result.wins,
      draws: 0,
      losses: 0,
      champion: result.position === 1,
      promoted: false,
      relegated: false,
      recordTracked: false,
    });
    appointment.wins += result.wins;
    appointment.endSeason = result.season;
    appointment.endReason = "Historical";
  }

  const lastAppointment = appointments.at(-1);
  if (career.unemployed) {
    const dismissedAppointment = lastAppointment?.clubId === career.clubId
      ? lastAppointment
      : createManagerCareerAppointment(career.id, getClub(career), career.season, career.round, appointments.length);
    if (dismissedAppointment !== lastAppointment) appointments.push(dismissedAppointment);
    dismissedAppointment.endSeason = career.season;
    dismissedAppointment.endRound = career.round;
    dismissedAppointment.endReason = "Dismissed";
  } else if (lastAppointment?.clubId === career.clubId) {
    lastAppointment.endSeason = null;
    lastAppointment.endRound = null;
    lastAppointment.endReason = null;
  } else {
    appointments.push(createManagerCareerAppointment(career.id, getClub(career), career.season, career.round, appointments.length));
  }
  return appointments;
}

function activeManagerCareerAppointment(career: Career) {
  return [...(career.managerCareerHistory ?? [])].reverse().find((appointment) => appointment.clubId === career.clubId && appointment.endSeason === null);
}

function recordManagerCareerMatch(career: Career, result: "win" | "draw" | "loss") {
  const appointment = activeManagerCareerAppointment(career);
  if (!appointment) return;
  appointment.matches += 1;
  if (result === "win") appointment.wins += 1;
  else if (result === "draw") appointment.draws += 1;
  else appointment.losses += 1;
}

function endManagerCareerAppointment(career: Career, reason: ManagerCareerAppointment["endReason"], round = career.round, season = career.season) {
  const appointment = activeManagerCareerAppointment(career);
  if (!appointment) return;
  appointment.endSeason = season;
  appointment.endRound = round;
  appointment.endReason = reason;
}

function createPreCareerHistorySeedFromClubs(seeds: { short: string; name: string; leagueId: string; country?: string; region: string; reputation: number }[]) {
  return getPreCareerHistorySeed(seeds.map((club): HistoricalClubSeed => ({
    id: club.short,
    name: club.name,
    leagueId: club.leagueId,
    country: club.country ?? "England",
    region: club.region,
    reputation: club.reputation,
  })));
}

function defaultPreCareerHistorySeed(careerClubs: Club[], managedClubId: string) {
  const presentIds = new Set(careerClubs.map((club) => club.id));
  const managedSeed = WORLD_CLUB_SEED_BY_SHORT.get(managedClubId);
  const foreignCountry = (managedSeed && presentIds.has(managedClubId) ? managedSeed.country : undefined)
    ?? WORLD_CLUB_SEEDS.find((seed) => presentIds.has(seed.short))?.country;
  const seeds = [...CLUB_SEEDS, ...WORLD_CLUB_SEEDS.filter((seed) => seed.country === foreignCountry)];
  return createPreCareerHistorySeedFromClubs(seeds.filter((seed) => presentIds.has(seed.short)));
}

export function createCareer(manager: string, chosenClubId: string): Career {
  const difficulty = readGameSettings().difficulty;
  const openingFundsFactor = difficulty === "Relaxed" ? 1.25 : difficulty === "Challenging" ? 0.78 : 1;
  const boardTrustAdjustment = difficulty === "Relaxed" ? 10 : difficulty === "Challenging" ? -8 : 0;
  const internationalChoice = WORLD_CLUB_SEED_BY_SHORT.get(chosenClubId);
  const careerSeeds = internationalChoice
    ? [...CLUB_SEEDS, ...WORLD_CLUB_SEEDS.filter((club) => club.country === internationalChoice.country)]
    : CLUB_SEEDS;
  const premierLeagueRank = new Map(careerSeeds.filter((club) => club.leagueId === "premier")
    .sort((first, second) => second.reputation - first.reputation || first.short.localeCompare(second.short))
    .map((club, index) => [club.short, index + 1]));
  const clubIds = careerSeeds.map((club) => club.short);
  const chosenIndex = Math.max(0, clubIds.indexOf(chosenClubId));
  const clubs: Club[] = careerSeeds.map((club, index) => {
    const league = leagueDefinition(club.leagueId);
    const economy = leagueEconomy(league.tier);
    const reputationScale = Math.max(0.72, Math.min(1.38, 0.58 + club.reputation / 125));
    const weeklyBudget = Math.round(economy.weeklyWageBudget * reputationScale / 10_000) * 10_000;
    const initialCapacity = club.capacity;
    const identity = STADIUM_IDENTITIES[index % STADIUM_IDENTITIES.length];
    const maximumDefaultTiers = initialCapacity < 8_000 ? 1 : initialCapacity < 25_000 ? 2 : initialCapacity < 45_000 ? 3 : 4;
    const standTiers = Object.fromEntries(Object.entries(identity.tiers).map(([side, tier]) => [side, Math.min(maximumDefaultTiers, tier)])) as StandTiers;
    const story = makeClubStory(club, index);
    const personnel = createClubPersonnel(club.short, club.name, staffStartIndexForClub(club.short));
    const stadiumName = index < STADIUM_IDENTITIES.length ? identity.name : `${club.city} ${["Park", "Ground", "Lane", "Stadium", "Field", "End"][index % 6]}`;
    const standDesigns = defaultStandDesigns(identity.architecture, club.short);
    const boxes = Math.max(2, Math.round(club.reputation / 5));
    return {
      id: club.short,
      name: club.name,
      shortName: club.short,
      city: club.city,
      leagueId: club.leagueId,
      region: club.region,
      foundedYear: story.foundingYear,
      nickname: story.nickname,
      bio: story.bio,
      rivals: nearbyRivals(club, careerSeeds),
      history: story.history,
      country: club.country ?? "England",
      colors: club.colors,
      reputation: club.reputation,
      targetPosition: Math.max(1, Math.min(league.clubs, Math.round(league.clubs * (club.reputation >= 70 ? 0.28 : club.reputation >= 50 ? 0.5 : 0.57)))),
      stadium: {
        name: stadiumName,
        capacity: initialCapacity,
        tiers: Math.max(...Object.values(standTiers)),
        standing: initialCapacity < 15000,
        roof: identity.roof,
        corners: Object.values(identity.corners).every(Boolean),
        seats: initialCapacity > 12000,
        boxes,
        floodlights: 2,
        pitchQuality: 3,
        drainage: 55,
        carPark: index < 5,
        superstore: index < 3,
        restaurant: index < 2,
        hotel: false,
        standTiers,
        standDesigns,
        standFacades: defaultStandFacades(standDesigns),
        standFrontages: defaultStandFrontages(),
        standSeatColors: defaultStandSeatColors(club.colors[0]),
        standNames: defaultStandNames(stadiumName),
        standRoofs: defaultStandRoofs(identity.roof),
        executiveBoxesBySide: defaultExecutiveBoxes(boxes),
        cornerStands: identity.corners,
        underfloorHeating: false,
        pitchSurface: "Natural grass",
        pitchCondition: 82,
        groundskeepingLevel: 1,
        carParkLevel: index < 5 ? 1 : 0,
        superstoreLevel: index < 3 ? 1 : 0,
        restaurantLevel: index < 2 ? 1 : 0,
        hotelLevel: 0,
        trainingCentreLevel: 0,
        trainingPitchesLevel: 0,
        academyCampusLevel: 0,
        youthStadiumLevel: 0,
        fanZoneLevel: 0,
        museumLevel: 0,
        transportHubLevel: 0,
        concourseLevel: 1,
        scoreboardLevel: 1,
        ledBoardsLevel: 0,
        securityLevel: 1,
        architecture: identity.architecture,
        siteSetting: getStadiumSiteSetting(club.short, club.city, club.region, club.country ?? "England"),
        acquiredLand: [],
        project: null,
      },
      balance: Math.max(350_000, Math.round(economy.openingBalance * reputationScale * openingFundsFactor)),
      transferBudget: Math.max(75_000, Math.round(economy.startingTransferBudget * reputationScale * openingFundsFactor)),
      wageBudget: weeklyBudget,
      debt: 0,
      boardTrust: Math.max(10, Math.min(95, 62 + Math.max(0, 5 - Math.abs(index - chosenIndex)) * 2 + boardTrustAdjustment)),
      supporterConfidence: 58 + Math.round((club.reputation - 52) / 5),
      supporterGroups: createSupporterGroups(club.short, initialCapacity, club.reputation, 58 + Math.round((club.reputation - 52) / 5)),
      supporterInitiativeSeasons: {},
      ticketPrice: getStandardTicketPrice(club.reputation),
      dna: createClubDNA(club.short, club.name, club.reputation),
      sponsor: story.sponsor,
      sponsorAnnual: Math.round(club.reputation * 14000),
      sponsorOffer: null,
      badge: createClubBadge(club.short, club.colors, story.foundingYear),
      sponsorContracts: [{ id: `legacy-${club.short}`, company: story.sponsor, slot: "shirt", annual: Math.round(club.reputation * 14000), yearsRemaining: 2, signedSeason: 1 }],
      sponsorOffers: [],
      staff: personnel.staff,
      board: personnel.board,
      responsibilities: defaultClubResponsibilities(personnel.staff, personnel.board),
      tacticalFamiliarity: 55,
      aiTactics: createAIClubTactics(club.short, club.reputation),
      ownerWealth: club.leagueId === "premier"
        ? (premierLeagueRank.get(club.short) ?? 20) <= 6
          ? [18_000_000_000, 15_000_000_000, 12_000_000_000, 9_000_000_000, 7_000_000_000, 5_000_000_000][(premierLeagueRank.get(club.short) ?? 6) - 1]
          : 1_000_000_000 + (stableSeed(`${club.short}:owner`) % 2_500_000_000)
        : 0,
      academyLevel: club.reputation >= 70 ? 5 : club.reputation >= 55 ? 3 : 1,
      trainingLevel: club.reputation >= 70 ? 5 : club.reputation >= 55 ? 3 : 1,
      scoutLevel: club.reputation >= 70 ? 3 : 1,
    };
  });
  const preCareerHistorySeed = createPreCareerHistorySeedFromClubs(careerSeeds);
  const historicalImpactByClub = new Map(getPreCareerClubImpacts(preCareerHistorySeed).map((impact) => [impact.clubId, impact]));
  const activeClubIds = new Set(clubs.map((team) => team.id));
  for (const team of clubs) {
    const impact = historicalImpactByClub.get(team.id);
    if (!impact) continue;
    const change = impact.reputationChange;
    team.reputation = Math.max(20, Math.min(95, team.reputation + change));
    const league = leagueDefinition(team.leagueId);
    team.targetPosition = Math.max(1, Math.min(league.clubs, Math.round(league.clubs * (team.reputation >= 70 ? 0.28 : team.reputation >= 50 ? 0.5 : 0.57))));
    team.supporterConfidence = Math.max(20, Math.min(95, team.supporterConfidence + Math.round(change * 1.4)));
    const historicEconomyFactor = Math.max(0.9, Math.min(1.1, 1 + change * 0.012));
    team.balance = Math.round(team.balance * historicEconomyFactor);
    team.transferBudget = Math.round(team.transferBudget * historicEconomyFactor);
    team.sponsorAnnual = Math.round(team.sponsorAnnual * historicEconomyFactor);
    team.wageBudget = Math.round(team.wageBudget * historicEconomyFactor / 10_000) * 10_000;
    const historicRivals = impact.historicRivals.filter((id) => activeClubIds.has(id));
    team.rivals = [...new Set([...(team.rivals ?? []), ...historicRivals])].slice(0, 5);
  }

  const players: Player[] = [];
  const rosterPositions: Position[] = ["GK", "GK", "DEF", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "MID", "FWD", "FWD", "FWD", "FWD", "FWD"];
  for (const [clubIndex, club] of clubs.entries()) {
    const random = randomFrom(74821 + clubIndex * 41);
    const wageMultiplier = leagueEconomy(leagueDefinition(club.leagueId).tier).playerWageMultiplier;
    const leagueTier = leagueDefinition(club.leagueId).tier;
    const base = playerRatingBase(club.reputation, leagueTier);
    const domesticShare = domesticNationalityShare(club.country ?? "England", leagueTier, club.reputation);
    rosterPositions.forEach((position, playerIndex) => {
      const player = createPlayer(`${club.id}-${String(playerIndex + 1).padStart(2, "0")}`, club.id, position, base, random, club.country ?? "England", domesticShare);
      player.wage = Math.round(player.wage * wageMultiplier / 50) * 50;
      players.push(player);
    });
    for (let index = 0; index < 2; index += 1) {
      const youth = createPlayer(`${club.id}-youth-${index + 1}`, club.id, (["DEF", "MID", "FWD", "GK"] as Position[])[(clubIndex + index) % 4], Math.max(24, base - 17), random, club.country ?? "England", 0.97);
      youth.age = 15 + index;
      youth.leadership = leadershipForPlayer(youth.id, youth.age, youth.personality);
      youth.overall = Math.max(24, 25 + Math.round(youth.age * 0.9) + Math.floor(random() * 7));
      youth.potential = Math.min(91, youth.overall + 23 + Math.floor(random() * 20));
      youth.wage = 0;
      youth.value = Math.max(0, youth.overall * 500);
      youth.contractYears = youth.age >= 16 ? 2 : 0;
      youth.squadLevel = squadLevelForAge(youth.age);
      refreshPlayerProfile(youth, 1);
      players.push(youth);
    }
  }
  // Every club starts with a real academy pathway. The manager's club gets a
  // deeper view of its intake, but AI clubs must have comparable age groups so
  // their line-ups do not become empty or artificially weak as seasons pass.
  for (const [academyClubIndex, academyTeam] of clubs.entries()) {
    const academyRandom = randomFrom(41573 + academyClubIndex * 29);
    const academyAges = Array.from({ length: 16 }, (_, index) => index + 5);
    const leagueTier = leagueDefinition(academyTeam.leagueId).tier;
    const academyQuality = Math.max(-3, Math.min(5, (academyTeam.academyLevel - 2) * 1.5 + (5 - leagueTier) * 0.25));
    academyAges.forEach((age, ageIndex) => {
      for (let intake = 0; intake < 3; intake += 1) {
        const playerIndex = ageIndex * 3 + intake;
        const position = (["GK", "DEF", "MID", "FWD"] as Position[])[(ageIndex + intake) % 4];
        const youth = createPlayer(`academy-${academyTeam.id}-${playerIndex + 1}`, academyTeam.id, position, 35 + Math.floor(age * 0.65) + Math.floor(academyRandom() * 5), academyRandom, academyTeam.country, 0.97);
        youth.age = age;
        youth.leadership = leadershipForPlayer(youth.id, youth.age, youth.personality);
        youth.overall = Math.max(18, Math.min(62, Math.round(12 + age * 1.55 + academyRandom() * 7 + academyQuality)));
        youth.potential = Math.min(91, youth.overall + 20 + Math.floor(academyRandom() * 18));
        youth.wage = 0;
        youth.value = 0;
        youth.contractYears = age >= 16 ? 2 : 0;
        youth.squadLevel = squadLevelForAge(age);
        youth.managerRapport = 55;
        refreshPlayerProfile(youth, 1);
        players.push(youth);
      }
    });
  }
  for (let index = 0; index < 16; index += 1) {
    const random = randomFrom(9200 + index * 97);
    const position = (["GK", "DEF", "MID", "FWD"] as Position[])[index % 4];
    const player = createPlayer(`free-${index + 1}`, `free-${index + 1}`, position, 52 + Math.floor(random() * 14), random);
    player.clubId = null;
    player.contractYears = 0;
    players.push(player);
  }
  const scoutPoolRandom = randomFrom(77241 + chosenIndex * 103);
  const scoutPoolClub = careerSeeds[chosenIndex]?.short ?? CLUB_SEEDS[0].short;
  const scoutPoolCountry = careerSeeds[chosenIndex]?.country ?? "England";
  for (let index = 0; index < 16; index += 1) {
    const age = 5 + (index % 16);
    const position = (["GK", "DEF", "MID", "FWD"] as Position[])[index % 4];
    const prospect = createPlayer(`scout-${scoutPoolClub}-${index + 1}`, `scout-${scoutPoolClub}`, position, 34 + age * 0.7, scoutPoolRandom, scoutPoolCountry, 0.94);
    prospect.age = age;
    prospect.leadership = leadershipForPlayer(prospect.id, prospect.age, prospect.personality);
    prospect.overall = Math.max(16, Math.round(15 + age * 1.7 + scoutPoolRandom() * 8));
    prospect.potential = Math.min(91, prospect.overall + 24 + Math.floor(scoutPoolRandom() * 20));
    prospect.wage = 0;
    prospect.value = 0;
    prospect.contractYears = 0;
    prospect.clubId = null;
    prospect.squadLevel = squadLevelForAge(age);
    prospect.managerRapport = 50;
    refreshPlayerProfile(prospect, 1);
    players.push(prospect);
  }

  const club = clubs.find((item) => item.id === chosenClubId) ?? clubs[0];
  for (const player of players) {
    player.personality ??= personalityForPlayer(player.id);
    player.professionalism ??= professionalismForPlayer(player.id, player.personality);
  }
  const selection = createStartingXI(players, club.id, "4-3-3");
  for (const team of clubs) {
    const seniorPlayers = players.filter((player) => player.clubId === team.id && player.age >= 16)
      .sort((a, b) => (b.leadership ?? 50) + b.age * 0.25 - ((a.leadership ?? 50) + a.age * 0.25) || a.id.localeCompare(b.id));
    team.captainId = seniorPlayers[0]?.id;
    team.viceCaptainId = seniorPlayers.find((player) => player.id !== team.captainId)?.id;
    team.dressingRoomTension = 8 + stableSeed(`${team.id}:dressing-room`) % 9;
    team.trainingCulture ??= defaultTrainingCulture(team.id, team.reputation);
  }
  const playersByClub = groupPlayersByClub(players);
  const playerRelationships = clubs.flatMap((team) => createClubRelationships(playersByClub.get(team.id) ?? [], team.id));
  const id = createCareerId();
  const managerReputation = 48;
  const initialManagerContract = createManagerContract(club, managerReputation, 1);
  const domesticCup = createDomesticCupSeason(1, clubs, club.country);
  const continental = createContinentalCompetitions(1, clubs);
  const career: Career = {
    schemaVersion: 49,
    ownershipCareer: null,
    id,
    saveName: null,
    timelineOrigin: null,
    timelineDepth: 0,
    preCareerHistorySeed,
    manager: manager.trim() || "Alex Morgan",
    clubId: club.id,
    season: 1,
    round: 1,
    calendarDate: "2026-07-01",
    managerLeave: null,
    clubs,
    players,
    playerRelationships,
    tacticalSystems: [],
    activeTacticalSystemId: null,
    fixtures: generateCareerFixtures(1, clubs),
    domesticCup: domesticCup.cup,
    domesticCupFixtures: domesticCup.fixtures,
    domesticCupHistory: [],
    continentalCompetitions: continental.competitions,
    continentalFixtures: continental.fixtures,
    continentalHistory: [],
    internationalFixtures: generateInternationalFixtures(1),
    internationalArchive: [],
    formation: "4-3-3",
    mentality: "Balanced",
    style: club.dna?.tacticalIdentity ?? "Possession",
    lineup: selection,
    finance: [{ date: "01 Jul 2026", label: "Season opening balance", amount: club.balance }],
    news: [{ id: "welcome", date: "01 Jul", headline: `${club.name} unveil ${manager.trim() || "Alex Morgan"}`, body: "A new era starts at the ground. The board expects a competitive first season.", type: "club" }],
    awardHistory: [],
    leagueHistory: [],
    history: [],
    managerHistory: [],
    managerCareerHistory: [createManagerCareerAppointment(id, club, 1, 1, 0, initialManagerContract)],
    managerContract: initialManagerContract,
    managerReputation,
    unemployed: false,
    lastReport: null,
    kit: { home: club.colors[0], away: "#f1f4ef", third: "#d5ad51", trim: club.colors[1] },
    kitDesignDetails: defaultKitDesignDetails({ home: club.colors[0], away: "#f1f4ef", third: "#d5ad51", trim: club.colors[1] }),
    pressure: 18,
    winlessRun: 0,
    tacticalFamiliarity: 55,
    pressingIntensity: 55,
    defensiveLine: 50,
    passingTempo: 50,
    attackingWidth: 50,
    matchMode: "Highlights",
    activeMatch: null,
    teamTalk: "Encouraging",
    kitDesignReady: false,
    kitPatterns: { home: "Engineered Grid", away: "Clean Block", third: "Pixel Fade" },
    kitCollectionSeason: 0,
    scoutingReports: [],
    inboxReadIds: [],
    pressConferenceResponses: {},
    incomingTransferOffers: [],
    staffChanges: {},
  };
  runSummerTransferWindow(career);
  for (const player of career.players) {
    player.personality ??= personalityForPlayer(player.id);
    player.professionalism ??= professionalismForPlayer(player.id, player.personality);
  }
  career.setPiecePlan = getSetPiecePlan(career);
  return career;
}

function createStartingXI(players: Player[], clubId: string, formation: string, clubPlayers?: Player[]) {
  const selectionRating = (player: Player) => player.overall + getPlayerConditionModifier(player.condition ?? 100) + (player.morale - 60) * 0.025;
  const available = (clubPlayers ?? players.filter((player) => player.clubId === clubId)).filter((player) => player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0).sort((a, b) => selectionRating(b) - selectionRating(a));
  const lineup: Player[] = [];
  for (const position of getFormationSlots(formation)) {
    const matchIndex = available.findIndex((player) => player.position === position);
    const chosen = available.splice(matchIndex >= 0 ? matchIndex : 0, 1)[0];
    if (chosen) lineup.push(chosen);
  }
  return lineup.map((player) => player.id);
}

const AI_STYLE_ATTRIBUTES: Record<FootballStyle, (keyof PlayerAttributes)[]> = {
  Possession: ["passing", "vision", "dribbling", "composure"],
  "High press": ["stamina", "physical", "defending", "tackling"],
  "Counter attack": ["pace", "dribbling", "finishing", "vision"],
};

const AI_STYLE_ROLES: Record<FootballStyle, string[]> = {
  Possession: ["Playmaker", "Holding midfielder", "Ball-playing defender", "Sweeper keeper"],
  "High press": ["Pressing forward", "Box-to-box", "Wing-back", "Wide midfielder"],
  "Counter attack": ["Inside forward", "Pressing forward", "Target forward", "Wing-back"],
};

/**
 * AI managers pick from their own available senior squad. Current tactical
 * identity, role familiarity, fitness and relevant attributes shape selection;
 * opponents' hidden player ratings are never consulted.
 */
export function getAIManagerStartingXI(career: Career, clubId: string, playersByClub?: Map<string, Player[]>) {
  const club = getClub(career, clubId);
  const tactics = club.aiTactics ?? createAIClubTactics(club.id, club.reputation);
  const managerAbility = (club.staff ?? []).find((person) => person.role === "First-Team Manager")?.ability ?? 50;
  const style = tactics.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const styleAttributes = AI_STYLE_ATTRIBUTES[style];
  const styleRoles = AI_STYLE_ROLES[style];
  const tacticalWeight = 0.035 + managerAbility * 0.00045;
  const score = (player: Player) => {
    const attributes = player.attributes;
    const tacticalAttributeAverage = styleAttributes.reduce((sum, attribute) => sum + (attributes?.[attribute] ?? 50), 0) / styleAttributes.length;
    const roleBonus = styleRoles.includes(player.role ?? "") ? 0.8 + managerAbility * 0.012 : 0;
    const roleLearning = ((player.roleFamiliarity ?? 55) - 55) * 0.018;
    return player.overall
      + getPlayerConditionModifier(player.condition ?? 100)
      + (player.morale - 60) * 0.025
      + (tacticalAttributeAverage - 50) * tacticalWeight
      + roleBonus
      + roleLearning;
  };
  const eligible = (playersByClub?.get(clubId) ?? career.players.filter((player) => player.clubId === clubId))
    .filter((player) => player.clubId === clubId && player.age >= 16 && !player.retired && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0);
  const available = [...eligible];
  const selected: Player[] = [];
  for (const position of getFormationSlots(tactics.formation)) {
    const naturalOptions = available.filter((player) => player.position === position);
    const pool = naturalOptions.length ? naturalOptions : available;
    pool.sort((first, second) => score(second) - score(first) || first.id.localeCompare(second.id));
    const chosen = pool[0];
    if (!chosen) continue;
    selected.push(chosen);
    available.splice(available.findIndex((player) => player.id === chosen.id), 1);
  }
  return selected;
}

export function getPlayerConditionModifier(condition: number) {
  const normalized = Math.max(0, Math.min(100, Number.isFinite(condition) ? condition : 100));
  return (normalized - 100) * 0.045;
}

export function squadLevelForAge(age: number): SquadLevel {
  if (age <= 8) return "Foundation";
  if (age <= 11) return "Academy";
  if (age <= 15) return "U16";
  if (age <= 17) return "U18";
  if (age <= 20) return "Reserves";
  return "First team";
}

function groupPlayersByClub(players: Player[]) {
  const playersByClub = new Map<string, Player[]>();
  for (const player of players) {
    if (!player.clubId) continue;
    const roster = playersByClub.get(player.clubId) ?? [];
    roster.push(player);
    playersByClub.set(player.clubId, roster);
  }
  return playersByClub;
}

function createClubRelationships(players: Player[], clubId: string): PlayerRelationship[] {
  const squad = players.filter((player) => player.age >= 16);
  if (squad.length < 4) return [];
  const links: PlayerRelationship[] = [];
  const add = (first: Player | undefined, second: Player | undefined, type: PlayerRelationship["type"], seed: string) => {
    if (!first || !second || first.id === second.id) return;
    links.push({ playerId: first.id, linkedPlayerId: second.id, type, strength: 48 + stableSeed(`${seed}:${first.id}:${second.id}`) % 49 });
  };
  const senior = [...squad].filter((player) => player.age >= 24).sort((a, b) => b.age - a.age || stableSeed(`${clubId}:${a.id}:mentor`) - stableSeed(`${clubId}:${b.id}:mentor`));
  const younger = [...squad].filter((player) => player.age <= 23).sort((a, b) => a.age - b.age || stableSeed(`${clubId}:${a.id}:mentee`) - stableSeed(`${clubId}:${b.id}:mentee`));
  add(senior[0] ?? [...squad].sort((a, b) => b.age - a.age)[0], younger.find((player) => player.id !== senior[0]?.id) ?? squad.find((player) => player.id !== senior[0]?.id), "Mentor", clubId);
  const shuffled = [...squad].sort((a, b) => stableSeed(`${clubId}:${a.id}:social`) - stableSeed(`${clubId}:${b.id}:social`));
  add(shuffled[0], shuffled[1], "Friend", clubId);
  add(shuffled[2], shuffled[3], "Rival", clubId);
  return links;
}

function refreshPlayerRelationships(career: Career) {
  const playersByClub = groupPlayersByClub(career.players);
  const activePlayers = new Map(career.players.filter((player) => player.clubId).map((player) => [player.id, player.clubId!]));
  const relationships = (career.playerRelationships ?? []).filter((link) => activePlayers.get(link.playerId) === activePlayers.get(link.linkedPlayerId) && activePlayers.has(link.playerId));
  const known = new Set(relationships.map((link) => `${link.playerId}:${link.linkedPlayerId}:${link.type}`));
  for (const club of career.clubs) {
    for (const link of createClubRelationships(playersByClub.get(club.id) ?? [], club.id)) {
      const key = `${link.playerId}:${link.linkedPlayerId}:${link.type}`;
      if (!known.has(key)) {
        relationships.push(link);
        known.add(key);
      }
    }
  }
  career.playerRelationships = relationships;
}

function initialLeader(clubId: string, players: Player[], excludedId?: string) {
  return players.filter((player) => player.clubId === clubId && player.age >= 16 && player.id !== excludedId)
    .sort((a, b) => (b.leadership ?? 50) + b.age * 0.25 - ((a.leadership ?? 50) + a.age * 0.25) || a.id.localeCompare(b.id))[0];
}

export function normalizeCareer(career: Career): Career {
  let next = structuredClone(career);
  const existingClubIds = new Set(next.clubs.map((club) => club.id));
  const managedWorldCountry = WORLD_CLUB_SEED_BY_SHORT.get(next.clubId)?.country
    ?? WORLD_LEAGUES.find((league) => next.clubs.some((club) => club.id === next.clubId && club.leagueId === league.id))?.country;
  const requiredSeedIds = [
    ...ENGLISH_CLUB_SEEDS.map((seed) => seed.short),
    ...WORLD_CLUB_SEEDS.filter((seed) => seed.country === managedWorldCountry).map((seed) => seed.short),
  ];
  const missingSeedIds = requiredSeedIds.filter((id) => !existingClubIds.has(id));
  if (missingSeedIds.length > 0) {
    const legacyClubIds = new Set(next.clubs.map((club) => club.id));
    const legacyPlayerIds = new Set(next.players.map((player) => player.id));
    const baseline = createCareer(next.manager, next.clubId);
    const migratedSeason = next.season + (next.round > 1 ? 1 : 0);
    const clubs = baseline.clubs.map((baseClub) => {
      const oldClub = next.clubs.find((club) => club.id === baseClub.id);
      if (!oldClub) return baseClub;
      const refreshWorldIdentity = Boolean(managedWorldCountry && baseClub.country === managedWorldCountry && baseClub.id !== next.clubId);
      return {
        ...baseClub,
        ...oldClub,
        ...(refreshWorldIdentity ? {
          name: baseClub.name,
          shortName: baseClub.shortName,
          city: baseClub.city,
          country: baseClub.country,
          colors: baseClub.colors,
          reputation: baseClub.reputation,
          targetPosition: baseClub.targetPosition,
          foundedYear: baseClub.foundedYear,
          nickname: baseClub.nickname,
          bio: baseClub.bio,
          rivals: baseClub.rivals,
          history: baseClub.history,
          badge: oldClub.badge ? { ...oldClub.badge, colors: baseClub.colors } : baseClub.badge,
        } : {}),
        leagueId: oldClub.leagueId ?? baseClub.leagueId,
        region: baseClub.region,
      };
    });
    const players = [
      ...baseline.players.filter((player) => !legacyClubIds.has(player.clubId ?? "") && !legacyPlayerIds.has(player.id)),
      ...next.players,
    ];
    next = {
      ...baseline,
      ...next,
      schemaVersion: 16,
      season: migratedSeason,
      round: 1,
      calendarDate: `${2026 + migratedSeason - 1}-07-01`,
      managerLeave: null,
      clubs,
      players,
      fixtures: generateCareerFixtures(migratedSeason, clubs),
      ...(() => {
        const domesticCup = createDomesticCupSeason(migratedSeason, clubs, clubs.find((club) => club.id === next.clubId)?.country ?? "England");
        return { domesticCup: domesticCup.cup, domesticCupFixtures: domesticCup.fixtures };
      })(),
      history: [...next.history],
      lastReport: null,
      news: [{ id: `structure-${migratedSeason}`, date: "01 Jul", headline: managedWorldCountry ? "The national pyramid expands" : "The English league pyramid expands", body: managedWorldCountry ? "A second national division adds promotion and relegation routes, more local rivals and full squads across both tiers. Your club and career history carry on into the new campaign." : "A full seven-division national and regional pyramid is now in place. The manager keeps their club, squad and finances as the new campaign begins.", type: "club" }, ...next.news],
    };
    refreshPlayerRelationships(next);
  }
  if ((next.schemaVersion ?? 1) < 2) {
    const oldDefaultXI = next.players.filter((player) => player.clubId === next.clubId && player.age >= 16).sort((a, b) => b.overall - a.overall).slice(0, 11).map((player) => player.id);
    if (next.lineup.length === oldDefaultXI.length && next.lineup.every((playerId, index) => playerId === oldDefaultXI[index])) {
      next.lineup = createStartingXI(next.players, next.clubId, next.formation);
    }
    next.schemaVersion = 2;
  }
  next.transferHistory ??= [];
  next.transferInstallments ??= [];
  next.managerHistory ??= [];
  next.managerReputation ??= 48;
  if (!next.managerCareerHistory?.length) next.managerCareerHistory = migrateManagerCareerHistory(next);
  else if (!next.unemployed && !activeManagerCareerAppointment(next)) {
    next.managerCareerHistory.push(createManagerCareerAppointment(next.id, getClub(next), next.season, next.round, next.managerCareerHistory.length));
  }
  if (next.unemployed) next.managerContract = null;
  else if (!next.managerContract || next.managerContract.clubId !== next.clubId) next.managerContract = createManagerContract(getClub(next), next.managerReputation, next.season);
  const activeAppointment = activeManagerCareerAppointment(next);
  if (activeAppointment && next.managerContract) activeAppointment.contract ??= { ...next.managerContract };
  next.playerLoans ??= [];
  next.winterTransferSeasons ??= [];
  next.matchArchive ??= [];
  next.awardHistory ??= [];
  next.domesticCupHistory ??= [];
  next.continentalHistory ??= [];
  if (!next.domesticCup) {
    const currentDate = getCalendarDate(next);
    const country = getClub(next).country;
    const scheduledCup = createDomesticCupSeason(next.season, next.clubs, country);
    const cup = scheduledCup.fixtures[0]?.date && scheduledCup.fixtures[0].date >= currentDate
      ? scheduledCup
      : createDomesticCupSeason(next.season, next.clubs, country, currentDate);
    next.domesticCup = cup.cup;
    next.domesticCupFixtures = cup.fixtures;
  } else next.domesticCupFixtures ??= [];
  if (!Array.isArray(next.continentalCompetitions) || !Array.isArray(next.continentalFixtures)) {
    const scheduledContinental = createContinentalCompetitions(next.season, next.clubs, next.leagueHistory ?? []);
    const firstDate = scheduledContinental.fixtures[0]?.date;
    if (firstDate && firstDate >= getCalendarDate(next)) {
      next.continentalCompetitions = scheduledContinental.competitions;
      next.continentalFixtures = scheduledContinental.fixtures;
    } else {
      next.continentalCompetitions = [];
      next.continentalFixtures = [];
      next.news.unshift({ id: `continental-calendar-migration-s${next.season}`, date: dateLabel(getCalendarDate(next)), headline: "Continental qualifiers confirmed for next season", body: "The new continental club schedule was introduced after this seasonâ€™s opening qualifying round. Clubs will begin their regional competitions from the opening weeks next season.", type: "club" });
    }
  } else next.continentalFixtures ??= [];
  const historySeed = next.preCareerHistorySeed;
  const historyTeams = Array.isArray(historySeed?.teams) ? historySeed.teams.flatMap((team) => {
    if (!team || typeof team.id !== "string" || typeof team.name !== "string" || typeof team.leagueId !== "string" || typeof team.country !== "string" || typeof team.region !== "string" || !Number.isFinite(team.reputation)) return [];
    return [{ id: team.id.slice(0, 100), name: team.name.slice(0, 100), leagueId: team.leagueId, country: team.country.slice(0, 80), region: team.region.slice(0, 80), reputation: Math.max(1, Math.min(100, Math.round(team.reputation))) }];
  }).slice(0, 1_000) : [];
  const historyLeagueIds = new Set([...ENGLISH_LEAGUES, ...ENGLISH_REGIONAL_FEEDERS, ...WORLD_LEAGUES, ...HISTORICAL_REGIONAL_LEAGUES].map((league) => league.id));
  const historySeedIsValid = historySeed?.version === 1 && historyTeams.length === historySeed.teams.length
    && new Set(historyTeams.map((team) => team.id)).size === historyTeams.length
    && historyTeams.every((team) => historyLeagueIds.has(team.leagueId));
  next.preCareerHistorySeed = historySeedIsValid
    ? getPreCareerHistorySeed(historyTeams)
    : defaultPreCareerHistorySeed(next.clubs, next.clubId);
  const validLeagueDefinitions = new Map([...ENGLISH_LEAGUES, ...ENGLISH_REGIONAL_FEEDERS, ...WORLD_LEAGUES, ...HISTORICAL_REGIONAL_LEAGUES].map((league) => [league.id, league]));
  const leagueArchiveByKey = new Map<string, LeagueSeasonArchive>();
  for (const record of Array.isArray(next.leagueHistory) ? next.leagueHistory : []) {
    const definition = validLeagueDefinitions.get(record?.leagueId) ?? getHistoricalLeagueDefinition(record?.leagueId ?? "");
    if (!definition || !Number.isInteger(record.season) || record.season < 1 || !Array.isArray(record.table)) continue;
    const table = record.table.flatMap((row) => {
      if (!row || typeof row.club !== "string" || !Number.isInteger(row.position) || row.position < 1 || !Number.isFinite(row.points)) return [];
      const wins = Math.max(0, Math.floor(Number.isFinite(row.wins) ? row.wins : 0));
      const draws = Math.max(0, Math.floor(Number.isFinite(row.draws) ? row.draws! : 0));
      const losses = Math.max(0, Math.floor(Number.isFinite(row.losses) ? row.losses! : 0));
      const goalsFor = Math.max(0, Math.floor(Number.isFinite(row.goalsFor) ? row.goalsFor! : 0));
      const goalsAgainst = Math.max(0, Math.floor(Number.isFinite(row.goalsAgainst) ? row.goalsAgainst! : 0));
      return [{
        ...row,
        club: row.club.slice(0, 100),
        clubId: typeof row.clubId === "string" ? row.clubId : undefined,
        season: record.season,
        leagueId: definition.id,
        leagueName: definition.name,
        position: row.position,
        points: Math.max(0, Math.floor(row.points)),
        wins,
        draws,
        losses,
        played: Math.max(0, Math.floor(Number.isFinite(row.played) ? row.played! : wins + draws + losses)),
        goalsFor,
        goalsAgainst,
        promoted: Boolean(row.promoted),
        relegated: Boolean(row.relegated),
      }];
    }).sort((first, second) => first.position - second.position || first.club.localeCompare(second.club));
    const results = Array.isArray(record.results) && table.length === record.table.length && table.every((row) => typeof row.clubId === "string")
      ? record.results.flatMap((entry) => {
        if (!Array.isArray(entry) || entry.length !== 5 || !entry.every(Number.isInteger)) return [];
        const [round, homeClubIndex, awayClubIndex, homeGoals, awayGoals] = entry;
        if (round < 1 || homeClubIndex < 0 || awayClubIndex < 0 || homeClubIndex >= table.length || awayClubIndex >= table.length || homeClubIndex === awayClubIndex || homeGoals < 0 || awayGoals < 0 || homeGoals > 20 || awayGoals > 20) return [];
        return [[round, homeClubIndex, awayClubIndex, homeGoals, awayGoals] as LeagueSeasonResult];
      }).sort((first, second) => first[0] - second[0] || first[1] - second[1] || first[2] - second[2])
      : undefined;
    const key = `${record.season}:${definition.id}`;
    leagueArchiveByKey.set(key, {
      season: record.season,
      leagueId: definition.id,
      leagueName: definition.name,
      country: typeof record.country === "string" ? record.country.slice(0, 80) : definition.country,
      table,
      results,
      records: deriveLeagueSeasonRecordBook(table, results ?? []),
      promotedClubIds: Array.isArray(record.promotedClubIds) ? [...new Set(record.promotedClubIds.filter((id): id is string => typeof id === "string"))] : [],
      relegatedClubIds: Array.isArray(record.relegatedClubIds) ? [...new Set(record.relegatedClubIds.filter((id): id is string => typeof id === "string"))] : [],
      ...(Array.isArray(record.relegationRoutes) ? { relegationRoutes: record.relegationRoutes.flatMap((route) => route && typeof route.clubId === "string" && typeof route.leagueId === "string" && historyLeagueIds.has(route.leagueId) ? [{ clubId: route.clubId.slice(0, 100), leagueId: route.leagueId }] : []) } : {}),
      ...(typeof record.playoffWinnerClubId === "string" ? { playoffWinnerClubId: record.playoffWinnerClubId.slice(0, 100) } : {}),
      ...(Array.isArray(record.playoffResults) ? { playoffResults: record.playoffResults.flatMap((result): HistoricalPlayoffResult[] => {
        if (!result || !["Quarter-final", "Semi-final", "Final"].includes(result.stage) || typeof result.homeClubId !== "string" || typeof result.awayClubId !== "string" || typeof result.winnerClubId !== "string" || !Number.isInteger(result.homeGoals) || !Number.isInteger(result.awayGoals) || result.homeGoals < 0 || result.awayGoals < 0 || result.homeGoals > 20 || result.awayGoals > 20) return [];
        return [{ ...result, homeClubId: result.homeClubId.slice(0, 100), awayClubId: result.awayClubId.slice(0, 100), winnerClubId: result.winnerClubId.slice(0, 100) }];
      }) } : {}),
      ...(record.preCareer === true ? { preCareer: true } : {}),
    });
  }
  next.leagueHistory = [...leagueArchiveByKey.values()].sort((first, second) => first.season - second.season || first.leagueId.localeCompare(second.leagueId));
  const worldSeedByClubId = new Map(WORLD_CLUB_SEEDS.map((seed) => [seed.short, seed]));
  const worldLeagueIds = new Set(WORLD_LEAGUES.map((league) => league.id));
  next.worldLeagueOverrides = Object.fromEntries(Object.entries(next.worldLeagueOverrides ?? {}).flatMap(([clubId, leagueId]) => {
    const seed = worldSeedByClubId.get(clubId);
    if (!seed || typeof leagueId !== "string" || !worldLeagueIds.has(leagueId) || seed.leagueId === leagueId) return [];
    const league = WORLD_LEAGUES.find((item) => item.id === leagueId);
    return league?.country === seed.country ? [[clubId, leagueId]] : [];
  }));
  const worldSummariesByKey = new Map<string, BackgroundWorldLeagueSeasonSummary>();
  for (const summary of Array.isArray(next.worldLeagueHistory) ? next.worldLeagueHistory : []) {
    if (!summary || !Number.isInteger(summary.season) || summary.season < 1 || !Number.isInteger(summary.countryIndex) || summary.countryIndex < 0 || summary.countryIndex >= WORLD_COUNTRIES.length) continue;
    const country = WORLD_COUNTRIES[summary.countryIndex].country;
    const countryClubIds = WORLD_CLUB_IDS_BY_COUNTRY.get(country) ?? new Set<string>();
    const validIds = (values: unknown) => Array.isArray(values) ? [...new Set(values.filter((id): id is string => typeof id === "string" && countryClubIds.has(id)))].slice(0, 24) : [];
    const champions = Array.isArray(summary.champions) ? summary.champions.filter((id): id is string => typeof id === "string" && countryClubIds.has(id)).slice(0, 2) : [];
    const cup = summary.nationalCup;
    const cupWinnerMatchesScore = cup && (cup.homeGoals !== cup.awayGoals
      ? cup.championClubId === (cup.homeGoals > cup.awayGoals ? cup.homeClubId : cup.awayClubId)
        && cup.runnerUpClubId === (cup.homeGoals > cup.awayGoals ? cup.awayClubId : cup.homeClubId)
        && cup.homePenalties === undefined && cup.awayPenalties === undefined
      : typeof cup.homePenalties === "number" && typeof cup.awayPenalties === "number"
        && Number.isInteger(cup.homePenalties) && Number.isInteger(cup.awayPenalties) && cup.homePenalties !== cup.awayPenalties
        && cup.championClubId === (cup.homePenalties > cup.awayPenalties ? cup.homeClubId : cup.awayClubId)
        && cup.runnerUpClubId === (cup.homePenalties > cup.awayPenalties ? cup.awayClubId : cup.homeClubId));
    const nationalCup = cup && cup.competition === `${country} National Cup`
      && countryClubIds.has(cup.championClubId) && countryClubIds.has(cup.runnerUpClubId) && cup.championClubId !== cup.runnerUpClubId
      && countryClubIds.has(cup.homeClubId) && countryClubIds.has(cup.awayClubId) && cup.homeClubId !== cup.awayClubId
      && [cup.homeGoals, cup.awayGoals].every((score) => Number.isInteger(score) && score >= 0 && score <= 20)
      && [cup.homePenalties, cup.awayPenalties].every((score) => score === undefined || (Number.isInteger(score) && score >= 0 && score <= 20))
      && cupWinnerMatchesScore
      ? cup
      : undefined;
    const leagueSummary: BackgroundWorldLeagueSeasonSummary = {
      season: summary.season,
      countryIndex: summary.countryIndex,
      champions: [champions[0] ?? "", champions[1] ?? ""],
      promotedClubIds: validIds(summary.promotedClubIds),
      relegatedClubIds: validIds(summary.relegatedClubIds),
      ...(nationalCup ? { nationalCup } : {}),
    };
    if (!leagueSummary.champions[0] || !leagueSummary.champions[1]) continue;
    worldSummariesByKey.set(`${leagueSummary.season}:${leagueSummary.countryIndex}`, leagueSummary);
  }
  next.worldLeagueHistory = [...worldSummariesByKey.values()].sort((first, second) => first.season - second.season || first.countryIndex - second.countryIndex);
  next.staffChanges ??= {};
  for (const club of next.clubs) {
    const seedIndex = CLUB_SEEDS.findIndex((item) => item.short === club.id);
    const seed = seedIndex >= 0 ? CLUB_SEEDS[seedIndex] : null;
    const story = seed ? makeClubStory(seed, seedIndex) : null;
    const feederParts = club.id.match(/^feeder-(n|s)-(\d+)-(\d+)$/);
    const feederSeason = feederParts ? Number(feederParts[2]) : next.season;
    const feederIndex = feederParts ? Number(feederParts[3]) - 1 : 0;
    const globalStaffStart = staffStartIndexForClub(club.id);
    const staffStart = seedIndex >= 0 || globalStaffStart > 0 ? globalStaffStart : BASE_CLUB_STAFF_COUNT + Math.max(0, feederSeason - 2) * 96 + (feederParts?.[1] === "s" ? 48 : 0) + feederIndex * 12;
    const personnel = createClubPersonnel(club.id, club.name, staffStart);
    club.staff ??= personnel.staff;
    club.board ??= personnel.board;
    for (const person of [...club.staff, ...club.board]) {
      person.clubId = club.id;
      person.clubName = club.name;
      const databasePerson = getWorldStaffById(person.id);
      if (databasePerson && databasePerson.clubId !== club.id && !Object.prototype.hasOwnProperty.call(next.staffChanges, person.id)) next.staffChanges[person.id] = club.id;
    }
    const clubStaff = club.staff;
    for (const person of clubStaff) {
      const mentor = person.mentorStaffId ? clubStaff.find((candidate) => candidate.id === person.mentorStaffId && candidate.id !== person.id && isCoachingMentor(candidate)) : undefined;
      if (person.mentorStaffId && !mentor) {
        delete person.mentorStaffId;
        delete person.mentorshipStartedSeason;
        delete person.mentorshipProgress;
        delete person.mentorshipIdea;
      }
      if (mentor) {
        person.mentorshipStartedSeason ??= next.season;
        person.mentorshipProgress = Math.max(0, Math.min(99, Math.floor(person.mentorshipProgress ?? 0)));
        person.mentorshipIdea = person.mentorshipIdea && FOOTBALL_STYLES.includes(person.mentorshipIdea as FootballStyle)
          ? person.mentorshipIdea
          : club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession";
      } else if (person.formerPlayerId && isCoachingMentor(person)) {
        const assignedMentor = chooseStaffMentor(clubStaff, person.role, person.id);
        if (assignedMentor) {
          person.mentorStaffId = assignedMentor.id;
          person.mentorshipStartedSeason = next.season;
          person.mentorshipProgress = 0;
          person.mentorshipIdea = club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession";
        }
      }
    }
    ensureClubResponsibilities(club);
    club.projectHistory ??= [];
    club.boardAgenda ??= [];
    const stadium = club.stadium;
    const baseTiers = Math.max(1, Math.min(4, stadium.tiers || 1));
    stadium.architecture ??= STADIUM_IDENTITIES[next.clubs.findIndex((item) => item.id === club.id)]?.architecture ?? "Civic colonnade";
    stadium.siteSetting ??= getStadiumSiteSetting(club.id, club.city, club.region, club.country ?? "England");
    stadium.acquiredLand = [...new Set((stadium.acquiredLand ?? []).filter((side): side is StadiumLandSide => STADIUM_LAND_SIDES.some((candidate) => candidate.id === side)))];
    stadium.standTiers ??= { north: baseTiers, east: baseTiers, south: baseTiers, west: baseTiers };
    stadium.standDesigns ??= defaultStandDesigns(stadium.architecture, club.id);
    stadium.standFacades ??= defaultStandFacades(stadium.standDesigns);
    stadium.standFrontages ??= defaultStandFrontages();
    stadium.standSeatColors ??= defaultStandSeatColors(club.colors[0]);
    stadium.standNames ??= defaultStandNames(stadium.name);
    stadium.standRoofs ??= defaultStandRoofs(stadium.roof);
    stadium.executiveBoxesBySide ??= defaultExecutiveBoxes(stadium.boxes);
    stadium.cornerStands ??= { northWest: Boolean(stadium.corners), northEast: Boolean(stadium.corners), southWest: Boolean(stadium.corners), southEast: Boolean(stadium.corners) };
    stadium.underfloorHeating ??= false;
    stadium.pitchSurface ??= "Natural grass";
    stadium.pitchCondition ??= 82;
    stadium.groundskeepingLevel ??= 1;
    stadium.carParkLevel ??= stadium.carPark ? 1 : 0;
    stadium.superstoreLevel ??= stadium.superstore ? 1 : 0;
    stadium.restaurantLevel ??= stadium.restaurant ? 1 : 0;
    stadium.hotelLevel ??= stadium.hotel ? 1 : 0;
    stadium.fanZoneLevel ??= 0;
    stadium.museumLevel ??= 0;
    stadium.transportHubLevel ??= 0;
    stadium.trainingCentreLevel ??= 0;
    stadium.trainingPitchesLevel ??= 0;
    stadium.academyCampusLevel ??= 0;
    stadium.youthStadiumLevel ??= 0;
    stadium.siteRoadLevel ??= 0;
    stadium.concourseLevel ??= 1;
    stadium.scoreboardLevel ??= 1;
    stadium.ledBoardsLevel ??= 0;
    stadium.securityLevel ??= 1;
    club.localDevelopment ??= {};
    club.leagueId ??= seed?.leagueId ?? "regional-north";
    club.region ??= seed?.region ?? "England";
    club.tacticalFamiliarity ??= 55;
    ensureSupporterGroups(club);
    club.ticketPrice = Math.max(4, Math.min(80, club.ticketPrice ?? getStandardTicketPrice(club.reputation)));
    club.supporterInitiativeSeasons ??= {};
    club.aiTactics ??= createAIClubTactics(club.id, club.reputation);
    if (!AI_FORMATIONS.includes(club.aiTactics.formation)) club.aiTactics.formation = createAIClubTactics(club.id, club.reputation).formation;
    club.aiTactics.mentality ??= createAIClubTactics(club.id, club.reputation).mentality;
    club.aiTactics.style ??= club.dna?.tacticalIdentity ?? createClubDNA(club.id, club.name, club.reputation).tacticalIdentity;
    if (!FOOTBALL_STYLES.includes(club.aiTactics.style)) club.aiTactics.style = club.dna?.tacticalIdentity ?? createClubDNA(club.id, club.name, club.reputation).tacticalIdentity;
    club.aiTactics.winlessRun ??= 0;
    club.aiTactics.adaptationCooldown ??= 0;
    club.aiTactics.adaptations ??= 0;
    club.aiTactics.managerPressure ??= 18;
    club.ownerWealth ??= club.leagueId === "premier" ? 1_500_000_000 + stableSeed(`${club.id}:owner`) % 4_000_000_000 : 0;
    const previousSeededBadge = club.badge && matchesClubBadgeDesign(club.badge, createPreviousSeededClubBadge(club.id, club.colors, club.badge.foundingYear ?? club.foundedYear ?? 1900));
    club.badge ??= createClubBadge(club.id, club.colors, club.foundedYear ?? 1900);
    const legacyBadgeIndex = next.clubs.findIndex((item) => item.id === club.id);
    const legacyBadgeEmblem = (["tower", "oak", "eagle", "anchor", "bridge", "star"] as const)[legacyBadgeIndex % 6];
    const legacyDefaultBadge = !club.badge.field && legacyBadgeIndex >= 0 && club.badge.shape === (legacyBadgeIndex % 2 ? "shield" : "roundel") && club.badge.emblem === legacyBadgeEmblem && club.badge.foundingYear === 1875 + (legacyBadgeIndex % 45) && club.badge.colors[0] === club.colors[0] && club.badge.colors[1] === club.colors[1];
    if (legacyDefaultBadge || previousSeededBadge) club.badge = createClubBadge(club.id, club.colors, club.badge.foundingYear);
    else {
      club.badge.field ??= CLUB_BADGE_FIELDS[stableSeed(`${club.id}:club-identity:heraldry`) % CLUB_BADGE_FIELDS.length];
      club.badge.accent ??= BADGE_ACCENTS[stableSeed(`${club.id}:club-identity:accent`) % BADGE_ACCENTS.length];
    }
    club.sponsorContracts ??= [{ id: `legacy-${club.id}`, company: club.sponsor, slot: "shirt", annual: club.sponsorAnnual, yearsRemaining: 1, signedSeason: Math.max(1, next.season) }];
    club.sponsorOffers ??= [];
    if (club.sponsor === "Northline Group" && story) {
      club.sponsor = story.sponsor;
      club.sponsorContracts = club.sponsorContracts.map((contract) => contract.company === "Northline Group" ? { ...contract, company: story.sponsor } : contract);
    }
    club.foundedYear ??= story?.foundingYear ?? 1900;
    club.nickname ??= story?.nickname ?? "the Supporters";
    club.bio ??= story?.bio ?? `${club.name} represent ${club.city} and its surrounding communities in ${club.region}.`;
    club.rivals ??= seed ? nearbyRivals(seed) : [];
    club.history ??= story?.history ?? [{ year: club.foundedYear, title: "Club founded", detail: `${club.name} are formed in ${club.city}.` }];
    club.dna ??= createClubDNA(club.id, club.name, club.reputation);
    club.dna.styleAdaptation ??= { [club.dna.tacticalIdentity]: 100 };
    club.dna.styleAdaptation[club.dna.tacticalIdentity] = 100;
    if (!CLUB_TRAINING_CULTURE_OPTIONS.includes(club.trainingCulture as ClubTrainingCulture)) club.trainingCulture = defaultTrainingCulture(club.id, club.reputation);
  }
  const currentClubIds = new Set(next.clubs.map((club) => club.id));
  const normalizedPlayersById = new Map(next.players.map((player) => [player.id, player]));
  for (const player of next.players) {
    player.gender = "male";
    player.squadLevel ??= squadLevelForAge(player.age);
    player.attributeGrowth ??= {};
    player.attributeTrainingProgress ??= {};
    player.contractRole ??= defaultContractSquadRole(player);
    if (player.contractTerms) {
      const terms = player.contractTerms;
      if (!currentClubIds.has(terms.clubId)) delete player.contractTerms;
      else {
        for (const key of ["agentFee", "appearanceBonus", "goalBonus", "assistBonus", "cleanSheetBonus", "loyaltyBonus", "releaseClause"] as const) {
          terms[key] = Math.max(0, Math.floor(Number.isFinite(terms[key]) ? terms[key] : 0));
        }
        terms.annualWageRisePercent = Math.max(0, Math.min(15, Math.floor(Number.isFinite(terms.annualWageRisePercent) ? terms.annualWageRisePercent : 0)));
        terms.relegationWageDropPercent = Math.max(0, Math.min(50, Math.floor(Number.isFinite(terms.relegationWageDropPercent) ? terms.relegationWageDropPercent : 0)));
        terms.signedSeason = Math.max(1, Math.floor(Number.isFinite(terms.signedSeason) ? terms.signedSeason : next.season));
        terms.loyaltyPaidThroughSeason = Math.max(terms.signedSeason, Math.floor(Number.isFinite(terms.loyaltyPaidThroughSeason) ? terms.loyaltyPaidThroughSeason : terms.signedSeason));
      }
    }
    player.injury ??= null;
    player.injuryWeeksRemaining = Math.max(0, Math.floor(player.injuryWeeksRemaining ?? 0));
    player.careerInjuryWeeks = Math.max(player.injuryWeeksRemaining, Math.floor(player.careerInjuryWeeks ?? 0));
    player.yellowCardsThisSeason = Math.max(0, Math.floor(player.yellowCardsThisSeason ?? 0));
    player.suspensionMatchesRemaining = Math.max(0, Math.floor(player.suspensionMatchesRemaining ?? 0));
    player.condition = Math.max(0, Math.min(100, Number.isFinite(player.condition) ? player.condition! : 100));
    if (player.injuryWeeksRemaining === 0) player.injury = null;
    player.managerRapport ??= 58;
    player.nationality ??= "English";
    if (player.nameLocaleVersion !== 1) {
      if (isLegacyGeneratedPlayerName(player.name, player.id) && !isPlayerNameCompatible(player.name, player.nationality)) {
        const nameRandom = randomFrom(stableSeed(`${player.id}:localized-name-v1`));
        const localized = getPlayerNameParts(player.nationality, nameRandom(), nameRandom());
        player.name = `${localized.first} ${localized.last}`;
      }
      player.nameLocaleVersion = 1;
    }
    player.role ??= POSITION_ROLE_OPTIONS[player.position][0];
    if (!POSITION_ROLE_OPTIONS[player.position].includes(player.role as TacticalRole)) player.role = POSITION_ROLE_OPTIONS[player.position][0];
    player.roleFamiliarity = Math.max(0, Math.min(100, Number.isFinite(player.roleFamiliarity) ? player.roleFamiliarity! : 55));
    player.personality ??= personalityForPlayer(player.id);
    player.professionalism = Math.max(25, Math.min(99, Number.isFinite(player.professionalism) ? player.professionalism! : professionalismForPlayer(player.id, player.personality)));
    player.leadership ??= leadershipForPlayer(player.id, player.age, player.personality);
    if (player.dateOfBirth == null || player.birthPlace == null || player.careerStats == null || player.seasonStats == null
      || player.attributes == null || player.attributeGrowth == null || player.attributeTrainingProgress == null
      || player.clubHistory == null || player.academyHistory == null) addPlayerProfile(player, next.season);
    player.value = player.age < 16 ? 0 : calculatePlayerMarketValue(player.overall, player.potential, player.age);
  }
  for (const club of next.clubs) {
    const previousCaptain = club.captainId;
    const captain = club.captainId ? normalizedPlayersById.get(club.captainId) : undefined;
    const captainValid = captain?.clubId === club.id && captain.age >= 16;
    if (!captainValid) {
      if (previousCaptain) club.dressingRoomTension = Math.min(100, (club.dressingRoomTension ?? 12) + 8);
      club.captainId = initialLeader(club.id, next.players)?.id;
    }
    const viceCaptain = club.viceCaptainId ? normalizedPlayersById.get(club.viceCaptainId) : undefined;
    const viceValid = viceCaptain?.clubId === club.id && viceCaptain.age >= 16 && viceCaptain.id !== club.captainId;
    if (!viceValid) club.viceCaptainId = initialLeader(club.id, next.players, club.captainId)?.id;
    club.dressingRoomTension ??= 12;
  }
  if (!next.playerRelationships) {
    const playersByClub = groupPlayersByClub(next.players);
    next.playerRelationships = next.clubs.flatMap((club) => createClubRelationships(playersByClub.get(club.id) ?? [], club.id));
  }
  next.ownershipCareer ??= null;
  next.managerPromises ??= [];
  const knownPlayerIds = new Set(next.players.map((player) => player.id));
  next.relationshipMemory = (next.relationshipMemory ?? []).filter((event) => event && typeof event.id === "string" && typeof event.date === "string"
    && Number.isInteger(event.season) && Number.isInteger(event.round) && typeof event.manager === "string" && next.clubs.some((club) => club.id === event.clubId)
    && ["Player", "Board", "Supporters"].includes(event.subjectType) && typeof event.subjectName === "string"
    && ["Promise", "Contract"].includes(event.interaction) && ["Made", "Kept", "Broken", "Accepted", "Rejected"].includes(event.outcome)
    && Number.isFinite(event.trustDelta) && typeof event.detail === "string"
    && (event.subjectType !== "Player" || Boolean(event.subjectId && knownPlayerIds.has(event.subjectId))))
    .slice(0, 400)
    .map((event) => ({ ...event, trustDelta: Math.max(-12, Math.min(8, Math.round(event.trustDelta))), detail: event.detail.slice(0, 280), subjectName: event.subjectName.slice(0, 100) }));
  next.relationshipMemorySequence = Math.max(next.relationshipMemory.length, Number.isInteger(next.relationshipMemorySequence) ? next.relationshipMemorySequence! : 0);
  next.pressure ??= 18;
  const openingYear = 2026 + next.season - 1;
  const previousRoundDate = next.fixtures.find((fixture) => fixture.round === next.round - 1)?.date;
  next.calendarDate ??= previousRoundDate ?? `${openingYear}-07-01`;
  next.internationalArchive ??= [];
  next.internationalFixtures ??= generateInternationalFixtures(next.season).filter((fixture) => fixture.date > getCalendarDate(next));
  next.managerLeave ??= null;
  next.pressPressure ??= 12;
  next.winlessRun ??= 0;
  next.tacticalFamiliarity ??= 55;
  next.pressingIntensity ??= 55;
  next.defensiveLine ??= 50;
  next.passingTempo ??= 50;
  next.attackingWidth ??= 50;
  next.matchMode ??= "Highlights";
  next.activeMatch ??= null;
  if (next.activeMatch) {
    const legacyStoppageMinutes = next.activeMatch.minute >= 90
      ? 0
      : 2 + stableSeed(`${next.activeMatch.seed}:${next.activeMatch.fixtureId}:stoppage`) % 5;
    next.activeMatch.stoppageMinutes = Number.isFinite(next.activeMatch.stoppageMinutes)
      ? Math.max(0, Math.min(10, Math.floor(next.activeMatch.stoppageMinutes!)))
      : legacyStoppageMinutes;
  }
  next.teamTalk ??= "Encouraging";
  next.kitDesignReady ??= false;
  next.kitPatterns ??= { home: "Engineered Grid", away: "Clean Block", third: "Pixel Fade" };
  const modernPattern: Partial<Record<KitPattern, KitPattern>> = { Stripes: "Engineered Grid", Hoops: "Topographic", Sash: "Diagonal Motion", Solid: "Clean Block", Halves: "Split Panel", Quarters: "Pixel Fade", Chevron: "Contour Lines", Pinstripes: "Micro Dot", Fade: "Shadow Gradient" };
  next.kitPatterns = {
    home: modernPattern[next.kitPatterns.home] ?? next.kitPatterns.home,
    away: modernPattern[next.kitPatterns.away] ?? next.kitPatterns.away,
    third: modernPattern[next.kitPatterns.third] ?? next.kitPatterns.third,
  };
  const defaultKitDesigns = defaultKitDesignDetails(next.kit);
  const savedKitDesigns = next.kitDesignDetails ?? defaultKitDesigns;
  next.kitDesignDetails = {
    home: { ...defaultKitDesigns.home, ...savedKitDesigns.home },
    away: { ...defaultKitDesigns.away, ...savedKitDesigns.away },
    third: { ...defaultKitDesigns.third, ...savedKitDesigns.third },
  };
  for (const variant of ["home", "away", "third"] as const) {
    const details = next.kitDesignDetails[variant];
    if (!KIT_COLLAR_STYLES.includes(details.collar)) details.collar = defaultKitDesigns[variant].collar;
    if (!KIT_SLEEVE_STYLES.includes(details.sleeves)) details.sleeves = defaultKitDesigns[variant].sleeves;
    if (!validKitColor(details.shorts)) details.shorts = defaultKitDesigns[variant].shorts;
    if (!validKitColor(details.socks)) details.socks = defaultKitDesigns[variant].socks;
  }
  next.kitCollectionSeason ??= 0;
  next.schemaVersion = Math.max(next.schemaVersion ?? 1, 24);
  next.saveName = typeof next.saveName === "string" && next.saveName.trim() ? next.saveName.trim().slice(0, 48) : null;
  const origin = next.timelineOrigin;
  next.timelineOrigin = origin && typeof origin.careerId === "string" && origin.careerId.length > 0 && typeof origin.saveName === "string"
    ? { careerId: origin.careerId, saveName: origin.saveName.trim().slice(0, 48) || "Unnamed career", season: Number.isFinite(origin.season) ? Math.max(1, Math.floor(origin.season)) : 1, round: Number.isFinite(origin.round) ? Math.max(1, Math.floor(origin.round)) : 1, date: typeof origin.date === "string" ? origin.date : "" }
    : null;
  const timelineDepth = Number.isFinite(next.timelineDepth) ? Math.floor(next.timelineDepth!) : next.timelineOrigin ? 1 : 0;
  next.timelineDepth = Math.max(0, Math.min(100, timelineDepth));
  next.playerPositions ??= {};
  next.scoutingReports ??= [];
  next.scoutingAssignments ??= [];
  next.areaScoutingAssignments ??= [];
  next.scoutingShortlistPlayerIds = [...new Set((next.scoutingShortlistPlayerIds ?? []).filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 100))].slice(0, 40);
  next.oppositionScoutingAssignments = (next.oppositionScoutingAssignments ?? []).filter((assignment) => assignment && typeof assignment.id === "string"
    && typeof assignment.fixtureId === "string" && typeof assignment.opponentClubId === "string"
    && next.clubs.some((club) => club.id === assignment.clubId) && next.clubs.some((club) => club.id === assignment.opponentClubId)
    && ["In progress", "Complete"].includes(assignment.status)).slice(-100);
  next.oppositionScoutingReports = (next.oppositionScoutingReports ?? []).filter((report) => report && typeof report.id === "string"
    && typeof report.fixtureId === "string" && typeof report.opponentClubId === "string"
    && next.clubs.some((club) => club.id === report.clubId) && next.clubs.some((club) => club.id === report.opponentClubId)
    && MATCH_PREPARATION_PLANS.includes(report.recommendedPlan)).map((report) => ({
      ...report,
      opponentForm: Array.isArray(report.opponentForm) ? [...report.opponentForm] : [],
      opponentKeyPlayers: Array.isArray(report.opponentKeyPlayers) ? report.opponentKeyPlayers
        .filter((player) => player && typeof player.playerId === "string" && typeof player.playerName === "string")
        .map((player) => ({
          ...player,
          goals: Math.max(0, Math.floor(Number.isFinite(player.goals) ? player.goals : 0)),
          assists: Math.max(0, Math.floor(Number.isFinite(player.assists) ? player.assists : 0)),
        })) : [],
      opponentLineupSampleSize: Math.max(0, Math.min(5, Math.floor(Number.isFinite(report.opponentLineupSampleSize) ? report.opponentLineupSampleSize! : 0))),
      opponentStatsSampleSize: Math.max(0, Math.min(5, Math.floor(Number.isFinite(report.opponentStatsSampleSize) ? report.opponentStatsSampleSize! : 0))),
      opponentAveragePossession: Math.max(0, Math.min(100, Number.isFinite(report.opponentAveragePossession) ? report.opponentAveragePossession! : 0)),
      opponentAverageShots: Math.max(0, Math.min(40, Number.isFinite(report.opponentAverageShots) ? report.opponentAverageShots! : 0)),
      opponentAverageShotsOnTarget: Math.max(0, Math.min(20, Number.isFinite(report.opponentAverageShotsOnTarget) ? report.opponentAverageShotsOnTarget! : 0)),
      opponentObservedPlayers: Array.isArray(report.opponentObservedPlayers) ? report.opponentObservedPlayers
        .filter((player) => player && typeof player.playerId === "string" && typeof player.playerName === "string"
          && ["GK", "DEF", "MID", "FWD"].includes(player.position))
        .map((player) => ({
          playerId: player.playerId,
          playerName: player.playerName.slice(0, 80),
          position: player.position,
          starts: Math.max(0, Math.min(5, Math.floor(Number.isFinite(player.starts) ? player.starts : 0))),
          currentClubId: typeof player.currentClubId === "string" ? player.currentClubId : null,
        })).slice(0, 11) : [],
    })).slice(-100);
  next.playerTrials = (next.playerTrials ?? []).filter((trial) => trial && typeof trial.id === "string" && typeof trial.playerId === "string"
    && typeof trial.playerName === "string" && next.clubs.some((club) => club.id === trial.clubId)
    && ["In progress", "Complete", "Signed"].includes(trial.status));
  next.playerTrials ??= [];
  next.pendingJobInterview ??= null;
  next.inboxReadIds ??= [];
  next.pressConferenceResponses ??= {};
  next.incomingTransferOffers ??= [];
  const managedSeniorPlayerIds = new Set(next.players.filter((player) => player.clubId === next.clubId && player.age >= 16).map((player) => player.id));
  next.individualInstructions = Object.fromEntries(Object.entries(next.individualInstructions ?? {}).flatMap(([playerId, plan]) => {
    const player = next.players.find((item) => item.id === playerId);
    if (!player || !managedSeniorPlayerIds.has(playerId) || !POSITION_INSTRUCTION_OPTIONS[player.position].includes(plan?.instruction)) return [];
    return [[playerId, { instruction: plan.instruction, familiarity: Math.max(0, Math.min(100, Number.isFinite(plan.familiarity) ? plan.familiarity : 42)) }]];
  }));
  const validTacticalNames = new Set<string>();
  const validTacticalIds = new Set<string>();
  next.tacticalSystems = (Array.isArray(next.tacticalSystems) ? next.tacticalSystems : []).flatMap((rawSystem) => {
    const system = rawSystem as Partial<TacticalSystem>;
    const id = typeof system.id === "string" ? system.id.trim() : "";
    const name = typeof system.name === "string" ? system.name.trim().replace(/\s+/g, " ").slice(0, 36) : "";
    const nameKey = name.toLocaleLowerCase();
    if (!id || !name || validTacticalIds.has(id) || validTacticalNames.has(nameKey)
      || !Object.hasOwn(FORMATIONS, system.formation ?? "")
      || !["Cautious", "Balanced", "Attacking"].includes(system.mentality ?? "")
      || !["Possession", "High press", "Counter attack"].includes(system.style ?? "")) return [];
    validTacticalIds.add(id);
    validTacticalNames.add(nameKey);
    const lineup = [...new Set((system.lineup ?? []).filter((playerId) => managedSeniorPlayerIds.has(playerId)))].slice(0, 11);
    const playerPositions = Object.fromEntries(Object.entries(system.playerPositions ?? {}).flatMap(([key, point]) => {
      const [phase, playerId] = key.split("|");
      if (!(["In possession", "Out of possession"].includes(phase)) || !managedSeniorPlayerIds.has(playerId) || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return [];
      return [[`${phase}|${playerId}`, { x: Math.round(Math.min(408, Math.max(32, point.x))), y: Math.round(Math.min(648, Math.max(32, point.y))) }]];
    }));
    const playerRoles = Object.fromEntries(Object.entries(system.playerRoles ?? {}).flatMap(([playerId, role]) => {
      const player = next.players.find((item) => item.id === playerId);
      return player && managedSeniorPlayerIds.has(playerId) && POSITION_ROLE_OPTIONS[player.position].includes(role as TacticalRole) ? [[playerId, role]] : [];
    }));
    const individualInstructions = Object.fromEntries(Object.entries(system.individualInstructions ?? {}).flatMap(([playerId, plan]) => {
      const player = next.players.find((item) => item.id === playerId);
      if (!player || !managedSeniorPlayerIds.has(playerId) || !POSITION_INSTRUCTION_OPTIONS[player.position].includes(plan?.instruction)) return [];
      return [[playerId, { instruction: plan.instruction, familiarity: Math.max(0, Math.min(100, Number.isFinite(plan.familiarity) ? plan.familiarity : 42)) }]];
    }));
    const systemCareer = { ...next, lineup, setPiecePlan: system.setPiecePlan };
    const bounded = (value: number | undefined, fallback: number) => Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value!))) : fallback;
    return [{
      id,
      name,
      savedSeason: Number.isInteger(system.savedSeason) ? Math.max(1, system.savedSeason!) : next.season,
      savedRound: Number.isInteger(system.savedRound) ? Math.max(1, system.savedRound!) : next.round,
      formation: system.formation!,
      mentality: system.mentality as TacticalSystem["mentality"],
      style: system.style as FootballStyle,
      pressingIntensity: bounded(system.pressingIntensity, 55),
      defensiveLine: bounded(system.defensiveLine, 50),
      passingTempo: bounded(system.passingTempo, 50),
      attackingWidth: bounded(system.attackingWidth, 50),
      tacticalFamiliarity: bounded(system.tacticalFamiliarity, 55),
      lineup,
      playerPositions,
      playerRoles,
      playerRoleFamiliarity: Object.fromEntries(Object.entries(system.playerRoleFamiliarity ?? {}).flatMap(([playerId, familiarity]) => managedSeniorPlayerIds.has(playerId) && Number.isFinite(familiarity) ? [[playerId, bounded(familiarity, 55)]] : [])),
      individualInstructions,
      setPiecePlan: getSetPiecePlan(systemCareer),
    }];
  }).slice(0, 8);
  next.activeTacticalSystemId = next.tacticalSystems.some((system) => system.id === next.activeTacticalSystemId) ? next.activeTacticalSystemId : null;
  next.retiredPlayerIds = [...new Set([...(next.retiredPlayerIds ?? []), ...next.players.filter((player) => player.retired).map((player) => player.id)])];
  next.setPiecePlan = getSetPiecePlan(next);
  for (const player of next.players) {
    player.childrenPlayerIds = [...new Set((player.childrenPlayerIds ?? []).filter((id) => id !== player.id && next.players.some((candidate) => candidate.id === id)))];
    if (player.parentPlayerId && !next.players.some((candidate) => candidate.id === player.parentPlayerId && candidate.id !== player.id)) {
      delete player.parentPlayerId;
      delete player.parentPlayerName;
      delete player.familyName;
      delete player.familyClubId;
      delete player.familyJoinedSeason;
    }
  }
  for (const competition of [...(next.continentalHistory ?? []), ...(next.continentalCompetitions ?? [])]) ensureContinentalQualificationData(competition);
  for (const competition of [...(next.continentalHistory ?? []), ...(next.continentalCompetitions ?? []).filter((entry) => entry.complete)]) ensureContinentalCompetitionRecords(next, competition);
  next.schemaVersion = Math.max(next.schemaVersion ?? 1, 49);
  return next;
}

export function branchCareerTimeline(career: Career, requestedName: string): Career | null {
  const saveName = requestedName.trim().replace(/\s+/g, " ").slice(0, 48);
  if (!saveName) return null;
  const source = normalizeCareer(career);
  const sourceClub = getClub(source);
  const branch = structuredClone(source);
  branch.id = createCareerId();
  branch.saveName = saveName;
  branch.timelineOrigin = {
    careerId: source.id,
    saveName: source.saveName?.trim() || `${source.manager} Â· ${sourceClub.name}`,
    season: source.season,
    round: source.round,
    date: getCalendarDate(source),
  };
  branch.timelineDepth = (source.timelineDepth ?? 0) + 1;
  branch.schemaVersion = 44;
  return branch;
}

export function getCurrentLeague(career: Career) {
  return leagueDefinition(getClub(career).leagueId);
}

export function getSeasonWeekCount(career?: Pick<Career, "clubs">) {
  const activeWorldLeagues = career
    ? WORLD_LEAGUES.filter((league) => career.clubs.some((club) => club.leagueId === league.id)).map((league) => league.rounds)
    : [];
  return Math.max(...ENGLISH_LEAGUES.map((league) => league.rounds), ...activeWorldLeagues);
}

export function isSeasonComplete(career: Pick<Career, "round" | "clubs">) {
  return career.round > getSeasonWeekCount(career);
}

type YouthFamilyCache = { linkedClubIds: Set<string>; eligibleParentsByClub: Map<string, Player[]> };

function createYouthFamilyCache(career: Career): YouthFamilyCache {
  const linkedClubIds = new Set<string>();
  const eligibleParentsByClub = new Map<string, Player[]>();
  for (const player of career.players) {
    if (player.familyClubId && player.familyJoinedSeason === career.season) linkedClubIds.add(player.familyClubId);
    if (player.age < 30 || (player.careerStats?.appearances ?? 0) < 120) continue;
    const clubIds = new Set([player.clubId, player.retiredFromClubId].filter((clubId): clubId is string => Boolean(clubId)));
    for (const clubId of clubIds) {
      const parents = eligibleParentsByClub.get(clubId) ?? [];
      parents.push(player);
      eligibleParentsByClub.set(clubId, parents);
    }
  }
  for (const parents of eligibleParentsByClub.values()) parents.sort((first, second) => first.id.localeCompare(second.id));
  return { linkedClubIds, eligibleParentsByClub };
}

function linkYouthFootballFamily(career: Career, club: Club, youth: Player, cache: YouthFamilyCache) {
  const generationSeed = stableSeed(`${career.id}:${career.season}:${club.id}:family-generation`);
  if (generationSeed % 5 !== 0) return null;
  if (cache.linkedClubIds.has(club.id)) return null;
  const eligibleParents = cache.eligibleParentsByClub.get(club.id) ?? [];
  if (!eligibleParents.length) return null;

  const parent = eligibleParents[generationSeed % eligibleParents.length];
  cache.linkedClubIds.add(club.id);
  const familyName = parent.name.trim().split(/\s+/).at(-1) ?? parent.name;
  const firstName = youth.name.trim().split(/\s+/)[0] ?? youth.name;
  youth.name = `${firstName} ${familyName}`;
  youth.parentPlayerId = parent.id;
  youth.parentPlayerName = parent.name;
  youth.familyName = familyName;
  youth.familyClubId = club.id;
  youth.familyJoinedSeason = career.season;
  const inheritedPotential = Math.max(0, Math.min(3, Math.round((parent.potential - 65) / 12)));
  youth.potential = Math.min(91, youth.potential + inheritedPotential);
  parent.childrenPlayerIds = [...new Set([...(parent.childrenPlayerIds ?? []), youth.id])];

  if (isManagedClub(career, club.id)) {
    career.news.unshift({
      id: `family-academy-s${career.season}-${youth.id}`,
      date: "01 Jul",
      headline: `${familyName} begins a new generation at ${club.name}`,
      body: `${youth.name} joins the ${youth.squadLevel ?? "Foundation"} pathway as the child of ${parent.name}, whose ${parent.careerStats?.appearances ?? 0} senior appearances remain part of the club's archive. Family history adds a modest inherited potential bonus; the young player still has to earn a place.` ,
      type: "club",
      source: "Academy pathway",
      reliability: 100,
      relatedPlayerIds: [parent.id, youth.id],
      relatedClubIds: [club.id],
    });
    career.news = career.news.slice(0, 28);
  }
  return parent;
}

export function getTable(career: Career, leagueId = getClub(career).leagueId) {
  const rows = career.clubs.filter((club) => club.leagueId === leagueId).map((club) => ({ clubId: club.id, club: club.name, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }));
  const rowById = new Map(rows.map((row) => [row.clubId, row]));
  for (const fixture of career.fixtures) {
    if (fixture.competition === "national-cup") continue;
    if (fixture.leagueId !== leagueId) continue;
    if (!fixture.played || fixture.homeGoals === null || fixture.awayGoals === null) continue;
    const home = rowById.get(fixture.homeClubId);
    const away = rowById.get(fixture.awayClubId);
    if (!home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.goalsFor += fixture.homeGoals;
    home.goalsAgainst += fixture.awayGoals;
    away.goalsFor += fixture.awayGoals;
    away.goalsAgainst += fixture.homeGoals;
    if (fixture.homeGoals > fixture.awayGoals) {
      home.wins += 1;
      home.points += 3;
      away.losses += 1;
    } else if (fixture.homeGoals < fixture.awayGoals) {
      away.wins += 1;
      away.points += 3;
      home.losses += 1;
    } else {
      home.draws += 1;
      away.draws += 1;
      home.points += 1;
      away.points += 1;
    }
  }
  return rows.sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) || b.goalsFor - a.goalsFor || a.club.localeCompare(b.club));
}

export function getTransferRumours(career: Career, leagueId = getClub(career).leagueId): TransferRumour[] {
  const table = getTable(career, leagueId);
  if (table.length < 2) return [];
  const tablePositions = new Map(table.map((row, index) => [row.clubId, index]));
  const transferredThisSeason = new Set((career.transferHistory ?? []).filter((transfer) => transfer.season === career.season).map((transfer) => transfer.playerId));
  const eligible = career.players.filter((player) => {
    const position = player.clubId ? tablePositions.get(player.clubId) : undefined;
    return player.age >= 18 && player.contractYears > 0 && player.contractYears <= 1 && position !== undefined
      && !transferredThisSeason.has(player.id);
  }).sort((first, second) => stableSeed(`${career.season}:${career.round}:media:${first.id}`) - stableSeed(`${career.season}:${career.round}:media:${second.id}`) || first.id.localeCompare(second.id));
  const outlets = [
    { name: "Touchline Wire", trust: 62 },
    { name: "Window Watch", trust: 76 },
    { name: "The Transfer Ledger", trust: 84 },
    { name: "Inside Football", trust: 49 },
    { name: "Continental Scout", trust: 68 },
  ];
  const selected: TransferRumour[] = [];
  for (const player of eligible) {
    if (selected.length >= 3) break;
    const sourcePosition = tablePositions.get(player.clubId!)!;
    const destinationRow = table[(sourcePosition + 1 + selected.length) % table.length];
    if (!destinationRow || destinationRow.clubId === player.clubId) continue;
    const seed = stableSeed(`${career.id}:${career.season}:${career.round}:${player.id}:transfer-rumour`);
    const outlet = outlets[seed % outlets.length];
    const reliability = Math.max(25, Math.min(92, outlet.trust + ((seed >>> 9) % 19) - 9));
    const sourceClub = career.clubs.find((club) => club.id === player.clubId);
    const destination = career.clubs.find((club) => club.id === destinationRow.clubId);
    if (!sourceClub || !destination) continue;
    selected.push({
      id: `rumour-s${career.season}-r${career.round}-${player.id}-${destination.id}`,
      date: dateLabel(career.calendarDate ?? "Today"),
      headline: `${player.name} linked with ${destination.name}`,
      body: `${outlet.name} report informal interest from ${destination.name}. Neither club has confirmed talks and no bid is recorded. This is unverified transfer speculation; use scouting before acting.`,
      type: "transfer",
      source: outlet.name,
      reliability,
      playerId: player.id,
      fromClubId: sourceClub.id,
      toClubId: destination.id,
    });
  }
  return selected;
}

function addDailyManagerMessages(career: Career, fromDate: string, toDate: string) {
  const from = new Date(`${fromDate}T12:00:00.000Z`).getTime();
  const to = new Date(`${toDate}T12:00:00.000Z`).getTime();
  if (!Number.isFinite(from + to) || to <= from) return;
  const club = getClub(career);
  const firstDate = addCalendarDays(fromDate, 1);
  const seniorSquad = career.players.filter((player) => player.clubId === career.clubId && player.age >= 16 && !player.retired);
  for (let date = firstDate; date <= toDate; date = addCalendarDays(date, 1)) {
    const id = `daily-office-${career.id}-${date}`;
    if (career.news.some((item) => item.id === id)) continue;
    const seed = stableSeed(`${career.id}:${date}:daily-office`);
    const seasonStart = `${2026 + career.season - 1}-07-01`;
    const dayNumber = Math.floor((new Date(`${date}T12:00:00.000Z`).getTime() - new Date(`${seasonStart}T12:00:00.000Z`).getTime()) / 86_400_000);
    const injured = seniorSquad.filter((player) => (player.injuryWeeksRemaining ?? 0) > 0);
    const unsettled = seniorSquad.filter((player) => player.morale <= 42 || (player.managerRapport ?? 50) <= 38).sort((first, second) => first.morale - second.morale || first.name.localeCompare(second.name));
    const nextFixture = career.fixtures.filter((fixture) => !fixture.played && (fixture.homeClubId === club.id || fixture.awayClubId === club.id) && fixture.date >= date).sort((first, second) => first.date.localeCompare(second.date))[0];
    const opponentId = nextFixture ? nextFixture.homeClubId === club.id ? nextFixture.awayClubId : nextFixture.homeClubId : null;
    const opponent = opponentId ? career.clubs.find((item) => item.id === opponentId) : null;
    let headline = "First-team training schedule confirmed";
    let body = `${club.name}'s coaching staff have logged today's individual programmes. ${club.trainingCulture ?? "Balanced"} remains the club's team training approach; review player workloads and development plans before the next session.`;
    let category: ManagerInboxCategory = "Training";
    let route: ManagerInboxRoute = "squad" as ManagerInboxRoute;
    let relatedPlayerIds: string[] | undefined;
    if (career.ownershipCareer) {
      const pressure = club.staff?.find((person) => person.role === "First-Team Manager");
      const financialSignal = club.balance < 0 || club.debt > club.balance * 2;
      headline = financialSignal ? `${club.name} finance office requests owner review` : `${club.name} board sends its daily operations note`;
      body = financialSignal
        ? `The finance director has flagged cash flow and debt servicing for review. Current club cash is ${formatMoney(club.balance)} with debt of ${formatMoney(club.debt)}. Consider the wage bill, commercial income and investment position.`
        : `${pressure ? `${pressure.name} is preparing the first team` : "The first-team manager position is vacant"}. Club operations report no new board decision today; cash, staffing and development remain under review.`;
      category = financialSignal ? "Boardroom" : "Club news";
      route = financialSignal ? "finance" : "ownership";
    } else if (career.unemployed) {
      headline = "Managerial market briefing";
      body = `Your previous club has completed another day under its caretaker staff. Review suitable openings in your current country and division before taking the next step.`;
      category = "Club news";
      route = "manager-career" as ManagerInboxRoute;
    } else if (injured.length && dayNumber % 3 === 0) {
      const player = injured[seed % injured.length];
      headline = `${player.name} remains in the medical team's care`;
      body = `${player.injury ?? "A training injury"} is still being monitored, with an estimated ${player.injuryWeeksRemaining} week${player.injuryWeeksRemaining === 1 ? "" : "s"} remaining. The physios recommend a managed return and no selection before clearance.`;
      category = "Player welfare";
      route = "squad" as ManagerInboxRoute;
      relatedPlayerIds = [player.id];
    } else if (unsettled.length && dayNumber % 4 === 1) {
      const player = unsettled[seed % Math.min(unsettled.length, 4)];
      headline = `${player.name} asks to discuss their role`;
      body = `${player.name}'s morale is ${player.morale} and manager rapport is ${player.managerRapport ?? 50}. The player wants clarity about minutes, responsibilities and the plan for their development.`;
      category = "Player welfare";
      route = "squad" as ManagerInboxRoute;
      relatedPlayerIds = [player.id];
    } else if (opponent && nextFixture && new Date(`${nextFixture.date}T12:00:00.000Z`).getTime() - new Date(`${date}T12:00:00.000Z`).getTime() <= 3 * 86_400_000) {
      headline = `Next-match preparation Â· ${opponent.name}`;
      body = `${opponent.name} are the next opponents${nextFixture.homeClubId === club.id ? " at home" : " away"}. Staff have logged a daily preparation note; review the opposition, availability and likely team shape before matchday.`;
      category = "Match analysis";
      route = "tactics";
    } else {
      const topic = seed % 5;
      if (topic === 0) {
        headline = "Scout network update";
        const pending = (career.scoutingAssignments ?? []).filter((assignment) => assignment.clubId === club.id).length;
        body = pending ? `${pending} individual player assessment${pending === 1 ? " is" : "s are"} in progress. The recruitment team will file ability, potential and value when each report is ready.` : "No individual player assessment is currently in progress. Regional, national and league assignments can widen the recruitment shortlist.";
        category = "Scouting";
        route = "transfers";
      } else if (topic === 1) {
        headline = "Media desk checks in with the manager";
        body = `The press office has received routine requests about ${opponent?.name ?? "the squad"}. Matchday questions will be collected before the next fixture; today's media round has been logged for your review.`;
        category = "Press conference";
        route = "newsroom";
      } else if (topic === 2) {
        headline = "Recruitment and contract desk update";
        const expiring = seniorSquad.filter((player) => player.contractYears <= 1).length;
        body = expiring ? `${expiring} first-team player${expiring === 1 ? " has" : "s have"} one year or less remaining. The recruitment team are also monitoring role-specific options and available contracts.` : "The contract team reports no immediate first-team expiry risk. Recruitment remains focused on the squad profile and available budget.";
        category = "Contracts";
        route = "transfers";
      } else if (topic === 3) {
        headline = "Supporter liaison report";
        body = `The supporter liaison team report ${club.supporterConfidence}% confidence. The next match, communication from the club and the team's effort will shape the mood around ${club.name}.`;
        category = "Club news";
        route = "overview";
      } else {
        headline = "Coaching staff review the training load";
        const programmes = [...new Set(seniorSquad.map((player) => player.trainingFocus))].slice(0, 4).join(", ") || "balanced work";
        body = `Today's first-team programme includes ${programmes}. The coaches have reviewed recovery and role practice to keep preparation aligned with the next fixture.`;
        category = "Training";
        route = "squad" as ManagerInboxRoute;
      }
    }
    career.news.unshift({ id, date: dateLabel(date), headline, body, type: category === "Press conference" ? "press" : "club", source: category === "Press conference" ? "Club press office" : "The Club Â· Internal", inboxCategory: category, inboxRoute: route, inboxPriority: "Update", relatedPlayerIds, relatedClubIds: opponent ? [opponent.id] : [club.id] });
  }
}

function addRegularNewsroomUpdates(career: Career, fromDate: string, toDate: string) {
  addDailyManagerMessages(career, fromDate, toDate);
  const start = new Date(`${2026 + career.season - 1}-07-01T12:00:00.000Z`).getTime();
  const from = new Date(`${fromDate}T12:00:00.000Z`).getTime();
  const to = new Date(`${toDate}T12:00:00.000Z`).getTime();
  const firstWeek = Math.max(1, Math.floor((from - start) / 604_800_000) + 1);
  const lastWeek = Math.floor((to - start) / 604_800_000);
  if (!Number.isFinite(start + from + to) || lastWeek < firstWeek) return;

  const club = getClub(career);
  const league = leagueDefinition(club.leagueId);
  const outlets = ["Touchline Wire", "The Matchday Ledger", "Continental Football Review", "The Window Desk", "Inside Football"];
  for (let week = firstWeek; week <= lastWeek; week += 1) {
    const reportDate = addCalendarDays(`${2026 + career.season - 1}-07-01`, week * 7);
    const table = getTable(career, club.leagueId);
    const position = table.findIndex((row) => row.clubId === club.id) + 1;
    const userRow = table.find((row) => row.clubId === club.id);
    const leader = table[0];
    const runnerUp = table[1];
    const headline = position === 1
      ? `${club.name} set the pace in ${league.name}`
      : position <= 4
        ? `A place in the promotion race is up for grabs`
        : position >= league.clubs - 2
          ? `Pressure builds at the foot of ${league.name}`
          : `The ${league.name} picture takes shape`;
    const body = userRow
      ? `After ${userRow.played} of ${league.rounds} rounds, ${club.name} sit ${position}${position === 1 ? "st" : position === 2 ? "nd" : position === 3 ? "rd" : "th"} on ${userRow.points} points. ${leader ? `${leader.club} lead the table${runnerUp ? `, with ${runnerUp.club} close behind` : ""}.` : "The early table remains tightly packed."} Form, squad depth and the next run of fixtures will shape the next report.`
      : `The season is underway in ${league.name}. Clubs across ${club.country} are settling into the campaign, with the next fixtures beginning to define the early table.`;
    const weeklyId = `weekly-desk-s${career.season}-w${week}`;
    if (!career.news.some((item) => item.id === weeklyId)) career.news.unshift({
      id: weeklyId,
      date: dateLabel(reportDate),
      headline,
      body,
      type: "club",
      source: "The Club World Desk",
      reliability: 94,
      relatedClubIds: [club.id, ...(leader ? [leader.clubId] : []), ...(runnerUp ? [runnerUp.clubId] : [])],
    });

    if (week % 2 !== 0) continue;
    const leagueClubIds = new Set(career.clubs.filter((item) => item.leagueId === club.leagueId).map((item) => item.id));
    const transferred = new Set((career.transferHistory ?? []).filter((transfer) => transfer.season === career.season).map((transfer) => transfer.playerId));
    const candidates = career.players.filter((player) => player.age >= 18 && player.clubId && player.clubId !== club.id && leagueClubIds.has(player.clubId) && !transferred.has(player.id));
    if (!candidates.length) continue;
    const seed = stableSeed(`${career.id}:${career.season}:${week}:weekly-whisper`);
    const player = candidates[seed % candidates.length];
    const sourceClub = career.clubs.find((item) => item.id === player.clubId);
    const destinations = career.clubs.filter((item) => item.leagueId === club.leagueId && item.id !== player.clubId);
    const destination = destinations[(seed >>> 7) % destinations.length];
    if (!sourceClub || !destination) continue;
    const outlet = outlets[(seed >>> 11) % outlets.length];
    const reliability = 31 + ((seed >>> 16) % 52);
    const rumourId = `weekly-rumour-s${career.season}-w${week}-${player.id}`;
    if (career.news.some((item) => item.id === rumourId)) continue;
    career.news.unshift({
      id: rumourId,
      date: dateLabel(reportDate),
      headline: `${player.name} linked with ${destination.name}`,
      body: `${outlet} claim ${destination.name} are monitoring ${player.name}. The story is unconfirmed: neither club has announced talks and no formal bid has been made. Treat this as transfer speculation, not a completed deal.`,
      type: "transfer",
      editorial: "rumour",
      source: outlet,
      reliability,
      relatedPlayerIds: [player.id],
      relatedClubIds: [sourceClub.id, destination.id],
    });
  }
  career.news = career.news.slice(0, 28);
}

function prepareCalendarArrival(career: Career, targetDate: string, fromDate = getCalendarDate(career)) {
  const landingDate = targetDate > fromDate ? targetDate : fromDate;
  const previousDate = fromDate < landingDate ? fromDate : addCalendarDays(landingDate, -1);
  const next = cloneCareerForCalendarUpdate(career);
  next.calendarDate = landingDate;
  settleTransferInstallments(next, landingDate);
  addScoutingCompletionNews(next, previousDate, landingDate);
  addRegularNewsroomUpdates(next, previousDate, landingDate);
  return next;
}

export function getBoardPressureSignals(career: Career) {
  const club = getClub(career);
  const table = getTable(career);
  const row = table.find((entry) => entry.clubId === career.clubId)!;
  const position = table.findIndex((entry) => entry.clubId === career.clubId) + 1;
  const senior = career.players.filter((player) => player.clubId === career.clubId && player.age >= 16);
  const averageRapport = senior.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / Math.max(1, senior.length);
  const supporterApproval = Math.min(getSupporterApproval(club, "manager"), club.supporterConfidence);
  return {
    form: Math.min(5, (career.winlessRun ?? 0) * 0.45),
    press: Math.min(5, Math.max(0, ((career.pressPressure ?? 12) - 24) / 14)),
    supporters: Math.min(6, Math.max(0, (55 - supporterApproval) / 7)),
    players: Math.min(6, Math.max(0, (45 - averageRapport) / 6)),
    dressingRoom: Math.min(6, Math.max(0, ((club.dressingRoomTension ?? 12) - 30) / 10)),
    board: Math.min(5, Math.max(0, (50 - club.boardTrust) / 8)),
    expectations: row.played ? Math.min(7, Math.max(0, position - club.targetPosition) * (0.4 + club.reputation / 115)) : 0,
    averageRapport: Math.round(averageRapport),
    position,
  };
}

export function getClubSackingPoint(club: Club) {
  if (Number.isFinite(club.managerSackingPoint)) return Math.max(35, Math.min(100, Math.round(club.managerSackingPoint!)));
  const clubCode = [...club.id].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  const clubSpecificAdjustment = clubCode % 9 - 4;
  const highExpectationsPenalty = Math.round(Math.max(0, club.reputation - 52) * 0.28);
  return Math.max(66, Math.min(94, 88 - highExpectationsPenalty + clubSpecificAdjustment));
}

const privateBoardTolerance = getClubSackingPoint;

type ManagerTeamTalk = NonNullable<Career["teamTalk"]>;

function teamTalkRapportChange(talk: ManagerTeamTalk, result: "win" | "draw" | "loss") {
  if (talk === "Demanding") return result === "win" ? 2 : -2;
  if (talk === "Calm") return 1;
  return result === "loss" ? -1 : 2;
}

function updateSquadAfterMatchResult(squad: Player[], result: "win" | "draw" | "loss", startingPlayerIds: string[], teamTalk: ManagerTeamTalk) {
  const starters = new Set(startingPlayerIds);
  for (const player of squad) {
    if (player.age < 16) continue;
    const started = starters.has(player.id);
    const moraleChange = result === "win" ? (started ? 3 : 1) : result === "draw" ? (started ? 1 : 0) : (started ? -4 : -2);
    const rapportChange = (result === "win" && started ? 1 : result === "loss" ? -1 : 0) + teamTalkRapportChange(teamTalk, result);
    player.morale = Math.max(20, Math.min(100, player.morale + moraleChange));
    player.managerRapport = Math.max(0, Math.min(100, (player.managerRapport ?? 58) + rapportChange));

    const contractRole = player.contractRole ?? defaultContractSquadRole(player);
    const roleExpectation = CONTRACT_ROLE_LEVEL[contractRole];
    if (started && roleExpectation >= CONTRACT_ROLE_LEVEL["First team"]) {
      player.morale = Math.min(100, player.morale + 1);
      player.managerRapport = Math.min(100, (player.managerRapport ?? 58) + 1);
    } else if (!started && roleExpectation >= CONTRACT_ROLE_LEVEL["First team"]) {
      const frustration = roleExpectation - CONTRACT_ROLE_LEVEL.Rotation;
      player.morale = Math.max(20, player.morale - frustration);
      player.managerRapport = Math.max(0, (player.managerRapport ?? 58) - frustration);
    }
  }
}

function teamTalkPerformanceAdjustment(rapport: number, pressure: number, talk: ManagerTeamTalk) {
  if (talk === "Calm") return pressure >= 62 ? 0.34 : 0.05;
  if (talk === "Encouraging") return Math.max(0.08, Math.min(0.42, 0.26 + (62 - rapport) * 0.009));
  return rapport >= 68 ? 0.4 : -0.58;
}

export function chooseAIManagerTeamTalk(startingPlayers: Player[], managerPressure: number) {
  const rapport = startingPlayers.length
    ? startingPlayers.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / startingPlayers.length
    : 58;
  return (["Calm", "Encouraging", "Demanding"] as const).reduce((best, talk) =>
    teamTalkPerformanceAdjustment(rapport, managerPressure, talk) > teamTalkPerformanceAdjustment(rapport, managerPressure, best) ? talk : best, "Calm" as ManagerTeamTalk);
}

function updateAIManagerAfterResult(career: Career, club: Club, result: "win" | "draw" | "loss", season: number, round: number, date: string, squad: Player[], startingPlayerIds: string[]) {
  if (!career.unemployed && !career.ownershipCareer && club.id === career.clubId) return;
  const tactics = club.aiTactics ?? (club.aiTactics = createAIClubTactics(club.id, club.reputation));
  updateDressingRoomAfterResult(career, club.id, result);
  const startingPlayers = squad.filter((player) => startingPlayerIds.includes(player.id));
  const teamTalk = chooseAIManagerTeamTalk(startingPlayers, tactics.managerPressure);
  updateSquadAfterMatchResult(squad, result, startingPlayerIds, teamTalk);
  club.boardTrust = Math.max(0, Math.min(100, club.boardTrust + (result === "win" ? 2 : result === "draw" ? 0.5 : -2.5)));
  club.supporterConfidence = Math.max(0, Math.min(100, club.supporterConfidence + (result === "win" ? 2 : result === "draw" ? 0.5 : -3)));

  const table = getTable(career, club.leagueId);
  const position = table.findIndex((row) => row.clubId === club.id) + 1;
  const seniorSquad = squad.filter((player) => player.age >= 16);
  const averageRapport = seniorSquad.length
    ? seniorSquad.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / seniorSquad.length
    : 58;
  const expectationPressure = round >= 6 && position > club.targetPosition
    ? Math.min(1.5, 0.18 * (position - club.targetPosition) * (0.65 + club.reputation / 140))
    : 0;
  const formPressure = result === "loss" ? 3.1 : result === "draw" ? 0.8 : -2.1;
  const losingRunPressure = Math.min(2.1, Math.max(0, tactics.winlessRun - 3) * 0.38);
  const boardPressure = Math.max(0, 55 - club.boardTrust) * 0.035;
  const supporterPressure = Math.max(0, 52 - club.supporterConfidence) * 0.025;
  const playerPressure = Math.max(0, 45 - averageRapport) * 0.02;
  const dressingRoomPressure = Math.max(0, (club.dressingRoomTension ?? 0) - 35) * 0.018;
  tactics.managerPressure = Math.max(0, Math.min(100, tactics.managerPressure + formPressure + losingRunPressure + expectationPressure + boardPressure + supporterPressure + playerPressure + dressingRoomPressure));

  if (tactics.managerPressure < privateBoardTolerance(club)) return;
  const outgoing = club.staff?.find((person) => person.role === "First-Team Manager");
  if (!outgoing) return;
  const candidates = searchWorldStaff("", "First-Team Manager", "Available", 0, 256, career.staffChanges ?? {}).people;
  const focus = ({
    "Development coach": "player development",
    "Tactical innovator": "tactical identity",
    "Man-manager": "squad leadership",
    "Proven winner": "tactical identity",
  } as const)[club.dna?.preferredManager ?? "Man-manager"];
  const shortlist = candidates
    .filter((candidate) => candidate.id !== outgoing.id)
    .sort((first, second) => {
      const score = (person: StaffMember) => person.ability * 0.72 + Math.min(30, person.experience) * 0.38 + (person.focus.toLowerCase().includes(focus) ? 7 : 0);
      return score(second) - score(first) || first.id.localeCompare(second.id);
    })
    .slice(0, 12);
  if (!shortlist.length) {
    tactics.managerPressure = Math.max(0, privateBoardTolerance(club) - 1);
    return;
  }
  const replacement = shortlist[stableSeed(`${club.id}:${season}:${round}:manager-successor`) % shortlist.length];
  const reasons: string[] = [];
  if (tactics.winlessRun >= 6) reasons.push(`${tactics.winlessRun} matches without a win`);
  if (round >= 6 && position > club.targetPosition) reasons.push(`the club sit below their top ${club.targetPosition} target`);
  if (club.supporterConfidence < 35) reasons.push(`supporter confidence has fallen to ${club.supporterConfidence}%`);
  if (averageRapport < 35) reasons.push(`senior-player rapport has fallen to ${Math.round(averageRapport)}%`);
  if (club.boardTrust < 35) reasons.push(`board confidence has fallen to ${club.boardTrust}%`);
  const reason = reasons.length ? reasons.join(", ") : "results and club expectations have pushed board pressure beyond its private limit";
  const entry: AIManagerChange = {
    id: `ai-manager-change-${season}-${round}-${club.id}`,
    clubId: club.id,
    clubName: club.name,
    outgoingManagerId: outgoing.id,
    outgoingManagerName: outgoing.name,
    incomingManagerId: replacement.id,
    incomingManagerName: replacement.name,
    season,
    round,
    reason,
  };
  club.staff = (club.staff ?? []).filter((person) => person.id !== outgoing.id);
  club.staff.push({ ...replacement, clubId: club.id, clubName: club.name });
  career.staffChanges ??= {};
  career.staffChanges[outgoing.id] = null;
  career.staffChanges[replacement.id] = club.id;
  career.managerHistory ??= [];
  career.managerHistory.unshift(entry);
  tactics.managerPressure = 22;
  tactics.winlessRun = 0;
  tactics.adaptationCooldown = 2;
  tactics.formation = createAIClubTactics(club.id, club.reputation).formation;
  tactics.mentality = club.reputation >= 72 ? "Attacking" : club.reputation <= 38 ? "Cautious" : "Balanced";
  tactics.style = club.dna?.tacticalIdentity ?? tactics.style;
  club.tacticalFamiliarity = Math.max(36, (club.tacticalFamiliarity ?? 55) - 10);
  ensureClubResponsibilities(club);
  career.news.unshift({
    id: entry.id,
    date: dateLabel(date),
    headline: `${replacement.name} appointed at ${club.name}`,
    body: `${outgoing.name} leaves the club. The board moves for ${replacement.name} after ${reason}; the new manager brings ${replacement.focus.toLowerCase()} and ${replacement.experience} years in football.`,
    type: "club",
  });
  career.news = career.news.slice(0, 28);
}

export function getClub(career: Career, clubId = career.clubId) {
  return career.clubs.find((club) => club.id === clubId) ?? getClubArchiveProfile(career, clubId);
}

export function getClubMarketValue(career: Career, clubId: string) {
  const club = career.clubs.find((item) => item.id === clubId);
  if (!club) return 0;
  const league = leagueDefinition(club.leagueId);
  const homeMatches = Math.max(1, Math.floor(league.rounds / 2));
  const annualRevenue = leagueEconomy(league.tier).annualBroadcast + club.sponsorAnnual
    + estimateMatchdayGate(club).gate * homeMatches
    + estimateStadiumCommercialIncome(club.stadium, club.reputation) * homeMatches;
  const revenueMultiple = league.tier === 1 ? 3.4 : league.tier <= 3 ? 2.65 : league.tier <= 6 ? 2.05 : 1.65;
  const tangibleAssets = club.stadium.capacity * 1_800
    + (club.academyLevel + club.trainingLevel + club.scoutLevel) * 1_750_000
    + (club.stadium.trainingCentreLevel ?? 0) * 2_500_000
    + (club.stadium.youthStadiumLevel ?? 0) * 2_000_000;
  const identityValue = club.reputation * club.reputation * 13_000;
  return Math.max(2_000_000, Math.round((annualRevenue * revenueMultiple + tangibleAssets + identityValue - club.debt * 0.42) / 100_000) * 100_000);
}

export function getClubAcquisitionPrice(career: Career, clubId: string) {
  return Math.ceil(getClubMarketValue(career, clubId) * 1.12 / 100_000) * 100_000;
}

export function getOwnershipNetWorth(career: Career) {
  const ownership = career.ownershipCareer;
  if (!ownership) return 0;
  return ownership.capital + ownership.ownedClubIds.reduce((sum, clubId) => sum + getClubMarketValue(career, clubId), 0);
}

function recordOwnershipEvent(career: Career, event: OwnershipEvent) {
  const ownership = career.ownershipCareer;
  if (!ownership) return;
  ownership.history.unshift(event);
  ownership.history = ownership.history.slice(0, 100);
}

export function createOwnershipCareer(ownerName: string, chosenClubId: string) {
  const next = createCareer(ownerName, chosenClubId);
  const club = getClub(next);
  const acquisitionPrice = getClubAcquisitionPrice(next, club.id);
  const capital = Math.max(50_000_000, Math.ceil(acquisitionPrice * 3.4 / 1_000_000) * 1_000_000);
  const appointedManager = club.staff?.find((person) => person.role === "First-Team Manager");
  if (appointedManager) {
    next.manager = appointedManager.name;
    next.managerContract = createManagerContract(club, next.managerReputation, next.season);
    next.managerCareerHistory = [createManagerCareerAppointment(next.id, club, next.season, next.round, 0, next.managerContract)];
    next.news = [{ id: "welcome", date: "01 Jul", headline: `${club.name} appoint ${appointedManager.name}`, body: `New owner ${ownerName.trim() || "Morgan Ellis"} begins a new ownership chapter and entrusts the first team to ${appointedManager.name}.`, type: "club" }];
  }
  next.ownershipCareer = {
    ownerName: ownerName.trim() || "Morgan Ellis",
    capital: capital - acquisitionPrice,
    reputation: 50,
    ownedClubIds: [club.id],
    mandates: { [club.id]: club.targetPosition },
    history: [],
    lastReviewedSeason: 0,
  };
  club.ownerWealth = next.ownershipCareer.capital;
  recordOwnershipEvent(next, {
    id: `${next.id}-ownership-start-${club.id}`,
    season: next.season,
    clubId: club.id,
    clubName: club.name,
    kind: "Acquisition",
    title: `Acquired controlling interest in ${club.name}`,
    detail: `The new ownership group completed a takeover valued at ${formatGameCurrency(acquisitionPrice)}. The club's operating balance remains ring-fenced from the owner's personal capital.`,
    amount: -acquisitionPrice,
  });
  next.news.unshift({ id: `ownership-start-${next.id}`, date: getCalendarDate(next), headline: `${club.name} welcome new owner ${next.ownershipCareer.ownerName}`, body: `A new ownership group has acquired the club with a valuation of ${formatGameCurrency(acquisitionPrice)}. The owner begins with ${formatGameCurrency(next.ownershipCareer.capital)} in separate investment capital.`, type: "club", source: "Club statement", reliability: 100, relatedClubIds: [club.id] });
  return next;
}

export function appointOwnerManager(career: Career, clubId: string, managerId: string) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  const manager = getWorldStaffById(managerId);
  if (!ownership || !club || !ownership.ownedClubIds.includes(clubId) || !manager || manager.role !== "First-Team Manager") return career;
  const currentClubId = Object.prototype.hasOwnProperty.call(next.staffChanges ?? {}, manager.id) ? next.staffChanges![manager.id] : manager.clubId;
  if (currentClubId !== null || manager.clubId && !Object.prototype.hasOwnProperty.call(next.staffChanges ?? {}, manager.id)) return career;
  const outgoing = (club.staff ?? []).find((person) => person.role === "First-Team Manager");
  if (outgoing?.id === manager.id) return career;
  club.staff = (club.staff ?? []).filter((person) => person.role !== "First-Team Manager");
  club.staff.push({ ...manager, clubId: club.id, clubName: club.name });
  next.staffChanges ??= {};
  if (outgoing) next.staffChanges[outgoing.id] = null;
  next.staffChanges[manager.id] = club.id;
  next.managerHistory ??= [];
  next.managerHistory.unshift({ id: `owner-appoint-${club.id}-s${next.season}-r${next.round}-${manager.id}`, clubId: club.id, clubName: club.name, outgoingManagerId: outgoing?.id ?? "vacant", outgoingManagerName: outgoing?.name ?? "Vacant post", incomingManagerId: manager.id, incomingManagerName: manager.name, season: next.season, round: next.round, reason: `appointed by owner ${ownership.ownerName}` });
  next.managerReputation = Math.min(100, next.managerReputation + 1);
  club.boardTrust = Math.min(100, club.boardTrust + 2);
  changeSupporterApproval(club, "ownership", 1 + (manager.ability - 60) * 0.025);
  recordOwnershipEvent(next, { id: `owner-hire-${club.id}-s${next.season}-r${next.round}`, season: next.season, clubId: club.id, clubName: club.name, kind: "Appointment", title: `Appointed ${manager.name}`, detail: `${manager.name} joins as first-team manager with ${manager.experience} years in football, ${manager.ability} ability and a focus on ${manager.focus.toLowerCase()}.`, amount: 0 });
  next.news.unshift({ id: `owner-hire-${club.id}-s${next.season}-r${next.round}`, date: dateLabel(getCalendarDate(next)), headline: `${club.name} appoint ${manager.name} as manager`, body: `Owner ${ownership.ownerName} appoints ${manager.name} to lead the first team. The appointment adds ${manager.focus.toLowerCase()} and ${manager.experience} years of experience to the football department.`, type: "club", relatedClubIds: [club.id] });
  return next;
}

export function dismissOwnerManager(career: Career, clubId: string) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  if (!ownership || !club || !ownership.ownedClubIds.includes(clubId)) return career;
  const outgoing = (club.staff ?? []).find((person) => person.role === "First-Team Manager");
  if (!outgoing) return career;
  const caretaker = (club.staff ?? []).find((person) => person.role === "Assistant Manager");
  club.staff = (club.staff ?? []).filter((person) => person.id !== outgoing.id && person.id !== caretaker?.id);
  next.staffChanges ??= {};
  next.staffChanges[outgoing.id] = null;
  if (caretaker) {
    club.staff.push({ ...caretaker, role: "First-Team Manager", clubId: club.id, clubName: club.name });
    next.staffChanges[caretaker.id] = club.id;
  }
  const caretakerName = caretaker?.name ?? "the post is currently vacant";
  next.managerHistory ??= [];
  next.managerHistory.unshift({ id: `owner-dismiss-${club.id}-s${next.season}-r${next.round}`, clubId: club.id, clubName: club.name, outgoingManagerId: outgoing.id, outgoingManagerName: outgoing.name, incomingManagerId: caretaker?.id ?? "vacant", incomingManagerName: caretakerName, season: next.season, round: next.round, reason: `dismissed by owner ${ownership.ownerName}` });
  club.boardTrust = Math.max(0, club.boardTrust - 3);
  changeSupporterApproval(club, "ownership", -(2 + Math.max(0, outgoing.ability - 55) * 0.06));
  recordOwnershipEvent(next, { id: `owner-dismiss-${club.id}-s${next.season}-r${next.round}`, season: next.season, clubId: club.id, clubName: club.name, kind: "Dismissal", title: `Dismissed ${outgoing.name}`, detail: `${outgoing.name} leaves the role. ${caretaker ? `${caretaker.name} takes over as caretaker while the owner searches for a permanent appointment.` : "The first-team manager position is vacant; appoint a replacement before the next match."}`, amount: 0 });
  next.news.unshift({ id: `owner-dismiss-${club.id}-s${next.season}-r${next.round}`, date: dateLabel(getCalendarDate(next)), headline: `${club.name} part company with ${outgoing.name}`, body: `${ownership.ownerName} dismisses the first-team manager. ${caretaker ? `${caretaker.name} takes temporary charge.` : "The position is now vacant."}`, type: "club", urgent: true, relatedClubIds: [club.id] });
  return next;
}

export function acquireOwnershipClub(career: Career, clubId: string) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  if (!ownership || !club || ownership.ownedClubIds.includes(clubId)) return next;
  const price = getClubAcquisitionPrice(next, clubId);
  if (ownership.capital < price) return next;
  ownership.capital -= price;
  ownership.ownedClubIds = [...ownership.ownedClubIds, clubId];
  ownership.mandates[clubId] = club.targetPosition;
  club.ownerWealth = ownership.capital;
  recordOwnershipEvent(next, { id: `${next.id}-ownership-buy-${clubId}-s${next.season}`, season: next.season, clubId, clubName: club.name, kind: "Acquisition", title: `Acquired ${club.name}`, detail: `Completed a controlling-interest purchase for ${formatGameCurrency(price)}.`, amount: -price });
  next.news.unshift({ id: `ownership-buy-${clubId}-s${next.season}`, date: getCalendarDate(next), headline: `${ownership.ownerName} agrees takeover of ${club.name}`, body: `The ownership group paid ${formatGameCurrency(price)} for a controlling interest. The new holding joins a ${ownership.ownedClubIds.length}-club portfolio.`, type: "club", source: "Ownership wire", reliability: 100, relatedClubIds: [clubId] });
  return next;
}

export function investOwnerCapital(career: Career, clubId: string, amount: number) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  const investment = Math.floor(amount / 100_000) * 100_000;
  if (!ownership || !club || !ownership.ownedClubIds.includes(clubId) || investment < 100_000 || investment > ownership.capital) return next;
  ownership.capital -= investment;
  const debtRepayment = Math.min(club.debt, Math.round(investment * 0.25));
  club.debt -= debtRepayment;
  club.balance += investment - debtRepayment;
  club.transferBudget += Math.round(investment * 0.4);
  club.ownerWealth = ownership.capital;
  if (clubId === next.clubId) {
    next.finance.unshift({ date: getCalendarDate(next), label: `Owner investment received Â· ${club.name}`, amount: investment });
    if (debtRepayment > 0) next.finance.unshift({ date: getCalendarDate(next), label: `Debt repaid from owner investment Â· ${club.name}`, amount: -debtRepayment });
  }
  club.boardTrust = Math.min(100, club.boardTrust + 2);
  changeSupporterApproval(club, "ownership", 1.2);
  recordOwnershipEvent(next, { id: `${next.id}-owner-invest-${clubId}-s${next.season}-r${next.round}-${ownership.history.length}`, season: next.season, clubId, clubName: club.name, kind: "Investment", title: `Invested in ${club.name}`, detail: `${formatGameCurrency(investment)} injected; ${formatGameCurrency(debtRepayment)} of debt repaid and the remaining capital strengthened club cash and the transfer allocation.`, amount: -investment });
  next.news.unshift({ id: `owner-invest-${clubId}-s${next.season}-r${next.round}-${ownership.history.length}`, date: getCalendarDate(next), headline: `${club.name} receive new owner investment`, body: `${ownership.ownerName} injects ${formatGameCurrency(investment)}. ${formatGameCurrency(debtRepayment)} goes towards debt reduction, with the remaining funds supporting cash flow and recruitment.`, type: "club", source: "Ownership statement", reliability: 100, relatedClubIds: [clubId] });
  return next;
}

export function setOwnershipMandate(career: Career, clubId: string, targetPosition: number) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  if (!ownership || !club || !ownership.ownedClubIds.includes(clubId)) return next;
  const target = Math.max(1, Math.min(leagueDefinition(club.leagueId).clubs, Math.floor(targetPosition)));
  if (ownership.mandates[clubId] === target) return next;
  ownership.mandates[clubId] = target;
  club.targetPosition = target;
  recordOwnershipEvent(next, { id: `${next.id}-owner-mandate-${clubId}-s${next.season}-r${next.round}`, season: next.season, clubId, clubName: club.name, kind: "Mandate", title: `Set a ${target === 1 ? "title" : `top-${target}`} mandate at ${club.name}`, detail: `The ownership group expects the club to finish ${target === 1 ? "first" : `in position ${target} or higher`}. This becomes part of the board's assessment of the manager.`, amount: 0 });
  next.news.unshift({ id: `owner-mandate-${clubId}-s${next.season}-r${next.round}`, date: getCalendarDate(next), headline: `${club.name} ownership sets a new season target`, body: `${ownership.ownerName} expects a finish ${target === 1 ? "at the top of the table" : `in the top ${target}`}. Managerial pressure and board reviews will reflect the higher or lower ambition.`, type: "club", source: "Board statement", reliability: 100, relatedClubIds: [clubId] });
  return next;
}

export function sellOwnershipClub(career: Career, clubId: string) {
  const next = normalizeCareer(career);
  const ownership = next.ownershipCareer;
  const club = next.clubs.find((item) => item.id === clubId);
  if (!ownership || !club || !ownership.ownedClubIds.includes(clubId)) return next;
  const proceeds = Math.floor(getClubMarketValue(next, clubId) * 0.9 / 100_000) * 100_000;
  ownership.capital += proceeds;
  ownership.ownedClubIds = ownership.ownedClubIds.filter((id) => id !== clubId);
  delete ownership.mandates[clubId];
  club.ownerWealth = 0;
  recordOwnershipEvent(next, { id: `${next.id}-ownership-sale-${clubId}-s${next.season}-r${next.round}`, season: next.season, clubId, clubName: club.name, kind: "Sale", title: `Sold controlling interest in ${club.name}`, detail: `The stake was sold for ${formatGameCurrency(proceeds)} after transaction costs.`, amount: proceeds });
  next.news.unshift({ id: `ownership-sale-${clubId}-s${next.season}-r${next.round}`, date: getCalendarDate(next), headline: `${ownership.ownerName} exits ${club.name}`, body: `The controlling interest was sold for ${formatGameCurrency(proceeds)}. The club will seek a new ownership group.`, type: "club", source: "Ownership wire", reliability: 100, relatedClubIds: [clubId] });
  return next;
}

function reviewOwnershipSeason(career: Career, finishedSeason: number, tables: Map<string, ReturnType<typeof getTable>>) {
  const ownership = career.ownershipCareer;
  if (!ownership || ownership.lastReviewedSeason >= finishedSeason) return;
  for (const clubId of ownership.ownedClubIds) {
    const club = career.clubs.find((item) => item.id === clubId);
    if (!club) continue;
    const table = tables.get(club.leagueId) ?? [];
    const position = table.findIndex((row) => row.clubId === clubId) + 1;
    if (position < 1) continue;
    const target = ownership.mandates[clubId] ?? club.targetPosition;
    const metTarget = position <= target;
    const balanceEffect = club.balance < 0 ? -2 : club.balance > 0 ? 1 : 0;
    const reputationChange = (metTarget ? 2 : -3) + balanceEffect;
    ownership.reputation = Math.max(0, Math.min(100, ownership.reputation + reputationChange));
    club.boardTrust = Math.max(0, Math.min(100, club.boardTrust + (metTarget ? 3 : -4) + balanceEffect));
    const outcome = metTarget ? "met" : "missed";
    const detail = `${club.name} finished ${position}${position === 1 ? "st" : position === 2 ? "nd" : position === 3 ? "rd" : "th"} against a ${target === 1 ? "title" : `top-${target}`} mandate and ${outcome} the objective. ${club.balance < 0 ? "The club ended the season in debt." : "The club finished the season with positive cash."}`;
    recordOwnershipEvent(career, { id: `${career.id}-owner-review-${clubId}-s${finishedSeason}`, season: finishedSeason, clubId, clubName: club.name, kind: "Season review", title: `${club.name} ownership review Â· objective ${outcome}`, detail, amount: 0 });
    career.news.unshift({ id: `owner-review-${clubId}-s${finishedSeason}`, date: "Season review", headline: `${club.name} ownership review Â· objective ${outcome}`, body: detail, type: "club", source: "Ownership office", reliability: 100, relatedClubIds: [clubId] });
  }
  ownership.lastReviewedSeason = finishedSeason;
}

function getClubArchiveProfile(career: Career, clubId: string): Club {
  const active = career.clubs.find((item) => item.id === clubId);
  if (active) return active;
  const directory = CLUB_OPTIONS.find((item) => item.id === clubId);
  if (!directory) throw new Error(`Club ${clubId} is not present in this career or the world directory.`);
  const leagueId = worldLeagueIdForClub(clubId, career.worldLeagueOverrides) ?? directory.leagueId;
  const league = leagueDefinition(leagueId);
  const template = career.clubs.find((item) => item.country === directory.country) ?? career.clubs[0];
  const foundedYear = directory.foundedYear;
  return {
    ...structuredClone(template),
    id: directory.id,
    shortName: directory.name,
    name: directory.name,
    city: directory.city,
    country: directory.country,
    region: directory.region,
    leagueId,
    foundedYear,
    nickname: `${directory.city} supporters`,
    bio: `${directory.name} represent ${directory.city} and the surrounding ${directory.region} community. Founded in ${foundedYear}, the club compete in ${league.name}, shaped by the football culture of ${directory.country}.`,
    colors: directory.colors,
    reputation: directory.reputation,
    targetPosition: Math.max(1, Math.ceil(league.clubs * 0.6)),
    badge: directory.badge,
    history: [],
    stadium: { ...structuredClone(template.stadium), name: `${directory.city} Stadium`, capacity: directory.capacity },
  };
}

function generatedDirectoryClubHistory(club: Club, preCareerHistory: LeagueSeasonArchive[]): ClubHistoryMoment[] {
  return [
    {
      year: club.foundedYear ?? 1890,
      title: "Club founded",
      detail: `${club.name} were founded in ${club.city} and began representing the local football community.`,
    },
    ...preCareerHistory.flatMap((season) => {
      const record = season.table.find((item) => item.clubId === club.id);
      if (!record) return [];
      const year = 2026 + season.season - 1;
      const events: ClubHistoryMoment[] = [];
      if (record.position === 1) events.push({ year, title: `${season.leagueName} champions`, detail: `${club.name} won ${season.leagueName} with ${record.points} points.` });
      if (record.promoted) events.push({ year, title: "Promotion secured", detail: `${club.name} moved up from ${season.leagueName} after the season.` });
      if (record.relegated) events.push({ year, title: "Relegation confirmed", detail: `${club.name} dropped out of ${season.leagueName} at the end of the campaign.` });
      return events;
    }),
  ].sort((first, second) => first.year - second.year || first.title.localeCompare(second.title)).slice(-12);
}

function generatedBackgroundWorldHistory(career: Career, club: Club): ClubHistoryMoment[] {
  const seed = WORLD_CLUB_SEED_BY_SHORT.get(club.id);
  if (!seed) return [];
  const countryIndex = WORLD_COUNTRIES.findIndex((item) => item.country === seed.country);
  const leagues = WORLD_LEAGUES.filter((item) => item.country === seed.country).sort((first, second) => first.tier - second.tier);
  const [top, second] = leagues;
  if (countryIndex < 0 || !top || !second) return [];
  return (career.worldLeagueHistory ?? []).filter((record) => record.countryIndex === countryIndex).flatMap((record) => {
    const year = 2026 + record.season - 1;
    const moments: ClubHistoryMoment[] = [];
    if (record.nationalCup?.championClubId === club.id) moments.push({ year, title: `${record.nationalCup.competition} winners`, detail: `${club.name} lifted the ${record.nationalCup.competition} in ${year}/${String(year + 1).slice(-2)}.` });
    if (record.nationalCup?.runnerUpClubId === club.id) moments.push({ year, title: `${record.nationalCup.competition} finalists`, detail: `${club.name} finished runner-up in the ${record.nationalCup.competition} in ${year}/${String(year + 1).slice(-2)}.` });
    if (record.champions[0] === club.id) moments.push({ year, title: `${top.name} champions`, detail: `${club.name} won the ${top.name} in ${year}/${String(year + 1).slice(-2)}.` });
    if (record.champions[1] === club.id) moments.push({ year, title: `${second.name} champions`, detail: `${club.name} won the ${second.name} in ${year}/${String(year + 1).slice(-2)}.` });
    if (record.promotedClubIds.includes(club.id)) moments.push({ year, title: "Promotion secured", detail: `${club.name} earned promotion from the ${second.name} to the ${top.name} for the following season.` });
    if (record.relegatedClubIds.includes(club.id)) moments.push({ year, title: "Relegation confirmed", detail: `${club.name} dropped from the ${top.name} to the ${second.name} for the following season.` });
    return moments;
  });
}

/** Returns this club's own history, generating a timeline from its archive when it is outside the active save. */
export function getClubHistoryHighlights(career: Career, clubId: string) {
  const club = getClubArchiveProfile(career, clubId);
  if (career.clubs.some((item) => item.id === club.id)) return [...(club.history ?? [])].sort((first, second) => first.year - second.year || first.title.localeCompare(second.title));
  return [...generatedDirectoryClubHistory(club, getPreCareerCountryHistory(career.preCareerHistorySeed, club.country)), ...generatedBackgroundWorldHistory(career, club)]
    .sort((first, second) => first.year - second.year || first.title.localeCompare(second.title)).slice(-40);
}

export function getClubArchive(career: Career, clubId = career.clubId) {
  const club = getClubArchiveProfile(career, clubId);
  const isCareerClub = career.clubs.some((item) => item.id === club.id);
  const careerPlayerTotals = career.players.flatMap((player) => {
    const records = (player.clubHistory ?? []).filter((record) => record.clubId === club.id);
    if (!records.length) return [];
    return [{
      playerId: player.id,
      playerName: player.name,
      appearances: records.reduce((sum, record) => sum + record.appearances, 0),
      goals: records.reduce((sum, record) => sum + record.goals, 0),
      assists: records.reduce((sum, record) => sum + record.assists, 0),
      cleanSheets: records.reduce((sum, record) => sum + record.cleanSheets, 0),
    }];
  });
  const preCareerHistory = getPreCareerCountryHistory(career.preCareerHistorySeed, club.country);
  const generatedClubMoments = isCareerClub ? [] : [...generatedDirectoryClubHistory(club, preCareerHistory), ...generatedBackgroundWorldHistory(career, club)];
  const latestHistoricalSeasonByPlayer = new Map<string, { season: number; leader: ClubArchiveLeader }>();
  for (const leagueSeason of preCareerHistory) {
    for (const player of leagueSeason.playerStats) {
      if (player.clubId !== club.id) continue;
      const previous = latestHistoricalSeasonByPlayer.get(player.id);
      if (!previous || leagueSeason.season > previous.season) latestHistoricalSeasonByPlayer.set(player.id, {
        season: leagueSeason.season,
        leader: { playerId: player.id, playerName: player.name, appearances: player.careerAppearances, goals: player.careerGoals, assists: player.careerAssists, cleanSheets: player.careerCleanSheets },
      });
    }
  }
  const totals = [...careerPlayerTotals, ...[...latestHistoricalSeasonByPlayer.values()].map((entry) => entry.leader)];
  const rank = (metric: keyof Omit<ClubArchiveLeader, "playerId" | "playerName">) => totals
    .filter((leader) => leader[metric] > 0)
    .sort((first, second) => second[metric] - first[metric] || first.playerName.localeCompare(second.playerName) || first.playerId.localeCompare(second.playerId))
    .slice(0, 8);
  const seasonByYear = new Map<number, ClubArchiveSeason>();
  for (const leagueSeason of preCareerHistory) {
    const record = leagueSeason.table.find((item) => item.clubId === club.id);
    if (record) seasonByYear.set(record.season, record);
  }
  for (const record of career.history.filter((item) => item.clubId === club.id || (item.clubId === undefined && item.club === club.name))) seasonByYear.set(record.season, record);
  for (const leagueSeason of career.leagueHistory ?? []) {
    const record = leagueSeason.table.find((item) => item.clubId === club.id || (item.clubId === undefined && item.club === club.name));
    if (record) seasonByYear.set(leagueSeason.season, record);
  }
  const seasons = [...seasonByYear.values()].sort((first, second) => second.season - first.season);
  const transfers = (career.transferHistory ?? [])
    .filter((record) => record.fromClubId === club.id || record.toClubId === club.id)
    .sort((first, second) => second.season - first.season || second.fee - first.fee || first.playerName.localeCompare(second.playerName));
  const incoming = transfers.filter((record) => record.toClubId === club.id).sort((first, second) => second.fee - first.fee || second.season - first.season || first.playerName.localeCompare(second.playerName));
  const outgoing = transfers.filter((record) => record.fromClubId === club.id).sort((first, second) => second.fee - first.fee || second.season - first.season || first.playerName.localeCompare(second.playerName));
  const historicalCupHonours: ClubArchiveCupHonour[] = getPreCareerCupHistory(career.preCareerHistorySeed, club.country)
    .flatMap((record) => {
      const isWinner = record.winnerClubId === club.id;
      const isRunnerUp = record.runnerUpClubId === club.id;
      if (!isWinner && !isRunnerUp) return [];
      const final = record.final;
      const opponentId = isWinner ? record.runnerUpClubId : record.winnerClubId;
      const goalsFor = final.homeClubId === club.id ? final.homeGoals : final.awayGoals;
      const goalsAgainst = final.homeClubId === club.id ? final.awayGoals : final.homeGoals;
      const penalties = final.homePenalties === undefined ? undefined : `${final.homeClubId === club.id ? final.homePenalties : final.awayPenalties}â€“${final.homeClubId === club.id ? final.awayPenalties : final.homePenalties}`;
      return [{
        season: record.season,
        competition: record.competition,
        scope: "National" as const,
        result: isWinner ? "Winner" as const : "Runner-up" as const,
        opponent: isWinner ? record.runnerUpClubName : record.winnerClubName,
        opponentClubId: opponentId,
        score: `${goalsFor}â€“${goalsAgainst}`,
        ...(penalties ? { penalties } : {}),
      }];
    })
    .sort((first, second) => second.season - first.season || first.result.localeCompare(second.result));
  const historicalContinentalHonours: ClubArchiveCupHonour[] = getPreCareerContinentalHistory(career.preCareerHistorySeed)
    .flatMap((record) => {
      const isWinner = record.winnerClubId === club.id;
      const isRunnerUp = record.runnerUpClubId === club.id;
      if (!isWinner && !isRunnerUp) return [];
      const opponentId = isWinner ? record.runnerUpClubId : record.winnerClubId;
      const goalsFor = record.final.homeClubId === club.id ? record.final.homeGoals : record.final.awayGoals;
      const goalsAgainst = record.final.homeClubId === club.id ? record.final.awayGoals : record.final.homeGoals;
      const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}â€“${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
      return [{
        season: record.season,
        competition: record.competition,
        scope: "Continental" as const,
        result: isWinner ? "Winner" as const : "Runner-up" as const,
        opponent: isWinner ? record.runnerUpClubName : record.winnerClubName,
        opponentClubId: opponentId,
        score: `${goalsFor}â€“${goalsAgainst}`,
        ...(penalties ? { penalties } : {}),
      }];
    });
  const historicalCupAwards: SeasonAward[] = getPreCareerCupHistory(career.preCareerHistorySeed, club.country)
    .flatMap((record) => record.awards.filter((award) => award.clubId === club.id).map((award) => ({
      id: award.id,
      season: record.season,
      award: award.award,
      leagueId: award.leagueId,
      leagueName: record.competition,
      playerId: award.playerId,
      playerName: award.playerName,
      clubId: award.clubId,
      clubName: award.clubName,
      appearances: award.appearances,
      goals: award.goals,
      assists: award.assists,
      cleanSheets: award.cleanSheets,
      performanceScore: award.performanceScore,
    })));
  const careerCupHonours: ClubArchiveCupHonour[] = (career.domesticCupHistory ?? []).flatMap((record) => {
    const isWinner = record.winnerClubId === club.id;
    const isRunnerUp = record.runnerUpClubId === club.id;
    if ((!isWinner && !isRunnerUp) || !record.final) return [];
    const opponentId = isWinner ? record.runnerUpClubId! : record.winnerClubId!;
    const goalsFor = record.final.homeClubId === club.id ? record.final.homeGoals : record.final.awayGoals;
    const goalsAgainst = record.final.homeClubId === club.id ? record.final.awayGoals : record.final.homeGoals;
    const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}â€“${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
    return [{
      season: record.season,
      competition: record.name,
      scope: "National" as const,
      result: isWinner ? "Winner" as const : "Runner-up" as const,
      opponent: getClub(career, opponentId).name,
      opponentClubId: opponentId,
      score: `${goalsFor}â€“${goalsAgainst}`,
      ...(penalties ? { penalties } : {}),
    }];
  });
  const careerContinentalHonours: ClubArchiveCupHonour[] = (career.continentalHistory ?? []).flatMap((record) => {
    const isWinner = record.winnerClubId === club.id;
    const isRunnerUp = record.runnerUpClubId === club.id;
    if ((!isWinner && !isRunnerUp) || !record.final) return [];
    const opponentId = isWinner ? record.runnerUpClubId! : record.winnerClubId!;
    const goalsFor = record.final.homeClubId === club.id ? record.final.homeGoals : record.final.awayGoals;
    const goalsAgainst = record.final.homeClubId === club.id ? record.final.awayGoals : record.final.homeGoals;
    const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}â€“${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
    return [{
      season: record.season,
      competition: record.name,
      scope: "Continental" as const,
      result: isWinner ? "Winner" as const : "Runner-up" as const,
      opponent: getClub(career, opponentId).name,
      opponentClubId: opponentId,
      score: `${goalsFor}â€“${goalsAgainst}`,
      ...(penalties ? { penalties } : {}),
    }];
  });
  const cupHonours = [...careerCupHonours, ...careerContinentalHonours, ...historicalCupHonours, ...historicalContinentalHonours].sort((first, second) => second.season - first.season || first.scope?.localeCompare(second.scope ?? "") || first.result.localeCompare(second.result));
  return {
    club,
    trackedAppearances: totals.reduce((sum, leader) => sum + leader.appearances, 0),
    trackedGoals: totals.reduce((sum, leader) => sum + leader.goals, 0),
    leagueTitlesLogged: seasons.filter((record) => record.position === 1).length,
    cupTitlesLogged: cupHonours.filter((honour) => honour.result === "Winner").length,
    continentalTitlesLogged: cupHonours.filter((honour) => honour.scope === "Continental" && honour.result === "Winner").length,
    cupHonours,
    appearanceLeaders: rank("appearances"),
    goalLeaders: rank("goals"),
    assistLeaders: rank("assists"),
    cleanSheetLeaders: rank("cleanSheets"),
    seasons,
    honours: [
      ...(career.awardHistory ?? []).filter((award) => award.clubId === club.id),
      ...historicalCupAwards,
      ...preCareerHistory.flatMap((record) => record.playerAwards.filter((award) => award.clubId === club.id).map((award) => ({
        ...award,
        season: record.season,
        leagueId: record.leagueId,
        leagueName: record.leagueName,
      }))),
    ].sort((first, second) => second.season - first.season || first.award.localeCompare(second.award)),
    transfers,
    recordSigning: incoming.find((record) => record.fee > 0) ?? null,
    recordSale: outgoing.find((record) => record.fee > 0) ?? null,
    moments: [...(isCareerClub ? club.history ?? [] : generatedClubMoments)].sort((first, second) => first.year - second.year || first.title.localeCompare(second.title)),
  };
}

export function getLeagueSeasonHistory(career: Career, leagueId: LeagueId) {
  const bySeason = new Map<number, LeagueSeasonArchive>();
  for (const record of getPreCareerLeagueHistory(career.preCareerHistorySeed, leagueId)) bySeason.set(record.season, record);
  for (const record of career.leagueHistory ?? []) if (record.leagueId === leagueId) bySeason.set(record.season, record);
  return [...bySeason.values()].sort((first, second) => second.season - first.season);
}

export type ClubSeasonDocumentary = {
  season: number;
  yearLabel: string;
  leagueName: string;
  position: number;
  points: number;
  record: { wins: number | null; draws: number | null; losses: number | null; goalsFor: number | null; goalsAgainst: number | null; goalDifference: number | null };
  headline: string;
  summary: string;
  matchesRecorded: number;
  highlights: { kind: "result" | "moment" | "honour" | "transfer"; headline: string; detail: string; playerId?: string; clubId?: string }[];
  leadingScorers: { playerId: string; playerName: string; goals: number; assists?: number; appearances?: number; cleanSheets?: number; position?: HistoricalPlayerSeasonStat["position"] }[];
};

function preCareerSeasonDocumentary(record: LeagueSeasonArchive, clubId: string, cup?: HistoricalCupSeason, continental?: HistoricalContinentalSeason): ClubSeasonDocumentary | null {
  const entry = record.table.find((row) => row.clubId === clubId);
  if (!entry) return null;
  const clubIndex = record.table.findIndex((row) => row.clubId === clubId);
  const matches = (record.results ?? []).flatMap(([round, homeIndex, awayIndex, homeGoals, awayGoals]) => {
    if (homeIndex !== clubIndex && awayIndex !== clubIndex) return [];
    const home = record.table[homeIndex];
    const away = record.table[awayIndex];
    if (!home || !away) return [];
    const isHome = homeIndex === clubIndex;
    return [{ round, opponent: isHome ? away : home, goalsFor: isHome ? homeGoals : awayGoals, goalsAgainst: isHome ? awayGoals : homeGoals }];
  });
  const ordinal = (position: number) => `${position}${position % 100 >= 11 && position % 100 <= 13 ? "th" : position % 10 === 1 ? "st" : position % 10 === 2 ? "nd" : position % 10 === 3 ? "rd" : "th"}`;
  const year = 2026 + record.season - 1;
  const yearLabel = `${year}/${String(year + 1).slice(-2)}`;
  const finish = entry.position === 1 ? "won the title" : `finished ${ordinal(entry.position)}`;
  const resultHighlights: ClubSeasonDocumentary["highlights"] = [];
  const biggestWin = [...matches].filter((match) => match.goalsFor > match.goalsAgainst).sort((first, second) => (second.goalsFor - second.goalsAgainst) - (first.goalsFor - first.goalsAgainst) || second.goalsFor - first.goalsFor || first.round - second.round)[0];
  const biggestDefeat = [...matches].filter((match) => match.goalsAgainst > match.goalsFor).sort((first, second) => (second.goalsAgainst - second.goalsFor) - (first.goalsAgainst - first.goalsFor) || second.goalsAgainst - first.goalsAgainst || first.round - second.round)[0];
  if (biggestWin) resultHighlights.push({ kind: "result", headline: "Largest recorded win", detail: `${biggestWin.goalsFor}â€“${biggestWin.goalsAgainst} against ${biggestWin.opponent.club} Â· round ${biggestWin.round}.`, clubId: biggestWin.opponent.clubId });
  if (biggestDefeat) resultHighlights.push({ kind: "result", headline: "Heaviest recorded defeat", detail: `${biggestDefeat.goalsFor}â€“${biggestDefeat.goalsAgainst} against ${biggestDefeat.opponent.club} Â· round ${biggestDefeat.round}.`, clubId: biggestDefeat.opponent.clubId });
  if (entry.position === 1) resultHighlights.push({ kind: "honour", headline: `${record.leagueName} champions`, detail: `${entry.club} finished first with ${entry.points} points.` });
  if (entry.promoted) resultHighlights.push({ kind: "moment", headline: "Promotion secured", detail: `${entry.club} moved up from the ${record.leagueName} after this campaign.` });
  if (entry.relegated) resultHighlights.push({ kind: "moment", headline: "Relegation confirmed", detail: `${entry.club} dropped out of the ${record.leagueName} at the end of the season.` });
  const cupFinal = cup?.final.homeClubId === clubId || cup?.final.awayClubId === clubId ? cup.final : null;
  const cupOpponent = cupFinal ? (cupFinal.homeClubId === clubId ? cupFinal.awayClubId : cupFinal.homeClubId) : null;
  if (cup && cupFinal && cupOpponent) {
    const cupWon = cup.winnerClubId === clubId;
    const goalsFor = cupFinal.homeClubId === clubId ? cupFinal.homeGoals : cupFinal.awayGoals;
    const goalsAgainst = cupFinal.homeClubId === clubId ? cupFinal.awayGoals : cupFinal.homeGoals;
    const penalties = cupFinal.homePenalties === undefined ? "" : ` after a ${cupFinal.homeClubId === clubId ? cupFinal.homePenalties : cupFinal.awayPenalties}â€“${cupFinal.homeClubId === clubId ? cupFinal.awayPenalties : cupFinal.homePenalties} shoot-out`;
    const opponentName = cupOpponent === cup.winnerClubId ? cup.winnerClubName : cup.runnerUpClubName;
    resultHighlights.push({ kind: "honour", headline: `${cup.competition} Â· ${cupWon ? "winners" : "finalists"}`, detail: `${entry.club} ${goalsFor}â€“${goalsAgainst} ${opponentName}${penalties}.`, clubId: cupOpponent });
  }
  for (const award of cup?.awards.filter((item) => item.clubId === clubId) ?? []) {
    resultHighlights.push({ kind: "honour", headline: award.award, detail: `${award.playerName} recorded ${award.goals} goals, ${award.assists} assists and a ${award.performanceScore}/100 cup rating in ${cup!.competition}.`, playerId: award.playerId });
  }
  const continentalFinal = continental?.final.homeClubId === clubId || continental?.final.awayClubId === clubId ? continental.final : null;
  const continentalOpponent = continentalFinal ? (continentalFinal.homeClubId === clubId ? continentalFinal.awayClubId : continentalFinal.homeClubId) : null;
  if (continental && continentalFinal && continentalOpponent) {
    const won = continental.winnerClubId === clubId;
    const goalsFor = continentalFinal.homeClubId === clubId ? continentalFinal.homeGoals : continentalFinal.awayGoals;
    const goalsAgainst = continentalFinal.homeClubId === clubId ? continentalFinal.awayGoals : continentalFinal.homeGoals;
    const penalties = continentalFinal.homePenalties === undefined ? "" : ` after a ${continentalFinal.homeClubId === clubId ? continentalFinal.homePenalties : continentalFinal.awayPenalties}â€“${continentalFinal.homeClubId === clubId ? continentalFinal.awayPenalties : continentalFinal.homePenalties} shoot-out`;
    const opponentName = continentalOpponent === continental.winnerClubId ? continental.runnerUpClubName : continental.winnerClubName;
    resultHighlights.push({ kind: "honour", headline: `${continental.competition} Â· ${won ? "winners" : "finalists"}`, detail: `${entry.club} ${goalsFor}â€“${goalsAgainst} ${opponentName}${penalties}.`, clubId: continentalOpponent });
  }
  for (const playoff of record.playoffResults ?? []) {
    if (playoff.homeClubId !== clubId && playoff.awayClubId !== clubId) continue;
    const opponentId = playoff.homeClubId === clubId ? playoff.awayClubId : playoff.homeClubId;
    const opponent = record.table.find((row) => row.clubId === opponentId);
    const homeWon = playoff.winnerClubId === playoff.homeClubId;
    const won = playoff.winnerClubId === clubId;
    resultHighlights.push({ kind: "moment", headline: `${playoff.stage} Â· ${won ? "won" : "lost"}`, detail: `${playoff.homeGoals}â€“${playoff.awayGoals}${opponent ? ` against ${opponent.club}` : ""}${homeWon ? " Â· advanced" : " Â· eliminated"}.`, ...(opponent ? { clubId: opponent.clubId } : {}) });
  }
  return {
    season: record.season,
    yearLabel,
    leagueName: record.leagueName,
    position: entry.position,
    points: entry.points,
    record: { wins: entry.wins, draws: entry.draws ?? 0, losses: entry.losses ?? 0, goalsFor: entry.goalsFor ?? 0, goalsAgainst: entry.goalsAgainst ?? 0, goalDifference: (entry.goalsFor ?? 0) - (entry.goalsAgainst ?? 0) },
    headline: `${entry.club} ${finish}`,
    summary: `${entry.club} ${finish} in the ${record.leagueName} with ${entry.points} points. Their archived record reads ${entry.wins} wins, ${entry.draws ?? 0} draws and ${entry.losses ?? 0} defeats, scoring ${entry.goalsFor ?? 0} goals and conceding ${entry.goalsAgainst ?? 0}.${cupFinal && cup ? ` They also reached the ${cup.competition} final.` : ""}${continentalFinal && continental ? ` They also reached the ${continental.competition} final.` : ""}`,
    matchesRecorded: matches.length
      + (cup ? cup.matches.filter((match) => match.homeClubId === clubId || match.awayClubId === clubId).length : 0)
      + (continental ? continental.matches.filter((match) => match.homeClubId === clubId || match.awayClubId === clubId).length : 0),
    highlights: resultHighlights.slice(0, 8),
    leadingScorers: (record.playerStats ?? []).filter((player) => player.clubId === clubId && player.goals > 0)
      .sort((first, second) => second.goals - first.goals || second.assists - first.assists || first.name.localeCompare(second.name))
      .slice(0, 5)
      .map((player) => ({ playerId: player.id, playerName: player.name, goals: player.goals, assists: player.assists, appearances: player.appearances, cleanSheets: player.cleanSheets, position: player.position })),
  };
}

/** Builds a season recap only from the saved league ledger, match reports, awards and transfer records. */
export function getClubSeasonDocumentary(career: Career, season: number, clubId = career.clubId): ClubSeasonDocumentary | null {
  const club = career.clubs.find((item) => item.id === clubId) ?? (CLUB_OPTIONS.some((item) => item.id === clubId) ? getClubArchiveProfile(career, clubId) : undefined);
  const entry = career.history.find((item) => item.season === season && (item.clubId === clubId || (!item.clubId && item.club === club?.name)));
  if (!club) return null;
  if (!entry) {
    const historic = getPreCareerCountryHistory(career.preCareerHistorySeed, club.country).find((record) => record.season === season && record.table.some((row) => row.clubId === clubId));
    const cup = getPreCareerCupHistory(career.preCareerHistorySeed, club.country).find((record) => record.season === season);
    const continental = getPreCareerContinentalHistory(career.preCareerHistorySeed).find((record) => record.season === season && record.matches.some((match) => match.homeClubId === clubId || match.awayClubId === clubId));
    return historic ? preCareerSeasonDocumentary(historic, clubId, cup, continental) : null;
  }
  const year = 2026 + season - 1;
  const yearLabel = `${year}/${String(year + 1).slice(-2)}`;
  const reports = new Map<string, Fixture>();
  for (const fixture of [...(career.matchArchive ?? []), ...career.fixtures]) {
    if (fixture.season === season && fixture.played && (fixture.homeClubId === clubId || fixture.awayClubId === clubId)) reports.set(fixture.id, fixture);
  }
  const matches = [...reports.values()].filter((fixture) => fixture.homeGoals !== null && fixture.awayGoals !== null);
  const scores = matches.map((fixture) => {
    const forGoals = fixture.homeClubId === clubId ? fixture.homeGoals! : fixture.awayGoals!;
    const againstGoals = fixture.homeClubId === clubId ? fixture.awayGoals! : fixture.homeGoals!;
    const opponentId = fixture.homeClubId === clubId ? fixture.awayClubId : fixture.homeClubId;
    return { fixture, forGoals, againstGoals, opponent: career.clubs.find((item) => item.id === opponentId), margin: forGoals - againstGoals };
  });
  const biggestWin = scores.filter((item) => item.margin > 0).sort((a, b) => b.margin - a.margin || b.forGoals - a.forGoals || a.fixture.round - b.fixture.round)[0];
  const highestScoring = [...scores].sort((a, b) => b.forGoals + b.againstGoals - (a.forGoals + a.againstGoals) || b.forGoals - a.forGoals || a.fixture.round - b.fixture.round)[0];
  const scorerTotals = new Map<string, { playerId: string; playerName: string; goals: number }>();
  const highlights: ClubSeasonDocumentary["highlights"] = [];
  if (biggestWin) highlights.push({ kind: "result", headline: "Largest recorded win", detail: `${biggestWin.forGoals}â€“${biggestWin.againstGoals} against ${biggestWin.opponent?.name ?? "an unlisted opponent"} Â· round ${biggestWin.fixture.round}.`, ...(biggestWin.opponent ? { clubId: biggestWin.opponent.id } : {}) });
  if (highestScoring && highestScoring.fixture.id !== biggestWin?.fixture.id) highlights.push({ kind: "result", headline: "Highest-scoring recorded match", detail: `${highestScoring.forGoals}â€“${highestScoring.againstGoals} against ${highestScoring.opponent?.name ?? "an unlisted opponent"} Â· round ${highestScoring.fixture.round}.`, ...(highestScoring.opponent ? { clubId: highestScoring.opponent.id } : {}) });
  for (const fixture of matches) for (const event of fixture.events ?? []) {
    if (event.type === "goal" && event.clubId === clubId && event.playerId) {
      const scorer = scorerTotals.get(event.playerId) ?? { playerId: event.playerId, playerName: event.playerName ?? career.players.find((player) => player.id === event.playerId)?.name ?? "Unknown player", goals: 0 };
      scorer.goals += 1;
      scorerTotals.set(event.playerId, scorer);
    }
    if (event.type === "goal" && event.clubId === clubId && event.minute >= 80) {
      const match = scores.find((item) => item.fixture.id === fixture.id);
      if (match && match.margin > 0) highlights.push({ kind: "moment", headline: `Late goal Â· ${event.minute}â€²`, detail: `${event.playerName ?? "A goalscorer"} scored in the closing stages of a ${match.forGoals}â€“${match.againstGoals} win${match.opponent ? ` over ${match.opponent.name}` : ""}.`, ...(event.playerId ? { playerId: event.playerId } : {}), ...(match.opponent ? { clubId: match.opponent.id } : {}) });
    }
  }
  const leadingScorers = [...scorerTotals.values()].sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName)).slice(0, 5);
  const awardHighlights = (career.awardHistory ?? []).filter((award) => award.clubId === clubId && award.season === season)
    .sort((a, b) => a.award.localeCompare(b.award) || a.playerName.localeCompare(b.playerName));
  for (const award of awardHighlights.slice(0, 3)) highlights.push({ kind: "honour", headline: award.award, detail: `${award.playerName} Â· ${award.appearances} appearances, ${award.goals} goals and ${award.assists} assists in ${award.leagueName}.`, playerId: award.playerId });
  const seasonTransfers = (career.transferHistory ?? []).filter((transfer) => transfer.season === season && (transfer.fromClubId === clubId || transfer.toClubId === clubId))
    .sort((a, b) => b.fee - a.fee || a.playerName.localeCompare(b.playerName));
  for (const transfer of seasonTransfers.slice(0, 2)) highlights.push({ kind: "transfer", headline: `${transfer.playerName} ${transfer.toClubId === clubId ? "arrives" : "departs"}`, detail: `${transfer.fromClubName} â†’ ${transfer.toClubName} Â· ${transfer.fee > 0 ? formatMoney(transfer.fee) : "free transfer"}.`, playerId: transfer.playerId, clubId: transfer.toClubId === clubId ? transfer.fromClubId ?? undefined : transfer.toClubId });
  const wins = Number.isFinite(entry.wins) ? entry.wins! : null;
  const draws = Number.isFinite(entry.draws) ? entry.draws! : null;
  const losses = Number.isFinite(entry.losses) ? entry.losses! : null;
  const goalsFor = Number.isFinite(entry.goalsFor) ? entry.goalsFor! : null;
  const goalsAgainst = Number.isFinite(entry.goalsAgainst) ? entry.goalsAgainst! : null;
  const leagueName = entry.leagueName ?? (entry.leagueId ? leagueDefinition(entry.leagueId).name : "League campaign");
  const finish = entry.position === 1 ? "finished as champions" : `finished ${entry.position}${entry.position % 10 === 1 && entry.position !== 11 ? "st" : entry.position % 10 === 2 && entry.position !== 12 ? "nd" : entry.position % 10 === 3 && entry.position !== 13 ? "rd" : "th"}`;
  return {
    season,
    yearLabel,
    leagueName,
    position: entry.position,
    points: entry.points,
    record: { wins, draws, losses, goalsFor, goalsAgainst, goalDifference: goalsFor === null || goalsAgainst === null ? null : goalsFor - goalsAgainst },
    headline: `${club.name} ${finish}`,
    summary: `${club.name} ${finish} in the ${leagueName} with ${entry.points} points. ${wins === null || draws === null || losses === null || goalsFor === null || goalsAgainst === null
      ? "Some match totals were not retained in this older save; the finish and points come from its saved league ledger."
      : `The saved league line was ${wins} wins, ${draws} draws and ${losses} defeats, scoring ${goalsFor} goals and conceding ${goalsAgainst}.`}`,
    matchesRecorded: matches.length,
    highlights: highlights.slice(0, 8),
    leadingScorers,
  };
}

export function getClubDNAStatus(career: Career) {
  const club = getClub(career);
  const dna = club.dna ?? createClubDNA(club.id, club.name, club.reputation);
  const styleFit = dnaStyleFit(dna, career.style);
  return {
    dna,
    activeStyle: FOOTBALL_STYLES.includes(career.style as FootballStyle) ? career.style as FootballStyle : dna.tacticalIdentity,
    styleFit,
    supporterStyleFit: supporterStyleAffinity(dna, career.style),
    adapting: career.style !== dna.tacticalIdentity,
    remainingFit: Math.max(0, 100 - styleFit),
  };
}

export function getUserPlayers(career: Career) {
  return career.players.filter((player) => player.clubId === career.clubId && player.age >= 16).sort((a, b) => {
    const positionOrder: Position[] = ["GK", "DEF", "MID", "FWD"];
    return positionOrder.indexOf(a.position) - positionOrder.indexOf(b.position) || b.overall - a.overall;
  });
}

export function getLeadershipDynamics(career: Career, clubId = career.clubId, playersByClub?: Map<string, Player[]>) {
  const club = getClub(career, clubId);
  const squad = (playersByClub?.get(clubId) ?? career.players.filter((player) => player.clubId === clubId)).filter((player) => player.age >= 16);
  const captain = squad.find((player) => player.id === club.captainId) ?? null;
  const viceCaptain = squad.find((player) => player.id === club.viceCaptainId) ?? null;
  const selected = clubId === career.clubId && career.lineup.length
    ? career.lineup.filter((id) => squad.some((player) => player.id === id))
    : [...squad].sort((a, b) => b.overall - a.overall).slice(0, 11).map((player) => player.id);
  const selectedIds = new Set(selected);
  const connections = (career.playerRelationships ?? []).filter((link) => link.playerId !== link.linkedPlayerId && selectedIds.has(link.playerId) && selectedIds.has(link.linkedPlayerId));
  const relationshipImpact = connections.reduce((sum, link) => sum + (link.type === "Mentor" ? 0.16 : link.type === "Friend" ? 0.19 : -0.2) * (link.strength / 100), 0);
  const leaderImpact = (player: Player | null, multiplier: number) => {
    if (!player) return 0;
    const selectedFactor = selectedIds.has(player.id) ? 1 : 0.32;
    const traitBonus = player.personality === "Natural leader" ? 0.28 : player.personality === "Professional" || player.personality === "Team-first" ? 0.1 : 0;
    return (((player.leadership ?? 50) - 50) * 0.014 + traitBonus) * multiplier * selectedFactor;
  };
  const tension = Math.max(0, Math.min(100, club.dressingRoomTension ?? 12));
  const matchImpact = Math.max(-2.4, Math.min(1.8, leaderImpact(captain, 1) + leaderImpact(viceCaptain, 0.45) + relationshipImpact - tension * 0.015));
  return { captain, viceCaptain, tension, connections, matchImpact, squadSize: squad.length };
}

export function getClubProfessionalStandards(career: Career, clubId = career.clubId, playersByClub?: Map<string, Player[]>) {
  const club = getClub(career, clubId);
  const squad = (playersByClub?.get(clubId) ?? career.players.filter((player) => player.clubId === clubId)).filter((player) => player.age >= 16);
  const averageProfessionalism = squad.length
    ? squad.reduce((total, player) => total + (player.professionalism ?? professionalismForPlayer(player.id, player.personality)), 0) / squad.length
    : 55;
  const coachingRoles: Partial<Record<StaffRole, number>> = {
    "First-Team Manager": 1.2,
    "Assistant Manager": 1,
    "First-Team Coach": 0.9,
    "Fitness Coach": 0.75,
    "Goalkeeping Coach": 0.35,
    "Academy Director": 0.65,
  };
  const coaches = (club.staff ?? []).filter((member) => coachingRoles[member.role]);
  const coachWeight = coaches.reduce((total, member) => total + (coachingRoles[member.role] ?? 0), 0);
  const coachingQuality = coachWeight
    ? coaches.reduce((total, member) => total + member.ability * (coachingRoles[member.role] ?? 0), 0) / coachWeight
    : 45;
  const captain = squad.find((player) => player.id === club.captainId);
  const leadershipQuality = captain ? captain.leadership ?? 50 : 45;
  const cultureScore = Math.round(averageProfessionalism * 0.55 + coachingQuality * 0.32 + leadershipQuality * 0.13);
  const trainingCulture = CLUB_TRAINING_CULTURE_OPTIONS.includes(club.trainingCulture as ClubTrainingCulture)
    ? club.trainingCulture as ClubTrainingCulture
    : defaultTrainingCulture(club.id, club.reputation);
  const cultureFactor = 1 + (cultureScore - 60) * 0.0022;
  const trainingPlanFactor = trainingCulture === "High-performance" ? 1.1 : trainingCulture === "Recovery-first" ? 0.91 : 1;
  const matchPlanBonus = trainingCulture === "High-performance" ? 0.16 : trainingCulture === "Recovery-first" ? -0.08 : 0;
  const injuryPlanFactor = trainingCulture === "High-performance" ? 1.12 : trainingCulture === "Recovery-first" ? 0.88 : 1;
  const trainingMultiplier = Math.max(0.82, Math.min(1.22, cultureFactor * trainingPlanFactor));
  const matchBonus = Math.max(-1.1, Math.min(1.1, (cultureScore - 60) * 0.022 + matchPlanBonus));
  const injuryRiskModifier = Math.max(0.84, Math.min(1.24, injuryPlanFactor * (1 - (cultureScore - 60) * 0.002)));
  const recoveryAdjustment = trainingCulture === "Recovery-first" ? 4 : trainingCulture === "High-performance" ? -2 : 0;
  return { trainingCulture, averageProfessionalism: Math.round(averageProfessionalism), coachingQuality: Math.round(coachingQuality), leadershipQuality: Math.round(leadershipQuality), cultureScore, trainingMultiplier, matchBonus, injuryRiskModifier, recoveryAdjustment };
}

export function setClubTrainingCulture(career: Career, trainingCulture: ClubTrainingCulture) {
  if (!CLUB_TRAINING_CULTURE_OPTIONS.includes(trainingCulture)) return career;
  const club = getClub(career);
  if (club.trainingCulture === trainingCulture) return career;
  const next = structuredClone(career);
  getClub(next).trainingCulture = trainingCulture;
  return next;
}

function leadershipAppointmentTension(previous: Player | null, next: Player, current: number) {
  const change = previous ? ((previous.leadership ?? 50) - (next.leadership ?? 50)) * 0.08 : 0;
  const personalityAdjustment = next.personality === "Natural leader" ? -4 : next.personality === "Professional" || next.personality === "Team-first" ? -2 : next.personality === "Fiery" ? 3 : 0;
  return Math.max(0, Math.min(100, Math.round(current + change + personalityAdjustment)));
}

export function appointClubCaptain(career: Career, playerId: string) {
  const next = structuredClone(career);
  const club = getClub(next);
  const player = next.players.find((item) => item.id === playerId && item.clubId === club.id && item.age >= 16);
  if (!player || player.id === club.captainId) return career;
  const previous = next.players.find((item) => item.id === club.captainId) ?? null;
  const oldCaptainId = club.captainId;
  club.captainId = player.id;
  club.viceCaptainId = oldCaptainId && oldCaptainId !== player.id ? oldCaptainId : next.players.find((item) => item.id === club.viceCaptainId && item.clubId === club.id && item.id !== player.id)?.id;
  club.dressingRoomTension = leadershipAppointmentTension(previous, player, club.dressingRoomTension ?? 12);
  next.news.unshift({ id: `captain-${next.season}-${next.round}-${player.id}`, date: "Today", headline: `${player.name} takes the captain's armband`, body: `${club.name} confirm a change in the dressing-room leadership group.`, type: "club" });
  return next;
}

export function appointViceCaptain(career: Career, playerId: string) {
  const next = structuredClone(career);
  const club = getClub(next);
  const player = next.players.find((item) => item.id === playerId && item.clubId === club.id && item.age >= 16 && item.id !== club.captainId);
  if (!player || player.id === club.viceCaptainId) return career;
  const previous = next.players.find((item) => item.id === club.viceCaptainId) ?? null;
  club.viceCaptainId = player.id;
  club.dressingRoomTension = leadershipAppointmentTension(previous, player, club.dressingRoomTension ?? 12);
  next.news.unshift({ id: `vice-captain-${next.season}-${next.round}-${player.id}`, date: "Today", headline: `${player.name} named vice-captain`, body: `${club.name} strengthen the leadership group ahead of the next fixture.`, type: "club" });
  return next;
}

function addRelationshipMemoryEvent(career: Career, event: Omit<RelationshipMemoryEvent, "id" | "date" | "season" | "round" | "manager" | "clubId">) {
  career.relationshipMemory ??= [];
  career.relationshipMemorySequence = (career.relationshipMemorySequence ?? career.relationshipMemory.length) + 1;
  const sequence = career.relationshipMemorySequence;
  career.relationshipMemory.unshift({
    ...event,
    id: `${career.id}-relationship-${sequence}`,
    date: getCalendarDate(career),
    season: career.season,
    round: career.round,
    manager: career.manager,
    clubId: career.clubId,
  });
  career.relationshipMemory = career.relationshipMemory.slice(0, 400);
}

export function getPlayerRelationshipMemory(career: Career, playerId: string) {
  const events = (career.relationshipMemory ?? []).filter((event) => event.subjectType === "Player" && event.subjectId === playerId);
  const score = events.reduce((total, event) => total + event.trustDelta * Math.pow(0.76, Math.max(0, career.season - event.season)), 0);
  return {
    trust: Math.max(0, Math.min(100, Math.round(50 + score))),
    interactionCount: events.length,
    events: events.slice(0, 8),
  };
}

export function makeManagerPromise(career: Career, kind: ManagerPromiseKind, playerId?: string) {
  const activePromises = (career.managerPromises ?? []).filter((promise) => promise.status === "Active");
  if (activePromises.length >= 3 || activePromises.some((promise) => promise.kind === kind)) return career;
  const rounds = getCurrentLeague(career).rounds;
  if (!getNextFixture(career) || career.round > rounds) return career;
  const player = kind === "Regular starts" ? career.players.find((item) => item.id === playerId && item.clubId === career.clubId && item.age >= 16) : null;
  if (kind === "Regular starts" && (!player || career.round > rounds - 7)) return career;
  if (kind === "Winning run" && career.round > rounds - 1) return career;
  const audience: ManagerPromise["audience"] = kind === "League target" ? "Board" : kind === "Regular starts" ? "Player" : "Supporters";
  const target = kind === "League target" ? getClub(career).targetPosition : kind === "Regular starts" ? 8 : 2;
  const promise: ManagerPromise = {
    id: `${career.id}-promise-${career.season}-${career.round}-${(career.managerPromises ?? []).length + 1}`,
    kind,
    audience,
    season: career.season,
    createdRound: career.round,
    deadlineRound: kind === "Winning run" ? Math.min(rounds, career.round + 4) : rounds,
    target,
    progress: 0,
    ...(player ? { playerId: player.id } : {}),
    status: "Active",
  };
  const next = structuredClone(career);
  next.managerPromises ??= [];
  next.managerPromises.unshift(promise);
  const detail = kind === "League target" ? `The board have been told ${getClub(career).name} will finish in the top ${target}.` : kind === "Regular starts" ? `${player!.name} has been promised at least ${target} first-team starts this season.` : `Supporters have been promised two consecutive wins before round ${promise.deadlineRound}.`;
  next.news.unshift({ id: promise.id, date: "Today", headline: `${career.manager} makes a promise to ${audience.toLowerCase()}`, body: detail, type: "club" });
  addRelationshipMemoryEvent(next, {
    subjectType: audience,
    ...(player ? { subjectId: player.id } : {}),
    subjectName: player?.name ?? (audience === "Board" ? `${getClub(next).name} board` : `${getClub(next).name} supporters`),
    interaction: "Promise",
    outcome: "Made",
    trustDelta: 0,
    detail,
  });
  return next;
}

function resolveManagerPromise(career: Career, promise: ManagerPromise, kept: boolean) {
  promise.status = kept ? "Kept" : "Broken";
  promise.resolvedRound = career.round;
  const club = getClub(career);
  const player = promise.playerId ? career.players.find((item) => item.id === promise.playerId) : null;
  if (promise.audience === "Board") club.boardTrust = Math.max(0, Math.min(100, club.boardTrust + (kept ? 4 : -8)));
  if (promise.audience === "Supporters") club.supporterConfidence = Math.max(0, Math.min(100, club.supporterConfidence + (kept ? 5 : -7)));
  if (promise.audience === "Player" && player) {
    player.managerRapport = Math.max(0, Math.min(100, (player.managerRapport ?? 58) + (kept ? 7 : -10)));
    player.morale = Math.max(0, Math.min(100, player.morale + (kept ? 4 : -8)));
  }
  if (!kept) career.pressure = Math.min(100, (career.pressure ?? 18) + 4);
  const headline = kept ? `${career.manager} keeps a promise to ${promise.audience.toLowerCase()}` : `${career.manager} falls short on a promise to ${promise.audience.toLowerCase()}`;
  career.news.unshift({ id: `${promise.id}-${promise.status.toLowerCase()}`, date: "Today", headline, body: kept ? "The commitment is fulfilled. Trust in the manager rises." : "The commitment is missed. Confidence falls and questions follow.", type: kept ? "club" : "press" });
  const subject = player?.name ?? (promise.audience === "Board" ? `${club.name} board` : `${club.name} supporters`);
  addRelationshipMemoryEvent(career, {
    subjectType: promise.audience,
    ...(player ? { subjectId: player.id } : {}),
    subjectName: subject,
    interaction: "Promise",
    outcome: kept ? "Kept" : "Broken",
    trustDelta: promise.audience === "Player" ? (kept ? 7 : -12) : kept ? 5 : -8,
    detail: `${headline}: ${kept ? "the commitment was fulfilled" : "the commitment was missed"}.`,
  });
}

function updateManagerPromisesAfterMatch(career: Career, outcome: "win" | "draw" | "loss", startingPlayers: Player[]) {
  const startingIds = new Set(startingPlayers.map((player) => player.id));
  for (const promise of career.managerPromises ?? []) {
    if (promise.status !== "Active" || promise.season !== career.season) continue;
    if (promise.kind === "Regular starts" && startingIds.has(promise.playerId ?? "")) promise.progress += 1;
    if (promise.kind === "Winning run") promise.progress = outcome === "win" ? promise.progress + 1 : 0;
    if (promise.kind !== "League target" && promise.progress >= promise.target) resolveManagerPromise(career, promise, true);
    else if (promise.kind !== "League target" && career.round >= promise.deadlineRound) resolveManagerPromise(career, promise, false);
  }
}

function settleSeasonPromises(career: Career, finishedSeason: number, finalPosition: number) {
  for (const promise of career.managerPromises ?? []) {
    if (promise.status !== "Active" || promise.season !== finishedSeason) continue;
    const kept = promise.kind === "League target" ? finalPosition <= promise.target : promise.progress >= promise.target;
    resolveManagerPromise(career, promise, kept);
  }
}

export function getNextFixture(career: Career) {
  return [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter((fixture) => fixture.season === career.season && !fixture.played && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId))
    .sort((first, second) => first.date.localeCompare(second.date)
      || Number(first.competition === "national-cup") - Number(second.competition === "national-cup")
      || first.id.localeCompare(second.id))[0] ?? null;
}

export function getCareerFixture(career: Career, fixtureId: string) {
  return career.fixtures.find((fixture) => fixture.id === fixtureId)
    ?? career.domesticCupFixtures?.find((fixture) => fixture.id === fixtureId)
    ?? career.domesticCupHistory?.flatMap((cup) => cup.matches ?? []).find((fixture) => fixture.id === fixtureId)
    ?? career.continentalFixtures?.find((fixture) => fixture.id === fixtureId)
    ?? career.continentalHistory?.flatMap((competition) => competition.matches ?? []).find((fixture) => fixture.id === fixtureId)
    ?? career.matchArchive?.find((fixture) => fixture.id === fixtureId)
    ?? null;
}

export function addCalendarDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function settleTransferInstallments(career: Career, throughDate: string) {
  const pending = career.transferInstallments ?? [];
  if (!pending.length) return;
  const stillOwed: TransferInstallmentPlan[] = [];
  for (const plan of pending) {
    const buyer = career.clubs.find((club) => club.id === plan.buyerClubId);
    const seller = career.clubs.find((club) => club.id === plan.sellerClubId);
    if (!buyer || !seller || !Number.isFinite(plan.installmentsRemaining) || plan.installmentsRemaining < 1) continue;
    let remaining = plan.installmentsRemaining;
    let dueDate = plan.nextDueDate;
    while (remaining > 0 && dueDate <= throughDate) {
      const payment = remaining === 1 ? plan.finalInstallmentAmount : plan.installmentAmount;
      if (!Number.isFinite(payment) || payment <= 0) break;
      buyer.balance -= payment;
      seller.balance += payment;
      seller.transferBudget += Math.round(payment * 0.1);
      if (buyer.id === career.clubId) career.finance.unshift({ date: dateLabel(dueDate), label: `Transfer instalment Â· ${plan.playerName}`, amount: -payment });
      remaining -= 1;
      dueDate = addCalendarDays(dueDate, 30);
    }
    if (remaining > 0) stillOwed.push({ ...plan, installmentsRemaining: remaining, nextDueDate: dueDate });
  }
  career.transferInstallments = stillOwed;
  career.finance = career.finance.slice(0, 120);
}

/** Copy only the parts of a career that calendar processing can mutate.
 * The player database is the largest part of a save and calendar updates do
 * not edit player records, so sharing that immutable array avoids copying tens
 * of thousands of player profiles for a date change.
 */
function cloneCareerForCalendarUpdate(career: Career): Career {
  return {
    ...career,
    clubs: career.clubs.map((club) => ({ ...club })),
    finance: [...career.finance],
    news: [...career.news],
    scoutingAssignments: career.scoutingAssignments ? [...career.scoutingAssignments] : undefined,
    scoutingReports: career.scoutingReports ? [...career.scoutingReports] : undefined,
    oppositionScoutingAssignments: career.oppositionScoutingAssignments?.map((assignment) => ({ ...assignment })),
    oppositionScoutingReports: career.oppositionScoutingReports?.map((report) => ({
      ...report,
      opponentForm: [...report.opponentForm],
      opponentKeyPlayers: report.opponentKeyPlayers?.map((player) => ({ ...player })),
      opponentObservedPlayers: report.opponentObservedPlayers?.map((player) => ({ ...player })),
    })),
    playerTrials: career.playerTrials?.map((trial) => ({ ...trial })),
    areaScoutingAssignments: career.areaScoutingAssignments?.map((assignment) => ({ ...assignment })),
  };
}

export function advanceCareerDays(career: Career, days = 1) {
  if (career.unemployed || (career.activeMatch && !isManagedMatchComplete(career.activeMatch))) return career;
  const count = Math.max(0, Math.min(365, Math.floor(days)));
  if (count === 0) return career;
  const next = cloneCareerForCalendarUpdate(career);
  const previousDate = getCalendarDate(career);
  next.calendarDate = addCalendarDays(previousDate, count);
  settleTransferInstallments(next, next.calendarDate);
  addScoutingCompletionNews(next, previousDate, next.calendarDate);
  addRegularNewsroomUpdates(next, previousDate, next.calendarDate);
  return next;
}

export type DailyAdvanceResult = { career: Career; event: "day" | "matchday" | "international" | "scouting" | "inbox" | "unavailable"; advancedDays: number; message: string };

function nextInternationalFixtureDate(career: Career, afterDate: string) {
  return (career.internationalFixtures ?? []).filter((fixture) => !fixture.played && fixture.date > afterDate).map((fixture) => fixture.date).sort()[0];
}

function simulateInternationalCalendarEvent(career: Career, date: string, fromDate: string) {
  const context = structuredClone(career);
  context.calendarDate = date;
  settleTransferInstallments(context, date);
  const previousDate = fromDate < date ? fromDate : addCalendarDays(date, -1);
  addScoutingCompletionNews(context, previousDate, date);
  addRegularNewsroomUpdates(context, previousDate, date);
  // The international report describes the event that stopped the calendar,
  // so keep it above routine weekly headlines added for the same date range.
  return simulateInternationalWindow(context, date);
}

/** Advances one in-game day. Reaching a fixture date pauses on the tactics screen instead of simulating the match. */
export function advanceCareerCalendarDay(career: Career): DailyAdvanceResult {
  if (career.activeMatch && !isManagedMatchComplete(career.activeMatch)) return { career, event: "unavailable", advancedDays: 0, message: "Finish the live match before advancing the calendar." };
  if (isSeasonComplete(career)) return { career, event: "unavailable", advancedDays: 0, message: "The season is complete. Start pre-season to continue." };
  const currentDate = getCalendarDate(career);
  const unresolvedBid = (career.incomingTransferOffers ?? []).find((offer) => offer.status === "Pending" && offer.expiresDate >= currentDate);
  if (unresolvedBid && !career.unemployed) {
    return { career, event: "inbox", advancedDays: 0, message: "A club has made a formal bid. Resolve the urgent transfer message before the calendar or matchday can continue." };
  }
  const scheduled = career.fixtures.filter((item) => item.round === career.round && !item.played && item.competition !== "national-cup");
  const leagueFixture = career.unemployed ? undefined : scheduled.find((item) => item.homeClubId === career.clubId || item.awayClubId === career.clubId);
  const eventDate = scheduled[0]?.date;
  const nextCupFixture = (career.domesticCupFixtures ?? []).filter((item) => !item.played).sort((first, second) => first.date.localeCompare(second.date))[0];
  const cupDate = nextCupFixture?.date;
  const cupRound = nextCupFixture?.competitionRound;
  const cupRoundFixtures = cupRound === undefined ? [] : (career.domesticCupFixtures ?? []).filter((item) => item.competitionRound === cupRound && !item.played);
  const userCupFixture = career.unemployed ? undefined : cupRoundFixtures.find((item) => item.homeClubId === career.clubId || item.awayClubId === career.clubId);
  const nextContinentalFixture = (career.continentalFixtures ?? []).filter((item) => !item.played).sort((first, second) => first.date.localeCompare(second.date))[0];
  const continentalDate = nextContinentalFixture?.date;
  const continentalRound = nextContinentalFixture?.competitionRound;
  const continentalCompetitionName = nextContinentalFixture?.competitionName;
  const continentalRoundFixtures = continentalRound === undefined ? [] : (career.continentalFixtures ?? []).filter((item) => item.competitionName === continentalCompetitionName && item.competitionRound === continentalRound && item.date === continentalDate && !item.played);
  const userContinentalFixture = career.unemployed ? undefined : continentalRoundFixtures.find((item) => item.homeClubId === career.clubId || item.awayClubId === career.clubId);
  if (!eventDate && !cupDate && !continentalDate) return { career, event: "unavailable", advancedDays: 0, message: "There are no fixtures scheduled for this world week." };
  const nextFootballDate = [eventDate, cupDate, continentalDate].filter((date): date is string => Boolean(date)).sort()[0];
  const settleCupRound = (date: string) => {
    const next = prepareCalendarArrival(career, date, currentDate);
    const result = playMatchday(next, undefined, undefined, undefined, { competition: "national-cup", competitionRound: cupRound! });
    addScoutingCompletionNews(result, currentDate, date);
    addRegularNewsroomUpdates(result, currentDate, date);
    return result;
  };
  const settleContinentalRound = (date: string) => {
    const next = prepareCalendarArrival(career, date, currentDate);
    const result = playMatchday(next, undefined, undefined, undefined, { competition: "continental-cup", competitionRound: continentalRound!, competitionName: continentalCompetitionName });
    addScoutingCompletionNews(result, currentDate, date);
    addRegularNewsroomUpdates(result, currentDate, date);
    return result;
  };
  const todaysInternationalFixtures = (career.internationalFixtures ?? []).some((item) => !item.played && item.date <= currentDate);
  if (todaysInternationalFixtures) {
    const internationalDate = (career.internationalFixtures ?? []).filter((item) => !item.played && item.date <= currentDate).map((item) => item.date).sort()[0];
    const next = simulateInternationalCalendarEvent(career, internationalDate, currentDate);
    return { career: next, event: "international", advancedDays: 0, message: "International results are recorded. Group tables, call-ups and player appearances are saved in the international centre." };
  }
  if (continentalDate && currentDate >= continentalDate && continentalDate === nextFootballDate) {
    if (userContinentalFixture) return { career: prepareCalendarArrival(career, currentDate), event: "matchday", advancedDays: 0, message: `${nextContinentalFixture.competitionName} Â· ${CONTINENTAL_STAGE_NAMES[Math.max(0, (continentalRound ?? 1) - 1)]}. Select your team and match plan.` };
    return { career: settleContinentalRound(continentalDate), event: "day", advancedDays: 0, message: `Continental round ${continentalRound} results are in across the confederations.` };
  }
  if (cupDate && currentDate >= cupDate && cupDate === nextFootballDate) {
    if (userCupFixture) return { career: prepareCalendarArrival(career, currentDate), event: "matchday", advancedDays: 0, message: `${career.domesticCup?.name ?? "National cup"} matchday. Set your team and match plan.` };
    return { career: settleCupRound(cupDate), event: "day", advancedDays: 0, message: `${career.domesticCup?.name ?? "National cup"} round ${cupRound} results are in across the country.` };
  }
  if (leagueFixture && currentDate >= leagueFixture.date) return { career: prepareCalendarArrival(career, currentDate), event: "matchday", advancedDays: 0, message: "It is matchday. Set your team and match plan." };
  if (!leagueFixture && eventDate && currentDate >= eventDate) {
    const next = playMatchday(prepareCalendarArrival(career, currentDate), undefined);
    return { career: next, event: "day", advancedDays: 0, message: career.unemployed ? "The football world has completed its fixtures for this week under AI management." : "The other leagues have completed their fixtures for this world week." };
  }
  const nextDate = addCalendarDays(currentDate, 1);
  const nextInternationalDate = nextInternationalFixtureDate(career, currentDate);
  if (nextInternationalDate && nextInternationalDate <= nextDate && (!nextFootballDate || nextInternationalDate <= nextFootballDate)) {
    const next = simulateInternationalCalendarEvent(career, nextInternationalDate, currentDate);
    const days = Math.max(1, Math.round((new Date(`${nextInternationalDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    return { career: next, event: "international", advancedDays: days, message: "International results are recorded. Group tables, call-ups and player appearances are saved in the international centre." };
  }
  if (continentalDate && continentalDate <= nextDate && continentalDate === nextFootballDate) {
    const days = Math.max(1, Math.round((new Date(`${continentalDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    if (userContinentalFixture) return { career: prepareCalendarArrival(career, continentalDate, currentDate), event: "matchday", advancedDays: days, message: `${nextContinentalFixture.competitionName} Â· ${CONTINENTAL_STAGE_NAMES[Math.max(0, (continentalRound ?? 1) - 1)]}. Select your team and match plan.` };
    return { career: settleContinentalRound(continentalDate), event: "day", advancedDays: days, message: `Continental round ${continentalRound} results are in across the confederations.` };
  }
  if (cupDate && cupDate <= nextDate && cupDate === nextFootballDate) {
    const days = Math.max(1, Math.round((new Date(`${cupDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    if (userCupFixture) return { career: prepareCalendarArrival(career, cupDate, currentDate), event: "matchday", advancedDays: days, message: `${career.domesticCup?.name ?? "National cup"} matchday. Set your team and match plan.` };
    return { career: settleCupRound(cupDate), event: "day", advancedDays: days, message: `${career.domesticCup?.name ?? "National cup"} round ${cupRound} results are in across the country.` };
  }
  if (leagueFixture && nextDate >= leagueFixture.date) {
    const days = Math.max(1, Math.round((new Date(`${leagueFixture.date}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    return { career: prepareCalendarArrival(career, leagueFixture.date, currentDate), event: "matchday", advancedDays: days, message: "It is matchday. Set your team and match plan." };
  }
  if (!leagueFixture && eventDate && nextDate >= eventDate) {
    const next = playMatchday({ ...career, calendarDate: eventDate }, undefined);
    addScoutingCompletionNews(next, currentDate, eventDate);
    addRegularNewsroomUpdates(next, currentDate, eventDate);
    return { career: next, event: "day", advancedDays: Math.max(1, Math.round((new Date(`${eventDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000)), message: career.unemployed ? "The football world has completed its fixtures for this week under AI management." : "The other leagues have completed their fixtures for this world week." };
  }
  const next = cloneCareerForCalendarUpdate(career);
  next.calendarDate = nextDate;
  settleTransferInstallments(next, nextDate);
  addScoutingCompletionNews(next, currentDate, nextDate);
  addRegularNewsroomUpdates(next, currentDate, nextDate);
  const oppositionReportFiled = (next.oppositionScoutingReports ?? []).some((report) => report.completedDate === nextDate && (report.managerId === career.id || report.clubId === career.clubId));
  const event = leagueFixture && nextDate === leagueFixture.date || userCupFixture && nextDate === cupDate ? "matchday" : oppositionReportFiled || (next.scoutingReports ?? []).some((report) => report.availableDate === nextDate && (report.managerId === career.id || report.clubId === career.clubId)) || (next.areaScoutingAssignments ?? []).some((assignment) => assignment.status === "Complete" && assignment.availableDate === nextDate && assignment.managerId === career.id) ? "scouting" : "day";
  return { career: next, event, advancedDays: 1, message: event === "matchday" ? "It is matchday. Set your team and match plan." : oppositionReportFiled ? "The opposition analysis is filed. Review the tactical report before matchday." : event === "scouting" ? "Your scouting assessment is complete. New player ratings are available." : "The club day has advanced." };
}

export function getCalendarDate(career: Career) {
  if (career.calendarDate) return career.calendarDate;
  const previous = career.fixtures.find((fixture) => fixture.round === career.round - 1)?.date;
  return previous ?? `${2026 + career.season - 1}-07-01`;
}

export function requestManagerLeave(career: Career, days: number) {
  if (![3, 7, 14].includes(days)) return { career, approved: false, message: "Choose a three, seven or fourteen day request." };
  if (career.unemployed || isSeasonComplete(career) || career.activeMatch) return { career, approved: false, message: "The board cannot approve leave during this management situation." };
  if (career.managerLeave?.status === "active") return { career, approved: false, message: "You are already on approved leave." };
  const club = getClub(career);
  const pressure = career.pressure ?? 18;
  const boardTrust = club.boardTrust;
  const minimumTrust = days === 14 ? 55 : days === 7 ? 40 : 25;
  const maximumPressure = days === 14 ? 48 : days === 7 ? 60 : 78;
  const approved = boardTrust >= minimumTrust && pressure < maximumPressure;
  if (!approved) {
    const reason = boardTrust < minimumTrust ? "The board wants to see stronger confidence before approving time away." : "The board needs you available while results and club pressure are high.";
    const next = structuredClone(career);
    next.news.unshift({ id: `leave-refused-s${career.season}-r${career.round}`, date: "Today", headline: "The board declines the holiday request", body: reason, type: "club" });
    return { career: next, approved: false, message: reason };
  }
  const startDate = addCalendarDays(getCalendarDate(career), 1);
  const endDate = addCalendarDays(getCalendarDate(career), days);
  const next = structuredClone(career);
  const message = `The board approves ${days} days away. Your assistant will handle selection and matchday decisions; urgent club news can bring you back early.`;
  next.managerLeave = { startDate, endDate, days, status: "active", message };
  next.news.unshift({ id: `leave-approved-s${career.season}-r${career.round}`, date: "Today", headline: `${career.manager} takes ${days} days away`, body: message, type: "club" });
  return { career: next, approved: true, message };
}

export function endManagerLeaveEarly(career: Career) {
  const leave = career.managerLeave;
  if (!leave || leave.status !== "active") return career;
  const next = structuredClone(career);
  const message = "You have returned from leave and resumed matchday responsibilities.";
  next.managerLeave = { ...leave, status: "completed", message };
  next.news.unshift({ id: `leave-return-s${career.season}-r${career.round}`, date: "Today", headline: `${career.manager} returns to the club`, body: message, type: "club" });
  return next;
}

export type CalendarAdvanceResult = { career: Career; advancedDays: number; event: "matchday" | "international" | "holiday-return" | "scouting" | "unavailable"; urgentNews: NewsItem[]; message: string };

export function advanceToNextCalendarEvent(career: Career, seed?: number): CalendarAdvanceResult {
  if (career.unemployed) return { career, advancedDays: 0, event: "unavailable", urgentNews: [], message: "Apply for a new club before advancing your career." };
  if (career.activeMatch && !isManagedMatchComplete(career.activeMatch)) {
    return { career, advancedDays: 0, event: "unavailable", urgentNews: [], message: "Finish the live match before advancing the calendar." };
  }
  const scheduledWeek = career.fixtures.filter((fixture) => fixture.round === career.round && !fixture.played && fixture.competition !== "national-cup");
  const leagueDate = scheduledWeek[0]?.date;
  const nextCupFixture = (career.domesticCupFixtures ?? []).filter((fixture) => !fixture.played).sort((first, second) => first.date.localeCompare(second.date))[0];
  const cupDate = nextCupFixture?.date;
  const cupRound = nextCupFixture?.competitionRound;
  const nextContinentalFixture = (career.continentalFixtures ?? []).filter((fixture) => !fixture.played).sort((first, second) => first.date.localeCompare(second.date))[0];
  const continentalDate = nextContinentalFixture?.date;
  const continentalRound = nextContinentalFixture?.competitionRound;
  const cupIsNext = Boolean(cupDate && (!leagueDate || cupDate <= leagueDate) && (!continentalDate || cupDate <= continentalDate));
  const continentalIsNext = Boolean(!cupIsNext && continentalDate && (!leagueDate || continentalDate <= leagueDate));
  const eventDate = cupIsNext ? cupDate : continentalIsNext ? continentalDate : leagueDate;
  if (!eventDate) return { career, advancedDays: 0, event: "unavailable", urgentNews: [], message: "There are no further fixtures in this calendar week." };
  const currentDate = getCalendarDate(career);
  const internationalDate = nextInternationalFixtureDate(career, currentDate);
  const nextMajorDate = internationalDate && internationalDate < eventDate ? internationalDate : eventDate;
  const nextScoutingDate = [
    ...(career.scoutingReports ?? [])
    .filter((report) => report.availableDate && report.availableDate > currentDate && report.availableDate < nextMajorDate && (report.managerId === career.id || report.clubId === career.clubId))
    .map((report) => report.availableDate!),
    ...(career.areaScoutingAssignments ?? [])
      .filter((assignment) => assignment.status === "In progress" && assignment.availableDate > currentDate && assignment.availableDate < nextMajorDate && assignment.managerId === career.id)
      .map((assignment) => assignment.availableDate),
    ...(career.oppositionScoutingAssignments ?? [])
      .filter((assignment) => assignment.status === "In progress" && assignment.availableDate > currentDate && assignment.availableDate < nextMajorDate && (assignment.managerId === career.id || assignment.clubId === career.clubId))
      .map((assignment) => assignment.availableDate),
    ...(career.playerTrials ?? [])
      .filter((trial) => trial.status === "In progress" && trial.availableDate > currentDate && trial.availableDate < nextMajorDate && trial.managerId === career.id)
      .map((trial) => trial.availableDate),
  ]
    .sort()[0];
  if (nextScoutingDate) {
    const next = structuredClone(career);
    next.calendarDate = nextScoutingDate;
    settleTransferInstallments(next, nextScoutingDate);
    addScoutingCompletionNews(next, currentDate, nextScoutingDate);
    addRegularNewsroomUpdates(next, currentDate, nextScoutingDate);
    const days = Math.max(0, Math.round((new Date(`${nextScoutingDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    return { career: next, advancedDays: days, event: "scouting", urgentNews: [], message: "Scouting and trial reports due today are filed. Newly assessed player ratings are now available in the club file." };
  }
  if (career.managerLeave?.status === "active" && nextMajorDate > career.managerLeave.endDate) {
    const next = structuredClone(career);
    const days = Math.max(0, Math.round((new Date(`${career.managerLeave.endDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    next.calendarDate = career.managerLeave.endDate;
    settleTransferInstallments(next, next.calendarDate);
    next.managerLeave = { ...career.managerLeave, status: "completed", message: "Your approved leave has ended. You are back in charge." };
    addScoutingCompletionNews(next, currentDate, next.calendarDate);
    addRegularNewsroomUpdates(next, currentDate, next.calendarDate);
    return { career: next, advancedDays: days, event: "holiday-return", urgentNews: [], message: next.managerLeave.message };
  }
  if (internationalDate && internationalDate < eventDate) {
    const next = simulateInternationalCalendarEvent(career, internationalDate, currentDate);
    const days = Math.max(0, Math.round((new Date(`${internationalDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
    return { career: next, advancedDays: days, event: "international", urgentNews: [], message: "International results are recorded. Group tables, call-ups and player appearances are saved in the international centre." };
  }
  const beforeIds = new Set(career.news.map((item) => item.id));
  const days = Math.max(0, Math.round((new Date(`${eventDate}T12:00:00Z`).getTime() - new Date(`${currentDate}T12:00:00Z`).getTime()) / 86_400_000));
  const competitionOverride = cupIsNext && cupRound !== undefined
    ? { competition: "national-cup" as const, competitionRound: cupRound }
    : continentalIsNext && continentalRound !== undefined
      ? { competition: "continental-cup" as const, competitionRound: continentalRound, competitionName: nextContinentalFixture?.competitionName }
      : undefined;
  const next = playMatchday({ ...career, calendarDate: eventDate }, seed, undefined, undefined, competitionOverride);
  addScoutingCompletionNews(next, currentDate, eventDate);
  addRegularNewsroomUpdates(next, currentDate, eventDate);
  const urgentNews = next.news.filter((item) => item.urgent && !beforeIds.has(item.id));
  if (next.managerLeave?.status === "active") {
    if (urgentNews.length) {
      next.managerLeave = { ...next.managerLeave, status: "interrupted", message: "Your leave has been interrupted by urgent club news. You are back in charge." };
    } else if (eventDate >= next.managerLeave.endDate) {
      next.managerLeave = { ...next.managerLeave, status: "completed", message: "Your approved leave has ended. You are back in charge." };
    }
  }
  const message = urgentNews.length ? urgentNews[0].headline : next.managerLeave?.status === "completed" ? next.managerLeave.message : continentalIsNext ? `${nextContinentalFixture?.competitionName ?? "Continental cup"} matchday has been played.` : "The calendar has advanced to matchday.";
  return { career: next, advancedDays: days, event: "matchday", urgentNews, message };
}

export const MATCH_PREPARATION_PLANS: MatchPreparationPlan[] = ["Press their build-up", "Break the press", "Protect against counters"];

function oppositionFixtureFor(career: Career, fixtureId?: string) {
  const fixture = fixtureId ? getCareerFixture(career, fixtureId) : getNextFixture(career);
  if (!fixture || fixture.played || ![fixture.homeClubId, fixture.awayClubId].includes(career.clubId)) return null;
  return fixture;
}

export function getOppositionScoutingAssignment(career: Career, fixtureId?: string) {
  const fixture = oppositionFixtureFor(career, fixtureId);
  if (!fixture) return null;
  const opponentClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  return (career.oppositionScoutingAssignments ?? []).find((assignment) => assignment.fixtureId === fixture.id
    && assignment.opponentClubId === opponentClubId && (assignment.managerId === career.id || assignment.clubId === career.clubId)) ?? null;
}

export function getOppositionScoutingReport(career: Career, fixtureId?: string) {
  const fixture = oppositionFixtureFor(career, fixtureId);
  if (!fixture) return null;
  const opponentClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  return (career.oppositionScoutingReports ?? []).find((report) => report.fixtureId === fixture.id
    && report.opponentClubId === opponentClubId && (report.managerId === career.id || report.clubId === career.clubId)) ?? null;
}

export function getOppositionScoutingDaysRemaining(career: Career, assignment = getOppositionScoutingAssignment(career)) {
  if (!assignment || assignment.status !== "In progress") return 0;
  const current = new Date(`${getCalendarDate(career)}T12:00:00.000Z`).getTime();
  const available = new Date(`${assignment.availableDate}T12:00:00.000Z`).getTime();
  return Math.max(0, Math.ceil((available - current) / 86_400_000));
}

export function getOppositionScoutingCost(career: Career, fixtureId?: string) {
  if (getOppositionScoutingReport(career, fixtureId) || getOppositionScoutingAssignment(career, fixtureId)) return 0;
  const club = getClub(career);
  const base = 4_000 + Math.round(club.reputation * 170);
  const scoutDiscount = Math.min(0.3, Math.max(0, (responsibilityAbility(career, "scouting") - 40) * 0.004));
  const facilityDiscount = Math.min(0.2, Math.max(0, club.scoutLevel - 1) * 0.035);
  return Math.max(2_500, Math.round((base * (1 - scoutDiscount - facilityDiscount)) / 500) * 500);
}

export function commissionOppositionScouting(career: Career, fixtureId?: string) {
  const fixture = oppositionFixtureFor(career, fixtureId);
  if (!fixture || career.unemployed || career.ownershipCareer || career.activeMatch
    || career.managerLeave?.status === "active" || getOppositionScoutingReport(career, fixture.id)
    || getOppositionScoutingAssignment(career, fixture.id)) return career;
  const currentDate = getCalendarDate(career);
  const daysUntilFixture = Math.round((new Date(`${fixture.date}T12:00:00.000Z`).getTime() - new Date(`${currentDate}T12:00:00.000Z`).getTime()) / 86_400_000);
  if (daysUntilFixture < 2) return career;
  const club = getClub(career);
  const cost = getOppositionScoutingCost(career, fixture.id);
  if (club.balance < cost) return career;
  const opponentClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const ability = responsibilityAbility(career, "scouting");
  const normalDuration = Math.max(3, Math.min(6, 7 - Math.floor(ability / 25)));
  const duration = Math.max(1, Math.min(normalDuration, daysUntilFixture - 1));
  const next = normalizeCareer(career);
  const commissionedDate = getCalendarDate(next);
  const assignment: OppositionScoutingAssignment = {
    id: `${next.id}-opposition-${stableSeed(`${fixture.id}:${commissionedDate}:${next.oppositionScoutingAssignments?.length ?? 0}`)}`,
    fixtureId: fixture.id,
    opponentClubId,
    commissionedDate,
    availableDate: addCalendarDays(commissionedDate, duration),
    managerId: next.id,
    clubId: club.id,
    status: "In progress",
  };
  next.oppositionScoutingAssignments ??= [];
  next.oppositionScoutingAssignments.unshift(assignment);
  next.oppositionScoutingAssignments = next.oppositionScoutingAssignments.slice(0, 100);
  const nextClub = getClub(next);
  nextClub.balance -= cost;
  next.finance.unshift({ date: dateLabel(commissionedDate), label: `Opposition analysis Â· ${getClub(next, opponentClubId).name}`, amount: -cost });
  next.news.unshift({
    id: `opposition-scout-start-${assignment.id}`,
    date: dateLabel(commissionedDate),
    headline: `Scouts begin preparing for ${getClub(next, opponentClubId).name}`,
    body: `The opposition analysis team is reviewing recent matches and tactical patterns. A confidential report is expected in ${duration} game day${duration === 1 ? "" : "s"}, before the fixture on ${dateLabel(fixture.date)}.`,
    type: "club",
    inboxCategory: "Scouting",
    inboxRoute: "tactics",
    relatedClubIds: [opponentClubId],
  });
  return next;
}

function buildOppositionScoutingSnapshot(career: Career, fixture: Fixture, opponentClubId: string) {
  const opponent = getClub(career, opponentClubId);
  const opponentStyle = opponent.aiTactics?.style ?? opponent.dna?.tacticalIdentity ?? "Possession";
  const opponentFormation = opponent.aiTactics?.formation ?? "4-2-3-1";
  const opponentMentality = opponent.aiTactics?.mentality ?? "Balanced";
  const allFixtures = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])];
  const recentOpponentFixtures = allFixtures
    .filter((item) => item.played && item.id !== fixture.id && item.date < fixture.date && (item.homeClubId === opponentClubId || item.awayClubId === opponentClubId) && item.homeGoals !== null && item.awayGoals !== null)
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 5);
  const playersById = new Map(career.players.map((player) => [player.id, player]));
  const opponentForm = recentOpponentFixtures.map((item) => {
    const opponentIsHome = item.homeClubId === opponentClubId;
    const goalsFor = opponentIsHome ? item.homeGoals ?? 0 : item.awayGoals ?? 0;
    const goalsAgainst = opponentIsHome ? item.awayGoals ?? 0 : item.homeGoals ?? 0;
    return goalsFor > goalsAgainst ? "W" : goalsFor < goalsAgainst ? "L" : "D";
  });
  const playerContributions = new Map<string, { playerId: string; playerName: string; position?: Position; goals: number; assists: number }>();
  const addContribution = (playerId: string | undefined, playerName: string | undefined, kind: "goals" | "assists") => {
    if (!playerId || !playerName) return;
    const player = playerContributions.get(playerId) ?? {
      playerId,
      playerName,
      position: playersById.get(playerId)?.position,
      goals: 0,
      assists: 0,
    };
    player[kind] += 1;
    playerContributions.set(playerId, player);
  };
  for (const recentFixture of recentOpponentFixtures) {
    for (const event of recentFixture.events ?? []) {
      if (event.type !== "goal" || event.clubId !== opponentClubId) continue;
      addContribution(event.playerId, event.playerName, "goals");
      addContribution(event.assistPlayerId, event.assistPlayerName, "assists");
    }
  }
  const opponentKeyPlayers = [...playerContributions.values()]
    .sort((first, second) => second.goals + second.assists - (first.goals + first.assists)
      || second.goals - first.goals || first.playerName.localeCompare(second.playerName))
    .slice(0, 4);
  const observedPlayers = new Map<string, { playerId: string; playerName: string; position: Position; starts: number; currentClubId: string | null }>();
  let opponentLineupSampleSize = 0;
  for (const recentFixture of recentOpponentFixtures) {
    const opponentIsHome = recentFixture.homeClubId === opponentClubId;
    const startingPlayerIds = opponentIsHome ? recentFixture.homeStartingPlayerIds : recentFixture.awayStartingPlayerIds;
    if (!startingPlayerIds?.length) continue;
    opponentLineupSampleSize += 1;
    for (const playerId of [...new Set(startingPlayerIds)].slice(0, 11)) {
      const player = playersById.get(playerId);
      if (!player) continue;
      const observed = observedPlayers.get(player.id) ?? {
        playerId: player.id,
        playerName: player.name,
        position: player.position,
        starts: 0,
        currentClubId: player.clubId,
      };
      observed.starts += 1;
      observedPlayers.set(player.id, observed);
    }
  }
  const opponentObservedPlayers = [...observedPlayers.values()]
    .sort((first, second) => second.starts - first.starts
      || first.position.localeCompare(second.position)
      || first.playerName.localeCompare(second.playerName))
    .slice(0, 11);
  const observedStats = recentOpponentFixtures.flatMap((recentFixture) => {
    if (!recentFixture.stats) return [];
    return [recentFixture.homeClubId === opponentClubId ? recentFixture.stats.home : recentFixture.stats.away];
  });
  const opponentStatsSampleSize = observedStats.length;
  const averageStat = (select: (stats: MatchTeamStats) => number) => opponentStatsSampleSize
    ? Math.round(observedStats.reduce((total, stats) => total + select(stats), 0) / opponentStatsSampleSize)
    : 0;
  const opponentAveragePossession = averageStat((stats) => stats.possession);
  const opponentAverageShots = averageStat((stats) => stats.shots);
  const opponentAverageShotsOnTarget = averageStat((stats) => stats.shotsOnTarget);
  const oppositionScoutAbility = responsibilityAbility(career, "scouting");
  const oppositionAnalysisAbility = responsibilityAbility(career, "matchPreparation");
  const opponentConfidence = Math.max(28, Math.min(92, Math.round(24 + oppositionScoutAbility * 0.34 + oppositionAnalysisAbility * 0.23
    + recentOpponentFixtures.length * 2.4 + opponentLineupSampleSize * 1.1 + opponentStatsSampleSize * 1.1)));
  const stylePattern = opponentStyle === "Possession"
    ? "Patient build-up through midfield, using short passing to keep the ball."
    : opponentStyle === "High press"
      ? "Aggressive pressure high up the pitch, especially just after losing possession."
      : "A compact shape, then quick forward runs when possession changes.";
  const matchEvidence = opponentStatsSampleSize
    ? `Across ${opponentStatsSampleSize} recent match${opponentStatsSampleSize === 1 ? "" : "es"} with saved statistics, they averaged ${opponentAveragePossession}% possession, ${opponentAverageShots} shots and ${opponentAverageShotsOnTarget} on target.`
    : "No saved shot or possession breakdown was available in the reviewed reports.";
  const lineupEvidence = opponentLineupSampleSize
    ? `${opponentLineupSampleSize} report${opponentLineupSampleSize === 1 ? " included" : "s included"} a saved starting XI; ${opponentObservedPlayers.filter((player) => player.starts >= Math.max(1, Math.ceil(opponentLineupSampleSize * 0.6))).length} players started in at least 60% of observed matches.`
    : "No starting-XI records were available in the reviewed match reports.";
  const opponentPattern = `${stylePattern} ${matchEvidence} ${lineupEvidence}`;
  const opponentStrength = opponentStyle === "Possession"
    ? "They can control the tempo and make opponents defend for long spells."
    : opponentStyle === "High press"
      ? "Their first pressure wave can force hurried passes and win the ball near goal."
      : "They can attack open space quickly when the opposition overcommits.";
  const opponentWeakness = opponentStyle === "Possession"
    ? "A midfield turnover can leave space behind their advancing players."
    : opponentStyle === "High press"
      ? "A clean pass through the press can expose space behind their defensive line."
      : "They may find chances harder to create against a settled defensive block.";
  const recommendedPlan: MatchPreparationPlan = opponentStyle === "Possession"
    ? "Press their build-up"
    : opponentStyle === "High press"
      ? "Break the press"
      : "Protect against counters";
  return {
    opponentStyle,
    opponentFormation,
    opponentMentality,
    opponentForm,
    opponentConfidence,
    opponentSampleSize: recentOpponentFixtures.length,
    opponentPattern,
    opponentStrength,
    opponentWeakness,
    recommendedPlan,
    opponentKeyPlayers,
    opponentObservedPlayers,
    opponentLineupSampleSize,
    opponentStatsSampleSize,
    opponentAveragePossession,
    opponentAverageShots,
    opponentAverageShotsOnTarget,
  };
}

export function getMatchPreparation(career: Career) {
  const fixture = getNextFixture(career);
  if (!fixture || fixture.played) return null;
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const opponent = getClub(career, opponentId);
  const assignment = getOppositionScoutingAssignment(career, fixture.id);
  const report = getOppositionScoutingReport(career, fixture.id);
  const opponentStyle = report?.opponentStyle ?? null;
  const recommendedStyle = opponentStyle ? counterStyleFor(opponentStyle) : null;
  const styleAdvantage = opponentStyle ? tacticalStyleAdvantage(safeFootballStyle(career.style), opponentStyle) : 0;
  const opponentFormation = report?.opponentFormation ?? null;
  const opponentMentality = report?.opponentMentality ?? null;
  const opponentForm = report?.opponentForm ?? [];
  const opponentConfidence = report?.opponentConfidence ?? 0;
  const opponentSampleSize = report?.opponentSampleSize ?? 0;
  const opponentPattern = report?.opponentPattern ?? null;
  const opponentStrength = report?.opponentStrength ?? null;
  const opponentWeakness = report?.opponentWeakness ?? null;
  const recommendedPlan = report?.recommendedPlan ?? null;
  const daysUntilFixture = Math.max(0, Math.round((new Date(`${fixture.date}T12:00:00.000Z`).getTime() - new Date(`${getCalendarDate(career)}T12:00:00.000Z`).getTime()) / 86_400_000));
  const scoutingCost = getOppositionScoutingCost(career, fixture.id);
  const canCommission = !report && !assignment && daysUntilFixture >= 2 && !career.unemployed && !career.ownershipCareer
    && !career.activeMatch && career.managerLeave?.status !== "active" && getClub(career).balance >= scoutingCost;
  const plan = career.matchPreparation?.fixtureId === fixture.id ? career.matchPreparation.plan : null;
  const coachInsight = Math.round(responsibilityAbility(career, "matchPreparation"));
  const matchRatingAdjustment = !report || plan === null ? 0 : plan === recommendedPlan
    ? 0.55 + (coachInsight - 50) * 0.008
    : -0.2;
  const feedback = !report
    ? assignment?.status === "In progress"
      ? `Scouts are still reviewing ${opponent.name}. The report is due ${dateLabel(assignment.availableDate)}; the tactical pattern remains confidential until then.`
      : `No opponent report has been commissioned for ${opponent.name}. Assign scouts to unlock their shape, recent form and a tailored rehearsal.`
    : plan === null
      ? `Staff read ${opponent.name} as a ${opponentStyle!.toLowerCase()} side. ${recommendedPlan} is the suggested rehearsal.`
    : plan === recommendedPlan
      ? `Rehearsal matches their ${opponentStyle!.toLowerCase()} approach. The staff expect this plan to create a small edge.`
      : `This rehearsal does not address their ${opponentStyle!.toLowerCase()} pattern. ${recommendedPlan} is the staff recommendation.`;
  return { fixture, opponent, assignment, report, opponentStyle, recommendedStyle, styleAdvantage, opponentFormation, opponentMentality, opponentForm, opponentConfidence, opponentSampleSize, opponentPattern, opponentStrength, opponentWeakness, plan: report ? plan : null, recommendedPlan, coachInsight, matchRatingAdjustment, feedback, daysUntilFixture, scoutingCost, canCommission };
}

export type ManagerBriefingRoute = "squad" | "tactics" | "transfers" | "finance" | "academy" | "clubhouse";
export type ManagerBriefingPriority = "Urgent" | "Watch" | "Opportunity";
export type ManagerBriefingItem = {
  id: string;
  priority: ManagerBriefingPriority;
  headline: string;
  detail: string;
  evidence: string;
  actionLabel: string;
  route: ManagerBriefingRoute;
};

/** Builds a deterministic manager briefing from the current saved career data. */
export function getManagerBriefing(career: Career, limit = 4): ManagerBriefingItem[] {
  const club = getClub(career);
  const table = getTable(career);
  const position = table.findIndex((row) => row.clubId === career.clubId) + 1;
  const row = table.find((entry) => entry.clubId === career.clubId)!;
  const items: ManagerBriefingItem[] = [];
  const selected = career.lineup
    .map((id) => career.players.find((player) => player.id === id && player.clubId === career.clubId))
    .filter((player): player is Player => Boolean(player));
  const unavailable = selected.filter((player) => (player.injuryWeeksRemaining ?? 0) > 0 || (player.suspensionMatchesRemaining ?? 0) > 0);

  if (unavailable.length) {
    const names = unavailable.slice(0, 2).map((player) => player.name).join(" and ");
    items.push({
      id: "selection-injuries",
      priority: "Urgent",
      headline: `${unavailable.length} selected player${unavailable.length === 1 ? " is" : "s are"} unavailable`,
      detail: `${names}${unavailable.length > 2 ? ` and ${unavailable.length - 2} more` : ""} cannot take part while injured or serving a ban. Review the XI before the next match.`,
      evidence: unavailable.map((player) => player.suspensionMatchesRemaining
        ? `${player.name} Â· Suspended ${player.suspensionMatchesRemaining} match${player.suspensionMatchesRemaining === 1 ? "" : "es"}`
        : `${player.name} Â· ${player.injuryWeeksRemaining} week${player.injuryWeeksRemaining === 1 ? "" : "s"}`).join("  /  "),
      actionLabel: "Review selection",
      route: "squad",
    });
  }

  const pressure = career.pressure ?? 18;
  const signals = getBoardPressureSignals(career);
  const winlessRun = career.winlessRun ?? 0;
  if (pressure >= 62 || winlessRun >= 6) {
    items.push({
      id: "board-pressure",
      priority: pressure >= 78 || winlessRun >= 9 ? "Urgent" : "Watch",
      headline: "Results are feeding board pressure",
      detail: `${club.name}'s pressure is ${pressure.toFixed(1)}. The board weighs results alongside supporter confidence, player rapport and the club target.`,
      evidence: `${winlessRun} without a win Â· ${signals.averageRapport}% player rapport Â· ${club.supporterConfidence}% supporter confidence`,
      actionLabel: "Review club outlook",
      route: "clubhouse",
    });
  }

  const preparation = getMatchPreparation(career);
  if (preparation) {
    const report = preparation.report;
    const mismatch = Boolean(report && preparation.plan && preparation.plan !== report.recommendedPlan);
    items.push({
      id: `match-preparation-${preparation.fixture.id}`,
      priority: report ? mismatch ? "Watch" : "Opportunity" : "Watch",
      headline: `Prepare for ${preparation.opponent.name}`,
      detail: !report
        ? preparation.assignment?.status === "In progress"
          ? `Scouts are preparing an opponent report, due ${dateLabel(preparation.assignment.availableDate)}. Tactical details stay confidential until it is filed.`
          : `Commission a timed scouting report before you choose a rehearsal. Staff have not yet confirmed this opponent's pattern.`
        : mismatch
          ? `The current rehearsal does not target their ${report.opponentStyle.toLowerCase()} approach. Staff recommend ${report.recommendedPlan.toLowerCase()}.`
          : `The report finds a ${report.opponentStyle.toLowerCase()} side. Staff recommend ${report.recommendedPlan.toLowerCase()} for this fixture.`,
      evidence: report ? `${report.opponentFormation} Â· ${report.opponentMentality} Â· confidence ${report.opponentConfidence}% Â· staff insight ${preparation.coachInsight}/100` : `Report ${preparation.assignment ? `due ${dateLabel(preparation.assignment.availableDate)}` : "not commissioned"} Â· fixture ${dateLabel(preparation.fixture.date)}`,
      actionLabel: report ? "Review match preparation" : "Scout the opposition",
      route: "tactics",
    });
  }

  const expiringDeals = career.players
    .filter((player) => player.clubId === career.clubId && player.age >= 16 && player.contractYears <= 1)
    .sort((first, second) => second.overall - first.overall || first.name.localeCompare(second.name));
  if (expiringDeals.length) {
    const names = expiringDeals.slice(0, 2).map((player) => `${player.name} (${player.contractYears} yr${player.contractYears === 1 ? "" : "s"})`).join(" Â· ");
    items.push({
      id: "contract-watch",
      priority: expiringDeals.some((player) => player.contractYears === 0) ? "Urgent" : "Watch",
      headline: `${expiringDeals.length} senior contract${expiringDeals.length === 1 ? "" : "s"} need attention`,
      detail: `${names}${expiringDeals.length > 2 ? ` Â· and ${expiringDeals.length - 2} more` : ""}. Start talks early to protect the squad's value and avoid a last-minute decision.`,
      evidence: `${expiringDeals.filter((player) => player.contractYears === 1).length} due within a season Â· ${expiringDeals.filter((player) => player.contractYears === 0).length} already expired`,
      actionLabel: "Review contracts",
      route: "transfers",
    });
  }

  if (club.balance < 0) {
    items.push({
      id: "cash-flow",
      priority: "Urgent",
      headline: "The club is operating below zero",
      detail: "A negative balance puts day-to-day operations under strain. Review spending and commercial income before committing to another project.",
      evidence: `Current balance ${formatMoney(club.balance)} Â· outstanding debt ${formatMoney(club.debt)}`,
      actionLabel: "Open club finances",
      route: "finance",
    });
  }

  const academyProspect = career.players
    .filter((player) => player.clubId === career.clubId && player.age <= 20 && player.potential - player.overall >= 17)
    .sort((first, second) => (second.potential - second.overall) - (first.potential - first.overall) || second.potential - first.potential)[0];
  if (academyProspect) {
    items.push({
      id: `academy-pathway-${academyProspect.id}`,
      priority: "Opportunity",
      headline: `A high-upside pathway is available`,
      detail: `${academyProspect.name} is ${academyProspect.age} and has ${academyProspect.potential - academyProspect.overall} points of development headroom. Give their role and training focus a review.`,
      evidence: `${academyProspect.squadLevel ?? "Academy"} Â· ${academyProspect.overall} current Â· ${academyProspect.potential} potential`,
      actionLabel: "Review academy",
      route: "academy",
    });
  }

  if (!items.length) {
    items.push({
      id: "season-focus",
      priority: "Opportunity",
      headline: "Keep the season target in view",
      detail: "No immediate squad, contract or cash-flow issue has surfaced. Continue preparing the team to meet the board's season target.",
      evidence: `${position ? `League position ${position}/${table.length}` : "League table not started"} Â· target top ${club.targetPosition} Â· ${row.points} points`,
      actionLabel: "Review the squad",
      route: "squad",
    });
  }

  const priorityOrder: Record<ManagerBriefingPriority, number> = { Urgent: 0, Watch: 1, Opportunity: 2 };
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(6, Math.floor(limit))) : 4;
  return items.sort((first, second) => priorityOrder[first.priority] - priorityOrder[second.priority] || first.id.localeCompare(second.id)).slice(0, safeLimit);
}

function inboxRead(career: Career, id: string) {
  return (career.inboxReadIds ?? []).includes(id);
}

/** Collects saved club news and time-sensitive decisions into one manager inbox. */
export function getManagerInbox(career: Career): ManagerInboxMessage[] {
  const today = getCalendarDate(career);
  const messages: ManagerInboxMessage[] = [];
  const add = (message: Omit<ManagerInboxMessage, "read">) => messages.push({ ...message, read: inboxRead(career, message.id) });
  const newsRoutes: Record<NewsItem["type"], ManagerInboxRoute> = {
    match: "fixtures", club: "overview", transfer: "transfers", stadium: "stadium", press: "newsroom", award: "newsroom",
  };
  for (const news of career.news.slice(0, 24)) {
    if (news.id.startsWith("incoming-bid:")) continue;
    const transfer = (career.transferHistory ?? []).find((item) => item.id === news.id);
    const relatedPlayerIds = [...new Set([...(news.relatedPlayerIds ?? []), ...(transfer ? [transfer.playerId] : [])])];
    const relatedClubIds = [...new Set([...(news.relatedClubIds ?? []), ...(transfer ? [transfer.fromClubId, transfer.toClubId].filter((id): id is string => Boolean(id)) : [])])];
    add({
      id: `news:${news.id}`,
      date: news.date,
      category: news.inboxCategory ?? "Club news",
      subject: news.headline,
      body: news.body,
      priority: news.urgent ? "Urgent" : news.inboxPriority ?? "Update",
      route: news.inboxRoute ?? newsRoutes[news.type],
      references: [
        ...relatedPlayerIds.map((id) => ({ kind: "player" as const, id, label: career.players.find((player) => player.id === id)?.name ?? getWorldPlayerDetails(id)?.name ?? "View player" })),
        ...relatedClubIds.map((id) => ({ kind: "club" as const, id, label: career.clubs.find((clubItem) => clubItem.id === id)?.name ?? CLUB_OPTIONS.find((clubItem) => clubItem.id === id)?.name ?? "View club" })),
      ],
    });
  }

  const preparation = getMatchPreparation(career);
  if (preparation?.report && !career.news.some((news) => news.id === `opposition-scout-complete-${preparation.report!.id}`)) add({
    id: `match-analysis:${preparation.fixture.id}`,
    date: dateLabel(preparation.report.completedDate),
    category: "Match analysis",
    subject: `Opposition briefing Â· ${preparation.opponent.name}`,
    body: `${preparation.opponent.name} are expected to use ${preparation.report.opponentStyle.toLowerCase()} football in a ${preparation.report.opponentFormation}. Staff recommend ${preparation.report.recommendedPlan.toLowerCase()}. ${preparation.feedback}`,
    priority: "Action needed",
    route: "tactics",
    references: [{ kind: "club", id: preparation.opponent.id, label: preparation.opponent.name }],
  });

  const fixture = getNextFixture(career);
  const daysUntilMatch = fixture ? Math.roun×{Ñ¼­zÊ&ŠÛ^u[›ÜYÙJ™^^Y\‹˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆ™^^Y\‹˜ÛX’YH^Z[™ÐÛX‹šYÃBˆ[]H™^^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆÙ[[™ÐÛX‹˜˜[[˜ÙH
ÏHÙ™™\‹™™YNÃBˆÙ[[™ÐÛX‹˜[œÙ™\YÙ]
ÏHX]œ›Ý[™
Ù™™\‹™™YH
ˆJNÃBˆ^Z[™ÐÛX‹˜˜[[˜ÙHOHÙ™™\‹™™YNÃBˆ^Z[™ÐÛX‹˜[œÙ™\YÙ]HX]›X^
^Z[™ÐÛX‹˜[œÙ™\YÙ]HÙ™™\‹™™YJNÃBˆYˆ
Ù[[™ÐÛX‹˜Ø\Z[’YOOH™^^Y\‹šYÙ[[™ÐÛX‹šXÙPØ\Z[’YOOH™^^Y\‹šY
HÃBˆÙ[[™ÐÛX‹˜Ø\Z[’YH[š]X[XY\ŠÙ[[™ÐÛX‹šY™^œ^Y\œË™^^Y\‹šY
OËšYÃBˆÙ[[™ÐÛX‹šXÙPØ\Z[’YH[š]X[XY\ŠÙ[[™ÐÛX‹šY™^œ^Y\œËÙ[[™ÐÛX‹˜Ø\Z[’Y
OËšYÃBˆÙ[[™ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›Z[ŠL
Ù[[™ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠH
ÈŠNÃBˆCBˆYˆ
™^›[™]\š[˜ÛY\Ê™^^Y\‹šY
JHÃBˆÛÛœÝ™\XÙ[Y[H™^œ^Y\œË™š[\Š
][JHOˆ][K˜ÛX’YOOHÙ[[™ÐÛX‹šY	‰ˆ][K˜YÙHHMˆ	‰ˆ
][Kš[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
][KœÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOH	‰ˆ[™^›[™]\š[˜ÛY\Ê][KšY
JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆ[X™\ŠÙXÛÛ™œÜÚ][ÛˆOOH™^^Y\‹œÜÚ][ÛŠHH[X™\Šš\œÝœÜÚ][ÛˆOOH™^^Y\‹œÜÚ][ÛŠHÙXÛÛ™›Ý™\˜[Hš\œÝ›Ý™\˜[
VÌNÃBˆ™^›[™]\Û™^›[™]\š[™^ÙŠ™^^Y\‹šY
WHH™\XÙ[Y[šYÃBˆCBˆ™^^Y\‹›X[˜YÙ\”˜\ÜHX]›X^
ÍK
™^^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HH
NÃBˆ™^Ù™™\‹œÝ]\ÈHXØÙ\YŽÃBˆ™^˜[œÙ™\’\ÝÜžHÏÏH×NÃBˆ™^˜[œÙ™\’\ÝÜžKœ\Ú
ÈYˆÙ™™\‹šYÙX\ÛÛŽˆ™^œÙX\ÛÛ‹^Y\’Yˆ™^^Y\‹šY^Y\“˜[YNˆ™^^Y\‹›˜[YKœ›ÛPÛX’YˆÙ[[™ÐÛX‹šYœ›ÛPÛX“˜[YNˆÙ[[™ÐÛX‹›˜[YKÐÛX’Yˆ^Z[™ÐÛX‹šYÐÛX“˜[YNˆ^Z[™ÐÛX‹›˜[YK™YNˆÙ™™\‹™™YK]Nˆ]SX™[
Ù^JHJNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
Ù^JKX™[ˆ˜[œÙ™\ˆ™YH0­È	Û™^^Y\‹›˜[Y_X[[Ý[ˆÙ™™\‹™™YHJNÃBˆ™^›™]ÜË[œÚY
ÈYˆ[˜ÛÛZ[™ËXšYXXØÙ\Y‰ÛÙ™™\‹šYX]Nˆ]SX™[
Ù^JKXY[™Nˆ	Û™^^Y\‹›˜[Y_H›Ú[œÈ	Ø^Z[™ÐÛX‹›˜[Y_X›ÙNˆ	ÜÙ[[™ÐÛX‹›˜[Y_H	ØXØÙ\YžPÛ]\ÙHÈ›]\ÝXØÙ\H™[X\ÙHÛ]\ÙHˆˆ˜XØÙ\HšYŸHÙˆ	Ù›Ü›X][Û™^JÙ™™\‹™™YJ_KˆH™YH\ÈYYÈHÛXˆ˜[[˜ÙH[™˜[œÙ™\ˆ[ØØ][Û‹˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\Ê™^
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆX^X™QÙ[™\˜]R[˜ÛÛZ[™Õ˜[œÙ™\šY
Ø\™Y\ŽˆØ\™Y\‹]NˆÝš[™ËÙYYˆ[X™\ŠHÃBˆÛÛœÝ[ÛH[X™\Š]KœÛXÙJKÊJNÃBˆYˆ
VÎK—Kš[˜ÛY\Ê[Û
JH™]\›ŽÃBˆYˆ

Ø\™Y\‹š[˜ÛÛZ[™Õ˜[œÙ™\“Ù™™\œÈÏÈ×JKœÛÛYJ
Ù™™\ŠHOˆÙ™™\‹œÝ]\ÈOOH”[™[™Èˆ	‰ˆÙ™™\‹™^\™\Ñ]HH]JJH™]\›ŽÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ØØ\™Y\‹šYN‰ØØ\™Y\‹œÙX\ÛÛŸN‰ØØ\™Y\‹œ›Ý[™N‰Ù]_N‰ÜÙYYN›Ý]ÚYKXšY
JNÃBˆYˆ
˜[™ÛJ
HˆŒŠH™]\›ŽÃBˆÛÛœÝØ[™Y]\ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHN	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈHH	‰ˆJØ\™Y\‹œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH^Y\‹šY	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›Ý™\˜[
ÈÙXÛÛ™œÝ[X[
ˆŒLˆH
š\œÝ›Ý™\˜[
Èš\œÝœÝ[X[
ˆŒLŠHš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JNÃBˆYˆ
XØ[™Y]\Ë›[™Ý
H™]\›ŽÃBˆÛÛœÝ^Y\ˆHØ[™Y]\ÖÓX]™›ÛÜŠ˜[™ÛJ
H
ˆX]›Z[Š‹Ø[™Y]\Ë›[™Ý
JWNÃBˆÛÛœÝ™YHHX]›X^
LÌX]œ›Ý[™
^Y\‹˜[YH
ˆ
KŒˆ
È˜[™ÛJ
H
ˆŠHÈLÌ
H
ˆLÌ
NÃBˆÛÛœÝX[˜YÙ\ÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ^Y\œÈHØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹šYOOHX[˜YÙ\ÛX‹šY	‰ˆÛX‹˜˜[[˜ÙHH™YH	‰ˆ
ÛX‹˜ÛÝ[žHOOHX[˜YÙ\ÛX‹˜ÛÝ[žHÛX‹œ™\]][ÛˆHX[˜YÙ\ÛX‹œ™\]][Ûˆ
ÈLŠJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™œ™\]][ÛˆHš\œÝœ™\]][Ûˆš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JNÃBˆYˆ
X^Y\œË›[™Ý
H™]\›ŽÃBˆÛÛœÝšY\ˆH^Y\œÖÓX]™›ÛÜŠ˜[™ÛJ
H
ˆX]›Z[ŠK^Y\œË›[™Ý
JWNÃBˆØ\™Y\‹š[˜ÛÛZ[™Õ˜[œÙ™\“Ù™™\œÈÏÏH×NÃBˆÛÛœÝÙ™™\ŽˆÛX•˜[œÙ™\šYHÈYˆšYIØØ\™Y\‹œÙX\ÛÛŸKIØØ\™Y\‹œ›Ý[™KIÜ^Y\‹šYKIØšY\‹šYX^Y\’Yˆ^Y\‹šYšY\ÛX’YˆšY\‹šY™YK]K^\™\Ñ]NˆYØ[[™\‘^\Ê]KJKÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹›Ý[™ˆØ\™Y\‹œ›Ý[™Ý]\Îˆ”[™[™ÈˆNÃBˆØ\™Y\‹š[˜ÛÛZ[™Õ˜[œÙ™\“Ù™™\œËœ\Ú
Ù™™\ŠNÃBˆÛÛœÝ\™Ù]HØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÙ™™\‹œ^Y\’Y
HNÃBˆÛÛœÝ^Z[™ÐÛXˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHÙ™™\‹˜šY\ÛX’Y
HNÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ[˜ÛÛZ[™ËXšY‰ÛÙ™™\‹šYX]Nˆ]SX™[
]JKXY[™Nˆ›Ü›X[šY™XÙZ]™Y›Üˆ	Ý\™Ù]›˜[Y_X›ÙNˆ	Ø^Z[™ÐÛX‹›˜[Y_H]™HÙ™™\™Y	Ù›Ü›X][Û™^JÙ™™\‹™™YJ_H›Üˆ	Ý\™Ù]›˜[Y_KˆHÙ™™\ˆ^\™\È	Ù]SX™[
Ù™™\‹™^\™\Ñ]J_NÈ™\ÛÛ™H][ˆHX[˜YÙ\ˆ[˜›Þ˜\Nˆ˜[œÙ™\ˆ‹\™Ù[ˆYKÛÝ\˜ÙNˆ•˜[œÙ™\ˆ\ÚÈ‹™[XXš[]NˆLJNÃBˆØ\™Y\‹›™]ÜÈHØ\™Y\‹›™]ÜËœÛXÙJŽ
NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X]Ú™\\˜][ÛŠØ\™Y\ŽˆØ\™Y\‹[ŽˆX]Ú™\\˜][Û”[ŠHÃBˆÛÛœÝ™\\˜][ÛˆHÙ]X]Ú™\\˜][ÛŠØ\™Y\ŠNÃBˆYˆ
\™\\˜][ÛËœ™\ÜSPUÒÔ‘TTUSÓ—ÔS”Ëš[˜ÛY\Ê[ŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^›X]Ú™\\˜][ÛˆHÈš^\™RYˆ™\\˜][Û‹™š^\™KšY[ˆNÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[Ûˆ\ÓX[˜YÙYÛXŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆ™]\›ˆXØ\™Y\‹[™[\ÞYY	‰ˆXØ\™Y\‹›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆÛX’YOOHØ\™Y\‹˜ÛX’YÃBŸCBƒB™[˜Ý[Ûˆ\ÓX[˜YÙ\]Ø^JØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆÛÛœÝX]™HHØ\™Y\‹›X[˜YÙ\“X]™NÃBˆ™]\›ˆ\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX’Y
H	‰ˆX]™OËœÝ]\ÈOOH˜XÝ]™Hˆ	‰ˆØ\™Y\‹˜Ø[[™\‘]HOOH[™Yš[™YBˆ	‰ˆØ\™Y\‹˜Ø[[™\‘]HHX]™KœÝ\]H	‰ˆØ\™Y\‹˜Ø[[™\‘]HHX]™K™[™]NÃBŸCBƒB™[˜Ý[Ûˆ\ÐRPÛÛ›ÛYÛXŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆ™]\›ˆZ\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX’Y
H\ÓX[˜YÙ\]Ø^JØ\™Y\‹ÛX’Y
NÃBŸCBƒB™[˜Ý[ÛˆÙ]X]Ú˜]YÝYSØY
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËÝ[SÝ™\œšYOÎˆ›ÛÝ˜[Ý[JHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝX[˜YÙYHZ\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝÝ[HHÝ[SÝ™\œšYHÏÈ
X[˜YÙYÈØY™Q›ÛÝ˜[Ý[JØ\™Y\‹œÝ[JHˆÛX‹˜ZUXÝXÜÏËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŠNÃBˆÛÛœÝ™\ÜÚ[™ÈHX[˜YÙYÈØ\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈMHˆÛX‹˜ZUXÝXÜÏËœ™\ÜÚ[™Ò[[œÚ]HÏÈMNÃBˆÛÛœÝ[\ÈHX[˜YÙYÈØ\™Y\‹œ\ÜÚ[™Õ[\ÈÏÈMHˆÛX‹˜ZUXÝXÜÏËœ\ÜÚ[™Õ[\ÈÏÈMNÃBˆÛÛœÝÝ[SØYHÝ[HOOH’YÚ™\ÜÈˆÈŒLˆˆÝ[HOOHÛÝ[\ˆ]XÚÈˆÈLŒˆÃBˆ™]\›ˆX]›X^
ÍKX]›Z[ŠKKH
È
™\ÜÚ[™ÈHL
H
ˆŒÍH
È
[\ÈHL
H
ˆŒMH
ÈÝ[SØY
JNÃBŸCBƒB™[˜Ý[Ûˆ^Y\“X]Ú˜]YÝYT[˜[J^Y\Žˆ^Y\‹Z[]\Ô^YYˆ[X™\‹˜]YÝYSØYˆ[X™\ŠHÃBˆÛÛœÝÝ[Z[˜HHX]›X^
X]›Z[ŠL^Y\‹˜]šX]\ÏËœÝ[Z[˜HÏÈMJJNÃBˆ™]\›ˆX]›X^
Z[]\Ô^YYHŒ
H
ˆX]›X^
ŒˆHÝ[Z[˜JH
ˆŒMˆ
ˆ˜]YÝYSØYÃBŸCBƒB™[˜Ý[ÛˆÛX”ÝÙ\ŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™Ë^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\‹\ÒÛYHHYKX[U[ÓÝ™\œšYOÎˆX[˜YÙ\•X[U[ÊHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝ]Úš]H\ÒÛYHÈ
ÛX‹œÝY][Kœ]Ú]X[]HHÊH
ˆŒNˆÃBˆÛÛœÝX[˜YÙYHZ\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝXÝXÜÈHÛX‹˜ZUXÝXÜÈÏÈÜ™X]PRPÛX•XÝXÜÊÛX‹šYÛX‹œ™\]][ÛŠNÃBˆÛÛœÝ›Ü›X][ÛˆHX[˜YÙYÈØ\™Y\‹™›Ü›X][ÛˆˆXÝXÜË™›Ü›X][ÛŽÃBˆÛÛœÝÝ[HHX[˜YÙYÈØY™Q›ÛÝ˜[Ý[JØ\™Y\‹œÝ[JHˆXÝXÜËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝY[[]HHX[˜YÙYÈØ\™Y\‹›Y[[]HˆXÝXÜË›Y[[]NÃBˆÛÛœÝÙ[XÝYHš^\™VJØ\™Y\‹ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ]™\˜YÙHHÙ[XÝY›[™ÝÈÙ[XÝYœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹›Ý™\˜[
ÈÙ]^Y\ÛÛ™][Û“[ÙYšY\Š^Y\‹˜ÛÛ™][ÛˆÏÈL
H
È
^Y\‹›[Ü˜[HHŒ
H
ˆŒÍH
È

^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HHL
H
ˆŒK
HÈÙ[XÝY›[™ÝˆÙ]ÛXŠØ\™Y\‹ÛX’Y
Kœ™\]][Ûˆ
ˆÎÃBˆÛÛœÝ™[]˜[ÛØXÚ\ÈH
ÛX‹œÝY™ˆÏÈ×JK™š[\Š
\œÛÛŠHOˆÈ‘š\œÝUX[HX[˜YÙ\ˆ‹\ÜÚ\Ý[X[˜YÙ\ˆ‹‘š\œÝUX[HÛØXÚ‹‘ÛØ[ÙY\[™ÈÛØXÚ‹‘š]™\ÜÈÛØXÚ—Kš[˜ÛY\Ê\œÛÛ‹œ›ÛJJNÃBˆÛÛœÝÝY™]™\˜YÙHH™[]˜[ÛØXÚ\Ë›[™ÝÈ™[]˜[ÛØXÚ\Ëœ™YXÙJ
Ý[K\œÛÛŠHOˆÝ[H
È\œÛÛ‹˜Xš[]K
HÈ™[]˜[ÛØXÚ\Ë›[™ÝˆLÃBˆÛÛœÝ˜XÚÜ›ÛÛP›Û\ÈH
ÝY™]™\˜YÙHHL
H
ˆŒNÃBˆÛÛœÝ›Ù™\ÜÚ[Û˜[Ý[™\™ÈHÙ]ÛX”›Ù™\ÜÚ[Û˜[Ý[™\™ÊØ\™Y\‹ÛX’Y^Y\œÐžPÛXŠNÃBˆÛÛœÝXY\œÚ\›Û\ÈHÙ]XY\œÚ\[˜[ZXÜÊØ\™Y\‹ÛX’Y^Y\œÐžPÛXŠK›X]Ú[\XÝÃBˆÛÛœÝ›ÛP›Û\ÈHÙ[XÝY›[™ÝÈÙ[XÝYœ™YXÙJ
Ý[K^Y\ŠHOˆÃBˆÛÛœÝ\ÜÙ\ÜÛY[HÙ]^Y\”›ÛP\ÜÙ\ÜÛY[
^Y\ŠNÃBˆÛÛœÝ›ÛHH\ÜÙ\ÜÛY[œ›ÛKÓÝÙ\Ø\ÙJ
NÃBˆÛÛœÝÝ[Qš]H
Ý[HOOH”ÜÜÙ\ÜÚ[Ûˆˆ	‰ˆ›ÛKš[˜ÛY\Êœ^[XZÙ\ˆŠJH
Ý[HOOH’YÚ™\ÜÈˆ	‰ˆ›ÛKš[˜ÛY\Êœ™\ÜÚ[™ÈŠJNÃBˆÛÛœÝÚ\Qš]H
›Ü›X][Û‹š[˜ÛY\ÊŒËHŠH	‰ˆ›ÛKš[˜ÛY\ÊÚ[™ËX˜XÚÈŠJH
›Ü›X][ÛˆOOHLËLÈˆ	‰ˆ›ÛKš[˜ÛY\Êš[œÚYH›ÜØ\™ŠJH

X[˜YÙYÈØ\™Y\‹™Y™[œÚ]™S[™HÏÈLˆXÝXÜË™Y™[œÚ]™S[™HÏÈL
HˆH	‰ˆ›ÛKš[˜ÛY\ÊœÝÙY\\ˆŠJNÃBˆ™]\›ˆÝ[H
È
\ÜÙ\ÜÛY[œÚÚ[š]HŒ
H
ˆŒLˆ
È[X™\ŠÝ[Qš]
H
ˆŒLˆ
È[X™\ŠÚ\Qš]
H
ˆŒÃBˆK
HÈÙ[XÝY›[™ÝˆÃBˆÛÛœÝ[œÝXÝ[Û›Û\ÈHÙ[XÝY›[™ÝBˆÈÙ[XÝYœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
ÈÙ]^Y\’[œÝXÝ[Û“X]Ú[\XÝ
Ø\™Y\‹^Y\‹šY^Y\œÐžRY
K
HÈÙ[XÝY›[™ÝBˆˆÃBˆÛÛœÝ™\ÜÚ[™Ò[[œÚ]HHX[˜YÙYÈØ\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈMHˆXÝXÜËœ™\ÜÚ[™Ò[[œÚ]HÏÈMNÃBˆÛÛœÝY™[œÚ]™S[™HHX[˜YÙYÈØ\™Y\‹™Y™[œÚ]™S[™HÏÈLˆXÝXÜË™Y™[œÚ]™S[™HÏÈLÃBˆÛÛœÝ\ÜÚ[™Õ[\ÈHX[˜YÙYÈØ\™Y\‹œ\ÜÚ[™Õ[\ÈÏÈLˆXÝXÜËœ\ÜÚ[™Õ[\ÈÏÈLÃBˆÛÛœÝ]XÚÚ[™ÕÚYHX[˜YÙYÈØ\™Y\‹˜]XÚÚ[™ÕÚYÏÈLˆXÝXÜË˜]XÚÚ[™ÕÚYÏÈLÃBˆÛÛœÝ™\ÜÑš]HÝ[HOOH’YÚ™\ÜÈˆÈ
™\ÜÚ[™Ò[[œÚ]HHL
H
ˆŒNˆÃBˆÛÛœÝ[™Tš\ÚÈH
Y™[œÚ]™S[™HHL
H
ˆ
Y[[]HOOHØ]][Ý\ÈˆÈLŒLˆˆŒJNÃBˆÛÛœÝ[\Ñš]H
\ÜÚ[™Õ[\ÈHL
H
ˆŒÃBˆÛÛœÝÚYš]H
]XÚÚ[™ÕÚYHL
H
ˆ
›Ü›X][ÛˆOOHŒËMKLˆˆ›Ü›X][ÛˆOOHKLËLˆˆÈLŒˆˆŒ
NÃBˆÛÛœÝ˜HHÛX‹™˜HÏÈÜ™X]PÛX‘JÛX‹šYÛX‹›˜[YKÛX‹œ™\]][ÛŠNÃBˆÛÛœÝY[]Qš]H˜TÝ[Qš]
˜KÝ[JNÃBˆÛÛœÝ˜UXÝXØ[›Û\ÈH
Y[]Qš]HMJH
ˆŒNÃBˆÛÛœÝX]Ú™\\˜][Û›Û\ÈHX[˜YÙYÈÙ]X]Ú™\\˜][ÛŠØ\™Y\ŠOË›X]Ú˜][™ÐY\ÝY[ÏÈˆÃBˆÛÛœÝÜÚ][Û˜[[˜[HHÙ][™]\ÜÚ][Û”™\Ü
Ø\™Y\‹Ù[XÝY›Ü›X][ÛŠK›X]Ú[˜[NÃBˆÛÛœÝX[˜YÙ\”™\ÜÝ\™HHX[˜YÙYÈØ\™Y\‹œ™\ÜÝ\™HÏÈNˆXÝXÜË›X[˜YÙ\”™\ÜÝ\™HÏÈNÃBˆÛÛœÝÚÜÙ[•[ÈHX[˜YÙYÈX[U[ÓÝ™\œšYHÏÈØ\™Y\‹˜XÝ]™SX]ÚËœ[‹X[U[ÈÏÈØ\™Y\‹X[U[ÈÏÈ‘[˜ÛÝ\˜YÚ[™ÈˆˆÚÛÜÙPRSX[˜YÙ\•X[U[ÊÙ[XÝYX[˜YÙ\”™\ÜÝ\™JNÃBˆÛÛœÝ[Ô˜\ÜHÙ[XÝY›[™ÝÈÙ[XÝYœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
K
HÈÙ[XÝY›[™ÝˆNÃBˆÛÛœÝ[ÐY\ÝY[HX[U[Ô\™›Ü›X[˜ÙPY\ÝY[
[Ô˜\ÜX[˜YÙ\”™\ÜÝ\™KÚÜÙ[•[ÊNÃBˆ™]\›ˆ]™\˜YÙH
È˜XÚÜ›ÛÛP›Û\È
È›Ù™\ÜÚ[Û˜[Ý[™\™Ë›X]Ú›Û\È
È›ÛP›Û\È
È[œÝXÝ[Û›Û\È
È]Úš]
È™\ÜÑš]
È[™Tš\ÚÈ
È[\Ñš]
ÈÚYš]
È˜UXÝXØ[›Û\È
ÈX]Ú™\\˜][Û›Û\È
ÈXY\œÚ\›Û\È
È[ÐY\ÝY[HÜÚ][Û˜[[˜[NÃBŸCBƒB‹ÊŠˆÚ\™YÚ[˜ÙH˜\Ù[[™H›Üˆ]ZXÚÈ™\Ý[È[™XXÚ]™HX]ÚÙYÛY[ˆ
‹ÃB™^Ü[˜Ý[Ûˆ^XÝYX]ÚÛØ[Ô\ŽL
]XÚÎˆ[X™\‹Y™[˜ÙNˆ[X™\‹ÛYPY˜[YÙNˆ[X™\‹ÐY\ÝY[H
HÃBˆËÈÙY\HØÛÜš[™È[Ù[›Ý[™YÚ[H[ÝÚ[™ÈÜ]XYÝ™[™ÝÛYHÝ\ÜBˆËÈ[™Ù]\YXÙH]X[]HÈÚYH]X[]H[™›Û[YHÙˆÚ[˜Ù\ËƒBˆ™]\›ˆX]›X^
ŒX]›Z[ŠËKKŒÈ
È
]XÚÈHY™[˜ÙJH
ˆŒH
ÈÛYPY˜[YÙH
ÈÐY\ÝY[
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÚ[][]QÛØ[Ñœ›ÛSX]ÚÝÙ\Š]XÚÎˆ[X™\‹Y™[˜ÙNˆ[X™\‹ÛYPY˜[YÙNˆ[X™\‹˜[™ÛNˆ

HOˆ[X™\‹Z[]\ÈHLÐY\ÝY[H
HÃBˆÛÛœÝ\˜][ÛˆHX]›X^
X]›Z[ŠLZ[]\ÊJNÃBˆ™]\›ˆØ[\TÚ\ÜÛÛŠ^XÝYX]ÚÛØ[Ô\ŽL
]XÚËY™[˜ÙKÛYPY˜[YÙKÐY\ÝY[
H
ˆ\˜][ÛˆÈL˜[™ÛJNÃBŸCBƒB™[˜Ý[ÛˆÛØ[Ñ›ÜŠ]XÚÎˆ[X™\‹Y™[˜ÙNˆ[X™\‹ÛYPY˜[YÙNˆ[X™\‹˜[™ÛNˆ

HOˆ[X™\‹Z[]\ÈHLÐY\ÝY[H
HÃBˆ™]\›ˆÚ[][]QÛØ[Ñœ›ÛSX]ÚÝÙ\Š]XÚËY™[˜ÙKÛYPY˜[YÙK˜[™ÛKZ[]\ËÐY\ÝY[
NÃBŸCBƒB™[˜Ý[Ûˆ\]Q™\ÜÚ[™Ô›ÛÛPY\”™\Ý[
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™Ë™\Ý[ˆÚ[ˆˆ™˜]Èˆ›ÜÜÈŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝØ\Z[ˆHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÛX‹˜Ø\Z[’Y	‰ˆ^Y\‹˜ÛX’YOOHÛX’Y
NÃBˆÛÛœÝÚ[™ÙHH™\Ý[OOHÚ[ˆˆÈLˆH
Ø\Z[ˆ	‰ˆ
Ø\Z[‹›X[˜YÙ\”˜\ÜÏÈN
HHŽÈHˆ
CBˆˆ™\Ý[OOH™˜]ÈˆÈ
ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠHHÍHÈHˆBˆˆÈ
È
Ø\Z[Ëœ\œÛÛ˜[]HOOH‘šY\žHˆÈˆˆ
NÃBˆÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›X^
X]›Z[ŠL
ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠH
ÈÚ[™ÙJJNÃBŸCBƒB™[˜Ý[Ûˆ\]PRPÛX•XÝXÜÊÛXŽˆÛX‹™\Ý[ˆÚ[ˆˆ™˜]Èˆ›ÜÜÈ‹ÙX\ÛÛŽˆ[X™\‹›Ý[™ˆ[X™\ŠHÃBˆÛÛœÝXÝXÜÈHÛX‹˜ZUXÝXÜÈÏÈ
ÛX‹˜ZUXÝXÜÈHÜ™X]PRPÛX•XÝXÜÊÛX‹šYÛX‹œ™\]][ÛŠJNÃBˆXÝXÜË˜Y\][ÛÛÛÛÝÛˆHX]›X^
XÝXÜË˜Y\][ÛÛÛÛÝÛˆHJNÃBˆXÝXÜËÚ[›\ÜÔ[ˆH™\Ý[OOHÚ[ˆˆÈˆXÝXÜËÚ[›\ÜÔ[ˆ
ÈNÃBˆÛX‹XÝXØ[˜[Z[X\š]HHX]›Z[ŠL
ÛX‹XÝXØ[˜[Z[X\š]HÏÈMJH
ÈKŒMJNÃBˆÛÛœÝX[˜YÙ\ˆH
ÛX‹œÝY™ˆÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠNÃBˆÛÛœÝÚ[™ÙU™\ÚÛH
X[˜YÙ\Ë˜Xš[]HÏÈL
HHÎÈˆˆ
X[˜YÙ\Ë˜Xš[]HÏÈL
HÈˆÎÃBˆYˆ
XÝXÜËÚ[›\ÜÔ[ˆÚ[™ÙU™\ÚÛXÝXÜË˜Y\][ÛÛÛÛÝÛˆˆ
H™]\›ˆ˜[ÙNÃBƒBˆÛÛœÝÝ[HHÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝÝZ]X›HH
Ý[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈÈLËLÈ‹L‹LËLH‹LKMLH—CBˆˆÝ[HOOH’YÚ™\ÜÈˆÈÈLËLÈ‹L‹LËLH‹ŒËMKLˆ—CBˆˆÈMLˆ‹KLËLˆ‹L‹LËLH—JK™š[\Š
›Ü›X][ÛŠHOˆ›Ü›X][ÛˆOOHXÝXÜË™›Ü›X][ÛŠNÃBˆYˆ
ÝZ]X›K›[™Ý
HXÝXÜË™›Ü›X][ÛˆHÝZ]X›VÊXÝXÜË˜Y\][ÛœÈ
ÈÝX›TÙYY
	ØÛX‹šYN‰ÜÙX\ÛÛŸN‰Ü›Ý[™NXÝXØ[\™\Ù]
JH	HÝZ]X›K›[™ÝNÃBˆXÝXÜË›Y[[]HHXÝXÜËÚ[›\ÜÔ[ˆHHXÝXÜË›Y[[]HOOHØ]][Ý\ÈˆÈ]XÚÚ[™ÈˆˆXÝXÜË›Y[[]HOOH]XÚÚ[™ÈˆÈ˜[[˜ÙYˆˆ]XÚÚ[™ÈŽÃBˆXÝXÜË˜Y\][ÛœÈ
ÏHNÃBˆXÝXÜË˜Y\][ÛÛÛÛÝÛˆHNÃBˆÛX‹XÝXØ[˜[Z[X\š]HHX]›X^
Ì‹
ÛX‹XÝXØ[˜[Z[X\š]HÏÈMJHH
NÃBˆ™]\›ˆYNÃBŸCBƒB™[˜Ý[ÛˆXÝXØ[X]ÚY\ÝY[
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËÝÛ”ÝÙ\Žˆ[X™\‹ÜÜÚ][Û”ÝÙ\Žˆ[X™\ŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝX[˜YÙYHZ\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝXÝXÜÈHÛX‹˜ZUXÝXÜÈÏÈÜ™X]PRPÛX•XÝXÜÊÛX‹šYÛX‹œ™\]][ÛŠNÃBˆÛÛœÝY[[]HHX[˜YÙYÈØ\™Y\‹›Y[[]HˆXÝXÜË›Y[[]NÃBˆÛÛœÝÝ[HHX[˜YÙYÈØY™Q›ÛÝ˜[Ý[JØ\™Y\‹œÝ[JHˆXÝXÜËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝ›Ü›X][ÛˆHX[˜YÙYÈØ\™Y\‹™›Ü›X][ÛˆˆXÝXÜË™›Ü›X][ÛŽÃBˆÛÛœÝ˜[Z[X\š]HHX[˜YÙYÈØ\™Y\‹XÝXØ[˜[Z[X\š]HÏÈMHˆÛX‹XÝXØ[˜[Z[X\š]HÏÈMNÃBˆÛÛœÝYÙHHÝÛ”ÝÙ\ˆHÜÜÚ][Û”ÝÙ\ŽÃBˆÛÛœÝY[[]PY\ÝY[HY[[]HOOH]XÚÚ[™ÈˆÈYÙHHÈŒÎˆLŒŽBˆˆY[[]HOOHØ]][Ý\ÈˆÈYÙHÈŒÍˆLŒNBˆˆŒÃBˆÛÛœÝÛÚ\Ú[ÛˆHX]›X^
LŒËX]›Z[ŠK
˜[Z[X\š]HHL
H
ˆŒLŠJNÃBˆ™]\›ˆY[[]PY\ÝY[
ÈÛÚ\Ú[Ûˆ
ÈZQ›Ü›X][Û‘š]
Ý[K›Ü›X][ÛŠH
ˆNÃBŸCBƒB™[˜Ý[Ûˆ\]T^Y\”™XÛÜ™
^Y\Žˆ^Y\‹ÛX’YˆÝš[™ËÛX“˜[YNˆÝš[™ËÛÝ[žNˆÝš[™ËÙX\ÛÛŽˆ[X™\‹Ú[™ÙNˆ\X[^Y\”Ý]ÏŠHÃBˆÛÛœÝYH
Ý]Îˆ^Y\”Ý]ÊNˆ^Y\”Ý]ÈOˆ
ÃBˆ\X\˜[˜Ù\ÎˆÝ]Ë˜\X\˜[˜Ù\È
È
Ú[™ÙK˜\X\˜[˜Ù\ÈÏÈ
KÛØ[ÎˆÝ]Ë™ÛØ[È
È
Ú[™ÙK™ÛØ[ÈÏÈ
K\ÜÚ\ÝÎˆÝ]Ë˜\ÜÚ\ÝÈ
È
Ú[™ÙK˜\ÜÚ\ÝÈÏÈ
KBˆÛX[”ÚY]ÎˆÝ]Ë˜ÛX[”ÚY]È
È
Ú[™ÙK˜ÛX[”ÚY]ÈÏÈ
KZ[]\ÎˆÝ]Ë›Z[]\È
È
Ú[™ÙK›Z[]\ÈÏÈ
KBˆJNÃBˆ^Y\‹˜Ø\™Y\”Ý]ÈHY
^Y\‹˜Ø\™Y\”Ý]ÈÏÈ[\T^Y\”Ý]Ê
JNÃBˆ^Y\‹œÙX\ÛÛ”Ý]ÈHY
^Y\‹œÙX\ÛÛ”Ý]ÈÏÈ[\T^Y\”Ý]Ê
JNÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ]Ý\œ™[H^Y\‹˜ÛX’\ÝÜžK™š[™

™XÛÜ™
HOˆ™XÛÜ™˜ÛX’YOOHÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
NÃBˆYˆ
XÝ\œ™[
HÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHX]›X^
™XÛÜ™™œ›ÛTÙX\ÛÛ‹ÙX\ÛÛˆHJNÈJNÃBˆÝ\œ™[HÈÛX’YÛX“˜[YKÛÝ[žKœ›ÛTÙX\ÛÛŽˆÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ^Y\‹œÜ]XY]™[ÏÈÜ]XY]™[›ÜYÙJ^Y\‹˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆNÃBˆ^Y\‹˜ÛX’\ÝÜžKœ\Ú
Ý\œ™[
NÃBˆCBˆÝ\œ™[˜\X\˜[˜Ù\È
ÏHÚ[™ÙK˜\X\˜[˜Ù\ÈÏÈÃBˆÝ\œ™[™ÛØ[È
ÏHÚ[™ÙK™ÛØ[ÈÏÈÃBˆÝ\œ™[˜\ÜÚ\ÝÈ
ÏHÚ[™ÙK˜\ÜÚ\ÝÈÏÈÃBˆÝ\œ™[˜ÛX[”ÚY]È
ÏHÚ[™ÙK˜ÛX[”ÚY]ÈÏÈÃBŸCBƒB™[˜Ý[ÛˆÜ™Y]^Y\”Ý]\ÝXÊ^Y\Žˆ^Y\‹šY[ˆ™ÛØ[Èˆ˜\ÜÚ\ÝÈ‹ÛX’YˆÝš[™ËÛX“˜[YNˆÝš[™ËÛÝ[žNˆÝš[™ËÙX\ÛÛŽˆ[X™\ŠHÃBˆÛÛœÝÝ\œ™[H^Y\‹˜ÛX’\ÝÜžOË™š[™

™XÛÜ™
HOˆ™XÛÜ™˜ÛX’YOOHÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
NÃBˆYˆ
XÝ\œ™[
H\]T^Y\”™XÛÜ™
^Y\‹ÛX’YÛX“˜[YKÛÝ[žKÙX\ÛÛ‹ÈÙšY[NˆHJNÃBˆ[ÙHÃBˆ^Y\‹˜Ø\™Y\”Ý]ÈÏÏH[\T^Y\”Ý]Ê
NÃBˆ^Y\‹œÙX\ÛÛ”Ý]ÈÏÏH[\T^Y\”Ý]Ê
NÃBˆ^Y\‹˜Ø\™Y\”Ý]ÖÙšY[H
ÏHNÃBˆ^Y\‹œÙX\ÛÛ”Ý]ÖÙšY[H
ÏHNÃBˆÝ\œ™[ÙšY[H
ÏHNÃBˆCBŸCBƒB™[˜Ý[Ûˆ]SX™[
]NˆÝš[™ÊHÃBˆ™]\›ˆ™]È]J	Ù]_ULŽŒŒ
KÓØØ[Q]TÝš[™Ê™[‹QÐˆ‹È^NˆŒ‹YYÚ]‹[ÛˆœÚÜˆJNÃBŸCBƒB™[˜Ý[Ûˆ^T^Y\“X]ÚÛÛ˜XÝ›Û\Ù\ÊØ\™Y\ŽˆØ\™Y\‹ÛXŽˆÛX‹^Y\Žˆ^Y\‹]NˆÝš[™Ë\X\˜[˜Ù\Îˆ[X™\‹ÛØ[Îˆ[X™\‹\ÜÚ\ÝÎˆ[X™\‹ÛX[”ÚY]Îˆ[X™\ŠHÃBˆÛÛœÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆYˆ
]\›\È\›\Ë˜ÛX’YOOHÛX‹šY^Y\‹˜ÛÛ˜XÝYX\œÈH
H™]\›ŽÃBˆÛÛœÝÝ[H\X\˜[˜Ù\È
ˆ\›\Ë˜\X\˜[˜ÙP›Û\È
ÈÛØ[È
ˆ\›\Ë™ÛØ[›Û\È
È\ÜÚ\ÝÈ
ˆ\›\Ë˜\ÜÚ\Ý›Û\È
ÈÛX[”ÚY]È
ˆ\›\Ë˜ÛX[”ÚY]›Û\ÎÃBˆYˆ
Ý[H
H™]\›ŽÃBˆÛX‹˜˜[[˜ÙHOHÝ[ÃBˆYˆ
ÛX‹šYOOHØ\™Y\‹˜ÛX’Y
HÃBˆÛÛœÝ\ÈHÃBˆ\X\˜[˜Ù\È
ˆ\›\Ë˜\X\˜[˜ÙP›Û\ÈÈ˜\X\˜[˜ÙHˆˆˆ‹BˆÛØ[È
ˆ\›\Ë™ÛØ[›Û\ÈÈ™ÛØ[Èˆˆˆ‹Bˆ\ÜÚ\ÝÈ
ˆ\›\Ë˜\ÜÚ\Ý›Û\ÈÈ˜\ÜÚ\ÝÈˆˆˆ‹BˆÛX[”ÚY]È
ˆ\›\Ë˜ÛX[”ÚY]›Û\ÈÈ˜ÛX[ˆÚY]ˆˆˆ‹BˆK™š[\Š›ÛÛX[ŠNÃBˆØ\™Y\‹™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
]JKX™[ˆÛÛ˜XÝ›Û\Ù\È0­È	Ü^Y\‹›˜[Y_H0­È	Ü\Ëš›Ú[Šˆ
ÈŠ_X[[Ý[ˆ]Ý[JNÃBˆCBŸCBƒB™[˜Ý[Ûˆš^\™VJØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™Ë^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\ŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝØ]™YÝ\[™ÒYÈHØ\™Y\‹˜XÝ]™SX]ÚËœÝ\[™Ô^Y\’YÐžPÛXË–ØÛX’YNÃBˆYˆ
Ø]™YÝ\[™ÒYÏË›[™Ý
HÃBˆÛÛœÝØ]™YÝ\[™ÈHØ]™YÝ\[™ÒYË›X\

Y
HOˆ^Y\œÐžRYË™Ù]
Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHY
JCBˆ™š[\Š
^Y\ŠNˆ^Y\ˆ\È^Y\ˆOˆ›ÛÛX[Š^Y\ˆ	‰ˆ^Y\‹˜ÛX’YOOHÛX’Y
JNÃBˆYˆ
Ø]™YÝ\[™Ë›[™ÝOOHØ]™YÝ\[™ÒYË›[™Ý
H™]\›ˆØ]™YÝ\[™ÎÃBˆCBˆYˆ
Z\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
JHÃBˆÛÛœÝÙ[XÝYHØ\™Y\‹›[™]\›X\

Y
HOˆ^Y\œÐžRYË™Ù]
Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHY
JK™š[\Š
^Y\ŠNˆ^Y\ˆ\È^Y\ˆOˆ›ÛÛX[Š^Y\ˆ	‰ˆ^Y\‹˜ÛX’YOOHÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOH
JNÃBˆYˆ
Ù[XÝY›[™ÝOOHLJH™]\›ˆÙ[XÝYÃBˆCBˆYˆ
\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
JH™]\›ˆÙ]RSX[˜YÙ\”Ý\[™ÖJØ\™Y\‹ÛX’Y^Y\œÐžPÛXŠNÃBˆ™]\›ˆÜ™X]TÝ\[™ÖJØ\™Y\‹œ^Y\œËÛX’Y\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX’Y
HÈØ\™Y\‹™›Ü›X][ÛˆˆÛX‹˜ZUXÝXÜÏË™›Ü›X][ÛˆÏÈL‹LËLH‹^Y\œÐžPÛXË™Ù]
ÛX’Y
JCBˆ›X\

Y
HOˆ^Y\œÐžRYË™Ù]
Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHY
JCBˆ™š[\Š
^Y\ŠNˆ^Y\ˆ\È^Y\ˆOˆ›ÛÛX[Š^Y\ŠJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X]Ú^TÝXœÝ]][Û“Ü[ÛœÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝÝ\[™ÈHš^\™VJØ\™Y\‹Ø\™Y\‹˜ÛX’Y
NÃBˆÛÛœÝÝ\[™ÒYÈH™]ÈÙ]
Ý\[™Ë›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝ[YÚX›HH
^Y\Žˆ^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOHÃBˆ™]\›ˆÃBˆÝ\[™ÎˆÝ\[™Ë™š[\Š[YÚX›JK›X\

ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HJHOˆ
ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HJJKBˆ™[˜ÚˆØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ[YÚX›J^Y\ŠH	‰ˆ\Ý\[™ÒYËš\Ê^Y\‹šY
JCBˆœÛÜ

KŠHOˆ‹›Ý™\˜[
È‹›[Ü˜[H
ˆŒHK›Ý™\˜[HK›[Ü˜[H
ˆŒ
CBˆœÛXÙJLŠCBˆ›X\

ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HJHOˆ
ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HJJKBˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]]™SX]ÚÝXœÝ]][Û“Ü[ÛœÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆÛÛœÝÝ\[™ÈHš^\™VJØ\™Y\‹Ø\™Y\‹˜ÛX’Y
NÃBˆÛÛœÝÛ‘šY[H™]ÈX\
Ý\[™Ë›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆÛÛœÝÚ]˜]ÛˆH™]ÈÙ]Ýš[™ÏŠ
NÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆË‹‹Š]™OË™^XÝ]YÝXœÝ]][ÛœÈÏÈ×JWKœÛÜ

KŠHOˆK›Z[]HH‹›Z[]JJHÃBˆÛ‘šY[™[]JÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÚ]˜]Û‹˜Y
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
[˜ÛÛZ[™ÊHÛ‘šY[œÙ]
[˜ÛÛZ[™ËšY[˜ÛÛZ[™ÊNÃBˆCBˆÛÛœÝ\ÛZ\ÜÙY^Y\œÈH™]ÈÙ]
]™OË™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆ]™[œ^Y\’Y
HÏÈ×JNÃBˆÛÛœÝ[YÚX›HH
^Y\Žˆ^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOH	‰ˆY\ÛZ\ÜÙY^Y\œËš\Ê^Y\‹šY
NÃBˆÛÛœÝÝ\œ™[YÈH™]ÈÙ]
Û‘šY[šÙ^\Ê
JNÃBˆÛÛœÝ›Ú™XÝH
ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HNˆ^Y\ŠHOˆ
ÈY˜[YKÜÚ][Û‹Ý™\˜[[Ü˜[HJNÃBˆ™]\›ˆÃBˆÝ\[™ÎˆË‹‹›Û‘šY[˜[Y\Ê
WK™š[\Š[YÚX›JK›X\
›Ú™XÝ
KBˆ™[˜ÚˆØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ[YÚX›J^Y\ŠH	‰ˆXÝ\œ™[YËš\Ê^Y\‹šY
H	‰ˆ]Ú]˜]Û‹š\Ê^Y\‹šY
JCBˆœÛÜ

KŠHOˆ‹›Ý™\˜[
È‹›[Ü˜[H
ˆŒHK›Ý™\˜[HK›[Ü˜[H
ˆŒ
CBˆœÛXÙJN
CBˆ›X\
›Ú™XÝ
KBˆNÃBŸCBƒB™^Ü[˜Ý[Ûˆ˜[Y]SX]Ú^SX[˜YÙ[Y[[ŠØ\™Y\ŽˆØ\™Y\‹[ŽˆX]Ú^SX[˜YÙ[Y[[ŠHÃBˆÛÛœÝ[ÝÙY\™XÝ]™\ÎˆÙXÛÛ™[‘\™XÝ]™V×HHÈ˜[[˜ÙY‹”˜Z\ÙHH™\ÜÈ‹”›ÝXÝHXY‹“Ý™\›ØYHÚ[™ÜÈ‹’ÙY\ÜÜÙ\ÜÚ[Ûˆ—NÃBˆÛÛœÝ[ÝÙYZ[]\ÈH™]ÈÙ]
ÍKŒÍWJNÃBˆYˆ
X[ÝÙY\™XÝ]™\Ëš[˜ÛY\Ê[‹œÙXÛÛ™[‘\™XÝ]™JH
[‹˜]XÚÚ[™Ñ›ØÝ\ÈOOH[™Yš[™Y	‰ˆVÈ“Y‹“ZYH‹”šYÚ—Kš[˜ÛY\Ê[‹˜]XÚÚ[™Ñ›ØÝ\ÊJHP\œ˜^Kš\Ð\œ˜^J[‹œÝXœÝ]][ÛœÊH[‹œÝXœÝ]][ÛœË›[™ÝˆJH™]\›ˆ˜[ÙNÃBˆÛÛœÝÝ\[™ÈHš^\™VJØ\™Y\‹Ø\™Y\‹˜ÛX’Y
NÃBˆÛÛœÝÛ‘šY[H™]ÈÙ]
Ý\[™Ë›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝ[YÚX›HH™]ÈÙ]
Ø\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOH
K›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝÛ™[˜ÚH™]ÈÙ]
Ë‹‹™[YÚX›WK™š[\Š
Y
HOˆ[Û‘šY[š\ÊY
JJNÃBˆÛÛœÝ^Y\œÈH™]ÈX\
Ø\™Y\‹œ^Y\œË›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆÛÛœÝÚ[™ÝÜÈH™]ÈÙ][X™\Š
NÃBˆÛÛœÝÝXœÝ]][ÛœÈHË‹‹œ[‹œÝXœÝ]][Ûœ×KœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]JNÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆÝXœÝ]][ÛœÊHÃBˆÛÛœÝÝ]ÛÚ[™ÈH^Y\œË™Ù]
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈH^Y\œË™Ù]
ÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
X[ÝÙYZ[]\Ëš\ÊÝXœÝ]][Û‹›Z[]JH[Ý]ÛÚ[™ÈZ[˜ÛÛZ[™ÈÝ]ÛÚ[™ËšYOOH[˜ÛÛZ[™ËšYBˆ[Û‘šY[š\ÊÝ]ÛÚ[™ËšY
H[Û™[˜Úš\Ê[˜ÛÛZ[™ËšY
HÝ]ÛÚ[™ËœÜÚ][ÛˆOOH[˜ÛÛZ[™ËœÜÚ][ÛŠH™]\›ˆ˜[ÙNÃBˆÛ‘šY[™[]JÝ]ÛÚ[™ËšY
NÃBˆÛ™[˜Ú™[]J[˜ÛÛZ[™ËšY
NÃBˆÛ‘šY[˜Y
[˜ÛÛZ[™ËšY
NÃBˆÚ[™ÝÜË˜Y
ÝXœÝ]][Û‹›Z[]JNÃBˆCBˆ™]\›ˆÚ[™ÝÜËœÚ^™HHÎÃBŸCBƒB™^Ü\HÙXÛÛ™[•XÝXØ[Y™™XÝÈHÈ]XÚÎˆ[X™\ŽÈY™[˜ÙNˆ[X™\ˆNÃBƒB™^Ü[˜Ý[ÛˆÙ]ÙXÛÛ™[‘\™XÝ]™QY™™XÝÊØ\™Y\ŽˆØ\™Y\‹\™XÝ]™NˆÙXÛÛ™[‘\™XÝ]™JNˆÙXÛÛ™[•XÝXØ[Y™™XÝÈÃBˆÛÛœÝ˜[Z[X\š]HHX]›X^
X]›Z[ŠLØ\™Y\‹XÝXØ[˜[Z[X\š]HÏÈL
JNÃBˆÛÛœÝ›Ý[™H
˜[YNˆ[X™\ŠHOˆX]œ›Ý[™
˜[YH
ˆL
HÈLÃBˆYˆ
\™XÝ]™HOOH”˜Z\ÙHH™\ÜÈŠHÃBˆÛÛœÝ™\ÜÔ™XY[™\ÜÈHX]›X^
LKX]›Z[ŠK

Ø\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈL
HHL
H
ˆŒŠJNÃBˆ™]\›ˆÈ]XÚÎˆ›Ý[™
H
È
Ø\™Y\‹œÝ[HOOH’YÚ™\ÜÈˆÈMHˆ
H
È™\ÜÔ™XY[™\ÜÊKY™[˜ÙNˆ›Ý[™
H
È™\ÜÔ™XY[™\ÜÊHNÃBˆCBˆYˆ
\™XÝ]™HOOH”›ÝXÝHXYŠHÃBˆÛÛœÝ[™Qš]HX]›X^
LKX]›Z[ŠK
LH
Ø\™Y\‹™Y™[œÚ]™S[™HÏÈL
JH
ˆŒMJJNÃBˆ™]\›ˆÈ]XÚÎˆLŽY™[˜ÙNˆ›Ý[™
KŒMH
È[™Qš]
È
Ø\™Y\‹›Y[[]HOOHØ]][Ý\ÈˆÈŒHˆ
JHNÃBˆCBˆYˆ
\™XÝ]™HOOH“Ý™\›ØYHÚ[™ÜÈŠHÃBˆÛÛœÝÚYš]H
Ø\™Y\‹˜]XÚÚ[™ÕÚYÏÈL
HHŒÈMHˆŒNÃBˆÛÛœÝÚ[™Ø˜XÚÑš]HØ\™Y\‹™›Ü›X][Û‹š[˜ÛY\ÊŒËHŠHÈŒˆˆÃBˆ™]\›ˆÈ]XÚÎˆ›Ý[™
È
ÈÚYš]
ÈÚ[™Ø˜XÚÑš]
KY™[˜ÙNˆLÈNÃBˆCBˆYˆ
\™XÝ]™HOOH’ÙY\ÜÜÙ\ÜÚ[ÛˆŠHÃBˆÛÛœÝÛÛ›Ûš]H
Ø\™Y\‹œÝ[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈMHˆ
H
È
˜[Z[X\š]HHL
H
ˆŒNÃBˆ™]\›ˆÈ]XÚÎˆ›Ý[™
MH
ÈÛÛ›Ûš]
KY™[˜ÙNˆ›Ý[™
H
ÈÛÛ›Ûš]
ˆJHNÃBˆCBˆ™]\›ˆÈ]XÚÎˆY™[˜ÙNˆNÃBŸCBƒB™^Ü\HX]Ú\ÝÙ\œÈHÈÛYP]XÚÎˆ[X™\ŽÈÛYQY™[˜ÙNˆ[X™\ŽÈ]Ø^P]XÚÎˆ[X™\ŽÈ]Ø^QY™[˜ÙNˆ[X™\ˆNÃBƒB™^Ü[˜Ý[ÛˆÙ]ÙXÛÛ™[“X]Ú\ÝÙ\œÊÛYTÝÙ\Žˆ[X™\‹]Ø^TÝÙ\Žˆ[X™\‹\Ù\’\ÒÛYNˆ›ÛÛX[‹Y™™XÝÎˆÙXÛÛ™[•XÝXØ[Y™™XÝÊNˆX]Ú\ÝÙ\œÈÃBˆ™]\›ˆÃBˆÛYP]XÚÎˆÛYTÝÙ\ˆ
È
\Ù\’\ÒÛYHÈY™™XÝË˜]XÚÈˆ
KBˆÛYQY™[˜ÙNˆÛYTÝÙ\ˆ
È
\Ù\’\ÒÛYHÈY™™XÝË™Y™[˜ÙHˆ
KBˆ]Ø^P]XÚÎˆ]Ø^TÝÙ\ˆ
È
]\Ù\’\ÒÛYHÈY™™XÝË˜]XÚÈˆ
KBˆ]Ø^QY™[˜ÙNˆ]Ø^TÝÙ\ˆ
È
]\Ù\’\ÒÛYHÈY™™XÝË™Y™[˜ÙHˆ
KBˆNÃBŸCBƒB™[˜Ý[Ûˆ[\SX]ÚÝ]Ê
NˆX]ÚÝ]ÈÃBˆÛÛœÝX[HH

NˆX]ÚX[TÝ]ÈOˆ
ÈÚÝÎˆÚÝÓÛ•\™Ù]ˆÜÜÙ\ÜÚ[ÛŽˆLÛÜ›™\œÎˆ^XÝYÛØ[ÎˆJNÃBˆ™]\›ˆÈÛYNˆX[J
K]Ø^NˆX[J
HNÃBŸCBƒB™[˜Ý[ÛˆØ[\TÚ\ÜÛÛŠ[X™Nˆ[X™\‹˜[™ÛNˆ

HOˆ[X™\ŠHÃBˆÛÛœÝ™\ÚÛHX]™^
SX]›X^
[X™JJNÃBˆ]›ÙXÝHNÃBˆ]ÛÝ[HÃBˆÈÃBˆÛÝ[
ÏHNÃBˆ›ÙXÝ
H˜[™ÛJ
NÃBˆHÚ[H
›ÙXÝˆ™\ÚÛ	‰ˆÛÝ[
NÃBˆ™]\›ˆÛÝ[HNÃBŸCBƒB™[˜Ý[Ûˆ^Y\œÓÛ”]Ú
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËZ[]Nˆ[X™\‹[ŽˆX]Ú^SX[˜YÙ[Y[[ŠHÃBˆÛÛœÝ\ÛZ\ÜÙYH™]ÈÙ]
Ø\™Y\‹˜XÝ]™SX]ÚË™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHÛX’Y	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆ]™[œ^Y\’Y
HÏÈ×JNÃBˆÛÛœÝ^Y\œÈH™]ÈX\
š^\™VJØ\™Y\‹ÛX’Y
K™š[\Š
^Y\ŠHOˆY\ÛZ\ÜÙYš\Ê^Y\‹šY
JK›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆYˆ
\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
JHÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆË‹‹ŠØ\™Y\‹˜XÝ]™SX]ÚË˜ZTÝXœÝ]][ÛœÈÏÈ×JWK™š[\Š
][JHOˆ][K˜ÛX’YOOHÛX’Y
KœÛÜ

KŠHOˆK›Z[]HH‹›Z[]JJHÃBˆYˆ
Z[]HÝXœÝ]][Û‹›Z[]H\ÛZ\ÜÙYš\ÊÝXœÝ]][Û‹œ^Y\“Ù™’Y
JHÛÛ[YNÃBˆ^Y\œË™[]JÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y	‰ˆ^Y\‹˜ÛX’YOOHÛX’Y
NÃBˆYˆ
[˜ÛÛZ[™È	‰ˆY\ÛZ\ÜÙYš\Ê[˜ÛÛZ[™ËšY
JH^Y\œËœÙ]
[˜ÛÛZ[™ËšY[˜ÛÛZ[™ÊNÃBˆCBˆ™]\›ˆË‹‹œ^Y\œË˜[Y\Ê
WNÃBˆCBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆË‹‹œ[‹œÝXœÝ]][Ûœ×KœÛÜ

KŠHOˆK›Z[]HH‹›Z[]JJHÃBˆYˆ
Z[]HÝXœÝ]][Û‹›Z[]JHÛÛ[YNÃBˆYˆ
\ÛZ\ÜÙYš\ÊÝXœÝ]][Û‹œ^Y\“Ù™’Y
JHÛÛ[YNÃBˆ^Y\œË™[]JÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
[˜ÛÛZ[™È	‰ˆY\ÛZ\ÜÙYš\Ê[˜ÛÛZ[™ËšY
JH^Y\œËœÙ]
[˜ÛÛZ[™ËšY[˜ÛÛZ[™ÊNÃBˆCBˆ™]\›ˆË‹‹œ^Y\œË˜[Y\Ê
WNÃBŸCBƒB™[˜Ý[Ûˆ^Y\‘[žSZ[]\ÊØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËZ[]Nˆ[X™\‹[ŽˆX]Ú^SX[˜YÙ[Y[[ŠHÃBˆÛÛœÝ\ÛZ\ÜÙYH™]ÈÙ]
Ø\™Y\‹˜XÝ]™SX]ÚË™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHÛX’Y	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆ]™[œ^Y\’Y
HÏÈ×JNÃBˆÛÛœÝ[\™Y]H™]ÈX\
š^\™VJØ\™Y\‹ÛX’Y
K™š[\Š
^Y\ŠHOˆY\ÛZ\ÜÙYš\Ê^Y\‹šY
JK›X\

^Y\ŠHOˆÜ^Y\‹šYJJNÃBˆÛÛœÝÝXœÝ]][ÛœÎˆ™XYÛ›HX]Ú^TÝXœÝ]][Û–×HH\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
CBˆÈ
Ø\™Y\‹˜XÝ]™SX]ÚË˜ZTÝXœÝ]][ÛœÈÏÈ×JK™š[\Š
][JHOˆ][K˜ÛX’YOOHÛX’Y
CBˆˆ[‹œÝXœÝ]][ÛœÎÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆË‹‹œÝXœÝ]][Ûœ×KœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]JJHÃBˆYˆ
ÝXœÝ]][Û‹›Z[]HˆZ[]H\ÛZ\ÜÙYš\ÊÝXœÝ]][Û‹œ^Y\“Ù™’Y
JHÛÛ[YNÃBˆÛÛœÝÝ]ÛÚ[™ÈH[\™Y]™Ù]
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆYˆ
Ý]ÛÚ[™ÈOOH[™Yš[™Y
HÛÛ[YNÃBˆ[\™Y]™[]JÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y	‰ˆ^Y\‹˜ÛX’YOOHÛX’Y
NÃBˆYˆ
[˜ÛÛZ[™È	‰ˆY\ÛZ\ÜÙYš\Ê[˜ÛÛZ[™ËšY
JH[\™Y]œÙ]
[˜ÛÛZ[™ËšYÝXœÝ]][Û‹›Z[]JNÃBˆCBˆ™]\›ˆ[\™Y]ÃBŸCBƒB‹ÊŠˆX]Ú\Ý™[™Ý[˜[Hœ›ÛHÝ\œ™[^Y\œÉÈÝ[Z[˜H[™Z\ˆXÝX[Z[]\È^YYˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]]™SX]Ú˜]YÝYTÝÙ\Y\ÝY[
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËZ[]Nˆ[X™\‹[ŽˆX]Ú^SX[˜YÙ[Y[[‹Ý[OÎˆ›ÛÝ˜[Ý[JHÃBˆÛÛœÝÝ\œ™[H^Y\œÓÛ”]Ú
Ø\™Y\‹ÛX’YZ[]K[ŠNÃBˆYˆ
XÝ\œ™[›[™Ý
H™]\›ˆÃBˆÛÛœÝ[\™Y]H^Y\‘[žSZ[]\ÊØ\™Y\‹ÛX’YZ[]K[ŠNÃBˆÛÛœÝ˜]YÝYSØYHÙ]X]Ú˜]YÝYSØY
Ø\™Y\‹ÛX’YÝ[JNÃBˆ™]\›ˆXÝ\œ™[œ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\“X]Ú˜]YÝYT[˜[J^Y\‹X]›X^
Z[]HH
[\™Y]™Ù]
^Y\‹šY
HÏÈZ[]JJK˜]YÝYSØY
K
HÈÝ\œ™[›[™ÝÃBŸCBƒB™[˜Ý[ÛˆÚÛÜÙPRSX[˜YÙYX]ÚÝXœÝ]][ÛŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËZ[]NˆHŒÍJNˆRSX[˜YÙYX]ÚÝXœÝ]][Ûˆ[ÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆÛÛœÝš^\™HH]™HÈÙ]Ø\™Y\‘š^\™JØ\™Y\‹]™K™š^\™RY
Hˆ[ÃBˆYˆ
[]™HYš^\™HZ\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
JH™]\›ˆ[ÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝX[˜YÙ\Xš[]HH
ÛX‹œÝY™ˆÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠOË˜Xš[]HÏÈLÃBˆÛÛœÝX[QÛØ[ÈHš^\™KšÛYPÛX’YOOHÛX’YÈ]™KšÛYQÛØ[Èˆ]™K˜]Ø^QÛØ[ÎÃBˆÛÛœÝš]˜[ÛØ[ÈHš^\™KšÛYPÛX’YOOHÛX’YÈ]™K˜]Ø^QÛØ[Èˆ]™KšÛYQÛØ[ÎÃBˆÛÛœÝÛØ[Y™™\™[˜ÙHHX[QÛØ[ÈHš]˜[ÛØ[ÎÃBˆYˆ
Z[]HOOHH	‰ˆÛØ[Y™™\™[˜ÙHH
H™]\›ˆ[ÃBˆÛÛœÝ[›™YH
]™K˜ZTÝXœÝ]][ÛœÈÏÈ×JK™š[\Š
ÝXœÝ]][ÛŠHOˆÝXœÝ]][Û‹˜ÛX’YOOHÛX’Y
NÃBˆYˆ
[›™Y›[™ÝHH[›™YœÛÛYJ
ÝXœÝ]][ÛŠHOˆÝXœÝ]][Û‹›Z[]HOOHZ[]JJH™]\›ˆ[ÃBˆÛÛœÝÛ‘šY[H^Y\œÓÛ”]Ú
Ø\™Y\‹ÛX’YZ[]K]™Kœ[ŠNÃBˆÛÛœÝ\ÛZ\ÜÙYH™]ÈÙ]
]™K™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHÛX’Y	‰ˆ]™[›Z[]HHZ[]H	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆ]™[œ^Y\’Y
JNÃBˆÛÛœÝÝ]ÛÚ[™ÒYÈH™]ÈÙ]
[›™Y›X\

ÝXœÝ]][ÛŠHOˆÝXœÝ]][Û‹œ^Y\“Ù™’Y
JNÃBˆÛÛœÝ[˜ÛÛZ[™ÒYÈH™]ÈÙ]
[›™Y›X\

ÝXœÝ]][ÛŠHOˆÝXœÝ]][Û‹œ^Y\“Û’Y
JNÃBˆÛÛœÝ]˜Z[X›HHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ\^Y\‹œ™]\™YBˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOHBˆ	‰ˆY\ÛZ\ÜÙYš\Ê^Y\‹šY
H	‰ˆ[Ý]ÛÚ[™ÒYËš\Ê^Y\‹šY
H	‰ˆZ[˜ÛÛZ[™ÒYËš\Ê^Y\‹šY
JNÃBˆÛÛœÝ\™Y™\ÜÈH
^Y\Žˆ^Y\ŠHOˆX]›X^

LH
^Y\‹˜ÛÛ™][ÛˆÏÈL
JHÈŽ
CBˆ
ÈX]›X^
NH
^Y\‹˜]šX]\ÏËœÝ[Z[˜HÏÈMJJHÈÍH
ÈZ[]HÈNÃBˆÛÛœÝ˜][™ÈH
^Y\Žˆ^Y\ŠHOˆ]™Kœ^Y\”˜][™ÜÏË–Ü^Y\‹šYHÏÈ‹ŒŽÃBˆÛÛœÝ\™Ù[˜ÞHHÛØ[Y™™\™[˜ÙHÈZ[]HOOHHÈŽˆˆˆÛØ[Y™™\™[˜ÙHˆÈLŒMHˆÃBˆÛÛœÝ™YYH
^Y\Žˆ^Y\ŠHOˆ\™Y™\ÜÊ^Y\ŠH
ÈX]›X^
‹ŒÍHH˜][™Ê^Y\ŠJH
ˆÍCBˆ
È
ÛØ[Y™™\™[˜ÙH	‰ˆ^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈŒŒˆˆ
NÃBˆÛÛœÝÝ]ÛÚ[™ÈHË‹‹›Û‘šY[K™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆ	‰ˆ[Ý]ÛÚ[™ÒYËš\Ê^Y\‹šY
H	‰ˆY\ÛZ\ÜÙYš\Ê^Y\‹šY
JCBˆ›X\

^Y\ŠHOˆ
È^Y\‹™YYˆ™YY
^Y\ŠHJJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›™YYHš\œÝ›™YYš\œÝœ^Y\‹šY›ØØ[PÛÛ\\™JÙXÛÛ™œ^Y\‹šY
JVÌNÃBˆYˆ
[Ý]ÛÚ[™ÊH™]\›ˆ[ÃBˆÛÛœÝX[˜YÙ\”™XYH
X[˜YÙ\Xš[]HHL
H
ˆŒÎÃBˆÛÛœÝšYÙÙ\ˆH
Z[]HOOHÍHÈKŒŽˆZ[]HOOHŒÈKˆˆKN
H
È\™Ù[˜ÞHHX[˜YÙ\”™XYÃBˆYˆ
Ý]ÛÚ[™Ë›™YYšYÙÙ\ŠH™]\›ˆ[ÃBˆÛÛœÝÝ[HHÛX‹˜ZUXÝXÜÏËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝ›ÛQš]H
^Y\Žˆ^Y\ŠHOˆ[X™\Š
Ý[HOOH”ÜÜÙ\ÜÚ[Ûˆˆ	‰ˆÈ”^[XZÙ\ˆ‹’Û[™ÈZYšY[\ˆ‹˜[\^Z[™ÈY™[™\ˆ—Kš[˜ÛY\Ê^Y\‹œ›ÛHÏÈˆŠJCBˆ
Ý[HOOH’YÚ™\ÜÈˆ	‰ˆÈ”™\ÜÚ[™È›ÜØ\™‹›Þ]ËX›Þ‹•Ú[™ËX˜XÚÈ—Kš[˜ÛY\Ê^Y\‹œ›ÛHÏÈˆŠJCBˆ
Ý[HOOHÛÝ[\ˆ]XÚÈˆ	‰ˆÈ’[œÚYH›ÜØ\™‹”™\ÜÚ[™È›ÜØ\™‹•\™Ù]›ÜØ\™—Kš[˜ÛY\Ê^Y\‹œ›ÛHÏÈˆŠJJNÃBˆÛÛœÝ]X[]HH
^Y\Žˆ^Y\ŠHOˆ^Y\‹›Ý™\˜[
ÈÙ]^Y\ÛÛ™][Û“[ÙYšY\Š^Y\‹˜ÛÛ™][ÛˆÏÈL
CBˆ
È
^Y\‹›[Ü˜[HHŒ
H
ˆŒH
È
^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJH
ˆŒ
È›ÛQš]
^Y\ŠNÃBˆÛÛœÝØ[™Y]HH]˜Z[X›K™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÝ]ÛÚ[™Ëœ^Y\‹œÜÚ][Ûˆ	‰ˆ[Û‘šY[œÛÛYJ
Ý\œ™[
HOˆÝ\œ™[šYOOH^Y\‹šY
JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆ]X[]JÙXÛÛ™
HH]X[]Jš\œÝ
Hš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JVÌNÃBˆYˆ
XØ[™Y]H
]X[]JØ[™Y]JH]X[]JÝ]ÛÚ[™Ëœ^Y\ŠHH	‰ˆÝ]ÛÚ[™Ë›™YY‹ŠJH™]\›ˆ[ÃBˆ™]\›ˆÃBˆÛX’YBˆZ[]KBˆ^Y\“Ù™’YˆÝ]ÛÚ[™Ëœ^Y\‹šYBˆ^Y\“Û’YˆØ[™Y]KšYBˆ™X\ÛÛŽˆÛØ[Y™™\™[˜ÙHÈÚ\Ú[™ÈHØ[YHˆˆÛØ[Y™™\™[˜ÙHˆÈ”›ÝXÝ[™ÈHXYˆˆ‘œ™\ÚYÜÈ‹BˆNÃBŸCBƒB™[˜Ý[ÛˆY\RSX[˜YÙ\][•[YJØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËÜÛ™[Ý[Nˆ›ÛÝ˜[Ý[KÛØ[Y™™\™[˜ÙNˆ[X™\ŠHÃBˆYˆ
Z\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹ÛX’Y
JH™]\›ˆ[ÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝXÝXÜÈHÛX‹˜ZUXÝXÜÈÏÈ
ÛX‹˜ZUXÝXÜÈHÜ™X]PRPÛX•XÝXÜÊÛX‹šYÛX‹œ™\]][ÛŠJNÃBˆÛÛœÝX[˜YÙ\Xš[]HH
ÛX‹œÝY™ˆÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠOË˜Xš[]HÏÈLÃBˆÛÛœÝ™Y›Ü™HHÈÝ[NˆXÝXÜËœÝ[KY[[]NˆXÝXÜË›Y[[]K™\ÜÚ[™Ò[[œÚ]NˆXÝXÜËœ™\ÜÚ[™Ò[[œÚ]HÏÈMKY™[œÚ]™S[™NˆXÝXÜË™Y™[œÚ]™S[™HÏÈLNÃBˆYˆ
ÛØ[Y™™\™[˜ÙH
HÃBˆÛÛœÝÛÝ[\ˆHÛÝ[\”Ý[Q›ÜŠÜÛ™[Ý[JNÃBˆYˆ
X[˜YÙ\Xš[]HHŽ	‰ˆXÝXØ[Ý[PY˜[YÙJÛÝ[\‹ÜÛ™[Ý[JHˆXÝXØ[Ý[PY˜[YÙJXÝXÜËœÝ[KÜÛ™[Ý[JJHXÝXÜËœÝ[HHÛÝ[\ŽÃBˆXÝXÜË›Y[[]HH]XÚÚ[™ÈŽÃBˆXÝXÜËœ™\ÜÚ[™Ò[[œÚ]HHX]›Z[ŠX]›X^
Œ‹
XÝXÜËœ™\ÜÚ[™Ò[[œÚ]HÏÈMJH
ÈJJNÃBˆXÝXÜË™Y™[œÚ]™S[™HHX]›Z[ŠÎX]›X^
L‹
XÝXÜË™Y™[œÚ]™S[™HÏÈL
H
ÈŠJNÃBˆH[ÙHYˆ
ÛØ[Y™™\™[˜ÙHˆ
HÃBˆXÝXÜË›Y[[]HHXÝXÜË›Y[[]HOOH]XÚÚ[™ÈˆÈ˜[[˜ÙYˆˆØ]][Ý\ÈŽÃBˆXÝXÜËœ™\ÜÚ[™Ò[[œÚ]HHX]›X^
Î
XÝXÜËœ™\ÜÚ[™Ò[[œÚ]HÏÈMJHHÊNÃBˆXÝXÜË™Y™[œÚ]™S[™HHX]›X^
Ì‹
XÝXÜË™Y™[œÚ]™S[™HÏÈL
HHÊNÃBˆCBˆÛÛœÝÚ[™ÙYH™Y›Ü™KœÝ[HOOHXÝXÜËœÝ[H™Y›Ü™K›Y[[]HOOHXÝXÜË›Y[[]CBˆ™Y›Ü™Kœ™\ÜÚ[™Ò[[œÚ]HOOHXÝXÜËœ™\ÜÚ[™Ò[[œÚ]H™Y›Ü™K™Y™[œÚ]™S[™HOOHXÝXÜË™Y™[œÚ]™S[™NÃBˆYˆ
XÚ[™ÙY
H™]\›ˆ[ÃBˆÛX‹XÝXØ[˜[Z[X\š]HHX]›X^
Ì
ÛX‹XÝXØ[˜[Z[X\š]HÏÈMJHHŠNÃBˆÛÛœÝ™X\ÛÛˆHÛØ[Y™™\™[˜ÙHÈ˜Ú\Ú[™ÈHØ[YHˆˆÛØ[Y™™\™[˜ÙHˆÈœ›ÝXÝ[™ÈZ\ˆXYˆˆ˜Y\Ý[™ÈZ\ˆ\›ØXÚŽÃBˆ™]\›ˆ	ØÛX‹›˜[Y_H[\ˆZ\ˆ	ÝXÝXÜËœÝ[KÓÝÙ\Ø\ÙJ
_H\›ØXÚ][‹][YK	Ü™X\ÛÛŸK˜ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X[˜YÙYX]Ú^Y\”˜][™ÜÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆÛÛœÝš^\™HH]™HÈÙ]Ø\™Y\‘š^\™JØ\™Y\‹]™K™š^\™RY
Hˆ[ÃBˆYˆ
[]™HYš^\™JH™]\›ˆ[ÃBˆÛÛœÝ^Y\œÑ›ÜˆH
ÛX’YˆÝš[™ÊHOˆ^Y\œÓÛ”]Ú
Ø\™Y\‹ÛX’Y]™K›Z[]K]™Kœ[ŠCBˆ›X\

^Y\ŠHOˆ
ÈYˆ^Y\‹šY˜[YNˆ^Y\‹›˜[YKÜÚ][ÛŽˆ^Y\‹œÜÚ][Û‹˜][™ÎˆX]œ›Ý[™

]™Kœ^Y\”˜][™ÜÏË–Ü^Y\‹šYHÏÈ‹ŒŠH
ˆL
HÈLJJNÃBˆ™]\›ˆÈÛYNˆ^Y\œÑ›ÜŠš^\™KšÛYPÛX’Y
K]Ø^Nˆ^Y\œÑ›ÜŠš^\™K˜]Ø^PÛX’Y
HNÃBŸCBƒB™^ÜÛÛœÝÓÔ“‘T—ÑSU‘T’QTÎˆÛÜ›™\‘[]™\žV×HHÈ’[œÝÚ[™Ú[™È‹“Ý]ÝÚ[™Ú[™È‹”ÚÜ›Ý][™H—NÃB™^ÜÛÛœÝÓÔ“‘T—Ô“ÕUS‘TÎˆÛÜ›™\”›Ý][™V×HHÈ“™X\‹\ÜÝ\‹‘˜\‹\ÜÝÝ™\›ØY‹”ØÜ™Y[ˆÛØ[ÙY\\ˆ—NÃB™^ÜÛÛœÝÓÔ“‘T—ÑQ‘SÑTÎˆÛÜ›™\‘Y™[˜ÙV×HHÈ–›Û˜[‹“X[ˆX\šÚ[™È‹’XœšY—NÃB™^ÜÛÛœÝ”‘QWÒÒPÒ×Ô“ÕUS‘TÎˆœ™YRÚXÚÔ›Ý][™V×HHÈ‘\™XÝÚÝ‹•Ú\Y[]™\žH‹”ÚÜÛÛXš[˜][Ûˆ—NÃBƒB™[˜Ý[ÛˆÙ]YXÙPØ[™Y]\ÊØ\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’Y^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\ŠHÃBˆ™]\›ˆš^\™VJØ\™Y\‹ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
K™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙHHMŠNÃBŸCBƒB™[˜Ý[Ûˆ™\ÝÙ]YXÙT^Y\Š^Y\œÎˆ^Y\–×KØÛÜ™Nˆ
^Y\Žˆ^Y\ŠHOˆ[X™\‹˜[˜XÚÔÜÚ][ÛÎˆÜÚ][ÛŠHÃBˆ™]\›ˆË‹‹œ^Y\œ×KœÛÜ

š\œÝÙXÛÛ™
HOˆØÛÜ™JÙXÛÛ™
HHØÛÜ™Jš\œÝ
Hš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JVÌCBˆÏÈ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH˜[˜XÚÔÜÚ][ÛŠCBˆÏÈ^Y\œÖÌNÃBŸCBƒB‹ÊŠƒBˆ
ˆ^\Ý[™ÈØ]™\È™XÙZ]™HÙ[œÚX›H\ÜÚYÛ›Y[Èœ›ÛHZ\ˆÙ[XÝYKˆYˆH^Y\ƒBˆ
ˆ\È™[[Ý™Yœ›ÛHHH]\‹Z\ˆ™\ÜÛœÚXš[]H[Ý™\ÈÈH™^X™\ÝÝ\\‹ƒBˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]Ù]YXÙT[ŠØ\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’Y^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\ŠNˆÙ]YXÙT[ˆÃBˆÛÛœÝØ[™Y]\ÈHÙ]YXÙPØ[™Y]\ÊØ\™Y\‹ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝØ]™YH\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX’Y
HÈØ\™Y\‹œÙ]YXÙT[ˆˆ[™Yš[™YÃBˆÛÛœÝ\ÔÙ[XÝYH
YˆÝš[™È[™Yš[™Y
HOˆ›ÛÛX[ŠY	‰ˆØ[™Y]\ËœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOHY
JNÃBˆÛÛœÝÛÜ›™\”ØÛÜ™HH
^Y\Žˆ^Y\ŠHOˆ
^Y\‹˜]šX]\ÏË˜Ü›ÜÜÚ[™ÈÏÈL
H
ˆÈ
È
^Y\‹˜]šX]\ÏËœ\ÜÚ[™ÈÏÈL
H
ˆŒÎÃBˆÛÛœÝœ™YRÚXÚÔØÛÜ™HH
^Y\Žˆ^Y\ŠHOˆ
^Y\‹˜]šX]\ÏËœÚÛÝ[™ÈÏÈL
H
ˆŒÍH
È
^Y\‹˜]šX]\ÏËœ\ÜÚ[™ÈÏÈL
H
ˆŒÍH
È
^Y\‹˜]šX]\ÏË˜ÛÛ\ÜÝ\™HÏÈL
H
ˆŒÎÃBˆÛÛœÝ[˜[TØÛÜ™HH
^Y\Žˆ^Y\ŠHOˆ
^Y\‹˜]šX]\ÏË™š[š\Ú[™ÈÏÈL
H
ˆN
È
^Y\‹˜]šX]\ÏË˜ÛÛ\ÜÝ\™HÏÈL
H
ˆŽÃBˆÛÛœÝ›ÝÒ[”ØÛÜ™HH
^Y\Žˆ^Y\ŠHOˆ
^Y\‹˜]šX]\ÏËœ\ÚXØ[ÏÈL
H
ˆ
È
^Y\‹˜]šX]\ÏË˜Ü›ÜÜÚ[™ÈÏÈL
H
ˆŒÍH
È
^Y\‹˜]šX]\ÏËœÝ™[™ÝÏÈL
H
ˆŒNÃBˆÛÛœÝXZÙQ]HH
]NˆÙ]YXÙQ]KØ]™Yš[X\žNˆÝš[™È[™Yš[™YØÛÜ™Nˆ
^Y\Žˆ^Y\ŠHOˆ[X™\ŠNˆÙ]YXÙQ]P\ÜÚYÛ›Y[OˆÃBˆÛÛœÝØ]™Y˜[˜XÚÜÈHØ]™YË™]Y\ÏË–Ù]WOË™˜[˜XÚÒYÈÏÈ×NÃBˆÛÛœÝš[X\žRYH\ÔÙ[XÝY
Ø]™Yš[X\žJHÈØ]™Yš[X\žHHˆØ]™Y˜[˜XÚÜË™š[™
\ÔÙ[XÝY
HÏÈ™\ÝÙ]YXÙT^Y\ŠØ[™Y]\ËØÛÜ™JOËšYÏÈˆŽÃBˆÛÛœÝÙ[XÝY˜XÚÝ\ÈHØ]™Y˜[˜XÚÜË™š[\Š
Y
HOˆYOOHš[X\žRY	‰ˆ\ÔÙ[XÝY
Y
JNÃBˆÛÛœÝ˜[šÙY˜XÚÝ\ÈHË‹‹˜Ø[™Y]\×KœÛÜ

š\œÝÙXÛÛ™
HOˆØÛÜ™JÙXÛÛ™
HHØÛÜ™Jš\œÝ
Hš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JK›X\

^Y\ŠHOˆ^Y\‹šY
NÃBˆÛÛœÝ˜[˜XÚÒYÈHË‹‹›™]ÈÙ]
Ë‹‹œÙ[XÝY˜XÚÝ\Ë‹‹œ˜[šÙY˜XÚÝ\Ë™š[\Š
Y
HOˆYOOHš[X\žRY
WJWKœÛXÙJŠNÃBˆ™]\›ˆÈš[X\žRY˜[˜XÚÒYÈNÃBˆNÃBˆÛÛœÝYÛÜ›™\ˆHXZÙQ]J›YÛÜ›™\ˆ‹Ø]™YË™]Y\ÏË›YÛÜ›™\Ëœš[X\žRYÏÈØ]™YË˜ÛÜ›™\•ZÙ\’YÛÜ›™\”ØÛÜ™JNÃBˆÛÛœÝšYÚÛÜ›™\ˆHXZÙQ]JœšYÚÛÜ›™\ˆ‹Ø]™YË™]Y\ÏËœšYÚÛÜ›™\Ëœš[X\žRYÏÈØ]™YË˜ÛÜ›™\•ZÙ\’YÛÜ›™\”ØÛÜ™JNÃBˆÛÛœÝÛÜ›™\•\™Ù]H\ÔÙ[XÝY
Ø]™YË˜ÛÜ›™\•\™Ù]Y
HÈØ]™YK˜ÛÜ›™\•\™Ù]Yˆ™\ÝÙ]YXÙT^Y\ŠØ[™Y]\Ë™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈŠK
^Y\ŠHOˆ
^Y\‹˜]šX]\ÏËœÝ™[™ÝÏÈL
H
ˆ
È
^Y\‹˜]šX]\ÏËœ\ÚXØ[ÏÈL
H
ˆŒH
È^Y\‹›Ý™\˜[
ˆŒˆ
È
^Y\‹œÜÚ][ÛˆOOH‘•Ñˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈMHˆ
K‘•ÑŠOËšYÏÈˆŽÃBˆÛÛœÝœ™YRÚXÚÈHXZÙQ]J™œ™YRÚXÚÈ‹Ø]™YË™]Y\ÏË™œ™YRÚXÚÏËœš[X\žRYÏÈØ]™YË™œ™YRÚXÚÕZÙ\’Yœ™YRÚXÚÔØÛÜ™JNÃBˆÛÛœÝ[˜[HHXZÙQ]Jœ[˜[H‹Ø]™YË™]Y\ÏËœ[˜[OËœš[X\žRYÏÈØ]™YËœ[˜[UZÙ\’Y[˜[TØÛÜ™JNÃBˆÛÛœÝ›ÝÒ[ˆHXZÙQ]J›ÝÒ[ˆ‹Ø]™YË™]Y\ÏË›ÝÒ[Ëœš[X\žRY›ÝÒ[”ØÛÜ™JNÃBˆ™]\›ˆÃBˆÛÜ›™\‘[]™\žNˆÓÔ“‘T—ÑSU‘T’QTËš[˜ÛY\ÊØ]™YË˜ÛÜ›™\‘[]™\žH\ÈÛÜ›™\‘[]™\žJHÈØ]™YK˜ÛÜ›™\‘[]™\žHˆ’[œÝÚ[™Ú[™È‹BˆÛÜ›™\”›Ý][™NˆÓÔ“‘T—Ô“ÕUS‘TËš[˜ÛY\ÊØ]™YË˜ÛÜ›™\”›Ý][™H\ÈÛÜ›™\”›Ý][™JHÈØ]™YK˜ÛÜ›™\”›Ý][™Hˆ“™X\‹\ÜÝ\‹BˆÛÜ›™\•ZÙ\’YˆYÛÜ›™\‹œš[X\žRYBˆÛÜ›™\•\™Ù]YˆÛÜ›™\•\™Ù]Bˆœ™YRÚXÚÔ›Ý][™Nˆ”‘QWÒÒPÒ×Ô“ÕUS‘TËš[˜ÛY\ÊØ]™YË™œ™YRÚXÚÔ›Ý][™H\Èœ™YRÚXÚÔ›Ý][™JHÈØ]™YK™œ™YRÚXÚÔ›Ý][™Hˆ•Ú\Y[]™\žH‹Bˆœ™YRÚXÚÕZÙ\’Yˆœ™YRÚXÚËœš[X\žRYBˆ[˜[UZÙ\’Yˆ[˜[Kœš[X\žRYBˆÛÜ›™\‘Y™[˜ÙNˆÓÔ“‘T—ÑQ‘SÑTËš[˜ÛY\ÊØ]™YË˜ÛÜ›™\‘Y™[˜ÙH\ÈÛÜ›™\‘Y™[˜ÙJHÈØ]™YK˜ÛÜ›™\‘Y™[˜ÙHˆ’XœšY‹Bˆ]Y\ÎˆÈYÛÜ›™\‹šYÚÛÜ›™\‹œ™YRÚXÚË[˜[K›ÝÒ[ˆKBˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]Ù]YXÙQ]T^Y\ŠØ\™Y\ŽˆØ\™Y\‹]NˆÙ]YXÙQ]KÛÝˆœš[X\žHˆ˜˜XÚÝ\LHˆ˜˜XÚÝ\Lˆ‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝØ[™Y]\ÈHÙ]YXÙPØ[™Y]\ÊØ\™Y\ŠNÃBˆYˆ
XØ[™Y]\ËœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ[ˆHÙ]Ù]YXÙT[ŠØ\™Y\ŠNÃBˆÛÛœÝ\ÜÚYÛ›Y[H[‹™]Y\ÖÙ]WNÃBˆYˆ
ÛÝOOHœš[X\žHŠHÃBˆÛÛœÝ›Ü›Y\˜XÚÝ\H\ÜÚYÛ›Y[™˜[˜XÚÒYËš[™^ÙŠ^Y\’Y
NÃBˆYˆ
›Ü›Y\˜XÚÝ\H
H\ÜÚYÛ›Y[™˜[˜XÚÒYÖÙ›Ü›Y\˜XÚÝ\HH\ÜÚYÛ›Y[œš[X\žRYÃBˆ\ÜÚYÛ›Y[œš[X\žRYH^Y\’YÃBˆH[ÙHÃBˆÛÛœÝ[™^HÛÝOOH˜˜XÚÝ\LHˆÈˆNÃBˆYˆ
\ÜÚYÛ›Y[œš[X\žRYOOH^Y\’Y
HÃBˆ\ÜÚYÛ›Y[œš[X\žRYH\ÜÚYÛ›Y[™˜[˜XÚÒYÖÚ[™^NÃBˆ\ÜÚYÛ›Y[™˜[˜XÚÒYÖÚ[™^HH^Y\’YÃBˆH[ÙHYˆ
\ÜÚYÛ›Y[™˜[˜XÚÒYÖÌHH[™^HOOH^Y\’Y
HÃBˆ\ÜÚYÛ›Y[™˜[˜XÚÒYÖÌHH[™^HH\ÜÚYÛ›Y[™˜[˜XÚÒYÖÚ[™^NÃBˆ\ÜÚYÛ›Y[™˜[˜XÚÒYÖÚ[™^HH^Y\’YÃBˆH[ÙHÃBˆ\ÜÚYÛ›Y[™˜[˜XÚÒYÖÚ[™^HH^Y\’YÃBˆCBˆCBˆ[‹˜ÛÜ›™\•ZÙ\’YH[‹™]Y\Ë›YÛÜ›™\‹œš[X\žRYÃBˆ[‹™œ™YRÚXÚÕZÙ\’YH[‹™]Y\Ë™œ™YRÚXÚËœš[X\žRYÃBˆ[‹œ[˜[UZÙ\’YH[‹™]Y\Ëœ[˜[Kœš[X\žRYÃBˆ™]\›ˆÈ‹‹˜Ø\™Y\‹Ù]YXÙT[Žˆ[‹XÝ]™UXÝXØ[Þ\Ý[RYˆ[NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]Ù]YXÙQ]UZÙ\ŠØ\™Y\ŽˆØ\™Y\‹]NˆÙ]YXÙQ]K]˜Z[X›T^Y\’YÏÎˆÝš[™Ö×JHÃBˆÛÛœÝ\ÜÚYÛ›Y[HÙ]Ù]YXÙT[ŠØ\™Y\ŠK™]Y\ÖÙ]WNÃBˆÛÛœÝÜ™\ˆHØ\ÜÚYÛ›Y[œš[X\žRY‹‹˜\ÜÚYÛ›Y[™˜[˜XÚÒY×NÃBˆÛÛœÝ]˜Z[X›HH]˜Z[X›T^Y\’YÈÈ™]ÈÙ]
]˜Z[X›T^Y\’YÊHˆ[ÃBˆ™]\›ˆÜ™\‹™š[™

^Y\’Y
HOˆ^Y\’Y	‰ˆ
X]˜Z[X›H]˜Z[X›Kš\Ê^Y\’Y
JJHÏÈˆŽÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]Ù]YXÙTÙ[XÝ[ÛŠØ\™Y\ŽˆØ\™Y\‹šY[ˆÙ^[ÙˆÙ]YXÙT[‹˜[YNˆÝš[™ÊHÃBˆÛÛœÝ[ˆHÙ]Ù]YXÙT[ŠØ\™Y\ŠNÃBˆYˆ
šY[OOH˜ÛÜ›™\‘[]™\žHˆ	‰ˆÓÔ“‘T—ÑSU‘T’QTËš[˜ÛY\Ê˜[YH\ÈÛÜ›™\‘[]™\žJJH[‹˜ÛÜ›™\‘[]™\žHH˜[YH\ÈÛÜ›™\‘[]™\žNÃBˆ[ÙHYˆ
šY[OOH˜ÛÜ›™\”›Ý][™Hˆ	‰ˆÓÔ“‘T—Ô“ÕUS‘TËš[˜ÛY\Ê˜[YH\ÈÛÜ›™\”›Ý][™JJH[‹˜ÛÜ›™\”›Ý][™HH˜[YH\ÈÛÜ›™\”›Ý][™NÃBˆ[ÙHYˆ
šY[OOH˜ÛÜ›™\‘Y™[˜ÙHˆ	‰ˆÓÔ“‘T—ÑQ‘SÑTËš[˜ÛY\Ê˜[YH\ÈÛÜ›™\‘Y™[˜ÙJJH[‹˜ÛÜ›™\‘Y™[˜ÙHH˜[YH\ÈÛÜ›™\‘Y™[˜ÙNÃBˆ[ÙHYˆ
šY[OOH™œ™YRÚXÚÔ›Ý][™Hˆ	‰ˆ”‘QWÒÒPÒ×Ô“ÕUS‘TËš[˜ÛY\Ê˜[YH\Èœ™YRÚXÚÔ›Ý][™JJH[‹™œ™YRÚXÚÔ›Ý][™HH˜[YH\Èœ™YRÚXÚÔ›Ý][™NÃBˆ[ÙHYˆ
šY[OOH˜ÛÜ›™\•ZÙ\’Yˆ	‰ˆÙ]YXÙPØ[™Y]\ÊØ\™Y\ŠKœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH˜[YJJHÃBˆ[‹˜ÛÜ›™\•ZÙ\’YH˜[YNÃBˆ[‹™]Y\Ë›YÛÜ›™\‹œš[X\žRYH˜[YNÃBˆ[‹™]Y\ËœšYÚÛÜ›™\‹œš[X\žRYH˜[YNÃBˆCBˆ[ÙHYˆ
šY[OOH˜ÛÜ›™\•\™Ù]Yˆ	‰ˆÙ]YXÙPØ[™Y]\ÊØ\™Y\ŠKœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH˜[YJJH[‹˜ÛÜ›™\•\™Ù]YH˜[YNÃBˆ[ÙHYˆ
šY[OOH™œ™YRÚXÚÕZÙ\’Yˆ	‰ˆÙ]YXÙPØ[™Y]\ÊØ\™Y\ŠKœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH˜[YJJHÈ[‹™œ™YRÚXÚÕZÙ\’YH˜[YNÈ[‹™]Y\Ë™œ™YRÚXÚËœš[X\žRYH˜[YNÈCBˆ[ÙHYˆ
šY[OOHœ[˜[UZÙ\’Yˆ	‰ˆÙ]YXÙPØ[™Y]\ÊØ\™Y\ŠKœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH˜[YJJHÈ[‹œ[˜[UZÙ\’YH˜[YNÈ[‹™]Y\Ëœ[˜[Kœš[X\žRYH˜[YNÈCBˆ[ÙH™]\›ˆØ\™Y\ŽÃBˆ™]\›ˆÈ‹‹˜Ø\™Y\‹Ù]YXÙT[Žˆ[‹XÝ]™UXÝXØ[Þ\Ý[RYˆ[NÃBŸCBƒB™^Ü\HÙ]YXÙSX]ÚY™™XÝÈHÈ]XÚÚ[™ÖÎˆ[X™\ŽÈY™[™[™ÖÎˆ[X™\ˆNÃBƒB‹ÊŠˆH›Ý][™H]X[]H™YYÈHØ[YH^XÝYYÛØ[È[Ù[\ÙYžH›ÝX]Ú[Ù\Ëˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]Ù]YXÙSX]ÚY™™XÝÊØ\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’Y^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\ŠNˆÙ]YXÙSX]ÚY™™XÝÈÃBˆÛÛœÝ[ˆHÙ]Ù]YXÙT[ŠØ\™Y\‹ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝØ[™Y]\ÈHÙ]YXÙPØ[™Y]\ÊØ\™Y\‹ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ^Y\ˆH
YˆÝš[™ÊHOˆØ[™Y]\Ë™š[™

Ø[™Y]JHOˆØ[™Y]KšYOOHY
NÃBˆÛÛœÝYÛÜ›™\•ZÙ\ˆH^Y\Š[‹™]Y\Ë›YÛÜ›™\‹œš[X\žRY
NÃBˆÛÛœÝšYÚÛÜ›™\•ZÙ\ˆH^Y\Š[‹™]Y\ËœšYÚÛÜ›™\‹œš[X\žRY
NÃBˆÛÛœÝÛÜ›™\•\™Ù]H^Y\Š[‹˜ÛÜ›™\•\™Ù]Y
NÃBˆÛÛœÝœ™YRÚXÚÕZÙ\ˆH^Y\Š[‹™]Y\Ë™œ™YRÚXÚËœš[X\žRY
NÃBˆÛÛœÝ[˜[UZÙ\ˆH^Y\Š[‹™]Y\Ëœ[˜[Kœš[X\žRY
NÃBˆÛÛœÝ›ÝÒ[•ZÙ\ˆH^Y\Š[‹™]Y\Ë›ÝÒ[‹œš[X\žRY
NÃBˆÛÛœÝÜ›ÜÜÚ[™Ô]X[]HH
ZÙ\Žˆ^Y\ˆ[™Yš[™Y
HOˆZÙ\Ë˜]šX]\ÃBˆÈZÙ\‹˜]šX]\Ë˜Ü›ÜÜÚ[™È
ˆÈ
ÈZÙ\‹˜]šX]\Ëœ\ÜÚ[™È
ˆŒÃBˆˆLÃBˆÛÛœÝÛÜ›™\‘[]™\žHH
Ü›ÜÜÚ[™Ô]X[]JYÛÜ›™\•ZÙ\ŠH
ÈÜ›ÜÜÚ[™Ô]X[]JšYÚÛÜ›™\•ZÙ\ŠJHÈŽÃBˆÛÛœÝY\šX[™X]HÛÜ›™\•\™Ù]BˆÈ
ÛÜ›™\•\™Ù]˜]šX]\ÏËœÝ™[™ÝÏÈL
H
ˆ
È
ÛÜ›™\•\™Ù]˜]šX]\ÏËœ\ÚXØ[ÏÈL
H
ˆŒH
ÈÛÜ›™\•\™Ù]›Ý™\˜[
ˆŒˆ
È
ÛÜ›™\•\™Ù]œÜÚ][ÛˆOOH‘•ÑˆÛÜ›™\•\™Ù]œÜÚ][ÛˆOOH‘QˆˆÈMHˆ
CBˆˆLÃBˆÛÛœÝÛÜ›™\‘[]™\žQYÙHH[‹˜ÛÜ›™\‘[]™\žHOOH’[œÝÚ[™Ú[™ÈˆÈŒÍHˆ[‹˜ÛÜ›™\‘[]™\žHOOH”ÚÜ›Ý][™HˆÈŒNˆŒLŽÃBˆÛÛœÝÛÜ›™\”›Ý][™QYÙHH[‹˜ÛÜ›™\”›Ý][™HOOH“™X\‹\ÜÝ\ˆÈŒM
È

ÛÜ›™\•\™Ù]Ë˜]šX]\ÏËœÜÚ][Ûš[™ÈÏÈL
HHL
H
ˆŒƒBˆˆ[‹˜ÛÜ›™\”›Ý][™HOOH‘˜\‹\ÜÝÝ™\›ØYˆÈŒˆ
È

ÛÜ›™\•\™Ù]Ë˜]šX]\ÏËœÝ™[™ÝÏÈL
HHL
H
ˆŒƒBˆˆŒÎ
È

ÛÜ›™\•\™Ù]Ë˜]šX]\ÏËœ\ÚXØ[ÏÈL
HHL
H
ˆŒŽÃBˆÛÛœÝœ™YRÚXÚÔ]X[]HHœ™YRÚXÚÕZÙ\Ë˜]šX]\ÃBˆÈ[‹™œ™YRÚXÚÔ›Ý][™HOOH‘\™XÝÚÝƒBˆÈœ™YRÚXÚÕZÙ\‹˜]šX]\ËœÚÛÝ[™È
ˆMH
Èœ™YRÚXÚÕZÙ\‹˜]šX]\Ë˜ÛÛ\ÜÝ\™H
ˆCBˆˆ[‹™œ™YRÚXÚÔ›Ý][™HOOH•Ú\Y[]™\žHƒBˆÈœ™YRÚXÚÕZÙ\‹˜]šX]\Ë˜Ü›ÜÜÚ[™È
ˆMH
Èœ™YRÚXÚÕZÙ\‹˜]šX]\Ëœ\ÜÚ[™È
ˆCBˆˆœ™YRÚXÚÕZÙ\‹˜]šX]\Ëœ\ÜÚ[™È
ˆMH
Èœ™YRÚXÚÕZÙ\‹˜]šX]\Ëš\Ú[Ûˆ
ˆCBˆˆLÃBˆÛÛœÝœ™YRÚXÚÑYÙHH[‹™œ™YRÚXÚÔ›Ý][™HOOH‘\™XÝÚÝˆÈŒMˆŒÃBˆÛÛœÝ[˜[T]X[]HH[˜[UZÙ\Ë˜]šX]\ÈÈ
[˜[UZÙ\‹˜]šX]\Ë™š[š\Ú[™È
È[˜[UZÙ\‹˜]šX]\Ë˜ÛÛ\ÜÝ\™JHÈˆˆLÃBˆÛÛœÝ›ÝÒ[”]X[]HH›ÝÒ[•ZÙ\Ë˜]šX]\ÈÈ›ÝÒ[•ZÙ\‹˜]šX]\Ëœ\ÚXØ[
ˆ
È›ÝÒ[•ZÙ\‹˜]šX]\ËœÝ™[™Ý
ˆŒÍH
È›ÝÒ[•ZÙ\‹˜]šX]\Ë˜Ü›ÜÜÚ[™È
ˆŒHˆLÃBˆÛÛœÝ]XÚÈHŒMH
È
ÛÜ›™\‘[]™\žHHL
H
ˆŒÍH
È
Y\šX[™X]HL
H
ˆŒMH
ÈÛÜ›™\‘[]™\žQYÙH
ÈÛÜ›™\”›Ý][™QYÙCBˆ
È
œ™YRÚXÚÔ]X[]HHL
H
ˆŒH
Èœ™YRÚXÚÑYÙH
È
[˜[T]X[]HHL
H
ˆŒMˆ
È
›ÝÒ[”]X[]HHL
H
ˆŒLŽÃBˆÛÛœÝY™[™\œÈHØ[™Y]\Ë™š[\Š
Ø[™Y]JHOˆØ[™Y]KœÜÚ][ÛˆOOH‘QˆˆØ[™Y]KœÜÚ][ÛˆOOH‘ÒÈŠNÃBˆÛÛœÝY™[œÚ]™T]X[]HHY™[™\œË›[™ÝBˆÈY™[™\œËœ™YXÙJ
Ý[KØ[™Y]JHOˆÝ[H
È

Ø[™Y]K˜]šX]\ÏË™Y™[™[™ÈÏÈL
H
ˆMH
È
Ø[™Y]K˜]šX]\ÏËœÜÚ][Ûš[™ÈÏÈL
H
ˆJK
HÈY™[™\œË›[™ÝBˆˆLÃBˆÛÛœÝY™[˜ÙTÚ\QYÙHH[‹˜ÛÜ›™\‘Y™[˜ÙHOOH’XœšYˆÈŒHˆ[‹˜ÛÜ›™\‘Y™[˜ÙHOOH–›Û˜[ˆÈŒÈˆŒNÃBˆ™]\›ˆÃBˆ]XÚÚ[™ÖÎˆX]œ›Ý[™
X]›X^
X]›Z[ŠŒ]XÚÊJH
ˆL
HÈLBˆY™[™[™ÖÎˆX]œ›Ý[™
X]›X^
X]›Z[ŠŒL‹ŒÍH
È
Y™[œÚ]™T]X[]HHL
H
ˆŒMH
ÈY™[˜ÙTÚ\QYÙJJH
ˆL
HÈLBˆNÃBŸCBƒB™[˜Ý[ÛˆX[˜YÙYÛX”ÝÙ\ŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËZ[]Nˆ[X™\‹[ŽˆX]Ú^SX[˜YÙ[Y[[‹\ÒÛYNˆ›ÛÛX[‹Ý[Nˆ›ÛÝ˜[Ý[JHÃBˆ]ÝÙ\ˆHÛX”ÝÙ\ŠØ\™Y\‹ÛX’Y[™Yš[™Y[™Yš[™Y\ÒÛYJNÃBˆÛÛœÝÜšYÚ[˜[Hš^\™VJØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝÝ\œ™[H^Y\œÓÛ”]Ú
Ø\™Y\‹ÛX’YZ[]K[ŠNÃBˆÛÛœÝ]™\˜YÙHH
^Y\œÎˆ^Y\–×JHOˆ^Y\œË›[™ÝÈ^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹›Ý™\˜[
HÈ^Y\œË›[™ÝˆÃBˆÛÛœÝ™YØ\™ÈHØ\™Y\‹˜XÝ]™SX]ÚË™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHÛX’Y
K›[™ÝÏÈÃBˆÝÙ\ˆ
ÏH
]™\˜YÙJÝ\œ™[
HH]™\˜YÙJÜšYÚ[˜[
JH
ˆÍHH™YØ\™È
ˆCBˆ
ÈÙ]]™SX]Ú˜]YÝYTÝÙ\Y\ÝY[
Ø\™Y\‹ÛX’YZ[]K[‹Ý[JNÃBˆÛÛœÝš^\™HHØ\™Y\‹˜XÝ]™SX]ÚÈÙ]Ø\™Y\‘š^\™JØ\™Y\‹Ø\™Y\‹˜XÝ]™SX]Ú™š^\™RY
Hˆ[ÃBˆÛÛœÝÜÛ™[YHš^\™HÈš^\™KšÛYPÛX’YOOHÛX’YÈš^\™K˜]Ø^PÛX’Yˆš^\™KšÛYPÛX’Yˆ[ÃBˆÛÛœÝÜÛ™[ÝÙ\ˆHÜÛ™[YÈÛX”ÝÙ\ŠØ\™Y\‹ÜÛ™[Y[™Yš[™Y[™Yš[™YZ\ÒÛYJHˆÝÙ\ŽÃBˆÝÙ\ˆ
ÏHXÝXØ[X]ÚY\ÝY[
Ø\™Y\‹ÛX’YÝÙ\‹ÜÛ™[ÝÙ\ŠNÃBˆ™]\›ˆÝÙ\ŽÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X[U[Ô\™›Ü›X[˜ÙPY\ÝY[
Ø\™Y\ŽˆØ\™Y\‹[Îˆ›Û“[X›OØ\™Y\–ÈX[U[È—OŠHÃBˆÛÛœÝHHš^\™VJØ\™Y\‹Ø\™Y\‹˜ÛX’Y
NÃBˆÛÛœÝ˜\ÜHK›[™ÝÈKœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
K
HÈK›[™ÝˆNÃBˆ™]\›ˆX[U[Ô\™›Ü›X[˜ÙPY\ÝY[
˜\ÜØ\™Y\‹œ™\ÜÝ\™HÏÈN[ÊNÃBŸCBƒB™[˜Ý[ÛˆÛÜX]Ú]™[Ê]™[ÎˆX]Ú]™[×JHÃBˆÛÛœÝš[Üš]HH
\NˆX]Ú]™[\JHOˆ\HOOH™ÛØ[ˆ\HOOHžY[ÝËXØ\™ˆ\HOOHœ™YXØ\™ˆ\HOOHš[š\žHˆÈˆ\HOOHš[‹][YHˆÈHˆ\HOOHXÝXØ[XÚ[™ÙHˆÈˆˆ\HOOHœÝXœÝ]][ÛˆˆÈÈˆÃBˆ™]\›ˆ]™[ËœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]Hš[Üš]Jš\œÝ\JHHš[Üš]JÙXÛÛ™\JJNÃBŸCBƒB™^Ü\H]™UÚ\™Q[žHHÃBˆ]™[ˆX]Ú]™[ÃBˆÛYQÛØ[Îˆ[X™\ŽÃBˆ]Ø^QÛØ[Îˆ[X™\ŽÃBŸNÃBƒB™^Ü\HX]Ú^S]™UÚ\™Q[žHH]™UÚ\™Q[žH	ˆÃBˆš^\™RYˆÝš[™ÎÃBˆÛYPÛX’YˆÝš[™ÎÃBˆ]Ø^PÛX’YˆÝš[™ÎÃBŸNÃBƒB‹ÊŠˆÚ]\ˆHØÚÙYš^\™H\È™XXÚY]ÈØ]™Y[][YH]™[ÛˆHÚ\™YÛØÚËˆ
‹ÃB™^Ü[˜Ý[Ûˆ\Ó]™Qš^\™PÛÛ\]J™\Ý[ˆØÚÙYš^\™T™\Ý[Z[]Nˆ[X™\ŠHÃBˆÛÛœÝÝ\œ™[Z[]HHX]›X^
X]™›ÛÜŠ[X™\‹š\Ñš[š]JZ[]JHÈZ[]Hˆ
JNÃBˆÛÛœÝ[[YHH™\Ý[™]™[ÏË™š[™

]™[
HOˆ]™[\HOOH™[][YHŠNÃBˆYˆ
[[YJH™]\›ˆÝ\œ™[Z[]HH[[YK›Z[]NÃBˆËÈÛØ]™\ÈX^H›Ý]™H[ˆ]™[ÙËˆÙY\Z\ˆÛ›ÝÛˆš[˜[ØÛÜ™HY[ƒBˆËÈ[[™YÝ[][Ûˆ[YH\È[\ÙYÈ™]ÈX]Ú™\Ý[È[Ø^\ÈØ]™H[[YKƒBˆ™]\›ˆ\™\Ý[™]™[ÏË›[™Ý	‰ˆÝ\œ™[Z[]HHLÃBŸCBƒB‹ÊŠˆ™XY[›Ý\ˆX]Ú	ÜÈØÚÙY™\Ý[Û›H\È˜\ˆ\ÈHÚ\™YX]ÚÛØÚÈ[ÝÜËˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]]™Qš^\™TØÛÜ™J™\Ý[ˆØÚÙYš^\™T™\Ý[ÛYPÛX’YˆÝš[™Ë]Ø^PÛX’YˆÝš[™ËZ[]Nˆ[X™\ŠHÃBˆÛÛœÝÝ\œ™[Z[]HHX]›X^
X]™›ÛÜŠ[X™\‹š\Ñš[š]JZ[]JHÈZ[]Hˆ
JNÃBˆYˆ
\Ó]™Qš^\™PÛÛ\]J™\Ý[Ý\œ™[Z[]JJH™]\›ˆÈÛYQÛØ[Îˆ™\Ý[šÛYQÛØ[Ë]Ø^QÛØ[Îˆ™\Ý[˜]Ø^QÛØ[ÈNÃBˆÛÛœÝš\ÚX›QÛØ[ÈH
™\Ý[™]™[ÈÏÈ×JK™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[›Z[]HHÝ\œ™[Z[]JNÃBˆ™]\›ˆÃBˆÛYQÛØ[Îˆš\ÚX›QÛØ[Ë™š[\Š
]™[
HOˆ]™[˜ÛX’YOOHÛYPÛX’Y
K›[™ÝBˆ]Ø^QÛØ[Îˆš\ÚX›QÛØ[Ë™š[\Š
]™[
HOˆ]™[˜ÛX’YOOH]Ø^PÛX’Y
K›[™ÝBˆNÃBŸCBƒB‹ÊŠˆZ[HÛÛ\XÝœ›ØYØ\Ý]™[Ýš\œ›ÛHHØ]™YX]Ú]™[Ý™X[Kˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]]™UÚ\™Q[šY\ÊX]ÚˆXÚÏXÝ]™SX[˜YÙYX]Ú›Z[]Hˆ™]™[È‹ÛYPÛX’YˆÝš[™Ë]Ø^PÛX’YˆÝš[™Ë[Z]HŠNˆ]™UÚ\™Q[žV×HÃBˆÛÛœÝØY™S[Z]HX]›X^
X]›Z[ŠL‹[X™\‹š\Ñš[š]J[Z]
HÈX]™›ÛÜŠ[Z]
HˆŠJNÃBˆYˆ
\ØY™S[Z]
H™]\›ˆ×NÃBˆÛÛœÝ]™[š[Üš]HH
\NˆX]Ú]™[\JHOˆ\HOOH™ÛØ[ˆ\HOOHžY[ÝËXØ\™ˆ\HOOHœ™YXØ\™ˆ\HOOHš[š\žHˆÈˆ\HOOHš[‹][YHˆÈHˆ\HOOHXÝXØ[XÚ[™ÙHˆÈˆˆ\HOOHœÝXœÝ]][ÛˆˆÈÈˆÃBˆÛÛœÝ]™[ÈHX]Ú™]™[ÃBˆ›X\

]™[Ü™\ŠHOˆ
È]™[Ü™\ˆJJCBˆ™š[\Š
È]™[JHOˆ]™[›Z[]HHX]Ú›Z[]JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ™]™[›Z[]HHÙXÛÛ™™]™[›Z[]H]™[š[Üš]Jš\œÝ™]™[\JHH]™[š[Üš]JÙXÛÛ™™]™[\JHš\œÝ›Ü™\ˆHÙXÛÛ™›Ü™\ŠNÃBˆ]ÛYQÛØ[ÈHÃBˆ]]Ø^QÛØ[ÈHÃBˆÛÛœÝØÛÜ™Yˆ]™UÚ\™Q[žV×HH×NÃBˆ›Üˆ
ÛÛœÝÈ]™[HÙˆ]™[ÊHÃBˆYˆ
]™[\HOOH™ÛØ[ŠHÃBˆYˆ
]™[˜ÛX’YOOHÛYPÛX’Y
HÛYQÛØ[È
ÏHNÃBˆ[ÙHYˆ
]™[˜ÛX’YOOH]Ø^PÛX’Y
H]Ø^QÛØ[È
ÏHNÃBˆCBˆYˆ
]™[\HOOH™ÛØ[ˆ]™[\HOOHœ™YXØ\™ˆ]™[\HOOHš[‹][YHˆ]™[\HOOH™[][YHŠHÃBˆØÛÜ™Yœ\Ú
È]™[ÛYQÛØ[Ë]Ø^QÛØ[ÈJNÃBˆCBˆCBˆ™]\›ˆØÛÜ™YœÛXÙJ\ØY™S[Z]
NÃBŸCBƒB‹ÊŠˆY\™ÙHHÝ\œ™[X]Ú[™ØÚÙYØ[YK\›Ý[™]™[[Y[[™\È›ÜˆHÚ^™]Ù\Ýœ›ØYØ\Ý\]\Ëˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]X]Ú^S]™UÚ\™Q[šY\ÊBˆX]ÚˆXÚÏXÝ]™SX[˜YÙYX]Ú›Z[]Hˆ™]™[Èˆ›Ý\‘š^\™T™\Ý[È‹BˆÝ\œ™[š^\™NˆXÚÏš^\™KšYˆšÛYPÛX’Yˆ˜]Ø^PÛX’Y‹Bˆš^\™\Îˆ\œ˜^OXÚÏš^\™KšYˆšÛYPÛX’Yˆ˜]Ø^PÛX’Yˆœ^YYˆ™]™[È‹Bˆ[Z]H‹BŠNˆX]Ú^S]™UÚ\™Q[žV×HÃBˆÛÛœÝØY™S[Z]HX]›X^
X]›Z[ŠL‹[X™\‹š\Ñš[š]J[Z]
HÈX]™›ÛÜŠ[Z]
HˆŠJNÃBˆYˆ
\ØY™S[Z]
H™]\›ˆ×NÃBˆÛÛœÝ™\Ý[ÈH™]ÈX\

X]Ú›Ý\‘š^\™T™\Ý[ÈÏÈ×JK›X\

™\Ý[
HOˆÜ™\Ý[™š^\™RY™\Ý[JJNÃBˆÛÛœÝš^\™SX\H™]ÈX\Ýš[™ËXÚÏš^\™KšYˆšÛYPÛX’Yˆ˜]Ø^PÛX’Yˆœ^YYˆ™]™[ÈŠ
NÃBˆš^\™SX\œÙ]
Ý\œ™[š^\™KšYÈ‹‹˜Ý\œ™[š^\™K^YYˆ˜[ÙK]™[Îˆ[™Yš[™YJNÃBˆš^\™\Ë™›Ü‘XXÚ

š^\™JHOˆš^\™SX\œÙ]
š^\™KšYš^\™JJNÃBˆÛÛœÝ]™[š[Üš]HH
\NˆX]Ú]™[\JHOˆ\HOOH™ÛØ[ˆ\HOOHœ™YXØ\™ˆÈˆ\HOOHš[‹][YHˆÈHˆ\HOOH™[][YHˆÈˆˆÎÃBˆÛÛœÝ›ÝÜÎˆ\œ˜^OX]Ú^S]™UÚ\™Q[žH	ˆÈÜ™\Žˆ[X™\ˆOˆH×NÃBˆ›Üˆ
ÛÛœÝš^\™HÙˆš^\™SX\˜[Y\Ê
JHÃBˆÛÛœÝ\ÐÝ\œ™[Hš^\™KšYOOHÝ\œ™[š^\™KšYÃBˆÛÛœÝ™\Ý[H™\Ý[Ë™Ù]
š^\™KšY
NÃBˆÛÛœÝ]™[ÈH\ÐÝ\œ™[ÈX]Ú™]™[Èˆ™\Ý[Ë™]™[ÈÏÈ
š^\™Kœ^YYÈš^\™K™]™[ÈÏÈ×Hˆ×JNÃBˆÛÛœÝÜ™\™YH]™[ÃBˆ›X\

]™[Ü™\ŠHOˆ
È]™[Ü™\ˆJJCBˆ™š[\Š
È]™[JHOˆ]™[›Z[]HHX]Ú›Z[]JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ™]™[›Z[]HHÙXÛÛ™™]™[›Z[]H]™[š[Üš]Jš\œÝ™]™[\JHH]™[š[Üš]JÙXÛÛ™™]™[\JHš\œÝ›Ü™\ˆHÙXÛÛ™›Ü™\ŠNÃBˆ]ÛYQÛØ[ÈHÃBˆ]]Ø^QÛØ[ÈHÃBˆ›Üˆ
ÛÛœÝÈ]™[Ü™\ˆHÙˆÜ™\™Y
HÃBˆYˆ
]™[\HOOH™ÛØ[ŠHÃBˆYˆ
]™[˜ÛX’YOOHš^\™KšÛYPÛX’Y
HÛYQÛØ[È
ÏHNÃBˆ[ÙHYˆ
]™[˜ÛX’YOOHš^\™K˜]Ø^PÛX’Y
H]Ø^QÛØ[È
ÏHNÃBˆCBˆYˆ
]™[\HOOH™ÛØ[ˆ]™[\HOOHœ™YXØ\™ˆ]™[\HOOHš[‹][YHˆ]™[\HOOH™[][YHŠHÃBˆ›ÝÜËœ\Ú
Èš^\™RYˆš^\™KšYÛYPÛX’Yˆš^\™KšÛYPÛX’Y]Ø^PÛX’Yˆš^\™K˜]Ø^PÛX’Y]™[ÛYQÛØ[Ë]Ø^QÛØ[ËÜ™\ˆJNÃBˆCBˆCBˆCBˆ™]\›ˆ›ÝÜÃBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ™]™[›Z[]HHÙXÛÛ™™]™[›Z[]Hš\œÝ™š^\™RY›ØØ[PÛÛ\\™JÙXÛÛ™™š^\™RY
Hš\œÝ›Ü™\ˆHÙXÛÛ™›Ü™\ŠCBˆœÛXÙJ\ØY™S[Z]
CBˆ›X\

ÈÜ™\ŽˆÛÜ™\‹‹‹™[žHJHOˆ[žJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÝ\X[˜YÙYX]Ú
Ø\™Y\ŽˆØ\™Y\‹[ŽˆX]Ú^SX[˜YÙ[Y[[‹ÙYYÎˆ[X™\ŠHÃBˆYˆ
Ø\™Y\‹˜XÝ]™SX]Ú
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆYˆ
™^œ›Ý[™ˆÙ]ÙX\ÛÛ•ÙYZÐÛÝ[
™^
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝš^\™HHÙ]™^š^\™J™^
NÃBˆYˆ
Yš^\™H]˜[Y]SX]Ú^SX[˜YÙ[Y[[Š™^[ŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™]š[Ý\Ñ]HHÙ]Ø[[™\‘]JØ\™Y\ŠNÃBˆ™^˜Ø[[™\‘]HHš^\™K™]NÃBˆYØÛÝ][™ÐÛÛ\][Û“™]ÜÊ™^™]š[Ý\Ñ]Kš^\™K™]JNÃBˆ™^X[U[ÈH[‹X[U[ÈÏÈ™^X[U[ÎÃBˆÛÛœÝÜÛ™[HÙ]ÛXŠ™^š^\™KšÛYPÛX’YOOH™^˜ÛX’YÈš^\™K˜]Ø^PÛX’Yˆš^\™KšÛYPÛX’Y
NÃBˆÛÛœÝÜÛ™[Ý[HHÙ[XÝRSX[˜YÙ\”Ý[JÜÛ™[ØY™Q›ÛÝ˜[Ý[J™^œÝ[JK™^œÙX\ÛÛ‹™^œ›Ý[™
NÃBˆÛÛœÝXÝXØ[]™[ÎˆX]Ú]™[×HHÜÛ™[Ý[HOOH
ÜÛ™[™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŠHÈÞÃBˆYˆ	Ùš^\™KšYKIÛÜÛ™[šYK\ØÛÝ][™Ë\[˜Z[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’YˆÜÛ™[šYBˆ\ØÜš\[ÛŽˆ	ÛÜÛ™[›˜[Y_H\ÙHH	ÛÜÛ™[Ý[KÓÝÙ\Ø\ÙJ
_H[ˆÈÛÝ[\ˆ	ÜØY™Q›ÛÝ˜[Ý[J™^œÝ[JKÓÝÙ\Ø\ÙJ
_H›ÛÝ˜[˜BˆWHˆ×NÃBˆÛÛœÝX]ÚÙYYHÙYYÏÈ
]K››ÝÊ
HˆX]™›ÛÜŠX]œ˜[™ÛJ
H
ˆ™™™™™™™ŠJNÃBˆÛÛœÝÝ\[™Ö\ÈHÃBˆÙš^\™KšÛYPÛX’YNˆš^\™VJ™^š^\™KšÛYPÛX’Y
KBˆÙš^\™K˜]Ø^PÛX’YNˆš^\™VJ™^š^\™K˜]Ø^PÛX’Y
KBˆNÃBˆÛÛœÝ]™SX]ÚˆXÝ]™SX[˜YÙYX]ÚHÃBˆš^\™RYˆš^\™KšYBˆÙYYˆX]ÚÙYYBˆZ[]NˆBˆÝÜYÙSZ[]\Îˆˆ
ÈÝX›TÙYY
	ÛX]ÚÙYYN‰Ùš^\™KšYNœÝÜYÙX
H	HKBˆÛYQÛØ[ÎˆBˆ]Ø^QÛØ[ÎˆBˆ]™[ÎˆXÝXØ[]™[ËBˆ^TÙ\]Y[˜ÙNˆ×KBˆ^R\ÝÜžNˆ×KBˆÝ]Îˆ[\SX]ÚÝ]Ê
KBˆ[ŽˆÈ‹‹œÝXÝ\™YÛÛ™J[ŠK]XÚÚ[™Ñ›ØÝ\Îˆ[‹˜]XÚÚ[™Ñ›ØÝ\ÈÏÈ“ZYHˆKBˆ^XÝ]YÝXœÝ]][ÛœÎˆ×KBˆÝ\[™Ô^Y\’YÐžPÛXŽˆØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ™[šY\ÊÝ\[™Ö\ÊK›X\

ØÛX’Y^Y\œ×JHOˆØÛX’Y^Y\œË›X\

^Y\ŠHOˆ^Y\‹šY
WJJKBˆ^Y\”˜][™ÜÎˆØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ˜[Y\ÊÝ\[™Ö\ÊK™›]

K›X\

^Y\ŠHOˆÜ^Y\‹šY‹Œ—JJKBˆNÃBˆËÈØÚÈH™\ÝÙˆH›Ý[™]ÚXÚË[Ù™ˆÛÈH[‹YØ[YHØÛÜ™HXÚÙ\ˆ[™]™CBˆËÈX›HÚÝÈHØ[YH™\Ý[È]Ú[™HÛÛ[Z]Y][][YKƒBˆÛÛœÝÝ\›Ý[™Hš^\™K˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆš^\™K˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆÈš^\™K˜ÛÛ\]][Û”›Ý[™ˆ[™Yš[™YÃBˆÛÛœÝÝ\ÛÛ\]][ÛˆHš^\™K˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆš^\™K˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆÈš^\™K˜ÛÛ\]][Ûˆˆ[™Yš[™YÃBˆÛÛœÝÛÛ\]][Û“Ý™\œšYHHÝ\›Ý[™OOH[™Yš[™Y	‰ˆÝ\ÛÛ\]][ÛˆÈÈÛÛ\]][ÛŽˆÝ\ÛÛ\]][Û‹ÛÛ\]][Û”›Ý[™ˆÝ\›Ý[™ÛÛ\]][Û“˜[YNˆš^\™K˜ÛÛ\]][Û“˜[YHHˆ[™Yš[™YÃBˆÛÛœÝ›Ý[™™]šY]ÈH^SX]Ú^JÝXÝ\™YÛÛ™J™^
K]™SX]ÚœÙYY]™SX]Úœ[‹[™Yš[™YÛÛ\]][Û“Ý™\œšYJNÃBˆÛÛœÝ™]šY]Ñš^\™\ÈHÝ\ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆÈ›Ý[™™]šY]Ë™ÛY\ÝXÐÝ\š^\™\ÈÏÈ×HˆÝ\ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆÈ›Ý[™™]šY]Ë˜ÛÛ[™[[š^\™\ÈÏÈ×Hˆ›Ý[™™]šY]Ë™š^\™\ÎÃBˆ]™SX]Ú›Ý\‘š^\™T™\Ý[ÈH™]šY]Ñš^\™\ÃBˆ™š[\Š
][JHOˆ][KšYOOHš^\™KšY	‰ˆ
Ý\›Ý[™BˆÈ][K˜ÛÛ\]][ÛˆOOHÝ\ÛÛ\]][Ûˆ	‰ˆ][K˜ÛÛ\]][Û”›Ý[™OOHÝ\›Ý[™	‰ˆ
Ý\ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆ][K˜ÛÛ\]][Û“˜[YHOOHš^\™K˜ÛÛ\]][Û“˜[YJCBˆˆ][K›XYÝYRYOOHš^\™K›XYÝYRY	‰ˆ][Kœ›Ý[™OOHš^\™Kœ›Ý[™
H	‰ˆ][Kœ^YY	‰ˆ][KšÛYQÛØ[ÈOOH[	‰ˆ][K˜]Ø^QÛØ[ÈOOH[
CBˆ›X\

][JHOˆ
ÃBˆš^\™RYˆ][KšYBˆÛYQÛØ[Îˆ][KšÛYQÛØ[ÈKBˆ]Ø^QÛØ[Îˆ][K˜]Ø^QÛØ[ÈKBˆ]™[Îˆ
][K™]™[ÈÏÈ×JK™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ˆ]™[\HOOHœ™YXØ\™ˆ]™[\HOOHš[‹][YHˆ]™[\HOOH™[][YHŠKBˆJJNÃBˆ™^˜XÝ]™SX]ÚH]™SX]ÚÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X[˜YÙYX]Ú\™XÝ]™JØ\™Y\ŽˆØ\™Y\‹\™XÝ]™NˆÙXÛÛ™[‘\™XÝ]™JHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆÛÛœÝ[ÝÙYˆÙXÛÛ™[‘\™XÝ]™V×HHÈ˜[[˜ÙY‹”˜Z\ÙHH™\ÜÈ‹”›ÝXÝHXY‹“Ý™\›ØYHÚ[™ÜÈ‹’ÙY\ÜÜÙ\ÜÚ[Ûˆ—NÃBˆYˆ
[]™H]™K›Z[]HH\ÓX[˜YÙYX]ÚÛÛ\]J]™JHX[ÝÙYš[˜ÛY\Ê\™XÝ]™JH]™Kœ[‹œÙXÛÛ™[‘\™XÝ]™HOOH\™XÝ]™JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÝ]HH™^˜XÝ]™SX]ÚNÃBˆÝ]Kœ[‹œÙXÛÛ™[‘\™XÝ]™HH\™XÝ]™NÃBˆÛÛœÝš^\™HHÙ]Ø\™Y\‘š^\™J™^Ý]K™š^\™RY
HNÃBˆYˆ
Ý]K›Z[]HOOHJHÃBˆÝ]K™]™[ÈHÝ]K™]™[Ë™š[\Š
]™[
HOˆ]™[šYOOH	Ùš^\™KšYKY\™XÝ]™X
NÃBˆYˆ
\™XÝ]™HOOH˜[[˜ÙYŠHÃBˆÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKY\™XÝ]™XZ[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’Yˆ™^˜ÛX’Y\ØÜš\[ÛŽˆ[‹][YH[œÝXÝ[Ûˆ0­È	Ù\™XÝ]™_K˜JNÃBˆCBˆH[ÙHÃBˆÛÛœÝYH	Ùš^\™KšYK[]™KY\™XÝ]™KIÜÝ]K›Z[]_XÃBˆÝ]K™]™[ÈHÝ]K™]™[Ë™š[\Š
]™[
HOˆ]™[šYOOHY
NÃBˆÝ]K™]™[Ëœ\Ú
ÈYZ[]NˆÝ]K›Z[]K\NˆXÝXØ[XÚ[™ÙH‹ÛX’Yˆ™^˜ÛX’Y\ØÜš\[ÛŽˆXÝXØ[[œÝXÝ[ÛˆÚ[™ÙY0­È	Ù\™XÝ]™_K˜JNÃBˆCBˆÛÜX]Ú]™[ÊÝ]K™]™[ÊNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ\S]™SX]ÚXÝXÜÊØ\™Y\ŽˆØ\™Y\‹Ú[™Ù\Îˆ]™SX]ÚXÝXØ[Ú[™Ù\ÊHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆYˆ
[]™H\ÓX[˜YÙYX]ÚÛÛ\]J]™JJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÝ]HH™^˜XÝ]™SX]ÚNÃBˆÛÛœÝXØÙ\Yˆ]™SX]ÚXÝXØ[Ú[™Ù\ÈHßNÃBˆÛÛœÝ[Y\šXÑšY[ÈHÈœ™\ÜÚ[™Ò[[œÚ]H‹™Y™[œÚ]™S[™H‹œ\ÜÚ[™Õ[\È‹˜]XÚÚ[™ÕÚY—H\ÈÛÛœÝÃBˆ›Üˆ
ÛÛœÝšY[Ùˆ[Y\šXÑšY[ÊHÃBˆÛÛœÝ˜[YHHÚ[™Ù\ÖÙšY[NÃBˆYˆ
˜[YHOOH[™Yš[™Y	‰ˆ[X™\‹š\Ñš[š]J˜[YJJHXØÙ\YÙšY[HHX]›X^
X]›Z[ŠLX]œ›Ý[™
˜[YJJJNÃBˆCBˆYˆ
Ú[™Ù\Ë˜]XÚÚ[™Ñ›ØÝ\È	‰ˆÈ“Y‹“ZYH‹”šYÚ—Kš[˜ÛY\ÊÚ[™Ù\Ë˜]XÚÚ[™Ñ›ØÝ\ÊJHXØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÈHÚ[™Ù\Ë˜]XÚÚ[™Ñ›ØÝ\ÎÃBˆYˆ
Ú[™Ù\Ë›Y[[]H	‰ˆÈ]XÚÚ[™È‹˜[[˜ÙY‹Ø]][Ý\È—Kš[˜ÛY\ÊÚ[™Ù\Ë›Y[[]JJHXØÙ\Y›Y[[]HHÚ[™Ù\Ë›Y[[]NÃBˆYˆ
Ú[™Ù\ËœÝ[H	‰ˆ“ÓÕSÔÕSTËš[˜ÛY\ÊÚ[™Ù\ËœÝ[JJHXØÙ\YœÝ[HHÚ[™Ù\ËœÝ[NÃBˆÛÛœÝÝ\œ™[›ØÝ\ÈHÝ]Kœ[‹˜]XÚÚ[™Ñ›ØÝ\ÈÏÈ“ZYHŽÃBˆÛÛœÝÚ[™ÙYH[Y\šXÑšY[ËœÛÛYJ
šY[
HOˆXØÙ\YÙšY[HOOH[™Yš[™Y	‰ˆXØÙ\YÙšY[HOOH
Ø\™Y\–ÙšY[HÏÈ
šY[OOHœ™\ÜÚ[™Ò[[œÚ]HˆÈMHˆL
JJCBˆ
XØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÈOOH[™Yš[™Y	‰ˆXØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÈOOHÝ\œ™[›ØÝ\ÊCBˆ
XØÙ\Y›Y[[]HOOH[™Yš[™Y	‰ˆXØÙ\Y›Y[[]HOOHØ\™Y\‹›Y[[]JCBˆ
XØÙ\YœÝ[HOOH[™Yš[™Y	‰ˆXØÙ\YœÝ[HOOHØ\™Y\‹œÝ[JNÃBˆYˆ
XÚ[™ÙY
H™]\›ˆØ\™Y\ŽÃBˆ›Üˆ
ÛÛœÝšY[Ùˆ[Y\šXÑšY[ÊHYˆ
XØÙ\YÙšY[HOOH[™Yš[™Y
H™^ÙšY[HHXØÙ\YÙšY[NÃBˆYˆ
XØÙ\Y›Y[[]JH™^›Y[[]HHXØÙ\Y›Y[[]NÃBˆYˆ
XØÙ\YœÝ[JH™^œÝ[HHXØÙ\YœÝ[NÃBˆYˆ
XØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÊHÝ]Kœ[‹˜]XÚÚ[™Ñ›ØÝ\ÈHXØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÎÃBˆÛÛœÝ›ØÝ\ÈHXØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÈÏÈÝ\œ™[›ØÝ\ÎÃBˆÛÛœÝ]Z[ÈHÃBˆXØÙ\YœÝ[HÈ	ØXØÙ\YœÝ[_HÝ[Xˆˆ‹BˆXØÙ\Y›Y[[]HÈ	ØXØÙ\Y›Y[[]KÓÝÙ\Ø\ÙJ
_HY[[]Xˆˆ‹BˆXØÙ\Y˜]XÚÚ[™Ñ›ØÝ\ÈÈ	Ù›ØÝ\ËÓÝÙ\Ø\ÙJ
_HÚ[›™[ˆˆ‹Bˆ‹‹›[Y\šXÑšY[Ë™š[\Š
šY[
HOˆXØÙ\YÙšY[HOOH[™Yš[™Y
K›X\

šY[
HOˆ	ÙšY[œ™\XÙJÊÐKV—JKÙËˆ	HŠKÓÝÙ\Ø\ÙJ
_H	ØXØÙ\YÙšY[_X
KBˆK™š[\Š›ÛÛX[ŠKš›Ú[Šˆ0­ÈŠNÃBˆÝ]K™]™[Ëœ\Ú
ÈYˆ	ÜÝ]K™š^\™RYK[]™K]XÝXÜËIÜÝ]K›Z[]_KIÜÝ]K™]™[Ë›[™ÝXZ[]NˆÝ]K›Z[]K\NˆXÝXØ[XÚ[™ÙH‹ÛX’Yˆ™^˜ÛX’Y\ØÜš\[ÛŽˆÝXÚ[™HY\ÝY[0­È	Ù]Z[ßK˜JNÃBˆÛÜX]Ú]™[ÊÝ]K™]™[ÊNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆYX[˜YÙYX]ÚÝXœÝ]][ÛŠØ\™Y\ŽˆØ\™Y\‹Z[]NˆHŒÍK^Y\“Ù™’YˆÝš[™Ë^Y\“Û’YˆÝš[™ÊHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆYˆ
[]™HZ[]HH]™K›Z[]HVÍKŒÍWKš[˜ÛY\ÊZ[]JH]™Kœ[‹œÝXœÝ]][ÛœË›[™ÝHJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÜ[ÛœÈHÙ]]™SX]ÚÝXœÝ]][Û“Ü[ÛœÊØ\™Y\ŠNÃBˆÛÛœÝÝ]ÛÚ[™ÈHÜ[ÛœËœÝ\[™Ë™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈHÜ[ÛœË˜™[˜Ú™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\“Û’Y
NÃBˆÛÛœÝ™^[ˆHÈ‹‹›]™Kœ[‹ÝXœÝ]][ÛœÎˆË‹‹›]™Kœ[‹œÝXœÝ]][ÛœËÈZ[]K^Y\“Ù™’Y^Y\“Û’YWKœÛÜ

KŠHOˆK›Z[]HH‹›Z[]JHNÃBˆYˆ
[Ý]ÛÚ[™ÈZ[˜ÛÛZ[™ÈÝ]ÛÚ[™ËœÜÚ][ÛˆOOH[˜ÛÛZ[™ËœÜÚ][Ûˆ]˜[Y]SX]Ú^SX[˜YÙ[Y[[ŠØ\™Y\‹™^[ŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆ™^˜XÝ]™SX]ÚKœ[ˆH™^[ŽÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ\S]™SX]ÚÚÝ]
Ø\™Y\ŽˆØ\™Y\‹ÚÝ]ˆ]™SX]ÚÚÝ]\™Ù]^Y\’YÎˆÝš[™ÊHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆÛÛœÝ[ÝÙYˆ]™SX]ÚÚÝ]×HHÈ‘[˜ÛÝ\˜YÙH‹”˜Z\ÙH‹‘[X[™[Ü™H‹”ÚÝÈœ\Ý˜][Ûˆ‹[™Ù\ˆ‹Ø[HÝÛˆ—NÃBˆYˆ
[]™H\ÓX[˜YÙYX]ÚÛÛ\]J]™JHX[ÝÙYš[˜ÛY\ÊÚÝ]
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ^Y\œÒ[”^HH^Y\œÓÛ”]Ú
Ø\™Y\‹Ø\™Y\‹˜ÛX’Y]™K›Z[]K]™Kœ[ŠNÃBˆÛÛœÝ\™Ù]Y^Y\ˆH\™Ù]^Y\’YÈ^Y\œÒ[”^K™š[™

^Y\ŠHOˆ^Y\‹šYOOH\™Ù]^Y\’Y
Hˆ[™Yš[™YÃBˆYˆ
\™Ù]^Y\’Y	‰ˆ]\™Ù]Y^Y\ŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÝ]HH™^˜XÝ]™SX]ÚNÃBˆÛÛœÝ[™]\YÈH™]ÈÙ]
\™Ù]Y^Y\ˆÈÝ\™Ù]Y^Y\‹šYHˆ^Y\œÒ[”^K›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝ˜\ÙS[ÛÙHÚÝ]OOH”˜Z\ÙHˆÈÈˆÚÝ]OOH‘[˜ÛÝ\˜YÙHˆÈˆˆÚÝ]OOHØ[HÝÛˆˆÈHˆÚÝ]OOH”ÚÝÈœ\Ý˜][ÛˆˆÈLˆˆÚÝ]OOH[™Ù\ˆˆÈLÈˆLNÃBˆÛÛœÝ˜\ÙT˜\ÜHÚÝ]OOH”˜Z\ÙHˆÚÝ]OOH‘[˜ÛÝ\˜YÙHˆÈˆˆÚÝ]OOH‘[X[™[Ü™HˆÈLHˆÚÝ]OOH”ÚÝÈœ\Ý˜][ÛˆˆÈLˆˆÚÝ]OOH[™Ù\ˆˆÈLÈˆÃBˆÛÛœÝ\œÛÛ˜[]S[ÛÙˆ™XÛÜ™^Y\”\œÛÛ˜[]K\X[™XÛÜ™]™SX]ÚÚÝ][X™\ˆHÃBˆ›Ù™\ÜÚ[Û˜[ˆÈ‘[X[™[Ü™HŽˆK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆLHKBˆ[Xš][Ý\ÎˆÈ[˜ÛÝ\˜YÙNˆK˜Z\ÙNˆK‘[X[™[Ü™HŽˆK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆLˆKBˆ•X[KYš\œÝŽˆÈ[˜ÛÝ\˜YÙNˆ‹˜Z\ÙNˆ‹”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆL‹Ø[HÝÛˆŽˆHKBˆ™\Ù\™YˆÈ˜Z\ÙNˆK‘[X[™[Ü™HŽˆLK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆL‹Ø[HÝÛˆŽˆHKBˆšY\žNˆÈ[˜ÛÝ\˜YÙNˆK‘[X[™[Ü™HŽˆ‹”ÚÝÈœ\Ý˜][ÛˆŽˆK[™Ù\Žˆ‹Ø[HÝÛˆŽˆLHKBˆ“˜]\˜[XY\ˆŽˆÈ[˜ÛÝ\˜YÙNˆK˜Z\ÙNˆ‹‘[X[™[Ü™HŽˆK[™Ù\ŽˆLHKBˆNÃBˆÛÛœÝ\œÛÛ˜[]T˜\Üˆ™XÛÜ™^Y\”\œÛÛ˜[]K\X[™XÛÜ™]™SX]ÚÚÝ][X™\ˆHÃBˆ›Ù™\ÜÚ[Û˜[ˆÈ‘[X[™[Ü™HŽˆK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆLHKBˆ[Xš][Ý\ÎˆÈ˜Z\ÙNˆK‘[X[™[Ü™HŽˆK[™Ù\ŽˆLHKBˆ•X[KYš\œÝŽˆÈ[˜ÛÝ\˜YÙNˆK˜Z\ÙNˆK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆLˆKBˆ™\Ù\™YˆÈ˜Z\ÙNˆK‘[X[™[Ü™HŽˆLK”ÚÝÈœ\Ý˜][ÛˆŽˆLK[™Ù\ŽˆLHKBˆšY\žNˆÈ‘[X[™[Ü™HŽˆK”ÚÝÈœ\Ý˜][ÛˆŽˆK[™Ù\ŽˆHKBˆ“˜]\˜[XY\ˆŽˆÈ[˜ÛÝ\˜YÙNˆK˜Z\ÙNˆ‹[™Ù\ŽˆLHKBˆNÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
[[™]\YËš\Ê^Y\‹šY
JHÛÛ[YNÃBˆÛÛœÝ\œÛÛ˜[]HH^Y\‹œ\œÛÛ˜[]HÏÈ\œÛÛ˜[]Q›Ü”^Y\Š^Y\‹šY
NÃBˆÛÛœÝ˜\ÜH^Y\‹›X[˜YÙ\”˜\ÜÏÈNÃBˆÛÛœÝ˜\ÜY\ÝY[H˜\ÜHÍˆ	‰ˆ
ÚÝ]OOH”˜Z\ÙHˆÚÝ]OOH‘[˜ÛÝ\˜YÙHŠHÈCBˆˆ˜\ÜÎ	‰ˆ
ÚÝ]OOH”ÚÝÈœ\Ý˜][ÛˆˆÚÝ]OOH[™Ù\ˆŠHÈLHˆÃBˆÛÛœÝ[ÛÙH˜\ÙS[ÛÙ
È
\œÛÛ˜[]S[ÛÙÜ\œÛÛ˜[]WVÜÚÝ]HÏÈ
H
È˜\ÜY\ÝY[ÃBˆÛÛœÝ™[][ÛœÚ\Ú[™ÙHH˜\ÙT˜\Ü
È
\œÛÛ˜[]T˜\ÜÜ\œÛÛ˜[]WVÜÚÝ]HÏÈ
NÃBˆ^Y\‹›[Ü˜[HHX]›X^
LX]›Z[ŠL^Y\‹›[Ü˜[H
È[ÛÙ
JNÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHX]›X^
X]›Z[ŠL˜\Ü
È™[][ÛœÚ\Ú[™ÙJJNÃBˆCBˆYˆ
]\™Ù]Y^Y\ˆ	‰ˆÚÝ]OOHØ[HÝÛˆŠH™^œ™\ÜÔ™\ÜÝ\™HHX]›X^

™^œ™\ÜÔ™\ÜÝ\™HÏÈLŠHHŠNÃBˆYˆ
]\™Ù]Y^Y\ˆ	‰ˆ
ÚÝ]OOH”ÚÝÈœ\Ý˜][ÛˆˆÚÝ]OOH[™Ù\ˆŠJH™^œ™\ÜÔ™\ÜÝ\™HHX]›Z[ŠL
™^œ™\ÜÔ™\ÜÝ\™HÏÈLŠH
È
ÚÝ]OOH[™Ù\ˆˆÈÈˆJJNÃBˆÛÛœÝš^\™HHÙ]Ø\™Y\‘š^\™J™^Ý]K™š^\™RY
NÃBˆÛÛœÝÛX“˜[YHHš^\™HÈÙ]ÛXŠ™^š^\™KšÛYPÛX’YOOH™^˜ÛX’YÈš^\™K˜]Ø^PÛX’Yˆš^\™KšÛYPÛX’Y
K›˜[YHˆHÜÜÚ][ÛˆŽÃBˆÝ]K™]™[Ëœ\Ú
ÈYˆ	ÜÝ]K™š^\™RYK\ÚÝ]IÜÝ]K›Z[]_KIÜÝ]K™]™[Ë›[™ÝXZ[]NˆÝ]K›Z[]K\NˆœÚÝ]‹ÛX’Yˆ™^˜ÛX’Y‹‹Š\™Ù]Y^Y\ˆÈÈ^Y\’Yˆ\™Ù]Y^Y\‹šY^Y\“˜[YNˆ\™Ù]Y^Y\‹›˜[YHHˆßJK\ØÜš\[ÛŽˆ\™Ù]Y^Y\ƒBˆÈ	Û™^›X[˜YÙ\ŸH\™XÝÈ8 '	ÜÚÝ]ÓÝÙ\Ø\ÙJ
_x 'H]	Ý\™Ù]Y^Y\‹›˜[Y_KˆH[™]šYX[™\ÜÛœÙH\ÈÚ\YžHZ\ˆ\œÛÛ˜[]K˜Bˆˆ	Û™^›X[˜YÙ\ŸHÚÝ]È8 '	ÜÚÝ]ÓÝÙ\Ø\ÙJ
_x 'Hœ›ÛHHÝXÚ[™KˆHX[H™\ÜÛ™Ë˜JNÃBˆÝ]K™]™[ËœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]JNÃBˆYˆ
Ý]K›Z[]HOOH	‰ˆš^\™JH™^›™]ÜË[œÚY
ÃBˆYˆX]Ú\ÚÝ]IÜÝ]K™š^\™RYKIÜÝ]K™]™[Ë›[™ÝXBˆ]Nˆ]SX™[
š^\™K™]JKBˆXY[™Nˆ\™Ù]Y^Y\ˆÈ	Û™^›X[˜YÙ\ŸHÜXZÜÈÈ	Ý\™Ù]Y^Y\‹›˜[Y_H™Y›Ü™HÚXÚÛÙ™˜ˆ	Û™^›X[˜YÙ\ŸHÚ]™\ÈHX[H[ˆX\›HY\ÜØYÙXBˆ›ÙNˆ\™Ù]Y^Y\ˆÈHX[˜YÙ\ˆ\™XÝÈH	ÜÚÝ]ÓÝÙ\Ø\ÙJ
_HY\ÜØYÙHÈ	Ý\™Ù]Y^Y\‹›˜[Y_H™Y›Ü™H˜XÚ[™È	ØÛX“˜[Y_K˜ˆHX[˜YÙ\ˆØ[È›ÜˆHX[HÈ	ÜÚÝ]ÓÝÙ\Ø\ÙJ
_HYØZ[œÝ	ØÛX“˜[Y_K˜Bˆ\Nˆ›X]Ú‹BˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆY˜[˜ÙSX[˜YÙYX]Ú
Ø\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆYˆ
[]™H\ÓX[˜YÙYX]ÚÛÛ\]J]™JJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÝ]HH™^˜XÝ]™SX]ÚNÃBˆÛÛœÝš^\™HHÙ]Ø\™Y\‘š^\™J™^Ý]K™š^\™RY
NÃBˆYˆ
Yš^\™Hš^\™Kœ^YY
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝœ›ÛHHÝ]K›Z[]NÃBˆÛÛœÝÈHX]›Z[ŠÙ]X[˜YÙYX]Ú\˜][ÛŠÝ]JKœ›ÛH
ÈMJNÃBˆÛÛœÝ\˜][ÛˆHÈHœ›ÛNÃBˆÛÛœÝÛYHHÙ]ÛXŠ™^š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝ]Ø^HHÙ]ÛXŠ™^š^\™K˜]Ø^PÛX’Y
NÃBˆÛÛœÝ\Ù\’ÛYHHš^\™KšÛYPÛX’YOOH™^˜ÛX’YÃBˆÛÛœÝ[œÈHÝ]Kœ[ŽÃBˆÛÛœÝÛYTÝ[HH\ÐRPÛÛ›ÛYÛXŠ™^ÛYKšY
HÈÛYK˜ZUXÝXÜÏËœÝ[HÏÈÛYK™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆÛÛœÝ]Ø^TÝ[HH\ÐRPÛÛ›ÛYÛXŠ™^]Ø^KšY
HÈ]Ø^K˜ZUXÝXÜÏËœÝ[HÏÈ]Ø^K™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆËÈØÛÜ™HH\ÜØYÙH]]ÈZYÚ[ˆHÚ[™ÙH]x ,‹ÍŒ8 ,‹ÍÍx ,ˆ\Y\ÈÈCBˆËÈ›ÛÝÚ[™È\ÜØYÙK›Ý™]›ØXÝ]™[HÈHZ[]\È™Y›Ü™H]ƒBˆÛÛœÝØ[\SZ[]HH
œ›ÛH
ÈÊHÈŽÃBˆÛÛœÝÛYP˜\ÙTÝÙ\ˆHX[˜YÙYÛX”ÝÙ\Š™^ÛYKšYØ[\SZ[]K[œËYKÛYTÝ[JH
ÈXÝXØ[Ý[PY˜[YÙJÛYTÝ[K]Ø^TÝ[JNÃBˆÛÛœÝ]Ø^P˜\ÙTÝÙ\ˆHX[˜YÙYÛX”ÝÙ\Š™^]Ø^KšYØ[\SZ[]K[œË˜[ÙK]Ø^TÝ[JH
ÈXÝXØ[Ý[PY˜[YÙJ]Ø^TÝ[KÛYTÝ[JNÃBˆÛÛœÝ\Ù\‘\™XÝ]™HHœ›ÛHHHÈÙ]ÙXÛÛ™[‘\™XÝ]™QY™™XÝÊ™^[œËœÙXÛÛ™[‘\™XÝ]™JHˆÈ]XÚÎˆY™[˜ÙNˆNÃBˆÛÛœÝX]Ú\ÝÙ\œÈHÙ]ÙXÛÛ™[“X]Ú\ÝÙ\œÊÛYP˜\ÙTÝÙ\‹]Ø^P˜\ÙTÝÙ\‹\Ù\’ÛYK\Ù\‘\™XÝ]™JNÃBˆÛÛœÝÙ]YXÙQY™™XÝÈH™]ÈX\
ÚÛYK]Ø^WK›X\

ÛXŠHOˆØÛX‹šYÙ]Ù]YXÙSX]ÚY™™XÝÊ™^ÛX‹šY
WJJNÃBˆÛÛœÝÚ[][]TÚYHH
ÛXŽˆÛX‹]XÚÎˆ[X™\‹Y™[˜ÙNˆ[X™\‹ÛYPY˜[YÙNˆ[X™\‹Ý\[™Ð˜[ÎˆÈˆ[X™\ŽÈNˆ[X™\ˆJHOˆÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ÜÝ]KœÙYYN‰Ùš^\™KšYN›]™N‰Ùœ›Û_KIÝßN‰ØÛX‹šYX
JNÃBˆÛÛœÝ]XÚÚ[™ÑY™™XÝÈHÙ]YXÙQY™™XÝË™Ù]
ÛX‹šY
HNÃBˆÛÛœÝY™[™[™ÑY™™XÝÈHÙ]YXÙQY™™XÝË™Ù]
ÛX‹šYOOHÛYKšYÈ]Ø^KšYˆÛYKšY
HNÃBˆÛÛœÝÙ]YXÙPY\ÝY[H]XÚÚ[™ÑY™™XÝË˜]XÚÚ[™ÖÈHY™[™[™ÑY™™XÝË™Y™[™[™ÖÎÃBˆÛÛœÝ^XÝYH^XÝYX]ÚÛØ[Ô\ŽL
]XÚËY™[˜ÙKÛYPY˜[YÙKÙ]YXÙPY\ÝY[
H
ˆ\˜][ÛˆÈLÃBˆÛÛœÝÛØ[ÈHÚ[][]QÛØ[Ñœ›ÛSX]ÚÝÙ\Š]XÚËY™[˜ÙKÛYPY˜[YÙK˜[™ÛK\˜][Û‹Ù]YXÙPY\ÝY[
NÃBˆÛÛœÝ^Y\œÈH^Y\œÓÛ”]Ú
™^ÛX‹šYË[œÊNÃBˆÛÛœÝ]™[ÎˆX]Ú]™[×HH×NÃBˆÛÛœÝ^TÙ\]Y[˜ÙNˆ]™SX]ÚXÝ[Û–×HH×NÃBˆ›Üˆ
][™^HÈ[™^ÛØ[ÎÈ[™^
ÏHJHÃBˆÛÛœÝZ[]HHœ›ÛH
ÈH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ\˜][ÛŠNÃBˆÛÛœÝÛ‘šY[H^Y\œÓÛ”]Ú
™^ÛX‹šYZ[]K[œÊNÃBˆÛÛœÝÙZYÚYHÛ‘šY[›X\

^Y\ŠHOˆ
È^Y\‹ÙZYÚˆ
^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈHˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈÈˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈKŒHˆŒLŠH
ˆ
ÍH
È^Y\‹›Ý™\˜[ÈL
HJJNÃBˆÛÛœÝÝ[HÙZYÚYœ™YXÙJ
Ý[K][JHOˆÝ[H
È][KÙZYÚ
NÃBˆ]˜]ÈH˜[™ÛJ
H
ˆÝ[ÃBˆ]ØÛÜ™\ˆHÙZYÚYÌOËœ^Y\ŽÃBˆ›Üˆ
ÛÛœÝ][HÙˆÙZYÚY
HÈ˜]ÈOH][KÙZYÚÈYˆ
˜]ÈH
HÈØÛÜ™\ˆH][Kœ^Y\ŽÈœ™XZÎÈHCBˆYˆ
\ØÛÜ™\ŠHÛÛ[YNÃBˆÛÛœÝ\ÜÚ\ÝÛÛHÛ‘šY[™š[\Š
^Y\ŠHOˆ^Y\‹šYOOHØÛÜ™\ˆKšY	‰ˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈŠNÃBˆÛÛœÝ\ÜÚ\Ý\ˆH\ÜÚ\ÝÛÛ›[™Ý	‰ˆ˜[™ÛJ
HÌˆÈ\ÜÚ\ÝÛÛÓX]™›ÛÜŠ˜[™ÛJ
H
ˆ\ÜÚ\ÝÛÛ›[™Ý
WHˆ[™Yš[™YÃBˆ]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIØÛX‹šYK[]™KIÛZ[]_KYÛØ[IÚ[™^
È_XZ[]K\Nˆ™ÛØ[‹ÛX’YˆÛX‹šY^Y\’YˆØÛÜ™\‹šY^Y\“˜[YNˆØÛÜ™\‹›˜[YK\ÜÚ\Ý^Y\’Yˆ\ÜÚ\Ý\ËšY\ÜÚ\Ý^Y\“˜[YNˆ\ÜÚ\Ý\Ë›˜[YKˆÛX‹šYOOHÛYKšYÈL
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ
Hˆˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ
KNˆÈ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆM
K\ØÜš\[ÛŽˆ\ÜÚ\Ý\ˆÈÛØ[H	ÜØÛÜ™\‹›˜[Y_Hš[š\Ú\ÈH[Ý™HÜ™X]YžH	Ø\ÜÚ\Ý\‹›˜[Y_K˜ˆÛØ[H	ÜØÛÜ™\‹›˜[Y_Hš[™ÈH™]˜JNÃBˆCBˆÛÛœÝ\™XÝ[ÛˆHÛX‹šYOOHÛYKšYÈHˆLNÃBˆÛÛœÝÝ[HH\ÐRPÛÛ›ÛYÛXŠ™^ÛX‹šY
HÈÛX‹˜ZUXÝXÜÏËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆÛÛœÝ›ÛQÜ›Ý\ÈHÜ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘Qˆˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈŠK^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH“RQŠK^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH“RQŠK^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH“RQˆ^Y\‹œÜÚ][ÛˆOOH‘•ÑŠK^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘•ÑŠWNÃBˆÛÛœÝ›Ü›X][ÛˆH\ÐRPÛÛ›ÛYÛXŠ™^ÛX‹šY
HÈÛX‹˜ZUXÝXÜÏË™›Ü›X][ÛˆÏÈL‹LËLHˆˆ™^™›Ü›X][ÛŽÃBˆÛÛœÝ›Ü›X][Û”Ú[ÈHÙ]X]Ú›Ü›X][Û”Ú[Ê›Ü›X][Û‹ÛX‹šYOOHÛYKšY
NÃBˆÛÛœÝ^Y\”ÛÝÈH™]ÈX\
^Y\œË›X\

^Y\‹[™^
HOˆÜ^Y\‹šY›Ü›X][Û”Ú[ÖÚ[™^HÏÈÈˆLNˆÌ‹›ÛNˆ^Y\‹œÜÚ][ÛˆWJJNÃBˆÛÛœÝ]XÚÚ[™Ñ›ØÝ\ÈH\ÐRPÛÛ›ÛYÛXŠ™^ÛX‹šY
HÈ“ZYHˆˆ[œË˜]XÚÚ[™Ñ›ØÝ\ÈÏÈ“ZYHŽÃBˆÛÛœÝ›ØÝ\Ó[™HH]XÚÚ[™Ñ›ØÝ\ÈOOH“ZYHˆÈÌƒBˆˆ]XÚÚ[™Ñ›ØÝ\ÈOOH“YˆÈ
ÛX‹šYOOHÛYKšYÈMÈˆÊCBˆˆ
ÛX‹šYOOHÛYKšYÈÈˆMÊNÃBˆ]™]š[Ý\Ô\ÜÙ\Žˆ^Y\ˆ[™Yš[™YÃBˆ]™]š[Ý\Ô™XÙZ]™\Žˆ^Y\ˆ[™Yš[™YÃBˆ]™]š[Ý\ÐXÝ[ÛŽˆ]™SX]ÚXÝ[Ûˆ[™Yš[™YÃBˆËÈØ\œžHH˜[ÜÚ][Ûˆ™]ÙY[ˆ\ÜØYÙ\ÈÛÈHœ›ØYØ\ÝÙ\Û‰Ý™\Ù]BˆËÈ]™\žHÚYIÜÈ]XÚÈÈHÙ[™HÚ\˜ÛH]™\žHšYY[ˆZ[]\ËƒBˆ]˜[HÝ\[™Ð˜[ËžÏÈLÃBˆ]˜[HHÝ\[™Ð˜[ËžHÏÈÌŽÃBˆÛÛœÝÙ\]Y[˜ÙQÛØ[H]™[Ë™š[™

]™[
HOˆ]™[\HOOH™ÛØ[ŠNÃBˆ›Üˆ
]Ý\HÈÝ\NÈÝ\
ÏHJHÃBˆÛÛœÝÜ›Ý\H›ÛQÜ›Ý\ÖÜÝ\NÃBˆÛÛœÝ™Y™\œ™Y›Û\ÈHÝ\OOHÈÈ˜[\^Z[™ÈY™[™\ˆ‹”ÝÙY\\ˆÙY\\ˆ—CBˆˆÝ\OOHHÝ\OOHˆÈÝ[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈÈ”^[XZÙ\ˆ‹’Û[™ÈZYšY[\ˆ—HˆÈ›Þ]ËX›Þ‹”^[XZÙ\ˆ‹•ÚYHZYšY[\ˆ—CBˆˆÝ\OOHÈÈÈ’[œÚYH›ÜØ\™‹•ÚYHZYšY[\ˆ‹”™\ÜÚ[™È›ÜØ\™—CBˆˆÈ’[œÚYH›ÜØ\™‹•\™Ù]›ÜØ\™‹”™\ÜÚ[™È›ÜØ\™—NÃBˆÛÛœÝ™Y™\œ™Y[œÝXÝ[ÛœÈHÝ\OOHÈÈ”Ý\[ÈZYšY[‹”ÝÚ]Ú^H‹‘\ÝšX]H]ZXÚÛH—CBˆˆÝ\OOHHÝ\OOHˆÈÝ[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈÈ•ZÙH[Ü™Hš\ÚÜÈ‹”ÝÚ]Ú^H‹ÛÛYHÚÜ—HˆÝ[HOOH’YÚ™\ÜÈˆÈÈ”™\ÜÈYÙÜ™\ÜÚ]™[H‹‘Ù]›ÜØ\™‹”™\ÜÈœ›ÛHœ›Û—HˆÈ‘Ù]›ÜØ\™‹”[ˆ[ˆ™Z[™—CBˆˆÝ\OOHÈÈÈ“Ý™\›\‹”›Ø[HÚYH‹”Ý^HÚY\ˆ‹‘Ù]›ÜØ\™—CBˆˆÈ”Ý^HÙ[˜[‹”[ˆ[ˆ™Z[™‹”™\ÜÈœ›ÛHœ›Û—NÃBˆÛÛœÝ™Y™\œ™Y^Y\œÈHÜ›Ý\™š[\Š
^Y\ŠHOˆ™Y™\œ™Y›Û\Ëš[˜ÛY\Ê^Y\‹œ›ÛHÏÈˆŠJNÃBˆÛÛœÝ[œÝXÝ[Û”^Y\œÈHÜ›Ý\™š[\Š
^Y\ŠHOˆ™Y™\œ™Y[œÝXÝ[ÛœËš[˜ÛY\Ê™^š[™]šYX[[œÝXÝ[ÛœÏË–Ü^Y\‹šYOËš[œÝXÝ[ÛˆÏÈ˜[[˜ÙYŠJNÃBˆÛÛœÝ›ÛP[™[œÝXÝ[Û”^Y\œÈH™Y™\œ™Y^Y\œË™š[\Š
^Y\ŠHOˆ[œÝXÝ[Û”^Y\œËœÛÛYJ
][JHOˆ][KšYOOH^Y\‹šY
JNÃBˆÛÛœÝÙ[XÝ[Û”ÛÛH
›ÛP[™[œÝXÝ[Û”^Y\œË›[™ÝÈ›ÛP[™[œÝXÝ[Û”^Y\œÈˆ[œÝXÝ[Û”^Y\œË›[™ÝÈ[œÝXÝ[Û”^Y\œÈˆ™Y™\œ™Y^Y\œË›[™ÝÈ™Y™\œ™Y^Y\œÈˆÜ›Ý\
K™š[\Š
^Y\ŠHOˆ^Y\‹šYOOH™]š[Ý\Ô\ÜÙ\ËšY
NÃBˆÛÛœÝØ[™Y]T\ÜÙ\ˆHÙ[XÝ[Û”ÛÛ›[™ÝÈÙ[XÝ[Û”ÛÛÓX]™›ÛÜŠ˜[™ÛJ
H
ˆÙ[XÝ[Û”ÛÛ›[™Ý
WHˆÜ›Ý\™š[™

^Y\ŠHOˆ^Y\‹šYOOH™]š[Ý\Ô\ÜÙ\ËšY
HÏÈ^Y\œÖÊÝ\
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊJH	HX]›X^
^Y\œË›[™ÝJWNÃBˆÛÛœÝ\ÜÙ\ˆHÝ\OOHÈØ[™Y]T\ÜÙ\ˆˆ™]š[Ý\ÐXÝ[ÛË\HOOHœ\ÜÈˆÈ™]š[Ý\Ô™XÙZ]™\ˆÏÈØ[™Y]T\ÜÙ\ˆˆ™]š[Ý\Ô\ÜÙ\ˆÏÈØ[™Y]T\ÜÙ\ŽÃBˆYˆ
\\ÜÙ\ŠHÛÛ[YNÃBˆÛÛœÝ\ÜÙ\’[œÝXÝ[ÛˆH™^š[™]šYX[[œÝXÝ[ÛœÏË–Ü\ÜÙ\‹šYOËš[œÝXÝ[ÛˆÏÈ˜[[˜ÙYŽÃBˆÛÛœÝ›ÛT™Y™\œÐØ\œžHHÈ›Þ]ËX›Þ‹•Ú[™ËX˜XÚÈ‹‘[X˜XÚÈ‹•ÚYHZYšY[\ˆ‹’[œÚYH›ÜØ\™—Kš[˜ÛY\Ê\ÜÙ\‹œ›ÛHÏÈˆŠNÃBˆÛÛœÝ[œÝXÝ[Û”™Y™\œÐØ\œžHHÈ“Ý™\›\‹‘Ù]›ÜØ\™‹”[ˆ[ˆ™Z[™‹”›Ø[HÚYH‹”Ý^HÚY\ˆ—Kš[˜ÛY\Ê\ÜÙ\’[œÝXÝ[ÛŠNÃBˆÛÛœÝ[œÝXÝ[Û”™Y™\œÔ\ÜÈHÈ‘\ÝšX]H]ZXÚÛH‹”Ý\[ÈZYšY[‹•ZÙH[Ü™Hš\ÚÜÈ‹”ÝÚ]Ú^H‹ÛÛYHÚÜ‹’ÛÜÚ][Ûˆ—Kš[˜ÛY\Ê\ÜÙ\’[œÝXÝ[ÛŠNÃBˆ]\Nˆ]™SX]ÚXÝ[Û–È\H—HHÝ\OOHÈœÚÝƒBˆˆ[œÝXÝ[Û”™Y™\œÐØ\œžHÈ˜Ø\œžHƒBˆˆ[œÝXÝ[Û”™Y™\œÔ\ÜÈÈœ\ÜÈƒBˆˆÝ\OOH	‰ˆÈ˜[\^Z[™ÈY™[™\ˆ‹”ÝÙY\\ˆÙY\\ˆ—Kš[˜ÛY\Ê\ÜÙ\‹œ›ÛHÏÈˆŠHÈœ\ÜÈƒBˆˆ›ÛT™Y™\œÐØ\œžHÈ˜Ø\œžHƒBˆˆÝ[HOOHÛÝ[\ˆ]XÚÈˆÈ
Ý\OOHÝ\OOHˆÈ˜Ø\œžHˆˆœ\ÜÈŠCBˆˆÝ[HOOH’YÚ™\ÜÈˆÈ
Ý\OOHHÝ\OOHÈÈ˜Ø\œžHˆˆœ\ÜÈŠCBˆˆÝ\OOHˆÈ˜Ø\œžHˆˆœ\ÜÈŽÃBˆYˆ
Ý\Hˆ	‰ˆÝ\	‰ˆ™]š[Ý\ÐXÝ[ÛË\HOOH˜Ø\œžHŠH\HHœ\ÜÈŽÃBˆYˆ
Ý\OOHÈ	‰ˆÙ\]Y[˜ÙQÛØ[	‰ˆÙ\]Y[˜ÙQÛØ[œ^Y\’YOOH\ÜÙ\‹šY
H\HHœ\ÜÈŽÃBˆÛÛœÝ›ÛÝÚ[™ÈH›ÛQÜ›Ý\ÖÜÝ\
ÈWHÏÈ×NÃBˆÛÛœÝ]˜Z[X›T™XÙZ]™\œÈH›ÛÝÚ[™Ë™š[\Š
^Y\ŠHOˆ^Y\‹šYOOH\ÜÙ\‹šY	‰ˆ^Y\‹šYOOH™]š[Ý\Ô\ÜÙ\ËšY
NÃBˆÛÛœÝÛØ[™XÙZ]™\ˆHÝ\OOHÈ	‰ˆÙ\]Y[˜ÙQÛØ[È^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÙ\]Y[˜ÙQÛØ[œ^Y\’Y	‰ˆ^Y\‹šYOOH\ÜÙ\‹šY
Hˆ[™Yš[™YÃBˆÛÛœÝ™XÙZ]™\ˆH\HOOHœ\ÜÈˆ	‰ˆÝ\BˆÈÛØ[™XÙZ]™\ˆÏÈ
]˜Z[X›T™XÙZ]™\œË›[™ÝÈ]˜Z[X›T™XÙZ]™\œÖÓX]™›ÛÜŠ˜[™ÛJ
H
ˆ]˜Z[X›T™XÙZ]™\œË›[™Ý
WHˆ[™Yš[™Y
CBˆˆ[™Yš[™YÃBˆÛÛœÝ\ÜÙ\”ÛÝH^Y\”ÛÝË™Ù]
\ÜÙ\‹šY
HÏÈÈˆLNˆÌ‹›ÛNˆ\ÜÙ\‹œÜÚ][ÛˆNÃBˆÛÛœÝÛÝ\˜ÙVHÝ\OOH	‰ˆ\Ý\[™Ð˜[È\ÜÙ\”ÛÝžˆ˜[ÃBˆÛÛœÝÛÝ\˜ÙVHHÝ\OOH	‰ˆ\Ý\[™Ð˜[È\ÜÙ\”ÛÝžHˆ˜[NÃBˆÛÛœÝ™XÙZ]™\”ÛÝH™XÙZ]™\ˆÈ^Y\”ÛÝË™Ù]
™XÙZ]™\‹šY
HÏÈÈˆLNˆÌ‹›ÛNˆ™XÙZ]™\‹œÜÚ][ÛˆHˆ[™Yš[™YÃBˆÛÛœÝ[œÝXÝ[Û‘\HÈ”[ˆ[ˆ™Z[™‹‘Ù]›ÜØ\™‹”Ý\[ÈZYšY[—Kš[˜ÛY\Ê\ÜÙ\’[œÝXÝ[ÛŠHÈCBˆˆ\ÜÙ\’[œÝXÝ[ÛˆOOHÛÛYHÚÜˆ\ÜÙ\’[œÝXÝ[ÛˆOOH’ÛÜÚ][ÛˆˆÈLÈˆÃBˆÛÛœÝÚ[›™[Ù™œÙ]HÈ“Ý™\›\‹”Ý^HÚY\ˆ‹”›Ø[HÚYH—Kš[˜ÛY\Ê\ÜÙ\’[œÝXÝ[ÛŠHÈ
\ÜÙ\”ÛÝžHÌˆÈNˆ
HˆÃBˆÛÛœÝ[™Pœ™XZÈHÝ[HOOHÛÝ[\ˆ]XÚÈˆÈH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊCBˆˆÝ[HOOH’YÚ™\ÜÈˆÈH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊCBˆˆˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŠNÃBˆÛÛœÝ[™QšYHÝ[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈX]™›ÛÜŠ˜[™ÛJ
H
ˆMJHHÈˆX]™›ÛÜŠ˜[™ÛJ
H
ˆŒJHHLÃBˆÛÛœÝ\™Ù]H\HOOHœÚÝˆÈ
Ù\]Y[˜ÙQÛØ[ËžÏÈ
\™XÝ[ÛˆˆÈMÈˆÊJCBˆˆ\HOOH˜Ø\œžHˆÈX]›X^
ËX]›Z[ŠMËX]œ›Ý[™
ÛÝ\˜ÙV
È\™XÝ[Ûˆ
ˆ
[™Pœ™XZÈ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŠH
È[œÝXÝ[Û‘\
JJJCBˆˆX]›X^
ËX]›Z[ŠMËX]œ›Ý[™

™XÙZ]™\”ÛÝËžÏÈÛÝ\˜ÙV
È\™XÝ[Ûˆ
ˆ
H
È\™XÝ[Ûˆ
ˆ
[™Pœ™XZÈ
ˆH
È[œÝXÝ[Û‘\
JJJNÃBˆÛÛœÝÝÚ]ÚY[™HH\ÜÙ\’[œÝXÝ[ÛˆOOH”ÝÚ]Ú^HˆÈ
ÛÝ\˜ÙVHÌˆÈLÈˆLLÊHˆÃBˆÛÛœÝ˜\ÙU\™Ù]HH\HOOHœÚÝˆ	‰ˆÙ\]Y[˜ÙQÛØ[ÈX]œ›Ý[™

Ù\]Y[˜ÙQÛØ[žHÏÈL
H
ˆÈL
CBˆˆ\HOOHœÚÝˆÈX]›X^
NKX]›Z[ŠKX]œ›Ý[™
Ìˆ
È[™QšY
JJCBˆˆ\HOOH˜Ø\œžHˆÈX]›X^
‹X]›Z[ŠNX]œ›Ý[™
ÛÝ\˜ÙVH
È[™QšY
ˆˆ
ÈÚ[›™[Ù™œÙ]
JJCBˆˆX]›X^
‹X]›Z[ŠNX]œ›Ý[™

™XÙZ]™\”ÛÝËžHÏÈÛÝ\˜ÙVJH
È[™QšY
ˆH
ÈÚ[›™[Ù™œÙ]
ÈÝÚ]ÚY[™JJJNÃBˆÛÛœÝ\™Ù]HH\HOOHœÚÝˆÈ˜\ÙU\™Ù]HˆX]›X^
‹X]›Z[ŠNX]œ›Ý[™
˜\ÙU\™Ù]H
ˆ
È›ØÝ\Ó[™H
ˆŠJJNÃBˆÛÛœÝZ[]HHœ›ÛH
ÈX]›Z[Š\˜][Û‹X]›X^
KX]˜ÙZ[

Ý\
ÈJH
ˆ\˜][ÛˆÈJJJNÃBˆÛÛœÝ›ÛPXÝ[ÛŽˆ™XÛÜ™Ýš[™ËÈ\ÜÏÎˆÝš[™ÎÈØ\œžOÎˆÝš[™ÎÈÚÝÎˆÝš[™ÈOˆHÃBˆ˜[\^Z[™ÈY™[™\ˆŽˆÈ\ÜÎˆœÝ\È[ÈZYšY[[™™XYÈH›ÙÜ™\ÜÚ]™H\ÜÈˆKBˆ”ÝÙY\\ˆÙY\\ˆŽˆÈ\ÜÎˆ›[Ý™\È™^[Û™HY™[œÚ]™H[™H[™Ý\ÈH]XÚÈÚ]Hš]™[ˆ\ÜÈˆKBˆ‘[X˜XÚÈŽˆÈØ\œžNˆ›Ý™\›\ÈÝÛˆH›[šÈÈÚ]™HH]XÚÈÚYˆKBˆ•Ú[™ËX˜XÚÈŽˆÈØ\œžNˆœÝ\™Ù\ÈÝÛˆHÝXÚ[™HÈÝ™]ÚHY™[˜ÙHˆKBˆ’Û[™ÈZYšY[\ˆŽˆÈ\ÜÎˆÚ[œÈH˜[[™™XÞXÛ\È]›ÝYÚHÙ[™HˆKBˆ›Þ]ËX›ÞŽˆÈØ\œžNˆ™š]™\È™^[Û™ZYšY[[ÈH]XÚÚ[™È\™ˆKBˆ^[XZÙ\ŽˆÈ\ÜÎˆ\›œÈ[™\ˆ™\ÜÝ\™H[™™XYÈH[™KXœ™XZÚ[™È\ÜÈˆKBˆ•ÚYHZYšY[\ˆŽˆÈØ\œžNˆ˜Ø\œšY\ÈH˜[[ÈHÚ[›™[[™ÛÈHÚYˆKBˆ”™\ÜÚ[™È›ÜØ\™ŽˆÈÚÝˆœ™\ÜÙ\ÈÛÈHÛÜÙH˜[[™ÚÛÝÈˆKBˆ•\™Ù]›ÜØ\™ŽˆÈ\ÜÎˆšÛÈÙ™ˆHY™[™\ˆ[™^\ÈH˜[[ÈHX[[X]IÜÈ™Y]‹ÚÝˆ\Ù\ÈZ\ˆÝ™[™ÝÈÛÙ™ˆHÙ[™KX˜XÚÈ™Y›Ü™HÚÛÝ[™ÈˆKBˆ’[œÚYH›ÜØ\™ŽˆÈØ\œžNˆ˜Ý]È[œÚYHœ›ÛHH›[šÈ‹ÚÝˆ˜Ý]È[œÚYHœ›ÛHHÚ[›™[[™ÚÛÝÈXÜ›ÜÜÈÛØ[ˆKBˆNÃBˆÛÛœÝ[œÝXÝ[ÛXÝ[ÛŽˆ\X[™XÛÜ™^Y\•XÝXØ[[œÝXÝ[Û‹\X[™XÛÜ™]™SX]ÚXÝ[Û–È\H—KÝš[™ÏˆHÃBˆ‘\ÝšX]H]ZXÚÛHŽˆÈ\ÜÎˆœ™[X\Ù\ÈH]ZXÚÈ›ÜØ\™\ÜÈ™Y›Ü™HHY™[˜ÙHØ[ˆ™\Ù]ˆKBˆ’ÛÜÚ][ÛˆŽˆÈ\ÜÎˆšÙY\ÈHY™[œÚ]™HÚ\H[™™XÞXÛ\ÈÜÜÙ\ÜÚ[ÛˆˆKBˆ”Ý\[ÈZYšY[ŽˆÈ\ÜÎˆœÝ\È[ÈZYšY[[™ÛÚÜÈÈÜ]H[™\ÈˆKBˆÝ™\›\ˆÈØ\œžNˆœÝ\™Ù\È™^[Û™HÚYH^Y\ˆÛˆ[ˆÝ™\›\[™È[ˆˆKBˆ”Ý^HÚY\ˆŽˆÈØ\œžNˆšÛÈHÝXÚ[™H[™š]™\È[ÈHÚYHÚ[›™[ˆKBˆ‘Ù]›ÜØ\™ŽˆÈØ\œžNˆ˜\œÝÈ™^[Û™H˜[È›Ú[ˆH]XÚÈˆKBˆ•ZÙH[Ü™Hš\ÚÜÈŽˆÈ\ÜÎˆ˜][\ÈH[X[™[™È[™KXœ™XZÚ[™È\ÜÈˆKBˆ”ÝÚ]Ú^HŽˆÈ\ÜÎˆœÝÚ]Ú\È^HÚ]HXYÛÛ˜[\ÜÈXÜ›ÜÜÈH]ÚˆKBˆ”[ˆ[ˆ™Z[™ŽˆÈØ\œžNˆœÜš[È[ÈÜXÙH™Z[™HY™[œÚ]™H[™HˆKBˆ”Ý^HÙ[˜[ŽˆÈÚÝˆšÛÈHÙ[˜[ÜÚ][Ûˆ[™š[š\Ú\ÈH[Ý™HˆKBˆ”›Ø[HÚYHŽˆÈØ\œžNˆ™šYÈ[ÈHÚ[›™[È™XÙZ]™H[™Ø\œžH›ÜØ\™ˆKBˆÛÛYHÚÜŽˆÈ\ÜÎˆ™›ÜÈÚÜÈ[šÈ^H[™[Ý™\ÈH˜[ÛˆˆKBˆNÃBˆÛÛœÝ[œÝXÝ[Û‘\ØÜš\[ÛˆH[œÝXÝ[ÛXÝ[Û–Ü\ÜÙ\’[œÝXÝ[Û—OË–Ý\WNÃBˆÛÛœÝ›ÛQ\ØÜš\[ÛˆH›ÛPXÝ[Û–Ü\ÜÙ\‹œ›ÛHÏÈˆ—OË–Ý\WNÃBˆÛÛœÝØÛÜ™YÛØ[HÝ\OOHÈÙ\]Y[˜ÙQÛØ[ˆ[™Yš[™YÃBˆÛÛœÝ\ØÜš\[ÛˆHØÛÜ™YÛØ[È	Ü\ÜÙ\‹›˜[Y_Hš]™\ÈHÚÝÝØ\™ÈÛØ[˜Bˆˆ[œÝXÝ[Û‘\ØÜš\[ÛˆÈ	Ü\ÜÙ\‹›˜[Y_H	Ú[œÝXÝ[Û‘\ØÜš\[ÛŸK˜Bˆˆ›ÛQ\ØÜš\[ÛˆÈ	Ü\ÜÙ\‹›˜[Y_H	Ü›ÛQ\ØÜš\[ÛŸK˜Bˆˆ\HOOH˜Ø\œžHˆÈ	Ü\ÜÙ\‹›˜[Y_HØ\œšY\ÈH˜[[ÈÜXÙK˜Bˆˆ\HOOHœÚÝˆÈ	Ü\ÜÙ\‹›˜[Y_Hš]™\ÈHÚÝÝØ\™ÈÛØ[˜Bˆˆ™XÙZ]™\ˆÈ	Ü\ÜÙ\‹›˜[Y_H\ÜÙ\È›ÜØ\™È	Ü™XÙZ]™\‹›˜[Y_K˜ˆ	Ü\ÜÙ\‹›˜[Y_H[Ý™\ÈH˜[Û‹˜ÃBˆÛÛœÝXÝ[ÛŽˆ]™SX]ÚXÝ[ÛˆHÈYˆ	Ùš^\™KšYKIØÛX‹šYKXXÝ[Û‹IÙœ›Û_KIÜÝ\XZ[]KÛX’YˆÛX‹šY\K^Y\’Yˆ\ÜÙ\‹šY^Y\“˜[YNˆ\ÜÙ\‹›˜[YK‹‹Š™XÙZ]™\ˆÈÈ\™Ù]^Y\’Yˆ™XÙZ]™\‹šY\™Ù]^Y\“˜[YNˆ™XÙZ]™\‹›˜[YHHˆßJKˆÛÝ\˜ÙVNˆÛÝ\˜ÙVK\™Ù]\™Ù]K\ØÜš\[ÛˆNÃBˆ^TÙ\]Y[˜ÙKœ\Ú
XÝ[ÛŠNÃBˆ]™[Ëœ\Ú
ÈYˆXÝ[Û‹šYZ[]K\KÛX’YˆÛX‹šY^Y\’Yˆ\ÜÙ\‹šY^Y\“˜[YNˆ\ÜÙ\‹›˜[YKˆ\™Ù]Nˆ\™Ù]K\ØÜš\[ÛˆJNÃBˆ™]š[Ý\Ô\ÜÙ\ˆH\ÜÙ\ŽÃBˆ™]š[Ý\Ô™XÙZ]™\ˆH™XÙZ]™\ŽÃBˆ™]š[Ý\ÐXÝ[ÛˆHXÝ[ÛŽÃBˆ˜[H\™Ù]ÃBˆ˜[HH\™Ù]NÃBˆCBˆÛÛœÝØÛÜš[™ÑÛØ[ÈH]™[Ë™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ŠNÃBˆYˆ
ØÛÜš[™ÑÛØ[Ë›[™Ý	‰ˆ^TÙ\]Y[˜ÙK›[™Ý
HÃBˆÛÛœÝÙ\]Y[˜ÙTÚÝH^TÙ\]Y[˜ÙVÜ^TÙ\]Y[˜ÙK›[™ÝHWNÃBˆÛÛœÝÙ]\H^TÙ\]Y[˜ÙVÜ^TÙ\]Y[˜ÙK›[™ÝH—NÃBˆÛÛœÝÙ\]Y[˜ÙP\ÜÚ\Ý\ˆHÙ]\Ë\HOOHœ\ÜÈˆÈ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÙ]\œ^Y\’Y
Hˆ[™Yš[™YÃBˆ›Üˆ
ÛÛœÝÙÛØ[[™^ÛØ[HÙˆØÛÜš[™ÑÛØ[Ë™[šY\Ê
JHÃBˆ]ÚÝHÙ\]Y[˜ÙTÚÝÃBˆ]\ÜÚ\Ý\ˆHÙ\]Y[˜ÙP\ÜÚ\Ý\ŽÃBˆYˆ
ÛØ[[™^ˆ
HÃBˆÛÛœÝØÛÜ™\ˆH^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÛØ[œ^Y\’Y
CBˆÏÈ^Y\œÖÙÛØ[[™^	HX]›X^
K^Y\œË›[™Ý
WNÃBˆYˆ
\ØÛÜ™\ŠHÛÛ[YNÃBˆÛÛœÝÛÝH^Y\”ÛÝË™Ù]
ØÛÜ™\‹šY
HÏÈ›Ü›X][Û”Ú[ÖÙÛØ[[™^	HX]›X^
K›Ü›X][Û”Ú[Ë›[™Ý
WHÏÈÈˆLNˆÌ‹›ÛNˆØÛÜ™\‹œÜÚ][ÛˆNÃBˆÛÛœÝ\™Ù]HÛØ[žÏÈ
ÛX‹šYOOHÛYKšYÈMÈˆÊNÃBˆÛÛœÝ\™Ù]HHX]œ›Ý[™

ÛØ[žHÏÈL
H
ˆÈL
NÃBˆÚÝHÃBˆYˆ	Ùš^\™KšYKIØÛX‹šYKXXÝ[Û‹IÙœ›Û_KYÛØ[\ÚÝIÙÛØ[[™^XBˆZ[]NˆÛØ[›Z[]KBˆÛX’YˆÛX‹šYBˆ\NˆœÚÝ‹Bˆ^Y\’YˆØÛÜ™\‹šYBˆ^Y\“˜[YNˆØÛÜ™\‹›˜[YKBˆˆÛÝžBˆNˆÛÝžKBˆ\™Ù]Bˆ\™Ù]KBˆ\ØÜš\[ÛŽˆ	ÜØÛÜ™\‹›˜[Y_HÚÛÝÈ]ÛØ[˜BˆNÃBˆÛØ[œ^Y\’YHØÛÜ™\‹šYÃBˆÛØ[œ^Y\“˜[YHHØÛÜ™\‹›˜[YNÃBˆÛØ[žH\™Ù]ÃBˆÛØ[žHHX]œ›Ý[™
\™Ù]H
ˆLÈ
NÃBˆ^TÙ\]Y[˜ÙKœ\Ú
ÚÝ
NÃBˆ]™[Ëœ\Ú
È‹‹œÚÝYˆ	ÜÚÝšYKY]™[ˆ\™Ù]Nˆ\™Ù]HJNÃBˆ\ÜÚ\Ý\ˆH[™Yš[™YÃBˆCBˆÛØ[›Z[]HHÚÝ›Z[]NÃBˆÛØ[œ^Y\’YHÚÝœ^Y\’YÃBˆÛØ[œ^Y\“˜[YHHÚÝœ^Y\“˜[YNÃBˆÛØ[˜\ÜÚ\Ý^Y\’YH\ÜÚ\Ý\ËšYÃBˆÛØ[˜\ÜÚ\Ý^Y\“˜[YHH\ÜÚ\Ý\Ë›˜[YNÃBˆÛØ[žHÚÝ\™Ù]ÃBˆÛØ[žHHX]œ›Ý[™
ÚÝ\™Ù]H
ˆLÈ
NÃBˆÛØ[™\ØÜš\[ÛˆH\ÜÚ\Ý\ˆÈÛØ[H	ÜÚÝœ^Y\“˜[Y_HØÛÜ™\ÈY\ˆH\ÜÈœ›ÛH	Ø\ÜÚ\Ý\‹›˜[Y_K˜ˆÛØ[H	ÜÚÝœ^Y\“˜[Y_Hš[š\Ú\ÈH[Ý™K˜ÃBˆCBˆCBˆÛÛœÝØ\™Z[]HHœ›ÛH
ÈH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ\˜][ÛŠNÃBˆÛÛœÝØ\™Ø[™Y]\ÈH^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘Qˆˆ^Y\‹œÜÚ][ÛˆOOH“RQŠNÃBˆYˆ
Ø\™Ø[™Y]\Ë›[™Ý	‰ˆ˜[™ÛJ
HŒLÊHÃBˆÛÛœÝ^Y\ˆHØ\™Ø[™Y]\ÖÓX]™›ÛÜŠ˜[™ÛJ
H
ˆØ\™Ø[™Y]\Ë›[™Ý
WNÃBˆÛÛœÝ›ÛÚÙYX\›Y\ˆHÝ]K™]™[ËœÛÛYJ
]™[
HOˆ]™[\HOOHžY[ÝËXØ\™ˆ	‰ˆ]™[œ^Y\’YOOH^Y\‹šY
NÃBˆ]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIØÛX‹šYK[]™KIØØ\™Z[]_KIØ›ÛÚÙYX\›Y\ˆÈœ™YˆˆžY[ÝÈŸXZ[]NˆØ\™Z[]K\Nˆ›ÛÚÙYX\›Y\ˆÈœ™YXØ\™ˆˆžY[ÝËXØ\™‹ÛX’YˆÛX‹šY^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKˆŒ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŒJKNˆN
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJK\ØÜš\[ÛŽˆ›ÛÚÙYX\›Y\ˆÈÙXÛÛ™Y[ÝÈ0­È	Ü^Y\‹›˜[Y_H\ÈÙ[Ù™‹˜ˆY[ÝÈØ\™0­È	Ü^Y\‹›˜[Y_XJNÃBˆCBˆÛÛœÝÚÝÈHÛØ[È
ÈH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊNÃBˆÛÛœÝÚÝÓÛ•\™Ù]HX]›Z[ŠÚÝËÛØ[È
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŠJNÃBˆÛÛœÝÝ[TÜÜÙ\ÜÚ[ÛˆHÝ[HOOH”ÜÜÙ\ÜÚ[ÛˆˆÈˆÝ[HOOH’YÚ™\ÜÈˆÈˆˆLÎÃBˆÛÛœÝÜÜÙ\ÜÚ[ÛˆHX]›X^
ÍKX]›Z[ŠKX]œ›Ý[™
L
È
]XÚÈHY™[˜ÙJH
ˆˆ
ÈÝ[TÜÜÙ\ÜÚ[Ûˆ
È
˜[™ÛJ
HHJH
ˆŠJJNÃBˆ™]\›ˆÈÛØ[Ë^XÝYÚÝËÚÝÓÛ•\™Ù]ÛÜ›™\œÎˆX]™›ÛÜŠ˜[™ÛJ
H
ˆÊKÜÜÙ\ÜÚ[Û‹]™[Ë^TÙ\]Y[˜ÙK˜[™ÛHNÃBˆNÃBˆÛÛœÝ™]š[Ý\Ó]™PXÝ[ÛˆHÝ]Kœ^TÙ\]Y[˜ÙOË˜]
LJNÃBˆÛÛœÝ™]š[Ý\Ô\ÜØYÙRYÛØ[Hœ›ÛHˆ	‰ˆÝ]K™]™[ËœÛÛYJ
]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[›Z[]Hˆœ›ÛHHMH	‰ˆ]™[›Z[]HHœ›ÛJNÃBˆÛÛœÝ˜[]Ý\H™]š[Ý\Ô\ÜØYÙRYÛØ[BˆÈÈˆLNˆÌˆCBˆˆ™]š[Ý\Ó]™PXÝ[ÛˆÈÈˆ™]š[Ý\Ó]™PXÝ[Û‹\™Ù]Nˆ™]š[Ý\Ó]™PXÝ[Û‹\™Ù]HHˆ[™Yš[™YÃBˆÛÛœÝÛYT\š[ÙHÚ[][]TÚYJÛYKX]Ú\ÝÙ\œËšÛYP]XÚËX]Ú\ÝÙ\œË˜]Ø^QY™[˜ÙKŒN˜[]Ý\
NÃBˆÛÛœÝÛYS\ÝXÝ[ÛˆHÛYT\š[Ùœ^TÙ\]Y[˜ÙK˜]
LJNÃBˆÛÛœÝ˜[›Ü]Ø^HHÛYT\š[Ù™ÛØ[ÈˆÈÈˆLNˆÌˆCBˆˆÛYS\ÝXÝ[ÛˆÈÈˆÛYS\ÝXÝ[Û‹\™Ù]NˆÛYS\ÝXÝ[Û‹\™Ù]HHˆ˜[]Ý\ÃBˆÛÛœÝ]Ø^T\š[ÙHÚ[][]TÚYJ]Ø^KX]Ú\ÝÙ\œË˜]Ø^P]XÚËX]Ú\ÝÙ\œËšÛYQY™[˜ÙK˜[›Ü]Ø^JNÃBˆÝ]Kœ^Y\”˜][™ÜÈÏÏHØš™XÝ™œ›ÛQ[šY\ÊË‹‹™š^\™VJ™^ÛYKšY
K‹‹™š^\™VJ™^]Ø^KšY
WK›X\

^Y\ŠHOˆÜ^Y\‹šY‹Œ—JJNÃBˆÛÛœÝ˜][™Ô˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ÜÝ]KœÙYYN‰Ùš^\™KšYNœ˜][™ÜÎ‰Ùœ›Û_KIÝßX
JNÃBˆ›Üˆ
ÛÛœÝØÛX‹\™›Ü›X[˜ÙWHÙˆÖÚÛYKÛYT\š[ÙKØ]Ø^K]Ø^T\š[ÙWH\ÈÛÛœÝ
HÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ^Y\œÓÛ”]Ú
™^ÛX‹šYË[œÊJHÃBˆÛÛœÝÝ\œ™[˜][™ÈHÝ]Kœ^Y\”˜][™ÜÖÜ^Y\‹šYHÏÈ‹ŒŽÃBˆÛÛœÝÜÚ][Û•ÙZYÚH^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈŒMHˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒHˆŒNÃBˆÛÛœÝÚ[˜ÙR[\XÝHX]›X^
LŒL‹X]›Z[ŠŒM‹
\™›Ü›X[˜ÙK™^XÝYHŒŒŠH
ˆÜÚ][Û•ÙZYÚ
JNÃBˆÝ]Kœ^Y\”˜][™ÜÖÜ^Y\‹šYHHX]œ›Ý[™
X]›X^
X]›Z[ŠLÝ\œ™[˜][™È
È
˜][™Ô˜[™ÛJ
HH
H
ˆŒŒˆ
ÈÚ[˜ÙR[\XÝ
JH
ˆL
HÈLÃBˆCBˆCBˆÝ]KšÛYQÛØ[È
ÏHÛYT\š[Ù™ÛØ[ÎÃBˆÝ]K˜]Ø^QÛØ[È
ÏH]Ø^T\š[Ù™ÛØ[ÎÃBˆÝ]KœÝ]ËšÛYKœÚÝÈ
ÏHÛYT\š[ÙœÚÝÎÃBˆÝ]KœÝ]ËšÛYKœÚÝÓÛ•\™Ù]
ÏHÛYT\š[ÙœÚÝÓÛ•\™Ù]ÃBˆÝ]KœÝ]ËšÛYK™^XÝYÛØ[ÈHX]œ›Ý[™

Ý]KœÝ]ËšÛYK™^XÝYÛØ[È
ÈÛYT\š[Ù™^XÝY
H
ˆL
HÈLÃBˆÝ]KœÝ]ËšÛYK˜ÛÜ›™\œÈ
ÏHÛYT\š[Ù˜ÛÜ›™\œÎÃBˆÝ]KœÝ]Ë˜]Ø^KœÚÝÈ
ÏH]Ø^T\š[ÙœÚÝÎÃBˆÝ]KœÝ]Ë˜]Ø^KœÚÝÓÛ•\™Ù]
ÏH]Ø^T\š[ÙœÚÝÓÛ•\™Ù]ÃBˆÝ]KœÝ]Ë˜]Ø^K™^XÝYÛØ[ÈHX]œ›Ý[™

Ý]KœÝ]Ë˜]Ø^K™^XÝYÛØ[È
È]Ø^T\š[Ù™^XÝY
H
ˆL
HÈLÃBˆÝ]KœÝ]Ë˜]Ø^K˜ÛÜ›™\œÈ
ÏH]Ø^T\š[Ù˜ÛÜ›™\œÎÃBˆÝ]KœÝ]ËšÛYKœÜÜÙ\ÜÚ[ÛˆHX]œ›Ý[™

Ý]KœÝ]ËšÛYKœÜÜÙ\ÜÚ[Ûˆ
ˆœ›ÛH
ÈÛYT\š[ÙœÜÜÙ\ÜÚ[Ûˆ
ˆ\˜][ÛŠHÈÊNÃBˆÝ]KœÝ]Ë˜]Ø^KœÜÜÙ\ÜÚ[ÛˆHLHÝ]KœÝ]ËšÛYKœÜÜÙ\ÜÚ[ÛŽÃBˆÝ]K™]™[Ëœ\Ú
‹‹šÛYT\š[Ù™]™[Ë‹‹˜]Ø^T\š[Ù™]™[ÊNÃBˆÝ]Kœ^TÙ\]Y[˜ÙHHË‹‹šÛYT\š[Ùœ^TÙ\]Y[˜ÙK‹‹˜]Ø^T\š[Ùœ^TÙ\]Y[˜ÙWNÃBˆËÈÙ]™[ˆ[\˜[ÈØ[ˆ™H™YYYÚ[ˆHX]Ú™XXÚ\ÈHX^[][HÝÜYÙH[YKƒBˆËÈÙY\Û™H^˜HÙYÛY[ÛÈ]™\žHÛØ[[ˆH[X]Ú™[XZ[œÈ™\^XX›KƒBˆÝ]Kœ^R\ÝÜžHHË‹‹ŠÝ]Kœ^R\ÝÜžHÏÈ×JKÈœ›ÛKËXÝ[ÛœÎˆÝ]Kœ^TÙ\]Y[˜ÙK›X\

XÝ[ÛŠHOˆ
È‹‹˜XÝ[ÛˆJJHWKœÛXÙJN
NÃBˆ›Üˆ
ÛÛœÝ]™[ÙˆË‹‹šÛYT\š[Ù™]™[Ë‹‹˜]Ø^T\š[Ù™]™[×JHÃBˆYˆ
]™[\HOOH™ÛØ[ˆ	‰ˆ]™[œ^Y\’Y
HÝ]Kœ^Y\”˜][™ÜÖÙ]™[œ^Y\’YHHX]›Z[ŠLX]œ›Ý[™


Ý]Kœ^Y\”˜][™ÜÖÙ]™[œ^Y\’YHÏÈ‹ŒŠH
ÈÍJH
ˆL
HÈL
NÃBˆYˆ
]™[\HOOH™ÛØ[ˆ	‰ˆ]™[˜\ÜÚ\Ý^Y\’Y
HÝ]Kœ^Y\”˜][™ÜÖÙ]™[˜\ÜÚ\Ý^Y\’YHHX]›Z[ŠLX]œ›Ý[™


Ý]Kœ^Y\”˜][™ÜÖÙ]™[˜\ÜÚ\Ý^Y\’YHÏÈ‹ŒŠH
ÈŒÍJH
ˆL
HÈL
NÃBˆYˆ
]™[\HOOHžY[ÝËXØ\™ˆ	‰ˆ]™[œ^Y\’Y
HÝ]Kœ^Y\”˜][™ÜÖÙ]™[œ^Y\’YHHX]›X^
X]œ›Ý[™


Ý]Kœ^Y\”˜][™ÜÖÙ]™[œ^Y\’YHÏÈ‹ŒŠHHŒÊH
ˆL
HÈL
NÃBˆYˆ
]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[œ^Y\’Y
HÝ]Kœ^Y\”˜][™ÜÖÙ]™[œ^Y\’YHHÃBˆCBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆ[œËœÝXœÝ]][ÛœÊHÃBˆYˆ
ÝXœÝ]][Û‹›Z[]HHœ›ÛHÝXœÝ]][Û‹›Z[]HˆÊHÛÛ[YNÃBˆÛÛœÝÝ]ÛÚ[™ÈH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
[Ý]ÛÚ[™ÈZ[˜ÛÛZ[™ÊHÛÛ[YNÃBˆÝ]K™^XÝ]YÝXœÝ]][ÛœËœ\Ú
ÝXœÝ]][ÛŠNÃBˆÝ]Kœ^Y\”˜][™ÜÖÚ[˜ÛÛZ[™ËšYHÏÏH‹ŒŽÃBˆÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÛ™^˜ÛX’YK\ÝX‹IÜÝXœÝ]][Û‹›Z[]_KIÚ[˜ÛÛZ[™ËšYXZ[]NˆÝXœÝ]][Û‹›Z[]K\NˆœÝXœÝ]][Ûˆ‹ÛX’Yˆ™^˜ÛX’Y^Y\’Yˆ[˜ÛÛZ[™ËšY^Y\“˜[YNˆ[˜ÛÛZ[™Ë›˜[YK^Y\“Ù™’YˆÝ]ÛÚ[™ËšY\ØÜš\[ÛŽˆ	ÛÝ]ÛÚ[™Ë›˜[Y_H™\XÙYžH	Ú[˜ÛÛZ[™Ë›˜[Y_K˜JNÃBˆCBˆÝ]K›Z[]HHÎÃBˆYˆ
ÈOOHJHÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKZ[‹][YXZ[]NˆK\Nˆš[‹][YH‹ÛX’Yˆ[\ØÜš\[ÛŽˆ’[‹][YHˆJNÃBˆYˆ
ÈOOHH	‰ˆ[œËœÙXÛÛ™[‘\™XÝ]™HOOH˜[[˜ÙYŠHÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKY\™XÝ]™XZ[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’Yˆ™^˜ÛX’Y\ØÜš\[ÛŽˆ[‹][YH[œÝXÝ[Ûˆ0­È	Ü[œËœÙXÛÛ™[‘\™XÝ]™_K˜JNÃBˆYˆ
ÍKŒÍWKš[˜ÛY\ÊÊJHÃBˆ›Üˆ
ÛÛœÝÝX[KÜÛ™[X[QÛØ[ËÜÛ™[ÛØ[×HÙˆÃBˆÚÛYK]Ø^KÝ]KšÛYQÛØ[ËÝ]K˜]Ø^QÛØ[×KBˆØ]Ø^KÛYKÝ]K˜]Ø^QÛØ[ËÝ]KšÛYQÛØ[×KBˆH\ÈÛÛœÝ
HÃBˆÛÛœÝÜÛ™[Ý[HH\ÐRPÛÛ›ÛYÛXŠ™^ÜÛ™[šY
HÈÜÛ™[˜ZUXÝXÜÏËœÝ[HÏÈÜÛ™[™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆYˆ
ÈOOHJHÃBˆÛÛœÝ\ØÜš\[ÛˆHY\RSX[˜YÙ\][•[YJ™^X[KšYÜÛ™[Ý[KX[QÛØ[ÈHÜÛ™[ÛØ[ÊNÃBˆYˆ
\ØÜš\[ÛŠHÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÝX[KšYKZ[[YK]XÝXÜØZ[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’YˆX[KšY\ØÜš\[ÛˆJNÃBˆCBˆÛÛœÝÝXœÝ]][ÛˆHÚÛÜÙPRSX[˜YÙYX]ÚÝXœÝ]][ÛŠ™^X[KšYÈ\ÈHŒÍJNÃBˆYˆ
\ÝXœÝ]][ÛŠHÛÛ[YNÃBˆÝ]K˜ZTÝXœÝ]][ÛœÈÏÏH×NÃBˆÝ]K˜ZTÝXœÝ]][ÛœËœ\Ú
ÝXœÝ]][ÛŠNÃBˆÛÛœÝÝ]ÛÚ[™ÈH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
[Ý]ÛÚ[™ÈZ[˜ÛÛZ[™ÊHÛÛ[YNÃBˆÝ]Kœ^Y\”˜][™ÜÈÏÏHßNÃBˆÝ]Kœ^Y\”˜][™ÜÖÚ[˜ÛÛZ[™ËšYHHÝ]Kœ^Y\”˜][™ÜÖÚ[˜ÛÛZ[™ËšYHÏÈ‹ŒŽÃBˆÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÝX[KšYKXZK\ÝX‹IÝßKIÚ[˜ÛÛZ[™ËšYXZ[]NˆË\NˆœÝXœÝ]][Ûˆ‹ÛX’YˆX[KšY^Y\’Yˆ[˜ÛÛZ[™ËšY^Y\“˜[YNˆ[˜ÛÛZ[™Ë›˜[YK^Y\“Ù™’YˆÝ]ÛÚ[™ËšY\ØÜš\[ÛŽˆ	ÛÝ]ÛÚ[™Ë›˜[Y_H™\XÙYžH	Ú[˜ÛÛZ[™Ë›˜[Y_H0­È	ÜÝXœÝ]][Û‹œ™X\ÛÛ‹ÓÝÙ\Ø\ÙJ
_K˜JNÃBˆCBˆCBˆYˆ
\ÓX[˜YÙYX]ÚÛÛ\]JÝ]JJHÝ]K™]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKY[][YXZ[]NˆË\Nˆ™[][YH‹ÛX’Yˆ[\ØÜš\[ÛŽˆ‘[][YHˆJNÃBˆÛÜX]Ú]™[ÊÝ]K™]™[ÊNÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆÚÛÜÙPRT]ZXÚÓX]ÚÝXœÝ]][ÛœÊØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ËÝ\[™ÖNˆ^Y\–×K^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×OŠNˆRSX[˜YÙYX]ÚÝXœÝ]][Û–×HÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝXÝXÜÈHÛX‹˜ZUXÝXÜÈÏÈÜ™X]PRPÛX•XÝXÜÊÛX‹šYÛX‹œ™\]][ÛŠNÃBˆÛÛœÝX[˜YÙ\Xš[]HH
ÛX‹œÝY™ˆÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠOË˜Xš[]HÏÈLÃBˆÛÛœÝÝ[HHXÝXÜËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝÝ[P]šX]\ÈHRWÔÕSWÐU’P•UTÖÜÝ[WNÃBˆÛÛœÝÝ[T›Û\ÈHRWÔÕSWÔ“ÓTÖÜÝ[WNÃBˆÛÛœÝÛ”]ÚH™]ÈX\
Ý\[™ÖK›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆÛÛœÝ]˜Z[X›HH
^Y\œÐžPÛXË™Ù]
ÛX’Y
HÏÈØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX’Y
JK™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙHHMˆ	‰ˆ\^Y\‹œ™]\™YBˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HOOH
NÃBˆÛÛœÝÝXœÝ]][ÛœÎˆRSX[˜YÙYX]ÚÝXœÝ]][Û–×HH×NÃBˆÛÛœÝÝ]ÛÚ[™ÒYÈH™]ÈÙ]Ýš[™ÏŠ
NÃBˆÛÛœÝ[˜ÛÛZ[™ÒYÈH™]ÈÙ]Ýš[™ÏŠ
NÃBˆ›Üˆ
ÛÛœÝZ[]HÙˆÍKŒÍWH\ÈÛÛœÝ
HÃBˆYˆ
ÝXœÝ]][ÛœË›[™ÝHÊHœ™XZÎÃBˆÛÛœÝ\™Y™\ÜÈH
^Y\Žˆ^Y\ŠHOˆX]›X^

LH
^Y\‹˜ÛÛ™][ÛˆÏÈL
JHÈŽ
CBˆ
ÈX]›X^
NH
^Y\‹˜]šX]\ÏËœÝ[Z[˜HÏÈMJJHÈÍH
ÈZ[]HÈÃBˆÛÛœÝÝ]ÛÚ[™ÈHË‹‹›Û”]Ú˜[Y\Ê
WK™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆ	‰ˆ[Ý]ÛÚ[™ÒYËš\Ê^Y\‹šY
JCBˆ›X\

^Y\ŠHOˆ
È^Y\‹™YYˆ\™Y™\ÜÊ^Y\ŠHJJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›™YYHš\œÝ›™YYš\œÝœ^Y\‹šY›ØØ[PÛÛ\\™JÙXÛÛ™œ^Y\‹šY
JVÌNÃBˆYˆ
[Ý]ÛÚ[™ÊHÛÛ[YNÃBˆÛÛœÝX[˜YÙ\”™XYH
X[˜YÙ\Xš[]HHL
H
ˆŒÎÃBˆÛÛœÝšYÙÙ\ˆH
Z[]HOOHÍHÈKŒŽˆZ[]HOOHŒÈKˆˆKN
HHX[˜YÙ\”™XYÃBˆYˆ
Ý]ÛÚ[™Ë›™YYšYÙÙ\ŠHÛÛ[YNÃBˆÛÛœÝ]X[]HH
^Y\Žˆ^Y\ŠHOˆÃBˆÛÛœÝ]šX]\ÈH^Y\‹˜]šX]\ÎÃBˆÛÛœÝXÝXØ[]™\˜YÙHHÝ[P]šX]\Ëœ™YXÙJ
Ý[K]šX]JHOˆÝ[H
È
]šX]\ÏË–Ø]šX]WHÏÈL
K
HÈÝ[P]šX]\Ë›[™ÝÃBˆÛÛœÝ›ÛP›Û\ÈHÝ[T›Û\Ëš[˜ÛY\Ê^Y\‹œ›ÛHÏÈˆŠHÈŽ
ÈX[˜YÙ\Xš[]H
ˆŒLˆˆÃBˆ™]\›ˆ^Y\‹›Ý™\˜[
ÈÙ]^Y\ÛÛ™][Û“[ÙYšY\Š^Y\‹˜ÛÛ™][ÛˆÏÈL
CBˆ
È
^Y\‹›[Ü˜[HHŒ
H
ˆŒH
È
XÝXØ[]™\˜YÙHHL
H
ˆ
ŒÍH
ÈX[˜YÙ\Xš[]H
ˆŒJCBˆ
È›ÛP›Û\È
È

^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJHHMJH
ˆŒNÃBˆNÃBˆÛÛœÝØ[™Y]HH]˜Z[X›K™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÝ]ÛÚ[™Ëœ^Y\‹œÜÚ][ÛƒBˆ	‰ˆ[Û”]Úš\Ê^Y\‹šY
H	‰ˆZ[˜ÛÛZ[™ÒYËš\Ê^Y\‹šY
H	‰ˆ[Ý]ÛÚ[™ÒYËš\Ê^Y\‹šY
JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆ]X[]JÙXÛÛ™
HH]X[]Jš\œÝ
Hš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JVÌNÃBˆYˆ
XØ[™Y]H
]X[]JØ[™Y]JH]X[]JÝ]ÛÚ[™Ëœ^Y\ŠHH	‰ˆÝ]ÛÚ[™Ë›™YY‹ŠJHÛÛ[YNÃBˆÝXœÝ]][ÛœËœ\Ú
ÈÛX’YZ[]K^Y\“Ù™’YˆÝ]ÛÚ[™Ëœ^Y\‹šY^Y\“Û’YˆØ[™Y]KšY™X\ÛÛŽˆ‘œ™\ÚYÜÈˆJNÃBˆÝ]ÛÚ[™ÒYË˜Y
Ý]ÛÚ[™Ëœ^Y\‹šY
NÃBˆ[˜ÛÛZ[™ÒYË˜Y
Ø[™Y]KšY
NÃBˆÛ”]Ú™[]JÝ]ÛÚ[™Ëœ^Y\‹šY
NÃBˆÛ”]ÚœÙ]
Ø[™Y]KšYØ[™Y]JNÃBˆCBˆ™]\›ˆÝXœÝ]][ÛœÎÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÝXœÝ]][Û“X]ÚÝÙ\Ú[™ÙJÝ\[™ÖNˆ^Y\–×KÝXœÝ]][ÛœÎˆ™XYÛ›HX]Ú^TÝXœÝ]][Û–×K^Y\œÐžRYˆX\Ýš[™Ë^Y\‹˜]YÝYS][\Y\ˆHJHÃBˆYˆ
\Ý\[™ÖK›[™Ý\ÝXœÝ]][ÛœË›[™Ý
H™]\›ˆÃBˆÛÛœÝ^Y\”Ý™[™ÝH
^Y\Žˆ^Y\‹Z[]\Ô^YYˆ[X™\ŠHOˆÃBˆÛÛœÝ˜\ÙHH^Y\‹›Ý™\˜[
ÈÙ]^Y\ÛÛ™][Û“[ÙYšY\Š^Y\‹˜ÛÛ™][ÛˆÏÈL
CBˆ
È
^Y\‹›[Ü˜[HHŒ
H
ˆŒÍH
È

^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HHL
H
ˆŒNÃBˆËÈÝ[Z[˜H\ÈHX]Ú[Û™È]šX]Nˆ]\È]HY™™XÝ[ˆHÜ[š[™ÃBˆËÈÝYÙ\Ë[ˆ[˜Ü™X\Ú[™ÛHÙ\\˜]\ÈH\š[™ÈÝ\\ˆœ›ÛHœ™\ÚYÜËƒBˆ™]\›ˆ˜\ÙHH^Y\“X]Ú˜]YÝYT[˜[J^Y\‹Z[]\Ô^YY˜]YÝYS][\Y\ŠNÃBˆNÃBˆÛÛœÝ[YÜ˜]Y]™\˜YÙHH
Ú[™Ù\Îˆ™XYÛ›HX]Ú^TÝXœÝ]][Û–×JHOˆÃBˆÛÛœÝÛ”]ÚH™]ÈX\
Ý\[™ÖK›X\

^Y\ŠHOˆÜ^Y\‹šYÈ^Y\‹Z[]\Ô^YYˆWJJNÃBˆ]Z[]PÝ\œÛÜˆHÃBˆ]ÙZYÚYÝÙ\ˆHÃBˆÛÛœÝ[YÜ˜]U[[H
Z[]Nˆ[X™\ŠHOˆÃBˆÛÛœÝ[\ÙYHX]›X^
Z[]HHZ[]PÝ\œÛÜŠNÃBˆYˆ
Y[\ÙY[Û”]ÚœÚ^™JH™]\›ŽÃBˆÛÛœÝ^Y\œÈHË‹‹›Û”]Ú˜[Y\Ê
WNÃBˆÛÛœÝ]Ý\H^Y\œËœ™YXÙJ
Ý[K[žJHOˆÝ[H
È^Y\”Ý™[™Ý
[žKœ^Y\‹[žK›Z[]\Ô^YY
K
HÈ^Y\œË›[™ÝÃBˆÛÛœÝ][™H^Y\œËœ™YXÙJ
Ý[K[žJHOˆÝ[H
È^Y\”Ý™[™Ý
[žKœ^Y\‹[žK›Z[]\Ô^YY
È[\ÙY
K
HÈ^Y\œË›[™ÝÃBˆÙZYÚYÝÙ\ˆ
ÏH
]Ý\
È][™
H
ˆH
ˆ[\ÙYÃBˆ›Üˆ
ÛÛœÝ[žHÙˆ^Y\œÊH[žK›Z[]\Ô^YY
ÏH[\ÙYÃBˆZ[]PÝ\œÛÜˆHZ[]NÃBˆNÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆË‹‹˜Ú[™Ù\×KœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]JJHÃBˆÛÛœÝZ[]HHX]›X^
Z[]PÝ\œÛÜ‹X]›Z[ŠLÝXœÝ]][Û‹›Z[]JJNÃBˆ[YÜ˜]U[[
Z[]JNÃBˆÛÛœÝÝ]ÛÚ[™ÈHÛ”]Ú™Ù]
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÈH^Y\œÐžRY™Ù]
ÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
[Ý]ÛÚ[™ÈZ[˜ÛÛZ[™È[˜ÛÛZ[™Ë˜ÛX’YOOHÝ]ÛÚ[™Ëœ^Y\‹˜ÛX’Y
HÛÛ[YNÃBˆÛ”]Ú™[]JÝ]ÛÚ[™Ëœ^Y\‹šY
NÃBˆÛ”]ÚœÙ]
[˜ÛÛZ[™ËšYÈ^Y\Žˆ[˜ÛÛZ[™ËZ[]\Ô^YYˆJNÃBˆCBˆ[YÜ˜]U[[
L
NÃBˆ™]\›ˆÙZYÚYÝÙ\ˆÈLÃBˆNÃBˆ™]\›ˆ[YÜ˜]Y]™\˜YÙJÝXœÝ]][ÛœÊHH[YÜ˜]Y]™\˜YÙJ×JNÃBŸCBƒB™[˜Ý[ÛˆÚ[][]Qš^\™Q]Z[ÊØ\™Y\ŽˆØ\™Y\‹š^\™Nˆš^\™KÙYYˆ[X™\‹X[˜YÙ[Y[[ÎˆX]Ú^SX[˜YÙ[Y[[‹]™T™\Ý[ÎˆXÝ]™SX[˜YÙYX]Ú^Y\œÐžPÛXÎˆX\Ýš[™Ë^Y\–×O‹^Y\œÐžRYÎˆX\Ýš[™Ë^Y\‹[›™YRTÝXœÝ]][ÛœÏÎˆX\Ýš[™ËRSX[˜YÙYX]ÚÝXœÝ]][Û–×OŠHÃBˆÛÛœÝÛYHHÙ]ÛXŠØ\™Y\‹š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝ]Ø^HHÙ]ÛXŠØ\™Y\‹š^\™K˜]Ø^PÛX’Y
NÃBˆÛÛœÝÛYVHHš^\™VJØ\™Y\‹ÛYKšY^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ]Ø^VHHš^\™VJØ\™Y\‹]Ø^KšY^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ\Ù\’\Ô^Z[™ÈH\ÓX[˜YÙYÛXŠØ\™Y\‹š^\™KšÛYPÛX’Y
H\ÓX[˜YÙYÛXŠØ\™Y\‹š^\™K˜]Ø^PÛX’Y
NÃBˆÛÛœÝÝXœÝ]][ÛœÈH\Ù\’\Ô^Z[™ÈÈX[˜YÙ[Y[[ËœÝXœÝ]][ÛœÈÏÈ×Hˆ×NÃBˆÛÛœÝZTÝXœÝ]][ÛœÐžUX[HH™]ÈX\Ýš[™ËRSX[˜YÙYX]ÚÝXœÝ]][Û–×OŠ
NÃBˆÛÛœÝÝXœÝ]][ÛœÑ›Ü•X[HH
X[RYˆÝš[™ÊHOˆÃBˆYˆ
Z\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹X[RY
JH™]\›ˆÝXœÝ]][ÛœÎÃBˆYˆ
]™T™\Ý[
H™]\›ˆ
]™T™\Ý[˜ZTÝXœÝ]][ÛœÈÏÈ×JK™š[\Š
ÝXœÝ]][ÛŠHOˆÝXœÝ]][Û‹˜ÛX’YOOHX[RY
NÃBˆÛÛœÝ[›™YH[›™YRTÝXœÝ]][ÛœÏË™Ù]
X[RY
HÏÈZTÝXœÝ]][ÛœÐžUX[K™Ù]
X[RY
HÏÈ×NÃBˆZTÝXœÝ]][ÛœÐžUX[KœÙ]
X[RY[›™Y
NÃBˆ™]\›ˆ[›™YÃBˆNÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÙYY
NÃBˆÛÛœÝÛ‘šY[]H
Z[]Nˆ[X™\‹Nˆ^Y\–×KX[RYˆÝš[™ÊHOˆÃBˆÛÛœÝ\ÛZ\ÜÙYH™]ÈÙ]
]™T™\Ý[Ë™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHX[RY	‰ˆ]™[›Z[]HHZ[]H	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆ]™[œ^Y\’Y
HÏÈ×JNÃBˆÛÛœÝ^Y\œÈH™]ÈX\
K™š[\Š
^Y\ŠHOˆY\ÛZ\ÜÙYš\Ê^Y\‹šY
JK›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆÝXœÝ]][ÛœÑ›Ü•X[JX[RY
JHÃBˆYˆ
Z[]HÝXœÝ]][Û‹›Z[]JHÛÛ[YNÃBˆYˆ
\ÛZ\ÜÙYš\ÊÝXœÝ]][Û‹œ^Y\“Ù™’Y
JHÛÛ[YNÃBˆ^Y\œË™[]JÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆÛÛœÝÝXœÝ]]HH^Y\œÐžRYË™Ù]
ÝXœÝ]][Û‹œ^Y\“Û’Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
ÝXœÝ]]H	‰ˆY\ÛZ\ÜÙYš\ÊÝXœÝ]]KšY
JH^Y\œËœÙ]
ÝXœÝ]]KšYÝXœÝ]]JNÃBˆCBˆ™]\›ˆË‹‹œ^Y\œË˜[Y\Ê
WNÃBˆNÃBˆÛÛœÝÛØ[Ñ›Ü”ÚYHH
X[RYˆÝš[™ËÛØ[Îˆ[X™\ŠHOˆÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹X[RY
NÃBˆÛÛœÝHHX[RYOOHÛYKšYÈÛYVHˆ]Ø^VNÃBˆÛÛœÝ]™[ÎˆX]Ú]™[×HH×NÃBˆÛÛœÝÚYTÝXœÈHÝXœÝ]][ÛœÑ›Ü•X[JX[RY
NÃBˆÛÛœÝ\X\˜[˜Ù\ÈH™]ÈX\Ýš[™ËÈ^Y\Žˆ^Y\ŽÈZ[]\Îˆ[X™\ˆOŠ
NÃBˆÛÛœÝX]Ú\˜][ÛˆH]™T™\Ý[È]™T™\Ý[›Z[]HˆLÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆJH\X\˜[˜Ù\ËœÙ]
^Y\‹šYÈ^Y\‹Z[]\ÎˆX]Ú\˜][ÛˆJNÃBˆÛÛœÝ\ÛZ\ÜØ[Z[]\ÈH™]ÈX\

]™T™\Ý[Ë™]™[ÈÏÈ×JK™š[\Š
]™[
HOˆ]™[\HOOHœ™YXØ\™ˆ	‰ˆ]™[˜ÛX’YOOHX[RY	‰ˆ]™[œ^Y\’Y
K›X\

]™[
HOˆÙ]™[œ^Y\’YK]™[›Z[]WJJNÃBˆ›Üˆ
ÛÛœÝÜ^Y\’YZ[]WHÙˆ\ÛZ\ÜØ[Z[]\ÊHÃBˆÛÛœÝ\ÛZ\ÜÙYH\X\˜[˜Ù\Ë™Ù]
^Y\’Y
NÃBˆYˆ
\ÛZ\ÜÙY
H\ÛZ\ÜÙY›Z[]\ÈHX]›X^
X]›Z[Š\ÛZ\ÜÙY›Z[]\ËZ[]JJNÃBˆCBˆ›Üˆ
ÛÛœÝÝXœÝ]][ÛˆÙˆÚYTÝXœÊHÃBˆÛÛœÝÝ]ÛÚ[™ÈH\X\˜[˜Ù\Ë™Ù]
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
NÃBˆYˆ

\ÛZ\ÜØ[Z[]\Ë™Ù]
ÝXœÝ]][Û‹œ^Y\“Ù™’Y
HÏÈ[™š[š]JHHÝXœÝ]][Û‹›Z[]JHÛÛ[YNÃBˆÛÛœÝ[˜ÛÛZ[™ÈH^Y\œÐžRYË™Ù]
ÝXœÝ]][Û‹œ^Y\“Û’Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHÝXœÝ]][Û‹œ^Y\“Û’Y
NÃBˆYˆ
Ý]ÛÚ[™ÊHÝ]ÛÚ[™Ë›Z[]\ÈHÝXœÝ]][Û‹›Z[]NÃBˆYˆ
[˜ÛÛZ[™ÊH\X\˜[˜Ù\ËœÙ]
[˜ÛÛZ[™ËšYÈ^Y\Žˆ[˜ÛÛZ[™ËZ[]\ÎˆX]Ú\˜][ÛˆHÝXœÝ]][Û‹›Z[]HJNÃBˆÛÛœÝÝ]ÛÚ[™Ô^Y\ˆHÝ]ÛÚ[™ÏËœ^Y\ŽÃBˆÛÛœÝ™X\ÛÛˆHœ™X\ÛÛˆˆ[ˆÝXœÝ]][Ûˆ	‰ˆ\[ÙˆÝXœÝ]][Û‹œ™X\ÛÛˆOOHœÝš[™ÈˆÈ0­È	ÜÝXœÝ]][Û‹œ™X\ÛÛ‹ÓÝÙ\Ø\ÙJ
_XˆˆŽÃBˆYˆ
Ý]ÛÚ[™Ô^Y\ˆ	‰ˆ[˜ÛÛZ[™ÊH]™[Ëœ\Ú
ÃBˆYˆ	Ùš^\™KšYKIÝX[RYK\ÝX‹IÜÝXœÝ]][Û‹›Z[]_KIÚ[˜ÛÛZ[™ËšYXBˆZ[]NˆÝXœÝ]][Û‹›Z[]KBˆ\NˆœÝXœÝ]][Ûˆ‹BˆÛX’YˆX[RYBˆ^Y\’Yˆ[˜ÛÛZ[™ËšYBˆ^Y\“˜[YNˆ[˜ÛÛZ[™Ë›˜[YKBˆ^Y\“Ù™’YˆÝ]ÛÚ[™Ô^Y\‹šYBˆ\ØÜš\[ÛŽˆ	ÛÝ]ÛÚ[™Ô^Y\‹›˜[Y_H™\XÙYžH	Ú[˜ÛÛZ[™Ë›˜[Y_IÜ™X\ÛÛŸK˜BˆJNÃBˆCBˆ›Üˆ
ÛÛœÝÈ^Y\‹Z[]\ÈHÙˆ\X\˜[˜Ù\Ë˜[Y\Ê
JHÃBˆYˆ
Z[]\ÈH
HÛÛ[YNÃBˆÛÛœÝX[TÝ[HH\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹X[RY
HÈÛX‹˜ZUXÝXÜÏËœÝ[HÏÈÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆˆˆØ\™Y\‹œÝ[NÃBˆÛÛœÝ™\ÜÒ[[œÚ]HH\ÐRPÛÛ›ÛYÛXŠØ\™Y\‹X[RY
HÈÛX‹˜ZUXÝXÜÏËœ™\ÜÚ[™Ò[[œÚ]HÏÈMHˆØ\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈMNÃBˆÛÛœÝÝ[Z[˜HHX]›X^
X]›Z[ŠL^Y\‹˜]šX]\ÏËœÝ[Z[˜HÏÈMJJNÃBˆÛÛœÝX]ÚØYH
Z[]\ÈÈL
H
ˆ
Œ
È
X[TÝ[HOOH’YÚ™\ÜÈˆÈ™\ÜÒ[[œÚ]H
ˆŒHˆ
JH
ˆ
KŒHÝ[Z[˜H
ˆŒMŠNÃBˆ^Y\‹˜ÛÛ™][ÛˆHX]›X^
X]›Z[ŠL
^Y\‹˜ÛÛ™][ÛˆÏÈL
HHX]ÚØY
JNÃBˆ\]T^Y\”™XÛÜ™
^Y\‹ÛX‹šYÛX‹›˜[YKÛX‹˜ÛÝ[žKØ\™Y\‹œÙX\ÛÛ‹ÃBˆ\X\˜[˜Ù\ÎˆKBˆZ[]\ËBˆÛX[”ÚY]Îˆ
X[RYOOHÛYKšYÈš^\™K˜]Ø^QÛØ[Èˆš^\™KšÛYQÛØ[ÊHOOH	‰ˆ
^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆ^Y\‹œÜÚ][ÛˆOOH‘QˆŠHÈHˆBˆJNÃBˆCBˆ›Üˆ
][™^HÈ[™^ÛØ[ÎÈ[™^
ÏHJHÃBˆÛÛœÝZ[]HHH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJNÃBˆÛÛœÝÛ‘šY[HÛ‘šY[]
Z[]KKX[RY
NÃBˆÛÛœÝÙZYÚYHÛ‘šY[›X\

^Y\ŠHOˆ
È^Y\‹ÙZYÚˆ
^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈHˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈÈˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈKŒHˆŒLŠH
ˆ
ÍH
È^Y\‹›Ý™\˜[ÈL
HJJNÃBˆÛÛœÝÝ[HÙZYÚYœ™YXÙJ
Ý[K][JHOˆÝ[H
È][KÙZYÚ
NÃBˆ]˜]ÈH˜[™ÛJ
H
ˆÝ[ÃBˆ]ØÛÜ™\ˆHÙZYÚYÌOËœ^Y\ŽÃBˆ›Üˆ
ÛÛœÝ][HÙˆÙZYÚY
HÈ˜]ÈOH][KÙZYÚÈYˆ
˜]ÈH
HÈØÛÜ™\ˆH][Kœ^Y\ŽÈœ™XZÎÈHCBˆYˆ
\ØÛÜ™\ŠHÛÛ[YNÃBˆÛÛœÝ\ÜÚ\ÝÛÛHÛ‘šY[™š[\Š
^Y\ŠHOˆ^Y\‹šYOOHØÛÜ™\ˆKšY	‰ˆ^Y\‹œÜÚ][ÛˆOOH‘ÒÈŠNÃBˆÛÛœÝ\ÜÚ\Ý\ˆH\ÜÚ\ÝÛÛ›[™Ý	‰ˆ˜[™ÛJ
HÌˆÈ\ÜÚ\ÝÛÛÓX]™›ÛÜŠ˜[™ÛJ
H
ˆ\ÜÚ\ÝÛÛ›[™Ý
WHˆ[™Yš[™YÃBˆÜ™Y]^Y\”Ý]\ÝXÊØÛÜ™\‹™ÛØ[È‹ÛX‹šYÛX‹›˜[YKÛX‹˜ÛÝ[žKØ\™Y\‹œÙX\ÛÛŠNÃBˆYˆ
\ÜÚ\Ý\ŠHÜ™Y]^Y\”Ý]\ÝXÊ\ÜÚ\Ý\‹˜\ÜÚ\ÝÈ‹ÛX‹šYÛX‹›˜[YKÛX‹˜ÛÝ[žKØ\™Y\‹œÙX\ÛÛŠNÃBˆ]™[Ëœ\Ú
ÃBˆYˆ	Ùš^\™KšYKIÝX[RYKYÛØ[IÚ[™^
È_XBˆZ[]KBˆ\Nˆ™ÛØ[‹BˆÛX’YˆX[RYBˆ^Y\’YˆØÛÜ™\‹šYBˆ^Y\“˜[YNˆØÛÜ™\‹›˜[YKBˆ\ÜÚ\Ý^Y\’Yˆ\ÜÚ\Ý\ËšYBˆ\ÜÚ\Ý^Y\“˜[YNˆ\ÜÚ\Ý\Ë›˜[YKBˆˆX[RYOOHÛYKšYÈL
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ
Hˆˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ
KBˆNˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆLÊKBˆ\ØÜš\[ÛŽˆ\ÜÚ\Ý\ˆÈÛØ[H	ÜØÛÜ™\‹›˜[Y_Hš[š\Ú\ÈH[Ý™HÜ™X]YžH	Ø\ÜÚ\Ý\‹›˜[Y_K˜ˆÛØ[H	ÜØÛÜ™\‹›˜[Y_Hš[™ÈH™]˜BˆJNÃBˆCBˆYˆ
K›[™Ý	‰ˆ˜[™ÛJ
HÍÊHÃBˆÛÛœÝØ\™Z[]HH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÎJNÃBˆÛÛœÝØ\™Ø[™Y]\ÈHÛ‘šY[]
Ø\™Z[]KKX[RY
K™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOH‘Qˆˆ^Y\‹œÜÚ][ÛˆOOH“RQŠNÃBˆÛÛœÝ^Y\ˆHØ\™Ø[™Y]\ÖÓX]™›ÛÜŠ˜[™ÛJ
H
ˆØ\™Ø[™Y]\Ë›[™Ý
WNÃBˆYˆ
^Y\ŠH]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÝX[RYK^Y[ÝØZ[]NˆØ\™Z[]K\NˆžY[ÝËXØ\™‹ÛX’YˆX[RY^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKˆŒ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŒJKNˆN
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJK\ØÜš\[ÛŽˆY[ÝÈØ\™0­È	Ü^Y\‹›˜[Y_XJNÃBˆCBˆÛÛœÝÙ\ÛX[”ÚY]H
X[RYOOHÛYKšYÈš^\™K˜]Ø^QÛØ[Èˆš^\™KšÛYQÛØ[ÊHOOHÃBˆ›Üˆ
ÛÛœÝÈ^Y\‹Z[]\ÈHÙˆ\X\˜[˜Ù\Ë˜[Y\Ê
JHÃBˆYˆ
Z[]\ÈH
HÛÛ[YNÃBˆÛÛœÝÛØ[ÔØÛÜ™YH]™[Ë™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[œ^Y\’YOOH^Y\‹šY
K›[™ÝÃBˆÛÛœÝ\ÜÚ\ÝÓXYHH]™[Ë™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[˜\ÜÚ\Ý^Y\’YOOH^Y\‹šY
K›[™ÝÃBˆÛÛœÝÛX[”ÚY]HÙ\ÛX[”ÚY]	‰ˆ
^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆ^Y\‹œÜÚ][ÛˆOOH‘QˆŠHÈHˆÃBˆ^T^Y\“X]ÚÛÛ˜XÝ›Û\Ù\ÊØ\™Y\‹ÛX‹^Y\‹š^\™K™]KKÛØ[ÔØÛÜ™Y\ÜÚ\ÝÓXYKÛX[”ÚY]
NÃBˆCBˆ™]\›ˆ]™[ÎÃBˆNÃBƒBˆYˆ
]™T™\Ý[
HÃBˆËÈ™XÛÜ™^Y\ˆZ[]\È[™\X\˜[˜Ù\È›ÝYÚHØ[YH]\ÙYžHH]ZXÚË\Ú[HX]ÚBˆËÈ[ˆÜ™Y]ÛØ[Èœ›ÛHH^XÝ]™H[Y[[™H]›ÙXÙYHš[˜[ØÛÜ™KƒBˆÛØ[Ñ›Ü”ÚYJÛYKšY
NÃBˆÛØ[Ñ›Ü”ÚYJ]Ø^KšY
NÃBˆ›Üˆ
ÛÛœÝ]™[Ùˆ]™T™\Ý[™]™[ÊHÃBˆYˆ
]™[\HOOH™ÛØ[ˆY]™[œ^Y\’YY]™[˜ÛX’Y
HÛÛ[YNÃBˆÛÛœÝØÛÜ™\ˆH^Y\œÐžRYË™Ù]
]™[œ^Y\’Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH]™[œ^Y\’Y
NÃBˆÛÛœÝÛXˆHØ\™Y\‹˜ÛXœË™š[™

Ø[™Y]JHOˆØ[™Y]KšYOOH]™[˜ÛX’Y
NÃBˆYˆ
ØÛÜ™\ˆ	‰ˆÛXŠHÜ™Y]^Y\”Ý]\ÝXÊØÛÜ™\‹™ÛØ[È‹ÛX‹šYÛX‹›˜[YKÛX‹˜ÛÝ[žKØ\™Y\‹œÙX\ÛÛŠNÃBˆÛÛœÝ\ÜÚ\Ý\ˆH]™[˜\ÜÚ\Ý^Y\’YÈ^Y\œÐžRYË™Ù]
]™[˜\ÜÚ\Ý^Y\’Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH]™[˜\ÜÚ\Ý^Y\’Y
Hˆ[ÃBˆYˆ
\ÜÚ\Ý\ˆ	‰ˆÛXŠHÜ™Y]^Y\”Ý]\ÝXÊ\ÜÚ\Ý\‹˜\ÜÚ\ÝÈ‹ÛX‹šYÛX‹›˜[YKÛX‹˜ÛÝ[žKØ\™Y\‹œÙX\ÛÛŠNÃBˆCBˆ™]\›ˆÈ]™[ÎˆÝXÝ\™YÛÛ™J]™T™\Ý[™]™[ÊKÝ]ÎˆÝXÝ\™YÛÛ™J]™T™\Ý[œÝ]ÊHNÃBˆCBƒBˆÛÛœÝ]™[ÈHÃBˆ‹‹™ÛØ[Ñ›Ü”ÚYJÛYKšYš^\™KšÛYQÛØ[ÈÏÈ
KBˆ‹‹™ÛØ[Ñ›Ü”ÚYJ]Ø^KšYš^\™K˜]Ø^QÛØ[ÈÏÈ
KBˆ‹‹Š\Ù\’\Ô^Z[™È	‰ˆX[˜YÙ[Y[[ˆ	‰ˆX[˜YÙ[Y[[‹œÙXÛÛ™[‘\™XÝ]™HOOH˜[[˜ÙYˆÈÞÈYˆ	Ùš^\™KšYKIØØ\™Y\‹˜ÛX’YKY\™XÝ]™XZ[]NˆK\NˆXÝXØ[XÚ[™ÙHˆ\ÈÛÛœÝÛX’YˆØ\™Y\‹˜ÛX’Y\ØÜš\[ÛŽˆ[‹][YH[œÝXÝ[Ûˆ0­È	ÛX[˜YÙ[Y[[‹œÙXÛÛ™[‘\™XÝ]™_K˜WHˆ×JKBˆÈYˆ	Ùš^\™KšYKZ[‹][YXZ[]NˆK\Nˆš[‹][YHˆ\ÈÛÛœÝÛX’Yˆ[\ØÜš\[ÛŽˆ’[‹][YHˆKBˆÈYˆ	Ùš^\™KšYKY[][YXZ[]NˆL\Nˆ™[][YHˆ\ÈÛÛœÝÛX’Yˆ[\ØÜš\[ÛŽˆ‘[][YHˆKBˆKœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆYˆ
š\œÝ›Z[]HOOHÙXÛÛ™›Z[]JH™]\›ˆš\œÝ›Z[]HHÙXÛÛ™›Z[]NÃBˆÛÛœÝš[Üš]HH
\NˆX]Ú]™[\JHOˆ\HOOH™ÛØ[ˆ\HOOHžY[ÝËXØ\™ˆ\HOOHœ™YXØ\™ˆ\HOOHš[š\žHˆÈˆ\HOOHš[‹][YHˆÈHˆ\HOOHXÝXØ[XÚ[™ÙHˆÈˆˆ\HOOHœÝXœÝ]][ÛˆˆÈÈˆÃBˆ™]\›ˆš[Üš]Jš\œÝ\JHHš[Üš]JÙXÛÛ™\JNÃBˆJNÃBˆÛÛœÝÙ]YXÙQY™™XÝÈH™]ÈX\
ÚÛYK]Ø^WK›X\

ÛXŠHOˆØÛX‹šYÙ]Ù]YXÙSX]ÚY™™XÝÊØ\™Y\‹ÛX‹šY^Y\œÐžPÛX‹^Y\œÐžRY
WJJNÃBˆÛÛœÝÛYTÙ]YXÙPY\ÝY[HÙ]YXÙQY™™XÝË™Ù]
ÛYKšY
HK˜]XÚÚ[™ÖÈHÙ]YXÙQY™™XÝË™Ù]
]Ø^KšY
HK™Y™[™[™ÖÎÃBˆÛÛœÝ]Ø^TÙ]YXÙPY\ÝY[HÙ]YXÙQY™™XÝË™Ù]
]Ø^KšY
HK˜]XÚÚ[™ÖÈHÙ]YXÙQY™™XÝË™Ù]
ÛYKšY
HK™Y™[™[™ÖÎÃBˆÛÛœÝÝ][™HH
ÛØ[Îˆ[X™\‹ÐY\ÝY[ˆ[X™\ŠNˆX]ÚX[TÝ]ÈOˆÃBˆÛÛœÝÚÝÈHÛØ[È
ÈÈ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJNÃBˆÛÛœÝÚÝÓÛ•\™Ù]HX]›Z[ŠÚÝËÛØ[È
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJJNÃBˆÛÛœÝ^XÝYÛØ[ÈHX]œ›Ý[™
X]›X^
ŒL‹ÛØ[È
ˆÌˆ
ÈÚÝÓÛ•\™Ù]
ˆŒN
È˜[™ÛJ
H
ˆˆ
ÈÐY\ÝY[
H
ˆL
HÈLÃBˆ™]\›ˆÈÚÝËÚÝÓÛ•\™Ù]ÜÜÙ\ÜÚ[ÛŽˆÛÜ›™\œÎˆˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJK^XÝYÛØ[ÈNÃBˆNÃBˆÛÛœÝÛYTÝ]ÈHÝ][™Jš^\™KšÛYQÛØ[ÈÏÈÛYTÙ]YXÙPY\ÝY[
NÃBˆÛÛœÝ]Ø^TÝ]ÈHÝ][™Jš^\™K˜]Ø^QÛØ[ÈÏÈ]Ø^TÙ]YXÙPY\ÝY[
NÃBˆÛYTÝ]ËœÜÜÙ\ÜÚ[ÛˆHX]›X^
ÍX]›Z[Š‹
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆLÊJJNÃBˆ]Ø^TÝ]ËœÜÜÙ\ÜÚ[ÛˆHLHÛYTÝ]ËœÜÜÙ\ÜÚ[ÛŽÃBˆ™]\›ˆÈ]™[ËÝ]ÎˆÈÛYNˆÛYTÝ]Ë]Ø^Nˆ]Ø^TÝ]ÈHNÃBŸCBƒB™^Ü[˜Ý[Ûˆ\Ý[X]TÝY][PÛÛ[Y\˜ÚX[[˜ÛÛYJÝY][NˆÝY][K™\]][ÛŽˆ[X™\ŠHÃBˆÛÛœÝ[ˆH›Ü›X[^™Q˜XÚ[]T[ŠÝY][K™˜XÚ[]T[ŠNÃBˆÛÛœÝœ›ÛYÙVZY[HÈ“›Û™HŽˆÛXˆÝ\\œÝÜ™HŽˆÎ™\Ý]\˜[ˆWÍŒ”Ý\Ü\œÈ˜\ˆŽˆ×ÍÌÛXˆ]\Ù][HŽˆ—ÍŒNÃBˆÛÛœÝÝ[™œ›ÛYÙR[˜ÛÛYHHØš™XÝ˜[Y\ÊÝY][KœÝ[™œ›ÛYÙ\ÈÏÈßJKœ™YXÙJ
Ý[Kœ›ÛYÙJHOˆÝ[H
Èœ›ÛYÙVZY[Ùœ›ÛYÙWK
NÃBˆÛÛœÝ˜\ÙHH
ÝY][K˜Ø\”\šÓ]™[ÏÈ[X™\ŠÝY][K˜Ø\”\šÊJH
ˆL
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹˜Ø\”\šÊCBˆ
È
ÝY][KœÝ\\œÝÜ™S]™[ÏÈ[X™\ŠÝY][KœÝ\\œÝÜ™JJH
ˆ
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹œÝ\\œÝÜ™JCBˆ
È
ÝY][Kœ™\Ý]\˜[]™[ÏÈ[X™\ŠÝY][Kœ™\Ý]\˜[
JH
ˆLŒ
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹œ™\Ý]\˜[
CBˆ
È
ÝY][KšÝ[]™[ÏÈ[X™\ŠÝY][KšÝ[
JH
ˆN
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹šÝ[
CBˆ
È
ÝY][K™˜[–›Û™S]™[ÏÈ
H
ˆL
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹™˜[–›Û™JCBˆ
È
ÝY][K›]\Ù][S]™[ÏÈ
H
ˆL
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹›]\Ù][JCBˆ
È
ÝY][K˜[œÜÜX“]™[ÏÈ
H
ˆŒ
ˆ˜XÚ[]T™]™[YQ˜XÝÜŠ[‹˜[œÜÜXŠCBˆ
ÈÝ[™œ›ÛYÙR[˜ÛÛYCBˆ
È
ÝY][K›Y›Ø\™Ó]™[ÏÈ
H
ˆL
ÈÝY][K˜›Þ\È
ˆ
ÍL
È™\]][Ûˆ
ˆKŒŠNÃBˆ™]\›ˆX]œ›Ý[™
˜\ÙH
ˆ
H
È™\]][ÛˆÈL
JNÃBŸCBƒB™^Ü\HÛX‘š[˜[˜ÚX[›Ü™XØ\ÝYX\ˆHÃBˆYX\Žˆ[X™\ŽÃBˆ[˜ÛÛYNˆ[X™\ŽÃBˆ^[™]\™Nˆ[X™\ŽÃBˆ™]ˆ[X™\ŽÃBˆÛÜÚ[™Ð˜[[˜ÙNˆ[X™\ŽÃBˆÛÜÚ[™ÑXˆ[X™\ŽÃBŸNÃBƒB™[˜Ý[ÛˆÙYZÛSX[˜YÙ[Y[^\›Û
Ø\™Y\ŽˆØ\™Y\‹ÛXŽˆÛXŠHÃBˆÛÛœÝÛÛ˜XÝHXØ\™Y\‹[™[\ÞYY	‰ˆØ\™Y\‹›X[˜YÙ\ÛÛ˜XÝË˜ÛX’YOOHÛX‹šYÈØ\™Y\‹›X[˜YÙ\ÛÛ˜XÝˆ[ÃBˆÛÛœÝÝY™ˆH
ÛX‹œÝY™ˆÏÈ×JK™š[\Š
\œÛÛŠHOˆXÛÛ˜XÝ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠNÃBˆ™]\›ˆË‹‹œÝY™‹‹‹ŠÛX‹˜›Ø\™ÏÈ×JWKœ™YXÙJ
Ý[K\œÛÛŠHOˆÝ[H
È\œÛÛ‹ØYÙK
H
È
ÛÛ˜XÝËÙYZÛUØYÙHÏÈ
NÃBŸCBƒB‹ÊŠƒBˆ
ˆ[‹^YX\ˆ[›š[™È\Ý[X]H\Ú[™ÈHØ[YHØ]KÜÛœÛÜ‹ÝY][H\ÙY\Bˆ
ˆ^\›Û[™X™\^[Y[[\È\ÈX]Ú^Hš[˜[˜ÙKˆ]\ÜÝ[Y\ÈHÛXƒBˆ
ˆÙY\È]ÈÝ\œ™[XYÝYHXÙKÜ]XY˜XÚ[]Y\È[™ÜÛœÛÜˆ˜[YNÈ˜[œÙ™\ƒBˆ
ˆ\Ú[™\ÜÈ[™™]È›Üœ›ÝÚ[™È\™H^ÛYYƒBˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]ÛX‘š[˜[˜ÚX[›Ü™XØ\Ý
Ø\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’YÜš^›ÛˆHL
NˆÛX‘š[˜[˜ÚX[›Ü™XØ\ÝYX\–×HÃBˆÛÛœÝÛXˆHØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOHÛX’Y
HÏÈÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝXYÝYHHXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
NÃBˆÛÛœÝX]Ú\ÈHXYÝYKœ›Ý[™ÎÃBˆÛÛœÝÛYSX]Ú\ÈHX]™›ÛÜŠX]Ú\ÈÈŠNÃBˆÛÛœÝX›HHÙ]X›JØ\™Y\‹ÛX‹›XYÝYRY
NÃBˆÛÛœÝÜÚ][ÛˆHX]›X^
KX›K™š[™[™^

›ÝÊHOˆ›ÝË˜ÛX’YOOHÛX‹šY
H
ÈJNÃBˆÛÛœÝXÛÛ›Û^HHXYÝYQXÛÛ›Û^JXYÝYKY\ŠNÃBˆÛÛœÝ™\]][Û”ØØ[HHX]›X^
Ì‹X]›Z[ŠKŒÎN
ÈÛX‹œ™\]][ÛˆÈLJJNÃBˆÛÛœÝY\š]Ú\™HH
XYÝYK˜ÛXœÈHÜÚ][ÛŠHÈX]›X^
KXYÝYK˜ÛXœÈHJNÃBˆÛÛœÝœ›ØYØ\ÝHX]œ›Ý[™

XÛÛ›Û^K˜[›X[œ›ØYØ\Ý
ÈXÛÛ›Û^K˜[›X[Y\š]
ˆY\š]Ú\™JH
ˆ™\]][Û”ØØ[JNÃBˆÛÛœÝÜÛœÛÜœÚ\H
ÛX‹œÜÛœÛÜÛÛ˜XÝÈÏÈ×JK™š[\Š
ÛÛ˜XÝ
HOˆÛÛ˜XÝžYX\œÔ™[XZ[š[™Èˆ
Kœ™YXÙJ
Ý[KÛÛ˜XÝ
HOˆÝ[H
ÈÛÛ˜XÝ˜[›X[
HÛX‹œÜÛœÛÜ[›X[ÃBˆÛÛœÝØ]Q\Ý[X]HH\Ý[X]SX]Ú^QØ]JÛXŠNÃBˆÛÛœÝØ]HHØ]Q\Ý[X]K™Ø]H
ˆÛYSX]Ú\ÎÃBˆÛÛœÝÛÛ[Y\˜ÚX[H\Ý[X]TÝY][PÛÛ[Y\˜ÚX[[˜ÛÛYJÛX‹œÝY][KÛX‹œ™\]][ÛŠH
ˆÛYSX]Ú\ÎÃBˆÛÛœÝXÝ]™SØ[œÈH
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[\Š
Ø[ŠHOˆØ[‹œÝ]\ÈOOHXÝ]™Hˆ	‰ˆ
Ø[‹œ\™[ÛX’YOOHÛX‹šYØ[‹›Ø[ÛX’YOOHÛX‹šY
JNÃBˆÛÛœÝ[˜ÛÛZ[™ÓØ[’YÈH™]ÈÙ]
XÝ]™SØ[œË™š[\Š
Ø[ŠHOˆØ[‹›Ø[ÛX’YOOHÛX‹šY
K›X\

Ø[ŠHOˆØ[‹œ^Y\’Y
JNÃBˆÛÛœÝ^Y\•ØYÙ\ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆZ[˜ÛÛZ[™ÓØ[’YËš\Ê^Y\‹šY
JKœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
NÃBˆÛÛœÝØ[•ØYÙ\ÈHXÝ]™SØ[œËœ™YXÙJ
Ý[KØ[ŠHOˆÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOHØ[‹œ^Y\’Y
NÃBˆYˆ
\^Y\ŠH™]\›ˆÝ[NÃBˆÛÛœÝÚ\™HHØ[‹ØYÙPÛÛšX][Û”\˜Ù[ÈLÃBˆ™]\›ˆÝ[H
È^Y\‹ØYÙH
ˆ
Ø[‹›Ø[ÛX’YOOHÛX‹šYÈÚ\™HˆHHÚ\™JNÃBˆK
NÃBˆÛÛœÝÝY™•ØYÙ\ÈHÙYZÛSX[˜YÙ[Y[^\›Û
Ø\™Y\‹ÛXŠNÃBˆÛÛœÝ[›X[^\›ÛH
^Y\•ØYÙ\È
ÈØ[•ØYÙ\È
ÈÝY™•ØYÙ\ÊH
ˆX]Ú\ÎÃBˆÛÛœÝÛÛ˜XÝY^Y\œÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜ÛÛ˜XÝ\›\ÏË˜ÛX’YOOHÛX‹šY
NÃBˆÛÛœÝÈHÛX‹œÝY][NÃBˆÛÛœÝ\ÙY\\’ÛYSX]ÚHX]œ›Ý[™

Bˆ
Ë™Ü›Ý[™ÚÙY\[™Ó]™[ÏÈ
H
ˆMŒ
È
ËœÙXÝ\š]S]™[ÏÈ
H
ˆLŒBˆ
È
Ë˜[œÜÜX“]™[ÏÈ
H
ˆL
È
Ë˜Ø\”\šÓ]™[ÏÈ[X™\ŠË˜Ø\”\šÊJH
ˆÌBˆ
ÈËœ]Ú]X[]H
ˆÌBˆ
H
ˆ
Ë[™\™›ÛÜ’X][™ÈÈKŒNˆJJNÃBˆÛÛœÝ[›X[\ÙY\H\ÙY\\’ÛYSX]Ú
ˆÛYSX]Ú\ÎÃBˆÛÛœÝÝ\[™ÖYX\ˆH[X™\ŠÙ]Ø[[™\‘]JØ\™Y\ŠKœÛXÙJ
JH
Œˆ
ÈØ\™Y\‹œÙX\ÛÛˆHJNÃBˆÛÛœÝYX\œÈHX]›X^
KX]›Z[ŠLX]™›ÛÜŠÜš^›ÛŠJJNÃBˆ]˜[[˜ÙHHÛX‹˜˜[[˜ÙNÃBˆ]XHÛX‹™XÃBˆÛÛœÝØÚY[Y˜[œÙ™\Ø\Ú™]ÙY[ˆH
ÛX’YˆÝš[™ËYX\”Ý\ˆÝš[™ËYX\‘[™ˆÝš[™ËÚYNˆ˜^Y\ˆˆœÙ[\ˆŠHOˆ
Ø\™Y\‹˜[œÙ™\’[œÝ[Y[ÈÏÈ×JCBˆ™š[\Š
[ŠHOˆ
ÚYHOOH˜^Y\ˆˆÈ[‹˜^Y\ÛX’Yˆ[‹œÙ[\ÛX’Y
HOOHÛX’Y
CBˆœ™YXÙJ
Ý[K[ŠHOˆÃBˆ]YQ]HH[‹›™^YQ]NÃBˆ]™[XZ[š[™ÈH[‹š[œÝ[Y[Ô™[XZ[š[™ÎÃBˆ]^[Y[ÈHÃBˆÚ[H
™[XZ[š[™Èˆ	‰ˆYQ]HHYX\‘[™
HÃBˆYˆ
YQ]HHYX\”Ý\
H^[Y[È
ÏH™[XZ[š[™ÈOOHHÈ[‹™š[˜[[œÝ[Y[[[Ý[ˆ[‹š[œÝ[Y[[[Ý[ÃBˆ™[XZ[š[™ÈOHNÃBˆYQ]HHYØ[[™\‘^\ÊYQ]KÌ
NÃBˆCBˆ™]\›ˆÝ[H
È^[Y[ÎÃBˆK
NÃBˆ™]\›ˆ\œ˜^K™œ›ÛJÈ[™ÝˆYX\œÈK
Ë[™^
HOˆÃBˆÛÛœÝ[™›][ÛˆHX]œÝÊKŒ‹[™^
NÃBˆÛÛœÝØYÙR[™›][ÛˆHX]œÝÊKŒË[™^
NÃBˆÛÛœÝYX\”Ý\H[™^OOHÈÙ]Ø[[™\‘]JØ\™Y\ŠHˆ	ÜÝ\[™ÖYX\ˆ
È[™^KLKLXÃBˆÛÛœÝYX\‘[™H	ÜÝ\[™ÖYX\ˆ
È[™^KLL‹LÌXÃBˆÛÛœÝØÚY[Y˜[œÙ™\’[˜ÛÛYHHØÚY[Y˜[œÙ™\Ø\Ú™]ÙY[ŠÛX‹šYYX\”Ý\YX\‘[™œÙ[\ˆŠNÃBˆÛÛœÝ[˜ÛÛYHHX]œ›Ý[™

œ›ØYØ\Ý
ÈÜÛœÛÜœÚ\
ÈØ]H
ÈÛÛ[Y\˜ÚX[
H
ˆ[™›][ÛŠH
ÈØÚY[Y˜[œÙ™\’[˜ÛÛYNÃBˆ]™\^[Y[HÃBˆ›Üˆ
]X]ÚHÈX]ÚX]Ú\È	‰ˆXˆÈX]Ú
ÏHJHÃBˆÛÛœÝ^[Y[HX]›Z[ŠXX]œ›Ý[™
XÈ
JNÃBˆ™\^[Y[
ÏH^[Y[ÃBˆXOH^[Y[ÃBˆCBˆÛÛœÝØÚY[Y˜[œÙ™\œÈHØÚY[Y˜[œÙ™\Ø\Ú™]ÙY[ŠÛX‹šYYX\”Ý\YX\‘[™˜^Y\ˆŠNÃBˆÛÛœÝÛÛ˜XÝÛÛ[Z]Y[ÈHÛÛ˜XÝY^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÃBˆÛÛœÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÈNÃBˆYˆ
[™^H^Y\‹˜ÛÛ˜XÝYX\œÊH™]\›ˆÝ[NÃBˆÛÛœÝ^XÝY\X\˜[˜ÙTÚ\™HH
È›ÜÜXÝˆŒ‹›Ý][ÛŽˆ‹‘š\œÝX[HŽˆ[\Ü[ˆÎÝ\ŽˆŽHH\ÈÛÛœÝ
VÜ^Y\‹˜ÛÛ˜XÝ›ÛHÏÈ”›Ý][Ûˆ—HÏÈŽÃBˆÛÛœÝ^XÝY\X\˜[˜Ù\ÈHX]Ú\È
ˆ^XÝY\X\˜[˜ÙTÚ\™NÃBˆÛÛœÝ^XÝYÛØ[Ô\\X\˜[˜ÙHH^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈˆˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒMˆˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒHˆŒLŽÃBˆÛÛœÝ^XÝY\ÜÚ\ÝÔ\\X\˜[˜ÙHH^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒŒˆˆ^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈŒNˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒÈˆŒMNÃBˆÛÛœÝ^XÝYÛX[”ÚY]Ô\\X\˜[˜ÙHH^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆÈŒŽˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒŒˆˆÃBˆÛÛœÝX]Ú›Û\Ñ\Ý[X]HH^XÝY\X\˜[˜Ù\È
ˆ
Bˆ\›\Ë˜\X\˜[˜ÙP›Û\È
È^XÝYÛØ[Ô\\X\˜[˜ÙH
ˆ\›\Ë™ÛØ[›Û\ÃBˆ
È^XÝY\ÜÚ\ÝÔ\\X\˜[˜ÙH
ˆ\›\Ë˜\ÜÚ\Ý›Û\È
È^XÝYÛX[”ÚY]Ô\\X\˜[˜ÙH
ˆ\›\Ë˜ÛX[”ÚY]›Û\ÃBˆ
NÃBˆÛÛœÝÞX[T^[Y[H\›\Ë›ÞX[TZY›ÝYÚÙX\ÛÛˆØ\™Y\‹œÙX\ÛÛˆ
È[™^È\›\Ë›ÞX[P›Û\ÈˆÃBˆ™]\›ˆÝ[H
ÈX]Ú›Û\Ñ\Ý[X]H
ÈÞX[T^[Y[ÃBˆK
NÃBˆÛÛœÝ^XÚ]ØYÙTš\ÙPY\ÝY[HÛÛ˜XÝY^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÃBˆÛÛœÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÈNÃBˆYˆ
[™^H[™^H^Y\‹˜ÛÛ˜XÝYX\œÈ\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[H
H™]\›ˆÝ[NÃBˆÛÛœÝYX\œÕÚ]š\ÙHHX]›Z[Š[™^X]›X^
^Y\‹˜ÛÛ˜XÝYX\œÈHJJNÃBˆ™]\›ˆÝ[H
È^Y\‹ØYÙH
ˆX]Ú\È
ˆ
X]œÝÊH
È\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[ÈLYX\œÕÚ]š\ÙJHHØYÙR[™›][ÛŠNÃBˆK
NÃBˆÛÛœÝ^[™]\™HHX]œ›Ý[™

[›X[^\›Û
ˆØYÙR[™›][ÛŠH
È^XÚ]ØYÙTš\ÙPY\ÝY[
ÈÛÛ˜XÝÛÛ[Z]Y[È
È
[›X[\ÙY\
ˆ[™›][ÛŠH
È™\^[Y[
ÈØÚY[Y˜[œÙ™\œÊNÃBˆÛÛœÝ™]H[˜ÛÛYHH^[™]\™NÃBˆ˜[[˜ÙH
ÏH™]ÃBˆ™]\›ˆÈYX\ŽˆÝ\[™ÖYX\ˆ
È[™^[˜ÛÛYK^[™]\™K™]ÛÜÚ[™Ð˜[[˜ÙNˆ˜[[˜ÙKÛÜÚ[™ÑXˆXNÃBˆJNÃBŸCBƒB™^Ü\HÜ]XYÝXØÙ\ÜÚ[Û”ØÙ[˜\š[ÈHYÜ™YY\›\ÈˆŒÉH[›X[Ü›ÝÝŽÃB™^Ü\HÜ]XYÝXØÙ\ÜÚ[Û”ÙX\ÛÛˆHÃBˆÙX\ÛÛŽˆ[X™\ŽÃBˆYX\Žˆ[X™\ŽÃBˆÙ[š[Ü”Ü]XYˆ[X™\ŽÃBˆXØY[^P\œš]˜[ÎˆÈ^Y\’YˆÝš[™ÎÈYÙNˆ[X™\ŽÈÜÚ][ÛŽˆÜÚ][ÛŽÈÝ™\˜[ˆ[X™\ŽÈÝ[X[ˆ[X™\ˆV×NÃBˆ^\š[™ÐÛÛ˜XÝÎˆÈ^Y\’YˆÝš[™ÎÈYÙNˆ[X™\ŽÈÜÚ][ÛŽˆÜÚ][ÛŽÈÝ™\˜[ˆ[X™\ˆV×NÃBˆYÙZ[™ÐÛÜ™NˆÈ^Y\’YˆÝš[™ÎÈYÙNˆ[X™\ŽÈÜÚ][ÛŽˆÜÚ][ÛŽÈÝ™\˜[ˆ[X™\ŽÈÛÛ˜XÝYX\œÔ™[XZ[š[™Îˆ[X™\ˆV×NÃBˆÙYZÛUØYÙ\Îˆ[X™\ŽÃBˆ[›X[ØYÙ\Îˆ[X™\ŽÃBˆ^XÝYX]Ú›Û\Ù\Îˆ[X™\ŽÃBˆÞX[T^[Y[Îˆ[X™\ŽÃBˆ˜[œÙ™\’[œÝ[Y[Îˆ[X™\ŽÃBˆÛ›ÝÛÛÛ[Z]Y[Îˆ[X™\ŽÃBŸNÃBƒB‹ÊŠƒBˆ
ˆš]™K\ÙX\ÛÛˆÜ]XY\[›š[™ÈšY]Ëˆ]›Ü™XØ\ÝÈÛ›HXÝ]™H^Y\ˆÛÛ˜XÝÃBˆ
ˆ[™[™XYKXYÜ™YY˜[œÙ™\ˆØÚY[\ÎÈXØY[^H˜][™ÜÈ[™™[™]Ø[È\™H›ÝBˆ
ˆ[™[Yˆ]\™HØYÙ\È\ÙHXXÚÚYÛ™Yš\ÙHÚ[HHÛÛ˜XÝ\ÈXÝ]™KÜƒBˆ
ˆHÙ[XÝX›H›]ÉH[›š[™È\ÜÝ[\[Û‹ƒBˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]Ü]XYÝXØÙ\ÜÚ[Û”[ŠØ\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’YÜš^›ÛˆHKØÙ[˜\š[ÎˆÜ]XYÝXØÙ\ÜÚ[Û”ØÙ[˜\š[ÈHYÜ™YY\›\ÈŠNˆÜ]XYÝXØÙ\ÜÚ[Û”ÙX\ÛÛ–×HÃBˆÛÛœÝÛXˆHØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOHÛX’Y
HÏÈÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝYX\œÈHX]›X^
KX]›Z[ŠKX]™›ÛÜŠÜš^›ÛŠJJNÃBˆÛÛœÝ›ÜÝ\ˆHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ\^Y\‹œ™]\™Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÓØ[œÈH
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[\Š
Ø[ŠHOˆØ[‹œÝ]\ÈOOHXÝ]™Hˆ	‰ˆØ[‹›Ø[ÛX’YOOHÛX‹šY
NÃBˆÛÛœÝ˜[œÙ™\”[œÈH
Ø\™Y\‹˜[œÙ™\’[œÝ[Y[ÈÏÈ×JK™š[\Š
[ŠHOˆ[‹˜^Y\ÛX’YOOHÛX‹šY	‰ˆ[‹š[œÝ[Y[Ô™[XZ[š[™Èˆ
NÃBˆ™]\›ˆ\œ˜^K™œ›ÛJÈ[™ÝˆYX\œÈK
ËÙ™œÙ]
HOˆÃBˆÛÛœÝÙX\ÛÛˆHØ\™Y\‹œÙX\ÛÛˆ
ÈÙ™œÙ]ÃBˆÛÛœÝÝ\YX\ˆHŒˆ
ÈÙX\ÛÛˆHNÃBˆÛÛœÝÙX\ÛÛ”Ý\H	ÜÝ\YX\ŸKLËLXÃBˆÛÛœÝÙX\ÛÛ‘[™H	ÜÝ\YX\ˆ
È_KL‹LÌÃBˆÛÛœÝÛÛ˜XÝY^Y\œÈH›ÜÝ\‹™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛÛ˜XÝYX\œÈˆÙ™œÙ]
NÃBˆÛÛœÝÙYZÛUØYÙ\ÈHÛÛ˜XÝY^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÃBˆÛÛœÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÏË˜ÛX’YOOHÛX‹šYÈ^Y\‹˜ÛÛ˜XÝ\›\Èˆ[ÃBˆÛÛœÝ][\Y\ˆHØÙ[˜\š[ÈOOHŒÉH[›X[Ü›ÝÝƒBˆÈX]œÝÊKŒËÙ™œÙ]
CBˆˆ\›\ÃBˆÈX]œÝÊH
È\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[ÈLX]›Z[ŠÙ™œÙ]X]›X^
^Y\‹˜ÛÛ˜XÝYX\œÈHJJJCBˆˆX]œÝÊKŒËÙ™œÙ]
NÃBˆÛÛœÝØ[ˆHÙ™œÙ]OOHÈ
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[™

][JHOˆ][Kœ^Y\’YOOH^Y\‹šY	‰ˆ][KœÝ]\ÈOOHXÝ]™HŠHˆ[™Yš[™YÃBˆÛÛœÝÚ\™HHØ[Ëœ\™[ÛX’YOOHÛX‹šYÈ
LHØ[‹ØYÙPÛÛšX][Û”\˜Ù[
HÈLˆNÃBˆ™]\›ˆÝ[H
È^Y\‹ØYÙH
ˆ][\Y\ˆ
ˆÚ\™NÃBˆK
H
È
Ù™œÙ]OOHÈ[˜ÛÛZ[™ÓØ[œËœ™YXÙJ
Ý[KØ[ŠHOˆÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOHØ[‹œ^Y\’Y
NÃBˆ™]\›ˆÝ[H
È
^Y\Ë˜ÛÛ˜XÝYX\œÈÈ^Y\‹ØYÙH
ˆØ[‹ØYÙPÛÛšX][Û”\˜Ù[ÈLˆ
NÃBˆK
Hˆ
NÃBˆÛÛœÝ^XÝY\X\˜[˜Ù\ÔÚ\™HH
^Y\Žˆ^Y\ŠHOˆ
È›ÜÜXÝˆŒ‹›Ý][ÛŽˆ‹‘š\œÝX[HŽˆ[\Ü[ˆÎÝ\ŽˆŽHH\ÈÛÛœÝ
VÜ^Y\‹˜ÛÛ˜XÝ›ÛHÏÈ”›Ý][Ûˆ—HÏÈŽÃBˆÛÛœÝXÝ]™U\›\ÈHÛÛ˜XÝY^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛÛ˜XÝ\›\ÏË˜ÛX’YOOHÛX‹šY
NÃBˆÛÛœÝ^XÝYX]Ú›Û\Ù\ÈHXÝ]™U\›\Ëœ™YXÙJ
Ý[K^Y\ŠHOˆÃBˆÛÛœÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÈNÃBˆÛÛœÝ\X\˜[˜Ù\ÈHXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
Kœ›Ý[™È
ˆ^XÝY\X\˜[˜Ù\ÔÚ\™J^Y\ŠNÃBˆÛÛœÝÛØ[˜]HH^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈˆˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒMˆˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒHˆŒLŽÃBˆÛÛœÝ\ÜÚ\Ý˜]HH^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒŒˆˆ^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈŒNˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒÈˆŒMNÃBˆÛÛœÝÛX[”ÚY]˜]HH^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆÈŒŽˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈŒŒˆˆÃBˆ™]\›ˆÝ[H
È\X\˜[˜Ù\È
ˆ
\›\Ë˜\X\˜[˜ÙP›Û\È
ÈÛØ[˜]H
ˆ\›\Ë™ÛØ[›Û\È
È\ÜÚ\Ý˜]H
ˆ\›\Ë˜\ÜÚ\Ý›Û\È
ÈÛX[”ÚY]˜]H
ˆ\›\Ë˜ÛX[”ÚY]›Û\ÊNÃBˆK
NÃBˆÛÛœÝÞX[T^[Y[ÈHXÝ]™U\›\Ëœ™YXÙJ
Ý[K^Y\ŠHOˆ^Y\‹˜ÛÛ˜XÝ\›\ÈK›ÞX[TZY›ÝYÚÙX\ÛÛˆÙX\ÛÛˆÈÝ[H
È^Y\‹˜ÛÛ˜XÝ\›\ÈK›ÞX[P›Û\ÈˆÝ[K
NÃBˆÛÛœÝ˜[œÙ™\’[œÝ[Y[ÈH˜[œÙ™\”[œËœ™YXÙJ
Ý[K[ŠHOˆÃBˆ]YQ]HH[‹›™^YQ]NÃBˆ]™[XZ[š[™ÈH[‹š[œÝ[Y[Ô™[XZ[š[™ÎÃBˆ][[Ý[HÃBˆÚ[H
™[XZ[š[™Èˆ	‰ˆYQ]HHÙX\ÛÛ‘[™
HÃBˆYˆ
YQ]HHÙX\ÛÛ”Ý\Ù™œÙ]OOH	‰ˆYQ]HÙX\ÛÛ”Ý\
H[[Ý[
ÏH™[XZ[š[™ÈOOHHÈ[‹™š[˜[[œÝ[Y[[[Ý[ˆ[‹š[œÝ[Y[[[Ý[ÃBˆ™[XZ[š[™ÈOHNÃBˆYQ]HHYØ[[™\‘^\ÊYQ]KÌ
NÃBˆCBˆ™]\›ˆÝ[H
È[[Ý[ÃBˆK
NÃBˆÛÛœÝXØY[^P\œš]˜[ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ\^Y\‹œ™]\™Y	‰ˆ^Y\‹˜YÙHMˆ	‰ˆ^Y\‹˜YÙH
ÈÙ™œÙ]HMˆ	‰ˆ^Y\‹˜YÙH
ÈÙ™œÙ]ŒJCBˆ›X\

^Y\ŠHOˆ
È^Y\’Yˆ^Y\‹šYYÙNˆ^Y\‹˜YÙH
ÈÙ™œÙ]ÜÚ][ÛŽˆ^Y\‹œÜÚ][Û‹Ý™\˜[ˆ^Y\‹›Ý™\˜[Ý[X[ˆ^Y\‹œÝ[X[JJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™œÝ[X[Hš\œÝœÝ[X[š\œÝ˜YÙHHÙXÛÛ™˜YÙJNÃBˆÛÛœÝ^\š[™ÐÛÛ˜XÝÈH›ÜÝ\‹™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙH
ÈÙ™œÙ]HMˆ	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÙ™œÙ]HH	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÙ™œÙ]H
CBˆ›X\

^Y\ŠHOˆ
È^Y\’Yˆ^Y\‹šYYÙNˆ^Y\‹˜YÙH
ÈÙ™œÙ]ÜÚ][ÛŽˆ^Y\‹œÜÚ][Û‹Ý™\˜[ˆ^Y\‹›Ý™\˜[JJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ˜YÙHHÙXÛÛ™˜YÙHÙXÛÛ™›Ý™\˜[Hš\œÝ›Ý™\˜[
NÃBˆÛÛœÝYÙZ[™ÐÛÜ™HHÛÛ˜XÝY^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙH
ÈÙ™œÙ]HÌŠCBˆ›X\

^Y\ŠHOˆ
È^Y\’Yˆ^Y\‹šYYÙNˆ^Y\‹˜YÙH
ÈÙ™œÙ]ÜÚ][ÛŽˆ^Y\‹œÜÚ][Û‹Ý™\˜[ˆ^Y\‹›Ý™\˜[ÛÛ˜XÝYX\œÔ™[XZ[š[™Îˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÙ™œÙ]JJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™˜YÙHHš\œÝ˜YÙHÙXÛÛ™›Ý™\˜[Hš\œÝ›Ý™\˜[
NÃBˆÛÛœÝ[›X[ØYÙ\ÈHX]œ›Ý[™
ÙYZÛUØYÙ\È
ˆLŠNÃBˆÛÛœÝ^XÝY›Û\ÐØ\ÚHX]œ›Ý[™
^XÝYX]Ú›Û\Ù\ÊNÃBˆÛÛœÝÞX[PØ\ÚHX]œ›Ý[™
ÞX[T^[Y[ÊNÃBˆ™]\›ˆÃBˆÙX\ÛÛ‹BˆYX\ŽˆÝ\YX\‹BˆÙ[š[Ü”Ü]XYˆÛÛ˜XÝY^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙH
ÈÙ™œÙ]HMŠK›[™Ý
È
Ù™œÙ]OOHÈ[˜ÛÛZ[™ÓØ[œË›[™Ýˆ
KBˆXØY[^P\œš]˜[ËBˆ^\š[™ÐÛÛ˜XÝËBˆYÙZ[™ÐÛÜ™KBˆÙYZÛUØYÙ\ÎˆX]œ›Ý[™
ÙYZÛUØYÙ\ÊKBˆ[›X[ØYÙ\ËBˆ^XÝYX]Ú›Û\Ù\Îˆ^XÝY›Û\ÐØ\ÚBˆÞX[T^[Y[ÎˆÞX[PØ\ÚBˆ˜[œÙ™\’[œÝ[Y[ËBˆÛ›ÝÛÛÛ[Z]Y[Îˆ[›X[ØYÙ\È
È^XÝY›Û\ÐØ\Ú
ÈÞX[PØ\Ú
È˜[œÙ™\’[œÝ[Y[ËBˆNÃBˆJNÃBŸCBƒB™^Ü[˜Ý[Ûˆ^SX]Ú^JØ\™Y\ŽˆØ\™Y\‹ÙYYÎˆ[X™\‹X[˜YÙ[Y[[ÎˆX]Ú^SX[˜YÙ[Y[[‹]™T™\Ý[ÎˆXÝ]™SX[˜YÙYX]ÚÛÛ\]][Û“Ý™\œšYOÎˆÈÛÛ\]][ÛŽˆ›˜][Û˜[XÝ\ˆ˜ÛÛ[™[[XÝ\ŽÈÛÛ\]][Û”›Ý[™ˆ[X™\ŽÈÛÛ\]][Û“˜[YOÎˆÝš[™ÈJNˆØ\™Y\ˆÃBˆYˆ
Ø\™Y\‹˜XÝ]™SX]Ú	‰ˆZ\ÓX[˜YÙYX]ÚÛÛ\]JØ\™Y\‹˜XÝ]™SX]Ú
JH™]\›ˆØ\™Y\ŽÃBˆYˆ
Ø\™Y\‹œ›Ý[™ˆÙ]ÙX\ÛÛ•ÙYZÐÛÝ[
Ø\™Y\ŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^ˆØ\™Y\ˆH›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝXÝ]™Qš^\™HH
]™T™\Ý[Ë™š^\™RYÏÈØ\™Y\‹˜XÝ]™SX]ÚË™š^\™RY
HÈÙ]Ø\™Y\‘š^\™JØ\™Y\‹]™T™\Ý[Ë™š^\™RYÏÈØ\™Y\‹˜XÝ]™SX]ÚK™š^\™RY
Hˆ[ÃBˆÛÛœÝÝ\ÛÛ\]][ÛˆHÛÛ\]][Û“Ý™\œšYOË˜ÛÛ\]][ÛƒBˆÏÈ
XÝ]™Qš^\™OË˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆXÝ]™Qš^\™OË˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆÈXÝ]™Qš^\™K˜ÛÛ\]][Ûˆˆ[™Yš[™Y
NÃBˆÛÛœÝÝ\›Ý[™HÛÛ\]][Û“Ý™\œšYOË˜ÛÛ\]][Û”›Ý[™BˆÏÈ
XÝ]™Qš^\™OË˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆXÝ]™Qš^\™OË˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ˆÈXÝ]™Qš^\™K˜ÛÛ\]][Û”›Ý[™ˆ[™Yš[™Y
NÃBˆÛÛœÝÝ\ÛÛ\]][Û“˜[YHHÛÛ\]][Û“Ý™\œšYOË˜ÛÛ\]][Û“˜[YHÏÈXÝ]™Qš^\™OË˜ÛÛ\]][Û“˜[YNÃBˆÛÛœÝÝ\X]Ú^HHÝ\›Ý[™OOH[™Yš[™YÃBˆÛÛœÝÛY\ÝXÐÝ\X]Ú^HHÝ\X]Ú^H	‰ˆÝ\ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ŽÃBˆÛÛœÝÛÛ[™[[Ý\X]Ú^HHÝ\X]Ú^H	‰ˆÝ\ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ŽÃBˆÛÛœÝX[˜YÙYÛX’YH™^[™[\ÞYYÈ[ˆ™^˜ÛX’YÃBˆÛÛœÝ^Y\œÐžRYH™]ÈX\
™^œ^Y\œË›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\—JJNÃBˆÛÛœÝ^Y\œÐžPÛXˆH™]ÈX\Ýš[™Ë^Y\–×OŠ
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
\^Y\‹˜ÛX’Y
HÛÛ[YNÃBˆÛÛœÝ›ÜÝ\ˆH^Y\œÐžPÛX‹™Ù]
^Y\‹˜ÛX’Y
HÏÈ×NÃBˆ›ÜÝ\‹œ\Ú
^Y\ŠNÃBˆ^Y\œÐžPÛX‹œÙ]
^Y\‹˜ÛX’Y›ÜÝ\ŠNÃBˆCBˆÛÛœÝ[š\šY\Ð]›Ý[™Ý\H™]ÈÙ]
™^œ^Y\œË™š[\Š
^Y\ŠHOˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
Hˆ
K›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝÝ\Ü[œÚ[ÛœÐ]›Ý[™Ý\H™]ÈÙ]
™^œ^Y\œË™š[\Š
^Y\ŠHOˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
Hˆ
K›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝš^\™\ÈHÛY\ÝXÐÝ\X]Ú^CBˆÈ
™^™ÛY\ÝXÐÝ\š^\™\ÈÏÈ×JK™š[\Š
š^\™JHOˆš^\™K˜ÛÛ\]][Û”›Ý[™OOHÝ\›Ý[™	‰ˆYš^\™Kœ^YY
CBˆˆÛÛ[™[[Ý\X]Ú^CBˆÈ
™^˜ÛÛ[™[[š^\™\ÈÏÈ×JK™š[\Š
š^\™JHOˆš^\™K˜ÛÛ\]][Û”›Ý[™OOHÝ\›Ý[™	‰ˆYš^\™Kœ^YY	‰ˆ
Ý\ÛÛ\]][Û“˜[YHÈš^\™K˜ÛÛ\]][Û“˜[YHOOHÝ\ÛÛ\]][Û“˜[YHˆ
™^˜ÛÛ[™[[ÛÛ\]][ÛœÈÏÈ×JK™š[™

ÛÛ\]][ÛŠHOˆÛÛ\]][Û‹›˜[YHOOHš^\™K˜ÛÛ\]][Û“˜[YJOËœØÛÜHOOH›XYÝYKXÝ\ˆ	‰ˆ
™^˜ÛÛ[™[[ÛÛ\]][ÛœÈÏÈ×JK™š[™

ÛÛ\]][ÛŠHOˆÛÛ\]][Û‹›˜[YHOOHš^\™K˜ÛÛ\]][Û“˜[YJOËœØÛÜHOOH›ÝÙ\‹[XYÝYKXÝ\ŠJCBˆˆ™^™š^\™\Ë™š[\Š
š^\™JHOˆš^\™Kœ›Ý[™OOH™^œ›Ý[™	‰ˆYš^\™Kœ^YY	‰ˆš^\™K˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ŠNÃBˆYˆ
Yš^\™\Ë›[™Ý
H™]\›ˆ™^ÃBˆYˆ
ÛÛ[™[[Ý\X]Ú^JHYÛÛ[™[[ÛÛ\]][Û”Ü]XYÊ™^œ^Y\œË™^˜ÛÛ[™[[ÛÛ\]][ÛœÈÏÈ×K™^˜ÛXœËË‹‹›™]ÈÙ]
š^\™\Ë™›]X\

š^\™JHOˆÙš^\™KšÛYPÛX’Yš^\™K˜]Ø^PÛX’YJJWJNÃBˆÙ]U˜[œÙ™\’[œÝ[Y[Ê™^š^\™\ÖÌK™]JNÃBˆÛÛœÝÚ[][][Û”ÙYYHÙYYÏÈ
]K››ÝÊ
HˆX]™›ÛÜŠX]œ˜[™ÛJ
H
ˆ™™™™™™™ŠJNÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÚ[][][Û”ÙYY
NÃBˆÛÛœÝ\Ù\‘š^\™HHX[˜YÙYÛX’YÈš^\™\Ë™š[™

š^\™JHOˆš^\™KšÛYPÛX’YOOHX[˜YÙYÛX’Yš^\™K˜]Ø^PÛX’YOOHX[˜YÙYÛX’Y
Hˆ[™Yš[™YÃBˆÛÛœÝ\YY[ˆH[™^›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆX[˜YÙ[Y[[ˆ	‰ˆ\Ù\‘š^\™H	‰ˆ˜[Y]SX]Ú^SX[˜YÙ[Y[[Š™^X[˜YÙ[Y[[ŠHÈX[˜YÙ[Y[[ˆˆ[™Yš[™YÃBˆÛÛœÝ™\\˜][ÛˆHÙ]X]Ú™\\˜][ÛŠ™^
NÃBˆÛÛœÝ\Ù\“ÜÛ™[H\Ù\‘š^\™HÈÙ]ÛXŠ™^\Ù\‘š^\™KšÛYPÛX’YOOH™^˜ÛX’YÈ\Ù\‘š^\™K˜]Ø^PÛX’Yˆ\Ù\‘š^\™KšÛYPÛX’Y
Hˆ[ÃBˆÛÛœÝ\Ù\”Ý\[™ÖHH\Ù\‘š^\™HÈš^\™VJ™^™^˜ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
Hˆ×NÃBˆÛÛœÝ\Ù\“X]Ú\XÚ\[ÈH™]ÈÙ]
\Ù\”Ý\[™ÖK›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝX][™Ô^Y\œÈH\Ù\”Ý\[™ÖK™š[\Š
^Y\ŠHOˆ
^Y\‹˜Ø\™Y\”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
HOOH
NÃBˆÛÛœÝ\X\˜[˜ÙSZ[\ÝÛ™\ÈH\Ù\”Ý\[™ÖK™š[\Š
^Y\ŠHOˆÍKNKNNKŽNWKš[˜ÛY\Ê^Y\‹˜Ø\™Y\”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
JK›X\

^Y\ŠHOˆ
È˜[YNˆ^Y\‹›˜[YKZ[\ÝÛ™Nˆ
^Y\‹˜Ø\™Y\”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
H
ÈHJJNÃBˆÛÛœÝ›Ý\ÎˆÝš[™Ö×HH×NÃBˆÛÛœÝRT™\Ý[ÎˆÈÛX’YˆÝš[™ÎÈ™\Ý[ˆÚ[ˆˆ™˜]Èˆ›ÜÜÈŽÈ]NˆÝš[™ÎÈÝ\[™Ô^Y\’YÎˆÝš[™Ö×HV×HH×NÃBˆ]\Ù\‘ÛØ[ÈHÃBˆ]ÜÛ™[ÛØ[ÈHÃBˆ›Üˆ
ÛÛœÝš^\™HÙˆš^\™\ÊHÃBˆÛÛœÝÛYHHÙ]ÛXŠ™^š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝ]Ø^HHÙ]ÛXŠ™^š^\™K˜]Ø^PÛX’Y
NÃBˆÛÛœÝÛYSX[˜YÙYH\ÓX[˜YÙYÛXŠ™^ÛYKšY
NÃBˆÛÛœÝ]Ø^SX[˜YÙYH\ÓX[˜YÙYÛXŠ™^]Ø^KšY
NÃBˆÛÛœÝÛYP˜\ÙTÝ[HHÛYSX[˜YÙYÈØY™Q›ÛÝ˜[Ý[J™^œÝ[JHˆÛYK™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝ]Ø^P˜\ÙTÝ[HH]Ø^SX[˜YÙYÈØY™Q›ÛÝ˜[Ý[J™^œÝ[JHˆ]Ø^K™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝÛYTÝ[HHÛYSX[˜YÙYÈØY™Q›ÛÝ˜[Ý[J™^œÝ[JHˆÙ[XÝRSX[˜YÙ\”Ý[JÛYK]Ø^P˜\ÙTÝ[K™^œÙX\ÛÛ‹™^œ›Ý[™
NÃBˆÛÛœÝ]Ø^TÝ[HH]Ø^SX[˜YÙYÈØY™Q›ÛÝ˜[Ý[J™^œÝ[JHˆÙ[XÝRSX[˜YÙ\”Ý[J]Ø^KÛYP˜\ÙTÝ[K™^œÙX\ÛÛ‹™^œ›Ý[™
NÃBˆÛÛœÝ\Ù\•[ÈHš^\™KšYOOH\Ù\‘š^\™OËšYÈ\YY[ËX[U[Èˆ[™Yš[™YÃBˆÛÛœÝÛYVHHš^\™VJ™^ÛYKšY^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ]Ø^VHHš^\™VJ™^]Ø^KšY^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ]ZXÚÐRTÝXœÝ]][ÛœÈH™]ÈX\Ýš[™ËRSX[˜YÙYX]ÚÝXœÝ]][Û–×OŠ
NÃBˆYˆ
š^\™KšYOOH]™T™\Ý[Ë™š^\™RY
HÃBˆYˆ
\ÐRPÛÛ›ÛYÛXŠ™^ÛYKšY
JH]ZXÚÐRTÝXœÝ]][ÛœËœÙ]
ÛYKšYÚÛÜÙPRT]ZXÚÓX]ÚÝXœÝ]][ÛœÊ™^ÛYKšYÛYVK^Y\œÐžPÛXŠJNÃBˆYˆ
\ÐRPÛÛ›ÛYÛXŠ™^]Ø^KšY
JH]ZXÚÐRTÝXœÝ]][ÛœËœÙ]
]Ø^KšYÚÛÜÙPRT]ZXÚÓX]ÚÝXœÝ]][ÛœÊ™^]Ø^KšY]Ø^VK^Y\œÐžPÛXŠJNÃBˆCBˆÛÛœÝÛYT[›™YÝXœÝ]][ÛœÈHÛYSX[˜YÙY	‰ˆš^\™KšYOOH\Ù\‘š^\™OËšY	‰ˆ[]™T™\Ý[BˆÈ\YY[ËœÝXœÝ]][ÛœÈÏÈ×CBˆˆ]ZXÚÐRTÝXœÝ]][ÛœË™Ù]
ÛYKšY
HÏÈ×NÃBˆÛÛœÝ]Ø^T[›™YÝXœÝ]][ÛœÈH]Ø^SX[˜YÙY	‰ˆš^\™KšYOOH\Ù\‘š^\™OËšY	‰ˆ[]™T™\Ý[BˆÈ\YY[ËœÝXœÝ]][ÛœÈÏÈ×CBˆˆ]ZXÚÐRTÝXœÝ]][ÛœË™Ù]
]Ø^KšY
HÏÈ×NÃBˆÛÛœÝÛYTÝXœÝ]][Û”ÝÙ\ˆHÙ]ÝXœÝ]][Û“X]ÚÝÙ\Ú[™ÙJÛYVKÛYT[›™YÝXœÝ]][ÛœË^Y\œÐžRYÙ]X]Ú˜]YÝYSØY
™^ÛYKšYÛYTÝ[JJNÃBˆÛÛœÝ]Ø^TÝXœÝ]][Û”ÝÙ\ˆHÙ]ÝXœÝ]][Û“X]ÚÝÙ\Ú[™ÙJ]Ø^VK]Ø^T[›™YÝXœÝ]][ÛœË^Y\œÐžRYÙ]X]Ú˜]YÝYSØY
™^]Ø^KšY]Ø^TÝ[JJNÃBˆÛÛœÝÛYP˜\ÙTÝÙ\ˆHÛX”ÝÙ\Š™^ÛYKšY^Y\œÐžPÛX‹^Y\œÐžRYYKÛYSX[˜YÙYÈ\Ù\•[Èˆ[™Yš[™Y
NÃBˆÛÛœÝ]Ø^P˜\ÙTÝÙ\ˆHÛX”ÝÙ\Š™^]Ø^KšY^Y\œÐžPÛX‹^Y\œÐžRY˜[ÙK]Ø^SX[˜YÙYÈ\Ù\•[Èˆ[™Yš[™Y
NÃBˆÛÛœÝÛYTÝÙ\•Ú]ÝXœÈHÛYP˜\ÙTÝÙ\ˆ
ÈÛYTÝXœÝ]][Û”ÝÙ\ŽÃBˆÛÛœÝ]Ø^TÝÙ\•Ú]ÝXœÈH]Ø^P˜\ÙTÝÙ\ˆ
È]Ø^TÝXœÝ]][Û”ÝÙ\ŽÃBˆ]ÛYTÝÙ\ˆHÛYTÝÙ\•Ú]ÝXœÈ
ÈXÝXØ[X]ÚY\ÝY[
™^ÛYKšYÛYTÝÙ\•Ú]ÝXœË]Ø^TÝÙ\•Ú]ÝXœÊNÃBˆ]]Ø^TÝÙ\ˆH]Ø^TÝÙ\•Ú]ÝXœÈ
ÈXÝXØ[X]ÚY\ÝY[
™^]Ø^KšY]Ø^TÝÙ\•Ú]ÝXœËÛYTÝÙ\•Ú]ÝXœÊNÃBˆÛYTÝÙ\ˆ
ÏHXÝXØ[Ý[PY˜[YÙJÛYTÝ[K]Ø^TÝ[JNÃBˆ]Ø^TÝÙ\ˆ
ÏHXÝXØ[Ý[PY˜[YÙJ]Ø^TÝ[KÛYTÝ[JNÃBˆÛÛœÝØÚÙY›Ý[™™\Ý[Hš^\™KšYOOH\Ù\‘š^\™OËšYÈ]™T™\Ý[Ë›Ý\‘š^\™T™\Ý[ÏË™š[™

™\Ý[
HOˆ™\Ý[™š^\™RYOOHš^\™KšY
Hˆ[™Yš[™YÃBˆÛÛœÝÙ]YXÙQY™™XÝÈH™]ÈX\
ÚÛYK]Ø^WK›X\

ÛXŠHOˆØÛX‹šYÙ]Ù]YXÙSX]ÚY™™XÝÊ™^ÛX‹šY^Y\œÐžPÛX‹^Y\œÐžRY
WJJNÃBˆÛÛœÝÛYTÙ]YXÙVÈHÙ]YXÙQY™™XÝË™Ù]
ÛYKšY
HK˜]XÚÚ[™ÖÈHÙ]YXÙQY™™XÝË™Ù]
]Ø^KšY
HK™Y™[™[™ÖÎÃBˆÛÛœÝ]Ø^TÙ]YXÙVÈHÙ]YXÙQY™™XÝË™Ù]
]Ø^KšY
HK˜]XÚÚ[™ÖÈHÙ]YXÙQY™™XÝË™Ù]
ÛYKšY
HK™Y™[™[™ÖÎÃBˆÛÛœÝ[•[YPY\ÝY[ÎˆÈÛX’YˆÝš[™ÎÈ\ØÜš\[ÛŽˆÝš[™ÈV×HH×NÃBˆYˆ
ØÚÙY›Ý[™™\Ý[
HÃBˆš^\™KšÛYQÛØ[ÈHØÚÙY›Ý[™™\Ý[šÛYQÛØ[ÎÃBˆš^\™K˜]Ø^QÛØ[ÈHØÚÙY›Ý[™™\Ý[˜]Ø^QÛØ[ÎÃBˆH[ÙHYˆ
š^\™KšYOOH\Ù\‘š^\™OËšY	‰ˆ]™T™\Ý[Ë™š^\™RYOOHš^\™KšY	‰ˆ\ÓX[˜YÙYX]ÚÛÛ\]J]™T™\Ý[
JHÃBˆš^\™KšÛYQÛØ[ÈH]™T™\Ý[šÛYQÛØ[ÎÃBˆš^\™K˜]Ø^QÛØ[ÈH]™T™\Ý[˜]Ø^QÛØ[ÎÃBˆH[ÙHÃBˆÛÛœÝš\œÝ[’ÛYQÛØ[ÈHÛØ[Ñ›ÜŠÛYTÝÙ\‹]Ø^TÝÙ\‹ŒN˜[™ÛKKÛYTÙ]YXÙVÊNÃBˆÛÛœÝš\œÝ[]Ø^QÛØ[ÈHÛØ[Ñ›ÜŠ]Ø^TÝÙ\‹ÛYTÝÙ\‹˜[™ÛKK]Ø^TÙ]YXÙVÊNÃBˆ›Üˆ
ÛÛœÝÝX[KÜÛ™[ÜÛ™[Ý[KÛØ[Y™™\™[˜ÙWHÙˆÃBˆÚÛYK]Ø^K]Ø^TÝ[Kš\œÝ[’ÛYQÛØ[ÈHš\œÝ[]Ø^QÛØ[×KBˆØ]Ø^KÛYKÛYTÝ[Kš\œÝ[]Ø^QÛØ[ÈHš\œÝ[’ÛYQÛØ[×KBˆH\ÈÛÛœÝ
HÃBˆYˆ
Z\ÐRPÛÛ›ÛYÛXŠ™^X[KšY
JHÛÛ[YNÃBˆÛÛœÝ\ØÜš\[ÛˆHY\RSX[˜YÙ\][•[YJ™^X[KšYÜÛ™[Ý[KÛØ[Y™™\™[˜ÙJNÃBˆYˆ
\ØÜš\[ÛŠH[•[YPY\ÝY[Ëœ\Ú
ÈÛX’YˆX[KšY\ØÜš\[ÛˆJNÃBˆCBˆÛÛœÝÛYTÙXÛÛ™Ý[HH\ÐRPÛÛ›ÛYÛXŠ™^ÛYKšY
CBˆÈÛYK˜ZUXÝXÜÏËœÝ[HÏÈÛYK™˜OËXÝXØ[Y[]HÏÈÛYTÝ[CBˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆÛÛœÝ]Ø^TÙXÛÛ™Ý[HH\ÐRPÛÛ›ÛYÛXŠ™^]Ø^KšY
CBˆÈ]Ø^K˜ZUXÝXÜÏËœÝ[HÏÈ]Ø^K™˜OËXÝXØ[Y[]HÏÈ]Ø^TÝ[CBˆˆØY™Q›ÛÝ˜[Ý[J™^œÝ[JNÃBˆÛÛœÝÛYTÙXÛÛ™˜\ÙHHÛX”ÝÙ\Š™^ÛYKšY^Y\œÐžPÛX‹^Y\œÐžRYYKÛYSX[˜YÙYÈ\Ù\•[Èˆ[™Yš[™Y
H
ÈÛYTÝXœÝ]][Û”ÝÙ\ŽÃBˆÛÛœÝ]Ø^TÙXÛÛ™˜\ÙHHÛX”ÝÙ\Š™^]Ø^KšY^Y\œÐžPÛX‹^Y\œÐžRY˜[ÙK]Ø^SX[˜YÙYÈ\Ù\•[Èˆ[™Yš[™Y
H
È]Ø^TÝXœÝ]][Û”ÝÙ\ŽÃBˆ]ÛYTÙXÛÛ™ÝÙ\ˆHÛYTÙXÛÛ™˜\ÙH
ÈXÝXØ[X]ÚY\ÝY[
™^ÛYKšYÛYTÙXÛÛ™˜\ÙK]Ø^TÙXÛÛ™˜\ÙJNÃBˆ]]Ø^TÙXÛÛ™ÝÙ\ˆH]Ø^TÙXÛÛ™˜\ÙH
ÈXÝXØ[X]ÚY\ÝY[
™^]Ø^KšY]Ø^TÙXÛÛ™˜\ÙKÛYTÙXÛÛ™˜\ÙJNÃBˆÛYTÙXÛÛ™ÝÙ\ˆ
ÏHXÝXØ[Ý[PY˜[YÙJÛYTÙXÛÛ™Ý[K]Ø^TÙXÛÛ™Ý[JNÃBˆ]Ø^TÙXÛÛ™ÝÙ\ˆ
ÏHXÝXØ[Ý[PY˜[YÙJ]Ø^TÙXÛÛ™Ý[KÛYTÙXÛÛ™Ý[JNÃBˆÛÛœÝ\™XÝ]™QY™™XÝÈHš^\™KšYOOH\Ù\‘š^\™OËšY	‰ˆ\YY[ËœÙXÛÛ™[‘\™XÝ]™CBˆÈÙ]ÙXÛÛ™[‘\™XÝ]™QY™™XÝÊ™^\YY[‹œÙXÛÛ™[‘\™XÝ]™JCBˆˆÈ]XÚÎˆY™[˜ÙNˆNÃBˆÛÛœÝÙXÛÛ™[”ÝÙ\œÈHÙ]ÙXÛÛ™[“X]Ú\ÝÙ\œÊÛYTÙXÛÛ™ÝÙ\‹]Ø^TÙXÛÛ™ÝÙ\‹š^\™KšÛYPÛX’YOOH™^˜ÛX’Y\™XÝ]™QY™™XÝÊNÃBˆš^\™KšÛYQÛØ[ÈHš\œÝ[’ÛYQÛØ[ÃBˆ
ÈÛØ[Ñ›ÜŠÙXÛÛ™[”ÝÙ\œËšÛYP]XÚËÙXÛÛ™[”ÝÙ\œË˜]Ø^QY™[˜ÙKŒN˜[™ÛKKÛYTÙ]YXÙVÊNÃBˆš^\™K˜]Ø^QÛØ[ÈHš\œÝ[]Ø^QÛØ[ÃBˆ
ÈÛØ[Ñ›ÜŠÙXÛÛ™[”ÝÙ\œË˜]Ø^P]XÚËÙXÛÛ™[”ÝÙ\œËšÛYQY™[˜ÙK˜[™ÛKK]Ø^TÙ]YXÙVÊNÃBˆCBˆš^\™Kœ^YYHYNÃBˆYˆ
Ý\X]Ú^H	‰ˆš^\™KšÛYQÛØ[ÈOOHš^\™K˜]Ø^QÛØ[ÊHÃBˆÛÛœÝÚÛÝÝ]H˜[™ÛQœ›ÛJÝX›TÙYY
	ÜÚ[][][Û”ÙYYN‰Ùš^\™KšYNœÚÛÝÝ]
JNÃBˆ]ÛYT[˜[Y\ÈHÃBˆ]]Ø^T[˜[Y\ÈHÃBˆÛÛœÝÚXÚÈH
ÛX’YˆÝš[™ÊHOˆÃBˆÛÛœÝZÙ\œÈHš^\™VJ™^ÛX’Y^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆÛÛœÝ]X[]HHZÙ\œË›[™ÝÈZÙ\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È

^Y\‹˜]šX]\ÏË™š[š\Ú[™ÈÏÈL
H
ˆH
È
^Y\‹˜]šX]\ÏË˜ÛÛ\ÜÝ\™HÏÈL
H
ˆMJK
HÈZÙ\œË›[™ÝˆLÃBˆ™]\›ˆÚÛÝÝ]

HŽH
È
]X[]HHL
H
ˆŒNÃBˆNÃBˆ›Üˆ
]][\HÈ][\NÈ][\
ÏHJHÃBˆYˆ
ÚXÚÊš^\™KšÛYPÛX’Y
JHÛYT[˜[Y\È
ÏHNÃBˆYˆ
ÚXÚÊš^\™K˜]Ø^PÛX’Y
JH]Ø^T[˜[Y\È
ÏHNÃBˆCBˆ]ÝY[‘X]HÃBˆÚ[H
ÛYT[˜[Y\ÈOOH]Ø^T[˜[Y\È	‰ˆÝY[‘X]L
HÃBˆYˆ
ÚXÚÊš^\™KšÛYPÛX’Y
JHÛYT[˜[Y\È
ÏHNÃBˆYˆ
ÚXÚÊš^\™K˜]Ø^PÛX’Y
JH]Ø^T[˜[Y\È
ÏHNÃBˆÝY[‘X]
ÏHNÃBˆCBˆYˆ
ÛYT[˜[Y\ÈOOH]Ø^T[˜[Y\ÊHÃBˆYˆ
ÚÛÝÝ]

HJHÛYT[˜[Y\È
ÏHNÃBˆ[ÙH]Ø^T[˜[Y\È
ÏHNÃBˆCBˆš^\™KšÛYT[˜[Y\ÈHÛYT[˜[Y\ÎÃBˆš^\™K˜]Ø^T[˜[Y\ÈH]Ø^T[˜[Y\ÎÃBˆš^\™KÚ[›™\ÛX’YHÛYT[˜[Y\Èˆ]Ø^T[˜[Y\ÈÈš^\™KšÛYPÛX’Yˆš^\™K˜]Ø^PÛX’YÃBˆH[ÙHYˆ
Ý\X]Ú^JHš^\™KÚ[›™\ÛX’YHš^\™KšÛYQÛØ[ÈHˆš^\™K˜]Ø^QÛØ[ÈHÈš^\™KšÛYPÛX’Yˆš^\™K˜]Ø^PÛX’YÃBˆÛÛœÝÛYTÝ\[™Ô^Y\’YÈHš^\™VJ™^ÛYKšY^Y\œÐžPÛX‹^Y\œÐžRY
K›X\

^Y\ŠHOˆ^Y\‹šY
NÃBˆÛÛœÝ]Ø^TÝ\[™Ô^Y\’YÈHš^\™VJ™^]Ø^KšY^Y\œÐžPÛX‹^Y\œÐžRY
K›X\

^Y\ŠHOˆ^Y\‹šY
NÃBˆÛÛœÝ]Z[ÈHÚ[][]Qš^\™Q]Z[Ê™^š^\™KÝX›TÙYY
	ÜÚ[][][Û”ÙYYN‰Ùš^\™KšYN›X]Ú\™\Ü
Kš^\™KšYOOH\Ù\‘š^\™OËšYÈ
]™T™\Ý[Ë™š^\™RYOOHš^\™KšYÈ]™T™\Ý[œ[ˆˆ\YY[ŠHˆ[™Yš[™Yš^\™KšYOOH\Ù\‘š^\™OËšY	‰ˆ]™T™\Ý[Ë™š^\™RYOOHš^\™KšYÈ]™T™\Ý[ˆ[™Yš[™Y^Y\œÐžPÛX‹^Y\œÐžRY]ZXÚÐRTÝXœÝ]][ÛœÊNÃBˆYˆ
š^\™KšYOOH\Ù\‘š^\™OËšY
HÃBˆ›Üˆ
ÛÛœÝ]™[Ùˆ]Z[Ë™]™[ÊHYˆ
]™[\HOOHœÝXœÝ]][Ûˆˆ	‰ˆ]™[œ^Y\’Y
H\Ù\“X]Ú\XÚ\[Ë˜Y
]™[œ^Y\’Y
NÃBˆCBˆÛÛœÝÝ\Ü[œÚ[Û“›ÝXÙ\Õ\ÓX]ÚH™]ÈÙ]Ýš[™ÏŠ
NÃBˆ›Üˆ
ÛÛœÝ]™[Ùˆ]Z[Ë™]™[ÊHÃBˆYˆ

]™[\HOOHžY[ÝËXØ\™ˆ	‰ˆ]™[\HOOHœ™YXØ\™ŠHY]™[œ^Y\’Y
HÛÛ[YNÃBˆÛÛœÝ^Y\ˆH^Y\œÐžRY™Ù]
]™[œ^Y\’Y
NÃBˆYˆ
\^Y\ŠHÛÛ[YNÃBˆÛÛœÝÙXÛÛ™Y[ÝÈH]™[\HOOHœ™YXØ\™ŽÃBˆYˆ
]™[\HOOHžY[ÝËXØ\™ˆÙXÛÛ™Y[ÝÊHÃBˆÛÛœÝ™]š[Ý\ÈH^Y\‹žY[ÝÐØ\™Õ\ÔÙX\ÛÛˆÏÈÃBˆÛÛœÝÝ\œ™[H™]š[Ý\È
ÈNÃBˆ^Y\‹žY[ÝÐØ\™Õ\ÔÙX\ÛÛˆHÝ\œ™[ÃBˆÛÛœÝ™\ÚÛHÞÈØ\™ÎˆMKX]Ú\ÎˆÈKÈØ\™ÎˆLX]Ú\ÎˆˆKÈØ\™ÎˆKX]Ú\ÎˆHWK™š[™

][JHOˆ™]š[Ý\È][K˜Ø\™È	‰ˆÝ\œ™[H][K˜Ø\™ÊNÃBˆYˆ
™\ÚÛ
HÃBˆ^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈHX]›X^
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ™\ÚÛ›X]Ú\ÊNÃBˆ]™[™\ØÜš\[ÛˆH	Ù]™[™\ØÜš\[ÛŸH0­È	ØÝ\œ™[H›ÛÚÚ[™ÜÈ\ÈÙX\ÛÛŽÈ	Ý™\ÚÛ›X]Ú\ßK[X]ÚÝ\Ü[œÚ[Û‹˜ÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^^Y\‹˜ÛX’YÏÈˆŠJHÃBˆ™^›™]ÜË[œÚY
ÈYˆÝ\Ü[œÚ[Û‹IÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™KIÜ^Y\‹šYX]Nˆ]SX™[
š^\™K™]JKXY[™Nˆ	Ü^Y\‹›˜[Y_HÝ\Ü[™YY\ˆ	ØÝ\œ™[H›ÛÚÚ[™ÜØ›ÙNˆ	Ü^Y\‹›˜[Y_H™XÙZ]™\ÈH	Ý™\ÚÛ›X]Ú\ßK[X]ÚÝ\Ü[œÚ[ÛˆY\ˆ™XXÚ[™ÈH	ØÝ\œ™[KX›ÛÚÚ[™È\ØÚ\[˜\žH™\ÚÛˆH˜[ˆ\ÈØ]™YÈHÜ]XY[™Ù[XÝ[ÛˆÚ[^ÛYHH^Y\ˆ[[Ù\™Y˜\Nˆ›X]ÚˆJNÃBˆÝ\Ü[œÚ[Û“›ÝXÙ\Õ\ÓX]Ú˜Y
^Y\‹šY
NÃBˆCBˆH[ÙHYˆ
]™[\HOOHžY[ÝËXØ\™ŠHÃBˆ]™[™\ØÜš\[ÛˆH	Ù]™[™\ØÜš\[ÛŸH0­È	ØÝ\œ™[H›ÛÚÚ[™ÉØÝ\œ™[OOHHÈˆˆˆœÈŸH\ÈÙX\ÛÛ‹˜ÃBˆCBˆCBˆYˆ
ÙXÛÛ™Y[ÝÊHÃBˆ^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈHX]›X^
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈJNÃBˆ]™[™\ØÜš\[ÛˆH	Ù]™[™\ØÜš\[ÛŸH0­ÈÝ\Ü[™Y›ÜˆH™^X]Ú˜ÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^^Y\‹˜ÛX’YÏÈˆŠH	‰ˆ\Ý\Ü[œÚ[Û“›ÝXÙ\Õ\ÓX]Úš\Ê^Y\‹šY
JH™^›™]ÜË[œÚY
ÈYˆ™YXØ\™IÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™KIÜ^Y\‹šYX]Nˆ]SX™[
š^\™K™]JKXY[™Nˆ	Ü^Y\‹›˜[Y_HÙ[Ù™ˆ[™Ý\Ü[™Y›ÙNˆ	Ü^Y\‹›˜[Y_HÙY\È™YY\ˆHÙXÛÛ™Y[ÝÈØ\™[™Ú[Z\ÜÈH™^XYÝYHš^\™K˜\Nˆ›X]ÚˆJNÃBˆCBˆCBˆÛÛœÝ[š\žQ]™[ÎˆX]Ú]™[×HH×NÃBˆ›Üˆ
ÛÛœÝX[HÙˆÚÛYK]Ø^WJHÃBˆÛÛœÝ]˜Z[X›HHš^\™VJ™^X[KšY^Y\œÐžPÛX‹^Y\œÐžRY
NÃBˆYˆ
X]˜Z[X›K›[™Ý
HÛÛ[YNÃBˆÛÛœÝ]™\˜YÙPÛÛ™][ÛˆH]˜Z[X›Kœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È
^Y\‹˜ÛÛ™][ÛˆÏÈL
K
HÈ]˜Z[X›K›[™ÝÃBˆÛÛœÝÝ[HH\ÓX[˜YÙYÛXŠ™^X[KšY
HÈ™^œÝ[HˆX[K˜ZUXÝXÜÏËœÝ[HÏÈX[K™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝ[[œÚ]HH\ÓX[˜YÙYÛXŠ™^X[KšY
HÈ™^œ™\ÜÚ[™Ò[[œÚ]HÏÈMHˆMNÃBˆÛÛœÝÝ[™\™ÈHÙ]ÛX”›Ù™\ÜÚ[Û˜[Ý[™\™Ê™^X[KšY^Y\œÐžPÛXŠNÃBˆÛÛœÝ]™\˜YÙT›Ù™\ÜÚ[Û˜[\ÛHH]˜Z[X›Kœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È
^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY^Y\‹œ\œÛÛ˜[]JJK
HÈ]˜Z[X›K›[™ÝÃBˆÛÛœÝ›Ù™\ÜÚ[Û˜[\ÛTš\ÚÈHHH
]™\˜YÙT›Ù™\ÜÚ[Û˜[\ÛHHŒ
H
ˆŒMÃBˆÛÛœÝ[š\žPÚ[˜ÙHHX]›Z[ŠŒM‹
ŒH
ÈX]›X^
ÎH]™\˜YÙPÛÛ™][ÛŠH
ˆŒH
È
Ý[HOOH’YÚ™\ÜÈˆÈX]›X^
[[œÚ]HHL
H
ˆŒÍHˆ
JH
ˆÝ[™\™Ëš[š\žTš\ÚÓ[ÙYšY\ˆ
ˆ›Ù™\ÜÚ[Û˜[\ÛTš\ÚÊNÃBˆYˆ
˜[™ÛJ
HH[š\žPÚ[˜ÙJHÛÛ[YNÃBˆÛÛœÝÙZYÚY^Y\œÈH]˜Z[X›K›X\

^Y\ŠHOˆ
È^Y\‹ÙZYÚˆX]›X^
ŒKH
È
ÍHH
^Y\‹˜ÛÛ™][ÛˆÏÈL
JH
ˆŒLˆ
È
MHH
^Y\‹˜]šX]\ÏËœÝ[Z[˜HÏÈMJJH
ˆŒ
È
ŒH
^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈMJJH
ˆŒÊHJJNÃBˆÛÛœÝÝ[ÙZYÚHÙZYÚY^Y\œËœ™YXÙJ
Ý[K][JHOˆÝ[H
È][KÙZYÚ
NÃBˆ][š\žQ˜]ÈH˜[™ÛJ
H
ˆÝ[ÙZYÚÃBˆ]^Y\ˆHÙZYÚY^Y\œÖÌKœ^Y\ŽÃBˆ›Üˆ
ÛÛœÝ][HÙˆÙZYÚY^Y\œÊHÈ[š\žQ˜]ÈOH][KÙZYÚÈYˆ
[š\žQ˜]ÈH
HÈ^Y\ˆH][Kœ^Y\ŽÈœ™XZÎÈHCBˆÛÛœÝ[š\žHHÈš[\Ýš[™ÈÝ˜Z[ˆ‹˜[šÛHÜ˜Z[ˆ‹˜Ø[ˆÝ˜Z[ˆ‹™Ü›Ú[ˆ[š\žH‹šÛ™YHÛ›ØÚÈ—VÓX]™›ÛÜŠ˜[™ÛJ
H
ˆJWNÃBˆÛÛœÝÙYZÜÈH˜[™ÛJ
HŒNÈˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆJHˆH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆ
NÃBˆÛÛœÝZ[]HHLˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÌÊNÃBˆ^Y\‹š[š\žHH[š\žNÃBˆ^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈHÙYZÜÎÃBˆ^Y\‹˜Ø\™Y\’[š\žUÙYZÜÈH
^Y\‹˜Ø\™Y\’[š\žUÙYZÜÈÏÈ
H
ÈÙYZÜÎÃBˆ[š\žQ]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÝX[KšYKZ[š\žKIÜ^Y\‹šYXZ[]K\Nˆš[š\žH‹ÛX’YˆX[KšY^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKˆÍH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÌ
KNˆŒˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆMŠK\ØÜš\[ÛŽˆ	Ü^Y\‹›˜[Y_HÝY™™\œÈH	Ú[š\ž_NÈ^XÝYÝ]›Üˆ	ÝÙYZÜßHÙYZÉÝÙYZÜÈOOHHÈˆˆˆœÈŸK˜JNÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^X[KšY
H
™^›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆX[KšYOOH™^˜ÛX’Y
JHÃBˆ›Ý\Ëœ\Ú
	Ü^Y\‹›˜[Y_HÝY™™\œÈH	Ú[š\ž_NÈHYYXØ[X[H^XÝ	ÝÙYZÜßHÙYZÉÝÙYZÜÈOOHHÈˆˆˆœÈŸHÝ]˜
NÃBˆ™^›™]ÜË[œÚY
ÈYˆ	Ùš^\™KšYKIÜ^Y\‹šYKZ[š\žK[™]ÜØ]Nˆ]SX™[
š^\™K™]JKXY[™Nˆ	Ü^Y\‹›˜[Y_H[YÝ]]	ÝX[K›˜[Y_X›ÙNˆHYYXØ[X[HXYÛ›ÜÙHH	Ú[š\ž_KˆH^Y\ˆ\È^XÝYÈZ\ÜÈ	ÝÙYZÜßHÙYZÉÝÙYZÜÈOOHHÈˆˆˆœÈŸK˜\Nˆ›X]Ú‹\™Ù[ˆÙYZÜÈHHJNÃBˆCBˆCBˆÛÛœÝXÝXØ[]™[ÎˆX]Ú]™[×HH[•[YPY\ÝY[Ë›X\

ÈÛX’Y\ØÜš\[ÛˆJHOˆ
ÃBˆYˆ	Ùš^\™KšYKIØÛX’YK\]ZXÚËZ[[YXZ[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’Y\ØÜš\[Û‹BˆJJNÃBˆ›Üˆ
ÛÛœÝÝX[KÝ[KÜÛ™[Ý[WHÙˆÖÚÛYKÛYTÝ[K]Ø^TÝ[WKØ]Ø^K]Ø^TÝ[KÛYTÝ[WWH\ÈÛÛœÝ
HÃBˆÛÛœÝY[]HHX[K™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^X[KšY
HÝ[HOOHY[]H]™T™\Ý[Ë™]™[ËœÛÛYJ
]™[
HOˆ]™[šYOOH	Ùš^\™KšYKIÝX[KšYK\ØÛÝ][™Ë\[˜
JHÛÛ[YNÃBˆXÝXØ[]™[Ëœ\Ú
ÈYˆ	Ùš^\™KšYKIÝX[KšYK\ØÛÝ][™Ë\[˜Z[]NˆK\NˆXÝXØ[XÚ[™ÙH‹ÛX’YˆX[KšY\ØÜš\[ÛŽˆ	ÝX[K›˜[Y_H\ÙHH	ÜÝ[KÓÝÙ\Ø\ÙJ
_H[ˆÈÛÝ[\ˆ	ÛÜÛ™[Ý[KÓÝÙ\Ø\ÙJ
_H›ÛÝ˜[˜JNÃBˆCBˆš^\™K™]™[ÈHË‹‹™]Z[Ë™]™[Ë‹‹š[š\žQ]™[Ë‹‹XÝXØ[]™[×KœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝ›Z[]HHÙXÛÛ™›Z[]JNÃBˆš^\™KœÝ]ÈH]Z[ËœÝ]ÎÃBˆš^\™KšÛYTÝ\[™Ô^Y\’YÈHË‹‹›™]ÈÙ]
ÛYTÝ\[™Ô^Y\’YÊWKœÛXÙJLJNÃBˆš^\™K˜]Ø^TÝ\[™Ô^Y\’YÈHË‹‹›™]ÈÙ]
]Ø^TÝ\[™Ô^Y\’YÊWKœÛXÙJLJNÃBˆYˆ
š^\™K˜ÛÛ\]][ÛˆOOH›˜][Û˜[XÝ\ˆš^\™K˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ŠHÃBˆÛÛœÝ\XÚ\[Ñ›ÜˆH
ÛX’YˆÝš[™ËÝ\\œÎˆÝš[™Ö×JHOˆË‹‹›™]ÈÙ]
ÃBˆ‹‹œÝ\\œËBˆ‹‹™š^\™K™]™[ÈK™š[\Š
]™[
HOˆ]™[˜ÛX’YOOHÛX’Y
K™›]X\

]™[
HOˆÙ]™[œ^Y\’Y]™[˜\ÜÚ\Ý^Y\’YJK™š[\Š
Y
NˆY\ÈÝš[™ÈOˆ›ÛÛX[ŠY
JKBˆJWNÃBˆš^\™KšÛYT^Y\’YÈH\XÚ\[Ñ›ÜŠÛYKšYÛYTÝ\[™Ô^Y\’YÊNÃBˆš^\™K˜]Ø^T^Y\’YÈH\XÚ\[Ñ›ÜŠ]Ø^KšY]Ø^TÝ\[™Ô^Y\’YÊNÃBˆCBˆÛÛœÝÛYSÝ]ÛÛYHHš^\™KšÛYQÛØ[Èˆš^\™K˜]Ø^QÛØ[ÈÈÚ[ˆˆˆš^\™KšÛYQÛØ[ÈOOHš^\™K˜]Ø^QÛØ[ÈÈ™˜]Èˆˆ›ÜÜÈŽÃBˆÛÛœÝ]Ø^SÝ]ÛÛYHHÛYSÝ]ÛÛYHOOHÚ[ˆˆÈ›ÜÜÈˆˆÛYSÝ]ÛÛYHOOH›ÜÜÈˆÈÚ[ˆˆˆ™˜]ÈŽÃBˆYˆ
ZÛYSX[˜YÙY
HRT™\Ý[Ëœ\Ú
ÈÛX’YˆÛYKšY™\Ý[ˆÛYSÝ]ÛÛYK]Nˆš^\™K™]KÝ\[™Ô^Y\’YÎˆÛYTÝ\[™Ô^Y\’YÈJNÃBˆYˆ
X]Ø^SX[˜YÙY
HRT™\Ý[Ëœ\Ú
ÈÛX’Yˆ]Ø^KšY™\Ý[ˆ]Ø^SÝ]ÛÛYK]Nˆš^\™K™]KÝ\[™Ô^Y\’YÎˆ]Ø^TÝ\[™Ô^Y\’YÈJNÃBˆYˆ
ZÛYSX[˜YÙY
H™XÛÜ™ÛX”Ý[T™\Ý[
ÛYKÛYTÝ[KÛYSÝ]ÛÛYJNÃBˆYˆ
X]Ø^SX[˜YÙY
H™XÛÜ™ÛX”Ý[T™\Ý[
]Ø^K]Ø^TÝ[K]Ø^SÝ]ÛÛYJNÃBˆÛÛœÝÛYPY\YHÛYSX[˜YÙYÈ˜[ÙHˆ\]PRPÛX•XÝXÜÊÛYKÛYSÝ]ÛÛYK™^œÙX\ÛÛ‹™^œ›Ý[™
NÃBˆÛÛœÝ]Ø^PY\YH]Ø^SX[˜YÙYÈ˜[ÙHˆ\]PRPÛX•XÝXÜÊ]Ø^K]Ø^SÝ]ÛÛYK™^œÙX\ÛÛ‹™^œ›Ý[™
NÃBˆ›Üˆ
ÛÛœÝÝX[KY\YHÙˆÖÚÛYKÛYPY\YKØ]Ø^K]Ø^PY\YWH\ÈÛÛœÝ
HÃBˆYˆ
XY\YX[Kœ™\]][ÛˆŽ
HÛÛ[YNÃBˆ™^›™]ÜË[œÚY
ÈYˆZK]XÝXÜËIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™KIÝX[KšYX]Nˆ]SX™[
š^\™K™]JKXY[™Nˆ	ÝX[K›˜[Y_HÚ[™ÙHZ\ˆXÝXØ[\›ØXÚ›ÙNˆ	ÝX[K›˜[Y_H[Ý™HÈ	ÝX[K˜ZUXÝXÜÏË™›Ü›X][ÛŸHÚ]H	ÝX[K˜ZUXÝXÜÏË›Y[[]KÓÝÙ\Ø\ÙJ
_HY[[]HY\ˆHY™šXÝ[[‹ˆHX[˜YÙ\ˆ\È\ÚÚ[™ÈHÜ]XYÈX\›ˆH™]š\ÙYÞ\Ý[H]ZXÚÛK˜\Nˆ˜ÛXˆˆJNÃBˆCBˆYˆ
š^\™KšYOOH\Ù\‘š^\™OËšY
HÃBˆ\Ù\‘ÛØ[ÈHš^\™KšÛYPÛX’YOOH™^˜ÛX’YÈš^\™KšÛYQÛØ[Èˆš^\™K˜]Ø^QÛØ[ÎÃBˆÜÛ™[ÛØ[ÈHš^\™KšÛYPÛX’YOOH™^˜ÛX’YÈš^\™K˜]Ø^QÛØ[Èˆš^\™KšÛYQÛØ[ÎÃBˆYˆ
™^œ›Ý[™OOHÙ]Ý\œ™[XYÝYJ™^
Kœ›Ý[™ÈH
HÃBˆÛÛœÝ^\š[™ÐÛÛ˜XÝÈH™^œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOH™^˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈOOHJNÃBˆYˆ
^\š[™ÐÛÛ˜XÝË›[™Ý
HÃBˆÛÛœÝ˜[Y\ÈH^\š[™ÐÛÛ˜XÝËœÛXÙJ
K›X\

^Y\ŠHOˆ^Y\‹›˜[YJKš›Ú[Š‹ŠNÃBˆ›Ý\Ëœ\Ú
ÛÛ˜XÝXY[™Nˆ	Û˜[Y\ßIÙ^\š[™ÐÛÛ˜XÝË›[™ÝˆÈ[™	Ù^\š[™ÐÛÛ˜XÝË›[™ÝHHÝ\œØˆˆŸHØ[ˆX]™H]ÙX\ÛÛˆ[™[›\ÜÈ™]È\›\È\™HYÜ™YY˜
NÃBˆ™^›™]ÜË[œÚY
ÈYˆÛÛ˜XÝ]Ø]ÚIÛ™^œÙX\ÛÛŸKIÛ™^˜ÛX’YX]Nˆ]SX™[
š^\™K™]JKXY[™Nˆ	Ù^\š[™ÐÛÛ˜XÝË›[™ÝHÛÛ˜XÝÈ[\ˆZ\ˆš[˜[YX\˜›ÙNˆ	Û˜[Y\ßIÙ^\š[™ÐÛÛ˜XÝË›[™ÝˆÈ[™	Ù^\š[™ÐÛÛ˜XÝË›[™ÝHHÝ\œØˆˆŸHØ[ˆ™YÛÝX]HÚ]Ý\ˆÛXœÈ\ÈHÙX\ÛÛˆ[™ËˆÜ[ˆÛÛ˜XÝ[ÜÈ™Y›Ü™HHš[˜[X]Ú^K˜\Nˆ˜[œÙ™\ˆˆJNÃBˆCBˆCBˆ›Ý\Ëœ\Ú
\Ù\‘ÛØ[ÈˆÜÛ™[ÛØ[ÈÈ•H™\ÜÚ[™È›ÛÛHX]™\ÈÚ]™YHÚ[Ëˆˆˆ\Ù\‘ÛØ[ÈOOHÜÛ™[ÛØ[ÈÈH\™YX\›™YÚ[ÙY\ÈHÙX\ÛÛˆ[Ýš[™Ëˆˆˆ•HÜ]XYÚ[™H\ÚÙYÈ™\ÜÛ™™^ÙYZËˆŠNÃBˆ›Ý\Ëœ\Ú
	ÚÛYK›˜[Y_H	Ùš^\™KšÛYQÛØ[ßx $ÉÙš^\™K˜]Ø^QÛØ[ßH	Ø]Ø^K›˜[Y_X
NÃBˆYˆ
™\\˜][ÛËœ[ŠH›Ý\Ëœ\Ú
™\\˜][Û‹™™YY˜XÚÊNÃBˆYˆ
\YY[ËœÙXÛÛ™[‘\™XÝ]™H	‰ˆ\YY[‹œÙXÛÛ™[‘\™XÝ]™HOOH˜[[˜ÙYŠH›Ý\Ëœ\Ú
[‹][YH[œÝXÝ[Ûˆ\YYˆ	Ø\YY[‹œÙXÛÛ™[‘\™XÝ]™_K˜
NÃBˆYˆ
\YY[ËœÝXœÝ]][ÛœË›[™Ý
H›Ý\Ëœ\Ú
ÝXœÝ]][Ûˆ[ˆÛÛ\]Yˆ	Ø\YY[‹œÝXœÝ]][ÛœË›[™ÝHÚ[™ÙIØ\YY[‹œÝXœÝ]][ÛœË›[™ÝOOHHÈˆˆˆœÈŸKÚ]X]ÚZ[]\È[™]™[È™XÛÜ™Y˜
NÃBˆYˆ
\Ù\“ÜÛ™[	‰ˆ
Ù]ÛXŠ™^
Kœš]˜[ÈÏÈ×JKš[˜ÛY\Ê\Ù\“ÜÛ™[šY
JH›Ý\Ëœ\Ú
\˜žHÛÛ^ˆ	Ý\Ù\“ÜÛ™[›˜[Y_H\™HÛ™HÙˆ	ÙÙ]ÛXŠ™^
K›˜[Y_IÜÈ\ÝX›\ÚYš]˜[Ë˜
NÃBˆYˆ
X][™Ô^Y\œË›[™Ý
H›Ý\Ëœ\Ú
š\œÝ]X[HX]	ÙX][™Ô^Y\œË›[™ÝOOHHÈˆˆˆœÈŸH›Üˆ	ÙX][™Ô^Y\œËœÛXÙJÊK›X\

^Y\ŠHOˆ^Y\‹›˜[YJKš›Ú[Š‹Š_IÙX][™Ô^Y\œË›[™ÝˆÈÈ[™	ÙX][™Ô^Y\œË›[™ÝHßH[Ü™XˆˆŸK˜
NÃBˆÛÛœÝØÛÜ™\œÈH]Z[Ë™]™[Ë™š[\Š
]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[˜ÛX’YOOH™^˜ÛX’Y
K›X\

]™[
HOˆ]™[œ^Y\“˜[YJK™š[\Š
˜[YJNˆ˜[YH\ÈÝš[™ÈOˆ›ÛÛX[Š˜[YJJNÃBˆYˆ
ØÛÜ™\œË›[™Ý
H›Ý\Ëœ\Ú
ØÛÜ™\œÎˆ	ÜØÛÜ™\œËš›Ú[Š‹Š_K˜
NÃBˆÛÛœÝ›Ü›Y\ÛX”ØÛÜ™\ˆH]Z[Ë™]™[Ë™š[™

]™[
HOˆ]™[\HOOH™ÛØ[ˆ	‰ˆ]™[˜ÛX’YOOH™^˜ÛX’Y	‰ˆ]™[œ^Y\’Y	‰ˆ™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH]™[œ^Y\’Y
OË˜ÛX’\ÝÜžOËœÛÛYJ
™XÛÜ™
HOˆ™XÛÜ™˜ÛX’YOOH\Ù\“ÜÛ™[ËšY	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
JNÃBˆYˆ
›Ü›Y\ÛX”ØÛÜ™\Ëœ^Y\“˜[YH	‰ˆ\Ù\“ÜÛ™[
H›Ý\Ëœ\Ú
	Ù›Ü›Y\ÛX”ØÛÜ™\‹œ^Y\“˜[Y_HØÛÜ™\ÈYØZ[œÝH›Ü›Y\ˆÛX‹	Ý\Ù\“ÜÛ™[›˜[Y_K˜
NÃBˆYˆ
\X\˜[˜ÙSZ[\ÝÛ™\Ë›[™Ý
H›Ý\Ëœ\Ú
	Ø\X\˜[˜ÙSZ[\ÝÛ™\ËœÛXÙJŠK›X\

][JHOˆ	Ú][K›˜[Y_H™XXÚ\È	Ú][K›Z[\ÝÛ™_Hš\œÝ]X[H\X\˜[˜Ù\Ø
Kš›Ú[Šˆ0­ÈŠ_K˜
NÃBˆCBˆCBˆÛÛœÝÝ]ÛÛYHH\Ù\‘ÛØ[ÈˆÜÛ™[ÛØ[ÈÈÚ[ˆˆˆ\Ù\‘ÛØ[ÈOOHÜÛ™[ÛØ[ÈÈ™˜]Èˆˆ›ÜÜÈŽÃBˆYˆ
\Ù\‘š^\™JH™XÛÜ™X[˜YÙ\Ø\™Y\“X]Ú
™^Ý]ÛÛYJNÃBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠH\]TÜ]XYY\“X]Ú™\Ý[
^Y\œÐžPÛX‹™Ù]
™^˜ÛX’Y
HÏÈ×KÝ]ÛÛYK\Ù\”Ý\[™ÖK›X\

^Y\ŠHOˆ^Y\‹šY
K™^X[U[ÈÏÈ‘[˜ÛÝ\˜YÚ[™ÈŠNÃBˆ›Üˆ
ÛÛœÝX]Ú™\Ý[ÙˆRT™\Ý[ÊHÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^X]Ú™\Ý[˜ÛX’Y
NÃBˆ\]PRSX[˜YÙ\Y\”™\Ý[
™^ÛX‹X]Ú™\Ý[œ™\Ý[™^œÙX\ÛÛ‹™^œ›Ý[™X]Ú™\Ý[™]K^Y\œÐžPÛX‹™Ù]
ÛX‹šY
HÏÈ×KX]Ú™\Ý[œÝ\[™Ô^Y\’YÊNÃBˆÚ[™ÙTÝ\Ü\\›Ý˜[
ÛX‹›X[˜YÙ\ˆ‹Ý\Ü\“X]Ú™\ÜÛœÙJÛX‹œ™\]][Û‹X]Ú™\Ý[œ™\Ý[
JNÃBˆCBˆYˆ
\Ù\‘š^\™JHÚ[™ÙTÝ\Ü\\›Ý˜[
Ù]ÛXŠ™^X[˜YÙYÛX’YJK›X[˜YÙ\ˆ‹Ý\Ü\“X]Ú™\ÜÛœÙJÙ]ÛXŠ™^X[˜YÙYÛX’YJKœ™\]][Û‹Ý]ÛÛYJJNÃBˆYˆ
X[˜YÙYÛX’Y
HÃBˆÛÛœÝ\Ù\ÛXˆHÙ]ÛXŠ™^X[˜YÙYÛX’Y
NÃBˆÛÛœÝX]Ú^TÝ[Qš]H˜TÝ[Qš]
\Ù\ÛX‹™˜HÏÈÜ™X]PÛX‘J\Ù\ÛX‹šY\Ù\ÛX‹›˜[YK\Ù\ÛX‹œ™\]][ÛŠK™^œÝ[JNÃBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠH™XÛÜ™ÛX”Ý[T™\Ý[
\Ù\ÛX‹™^œÝ[KÝ]ÛÛYJNÃBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆÝ]ÛÛYHOOHÚ[ˆŠHÃBˆ\Ù\ÛX‹˜›Ø\™\ÝHX]›Z[ŠL\Ù\ÛX‹˜›Ø\™\Ý
ÈÊNÃBˆ\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠL\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
È
NÃBˆ™^›X[˜YÙ\”™\]][ÛˆHX]›Z[ŠL™^›X[˜YÙ\”™\]][Ûˆ
ÈŠNÃBˆ™^Ú[›\ÜÔ[ˆHÃBˆH[ÙHYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆÝ]ÛÛYHOOH™˜]ÈŠHÃBˆ\Ù\ÛX‹˜›Ø\™\ÝHX]›Z[ŠL\Ù\ÛX‹˜›Ø\™\Ý
ÈJNÃBˆ\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠL\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
ÈJNÃBˆ™^Ú[›\ÜÔ[ˆH
™^Ú[›\ÜÔ[ˆÏÈ
H
ÈNÃBˆH[ÙHYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠHÃBˆ\Ù\ÛX‹˜›Ø\™\ÝHX]›X^
\Ù\ÛX‹˜›Ø\™\ÝH
NÃBˆÛÛœÝ˜HH\Ù\ÛX‹™˜HÏÈÜ™X]PÛX‘J\Ù\ÛX‹šY\Ù\ÛX‹›˜[YK\Ù\ÛX‹œ™\]][ÛŠNÃBˆÛÛœÝÝ\Ü\˜XÚÛ\ÚHX]Ú^TÝ[Qš]H	‰ˆÝ\Ü\”Ý[PY™š[š]J˜K™^œÝ[JHLBˆÈ˜KšY[]TÝ™[™ÝHÈˆˆCBˆˆÃBˆÛÛœÝÝ\Ü\”ÚY[HÙ]™\ÜÛœÚXš[]QY™™XÝÊ™^
KœÝ\Ü\ÛÛ™šY[˜ÙTÚY[ÃBˆ\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›X^
\Ù\ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHÈHÝ\Ü\˜XÚÛ\Ú
ÈÝ\Ü\”ÚY[
NÃBˆ™^›X[˜YÙ\”™\]][ÛˆHX]›X^
™^›X[˜YÙ\”™\]][ÛˆHJNÃBˆ™^Ú[›\ÜÔ[ˆH
™^Ú[›\ÜÔ[ˆÏÈ
H
ÈNÃBˆCBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠHÃBˆÛÛœÝXY\œÈHÙ]XY\œÚ\[˜[ZXÜÊ™^
NÃBˆÛÛœÝØ\Z[”Ý\ÜH
XY\œË˜Ø\Z[Ë›X[˜YÙ\”˜\ÜÏÈN
HHŽÈHˆÃBˆÛÛœÝ™\Ý[[œÚ[ÛˆHÝ]ÛÛYHOOHÚ[ˆˆÈLÈHØ\Z[”Ý\ÜˆÝ]ÛÛYHOOH™˜]ÈˆÈHˆ
È
XY\œË˜Ø\Z[Ëœ\œÛÛ˜[]HOOH‘šY\žHˆÈˆˆ
H
ÈX]›Z[ŠX]™›ÛÜŠ
™^Ú[›\ÜÔ[ˆÏÈ
HÈÊJNÃBˆ\Ù\ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›X^
X]›Z[ŠL
\Ù\ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠH
È™\Ý[[œÚ[ÛŠJNÃBˆYˆ
\Ù\ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆH
H›Ý\Ëœ\Ú
‘œ\Ý˜][Ûˆ\ÈÜ™XY[™È›ÝYÚH™\ÜÚ[™È›ÛÛNÈHÝ›Û™È™\ÜÛœÙH\È™YYYÈ™\ÝÜ™H[š]KˆŠNÃBˆ[ÙHYˆ
XY\œË›X]Ú[\XÝHJH›Ý\Ëœ\Ú
•HØ\Z[‰ÜÈXY\œÚ\[™Ý›Û™È^Y\ˆÛÛ›™XÝ[ÛœÈ[YHÝ\[™ÈH^H\ÈH[š]ˆŠNÃBˆ\]SX[˜YÙ\”›ÛZ\Ù\ÐY\“X]Ú
™^Ý]ÛÛYK\Ù\”Ý\[™ÖJNÃBˆCBƒBˆÛÛœÝ\Ù\’ÛYHH›ÛÛX[Š\Ù\‘š^\™H	‰ˆ\Ù\‘š^\™KšÛYPÛX’YOOH™^˜ÛX’Y
NÃBˆÛÛœÝØ]Q\Ý[X]HH\Ý[X]SX]Ú^QØ]J\Ù\ÛXŠNÃBˆÛÛœÝØ]HH\Ù\’ÛYHÈØ]Q\Ý[X]K™Ø]HˆÃBˆÛÛœÝXÝ]™SØ[œÈHÙ]XÝ]™T^Y\“Ø[œÊ™^™^˜ÛX’Y
NÃBˆÛÛœÝ[˜ÛÛZ[™ÓØ[’YÈH™]ÈÙ]
XÝ]™SØ[œË™š[\Š
Ø[ŠHOˆØ[‹›Ø[ÛX’YOOH™^˜ÛX’Y
K›X\

Ø[ŠHOˆØ[‹œ^Y\’Y
JNÃBˆÛÛœÝ^Y\•ØYÙ\ÈH™^œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOH™^˜ÛX’Y	‰ˆZ[˜ÛÛZ[™ÓØ[’YËš\Ê^Y\‹šY
JKœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
NÃBˆÛÛœÝØ[•ØYÙ\ÈHXÝ]™SØ[œËœ™YXÙJ
Ý[KØ[ŠHOˆÃBˆÛÛœÝØ[”^Y\ˆH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOHØ[‹œ^Y\’Y
NÃBˆYˆ
[Ø[”^Y\ŠH™]\›ˆÝ[NÃBˆÛÛœÝÛÛšX][ÛˆHØ[‹ØYÙPÛÛšX][Û”\˜Ù[ÈLÃBˆ™]\›ˆÝ[H
ÈØ[”^Y\‹ØYÙH
ˆ
Ø[‹›Ø[ÛX’YOOH™^˜ÛX’YÈÛÛšX][ÛˆˆHHÛÛšX][ÛŠNÃBˆK
NÃBˆÛÛœÝÝY™•ØYÙ\ÈHÙYZÛSX[˜YÙ[Y[^\›Û
™^\Ù\ÛXŠNÃBˆÛÛœÝØYÙ\ÈH^Y\•ØYÙ\È
ÈØ[•ØYÙ\È
ÈÝY™•ØYÙ\ÎÃBˆÛÛœÝÛÛ˜XÝY[›X[H\Ù\ÛX‹œÜÛœÛÜÛÛ˜XÝÈKœ™YXÙJ
Ý[KÛÛ˜XÝ
HOˆÝ[H
ÈÛÛ˜XÝ˜[›X[
NÃBˆÛÛœÝÜÛœÛÜˆHX]œ›Ý[™

ÛÛ˜XÝY[›X[\Ù\ÛX‹œÜÛœÛÜ[›X[
HÈÙ]Ý\œ™[XYÝYJ™^
Kœ›Ý[™ÊNÃBˆÛÛœÝÛÛ[Y\˜ÚX[[˜ÛÛYHH\Ù\’ÛYHÈ\Ý[X]TÝY][PÛÛ[Y\˜ÚX[[˜ÛÛYJ\Ù\ÛX‹œÝY][K\Ù\ÛX‹œ™\]][ÛŠHˆÃBˆÛÛœÝÜ›Ý[™Õ\ÙY\H\Ù\’ÛYHÈX]œ›Ý[™

\Ù\ÛX‹œÝY][K™Ü›Ý[™ÚÙY\[™Ó]™[H
ˆMŒ
È\Ù\ÛX‹œÝY][KœÙXÝ\š]S]™[H
ˆLŒ
È\Ù\ÛX‹œÝY][K˜[œÜÜX“]™[H
ˆL
È\Ù\ÛX‹œÝY][K˜Ø\”\šÓ]™[H
ˆÌ
È\Ù\ÛX‹œÝY][Kœ]Ú]X[]H
ˆÌ
H
ˆ
\Ù\ÛX‹œÝY][K[™\™›ÛÜ’X][™ÈÈKŒNˆJJHˆÃBˆÛÛœÝ™\^[Y[HX]›Z[Š\Ù\ÛX‹™XX]œ›Ý[™
\Ù\ÛX‹™XÈ
JNÃBˆÛÛœÝ™]HØ]H
ÈÜÛœÛÜˆ
ÈÛÛ[Y\˜ÚX[[˜ÛÛYHHØYÙ\ÈH™\^[Y[HÜ›Ý[™Õ\ÙY\ÃBˆ\Ù\ÛX‹™XOH™\^[Y[ÃBˆ\Ù\ÛX‹˜˜[[˜ÙH
ÏH™]ÃBˆ\Ù\ÛX‹˜[œÙ™\YÙ]HX]›X^
\Ù\ÛX‹˜[œÙ™\YÙ]
ÈX]œ›Ý[™
™]
ˆŒMJJNÃBˆÛÛœÝÛÜ›]HHš^\™\ÖÌOË™]HÏÈŒH[ŒˆŽÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
\Ù\‘š^\™OË™]HÏÈÛÜ›]JKX™[ˆ\Ù\‘š^\™HÈ	Ý\Ù\’ÛYHÈ‘Ø]KÛÛ[Y\˜ÚX[	ˆÜÛœÛÜˆˆˆ]Ø^HX]Ú^HŸH0­ÈØYÙ\È0­È\ÙY\ˆ•ÛÜ›ÙYZÈ0­ÈÜÛœÛÜœÚ\0­ÈØYÙ\È0­È\ÙY\‹[[Ý[ˆ™]JNÃBˆYˆ
\Ù\’ÛYJHÃBˆ\Ù\ÛX‹œÝY][Kœ]ÚÛÛ™][ÛˆHX]›X^
ÍK
\Ù\ÛX‹œÝY][Kœ]ÚÛÛ™][ÛˆÏÈŠHH
\Ù\ÛX‹œÝY][K[™\™›ÛÜ’X][™ÈÈHˆŠH
ÈX]™›ÛÜŠ\Ù\ÛX‹œÝY][K™Ü›Ý[™ÚÙY\[™Ó]™[HÈŠJNÃBˆYˆ
\Ù\ÛX‹œÝY][Kœ]ÚÛÛ™][ÛˆMJH›Ý\Ëœ\Ú
•HÜ›Ý[™ÈX[H™\ÜÈH\™Y]Úˆ™[^Z[™ÈÜˆ˜Z\Ú[™ÈHXZ[[˜[˜ÙH]™[Ú[[ˆŠNÃBˆCBˆÛÛœÝ™\ÜÛœÚXš[]QY™™XÝÈHÙ]™\ÜÛœÚXš[]QY™™XÝÊ™^
NÃBˆÛÛœÝ\Ù\ÛX”Ý[™\™ÈHÙ]ÛX”›Ù™\ÜÚ[Û˜[Ý[™\™Ê™^\Ù\ÛX‹šY
NÃBˆÛÛœÝ\Ù\“ØØ[]Ø^\ÈHÙ]ØØ[›ÛÝ˜[]Ø^QY™™XÝÊ\Ù\ÛX‹™^œÙX\ÛÛŠNÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œË™š[\Š
][JHOˆ][K˜ÛX’YOOH™^˜ÛX’Y
JHÃBˆYˆ
\Ù\‘š^\™JHÃBˆÛÛœÝ›ÛT˜XÝXÙHH
\Ù\“X]Ú\XÚ\[Ëš\Ê^Y\‹šY
HÈKŒMHˆ
H
È
^Y\‹˜Z[š[™Ñ›ØÝ\ÈOOH•XÝXØ[ˆÈˆˆ
NÃBˆYˆ
›ÛT˜XÝXÙHˆ
H^Y\‹œ›ÛQ˜[Z[X\š]HHX]›Z[ŠL
^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJH
È›ÛT˜XÝXÙJNÃBˆÛÛœÝ[œÝXÝ[Û”[ˆH™^š[™]šYX[[œÝXÝ[ÛœÏË–Ü^Y\‹šYNÃBˆYˆ
[œÝXÝ[Û”[ˆ	‰ˆ[œÝXÝ[Û”[‹š[œÝXÝ[ÛˆOOH˜[[˜ÙYˆ	‰ˆ›ÛT˜XÝXÙHˆ
H[œÝXÝ[Û”[‹™˜[Z[X\š]HHX]›Z[ŠL[œÝXÝ[Û”[‹™˜[Z[X\š]H
È›ÛT˜XÝXÙJNÃBˆCBˆÛÛœÝXÚšXØ[[ˆHÈ•XÚšXØ[‹•XÝXØ[‹”\ÚXØ[‹‘š[š\Ú[™È‹‘ÛØ[ÙY\[™È‹‘[™[Y[[È—Kš[˜ÛY\Ê^Y\‹˜Z[š[™Ñ›ØÝ\ÊNÃBˆÛÛœÝXØY[^Q\™XÝÜˆH™\ÜÛœÚXš[]PXš[]J™^˜XØY[^Q]™[ÜY[ŠNÃBˆÛÛœÝ[Ý]ÛØXÚ[™ÈH^Y\‹˜YÙHŒHÈX]›X^
LŒKX]›Z[ŠŒMK
XØY[^Q\™XÝÜˆHL
H
ˆŒMJJHˆÃBˆÛÛœÝ˜Z[š[™ÑÜ›Ý[™›Û\ÈHX]›Z[ŠŒË
\Ù\ÛX‹œÝY][K˜Z[š[™ÐÙ[™S]™[ÏÈ
H
ˆŒÈ
È
\Ù\ÛX‹œÝY][K˜Z[š[™Ô]Ú\Ó]™[ÏÈ
H
ˆŒˆ
È\Ù\ÛX‹˜Z[š[™Ó]™[
ˆŒŠNÃBˆÛÛœÝ^Y\”›Ù™\ÜÚ[Û˜[\ÛHH^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY^Y\‹œ\œÛÛ˜[]JNÃBˆÛÛœÝ›Ù™\ÜÚ[Û˜[\ÛQ˜XÝÜˆHŽH
È^Y\”›Ù™\ÜÚ[Û˜[\ÛHÈLÃBˆÛÛœÝ˜Z[š[™Ð›ÛÜÝH^Y\‹˜Z[š[™Ñ›ØÝ\ÈOOH”™\ÝˆÈˆX]›X^

XÚšXØ[[ˆÈŒÍHˆŒLŠH
È[Ý]ÛØXÚ[™È
È˜Z[š[™ÑÜ›Ý[™›Û\È
È™\ÜÛœÚXš[]QY™™XÝË˜Z[š[™Ð›Û\ÊH
ˆ\Ù\ÛX”Ý[™\™Ë˜Z[š[™Ó][\Y\ˆ
ˆ›Ù™\ÜÚ[Û˜[\ÛQ˜XÝÜŽÃBˆÛÛœÝ˜Z[š[™Õ\™Ù]ÈHRS’S‘×ÐU’P•UWÕT‘ÑUÖÜ^Y\‹˜Z[š[™Ñ›ØÝ\×HÏÈ×NÃBˆÛÛœÝYÙU˜Z[š[™Ñ˜XÝÜˆH^Y\‹˜YÙHLÈÈHˆ^Y\‹˜YÙHNÈKŒMHˆ^Y\‹˜YÙHÈHˆ^Y\‹˜YÙHŽHÈŒˆˆÃBˆÛÛœÝ˜XÚ[]Q˜XÝÜˆHH
ÈX]›Z[Š
\Ù\ÛX‹œÝY][K˜Z[š[™ÐÙ[™S]™[ÏÈ
H
ˆŒH
È
\Ù\ÛX‹œÝY][K˜Z[š[™Ô]Ú\Ó]™[ÏÈ
H
ˆŒˆ
È\Ù\ÛX‹˜Z[š[™Ó]™[
ˆŒMJNÃBˆÛÛœÝÛØXÚ[™Ñ˜XÝÜˆH^Y\‹˜YÙHŒCBˆÈX]›X^
Ž‹X]›Z[ŠKŒNH
È
XØY[^Q\™XÝÜˆHL
H
ˆŒÊJCBˆˆX]›X^
ŽKX]›Z[ŠKŒNH
È™\ÜÛœÚXš[]QY™™XÝË˜Z[š[™Ð›Û\È
ˆŠJNÃBˆYˆ
^Y\‹˜Z[š[™Ñ›ØÝ\ÈOOH”™\Ýˆ	‰ˆYÙU˜Z[š[™Ñ˜XÝÜˆˆ	‰ˆ˜Z[š[™Õ\™Ù]Ë›[™Ý
HÃBˆ^Y\‹˜]šX]QÜ›ÝÝÏÏHßNÃBˆ^Y\‹˜]šX]U˜Z[š[™Ô›ÙÜ™\ÜÈÏÏHßNÃBˆÛÛœÝ˜\Ù[[™HH›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][Û‹^Y\‹˜]šX]QÜ›ÝÝ
NÃBˆÛÛœÝØØ[Ü›ÝÝH^Y\‹˜YÙHHMHÈ\Ù\“ØØ[]Ø^\Ë™X\›QÜ›ÝÝ][\Y\ˆˆNÃBˆÛÛœÝ›ÙÜ™\ÜÔ\”Ù\ÜÚ[ÛˆH
U’P•UWÕRS’S‘×ÔUVÜ^Y\‹˜Z[š[™Ñ›ØÝ\×HÏÈŒLŠH
ˆYÙU˜Z[š[™Ñ˜XÝÜˆ
ˆ˜XÚ[]Q˜XÝÜˆ
ˆÛØXÚ[™Ñ˜XÝÜˆ
ˆ\Ù\ÛX”Ý[™\™Ë˜Z[š[™Ó][\Y\ˆ
ˆ›Ù™\ÜÚ[Û˜[\ÛQ˜XÝÜˆ
ˆØØ[Ü›ÝÝÃBˆ›Üˆ
ÛÛœÝÙ^HÙˆ˜Z[š[™Õ\™Ù]ÊHÃBˆYˆ
˜\Ù[[™VÚÙ^WHHNJHÛÛ[YNÃBˆÛÛœÝ›ÙÜ™\ÜÈH
^Y\‹˜]šX]U˜Z[š[™Ô›ÙÜ™\ÜÖÚÙ^WHÏÈ
H
È›ÙÜ™\ÜÔ\”Ù\ÜÚ[ÛŽÃBˆÛÛœÝX\›™YHX]™›ÛÜŠ›ÙÜ™\ÜÊNÃBˆYˆ
X\›™Yˆ
HÃBˆÛÛœÝ[˜Ü™X\ÙHHX]›Z[ŠX\›™YNHH˜\Ù[[™VÚÙ^WJNÃBˆ^Y\‹˜]šX]QÜ›ÝÝÚÙ^WHH
^Y\‹˜]šX]QÜ›ÝÝÚÙ^WHÏÈ
H
È[˜Ü™X\ÙNÃBˆ^Y\‹˜]šX]U˜Z[š[™Ô›ÙÜ™\ÜÖÚÙ^WHH[˜Ü™X\ÙHX\›™YÈˆ›ÙÜ™\ÜÈHX\›™YÃBˆH[ÙH^Y\‹˜]šX]U˜Z[š[™Ô›ÙÜ™\ÜÖÚÙ^WHH›ÙÜ™\ÜÎÃBˆCBˆCBˆYˆ
^Y\‹˜YÙHŽH	‰ˆ^Y\‹›Ý™\˜[^Y\‹œÝ[X[	‰ˆ˜[™ÛJ
H˜Z[š[™Ð›ÛÜÝ
H^Y\‹›Ý™\˜[
ÏHNÃBˆ^Y\‹˜]šX]\ÈH›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][Û‹^Y\‹˜]šX]QÜ›ÝÝ
NÃBˆ^Y\‹˜[YHHØ[Ý[]T^Y\“X\šÙ]˜[YJ^Y\‹›Ý™\˜[^Y\‹œÝ[X[^Y\‹˜YÙJNÃBˆCBˆYˆ
\Ù\ÛX‹œÝY][Kœ›Ú™XÝ
HÃBˆ\Ù\ÛX‹œÝY][Kœ›Ú™XÝÙYZÜÓYOHNÃBˆYˆ
\Ù\ÛX‹œÝY][Kœ›Ú™XÝÙYZÜÓYH
HÃBˆÛÛœÝ›Ú™XÝH\Ù\ÛX‹œÝY][Kœ›Ú™XÝÃBˆÛÛœÝ\]\ÈH›Ú™XÝ\Ü˜Y\ÎÃBˆØš™XÝ˜\ÜÚYÛŠ\Ù\ÛX‹œÝY][K\]\ÊNÃBˆ\Ù\ÛX‹œÝY][Kœ›Ú™XÝH[ÃBˆ™^›™]ÜË[œÚY
ÈYˆZ[IÑ]K››ÝÊ
_X]Nˆ]SX™[
\Ù\‘š^\™OË™]HÏÈÛÜ›]JKXY[™Nˆ	Ü›Ú™XÝ›˜[Y_HÛÛ\]H]	Ý\Ù\ÛX‹œÝY][K›˜[Y_X›ÙNˆ”Ý\Ü\œÈÙ]Z\ˆš\œÝÛÚÈ\›Ý[™Hš[š\ÚYÜ›Ý[™ˆ‹\NˆœÝY][HˆJNÃBˆCBˆCBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠHÃBˆ™^XÝXØ[˜[Z[X\š]HHX]›Z[ŠL
™^XÝXØ[˜[Z[X\š]HÏÈMJH
ÈK
NÃBˆÛÛœÝXÝ]™TÞ\Ý[HH™^XÝXØ[Þ\Ý[\ÏË™š[™

Þ\Ý[JHOˆÞ\Ý[KšYOOH™^˜XÝ]™UXÝXØ[Þ\Ý[RY
NÃBˆYˆ
XÝ]™TÞ\Ý[JHXÝ]™TÞ\Ý[KXÝXØ[˜[Z[X\š]HH™^XÝXØ[˜[Z[X\š]NÃBˆCBˆYˆ
\Ù\‘š^\™JH™^›X]Ú™\\˜][ÛˆH[™Yš[™YÃBˆYˆ
\Ù\‘š^\™H	‰ˆ[™^›ÝÛ™\œÚ\Ø\™Y\ŠHÃBˆÛÛœÝX›HHÙ]X›J™^\Ù\ÛX‹›XYÝYRY
NÃBˆÛÛœÝÜÚ][ÛˆHX›K™š[™[™^

›ÝÊHOˆ›ÝË˜ÛX’YOOH™^˜ÛX’Y
H
ÈNÃBˆÛÛœÝ^XÝ][Û“][\Y\ˆHŽˆ
È\Ù\ÛX‹œ™\]][ÛˆÈLÃBˆÛÛœÝ™\ÜÐÚ[™ÙHHÝ]ÛÛYHOOHÚ[ˆˆÈNˆÝ]ÛÛYHOOH™˜]ÈˆÈˆLŽÃBˆ™^œ™\ÜÔ™\ÜÝ\™HHX]›X^
X]›Z[ŠL
™^œ™\ÜÔ™\ÜÝ\™HÏÈLŠH
È™\ÜÐÚ[™ÙH
ˆ^XÝ][Û“][\Y\ŠJNÃBˆÛÛœÝÚYÛ˜[ÈHÙ]›Ø\™™\ÜÝ\™TÚYÛ˜[Ê™^
NÃBˆÛÛœÝ™\Ý[™\ÜÝ\™HH
Ý]ÛÛYHOOHÚ[ˆˆÈMËHˆÝ]ÛÛYHOOH™˜]ÈˆÈˆˆJH
ˆ^XÝ][Û“][\Y\ŽÃBˆÛÛœÝÝ\Ü[™Ô™\ÜÝ\™HHÚYÛ˜[Ë™›Ü›H
ÈÚYÛ˜[Ëœ™\ÜÈ
ˆŒˆ
ÈÚYÛ˜[ËœÝ\Ü\œÈ
ˆH
ÈÚYÛ˜[Ëœ^Y\œÈ
ˆÈ
ÈÚYÛ˜[Ë™™\ÜÚ[™Ô›ÛÛH
ˆMH
ÈÚYÛ˜[Ë˜›Ø\™
ˆMH
ÈÚYÛ˜[Ë™^XÝ][ÛœÈ
ˆŽÃBˆ™^œ™\ÜÝ\™HHX]›X^
X]›Z[ŠL
™^œ™\ÜÝ\™HÏÈN
H
È™\Ý[™\ÜÝ\™H
ÈÝ\Ü[™Ô™\ÜÝ\™JJNÃBˆYˆ
ÚYÛ˜[Ëœ^Y\œÈHÊH›Ý\Ëœ\Ú
”Ù[š[Üˆ^Y\œÉÈ˜\ÜÚ]HX[˜YÙ\ˆ\ÈÝË™YXÚ[™ÈHX[IÜÈ™[YYˆ[™[˜Ü™X\Ú[™È›Ø\™ÛÛ˜Ù\›‹ˆŠNÃBˆYˆ
Ý]ÛÛYHOOHÚ[ˆˆ	‰ˆ
™^œ™\ÜÔ™\ÜÝ\™HÏÈ
HHM
HÃBˆ™^›™]ÜË[œÚY
ÈYˆ™\ÜËIÑ]K››ÝÊ
_X]Nˆ]SX™[
\Ù\‘š^\™K™]JKXY[™Nˆ™\Ý[Èœš[™ÈÚ\œ\ˆØÜ][žH]	Ý\Ù\ÛX‹›˜[Y_X›ÙNˆ”Ý\Ü\œÈ[™ØØ[™\Ü\œÈ\™H\ÚÚ[™ÈÚ]\ˆHÝ\œ™[[ˆØ[ˆ[]™\ˆHÛX‰ÜÈÙX\ÛÛˆ\™Ù]ˆ‹\Nˆœ™\ÜÈ‹\™Ù[ˆ
™^œ™\ÜÔ™\ÜÝ\™HÏÈ
HHÌJNÃBˆCBˆÛÛœÝÜÛ™[HÙ]ÛXŠ™^\Ù\‘š^\™KšÛYPÛX’YOOH™^˜ÛX’YÈ\Ù\‘š^\™K˜]Ø^PÛX’Yˆ\Ù\‘š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝØÛÜ™HH	Ý\Ù\‘ÛØ[ßx $ÉÛÜÛ™[ÛØ[ßXÃBˆÛÛœÝXY[™HH	Ý\Ù\ÛX‹›˜[Y_H	Ý\Ù\‘ÛØ[ÈˆÜÛ™[ÛØ[ÈÈ˜˜XÚÈ[[Û™ÈHÚ[›™\œÈˆˆ\Ù\‘ÛØ[ÈOOHÜÛ™[ÛØ[ÈÈœÚ\™HHÚ[ÈˆˆœÝY™™\ˆHÙ]˜XÚÈŸXÃBˆ™^›\Ý™\ÜHÈš^\™RYˆ\Ù\‘š^\™KšY™\Ý[ˆØÛÜ™KXY[™K›Ý\ÈNÃBˆ™^›™]ÜË[œÚY
ÈYˆX]ÚIÑ]K››ÝÊ
_X]Nˆ]SX™[
\Ù\‘š^\™K™]JKXY[™K›ÙNˆ	Ý\Ù\‘ÛØ[ÈˆÜÛ™[ÛØ[ÈÈ•šXÝÜžHYÈˆˆ\Ù\‘ÛØ[ÈOOHÜÛ™[ÛØ[ÈÈ•H˜]ÈX]™\Èˆˆ•HY™X]X]™\ÈŸHHÛXˆ	ÜÜÚ][ÛˆOOHHÈÜÙˆHX›Hˆˆ[ˆ	ÜÜÚ][ÛŸIÜÜÚ][ÛˆOOHˆÈ›™ˆˆÜÚ][ÛˆOOHÈÈœ™ˆˆŸHXÙXK˜\Nˆ›X]ÚˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆYˆ

™^œ™\ÜÝ\™HÏÈ
HHš]˜]P›Ø\™Û\˜[˜ÙJ\Ù\ÛXŠJHÃBˆ™^[™[\ÞYYHYNÃBˆ[™X[˜YÙ\Ø\™Y\\Ú[Y[
™^‘\ÛZ\ÜÙY‹™^œ›Ý[™
NÃBˆ™^›X[˜YÙ\ÛÛ˜XÝH[ÃBˆ™^›™]ÜË[œÚY
ÈYˆØXÚÙYIÑ]K››ÝÊ
_X]Nˆ]SX™[
\Ù\‘š^\™K™]JKXY[™Nˆ	Û™^›X[˜YÙ\ŸHX]™\È	Ý\Ù\ÛX‹›˜[Y_X›ÙNˆY\ˆ™]šY]Ú[™ÈHÛX‰ÜÈ™\Ý[ËYYXHØÜ][žKÝ\Ü\ˆÛÛ™šY[˜ÙH[™™\ÜÚ[™Ë\›ÛÛH[ÛÙH›Ø\™\È[™YHX[˜YÙ\‰ÜÈ[\™Kˆ‹\Nˆ˜ÛXˆ‹\™Ù[ˆYHJNÃBˆCBˆH[ÙHYˆ
\Ù\‘š^\™H	‰ˆ™^›ÝÛ™\œÚ\Ø\™Y\ŠHÃBˆÛÛœÝX›HHÙ]X›J™^\Ù\ÛX‹›XYÝYRY
NÃBˆÛÛœÝÜÚ][ÛˆHX›K™š[™[™^

›ÝÊHOˆ›ÝË˜ÛX’YOOH™^˜ÛX’Y
H
ÈNÃBˆÛÛœÝÜÛ™[HÙ]ÛXŠ™^\Ù\‘š^\™KšÛYPÛX’YOOH™^˜ÛX’YÈ\Ù\‘š^\™K˜]Ø^PÛX’Yˆ\Ù\‘š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝ™\Ý[X™[HÝ]ÛÛYHOOHÚ[ˆˆÈÚ[ˆˆˆÝ]ÛÛYHOOH™˜]ÈˆÈ™˜]Èˆˆ™Y™X]ŽÃBˆÛÛœÝXY[™HH	Ý\Ù\ÛX‹›˜[Y_H	ÛÝ]ÛÛYHOOHÚ[ˆˆÈ˜ÛZ[HHÚ[ˆˆˆÝ]ÛÛYHOOH™˜]ÈˆÈœÚ\™HHÚ[ÈˆˆœÝY™™\ˆHY™X]ŸXÃBˆÛÛœÝX[˜YÙ\ˆH\Ù\ÛX‹œÝY™Ë™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠOË›˜[YHÏÈHØ\™]ZÙ\ˆÝY™ˆŽÃBˆÛÛœÝ™\Ü›Ý\ÈHØ	ÛX[˜YÙ\ŸHYHš\œÝX[HYØZ[œÝ	ÛÜÛ™[›˜[Y_K˜	Ý\Ù\ÛX‹›˜[Y_H\™H	ÜÜÚ][ÛˆOOHHÈÜÙˆHX›Hˆˆ	ÜÜÚ][ÛŸIÜÜÚ][ÛˆOOHˆÈ›™ˆˆÜÚ][ÛˆOOHÈÈœ™ˆˆŸH[ˆHXYÝYXK˜‹‹››Ý\×NÃBˆ™^›\Ý™\ÜHÈš^\™RYˆ\Ù\‘š^\™KšY™\Ý[ˆ	Ý\Ù\‘ÛØ[ßx $ÉÛÜÛ™[ÛØ[ßXXY[™K›Ý\Îˆ™\Ü›Ý\ÈNÃBˆ™^›™]ÜË[œÚY
ÈYˆÝÛ™\‹[X]ÚIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™KIÝ\Ù\‘š^\™KšYX]Nˆ]SX™[
\Ù\‘š^\™K™]JKXY[™K›ÙNˆ	ÛX[˜YÙ\ŸHX[˜YÙYHX]ÚˆHÛXˆ	Ü™\Ý[X™[OOH™Y™X]ˆÈ›ÜÝˆˆ™\Ý[X™[OOH™˜]ÈˆÈ™™]ÈˆˆÛÛˆŸH	Ý\Ù\‘ÛØ[ßx $ÉÛÜÛ™[ÛØ[ßH[™Ú]	ÜÜÚ][ÛˆOOHHÈÜˆˆ[ˆ	ÜÜÚ][ÛŸIÜÜÚ][ÛˆOOHˆÈ›™ˆˆÜÚ][ÛˆOOHÈÈœ™ˆˆŸHXÙXK˜\Nˆ›X]Ú‹ÛÝ\˜ÙNˆÛXˆ™\Ü‹™[XXš[]NˆL™[]YÛX’YÎˆÝ\Ù\ÛX‹šYÜÛ™[šYHJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆH[ÙHÃBˆ™^›\Ý™\ÜH[ÃBˆCBˆH[ÙHÃBˆÛÛœÝš^\™\ÐžPÛXˆH™]ÈX\Ýš[™Ëš^\™V×OŠ
NÃBˆ›Üˆ
ÛÛœÝš^\™HÙˆš^\™\ÊHÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆÙš^\™KšÛYPÛX’Yš^\™K˜]Ø^PÛX’YJHÃBˆÛÛœÝÛX‘š^\™\ÈHš^\™\ÐžPÛX‹™Ù]
ÛX’Y
HÏÈ×NÃBˆÛX‘š^\™\Ëœ\Ú
š^\™JNÃBˆš^\™\ÐžPÛX‹œÙ]
ÛX’YÛX‘š^\™\ÊNÃBˆCBˆCBˆ›Üˆ
ÛÛœÝØÛX’YÛX‘š^\™\×HÙˆš^\™\ÐžPÛXŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^ÛX’Y
NÃBˆÛÛœÝÛYQš^\™HHÛX‘š^\™\Ë™š[™

š^\™JHOˆš^\™KšÛYPÛX’YOOHÛX’Y
NÃBˆÛÛœÝØ[œÈHÙ]XÝ]™T^Y\“Ø[œÊ™^ÛX’Y
NÃBˆÛÛœÝØ[”^Y\’YÈH™]ÈÙ]
Ø[œË™š[\Š
Ø[ŠHOˆØ[‹›Ø[ÛX’YOOHÛX’Y
K›X\

Ø[ŠHOˆØ[‹œ^Y\’Y
JNÃBˆÛÛœÝ^Y\•ØYÙ\ÈH^Y\œÐžPÛX‹™Ù]
ÛX’Y
OË™š[\Š
^Y\ŠHOˆ[Ø[”^Y\’YËš\Ê^Y\‹šY
JKœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
HÏÈÃBˆÛÛœÝØ[•ØYÙ\ÈHØ[œËœ™YXÙJ
Ý[KØ[ŠHOˆÃBˆÛÛœÝ^Y\ˆH^Y\œÐžRY™Ù]
Ø[‹œ^Y\’Y
NÃBˆYˆ
\^Y\ŠH™]\›ˆÝ[NÃBˆ™]\›ˆÝ[H
È^Y\‹ØYÙH
ˆ
Ø[‹›Ø[ÛX’YOOHÛX’YÈØ[‹ØYÙPÛÛšX][Û”\˜Ù[ˆLHØ[‹ØYÙPÛÛšX][Û”\˜Ù[
HÈLÃBˆK
NÃBˆÛÛœÝÜÛœÛÜ[›X[H
ÛX‹œÜÛœÛÜÛÛ˜XÝÈÏÈ×JKœ™YXÙJ
Ý[KÛÛ˜XÝ
HOˆÝ[H
ÈÛÛ˜XÝ˜[›X[
HÛX‹œÜÛœÛÜ[›X[ÃBˆÛÛœÝÜÛœÛÜ’[˜ÛÛYHHX]œ›Ý[™
ÜÛœÛÜ[›X[ÈXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
Kœ›Ý[™ÊNÃBˆÛÛœÝØ]R[˜ÛÛYHHÛYQš^\™HÈ\Ý[X]SX]Ú^QØ]JÛXŠK™Ø]HˆÃBˆÛÛœÝÛÛ[Y\˜ÚX[[˜ÛÛYHHÛYQš^\™HÈ\Ý[X]TÝY][PÛÛ[Y\˜ÚX[[˜ÛÛYJÛX‹œÝY][KÛX‹œ™\]][ÛŠHˆÃBˆÛÛœÝÜ›Ý[™Õ\ÙY\HÛYQš^\™HÈX]œ›Ý[™


ÛX‹œÝY][K™Ü›Ý[™ÚÙY\[™Ó]™[ÏÈJH
ˆMŒ
È
ÛX‹œÝY][KœÙXÝ\š]S]™[ÏÈJH
ˆLŒ
È
ÛX‹œÝY][K˜[œÜÜX“]™[ÏÈ
H
ˆL
È
ÛX‹œÝY][K˜Ø\”\šÓ]™[ÏÈ
H
ˆÌ
ÈÛX‹œÝY][Kœ]Ú]X[]H
ˆÌ
H
ˆ
ÛX‹œÝY][K[™\™›ÛÜ’X][™ÈÈKŒNˆJJHˆÃBˆÛÛœÝ™\^[Y[HX]›Z[ŠÛX‹™XX]œ›Ý[™
ÛX‹™XÈ
JNÃBˆÛÛœÝ™]HØ]R[˜ÛÛYH
ÈÜÛœÛÜ’[˜ÛÛYH
ÈÛÛ[Y\˜ÚX[[˜ÛÛYHH^Y\•ØYÙ\ÈHØ[•ØYÙ\ÈHÙYZÛSX[˜YÙ[Y[^\›Û
™^ÛXŠHH™\^[Y[HÜ›Ý[™Õ\ÙY\ÃBˆÛX‹™XOH™\^[Y[ÃBˆÛX‹˜˜[[˜ÙH
ÏH™]ÃBˆÛX‹˜[œÙ™\YÙ]HX]›X^
ÛX‹˜[œÙ™\YÙ]
ÈX]œ›Ý[™
™]
ˆŒMJJNÃBˆYˆ
ÛYQš^\™JHÛX‹œÝY][Kœ]ÚÛÛ™][ÛˆHX]›X^
ÍK
ÛX‹œÝY][Kœ]ÚÛÛ™][ÛˆÏÈŠHH
ÛX‹œÝY][K[™\™›ÛÜ’X][™ÈÈHˆŠH
ÈX]™›ÛÜŠ
ÛX‹œÝY][K™Ü›Ý[™ÚÙY\[™Ó]™[ÏÈJHÈŠJNÃBˆCBˆ™^›\Ý™\ÜH[ÃBˆCBˆYˆ
X[˜YÙYÛX’Y
H™Yœ™\ÚÛX›Ø\™YÙ[™J™^
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
Z[š\šY\Ð]›Ý[™Ý\š\Ê^Y\‹šY
H
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HH
HÛÛ[YNÃBˆ^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈHX]›X^
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈHHJNÃBˆYˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈOOH
H^Y\‹š[š\žHH[ÃBˆCBˆÛÛœÝÛXœÕ]^YYH™]ÈÙ]
š^\™\Ë™›]X\

š^\™JHOˆÙš^\™KšÛYPÛX’Yš^\™K˜]Ø^PÛX’YJJNÃBˆÛÛœÝÝ[™\™ÐžT^YYÛXˆH™]ÈX\
Ë‹‹˜ÛXœÕ]^YYK›X\

ÛX’Y
HOˆØÛX’YÙ]ÛX”›Ù™\ÜÚ[Û˜[Ý[™\™Ê™^ÛX’Y^Y\œÐžPÛXŠWJJNÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
\^Y\‹˜ÛX’YXÛXœÕ]^YYš\Ê^Y\‹˜ÛX’Y
JHÛÛ[YNÃBˆÛÛœÝÝ[™\™ÈHÝ[™\™ÐžT^YYÛX‹™Ù]
^Y\‹˜ÛX’Y
HNÃBˆÛÛœÝ›Ù™\ÜÚ[Û˜[™XÛÝ™\žHHX]œ›Ý[™


^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY^Y\‹œ\œÛÛ˜[]JJHHŒ
HÈJNÃBˆÛÛœÝ™XÛÝ™\žHHX]›X^
K
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HˆÈLˆ^Y\‹˜Z[š[™Ñ›ØÝ\ÈOOH”™\ÝˆÈˆMŠH
ÈÝ[™\™Ëœ™XÛÝ™\žPY\ÝY[
È›Ù™\ÜÚ[Û˜[™XÛÝ™\žNÃBˆ^Y\‹˜ÛÛ™][ÛˆHX]›Z[ŠL
^Y\‹˜ÛÛ™][ÛˆÏÈL
H
È™XÛÝ™\žJNÃBˆCBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆÛÛœÝÙ\™YÛX’YH^Y\‹˜ÛX’YÃBˆYˆ
\Ý\Ü[œÚ[ÛœÐ]›Ý[™Ý\š\Ê^Y\‹šY
H\Ù\™YÛX’YXÛXœÕ]^YYš\ÊÙ\™YÛX’Y
H
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HH
HÛÛ[YNÃBˆ^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈHX]›X^
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈHHJNÃBˆYˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈOOH	‰ˆÙ\™YÛX’YOOH™^˜ÛX’Y
H™^›™]ÜË[œÚY
ÈYˆÝ\Ü[œÚ[Û‹\Ù\™YIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™KIÜ^Y\‹šYX]Nˆ]SX™[
š^\™\Ë™š[™

š^\™JHOˆš^\™KšÛYPÛX’YOOHÙ\™YÛX’Yš^\™K˜]Ø^PÛX’YOOHÙ\™YÛX’Y
OË™]HÏÈÙ]Ø[[™\‘]J™^
JKXY[™Nˆ	Ü^Y\‹›˜[Y_H™]\›œÈœ›ÛHÝ\Ü[œÚ[Û˜›ÙNˆ	Ü^Y\‹›˜[Y_H\ÈÙ\™YHÝ\Ü[œÚ[Ûˆ[™\È]˜Z[X›H›ÜˆÙ[XÝ[ÛˆYØZ[‹˜\Nˆ›X]ÚˆJNÃBˆCBˆYˆ
XÝ\X]Ú^H	‰ˆ™^œ›Ý[™OOHŒÊHÚ[][]PRUÚ[\•˜[œÙ™\•Ú[™ÝÊ™^
NÃBˆ™^˜Ø[[™\‘]HH\Ù\‘š^\™OË™]HÏÈš^\™\ÖÌOË™]HÏÈ™^˜Ø[[™\‘]NÃBˆX^X™QÙ[™\˜]R[˜ÛÛZ[™Õ˜[œÙ™\šY
™^™^˜Ø[[™\‘]KÚ[][][Û”ÙYY
NÃBˆYˆ
ÛY\ÝXÐÝ\X]Ú^H	‰ˆÝ\›Ý[™OOH[™Yš[™Y
HÃBˆÛÛœÝ^YYÝ\š^\™\ÈHš^\™\Ë™š[\Š
š^\™JHOˆš^\™Kœ^YY
NÃBˆYˆ
^YYÝ\š^\™\Ë›[™Ý	‰ˆ[™^›™]ÜËœÛÛYJ
][JHOˆ][KšYOOHÝ\\›Ý[™IÛ™^œÙX\ÛÛŸKIØÝ\›Ý[™X
JHÃBˆÛÛœÝÚÛÝÝ]ÈH^YYÝ\š^\™\Ë™š[\Š
š^\™JHOˆš^\™KšÛYT[˜[Y\ÈOOH[™Yš[™Y
K›[™ÝÃBˆÛÛœÝ›ÝX›HHË‹‹œ^YYÝ\š^\™\×KœÛÜ

š\œÝÙXÛÛ™
HOˆX]˜XœÊ
ÙXÛÛ™šÛYQÛØ[ÈÏÈ
HH
ÙXÛÛ™˜]Ø^QÛØ[ÈÏÈ
JHHX]˜XœÊ
š\œÝšÛYQÛØ[ÈÏÈ
HH
š\œÝ˜]Ø^QÛØ[ÈÏÈ
JJVÌNÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆÝ\\›Ý[™IÛ™^œÙX\ÛÛŸKIØÝ\›Ý[™XBˆ]Nˆ]SX™[
š^\™\ÖÌOË™]HÏÈ™^˜Ø[[™\‘]HÏÈÙ]Ø[[™\‘]J™^
JKBˆXY[™Nˆ	Û™^™ÛY\ÝXÐÝ\Ë›˜[YHÏÈ“˜][Û˜[Ý\ŸH›Ý[™	ØÝ\›Ý[™H\ÈÛÛ\]XBˆ›ÙNˆ	Ü^YYÝ\š^\™\Ë›[™ÝHY\È\™HXÚYY	ÜÚÛÝÝ]ÈÈ[˜ÛY[™È	ÜÚÛÝÝ]ßH[˜[HÚÛÝ[Ý]	ÜÚÛÝÝ]ÈOOHHÈˆˆˆœÈŸXˆˆŸK‰Û›ÝX›HÈHÚY\ÝX\™Ú[ˆØ\È	ÙÙ]ÛXŠ™^›ÝX›KšÛYQÛØ[ÈHˆ›ÝX›K˜]Ø^QÛØ[ÈHÈ›ÝX›KšÛYPÛX’Yˆ›ÝX›K˜]Ø^PÛX’Y
K›˜[Y_IÜÈ	ÓX]˜XœÊ
›ÝX›KšÛYQÛØ[ÈÏÈ
HH
›ÝX›K˜]Ø^QÛØ[ÈÏÈ
J_KYÛØ[Ú[‹˜ˆˆŸXBˆ\Nˆ›X]Ú‹BˆÛÝ\˜ÙNˆ™^™ÛY\ÝXÐÝ\Ë›˜[YKBˆ™[XXš[]NˆLBˆ™[]YÛX’YÎˆ›ÝX›HÈÛ›ÝX›KšÛYPÛX’Y›ÝX›K˜]Ø^PÛX’YHˆ[™Yš[™YBˆJNÃBˆCBˆY˜[˜ÙQÛY\ÝXÐÝ\›Ý[™
™^Ý\›Ý[™
NÃBˆH[ÙHYˆ
ÛÛ[™[[Ý\X]Ú^H	‰ˆÝ\›Ý[™OOH[™Yš[™Y
HÃBˆÛÛœÝ^YYÛÛ[™[[š^\™\ÈHš^\™\Ë™š[\Š
š^\™JHOˆš^\™Kœ^YY
NÃBˆÛÛœÝÛÛ\]][Û“˜[YHHš^\™\Ë™š[™

š^\™JHOˆš^\™K˜ÛÛ\]][ÛˆOOH˜ÛÛ[™[[XÝ\ŠOË˜ÛÛ\]][Û“˜[YHÏÈÛÛ[™[[Ý\ŽÃBˆYˆ
^YYÛÛ[™[[š^\™\Ë›[™Ý	‰ˆ[™^›™]ÜËœÛÛYJ
][JHOˆ][KšYOOHÛÛ[™[[\›Ý[™IÛ™^œÙX\ÛÛŸKIØÛÛ\]][Û“˜[Y_KIØÝ\›Ý[™X
JHÃBˆÛÛœÝÚÛÝÝ]ÈH^YYÛÛ[™[[š^\™\Ë™š[\Š
š^\™JHOˆš^\™KšÛYT[˜[Y\ÈOOH[™Yš[™Y
K›[™ÝÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆÛÛ[™[[\›Ý[™IÛ™^œÙX\ÛÛŸKIØÛÛ\]][Û“˜[Y_KIØÝ\›Ý[™XBˆ]Nˆ]SX™[
š^\™\ÖÌOË™]HÏÈ™^˜Ø[[™\‘]HÏÈÙ]Ø[[™\‘]J™^
JKBˆXY[™Nˆ	ØÛÛ\]][Û“˜[Y_H0­È	ÐÓÓ•S‘S•SÔÕQÑWÓSQTÖÓX]›X^
Ý\›Ý[™HJW_H™\Ý[ØBˆ›ÙNˆ	Ü^YYÛÛ[™[[š^\™\Ë›[™ÝHY\È[ˆH	ØÛÛ\]][Û“˜[Y_HÙ\™HÛÛ\]Y	ÜÚÛÝÝ]ÈÈÚ]	ÜÚÛÝÝ]ßHXÚYYžH[˜[Y\ØˆˆŸKˆÚ[›™\œÈY˜[˜ÙHÈH™^ÝYÙK˜Bˆ\Nˆ›X]Ú‹BˆÛÝ\˜ÙNˆÛÛ\]][Û“˜[YKBˆ™[XXš[]NˆLBˆJNÃBˆCBˆY˜[˜ÙPÛÛ[™[[›Ý[™
™^Ý\›Ý[™
NÃBˆH[ÙH™^œ›Ý[™
ÏHNÃBˆÙ]QYT^Y\“Ø[œÊ™^
NÃBˆ™^˜XÝ]™SX]ÚH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆš[š\ÚX[˜YÙYX]Ú
Ø\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ]™HHØ\™Y\‹˜XÝ]™SX]ÚÃBˆYˆ
[]™HZ\ÓX[˜YÙYX]ÚÛÛ\]J]™JJH™]\›ˆØ\™Y\ŽÃBˆ™]\›ˆ^SX]Ú^JØ\™Y\‹]™KœÙYY]™Kœ[‹]™JNÃBŸCBƒB™[˜Ý[Ûˆ^[Ù™•Ú[›™\ŠØ\™Y\ŽˆØ\™Y\‹XYÝYRYˆXYÝYRYX›Nˆ™]\›•\O\[ÙˆÙ]X›O‹XÙ\Îˆ[X™\–×JHÃBˆÛÛœÝØ[™Y]\ÈHX›K™š[\Š
Ë[™^
HOˆXÙ\Ëš[˜ÛY\Ê[™^
ÈJJNÃBˆ™]\›ˆØ[™Y]\ËœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆÛÛœÝ˜][™ÈH
ÛX’YˆÝš[™Ë›ÝÎˆ
\[ÙˆØ[™Y]\ÊVÛ[X™\—JHOˆÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹ÛX’Y
NÃBˆÛÛœÝÛØ[Y™™\™[˜ÙHH›ÝË™ÛØ[Ñ›ÜˆH›ÝË™ÛØ[ÐYØZ[œÝÃBˆÛÛœÝÙX\ÛÛ•YPœ™XZÈHÝX›TÙYY
	ØØ\™Y\‹œÙX\ÛÛŸN‰ÛXYÝYRYN‰ØÛX’YX
H	HLÈLÃBˆ™]\›ˆ›ÝËœÚ[È
ÈÛX‹œ™\]][Ûˆ
ˆ
ÈÛØ[Y™™\™[˜ÙH
ˆŒ
ÈÙX\ÛÛ•YPœ™XZÈ
ˆÎÃBˆNÃBˆ™]\›ˆ˜][™ÊÙXÛÛ™˜ÛX’YÙXÛÛ™
HH˜][™Êš\œÝ˜ÛX’Yš\œÝ
NÃBˆJVÌOË˜ÛX’YÃBŸCBƒB™[˜Ý[ÛˆXZÙT™YÚ[Û˜[[˜[
Ø\™Y\ŽˆØ\™Y\‹XYÝYRYˆ›˜][Û˜[[›Üˆ›˜][Û˜[\ÛÝ]‹ÙX\ÛÛŽˆ[X™\‹[™^ˆ[X™\‹™YÚ[Û˜[ÛÛH˜[ÙJNˆÈÛXŽˆÛXŽÈ^Y\œÎˆ^Y\–×HHÃBˆÛÛœÝ›ÜHXYÝYRYOOH›˜][Û˜[[›ÜŽÃBˆÛÛœÝ™YÚ[Û˜[XYÝYRYH›ÜÈœ™YÚ[Û˜[[›Üˆˆœ™YÚ[Û˜[\ÛÝ]ŽÃBˆÛÛœÝ[˜[[™^H[™^
È
™YÚ[Û˜[ÛÛÈˆ
NÃBˆÛÛœÝ˜\Ù\ÈH›ÜBˆÈÈ“[ÜÜÙšY[‹Ø[\œÚ]È‹\Ú˜[šÈ‹”›ÛÚÙ™[‹œ˜XÚÙ[˜žH‹‘™[œšYÙH‹’Ú\šÜÝXY‹‘Ü™^Z]™[ˆ‹“[ÛˆÜ›ÜÜÈ‹\›™]ÜœH‹’\Ù™[‹”Ý]™[^H™XXÚ‹’Ù[[Ý]‹•Ü™[˜›Ü›ÝYÚ‹•Ú]Ù[‹[\ˆ™XÚÈ—CBˆˆÈ‘™\››ZYÚ‹Ü˜[›Y\™H‹]™\Ûˆ‹’^™[ÚXÚÈ‹‘[\ÝXY‹”ÛÝ]Y\™H‹™[Ü‹‘ÛÜœÙYšY[‹‘[˜ÛÛX™H‹”›ÜÙ[[™È‹”Ü[X™\ˆ‹•Ú[ÝÈÜ›ÜÜÈ‹“X\›[ˆ]X^H‹’]™[œÝÝÈ‹“X[ÝÈÝÛˆ‹œšX\˜žH—NÃBˆÛÛœÝ˜\ÙPÚ]HH˜\Ù\ÖÊÙX\ÛÛˆ
ˆÈ
È[˜[[™^
H	H˜\Ù\Ë›[™ÝNÃBˆÛÛœÝÚ]HHÙX\ÛÛˆˆHÈ	Ø˜\ÙPÚ]_H	ÖÈ”šYÙH‹Ü›ÜÜÈ‹”]X^H‹‘ÝÛˆ‹‘Ø]H‹”™XXÚ—VÊ
ÙX\ÛÛˆHŠH
ˆH
È[˜[[™^
H	H—_Xˆ˜\ÙPÚ]NÃBˆÛÛœÝYH	Ü™YÚ[Û˜[ÛÛÈœ™YÚ[Û˜[\ÛÛˆˆ™™YY\ˆŸKIÛ›ÜÈ›ˆˆˆœÈŸKIÜÙX\ÛÛŸKIÚ[™^
È_XÃBˆÛÛœÝÝY™š^HÈ]]XÈ‹•ÝÛˆ‹”›Ý™\œÈ‹•[š]Y‹Ú]H‹[š[Ûˆ‹›Ü›ÝYÚ‹•Ø[™\™\œÈ‹ÛÝ[H‹’\˜›Ý\ˆ‹”˜[™Ù\œÈ‹•˜[H‹”˜Z[Ø^H‹”Ù[š^—VÊ
ÙX\ÛÛˆ
È[˜[[™^
H
ˆÊH	HMNÃBˆÛÛœÝ˜[YHH	ØÚ]_H	ÜÝY™š^XÃBˆÛÛœÝ[\]HHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹›XYÝYRYOOHXYÝYRY
HNÃBˆÛÛœÝÛÛÜœÈHÖÈˆÍ˜Lˆ‹ˆÙNYLÍˆ—KÈˆÎXØˆ‹ˆÙMØØÍH—KÈˆÌÍYŽÈ‹ˆÙY™NY—KÈˆÍ˜ÍMŽˆ‹ˆÙNYˆ—WVÊÙX\ÛÛˆ
È[™^
H	HH\ÈÜÝš[™ËÝš[™×NÃBˆÛÛœÝ™YÚ[ÛˆH›ÜÈÈ“›ÜÙ\Ý‹–[ÜšÜÚ\™H‹“›ÜX\Ý‹“›ÜZY[™È—VÚ[™^	HHˆÈ”ÛÝ]X\Ý‹”ÛÝ]ÛØ\Ý‹“Û™Ûˆ‹”ÛÝ]Ù\Ý—VÚ[™^	HNÃBˆÛÛœÝÜÛœÛÜˆH	ØÚ]_HÛÛ[][š]H\ÝÃBˆÛÛœÝÝY™”Ý\HTÑWÐÓP—ÔÕQ‘—ÐÓÕS•
ÈX]›X^
ÙX\ÛÛˆHŠH
ˆMˆ
È
›ÜÈˆ
H
È[˜[[™^
ˆLŽÃBˆÛÛœÝ\œÛÛ›™[HÜ™X]PÛX”\œÛÛ›™[
Y˜[YKÝY™”Ý\
NÃBˆÛÛœÝÛXŽˆÛXˆHÃBˆ‹‹œÝXÝ\™YÛÛ™J[\]JKBˆYBˆÚÜ˜[YNˆYBˆ˜[YKBˆÚ]KBˆXYÝYRYˆ™YÚ[Û˜[ÛÛÈ™YÚ[Û˜[XYÝYRYˆXYÝYRYBˆ™YÚ[Û‹BˆÛÝ[žNˆ‘[™Û[™‹BˆÛÛÜœËBˆ™\]][ÛŽˆŒˆ
È
[™^	HÊKBˆ\™Ù]ÜÚ][ÛŽˆMËBˆ›Ý[™YYX\ŽˆNL
È

ÙX\ÛÛˆ
ˆH
È[™^
ˆLÊH	HL
KBˆšXÚÛ˜[YNˆ›ÜÈH]Y[ˆˆˆHÜ˜Ú\™Y[ˆ‹Bˆš[Îˆ	Û˜[Y_H™\™\Ù[	ØÚ]_H[™HÝ\œ›Ý[™[™ÈÛÛ[][š]Y\Ëˆ›Ý[™Y[ˆ	ÌNL
È

ÙX\ÛÛˆ
ˆH
È[˜[[™^
ˆLÊH	HL
_KHÛXˆ	Ü™YÚ[Û˜[ÛÛÈ™[\ˆH™YÚ[Û˜[\˜[ZYY\ˆYX\œÈÙˆ›Û[Y\‹[Y›ÛÝ˜[ˆˆ™X\›™Y›Û[Ý[Ûˆ›ÝYÚH™YÚ[Û˜[\˜[ZYŸKˆØØ[\™\ˆ	ÜÜÛœÛÜŸH›ÝÈ[È[HZÙHH™^Ý\[ˆ	Ü™YÚ[ÛŸK˜Bˆš]˜[Îˆ×KBˆ\ÝÜžNˆÞÈYX\ŽˆNL
È

ÙX\ÛÛˆ
ˆH
È[˜[[™^
ˆLÊH	HL
K]NˆÛXˆ›Ý[™Y‹]Z[ˆ	Û˜[Y_H\™H\ÝX›\ÚYÈ™\™\Ù[	ØÚ]_K˜KÈYX\ŽˆŒˆ
ÈÙX\ÛÛ‹]Nˆ™YÚ[Û˜[ÛÛÈ”™YÚ[Û˜[XYÝYH[žHˆˆH™YÚ[Û˜[œ™XZÝ›ÝYÚ‹]Z[ˆ™YÚ[Û˜[ÛÛÈ	Û˜[Y_H›Ú[ˆH™YÚ[Û˜[\˜[ZY[™™YÚ[ˆZ\ˆš\œÝ[XYÝYHØ[\ZYÛ‹˜ˆ	Û˜[Y_HÚ[ˆ›Û[Ý[Ûˆœ›ÛHH™YÚ[Û˜[XYÝY\È[™›Ú[ˆH˜][Û˜[XYÝYH\˜[ZY˜WKBˆ˜[[˜ÙNˆLÌBˆ˜[œÙ™\YÙ]ˆLWÌBˆØYÙPYÙ]ˆÌ—ÌBˆXˆBˆ›Ø\™\Ýˆ‹BˆÝ\Ü\ÛÛ™šY[˜ÙNˆ‹BˆÜÛœÛÜ‹BˆÜÛœÛÜ[›X[ˆLWÌBˆÜÛœÛÜ“Ù™™\Žˆ[BˆÜÛœÛÜÛÛ˜XÝÎˆÞÈYˆ™YY\‹\ÜÛœÛÜ‹IÚYXÛÛ\[žNˆÜÛœÛÜ‹ÛÝˆœÚ\‹[›X[ˆLWÌYX\œÔ™[XZ[š[™ÎˆKÚYÛ™YÙX\ÛÛŽˆÙX\ÛÛˆWKBˆÜÛœÛÜ“Ù™™\œÎˆ×KBˆXØY[^S]™[ˆKBˆ˜Z[š[™Ó]™[ˆKBˆØÛÝ]]™[ˆKBˆZUXÝXÜÎˆÜ™X]PRPÛX•XÝXÜÊYŒŠKBˆÝÛ™\•ÙX[ˆBˆÝY™Žˆ\œÛÛ›™[œÝY™‹Bˆ›Ø\™ˆ\œÛÛ›™[˜›Ø\™Bˆ˜YÙNˆÜ™X]PÛX˜YÙJYÛÛÜœËNL
È

ÙX\ÛÛˆ
ˆH
È[˜[[™^
ˆLÊH	HL
JKBˆÝY][NˆÃBˆ‹‹œÝXÝ\™YÛÛ™J[\]KœÝY][JK˜[YNˆ	ØÚ]_H\šØØ\XÚ]NˆWÌL
È[˜[[™^
ˆMKY\œÎˆKÝ[™[™ÎˆYK›ÛÙŽˆ“Ü[ˆÚÞH‹ÛÜ›™\œÎˆ˜[ÙKÙX]Îˆ˜[ÙK›Þ\Îˆ‹›ÛÙYÚÎˆ‹]Ú]X[]Nˆ‹˜Z[˜YÙNˆKBˆÝ[™Y\œÎˆÈ›ÜˆKX\ÝˆKÛÝ]ˆKÙ\ÝˆHKÛÜ›™\”Ý[™ÎˆÈ›ÜÙ\Ýˆ˜[ÙK›ÜX\Ýˆ˜[ÙKÛÝ]Ù\Ýˆ˜[ÙKÛÝ]X\Ýˆ˜[ÙHKÚ]TÙ][™ÎˆÙ]ÝY][TÚ]TÙ][™ÊYÚ]K‘[™Û[™ŠKXÜ]Z\™Y[™ˆ×K›Ú™XÝˆ[BˆKBˆNÃBˆÛÛœÝÜÚ][ÛœÎˆÜÚ][Û–×HHÈ‘ÒÈ‹‘ÒÈ‹‘Qˆ‹‘Qˆ‹‘Qˆ‹‘Qˆ‹‘Qˆ‹“RQ‹“RQ‹“RQ‹“RQ‹“RQ‹‘•Ñ‹‘•Ñ‹‘•Ñ‹‘•Ñ‹‘•Ñ‹“RQ—NÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
Y
JNÃBˆÛÛœÝ^Y\œÈHÜÚ][ÛœË›X\

ÜÚ][Û‹^Y\’[™^
HOˆÜ™X]T^Y\Š	ÚYKIÔÝš[™Ê^Y\’[™^
ÈJKœYÝ\
‹ŒŠ_XYÜÚ][Û‹Ì˜[™ÛK‘[™Û[™‹ŽN
JNÃBˆ™]\›ˆÈÛX‹^Y\œÈNÃBŸCBƒB™[˜Ý[Ûˆ\Q[™Û\Ú›Û[Ý[ÛœÐ[™™[YØ][ÛœÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ›Ü›Y\“XYÝY\ÈH™]ÈX\
Ø\™Y\‹˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYÛX‹›XYÝYRYJJNÃBˆÛÛœÝX›\ÈH™]ÈX\XYÝYRY™]\›•\O\[ÙˆÙ]X›OŠ
NÃBˆ›Üˆ
ÛÛœÝXYÝYHÙˆS‘ÓTÒÓPQÕQTÊHX›\ËœÙ]
XYÝYKšYÙ]X›JØ\™Y\‹XYÝYKšY
JNÃBˆÛÛœÝYÐ]H
XYÝYRYˆXYÝYRYXÙ\Îˆ[X™\–×JHOˆXÙ\Ë›X\

XÙJHOˆX›\Ë™Ù]
XYÝYRY
OË–ÜXÙHHWOË˜ÛX’Y
K™š[\Š
Y
NˆY\ÈÝš[™ÈOˆ›ÛÛX[ŠY
JNÃBˆÛÛœÝ^SÙ™ˆH
XYÝYRYˆXYÝYRYXÙ\Îˆ[X™\–×JHOˆÃBˆÛÛœÝÚ[›™\ˆH^[Ù™•Ú[›™\ŠØ\™Y\‹XYÝYRYX›\Ë™Ù]
XYÝYRY
HÏÈ×KXÙ\ÊNÃBˆ™]\›ˆÚ[›™\ˆÈÝÚ[›™\—Hˆ×NÃBˆNÃBˆÛÛœÝ›Û[ÝYH™]ÈX\XYÝYRYÝš[™Ö×OŠÃBˆÈœ™[ZY\ˆ‹Ë‹‹šYÐ]
˜Ú[\[ÛœÚ\‹ÌK—JK‹‹œ^SÙ™Š˜Ú[\[ÛœÚ\‹ÌËK‹ËJWWKBˆÈ˜Ú[\[ÛœÚ\‹Ë‹‹šYÐ]
›XYÝYK[Û™H‹ÌK—JK‹‹œ^SÙ™Š›XYÝYK[Û™H‹ÌËK—JWWKBˆÈ›XYÝYK[Û™H‹Ë‹‹šYÐ]
›XYÝYK]ÛÈ‹ÌK‹×JK‹‹œ^SÙ™Š›XYÝYK]ÛÈ‹ÍK‹×JWWKBˆÈ›XYÝYK]ÛÈ‹Ë‹‹šYÐ]
›˜][Û˜[‹ÌWJK‹‹œ^SÙ™Š›˜][Û˜[‹Ì‹ËK‹×JWWKBˆÈ›˜][Û˜[‹Ë‹‹šYÐ]
›˜][Û˜[[›Ü‹ÌWJK‹‹œ^SÙ™Š›˜][Û˜[[›Ü‹Ì‹ËK‹×JK‹‹šYÐ]
›˜][Û˜[\ÛÝ]‹ÌWJK‹‹œ^SÙ™Š›˜][Û˜[\ÛÝ]‹Ì‹ËK‹×JWWKBˆÈ›˜][Û˜[[›Ü‹×WKBˆÈ›˜][Û˜[\ÛÝ]‹×WKBˆJNÃBˆÛÛœÝ™[YØ]YH™]ÈX\XYÝYRYÝš[™Ö×OŠÃBˆÈœ™[ZY\ˆ‹YÐ]
œ™[ZY\ˆ‹ÌNNKŒJWKBˆÈ˜Ú[\[ÛœÚ\‹YÐ]
˜Ú[\[ÛœÚ\‹ÌŒ‹ŒËJWKBˆÈ›XYÝYK[Û™H‹YÐ]
›XYÝYK[Û™H‹ÌŒKŒ‹ŒËJWKBˆÈ›XYÝYK]ÛÈ‹YÐ]
›XYÝYK]ÛÈ‹ÌŒËJWKBˆÈ›˜][Û˜[‹YÐ]
›˜][Û˜[‹ÌŒKŒ‹ŒËJWKBˆÈ›˜][Û˜[[›Ü‹YÐ]
›˜][Û˜[[›Ü‹ÌŒKŒ‹ŒËJWKBˆÈ›˜][Û˜[\ÛÝ]‹YÐ]
›˜][Û˜[\ÛÝ]‹ÌŒKŒ‹ŒËJWKBˆJNÃBƒBˆ›Üˆ
ÛÛœÝÛXYÝYRYY×HÙˆ›Û[ÝY
HÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆYÊHÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYHXYÝYRYÃBˆCBˆ›Üˆ
ÛÛœÝÛXYÝYR[™^XYÝYWHÙˆS‘ÓTÒÓPQÕQTË™[šY\Ê
JHÃBˆYˆ
XYÝYR[™^
HÃBˆÛÛœÝÝÛˆH™[YØ]Y™Ù]
XYÝYKšY
HÏÈ×NÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆÝÛŠHÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYHS‘ÓTÒÓPQÕQTÖÛXYÝYR[™^
ÈWKšYÃBˆCBˆCBƒBˆÛÛœÝ˜][Û˜[™[YØ]YH™[YØ]Y™Ù]
›˜][Û˜[ŠHÏÈ×NÃBˆÛÛœÝÙ[ÙÜ˜\XØ[S›ÜH˜][Û˜[™[YØ]Y›X\

Y
HOˆÙ]ÛXŠØ\™Y\‹Y
JK™š[\Š
ÛXŠHOˆÛ›Ü[ÜšßZY[™ÚK\Ý
ÛX‹œ™YÚ[ÛŠJK›X\

ÛXŠHOˆÛX‹šY
NÃBˆÛÛœÝ›Ü›Ý[™HË‹‹™Ù[ÙÜ˜\XØ[S›ÜœÛXÙJŠK‹‹›˜][Û˜[™[YØ]Y™š[\Š
Y
HOˆYÙ[ÙÜ˜\XØ[S›Üš[˜ÛY\ÊY
JKœÛXÙJX]›X^
ˆHÙ[ÙÜ˜\XØ[S›Ü›[™Ý
JWNÃBˆÛÛœÝÛÝ]›Ý[™H˜][Û˜[™[YØ]Y™š[\Š
Y
HOˆ[›Ü›Ý[™š[˜ÛY\ÊY
JKœÛXÙJŠNÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆ›Ü›Ý[™
HÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYH›˜][Û˜[[›ÜŽÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆÛÝ]›Ý[™
HÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYH›˜][Û˜[\ÛÝ]ŽÃBƒBˆÛÛœÝ™\XÙ[Y[YÎˆÝš[™Ö×HH×NÃBˆÛÛœÝ™YY\”›Û[ÝYH™]ÈX\XYÝYRYÝš[™Ö×OŠ
NÃBˆ›Üˆ
ÛÛœÝXYÝYRYÙˆÈ›˜][Û˜[[›Ü‹›˜][Û˜[\ÛÝ]—H\ÈÛÛœÝ
HÃBˆÛÛœÝ™YÚ[Û˜[XYÝYRYHXYÝYRYOOH›˜][Û˜[[›ÜˆÈœ™YÚ[Û˜[[›Üˆˆœ™YÚ[Û˜[\ÛÝ]ŽÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆ™[YØ]Y™Ù]
XYÝYRY
HÏÈ×JHÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYH™YÚ[Û˜[XYÝYRYÃBƒBˆËÈ›Û[ÝHÛˆH™YY\ˆX›H[™™\[š\Ú]È]X[H™YÚ[Û˜[šY[BˆËÈY\ˆH›Ý\ˆ™\ÝÛXœÈ[Ý™H\[™HÚ^]Y\ˆÚY\È›ÜÝÛ‹ƒBˆÛÛœÝ™YÚ[Û˜[X›TÜÚ][ÛˆH™]ÈX\
Ù]X›JØ\™Y\‹™YÚ[Û˜[XYÝYRY
K›X\

›ÝË[™^
HOˆÜ›ÝË˜ÛX’Y[™^JJNÃBˆÛÛœÝ™YÚ[Û˜[Ø[™Y]\ÈHØ\™Y\‹˜ÛXœÃBˆ™š[\Š
ÛXŠHOˆ›Ü›Y\“XYÝY\Ë™Ù]
ÛX‹šY
HOOH™YÚ[Û˜[XYÝYRY	‰ˆÛX‹›XYÝYRYOOH™YÚ[Û˜[XYÝYRY
CBˆ›X\

ÛXŠHOˆÃBˆÛÛœÝÙ[š[ÜœÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHN	‰ˆ\^Y\‹œ™]\™Y
NÃBˆÛÛœÝÜ]XYÝ™[™ÝHÙ[š[ÜœË›[™ÝÈÙ[š[ÜœËœ™YXÙJ
Ý[^Y\ŠHOˆÝ[
È^Y\‹›Ý™\˜[
HÈÙ[š[ÜœË›[™ÝˆÃBˆ™]\›ˆÈÛX‹ØÛÜ™NˆÛX‹œ™\]][Ûˆ
ˆˆ
ÈÜ]XYÝ™[™ÝX›TÜÚ][ÛŽˆ™YÚ[Û˜[X›TÜÚ][Û‹™Ù]
ÛX‹šY
HÏÈ[X™\‹“PVÔÐQ‘WÒS•QÑTˆNÃBˆJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝX›TÜÚ][ÛˆHÙXÛÛ™X›TÜÚ][ÛˆÙXÛÛ™œØÛÜ™HHš\œÝœØÛÜ™Hš\œÝ˜ÛX‹›˜[YK›ØØ[PÛÛ\\™JÙXÛÛ™˜ÛX‹›˜[YJHš\œÝ˜ÛX‹šY›ØØ[PÛÛ\\™JÙXÛÛ™˜ÛX‹šY
JNÃBˆÛÛœÝ›Û[ÝYœ›ÛT™YÚ[ÛˆH™YÚ[Û˜[Ø[™Y]\ËœÛXÙJ
K›X\

ÈÛXˆJHOˆÛX‹šY
NÃBˆ›Üˆ
ÛÛœÝÛX’YÙˆ›Û[ÝYœ›ÛT™YÚ[ÛŠHÙ]ÛXŠØ\™Y\‹ÛX’Y
K›XYÝYRYHXYÝYRYÃBƒBˆÛÛœÝ˜XØ[˜ÚY\ÈHX]›X^
H›Û[ÝYœ›ÛT™YÚ[Û‹›[™Ý
NÃBˆÛÛœÝ›Û[ÝYÜ”™\XÙYHË‹‹œ›Û[ÝYœ›ÛT™YÚ[Û—NÃBˆ›Üˆ
][™^HÈ[™^˜XØ[˜ÚY\ÎÈ[™^
ÏHJHÃBˆÛÛœÝ[˜[HXZÙT™YÚ[Û˜[[˜[
Ø\™Y\‹XYÝYRYØ\™Y\‹œÙX\ÛÛˆ
ÈK›Û[ÝYœ›ÛT™YÚ[Û‹›[™Ý
È[™^
NÃBˆØ\™Y\‹˜ÛXœËœ\Ú
[˜[˜ÛXŠNÃBˆØ\™Y\‹œ^Y\œËœ\Ú
‹‹™[˜[œ^Y\œÊNÃBˆ›Üˆ
ÛÛœÝ\œÛÛˆÙˆË‹‹Š[˜[˜ÛX‹œÝY™ˆÏÈ×JK‹‹Š[˜[˜ÛX‹˜›Ø\™ÏÈ×JWJHØ\™Y\‹œÝY™Ú[™Ù\ÈVÜ\œÛÛ‹šYHH[˜[˜ÛX‹šYÃBˆ™\XÙ[Y[YËœ\Ú
[˜[˜ÛX‹›˜[YJNÃBˆ›Û[ÝYÜ”™\XÙYœ\Ú
[˜[˜ÛX‹šY
NÃBˆCBˆÛÛœÝÝ\œ™[™YY\”Ú^™HHØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹›XYÝYRYOOH™YÚ[Û˜[XYÝYRY
K›[™ÝÃBˆÛÛœÝ™YY\•˜XØ[˜ÚY\ÈHX]›X^
XYÝYQYš[š][ÛŠ™YÚ[Û˜[XYÝYRY
K˜ÛXœÈHÝ\œ™[™YY\”Ú^™JNÃBˆ›Üˆ
][™^HÈ[™^™YY\•˜XØ[˜ÚY\ÎÈ[™^
ÏHJHÃBˆÛÛœÝ[˜[HXZÙT™YÚ[Û˜[[˜[
Ø\™Y\‹XYÝYRYØ\™Y\‹œÙX\ÛÛˆ
ÈK[™^YJNÃBˆØ\™Y\‹˜ÛXœËœ\Ú
[˜[˜ÛXŠNÃBˆØ\™Y\‹œ^Y\œËœ\Ú
‹‹™[˜[œ^Y\œÊNÃBˆ›Üˆ
ÛÛœÝ\œÛÛˆÙˆË‹‹Š[˜[˜ÛX‹œÝY™ˆÏÈ×JK‹‹Š[˜[˜ÛX‹˜›Ø\™ÏÈ×JWJHØ\™Y\‹œÝY™Ú[™Ù\ÈVÜ\œÛÛ‹šYHH[˜[˜ÛX‹šYÃBˆ™\XÙ[Y[YËœ\Ú
[˜[˜ÛX‹›˜[YJNÃBˆCBˆ™YY\”›Û[ÝYœÙ]
XYÝYRY›Û[ÝYÜ”™\XÙY
NÃBˆCBˆ›Üˆ
ÛÛœÝÛXˆÙˆØ\™Y\‹˜ÛXœÊHÃBˆÛÛœÝÛXYÝYRYH›Ü›Y\“XYÝY\Ë™Ù]
ÛX‹šY
NÃBˆYˆ
[ÛXYÝYRYÛXYÝYRYOOHÛX‹›XYÝYRY
HÛÛ[YNÃBˆÛÛœÝÛXYÝYHHÛXYÝYRYœÝ\ÕÚ]
œ™YÚ[Û˜[HŠHÈ”™YÚ[Û˜[Ý\ÈˆˆXYÝYQYš[š][ÛŠÛXYÝYRY
K›˜[YNÃBˆÛÛœÝ™]ÓXYÝYHHÛX‹›XYÝYRYœÝ\ÕÚ]
œ™YÚ[Û˜[HŠHÈ”™YÚ[Û˜[Ý\ÈˆˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
K›˜[YNÃBˆÛÛœÝÛY\ˆHÛXYÝYRYœÝ\ÕÚ]
œ™YÚ[Û˜[HŠHÈÈˆXYÝYQYš[š][ÛŠÛXYÝYRY
KY\ŽÃBˆÛÛœÝ™]ÕY\ˆHÛX‹›XYÝYRYœÝ\ÕÚ]
œ™YÚ[Û˜[HŠHÈÈˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
KY\ŽÃBˆÛÛœÝ›Û[ÝY\H™]ÕY\ˆÛY\ŽÃBˆÛÛœÝYX\ˆHŒˆ
ÈØ\™Y\‹œÙX\ÛÛˆHNÃBˆÛX‹š\ÝÜžHÏÏH×NÃBˆÛX‹š\ÝÜžKœ\Ú
ÈYX\‹]Nˆ›Û[ÝY\È”›Û[Ý[ÛˆÛÛˆˆˆ”™[YØ][ÛˆÛÛ™š\›YY‹]Z[ˆ	ØÛX‹›˜[Y_H[Ý™Hœ›ÛHH	ÛÛXYÝY_HÈH	Û™]ÓXYÝY_H›ÜˆH	ÞYX\ˆ
È_x $ÉÔÝš[™ÊYX\ˆ
ÈŠKœÛXÙJLŠ_HÙX\ÛÛ‹˜JNÃBˆCBˆ™]\›ˆÈ›Û[ÝY™[YØ]Y™\XÙ[Y[YË™YY\”›Û[ÝYNÃBŸCBƒB™[˜Ý[Ûˆ\UÛÜ››Û[Ý[ÛœÐ[™™[YØ][ÛœÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝÛÝ[žHHÙ]ÛXŠØ\™Y\ŠK˜ÛÝ[žNÃBˆYˆ
XÛÝ[žHÛÝ[žHOOH‘[™Û[™ŠH™]\›ˆ[ÃBˆÛÛœÝÜHÓÔ“ÓPQÕQTË™š[™

XYÝYJHOˆXYÝYK˜ÛÝ[žHOOHÛÝ[žH	‰ˆXYÝYKY\ˆOOHJNÃBˆÛÛœÝÙXÛÛ™HÓÔ“ÓPQÕQTË™š[™

XYÝYJHOˆXYÝYK˜ÛÝ[žHOOHÛÝ[žH	‰ˆXYÝYKY\ˆOOHŠNÃBˆYˆ
]Ü\ÙXÛÛ™
H™]\›ˆ[ÃBˆÛÛœÝÜX[\ÈHØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹›XYÝYRYOOHÜšY
NÃBˆÛÛœÝÙXÛÛ™X[\ÈHØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹›XYÝYRYOOHÙXÛÛ™šY
NÃBˆYˆ
ÜX[\Ë›[™ÝOOHÜ˜ÛXœÈÙXÛÛ™X[\Ë›[™ÝOOHÙXÛÛ™˜ÛXœÊH™]\›ˆ[ÃBƒBˆÛÛœÝ›Û[ÝYYÈHÙ]X›JØ\™Y\‹ÙXÛÛ™šY
KœÛXÙJÙXÛÛ™œ›Û[Ý[Û”XÙ\ÊK›X\

›ÝÊHOˆ›ÝË˜ÛX’Y
NÃBˆÛÛœÝ™[YØ]YYÈHÙ]X›JØ\™Y\‹ÜšY
KœÛXÙJ]Üœ™[YØ][Û”XÙ\ÊK›X\

›ÝÊHOˆ›ÝË˜ÛX’Y
NÃBˆ›Üˆ
ÛÛœÝYÙˆ›Û[ÝYYÊHÙ]ÛXŠØ\™Y\‹Y
K›XYÝYRYHÜšYÃBˆ›Üˆ
ÛÛœÝYÙˆ™[YØ]YYÊHÙ]ÛXŠØ\™Y\‹Y
K›XYÝYRYHÙXÛÛ™šYÃBƒBˆÛÛœÝYX\ˆHŒˆ
ÈØ\™Y\‹œÙX\ÛÛˆHNÃBˆ›Üˆ
ÛÛœÝYÙˆË‹‹œ›Û[ÝYYË‹‹œ™[YØ]YY×JHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\‹Y
NÃBˆÛX‹š\ÝÜžHÏÏH×NÃBˆÛÛœÝ›Û[ÝYH›Û[ÝYYËš[˜ÛY\ÊY
NÃBˆÛX‹š\ÝÜžKœ\Ú
ÃBˆYX\‹Bˆ]Nˆ›Û[ÝYÈ”›Û[Ý[ÛˆÛÛˆˆˆ”™[YØ][ÛˆÛÛ™š\›YY‹Bˆ]Z[ˆ›Û[ÝYBˆÈ	ØÛX‹›˜[Y_Hš[š\Ú[ˆH›Û[Ý[ÛˆXÙH[ˆH	ÜÙXÛÛ™›˜[Y_H[™[Ý™HÈH	ÝÜ›˜[Y_H›Üˆ	ÞYX\ˆ
È_x $ÉÔÝš[™ÊYX\ˆ
ÈŠKœÛXÙJLŠ_K˜Bˆˆ	ØÛX‹›˜[Y_Hš[š\Ú[ˆH™[YØ][ÛˆXÙH[ˆH	ÝÜ›˜[Y_H[™[Ý™HÈH	ÜÙXÛÛ™›˜[Y_H›Üˆ	ÞYX\ˆ
È_x $ÉÔÝš[™ÊYX\ˆ
ÈŠKœÛXÙJLŠ_K˜BˆJNÃBˆCBˆ™]\›ˆÈÛÝ[žK›Û[ÝYYË™[YØ]YYÈNÃBŸCBƒB˜ÛÛœÝ‘SRQT—ÓPQÕQWÑSUWÔÔS‘H—ÌÌÌÃB˜ÛÛœÝ‘SRQT—ÓPQÕQWÑSUWÕÑRQÒÈHÌKŒM‹KŒKKŒKKŽMŽNÃBƒB™[˜Ý[Ûˆ™[ZY\“XYÝYUÜÚ^
Ø\™Y\ŽˆØ\™Y\ŠHÃBˆ™]\›ˆØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹›XYÝYRYOOHœ™[ZY\ˆŠCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™œ™\]][ÛˆHš\œÝœ™\]][Ûˆš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JCBˆœÛXÙJŠNÃBŸCBƒB™[˜Ý[Ûˆ[™™[ZY\“XYÝYSÝÛ™\œÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝÜÚ^H™[ZY\“XYÝYUÜÚ^
Ø\™Y\ŠNÃBˆÛÛœÝÙZYÚÝ[H‘SRQT—ÓPQÕQWÑSUWÕÑRQÒËœ™YXÙJ
Ý[KÙZYÚ
HOˆÝ[H
ÈÙZYÚ
NÃBˆÛÛœÝ[ØØ][ÛœÈH™]ÈX\Ýš[™Ë[X™\Š
NÃBˆÜÚ^™›Ü‘XXÚ

ÛX‹[™^
HOˆÃBˆÛÛœÝ[ØØ][ÛˆHX]œ›Ý[™
‘SRQT—ÓPQÕQWÑSUWÔÔS‘
ˆ‘SRQT—ÓPQÕQWÑSUWÕÑRQÒÖÚ[™^HÈÙZYÚÝ[
NÃBˆ[ØØ][ÛœËœÙ]
ÛX‹šY[ØØ][ÛŠNÃBˆÛX‹›ÝÛ™\•ÙX[HX]›X^
ÛX‹›ÝÛ™\•ÙX[ÏÈÌNMKL‹KËWVÚ[™^H
ˆWÌÌÌ
NÃBˆÛX‹˜˜[[˜ÙH
ÏH[ØØ][ÛŽÃBˆÛX‹˜[œÙ™\YÙ]
ÏH[ØØ][ÛŽÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
JHÃBˆØ\™Y\‹™š[˜[˜ÙK[œÚY
È]NˆŒH[‹X™[ˆ”™[ZY\ˆXYÝYHÝÛ™\œÚ\˜[œÙ™\ˆ[™‹[[Ý[ˆ[ØØ][ÛˆJNÃBˆCBˆJNÃBˆ›Üˆ
ÛÛœÝÛXˆÙˆØ\™Y\‹˜ÛXœË™š[\Š
][JHOˆ][K›XYÝYRYOOHœ™[ZY\ˆˆ	‰ˆX[ØØ][ÛœËš\Ê][KšY
JJHÃBˆÛÛœÝ[™\ÝY[HŒ—ÌÌ
ÈX]œ›Ý[™
ÛX‹œ™\]][Ûˆ
ˆÌ
NÃBˆÛX‹›ÝÛ™\•ÙX[HX]›X^
ÛX‹›ÝÛ™\•ÙX[ÏÈWÌÌÌ
NÃBˆÛX‹˜˜[[˜ÙH
ÏH[™\ÝY[ÃBˆÛX‹˜[œÙ™\YÙ]
ÏH[™\ÝY[ÃBˆCBˆ™]\›ˆ[ØØ][ÛœÎÃBŸCBƒB™[˜Ý[ÛˆÙXZÙ\ÝÙ[š[Ü”ÜÚ][ÛŠØ\™Y\ŽˆØ\™Y\‹ÛXŽˆÛXŠHÃBˆÛÛœÝÛÝÎˆ™XÛÜ™ÜÚ][Û‹[X™\ˆHÈÒÎˆKQŽˆRQˆ•ÑˆˆNÃBˆÛÛœÝÙ[š[ÜˆHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHN	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HOOH
NÃBˆ™]\›ˆ
Øš™XÝšÙ^\ÊÛÝÊH\ÈÜÚ][Û–×JKœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆÛÛœÝÝ™[™ÝH
ÜÚ][ÛŽˆÜÚ][ÛŠHOˆÃBˆÛÛœÝ^Y\œÈHÙ[š[Ü‹™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÜÚ][ÛŠKœÛÜ

KŠHOˆ‹›Ý™\˜[HK›Ý™\˜[
KœÛXÙJÛÝÖÜÜÚ][Û—JNÃBˆ™]\›ˆ^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹›Ý™\˜[
HÈÛÝÖÜÜÚ][Û—NÃBˆNÃBˆ™]\›ˆÝ™[™Ý
š\œÝ
HHÝ™[™Ý
ÙXÛÛ™
NÃBˆJVÌNÃBŸCBƒB™[˜Ý[Ûˆ[]U˜[œÙ™\‘™YJ^Y\ŽˆÈ˜[YNˆ[X™\ˆK™[XZ[š[™ÐYÙ]ˆ[X™\‹ÛÝÓYˆ[X™\ŠHÃBˆÛÛœÝX\šÙ]šXÙHHX]œ›Ý[™
^Y\‹˜[YH
ˆÌÈWÌÌ
H
ˆWÌÌÃBˆÛÛœÝ™\Ù\™Q›Ü“]\ˆHX]›X^
ÛÝÓYHJH
ˆ—ÌÌÃBˆ™]\›ˆX]›Z[ŠX\šÙ]šXÙKX]›X^
™[XZ[š[™ÐYÙ]H™\Ù\™Q›Ü“]\ŠJNÃBŸCBƒB™[˜Ý[ÛˆÚ[\•˜[œÙ™\‘™YJ^Y\ŽˆÈ˜[YNˆ[X™\ˆKY\Žˆ[X™\ŠHÃBˆÛÛœÝ][\Y\œÈHÌL‹K‹KKKÍKMKNÃBˆ™]\›ˆX]œ›Ý[™
^Y\‹˜[YH
ˆ
][\Y\œÖÓX]›X^
KX]›Z[ŠËY\ŠJHHWHÏÈ
HÈWÌ
H
ˆWÌÃBŸCBƒB™[˜Ý[Ûˆš[™ÛÜ›™XÜZ]Y[\™Ù]
BˆØ\™Y\ŽˆØ\™Y\‹BˆÛXŽˆÛX‹Bˆ˜[™ÛNˆ

HOˆ[X™\‹Bˆ\ÙY^Y\’YÎˆÙ]Ýš[™Ï‹Bˆ™Y™\œ™YÜÚ][ÛŽˆÜÚ][Û‹BˆZ[š[][SÝ™\˜[ˆ[X™\‹BˆX^[][SÝ™\˜[ˆ[X™\‹BˆX^[][Q™YNˆ[X™\‹BˆšXÙNˆ
^Y\Žˆ›Û“[X›O™]\›•\O\[ÙˆÙ]ÛÜ›^Y\‘]Z[ÏŠHOˆ[X™\‹BŠHÃBˆÛÛœÝ^\Ý[™ÒYÈH™]ÈÙ]
Ø\™Y\‹œ^Y\œË›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝÜ[ÛœÎˆÈ^Y\Žˆ›Û“[X›O™]\›•\O\[ÙˆÙ]ÛÜ›^Y\‘]Z[ÏŽÈ™YNˆ[X™\ŽÈØÛÜ™Nˆ[X™\ˆV×HH×NÃBˆ›Üˆ
]][\HÈ][\ŒŒÈ][\
ÏHJHÃBˆÛÛœÝÛÜ›[™^HX]™›ÛÜŠ˜[™ÛJ
H
ˆÓÔ“Ñ’T”ÕÕPSWÐÓÕS•
NÃBˆÛÛœÝØ[™Y]HHÙ]ÛÜ›^Y\‘]Z[ÊÛÜ›IÔÝš[™ÊÛÜ›[™^
ÈJKœYÝ\
KŒŠ_X
NÃBˆYˆ
XØ[™Y]HØ[™Y]K˜YÙHNØ[™Y]K˜YÙHˆÌHØ[™Y]K›Ý™\˜[Z[š[][SÝ™\˜[Ø[™Y]K›Ý™\˜[ˆX^[][SÝ™\˜[
HÛÛ[YNÃBˆYˆ
XØ[™Y]K˜ÛX’YØ[™Y]K˜ÛX’YOOHÛX‹šY
\ÓX[˜YÙYÛXŠØ\™Y\‹Ø[™Y]K˜ÛX’Y
H	‰ˆØ[™Y]K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
H^\Ý[™ÒYËš\ÊØ[™Y]KšY
H\ÙY^Y\’YËš\ÊØ[™Y]KšY
JHÛÛ[YNÃBˆÛÛœÝ™YHHšXÙJØ[™Y]JNÃBˆYˆ
™YHH™YHˆX^[][Q™YJHÛÛ[YNÃBˆÛÛœÝÙ[\ˆHØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOHØ[™Y]K˜ÛX’Y
NÃBˆYˆ
Ù[\ˆ	‰ˆ\ÓX[˜YÙYÛXŠØ\™Y\‹Ù[\‹šY
JHÛÛ[YNÃBˆÛÛœÝÜÚ][Û‘š]HØ[™Y]KœÜÚ][ÛˆOOH™Y™\œ™YÜÚ][ÛˆÈHˆÃBˆÛÛœÝ\™Ù]Ý™\˜[HZ[š[][SÝ™\˜[
ÈX]›Z[ŠKX]œ›Ý[™

X^[][SÝ™\˜[HZ[š[][SÝ™\˜[
H
ˆJJNÃBˆÛÛœÝ˜][™Ñš]HX]˜XœÊØ[™Y]K›Ý™\˜[H\™Ù]Ý™\˜[
NÃBˆÛÛœÝØÛÜ™HHÜÚ][Û‘š]
ˆNH˜][™Ñš]
ˆ‹ŒÈHX]›X^
Ø[™Y]K˜YÙHHŠH
ˆH
È˜[™ÛJ
H
ˆKŒŽÃBˆÜ[ÛœËœ\Ú
È^Y\ŽˆØ[™Y]K™YKØÛÜ™HJNÃBˆCBˆÜ[ÛœËœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™œØÛÜ™HHš\œÝœØÛÜ™Hš\œÝ™™YHHÙXÛÛ™™™YHš\œÝœ^Y\‹šY›ØØ[PÛÛ\\™JÙXÛÛ™œ^Y\‹šY
JNÃBˆ™]\›ˆÜ[ÛœÖÌHÏÈ[ÃBŸCBƒB™[˜Ý[ÛˆÛÛ\]PRU˜[œÙ™\ŠØ\™Y\ŽˆØ\™Y\‹ÛXŽˆÛX‹ÛÝ\˜ÙNˆ›Û“[X›O™]\›•\O\[ÙˆÙ]ÛÜ›^Y\‘]Z[Ï‹™YNˆ[X™\‹]NˆÝš[™ÊHÃBˆÛÛœÝ^Y\ˆHÛÜ›^Y\•Ô^Y\ŠÛÝ\˜ÙJNÃBˆÛÛœÝÙ[\ˆHÛÝ\˜ÙK˜ÛX’YÈØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOHÛÝ\˜ÙK˜ÛX’Y
Hˆ[ÃBˆÛÛœÝœ›ÛPÛX’YHÙ[\ËšYÏÈÛÝ\˜ÙK˜ÛX’YÃBˆÛÛœÝœ›ÛPÛX“˜[YHHÙ[\Ë›˜[YHÏÈÛÝ\˜ÙK˜ÛX“˜[YNÃBˆYˆ
Ù[\ŠHÃBˆÙ[\‹˜˜[[˜ÙH
ÏH™YNÃBˆÙ[\‹˜[œÙ™\YÙ]
ÏHX]œ›Ý[™
™YH
ˆŒJNÃBˆCBˆÛX‹˜˜[[˜ÙHOH™YNÃBˆÛX‹˜[œÙ™\YÙ]HX]›X^
ÛX‹˜[œÙ™\YÙ]H™YJNÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHX]›X^
KØ\™Y\‹œÙX\ÛÛˆHJNÈJNÃBˆ^Y\‹˜ÛX’YHÛX‹šYÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÃBˆ^Y\‹˜ÛÛ˜XÝ›ÛHH^Y\‹›Ý™\˜[HÎÈ”Ý\ˆˆˆ’[\Ü[ŽÃBˆ^Y\‹ØYÙHHX]›X^
^Y\‹ØYÙKX]œ›Ý[™

^Y\‹›Ý™\˜[
ˆWÌÍL
È
^Y\‹›Ý™\˜[HÎÈL—ÌˆÌ
JHÈWÌ
H
ˆWÌ
NÃBˆ^Y\‹˜[YHH™YNÃBˆ^Y\‹›[Ü˜[HHX]›Z[ŠLX]›X^
Ì^Y\‹›[Ü˜[JJNÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHÌÃBˆ^Y\‹œÜ]XY]™[H‘š\œÝX[HŽÃBˆ^Y\‹˜ÛX’\ÝÜžKœ\Ú
ÈÛX’YˆÛX‹šYÛX“˜[YNˆÛX‹›˜[YKÛÝ[žNˆÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ‘š\œÝX[H‹\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆØ\™Y\‹œ^Y\œËœ\Ú
^Y\ŠNÃBˆÛÛœÝ™XÛÜ™ˆ˜[œÙ™\”™XÛÜ™HÈYˆZK]˜[œÙ™\‹\ÉØØ\™Y\‹œÙX\ÛÛŸKIØÛX‹šYKIÜ^Y\‹šYXÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKœ›ÛPÛX’Yœ›ÛPÛX“˜[YKÐÛX’YˆÛX‹šYÐÛX“˜[YNˆÛX‹›˜[YK™YK]HNÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžHKœ\Ú
™XÛÜ™
NÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ™XÛÜ™šY]KXY[™Nˆ	Ü^Y\‹›˜[Y_H›Ú[œÈ	ØÛX‹›˜[Y_X›ÙNˆ	Ùœ›ÛPÛX“˜[Y_H™XÙZ]™H	Ù›Ü›X][Û™^J™YJ_H\È	ØÛX‹›˜[Y_HYH	Ü^Y\‹›Ý™\˜[K\˜]Y	Ü^Y\‹œÜÚ][ÛŸHÈZ\ˆš\œÝX[K˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™]\›ˆ™XÛÜ™ÃBŸCBƒB™[˜Ý[Ûˆ™[X\ÙPRQœš[™ÙT^Y\ŠØ\™Y\ŽˆØ\™Y\‹ÛXŽˆÛX‹™Y™\œ™YÜÚ][ÛŽˆÜÚ][ÛŠHÃBˆÛÛœÝØ[™Y^Y\’YÈH™]ÈÙ]

Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[\Š
Ø[ŠHOˆØ[‹œÝ]\ÈOOHXÝ]™HŠK›X\

Ø[ŠHOˆØ[‹œ^Y\’Y
JNÃBˆÛÛœÝØ[™Y]\ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHNBˆ	‰ˆ^Y\‹šYOOHÛX‹˜Ø\Z[’Y	‰ˆ^Y\‹šYOOHÛX‹šXÙPØ\Z[’Y	‰ˆ[Ø[™Y^Y\’YËš\Ê^Y\‹šY
JNÃBˆØ[™Y]\ËœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆÛÛœÝØÛÜ™HH
^Y\Žˆ^Y\ŠHOˆ^Y\‹›Ý™\˜[HX]›X^
^Y\‹˜YÙHHŽ
H
ˆÈH^Y\‹ØYÙHÈLÌ
È
^Y\‹œÜÚ][ÛˆOOH™Y™\œ™YÜÚ][ÛˆÈLŒˆ
NÃBˆ™]\›ˆØÛÜ™Jš\œÝ
HHØÛÜ™JÙXÛÛ™
Hš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
NÃBˆJNÃBˆÛÛœÝ^Y\ˆHØ[™Y]\ÖÌNÃBˆYˆ
\^Y\ŠH™]\›ˆ[ÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™˜ÛX’YOOHÛX‹šY	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHX]›X^
KØ\™Y\‹œÙX\ÛÛˆHJNÈJNÃBˆ^Y\‹˜ÛX’\ÝÜžKœ\Ú
ÈÛX’Yˆ[ÛX“˜[YNˆ‘œ™YHYÙ[‹ÛÝ[žNˆ^Y\‹˜ÛÝ[žHÏÈÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ^Y\‹œÜ]XY]™[ÏÈ‘š\œÝX[H‹\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆ^Y\‹˜ÛX’YH[ÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÃBˆ^Y\‹ØYÙHHÃBˆ^Y\‹˜ÛÛ˜XÝ›ÛHH”›Ý][ÛˆŽÃBˆ^Y\‹›[Ü˜[HHX]›Z[ŠÌ^Y\‹›[Ü˜[JNÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHLÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆZK\™[X\ÙK\ÉØØ\™Y\‹œÙX\ÛÛŸKIØÛX‹šYKIÜ^Y\‹šYX]NˆŒH[‹XY[™Nˆ	Ü^Y\‹›˜[Y_HX]™\È	ØÛX‹›˜[Y_X›ÙNˆ	ØÛX‹›˜[Y_H™[X\ÙHH	Ü^Y\‹œÜÚ][Û‹ÓÝÙ\Ø\ÙJ
_H\ÈHX[˜YÙ\ˆ™\Ú\\ÈHÙ[š[ÜˆÜ]XY›ÜˆH™]ÈÙX\ÛÛ‹˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™]\›ˆ^Y\ŽÃBŸCBƒB™[˜Ý[Ûˆš[PRQ[]TÜ]XY
Ø\™Y\ŽˆØ\™Y\‹ÛXŽˆÛX‹\™Ù]Ú^™HHŒJHÃBˆ]Ù[š[ÜÛÝ[HØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHN
K›[™ÝÃBˆÚ[H
Ù[š[ÜÛÝ[ˆ\™Ù]Ú^™JHÃBˆÛÛœÝ™[X\ÙYH™[X\ÙPRQœš[™ÙT^Y\ŠØ\™Y\‹ÛX‹ÙXZÙ\ÝÙ[š[Ü”ÜÚ][ÛŠØ\™Y\‹ÛXŠJNÃBˆYˆ
\™[X\ÙY
Hœ™XZÎÃBˆÙ[š[ÜÛÝ[OHNÃBˆCBŸCBƒB™[˜Ý[Ûˆ[”Ý[[Y\•˜[œÙ™\•Ú[™ÝÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžHÏÏH×NÃBˆÛÛœÝ[ØØ][ÛœÈH[™™[ZY\“XYÝYSÝÛ™\œÊØ\™Y\ŠNÃBˆÛÛœÝ[]RYÈH™]ÈÙ]
[ØØ][ÛœËšÙ^\Ê
JNÃBˆÛÛœÝÚYÛ™Y^Y\œÈH™]ÈÙ]
Ø\™Y\‹œ^Y\œË›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆ]Ý[Ü[™HÃBˆ]ÜÚ^ÚYÛš[™ÜÈHÃBˆ›Üˆ
ÛÛœÝÛXˆÙˆ™[ZY\“XYÝYUÜÚ^
Ø\™Y\ŠJHÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
JHÛÛ[YNÃBˆš[PRQ[]TÜ]XY
Ø\™Y\‹ÛXŠNÃBˆ]™[XZ[š[™ÈHX]›Z[Š[ØØ][ÛœË™Ù]
ÛX‹šY
HÏÈÛX‹˜[œÙ™\YÙ]ÛX‹˜˜[[˜ÙJNÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ØØ\™Y\‹šYN‰ØØ\™Y\‹œÙX\ÛÛŸN‰ØÛX‹šYN™[]K\Ý[[Y\‹[X\šÙ]
JNÃBˆ›Üˆ
]ÛÝHÈÛÝÈ	‰ˆ™[XZ[š[™ÈH—ÌÌÈÛÝ
ÏHJHÃBˆÛÛœÝÜÚ][ÛˆHÙXZÙ\ÝÙ[š[Ü”ÜÚ][ÛŠØ\™Y\‹ÛXŠNÃBˆÛÛœÝ\™Ù]Hš[™ÛÜ›™XÜZ]Y[\™Ù]
Ø\™Y\‹ÛX‹˜[™ÛKÚYÛ™Y^Y\œËÜÚ][Û‹Ì‹K™[XZ[š[™Ë
^Y\ŠHOˆ[]U˜[œÙ™\‘™YJ^Y\‹™[XZ[š[™ËÈHÛÝ
JNÃBˆYˆ
]\™Ù]
Hœ™XZÎÃBˆÛÛœÝ™XÛÜ™HÛÛ\]PRU˜[œÙ™\ŠØ\™Y\‹ÛX‹\™Ù]œ^Y\‹\™Ù]™™YKŒH[ŠNÃBˆÚYÛ™Y^Y\œË˜Y
\™Ù]œ^Y\‹šY
NÃBˆ™[XZ[š[™ÈOH™XÛÜ™™™YNÃBˆÝ[Ü[™
ÏH™XÛÜ™™™YNÃBˆÜÚ^ÚYÛš[™ÜÈ
ÏHNÃBˆCBˆCBˆÚ[][]PRU˜[œÙ™\•Ú[™ÝÊØ\™Y\‹[]RYÊNÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\ÊØ\™Y\ŠNÃBˆYˆ
ÜÚ^ÚYÛš[™ÜÊHÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ[]K]Ú[™ÝË\ÉØØ\™Y\‹œÙX\ÛÛŸX]NˆŒH[‹XY[™Nˆ”™[ZY\ˆXYÝYIÜÈXY[™ÈÛXœÈ™\Ú\HHX\šÙ]‹›ÙNˆHXY[™ÈÚ^ÛXœÈ]™HÝÛ™\‹X˜XÚÙY[™ÈÝ[[™È	Ù›Ü›X][Û™^J‘SRQT—ÓPQÕQWÑSUWÔÔS‘
_KˆZ\ˆRH™XÜZ]Y[\ÈÛÛ[Z]Y	Ù›Ü›X][Û™^JÝ[Ü[™
_HXÜ›ÜÜÈ	ÝÜÚ^ÚYÛš[™ÜßHÝ[[Y\ˆÚYÛš[™ÜÎÈ[žH™[XZ[š[™È[ØØ][ÛˆÝ^\È]˜Z[X›HÈHÛXœË˜\Nˆ˜[œÙ™\ˆˆJNÃBˆCBŸCBƒB™[˜Ý[ÛˆÚ[][]PRUÚ[\•˜[œÙ™\•Ú[™ÝÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆØ\™Y\‹Ú[\•˜[œÙ™\”ÙX\ÛÛœÈÏÏH×NÃBˆYˆ
Ø\™Y\‹Ú[\•˜[œÙ™\”ÙX\ÛÛœËš[˜ÛY\ÊØ\™Y\‹œÙX\ÛÛŠJH™]\›ŽÃBˆØ\™Y\‹Ú[\•˜[œÙ™\”ÙX\ÛÛœËœ\Ú
Ø\™Y\‹œÙX\ÛÛŠNÃBˆÛÛœÝ™\ØÝYQ[™ÈHÍ—ÌÌÌÌ×ÌŒÌWÎÌÌLÌLÌNÃBˆÛÛœÝ\ÙY^Y\œÈH™]ÈÙ]
Ø\™Y\‹œ^Y\œË›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆ]ÚYÛš[™ÐÛÝ[HÃBˆ]Ü[™HÃBˆ›Üˆ
ÛÛœÝXYÝYHÙˆS‘ÓTÒÓPQÕQTÊHÃBˆYˆ
[XYÝYKœ™[YØ][Û”XÙ\ÊHÛÛ[YNÃBˆÛÛœÝX›HHÙ]X›JØ\™Y\‹XYÝYKšY
NÃBˆÛÛœÝ™X][™YHX›KœÛXÙJSX]›Z[ŠXYÝYKœ™[YØ][Û”XÙ\È
ÈKX›K›[™Ý
JNÃBˆ›Üˆ
ÛÛœÝ›ÝÈÙˆ™X][™Y
HÃBˆÛÛœÝÛXˆHØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOH›ÝË˜ÛX’Y
NÃBˆYˆ
XÛXŠHÛÛ[YNÃBˆÛÛœÝY\ˆHXYÝYKY\ŽÃBˆÛÛœÝ™\ØÝYHH™\ØÝYQ[™ÖÝY\ˆHWHÏÈLÌÃBˆÛX‹˜˜[[˜ÙH
ÏH™\ØÝYNÃBˆÛX‹˜[œÙ™\YÙ]
ÏH™\ØÝYNÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
JHØ\™Y\‹™š[˜[˜ÙK[œÚY
È]NˆŒH˜[ˆ‹X™[ˆ’˜[X\žHÝ\š]˜[˜[œÙ™\ˆ[™‹[[Ý[ˆ™\ØÝYHJNÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
JHÛÛ[YNÃBˆÛÛœÝÜÚ][ÛˆHÙXZÙ\ÝÙ[š[Ü”ÜÚ][ÛŠØ\™Y\‹ÛXŠNÃBˆÛÛœÝ˜\ÙU\™Ù]HX]›X^
X]›Z[ŠÍ‹ÛX‹œ™\]][Ûˆ
È
Y\ˆHˆÈHˆLŠJJNÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ØØ\™Y\‹šYN‰ØØ\™Y\‹œÙX\ÛÛŸN‰ØÛX‹šYNÚ[\‹\™\ØÝYX
JNÃBˆÛÛœÝ\™Ù]Hš[™ÛÜ›™XÜZ]Y[\™Ù]
Ø\™Y\‹ÛX‹˜[™ÛK\ÙY^Y\œËÜÚ][Û‹X]›X^
Î˜\ÙU\™Ù]H
KX]›Z[ŠK˜\ÙU\™Ù]
ÈJKX]›Z[Š™\ØÝYKÛX‹˜˜[[˜ÙKÛX‹˜[œÙ™\YÙ]
K
^Y\ŠHOˆÚ[\•˜[œÙ™\‘™YJ^Y\‹Y\ŠJNÃBˆYˆ
]\™Ù]
HÛÛ[YNÃBˆÛÛœÝ™XÛÜ™HÛÛ\]PRU˜[œÙ™\ŠØ\™Y\‹ÛX‹\™Ù]œ^Y\‹\™Ù]™™YKŒH˜[ˆŠNÃBˆ\ÙY^Y\œË˜Y
\™Ù]œ^Y\‹šY
NÃBˆÚYÛš[™ÐÛÝ[
ÏHNÃBˆÜ[™
ÏH™XÛÜ™™™YNÃBˆCBˆCBˆYˆ
ÚYÛš[™ÐÛÝ[
HÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆÚ[\‹]Ú[™ÝË\ÉØØ\™Y\‹œÙX\ÛÛŸX]NˆŒH˜[ˆ‹XY[™Nˆ”™[YØ][Û‹]™X][™YÛXœÈ[Ý™HX\›H‹›ÙNˆ	ÜÚYÛš[™ÐÛÝ[HÛXœÈ[ˆ[™Ù\ˆÙˆ›Ü[™ÈÝÛˆY\™Ù]Y™Z[™›Ü˜Ù[Y[ËÜ[™[™È	Ù›Ü›X][Û™^JÜ[™
_Kˆ˜[X\žH™[XZ[œÈ˜\ˆ]ZY]\ˆ[ˆHÝ[[Y\ˆÚ[™ÝË˜\Nˆ˜[œÙ™\ˆˆJNÃBˆCBŸCBƒB™[˜Ý[ÛˆÚ[][]PRU˜[œÙ™\•Ú[™ÝÊØ\™Y\ŽˆØ\™Y\‹ÛXœÕÚ]Ý[[Y\\Ú[™\ÜÈH™]ÈÙ]Ýš[™ÏŠ
JHÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžHÏÏH×NÃBˆÛÛœÝ˜YYÛXœÈH™]ÈÙ]Ýš[™ÏŠ
NÃBˆÛÛœÝÜÚ][Û”ÛÝÎˆ™XÛÜ™ÜÚ][Û‹[X™\ˆHÈÒÎˆKQŽˆRQˆ•ÑˆˆNÃBˆÛÛœÝÙ[š[Ü”^Y\œÐžPÛXˆH™]ÈX\Ýš[™Ë^Y\–×OŠ
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆØ\™Y\‹œ^Y\œÊHÃBˆYˆ
^Y\‹˜YÙHN\^Y\‹˜ÛX’Y
HÛÛ[YNÃBˆÛÛœÝ›ÜÝ\ˆHÙ[š[Ü”^Y\œÐžPÛX‹™Ù]
^Y\‹˜ÛX’Y
HÏÈ×NÃBˆ›ÜÝ\‹œ\Ú
^Y\ŠNÃBˆÙ[š[Ü”^Y\œÐžPÛX‹œÙ]
^Y\‹˜ÛX’Y›ÜÝ\ŠNÃBˆCBˆÛÛœÝXÝ]™SØ[”^Y\’YÈH™]ÈÙ]

Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[\Š
Ø[ŠHOˆØ[‹œÝ]\ÈOOHXÝ]™HŠK›X\

Ø[ŠHOˆØ[‹œ^Y\’Y
JNÃBˆÛÛœÝX[TÝ™[™ÝH
ÛXŽˆÛX‹ÜÚ][ÛŽˆÜÚ][ÛŠHOˆÃBˆÛÛœÝ^Y\œÈH
Ù[š[Ü”^Y\œÐžPÛX‹™Ù]
ÛX‹šY
HÏÈ×JK™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÜÚ][ÛŠKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›Ý™\˜[Hš\œÝ›Ý™\˜[
KœÛXÙJÜÚ][Û”ÛÝÖÜÜÚ][Û—JNÃBˆ™]\›ˆ^Y\œË›[™ÝÈ^Y\œËœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹›Ý™\˜[
HÈÜÚ][Û”ÛÝÖÜÜÚ][Û—HˆÃBˆNÃBƒBˆ›Üˆ
ÛÛœÝÛXˆÙˆØ\™Y\‹˜ÛXœÊHÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
H˜YYÛXœËš\ÊÛX‹šY
HÛXœÕÚ]Ý[[Y\\Ú[™\ÜËš\ÊÛX‹šY
JHÛÛ[YNÃBˆÛÛœÝ›ÜÝ\ˆHÙ[š[Ü”^Y\œÐžPÛX‹™Ù]
ÛX‹šY
HÏÈ×NÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ØØ\™Y\‹šYN‰ØØ\™Y\‹œÙX\ÛÛŸN‰ØÛX‹šYNœ™XÜZ]Y[
JNÃBˆYˆ
›ÜÝ\‹›[™ÝHŒH
›ÜÝ\‹›[™ÝHM	‰ˆ˜[™ÛJ
HˆŒŒŠJHÛÛ[YNÃBˆÛÛœÝÙXZÙ\ÝÜÚ][ÛˆH
Øš™XÝšÙ^\ÊÜÚ][Û”ÛÝÊH\ÈÜÚ][Û–×JKœÛÜ

š\œÝÙXÛÛ™
HOˆX[TÝ™[™Ý
ÛX‹š\œÝ
HHX[TÝ™[™Ý
ÛX‹ÙXÛÛ™
JVÌNÃBˆÛÛœÝÙYZÛUØYÙ\ÈH›ÜÝ\‹œ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
NÃBˆÛÛœÝØYÙT›ÛÛHHX]›X^
ÛX‹ØYÙPYÙ]
ˆKHHÙYZÛUØYÙ\ÊNÃBˆÛÛœÝÙ[\œÈH™]ÈÙ]
Ø\™Y\‹˜ÛXœË™š[\Š
Ù[\ŠHOˆÙ[\‹šYOOHÛX‹šY	‰ˆZ\ÓX[˜YÙYÛXŠØ\™Y\‹Ù[\‹šY
H	‰ˆ]˜YYÛXœËš\ÊÙ[\‹šY
H	‰ˆ
Ù[š[Ü”^Y\œÐžPÛX‹™Ù]
Ù[\‹šY
OË›[™ÝÏÈ
HˆMÊK›X\

Ù[\ŠHOˆÙ[\‹šY
JNÃBˆÛÛœÝ]˜Z[X›HHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆÃBˆYˆ
^Y\‹œ™]\™Y^Y\‹˜YÙHN
^Y\‹˜ÛX’Y	‰ˆ\ÓX[˜YÙYÛXŠØ\™Y\‹^Y\‹˜ÛX’Y
JH^Y\‹˜ÛX’YOOHÛX‹šYXÝ]™SØ[”^Y\’YËš\Ê^Y\‹šY
JH™]\›ˆ˜[ÙNÃBˆÛÛœÝÙ[\ˆH^Y\‹˜ÛX’Y	‰ˆÙ[\œËš\Ê^Y\‹˜ÛX’Y
NÃBˆÛÛœÝœ™YPYÙ[H^Y\‹˜ÛX’YOOH[^Y\‹˜ÛÛ˜XÝYX\œÈOOHÃBˆYˆ
Yœ™YPYÙ[	‰ˆ\Ù[\ŠH™]\›ˆ˜[ÙNÃBˆÛÛœÝ™YHHÙ[\ˆ	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈˆÈX]œ›Ý[™
^Y\‹˜[YH
ˆŒŽ
HˆÃBˆ™]\›ˆ^Y\‹ØYÙHHØYÙT›ÛÛH	‰ˆ™YHHÛX‹˜[œÙ™\YÙ]	‰ˆ^Y\‹›Ý™\˜[HÛX‹œ™\]][Ûˆ
ÈMNÃBˆJNÃBˆÛÛœÝ^XÝ™YYH]˜Z[X›K™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÙXZÙ\ÝÜÚ][ÛŠNÃBˆÛÛœÝÚÜ\ÝH
^XÝ™YY›[™ÝÈ^XÝ™YYˆ]˜Z[X›JKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›Ý™\˜[
ÈÙXÛÛ™œÝ[X[
ˆŒLˆH
š\œÝ›Ý™\˜[
Èš\œÝœÝ[X[
ˆŒLŠJNÃBˆÛÛœÝÚYÛš[™ÈHÚÜ\ÝÌNÃBˆYˆ
\ÚYÛš[™ÊHÛÛ[YNÃBƒBˆÛÛœÝÙ[\ˆHÚYÛš[™Ë˜ÛX’YÈØ\™Y\‹˜ÛXœË™š[™

[žJHOˆ[žKšYOOHÚYÛš[™Ë˜ÛX’Y
HÏÈ[ˆ[ÃBˆÛÛœÝ™YHHÙ[\ˆ	‰ˆÚYÛš[™Ë˜ÛÛ˜XÝYX\œÈˆÈX]œ›Ý[™
ÚYÛš[™Ë˜[YH
ˆŒŽ
HˆÃBˆÛÛœÝœ›ÛPÛX’YHÙ[\ËšYÏÈ[ÃBˆÛÛœÝœ›ÛPÛX“˜[YHHÙ[\Ë›˜[YHÏÈ‘œ™YHYÙ[ŽÃBˆYˆ
Ù[\ˆ	‰ˆ™YHˆ
HÃBˆÙ[\‹˜˜[[˜ÙH
ÏH™YNÃBˆÙ[\‹˜[œÙ™\YÙ]
ÏHX]œ›Ý[™
™YH
ˆŒLŠNÃBˆÛX‹˜˜[[˜ÙHOH™YNÃBˆÛX‹˜[œÙ™\YÙ]HX]›X^
ÛX‹˜[œÙ™\YÙ]H™YJNÃBˆ˜YYÛXœË˜Y
Ù[\‹šY
NÃBˆCBˆÚYÛš[™Ë˜ÛX’\ÝÜžHÏÏH×NÃBˆÚYÛš[™Ë˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHØ\™Y\‹œÙX\ÛÛˆHNÈJNÃBˆÚYÛš[™Ë˜ÛX’YHÛX‹šYÃBˆÚYÛš[™Ë˜ÛÛ˜XÝYX\œÈHˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊNÃBˆÚYÛš[™ËØYÙHHX]›Z[ŠX]›X^
ÚYÛš[™ËØYÙKX]œ›Ý[™
ÚYÛš[™Ë›Ý™\˜[
ˆÌ
JKX]›X^
LØYÙT›ÛÛJJNÃBˆÚYÛš[™Ë›[Ü˜[HHX]›Z[ŠX]›X^
ÚYÛš[™Ë›[Ü˜[KŽ
JNÃBˆÚYÛš[™Ë˜ÛX’\ÝÜžKœ\Ú
ÈÛX’YˆÛX‹šYÛX“˜[YNˆÛX‹›˜[YKÛÝ[žNˆÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆÚYÛš[™ËœÜ]XY]™[ÏÈÜ]XY]™[›ÜYÙJÚYÛš[™Ë˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆÛÛœÝ˜[œÙ™\Žˆ˜[œÙ™\”™XÛÜ™HÈYˆZK]˜[œÙ™\‹\ÉØØ\™Y\‹œÙX\ÛÛŸKIØÛX‹šYKIÜÚYÛš[™ËšYXÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹^Y\’YˆÚYÛš[™ËšY^Y\“˜[YNˆÚYÛš[™Ë›˜[YKœ›ÛPÛX’Yœ›ÛPÛX“˜[YKÐÛX’YˆÛX‹šYÐÛX“˜[YNˆÛX‹›˜[YK™YK]NˆŒH[ˆNÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžKœ\Ú
˜[œÙ™\ŠNÃBˆ˜YYÛXœË˜Y
ÛX‹šY
NÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ˜[œÙ™\‹šY]Nˆ˜[œÙ™\‹™]KXY[™Nˆ	ÜÚYÛš[™Ë›˜[Y_H›Ú[œÈ	ØÛX‹›˜[Y_X›ÙNˆ	Ùœ›ÛPÛX’YÈ	Ùœ›ÛPÛX“˜[Y_HYÜ™YHH	Ù›Ü›X][Û™^J™YJ_H™YXˆ•Hœ™YHYÙ[ÚYÛœÈŸH\È	ØÛX‹›˜[Y_HÝ™[™Ý[ˆZ\ˆ	ÝÙXZÙ\ÝÜÚ][Û‹ÓÝÙ\Ø\ÙJ
_HÜ[ÛœË˜\Nˆ˜[œÙ™\ˆˆJNÃBˆCBƒBˆËÈÙY\RHÜ]XYÈšXX›HY\ˆÛÛ˜XÝË™]\™[Y[È[™›Û[Ý[Ûˆ[Ý™[Y[ƒBˆËÈÚ]Ý][ˆY\]X]Hœ™YKXYÙ[Û\ÜË]™\žH[˜][™YÛXˆÛÝÛH[\Y\ÃBˆËÈ[™H[X[ˆ^Y\ˆ[™È\Ú[›š[™ÈžHY˜][Y\ˆH™]ÈÙX\ÛÛœËƒBˆÛÛœÝ›ÜÝ\•\™Ù]Îˆ™XÛÜ™ÜÚ][Û‹[X™\ˆHÈÒÎˆ‹QŽˆKRQˆ‹•ÑˆHNÃBˆ]Ù[™\˜]YÚYÛš[™ÜÈHÃBˆ›Üˆ
ÛÛœÝÛXˆÙˆØ\™Y\‹˜ÛXœÊHÃBˆYˆ
\ÓX[˜YÙYÛXŠØ\™Y\‹ÛX‹šY
JHÛÛ[YNÃBˆÛÛœÝ›ÜÝ\ˆHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHN
NÃBˆÛÛœÝÛÝ[ÈHØš™XÝ™œ›ÛQ[šY\Ê
Øš™XÝšÙ^\Ê›ÜÝ\•\™Ù]ÊH\ÈÜÚ][Û–×JK›X\

ÜÚ][ÛŠHOˆÜÜÚ][Û‹›ÜÝ\‹™š[\Š
^Y\ŠHOˆ^Y\‹œÜÚ][ÛˆOOHÜÚ][ÛŠK›[™ÝJJH\È™XÛÜ™ÜÚ][Û‹[X™\ŽÃBˆÛÛœÝ˜XØ[˜ÚY\ÈHX]›X^
NH›ÜÝ\‹›[™Ý
NÃBˆYˆ
]˜XØ[˜ÚY\ÊHÛÛ[YNÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	ØØ\™Y\‹šYN‰ØØ\™Y\‹œÙX\ÛÛŸN‰ØÛX‹šYN˜XØY[^KYœ™YKXYÙ[Ø
JNÃBˆÛÛœÝY\ˆHXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
KY\ŽÃBˆÛÛœÝXÛÛ›Û^HHXYÝYQXÛÛ›Û^JY\ŠNÃBˆÛÛœÝ˜\ÙHH^Y\”˜][™Ð˜\ÙJÛX‹œ™\]][Û‹Y\ŠNÃBˆ]ÙYZÛT^Y\•ØYÙ\ÈH›ÜÝ\‹œ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
NÃBˆ›Üˆ
]ÛÝHÈÛÝ˜XØ[˜ÚY\ÎÈÛÝ
ÏHJHÃBˆÛÛœÝÜÚ][ÛˆH
Øš™XÝšÙ^\Ê›ÜÝ\•\™Ù]ÊH\ÈÜÚ][Û–×JKœÛÜ

š\œÝÙXÛÛ™
HOˆ
ÛÝ[ÖÙš\œÝHH›ÜÝ\•\™Ù]ÖÙš\œÝJHH
ÛÝ[ÖÜÙXÛÛ™HH›ÜÝ\•\™Ù]ÖÜÙXÛÛ™JJVÌNÃBˆÛÛœÝ^Y\’YH™YÙ[‹\ÉØØ\™Y\‹œÙX\ÛÛŸKIØÛX‹šYKIÜÛÝ
È_XÃBˆÛÛœÝ^Y\ˆHÜ™X]T^Y\Š^Y\’YÛX‹šYÜÚ][Û‹˜\ÙHHK˜[™ÛKÛX‹˜ÛÝ[žKÛY\ÝXÓ˜][Û˜[]TÚ\™JÛX‹˜ÛÝ[žKY\‹ÛX‹œ™\]][ÛŠJNÃBˆ^Y\‹˜YÙHHN
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆLÊNÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆÊNÃBˆ^Y\‹ØYÙHHX]œ›Ý[™
^Y\‹ØYÙH
ˆXÛÛ›Û^Kœ^Y\•ØYÙS][\Y\ˆÈL
H
ˆLÃBˆÛÛœÝ™[XZ[š[™ÕØYÙT›ÛÛHHX]›X^
ŒÛX‹ØYÙPYÙ]
ˆŽMˆHÙYZÛT^Y\•ØYÙ\ÊNÃBˆ^Y\‹ØYÙHHX]›Z[Š^Y\‹ØYÙKX]›X^
ŒX]œ›Ý[™
™[XZ[š[™ÕØYÙT›ÛÛHÈX]›X^
K˜XØ[˜ÚY\ÈHÛÝ
HÈL
H
ˆL
JNÃBˆ^Y\‹˜[YHHØ[Ý[]T^Y\“X\šÙ]˜[YJ^Y\‹›Ý™\˜[^Y\‹œÝ[X[^Y\‹˜YÙJNÃBˆ^Y\‹˜ÛX’\ÝÜžHHÞÈÛX’YˆÛX‹šYÛX“˜[YNˆÛX‹›˜[YKÛÝ[žNˆÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ‘š\œÝX[H‹\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆWNÃBˆ^Y\‹›[Ü˜[HH
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆN
NÃBˆ™Yœ™\Ú^Y\”›Ùš[J^Y\‹Ø\™Y\‹œÙX\ÛÛŠNÃBˆØ\™Y\‹œ^Y\œËœ\Ú
^Y\ŠNÃBˆÛÝ[ÖÜÜÚ][Û—H
ÏHNÃBˆÙYZÛT^Y\•ØYÙ\È
ÏH^Y\‹ØYÙNÃBˆÙ[™\˜]YÚYÛš[™ÜÈ
ÏHNÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžKœ\Ú
ÈYˆZKYœ™YKXYÙ[\ÉØØ\™Y\‹œÙX\ÛÛŸKIØÛX‹šYKIÜÛÝ
È_XÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKœ›ÛPÛX’Yˆ[œ›ÛPÛX“˜[YNˆ‘œ™YHYÙ[‹ÐÛX’YˆÛX‹šYÐÛX“˜[YNˆÛX‹›˜[YK™YNˆ]NˆŒH[ˆJNÃBˆCBˆCBˆYˆ
Ù[™\˜]YÚYÛš[™ÜÊHØ\™Y\‹›™]ÜË[œÚY
ÈYˆZK\™XÜZ]Y[\ÉØØ\™Y\‹œÙX\ÛÛŸX]NˆŒH[‹XY[™NˆÛXœÈ™\[š\ÚZ\ˆš\œÝ]X[HÜ]XYÈ‹›ÙNˆ	ÙÙ[™\˜]YÚYÛš[™ÜßHœ™YHYÙ[È›Ú[ˆÛXœÈXÜ›ÜÜÈHXYÝY\È\ÈX[\È™\XÙH^Y\œÈÚÈ™]\™YÜˆY]H[™ÙˆZ\ˆÛÛ˜XÝË˜\Nˆ˜[œÙ™\ˆˆJNÃBŸCBƒB™[˜Ý[ÛˆÙX\ÛÛ”\™›Ü›X[˜ÙTØÛÜ™J^Y\Žˆ^Y\ŠHÃBˆÛÛœÝÝ]ÈH^Y\‹œÙX\ÛÛ”Ý]ÈÏÈ[\T^Y\”Ý]Ê
NÃBˆ™]\›ˆÝ]Ë™ÛØ[È
ˆH
ÈÝ]Ë˜\ÜÚ\ÝÈ
ˆÈ
ÈÝ]Ë˜ÛX[”ÚY]È
ˆˆ
ÈÝ]Ë˜\X\˜[˜Ù\È
ÈX]œ›Ý[™
^Y\‹›Ý™\˜[
ˆŒMJNÃBŸCBƒB™[˜Ý[Ûˆ™]\™[Y[Ú[˜ÙJYÙNˆ[X™\‹Ø\™Y\’[š\žUÙYZÜÎˆ[X™\ŠHÃBˆÛÛœÝYÙPÚ[˜ÙHHYÙHÌÈÈˆYÙHOOHÌÈÈŒˆYÙHOOHÍÈŒŒˆˆYÙHOOHÍHÈˆˆYÙHOOHÍˆÈŽˆYÙHOOHÍÈÈŽˆYÙHOOHÎÈŽLÈˆYÙHOOHÎHÈŽNˆNÃBˆÛÛœÝ[š\žPÚ[˜ÙHHYÙHHH	‰ˆØ\™Y\’[š\žUÙYZÜÈHCBˆÈX]›Z[ŠYÙHÌÈÈŒNˆŒ‹
Ø\™Y\’[š\žUÙYZÜÈH
H
ˆŒÊCBˆˆÃBˆ™]\›ˆX]›Z[ŠKYÙPÚ[˜ÙH
È[š\žPÚ[˜ÙJNÃBŸCBƒB™[˜Ý[Ûˆ[Ý™Q^\™Y™]\˜[œÑÝÛŠØ\™Y\ŽˆØ\™Y\ŠHÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžHÏÏH×NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆØ\™Y\‹œ^Y\œÊHÃBˆYˆ
^Y\‹œ™]\™Y^Y\‹˜YÙHÍ^Y\‹˜ÛÛ˜XÝYX\œÈˆ\^Y\‹˜ÛX’Y\ÓX[˜YÙYÛXŠØ\™Y\‹^Y\‹˜ÛX’Y
JHÛÛ[YNÃBˆÛÛœÝ™]š[Ý\ÐÛXˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH^Y\‹˜ÛX’Y
NÃBˆYˆ
\™]š[Ý\ÐÛXŠHÛÛ[YNÃBˆÛÛœÝ™]š[Ý\ÕY\ˆHXYÝYQYš[š][ÛŠ™]š[Ý\ÐÛX‹›XYÝYRY
KY\ŽÃBˆÛÛœÝ\Ý[˜][ÛˆHØ\™Y\‹˜ÛXœÃBˆ™š[\Š
ÛXŠHOˆÛX‹šYOOH™]š[Ý\ÐÛX‹šY	‰ˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
KY\ˆˆ™]š[Ý\ÕY\ŠCBˆ™š[\Š
ÛXŠHOˆØ\™Y\‹œ^Y\œË™š[\Š
Ü]XYY[X™\ŠHOˆÜ]XYY[X™\‹˜ÛX’YOOHÛX‹šY	‰ˆÜ]XYY[X™\‹˜YÙHHN
K›[™Ý
CBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆÛÛœÝš\œÝY\ˆHXYÝYQYš[š][ÛŠš\œÝ›XYÝYRY
KY\ŽÃBˆÛÛœÝÙXÛÛ™Y\ˆHXYÝYQYš[š][ÛŠÙXÛÛ™›XYÝYRY
KY\ŽÃBˆÛÛœÝš\œÝÛÝ[žT[˜[HHš\œÝ˜ÛÝ[žHOOH™]š[Ý\ÐÛX‹˜ÛÝ[žHÈˆLÃBˆÛÛœÝÙXÛÛ™ÛÝ[žT[˜[HHÙXÛÛ™˜ÛÝ[žHOOH™]š[Ý\ÐÛX‹˜ÛÝ[žHÈˆLÃBˆ™]\›ˆš\œÝY\ˆHÙXÛÛ™Y\ˆš\œÝÛÝ[žT[˜[HHÙXÛÛ™ÛÝ[žT[˜[HÙXÛÛ™œ™\]][ÛˆHš\œÝœ™\]][Ûˆš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
NÃBˆJVÌNÃBˆYˆ
Y\Ý[˜][ÛŠHÛÛ[YNÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™˜ÛX’YOOH™]š[Ý\ÐÛX‹šY	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHØ\™Y\‹œÙX\ÛÛˆHNÈJNÃBˆ^Y\‹˜ÛX’YH\Ý[˜][Û‹šYÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHNÃBˆ[]H^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆ^Y\‹˜ÛÛ˜XÝ›ÛHH”›Ý][ÛˆŽÃBˆ^Y\‹œÜ]XY]™[H‘š\œÝX[HŽÃBˆ^Y\‹ØYÙHHX]›Z[Š^Y\‹ØYÙKX]›X^
ÌX]œ›Ý[™
^Y\‹›Ý™\˜[
ˆŒˆÈL
H
ˆL
JNÃBˆ^Y\‹›[Ü˜[HHX]›Z[ŠÍ‹X]›X^
^Y\‹›[Ü˜[JJNÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHNÃBˆ^Y\‹˜ÛX’\ÝÜžKœ\Ú
ÈÛX’Yˆ\Ý[˜][Û‹šYÛX“˜[YNˆ\Ý[˜][Û‹›˜[YKÛÝ[žNˆ\Ý[˜][Û‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ‘š\œÝX[H‹\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆÛÛœÝ™XÛÜ™ˆ˜[œÙ™\”™XÛÜ™HÈYˆ™]\˜[‹[[Ý™K\ÉØØ\™Y\‹œÙX\ÛÛŸKIÜ^Y\‹šYXÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹^Y\’Yˆ^Y\‹šY^Y\“˜[YNˆ^Y\‹›˜[YKœ›ÛPÛX’Yˆ™]š[Ý\ÐÛX‹šYœ›ÛPÛX“˜[YNˆ™]š[Ý\ÐÛX‹›˜[YKÐÛX’Yˆ\Ý[˜][Û‹šYÐÛX“˜[YNˆ\Ý[˜][Û‹›˜[YK™YNˆ]NˆŒH[ˆNÃBˆØ\™Y\‹˜[œÙ™\’\ÝÜžKœ\Ú
™XÛÜ™
NÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ™XÛÜ™šY]Nˆ™XÛÜ™™]KXY[™Nˆ	Ü^Y\‹›˜[Y_H[Ý™\ÈÝÛˆH]š\Ú[Û˜›ÙNˆH	Ü^Y\‹˜YÙ_K^YX\‹[ÛX]™\È	Ü™]š[Ý\ÐÛX‹›˜[Y_H›Üˆ	Ù\Ý[˜][Û‹›˜[Y_HÛˆHÛ™K^YX\ˆX[ÙY\[™ÈZ\ˆ^Z[™ÈØ\™Y\ˆÛÚ[™È]HÝÙ\ˆ]™[˜\Nˆ˜[œÙ™\ˆ‹™[]Y^Y\’YÎˆÜ^Y\‹šYK™[]YÛX’YÎˆÜ™]š[Ý\ÐÛX‹šY\Ý[˜][Û‹šYHJNÃBˆCBŸCBƒB™^Ü[˜Ý[ÛˆØ[Ý[]TÙX\ÛÛ]Ø\™ÊØ\™Y\ŽˆØ\™Y\‹ÙX\ÛÛˆHØ\™Y\‹œÙX\ÛÛŠNˆÙX\ÛÛ]Ø\™×HÃBˆÛÛœÝÛXžRYH™]ÈX\
Ø\™Y\‹˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYÛX—JJNÃBˆÛÛœÝ[YÚX›HHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙHHMˆ	‰ˆ^Y\‹˜ÛX’Y	‰ˆÛXžRYš\Ê^Y\‹˜ÛX’Y
H	‰ˆ
^Y\‹œÙX\ÛÛ”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
HHL
NÃBˆÛÛœÝ]Ø\™ÎˆÙX\ÛÛ]Ø\™×HH×NÃBˆÛÛœÝY]Ø\™H
]Ø\™ˆÙX\ÛÛ]Ø\™˜[YKXYÝYRYˆÝš[™ËXYÝYS˜[YNˆÝš[™Ë^Y\Žˆ^Y\ŠHOˆÃBˆÛÛœÝÛXˆHÛXžRY™Ù]
^Y\‹˜ÛX’YJHNÃBˆÛÛœÝÝ]ÈH^Y\‹œÙX\ÛÛ”Ý]ÈÏÈ[\T^Y\”Ý]Ê
NÃBˆ]Ø\™Ëœ\Ú
ÃBˆYˆ	ÜÙX\ÛÛŸKIÛXYÝYRYKIØ]Ø\™ÓÝÙ\Ø\ÙJ
Kœ™\XÙP[
ˆ‹‹HŠ_KIÜ^Y\‹šYXBˆÙX\ÛÛ‹Bˆ]Ø\™BˆXYÝYRYBˆXYÝYS˜[YKBˆ^Y\’Yˆ^Y\‹šYBˆ^Y\“˜[YNˆ^Y\‹›˜[YKBˆÛX’YˆÛX‹šYBˆÛX“˜[YNˆÛX‹›˜[YKBˆ\X\˜[˜Ù\ÎˆÝ]Ë˜\X\˜[˜Ù\ËBˆÛØ[ÎˆÝ]Ë™ÛØ[ËBˆ\ÜÚ\ÝÎˆÝ]Ë˜\ÜÚ\ÝËBˆÛX[”ÚY]ÎˆÝ]Ë˜ÛX[”ÚY]ËBˆ\™›Ü›X[˜ÙTØÛÜ™NˆÙX\ÛÛ”\™›Ü›X[˜ÙTØÛÜ™J^Y\ŠKBˆJNÃBˆNÃBˆÛÛœÝ™\Ý\™›Ü›X[˜ÙHH
^Y\œÎˆ^Y\–×JHOˆË‹‹œ^Y\œ×KœÛÜ

š\œÝÙXÛÛ™
HOˆÙX\ÛÛ”\™›Ü›X[˜ÙTØÛÜ™JÙXÛÛ™
HHÙX\ÛÛ”\™›Ü›X[˜ÙTØÛÜ™Jš\œÝ
H
ÙXÛÛ™œÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈ
HH
š\œÝœÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈ
H
ÙXÛÛ™œÙX\ÛÛ”Ý]ÏË˜\ÜÚ\ÝÈÏÈ
HH
š\œÝœÙX\ÛÛ”Ý]ÏË˜\ÜÚ\ÝÈÏÈ
Hš\œÝ›˜[YK›ØØ[PÛÛ\\™JÙXÛÛ™›˜[YJHš\œÝšY›ØØ[PÛÛ\\™JÙXÛÛ™šY
JVÌNÃBƒBˆ›Üˆ
ÛÛœÝXYÝYRYÙˆË‹‹›™]ÈÙ]
Ø\™Y\‹˜ÛXœË›X\

ÛXŠHOˆÛX‹›XYÝYRY
JWKœÛÜ

JHÃBˆÛÛœÝXYÝYPÛXœÈH™]ÈÙ]
Ø\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹›XYÝYRYOOHXYÝYRY
K›X\

ÛXŠHOˆÛX‹šY
JNÃBˆÛÛœÝXYÝYT^Y\œÈH[YÚX›K™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’Y	‰ˆXYÝYPÛXœËš\Ê^Y\‹˜ÛX’Y
JNÃBˆYˆ
[XYÝYT^Y\œË›[™Ý
HÛÛ[YNÃBˆÛÛœÝXYÝYS˜[YHHXYÝYQYš[š][ÛŠXYÝYRY
K›˜[YNÃBˆÛÛœÝ^Y\“Ù•TÙX\ÛÛˆH™\Ý\™›Ü›X[˜ÙJXYÝYT^Y\œÊNÃBˆYˆ
^Y\“Ù•TÙX\ÛÛŠHY]Ø\™
”^Y\ˆÙˆHÙX\ÛÛˆ‹XYÝYRYXYÝYS˜[YK^Y\“Ù•TÙX\ÛÛŠNÃBˆÛÛœÝÜØÛÜ™\ˆHË‹‹›XYÝYT^Y\œ×K™š[\Š
^Y\ŠHOˆ
^Y\‹œÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈ
Hˆ
KœÛÜ

š\œÝÙXÛÛ™
HOˆ
ÙXÛÛ™œÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈ
HH
š\œÝœÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈ
H
ÙXÛÛ™œÙX\ÛÛ”Ý]ÏË˜\ÜÚ\ÝÈÏÈ
HH
š\œÝœÙX\ÛÛ”Ý]ÏË˜\ÜÚ\ÝÈÏÈ
H
ÙXÛÛ™œÙX\ÛÛ”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
HH
š\œÝœÙX\ÛÛ”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
Hš\œÝ›˜[YK›ØØ[PÛÛ\\™JÙXÛÛ™›˜[YJJVÌNÃBˆYˆ
ÜØÛÜ™\ŠHY]Ø\™
•ÜØÛÜ™\ˆ‹XYÝYRYXYÝYS˜[YKÜØÛÜ™\ŠNÃBˆÛÛœÝ[Ý[™Ô^Y\ˆH™\Ý\™›Ü›X[˜ÙJXYÝYT^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜YÙHHŒJJNÃBˆYˆ
[Ý[™Ô^Y\ŠHY]Ø\™
–[Ý[™È^Y\ˆÙˆHÙX\ÛÛˆ‹XYÝYRYXYÝYS˜[YK[Ý[™Ô^Y\ŠNÃBˆCBˆÛÛœÝÛÜ›Ú[›™\ˆH™\Ý\™›Ü›X[˜ÙJ[YÚX›JNÃBˆYˆ
ÛÜ›Ú[›™\ŠHY]Ø\™
•ÛÜ›^Y\ˆÙˆHYX\ˆ‹˜Ø\™Y\‹]ÛÜ›‹XÝ]™HØ\™Y\ˆXYÝY\È‹ÛÜ›Ú[›™\ŠNÃBˆ™]\›ˆ]Ø\™ÎÃBŸCBƒB™^Ü[˜Ý[Ûˆ™YÚ[“™^ÙX\ÛÛŠØ\™Y\ŽˆØ\™Y\ŠNˆØ\™Y\ˆÃBˆYˆ
Z\ÔÙX\ÛÛÛÛ\]JØ\™Y\ŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝX[˜YÙYÛX’YH™^[™[\ÞYYÈ[ˆ™^˜ÛX’YÃBˆÛÛœÝš[š\ÚYÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆÛÛœÝÙX\ÛÛ]Ø\™ÈHØ[Ý[]TÙX\ÛÛ]Ø\™Ê™^š[š\ÚYÙX\ÛÛŠNÃBˆ™^˜]Ø\™\ÝÜžHHË‹‹Š™^˜]Ø\™\ÝÜžHÏÈ×JK‹‹œÙX\ÛÛ]Ø\™×NÃBˆÛÛœÝX›HHÙ]X›J™^Ù]ÛXŠ™^
K›XYÝYRY
NÃBˆÛÛœÝÛXYÝYHHÙ]Ý\œ™[XYÝYJ™^
NÃBˆÛÛœÝ›ÝÈHX›K™š[™

[žJHOˆ[žK˜ÛX’YOOH™^˜ÛX’Y
HNÃBˆÛÛœÝš[˜[ÜÚ][ÛˆHX›K™š[™[™^

[žJHOˆ[žK˜ÛX’YOOH™^˜ÛX’Y
H
ÈNÃBˆÛÛœÝš[˜[X›\ÈH™]ÈX\
Ë‹‹›™]ÈÙ]
™^˜ÛXœË›X\

ÛXŠHOˆÛX‹›XYÝYRY
JWK›X\

XYÝYRY
HOˆÛXYÝYRYÙ]X›J™^XYÝYRY
WJJNÃBˆ›Üˆ
ÛÛœÝÝ\Ü\ÛXˆÙˆ™^˜ÛXœÊHÃBˆÛÛœÝXYÝYUX›HHš[˜[X›\Ë™Ù]
Ý\Ü\ÛX‹›XYÝYRY
HÏÈ×NÃBˆÛÛœÝÜÚ][ÛˆHXYÝYUX›K™š[™[™^

[žJHOˆ[žK˜ÛX’YOOHÝ\Ü\ÛX‹šY
H
ÈNÃBˆY˜[˜ÙTÝ\Ü\‘Ù[™\˜][ÛœÊÝ\Ü\ÛX‹ÜÚ][Ûˆˆ	‰ˆÜÚ][ÛˆHÝ\Ü\ÛX‹\™Ù]ÜÚ][ÛŠNÃBˆCBˆ™]šY]ÓÝÛ™\œÚ\ÙX\ÛÛŠ™^š[š\ÚYÙX\ÛÛ‹š[˜[X›\ÊNÃBˆYˆ
X[˜YÙYÛX’Y
H™^›X]Ú\˜Ú]™HHË‹‹Š™^›X]Ú\˜Ú]™HÏÈ×JK‹‹›™^™š^\™\Ë™š[\Š
š^\™JHOˆš^\™Kœ^YY	‰ˆ
š^\™KšÛYPÛX’YOOHX[˜YÙYÛX’Yš^\™K˜]Ø^PÛX’YOOHX[˜YÙYÛX’Y
JK‹‹Š™^™ÛY\ÝXÐÝ\š^\™\ÈÏÈ×JK™š[\Š
š^\™JHOˆš^\™Kœ^YY	‰ˆ
š^\™KšÛYPÛX’YOOHX[˜YÙYÛX’Yš^\™K˜]Ø^PÛX’YOOHX[˜YÙYÛX’Y
JK‹‹Š™^˜ÛÛ[™[[š^\™\ÈÏÈ×JK™š[\Š
š^\™JHOˆš^\™Kœ^YY	‰ˆ
š^\™KšÛYPÛX’YOOHX[˜YÙYÛX’Yš^\™K˜]Ø^PÛX’YOOHX[˜YÙYÛX’Y
JWNÃBˆYˆ
X[˜YÙYÛX’Y
H™^š\ÝÜžK[œÚY
ÃBˆÙX\ÛÛŽˆ™^œÙX\ÛÛ‹BˆÛXŽˆÙ]ÛXŠ™^
K›˜[YKBˆÛX’Yˆ™^˜ÛX’YBˆXYÝYRYˆÛXYÝYKšYBˆXYÝYS˜[YNˆÛXYÝYK›˜[YKBˆÜÚ][ÛŽˆš[˜[ÜÚ][Û‹BˆÚ[Îˆ›ÝËœÚ[ËBˆÚ[œÎˆ›ÝËÚ[œËBˆ˜]ÜÎˆ›ÝË™˜]ÜËBˆÜÜÙ\Îˆ›ÝË›ÜÜÙ\ËBˆÛØ[Ñ›ÜŽˆ›ÝË™ÛØ[Ñ›Ü‹BˆÛØ[ÐYØZ[œÝˆ›ÝË™ÛØ[ÐYØZ[œÝBˆJNÃBˆÛÛœÝX[˜YÙ\\Ú[Y[HXÝ]™SX[˜YÙ\Ø\™Y\\Ú[Y[
™^
NÃBˆYˆ
X[˜YÙ\\Ú[Y[
HX[˜YÙ\\Ú[Y[œÙX\ÛÛœËœ\Ú
ÃBˆÙX\ÛÛŽˆš[š\ÚYÙX\ÛÛ‹BˆXYÝYRYˆÛXYÝYKšYBˆXYÝYS˜[YNˆÛXYÝYK›˜[YKBˆÜÚ][ÛŽˆš[˜[ÜÚ][Û‹BˆÛXÛÝ[ˆÛXYÝYK˜ÛXœËBˆÚ[Îˆ›ÝËœÚ[ËBˆÚ[œÎˆ›ÝËÚ[œËBˆ˜]ÜÎˆ›ÝË™˜]ÜËBˆÜÜÙ\Îˆ›ÝË›ÜÜÙ\ËBˆÚ[\[ÛŽˆš[˜[ÜÚ][ÛˆOOHKBˆ›Û[ÝYˆ˜[ÙKBˆ™[YØ]Yˆ˜[ÙKBˆ™XÛÜ™˜XÚÙYˆYKBˆJNÃBˆÛÛœÝ™]š[Ý\ÓXYÝYPžPÛXˆH™]ÈX\
™^˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYÛX‹›XYÝYRYJJNÃBˆÛÛœÝ™]š[Ý\ÓXYÝYUY\žPÛXˆH™]ÈX\
™^˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
KY\—JJNÃBˆ\Q[™Û\Ú›Û[Ý[ÛœÐ[™™[YØ][ÛœÊ™^
NÃBˆÛÛœÝÛÜ›[Ý™[Y[H\UÛÜ››Û[Ý[ÛœÐ[™™[YØ][ÛœÊ™^
NÃBˆÛÛœÝXÝ]™UÛÜ›ÛÝ[šY\ÈH™]ÈÙ]
™^˜ÛXœÃBˆ™š[\Š
ÛXŠHOˆÛX‹˜ÛÝ[žHOOH‘[™Û[™ˆ	‰ˆÓÔ“ÓPQÕQTËœÛÛYJ
XYÝYJHOˆXYÝYKšYOOHÛX‹›XYÝYRY
JCBˆ›X\

ÛXŠHOˆÛX‹˜ÛÝ[žJJNÃBˆÛÛœÝ˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛˆHÚ[][]P˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛŠš[š\ÚYÙX\ÛÛ‹XÝ]™UÛÜ›ÛÝ[šY\Ë™^ÛÜ›XYÝYSÝ™\œšY\ÈÏÈßJNÃBˆ™^ÛÜ›XYÝYSÝ™\œšY\ÈH˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛ‹›Ý™\œšY\ÎÃBˆ™^ÛÜ›XYÝYR\ÝÜžHHË‹‹Š™^ÛÜ›XYÝYR\ÝÜžHÏÈ×JK™š[\Š
Ý[[X\žJHOˆJÝ[[X\žKœÙX\ÛÛˆOOHš[š\ÚYÙX\ÛÛˆ	‰ˆXXÝ]™UÛÜ›ÛÝ[šY\Ëš\ÊÓÔ“ÐÓÕS•’QTÖÜÝ[[X\žK˜ÛÝ[žR[™^OË˜ÛÝ[žHÏÈˆŠJJK‹‹˜˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛ‹œÝ[[X\šY\×NÃBˆ™^›XYÝYR\ÝÜžHÏÏH×NÃBˆÛÛœÝXÝ]™SXYÝYQYš[š][ÛœÈHË‹‹‘S‘ÓTÒÓPQÕQTË‹‹‘S‘ÓTÒÔ‘QÒSÓSÑ‘QQT”Ë‹‹•ÓÔ“ÓPQÕQT×CBˆ™š[\Š
XYÝYJHOˆš[˜[X›\Ëš\ÊXYÝYKšY
H	‰ˆ
š[˜[X›\Ë™Ù]
XYÝYKšY
OË›[™ÝÏÈ
Hˆ
NÃBˆ›Üˆ
ÛÛœÝXYÝYHÙˆXÝ]™SXYÝYQYš[š][ÛœÊHÃBˆÛÛœÝÛXœÒ[‘š[š\ÚYXYÝYHHš[˜[X›\Ë™Ù]
XYÝYKšY
HÏÈ×NÃBˆÛÛœÝ›Û[ÝYÛX’YÈHÛXœÒ[‘š[š\ÚYXYÝYCBˆ™š[\Š
›ÝÊHOˆ™]š[Ý\ÓXYÝYPžPÛX‹™Ù]
›ÝË˜ÛX’Y
HOOHXYÝYKšY	‰ˆXYÝYQYš[š][ÛŠÙ]ÛXŠ™^›ÝË˜ÛX’Y
K›XYÝYRY
KY\ˆXYÝYKY\ŠCBˆ›X\

›ÝÊHOˆ›ÝË˜ÛX’Y
NÃBˆÛÛœÝ™[YØ]YÛX’YÈHÛXœÒ[‘š[š\ÚYXYÝYCBˆ™š[\Š
›ÝÊHOˆ™]š[Ý\ÓXYÝYPžPÛX‹™Ù]
›ÝË˜ÛX’Y
HOOHXYÝYKšY	‰ˆXYÝYQYš[š][ÛŠÙ]ÛXŠ™^›ÝË˜ÛX’Y
K›XYÝYRY
KY\ˆˆXYÝYKY\ŠCBˆ›X\

›ÝÊHOˆ›ÝË˜ÛX’Y
NÃBˆÛÛœÝ›Û[ÝYH™]ÈÙ]
›Û[ÝYÛX’YÊNÃBˆÛÛœÝ™[YØ]YH™]ÈÙ]
™[YØ]YÛX’YÊNÃBˆÛÛœÝ\˜Ú]™YX›HH
š[˜[X›\Ë™Ù]
XYÝYKšY
HÏÈ×JK›X\

›ÝË[™^
NˆÛX\˜Ú]™TÙX\ÛÛˆOˆ
ÃBˆÙX\ÛÛŽˆš[š\ÚYÙX\ÛÛ‹BˆÛXŽˆ›ÝË˜ÛX‹BˆÛX’Yˆ›ÝË˜ÛX’YBˆXYÝYRYˆXYÝYKšYBˆXYÝYS˜[YNˆXYÝYK›˜[YKBˆÜÚ][ÛŽˆ[™^
ÈKBˆÚ[Îˆ›ÝËœÚ[ËBˆÚ[œÎˆ›ÝËÚ[œËBˆ˜]ÜÎˆ›ÝË™˜]ÜËBˆÜÜÙ\Îˆ›ÝË›ÜÜÙ\ËBˆ^YYˆ›ÝËœ^YYBˆÛØ[Ñ›ÜŽˆ›ÝË™ÛØ[Ñ›Ü‹BˆÛØ[ÐYØZ[œÝˆ›ÝË™ÛØ[ÐYØZ[œÝBˆ›Û[ÝYˆ›Û[ÝYš\Ê›ÝË˜ÛX’Y
KBˆ™[YØ]Yˆ™[YØ]Yš\Ê›ÝË˜ÛX’Y
KBˆJJNÃBˆÛÛœÝX›R[™^žPÛX’YH™]ÈX\
\˜Ú]™YX›K™›]X\

›ÝË[™^
HOˆ›ÝË˜ÛX’YÈÖÜ›ÝË˜ÛX’Y[™^H\ÈÛÛœÝHˆ×JJNÃBˆÛÛœÝ™\Ý[ÈH™^™š^\™\ÃBˆ™š[\Š
š^\™JHOˆš^\™K›XYÝYRYOOHXYÝYKšY	‰ˆš^\™Kœ^YY	‰ˆš^\™KšÛYQÛØ[ÈOOH[	‰ˆš^\™K˜]Ø^QÛØ[ÈOOH[
CBˆ™›]X\

š^\™JNˆXYÝYTÙX\ÛÛ”™\Ý[×HOˆÃBˆÛÛœÝÛYPÛX’[™^HX›R[™^žPÛX’Y™Ù]
š^\™KšÛYPÛX’Y
NÃBˆÛÛœÝ]Ø^PÛX’[™^HX›R[™^žPÛX’Y™Ù]
š^\™K˜]Ø^PÛX’Y
NÃBˆ™]\›ˆÛYPÛX’[™^OOH[™Yš[™Y]Ø^PÛX’[™^OOH[™Yš[™YÈ×HˆÖÙš^\™Kœ›Ý[™ÛYPÛX’[™^]Ø^PÛX’[™^š^\™KšÛYQÛØ[ÈKš^\™K˜]Ø^QÛØ[ÈWWNÃBˆJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆš\œÝÌHHÙXÛÛ™ÌHš\œÝÌWHHÙXÛÛ™ÌWHš\œÝÌ—HHÙXÛÛ™Ì—JNÃBˆ™^›XYÝYR\ÝÜžKœ\Ú
ÈÙX\ÛÛŽˆš[š\ÚYÙX\ÛÛ‹XYÝYRYˆXYÝYKšYXYÝYS˜[YNˆXYÝYK›˜[YKÛÝ[žNˆXYÝYK˜ÛÝ[žKX›Nˆ\˜Ú]™YX›K™\Ý[Ë™XÛÜ™Îˆ\š]™SXYÝYTÙX\ÛÛ”™XÛÜ™›ÛÚÊ\˜Ú]™YX›K™\Ý[ÊK›Û[ÝYÛX’YÎˆË‹‹œ›Û[ÝYÛX’Y×K™[YØ]YÛX’YÎˆË‹‹œ™[YØ]YÛX’Y×HJNÃBˆCBˆÛÛœÝ™]\™[Y[˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	Û™^šYN‰Û™^œÙX\ÛÛˆ
È_Nœ™]\™[Y[Ø
JNÃBˆ™^š[\›˜][Û˜[\˜Ú]™HHË‹‹Š™^š[\›˜][Û˜[\˜Ú]™HÏÈ×JK‹‹Š™^š[\›˜][Û˜[š^\™\ÈÏÈ×JK™š[\Š
š^\™JHOˆš^\™Kœ^YY
WNÃBˆ™^œÙX\ÛÛˆ
ÏHNÃBˆ™^œ›Ý[™HNÃBˆ™^˜Ø[[™\‘]HH	ÌŒˆ
È™^œÙX\ÛÛˆH_KLËLXÃBˆ›Üˆ
ÛÛœÝ]Ø^PÛXˆÙˆ™^˜ÛXœÊHÃBˆÛÛœÝ[›X[]Ø^PÛÜÝHÙ]ØØ[›ÛÝ˜[]Ø^QY™™XÝÊ]Ø^PÛXŠK˜[›X[ÛÜÝÃBˆYˆ
[›X[]Ø^PÛÜÝH
HÛÛ[YNÃBˆYˆ
]Ø^PÛX‹˜˜[[˜ÙHH[›X[]Ø^PÛÜÝ
HÃBˆ]Ø^PÛX‹˜˜[[˜ÙHOH[›X[]Ø^PÛÜÝÃBˆ]Ø^PÛX‹›ØØ[]Ø^\Ñ[™YÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^]Ø^PÛX‹šY
JH™^™š[˜[˜ÙK[œÚY
È]NˆŒH[‹X™[ˆ“ØØ[›ÛÝ˜[›ÙÜ˜[[YH[]™\žH‹[[Ý[ˆX[›X[]Ø^PÛÜÝJNÃBˆH[ÙHÃBˆ[]H]Ø^PÛX‹›ØØ[]Ø^\Ñ[™YÙX\ÛÛŽÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^]Ø^PÛX‹šY
JH™^›™]ÜË[œÚY
ÈYˆ]Ø^\Ë\]\ÙY\ÉÛ™^œÙX\ÛÛŸX]NˆŒH[‹XY[™Nˆ“ØØ[[Ý]›ÙÜ˜[[Y\È™YY™[™]ÙY[™[™È‹›ÙNˆHÛXˆÛÝ[›ÝÛÝ™\ˆ	Ù›Ü›X][Û™^J[›X[]Ø^PÛÜÝ
_H[ˆ[›X[[]™\žHÛÜÝËˆØÚÛÛY™š[X]H[™ÛÛ[][š]H]Ø^\È\™H]\ÙY›Üˆ\ÈÙX\ÛÛŽÈ[™H›ÙÜ˜[[YH\Ü˜YHÚ[ˆš[˜[˜Ù\È[ÝÈÈ™\Ý\[K˜\Nˆ˜ÛXˆ‹\™Ù[ˆYHJNÃBˆCBˆCBˆY˜[˜ÙTÝY™“Y[ÜœÚ\
™^
NÃBˆYˆ
™^›X[˜YÙ\“X]™OËœÝ]\ÈOOH˜XÝ]™HŠH™^›X[˜YÙ\“X]™HHÈ‹‹›™^›X[˜YÙ\“X]™KÝ]\Îˆ˜ÛÛ\]Y‹Y\ÜØYÙNˆ–[Ý\ˆX]™H\È[™Y\ÈH™]ÈÙX\ÛÛˆ™YÚ[œËˆˆNÃBˆÙ]QYT^Y\“Ø[œÊ™^
NÃBˆÛÛœÝ\Ù\ÛÛ˜XÝ\\\™\ÎˆÝš[™Ö×HH×NÃBˆÛÛœÝ™]\™Y˜[Y\ÎˆÝš[™Ö×HH×NÃBˆÛÛœÝ™]ÛT™]\™Yˆ^Y\–×HH×NÃBˆÛÛœÝZT^\›ÛH™]ÈX\Ýš[™Ë[X™\Š
NÃBˆÛÛœÝ^Y\œÐžPÛX‘›Ü‘]™[ÜY[H™]ÈX\Ýš[™Ë^Y\–×OŠ
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
\^Y\‹˜ÛX’Y
HÛÛ[YNÃBˆÛÛœÝ›ÜÝ\ˆH^Y\œÐžPÛX‘›Ü‘]™[ÜY[™Ù]
^Y\‹˜ÛX’Y
HÏÈ×NÃBˆ›ÜÝ\‹œ\Ú
^Y\ŠNÃBˆ^Y\œÐžPÛX‘›Ü‘]™[ÜY[œÙ]
^Y\‹˜ÛX’Y›ÜÝ\ŠNÃBˆYˆ
^Y\‹˜YÙHHN
HZT^\›ÛœÙ]
^Y\‹˜ÛX’Y
ZT^\›Û™Ù]
^Y\‹˜ÛX’Y
HÏÈ
H
È^Y\‹ØYÙJNÃBˆCBˆÛÛœÝÝ[™\™ÐžQ]™[ÜY[ÛXˆH™]ÈX\
™^˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYÙ]ÛX”›Ù™\ÜÚ[Û˜[Ý[™\™Ê™^ÛX‹šY^Y\œÐžPÛX‘›Ü‘]™[ÜY[
WJJNÃBˆÛÛœÝØØ[]Ø^QY™™XÝÐžQ]™[ÜY[ÛXˆH™]ÈX\
™^˜ÛXœË›X\

ÛXŠHOˆØÛX‹šYÙ]ØØ[›ÛÝ˜[]Ø^QY™™XÝÊÛX‹™^œÙX\ÛÛŠWJJNÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆ^Y\‹˜YÙH
ÏHNÃBˆ^Y\‹›XY\œÚ\HXY\œÚ\›Ü”^Y\Š^Y\‹šY^Y\‹˜YÙK^Y\‹œ\œÛÛ˜[]JNÃBˆÛÛœÝYÙS]™[HÜ]XY]™[›ÜYÙJ^Y\‹˜YÙJNÃBˆÛÛœÝ]Ø^SÜ™\ŽˆÜ]XY]™[×HHÈ‘›Ý[™][Ûˆ‹XØY[^H‹•LMˆ‹•LN‹”™\Ù\™\È‹‘š\œÝX[H—NÃBˆYˆ
\^Y\‹œÜ]XY]™[]Ø^SÜ™\‹š[™^ÙŠYÙS]™[
Hˆ]Ø^SÜ™\‹š[™^ÙŠ^Y\‹œÜ]XY]™[
JH^Y\‹œÜ]XY]™[HYÙS]™[ÃBˆYˆ
^Y\‹˜ÛX’Y	‰ˆZ\ÓX[˜YÙYÛXŠ™^^Y\‹˜ÛX’Y
H	‰ˆ^Y\‹˜YÙHHN	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈHJHÃBˆÛÛœÝÛXˆH™^˜ÛXœË™š[™

][JHOˆ][KšYOOH^Y\‹˜ÛX’Y
NÃBˆÛÛœÝ^\›ÛHZT^\›Û™Ù]
^Y\‹˜ÛX’Y
HÏÈÃBˆÛÛœÝ˜\ÜH^Y\‹›X[˜YÙ\”˜\ÜÏÈNÃBˆÛÛœÝ[Xš][Û‘Ø\HX]›X^
^Y\‹›Ý™\˜[HX]œ›Ý[™

ÛXËœ™\]][ÛˆÏÈ
H
ˆŠJNÃBˆÛÛœÝYÙTš\ÚÈHX]›X^
^Y\‹˜YÙHHÌ
H
ˆŒŽÃBˆÛÛœÝ™[™]Ø[Ú[˜ÙHHX]›X^
ŒNX]›Z[ŠŽMKÍƒBˆ
È

ÛXË˜›Ø\™\ÝÏÈL
HHL
H
ˆŒÃBˆ
È
^Y\‹›[Ü˜[HHŒ
H
ˆŒƒBˆ
È
˜\ÜHMJH
ˆŒƒBˆH[Xš][Û‘Ø\
ˆŒMBˆHYÙTš\ÚÃBˆHX]›X^
^\›ÛH
ÛXËØYÙPYÙ]ÏÈ
JH
ˆŒŠJNÃBˆÛÛœÝ™[™]Ø[˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	Û™^šYN‰Û™^œÙX\ÛÛŸNœ™[™]Ø[‰Ü^Y\‹šYX
JNÃBˆÛÛœÝ™]\˜[”™[™]Ø[[Z]H^Y\‹˜YÙHHÍÈˆ^Y\‹˜YÙHHÌÈÈˆNÃBˆYˆ
™[™]Ø[˜[™ÛJ
HX]›Z[Š™[™]Ø[Ú[˜ÙK™]\˜[”™[™]Ø[[Z]
JH^Y\‹˜ÛÛ˜XÝYX\œÈHˆ
ÈX]™›ÛÜŠ™[™]Ø[˜[™ÛJ
H
ˆÊNÃBˆCBˆÛÛœÝÛÛ˜XÝ\›\ÈH^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆÛÛœÝÛÛ˜XÝÛXˆHÛÛ˜XÝ\›\ÈÈ™^˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHÛÛ˜XÝ\›\Ë˜ÛX’Y
Hˆ[ÃBˆYˆ
ÛÛ˜XÝ\›\È	‰ˆÛÛ˜XÝÛXˆ	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈˆ
HÃBˆYˆ
^Y\‹˜ÛÛ˜XÝYX\œÈˆH	‰ˆÛÛ˜XÝ\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[ˆ
HÃBˆ^Y\‹ØYÙHHX]œ›Ý[™
^Y\‹ØYÙH
ˆ
H
ÈÛÛ˜XÝ\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[ÈL
HÈL
H
ˆLÃBˆCBˆÛÛœÝ™]š[Ý\ÕY\ˆH™]š[Ý\ÓXYÝYUY\žPÛX‹™Ù]
ÛÛ˜XÝÛX‹šY
NÃBˆÛÛœÝ™]ÕY\ˆHXYÝYQYš[š][ÛŠÛÛ˜XÝÛX‹›XYÝYRY
KY\ŽÃBˆYˆ
™]š[Ý\ÕY\ˆOOH[™Yš[™Y	‰ˆ™]ÕY\ˆˆ™]š[Ý\ÕY\ˆ	‰ˆÛÛ˜XÝ\›\Ëœ™[YØ][Û•ØYÙQ›Ü\˜Ù[ˆ
HÃBˆÛÛœÝ™]š[Ý\ÕØYÙHH^Y\‹ØYÙNÃBˆ^Y\‹ØYÙHHX]œ›Ý[™
^Y\‹ØYÙH
ˆ
HHÛÛ˜XÝ\›\Ëœ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÈL
HÈL
H
ˆLÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^ÛÛ˜XÝÛX‹šY
H	‰ˆ^Y\‹ØYÙH™]š[Ý\ÕØYÙJH™^›™]ÜË[œÚY
ÈYˆÛÛ˜XÝ\™[YØ][Û‹XÛ]\ÙKIÛ™^œÙX\ÛÛŸKIÜ^Y\‹šYX]NˆŒH[‹XY[™Nˆ	Ü^Y\‹›˜[Y_IÜÈ™[YØ][ÛˆÛ]\ÙHZÙ\ÈY™™XÝ›ÙNˆH^Y\‰ÜÈÙYZÛHØYÙH˜[Èœ›ÛH	Ù›Ü›X][Û™^J™]š[Ý\ÕØYÙKYJ_HÈ	Ù›Ü›X][Û™^J^Y\‹ØYÙKYJ_H[™\ˆHYÜ™YY	ØÛÛ˜XÝ\›\Ëœ™[YØ][Û•ØYÙQ›Ü\˜Ù[IH™YXÝ[Û‹˜\Nˆ˜ÛXˆˆJNÃBˆCBˆYˆ
ÛÛ˜XÝ\›\Ë›ÞX[P›Û\Èˆ	‰ˆÛÛ˜XÝ\›\Ë›ÞX[TZY›ÝYÚÙX\ÛÛˆš[š\ÚYÙX\ÛÛŠHÃBˆÛÛ˜XÝÛX‹˜˜[[˜ÙHOHÛÛ˜XÝ\›\Ë›ÞX[P›Û\ÎÃBˆÛÛ˜XÝ\›\Ë›ÞX[TZY›ÝYÚÙX\ÛÛˆHš[š\ÚYÙX\ÛÛŽÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^ÛÛ˜XÝÛX‹šY
JH™^™š[˜[˜ÙK[œÚY
È]NˆŒH[‹X™[ˆÞX[H^[Y[0­È	Ü^Y\‹›˜[Y_X[[Ý[ˆXÛÛ˜XÝ\›\Ë›ÞX[P›Û\ÈJNÃBˆCBˆCBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHX]›X^
^Y\‹˜ÛÛ˜XÝYX\œÈHJNÃBˆ^Y\‹žY[ÝÐØ\™Õ\ÔÙX\ÛÛˆHÃBˆ^Y\‹œÙX\ÛÛ”Ý]ÈH[\T^Y\”Ý]Ê
NÃBˆÛÛœÝ]™[ÜY[˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	Û™^šYN‰Û™^œÙX\ÛÛŸN™]™[ÜY[‰Ü^Y\‹šYX
JNÃBˆÛÛœÝ]™[ÜY[ÛXˆH^Y\‹˜ÛX’YÈ™^˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH^Y\‹˜ÛX’Y
Hˆ[ÃBˆÛÛœÝÛØXÚ\ÈH
]™[ÜY[ÛXËœÝY™ˆÏÈ×JK™š[\Š
\œÛÛŠHOˆÈ‘š\œÝUX[HX[˜YÙ\ˆ‹\ÜÚ\Ý[X[˜YÙ\ˆ‹‘š\œÝUX[HÛØXÚ‹‘š]™\ÜÈÛØXÚ‹‘ÛØ[ÙY\[™ÈÛØXÚ—Kš[˜ÛY\Ê\œÛÛ‹œ›ÛJJNÃBˆÛÛœÝÛØXÚXš[]HHÛØXÚ\Ë›[™ÝÈÛØXÚ\Ëœ™YXÙJ
Ý[K\œÛÛŠHOˆÝ[H
È\œÛÛ‹˜Xš[]K
HÈÛØXÚ\Ë›[™ÝˆNÃBˆÛÛœÝYÙQÜ›ÝÝH^Y\‹˜YÙHHLˆÈÎˆ^Y\‹˜YÙHHMÈÈÌˆˆ^Y\‹˜YÙHHŒˆÈMˆˆ^Y\‹˜YÙHHHÈŒÍˆ^Y\‹˜YÙHHŽÈŒMˆÃBˆÛÛœÝ›ØÝ\ÑÜ›ÝÝH^Y\‹˜Z[š[™Ñ›ØÝ\ÈOOH”™\ÝˆÈLŒMHˆÈ•XÚšXØ[‹•XÝXØ[‹”\ÚXØ[‹‘š[š\Ú[™È‹‘ÛØ[ÙY\[™È‹‘[™[Y[[È—Kš[˜ÛY\Ê^Y\‹˜Z[š[™Ñ›ØÝ\ÊHÈŒHˆÃBˆÛÛœÝ[›X[Ý[\™HHÝ[™\™ÐžQ]™[ÜY[ÛX‹™Ù]
]™[ÜY[ÛXËšYÏÈˆŠNÃBˆÛÛœÝ[›X[›Ù™\ÜÚ[Û˜[\ÛHHŽH
È
^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY^Y\‹œ\œÛÛ˜[]JJHÈLÃBˆÛÛœÝØØ[]Ø^QÜ›ÝÝH^Y\‹˜YÙHHMHÈ
ØØ[]Ø^QY™™XÝÐžQ]™[ÜY[ÛX‹™Ù]
]™[ÜY[ÛXËšYÏÈˆŠOË™X\›QÜ›ÝÝ][\Y\ˆÏÈJHˆNÃBˆÛÛœÝ[›X[]™[ÜY[Ú[˜ÙHHX]›X^
X]›Z[ŠŽM
YÙQÜ›ÝÝ
È
ÛØXÚXš[]HHL
H
ˆŒˆ
È

]™[ÜY[ÛXË˜Z[š[™Ó]™[ÏÈJHHJH
ˆŒH
È›ØÝ\ÑÜ›ÝÝ
H
ˆ
[›X[Ý[\™OË˜Z[š[™Ó][\Y\ˆÏÈJH
ˆ[›X[›Ù™\ÜÚ[Û˜[\ÛH
ˆØØ[]Ø^QÜ›ÝÝ
JNÃBˆYˆ
^Y\‹˜YÙHHŽ	‰ˆ^Y\‹›Ý™\˜[^Y\‹œÝ[X[	‰ˆ]™[ÜY[˜[™ÛJ
H[›X[]™[ÜY[Ú[˜ÙJH^Y\‹›Ý™\˜[
ÏHNÃBˆYˆ
^Y\‹˜YÙHHŽJH^Y\‹›Ý™\˜[HX]›X^
ÍK^Y\‹›Ý™\˜[H
^Y\‹˜YÙHHÍHÈˆˆJJNÃBˆÛÛœÝ™]\™[Y[š\ÚÈH™]\™[Y[Ú[˜ÙJ^Y\‹˜YÙK^Y\‹˜Ø\™Y\’[š\žUÙYZÜÈÏÈ
NÃBˆYˆ
™]\™[Y[š\ÚÈˆ	‰ˆ™]\™[Y[˜[™ÛJ
H™]\™[Y[š\ÚÊHÃBˆÛÛœÝ\ÝÛX’YH^Y\‹˜ÛX’YÏÈ^Y\‹˜ÛX’\ÝÜžOË™š[\Š
™XÛÜ™
HOˆ™XÛÜ™˜ÛX’Y
K˜]
LJOË˜ÛX’YÏÈ[ÃBˆ^Y\‹˜ÛX’\ÝÜžOË™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™˜ÛX’YOOH^Y\‹˜ÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆH™^œÙX\ÛÛˆHNÈJNÃBˆYˆ
\ÝÛX’Y
H^Y\‹œ™]\™Yœ›ÛPÛX’YH\ÝÛX’YÃBˆ^Y\‹˜ÛX’YH[ÃBˆ^Y\‹œ™]\™YHYNÃBˆ[]H^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆ™]\™Y˜[Y\Ëœ\Ú
^Y\‹›˜[YJNÃBˆ™]ÛT™]\™Yœ\Ú
^Y\ŠNÃBˆ™^œ™]\™Y^Y\’YÈÏÏH×NÃBˆ™^œ™]\™Y^Y\’YËœ\Ú
^Y\‹šY
NÃBˆH[ÙHYˆ
^Y\‹˜YÙHHN	‰ˆ^Y\‹˜ÛX’Y	‰ˆ^Y\‹˜ÛÛ˜XÝYX\œÈOOH	‰ˆJ^Y\‹˜YÙHHÍ	‰ˆZ\ÓX[˜YÙYÛXŠ™^^Y\‹˜ÛX’Y
JJHÃBˆÛÛœÝ™]š[Ý\ÐÛX’YH^Y\‹˜ÛX’YÃBˆ^Y\‹˜ÛX’\ÝÜžOË™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™˜ÛX’YOOH^Y\‹˜ÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆH™^œÙX\ÛÛˆHNÈJNÃBˆ^Y\‹˜ÛX’YH[ÃBˆ[]H^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^™]š[Ý\ÐÛX’Y
JH\Ù\ÛÛ˜XÝ\\\™\Ëœ\Ú
^Y\‹›˜[YJNÃBˆCBˆ^Y\‹˜]šX]\ÈH›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][Û‹^Y\‹˜]šX]QÜ›ÝÝ
NÃBˆYˆ
^Y\‹˜YÙHŒJHÃBˆÛÛœÝ]\ÝH^Y\‹˜XØY[^R\ÝÜžOË˜]
LJNÃBˆYˆ
]\Ý	‰ˆ]\ÝœÜ]XY]™[OOHYÙS]™[
H^Y\‹˜XØY[^R\ÝÜžHKœ\Ú
ÈÙX\ÛÛŽˆ™^œÙX\ÛÛ‹YÙNˆ^Y\‹˜YÙKÜ]XY]™[ˆYÙS]™[XØY[^S]™[ˆÙ]ÛXŠ™^^Y\‹˜ÛX’YÏÈ™^˜ÛX’Y
K˜XØY[^S]™[JNÃBˆCBˆCBˆ[Ý™Q^\™Y™]\˜[œÑÝÛŠ™^
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œÊHÃBˆYˆ
^Y\‹œ™]\™Y^Y\‹˜YÙHÍ^Y\‹˜ÛÛ˜XÝYX\œÈˆ\^Y\‹˜ÛX’Y\ÓX[˜YÙYÛXŠ™^^Y\‹˜ÛX’Y
JHÛÛ[YNÃBˆÛÛœÝ™]š[Ý\ÐÛX’YH^Y\‹˜ÛX’YÃBˆ^Y\‹˜ÛX’\ÝÜžOË™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™˜ÛX’YOOH™]š[Ý\ÐÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆH™^œÙX\ÛÛˆHNÈJNÃBˆ^Y\‹˜ÛX’YH[ÃBˆ^Y\‹ØYÙHHÃBˆ[]H^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆCBˆÛÛœÝ›Ü›Y\”^Y\\Ú[Y[ÎˆÈ^Y\’YˆÝš[™ÎÈ˜[YNˆÝš[™ÎÈÛX’YˆÝš[™ÎÈ›ÛNˆÝY™”›ÛHV×HH×NÃBˆÛÛœÝÛØXÚ\ÐžT™]\š[™ÐÛXˆH™]ÈX\Ýš[™Ë^Y\–×OŠ
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™]ÛT™]\™Y
HÃBˆÛÛœÝÛX’YH^Y\‹œ™]\™Yœ›ÛPÛX’YÃBˆYˆ
XÛX’Y
^Y\‹˜Ø\™Y\”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈ
HÌ
^Y\‹›XY\œÚ\ÏÈ
HÌ
HÛÛ[YNÃBˆÛÛœÝØ[™Y]\ÈHÛØXÚ\ÐžT™]\š[™ÐÛX‹™Ù]
ÛX’Y
HÏÈ×NÃBˆØ[™Y]\Ëœ\Ú
^Y\ŠNÃBˆÛØXÚ\ÐžT™]\š[™ÐÛX‹œÙ]
ÛX’YØ[™Y]\ÊNÃBˆCBˆ›Üˆ
ÛÛœÝØÛX’YØ[™Y]\×HÙˆÛØXÚ\ÐžT™]\š[™ÐÛXŠHÃBˆÛÛœÝ™]\š[™ÐÛXˆH™^˜ÛXœË™š[™

][JHOˆ][KšYOOHÛX’Y
NÃBˆYˆ
\™]\š[™ÐÛXŠHÛÛ[YNÃBˆÛÛœÝØ[™Y]HHØ[™Y]\ËœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™›Ý™\˜[Hš\œÝ›Ý™\˜[
ÙXÛÛ™›XY\œÚ\ÏÈ
HH
š\œÝ›XY\œÚ\ÏÈ
JVÌNÃBˆÛÛœÝ[™XYP\Ú[YH
™]\š[™ÐÛX‹œÝY™ˆÏÈ×JKœÛÛYJ
Y[X™\ŠHOˆY[X™\‹™›Ü›Y\”^Y\’YOOHØ[™Y]KšY
NÃBˆYˆ
XØ[™Y]H[™XYP\Ú[Y
HÛÛ[YNÃBˆÛÛœÝX[˜YÙ\Ú[˜ÙHHÝX›TÙYY
	ØØ[™Y]KšYN™›Ü›Y\‹[X[˜YÙ\‹\›Ý]X
H	HLÃBˆÛÛœÝ™XÛÛY\ÓX[˜YÙ\ˆHXØ\™Y\‹›ÝÛ™\œÚ\Ø\™Y\ˆ	‰ˆZ\ÓX[˜YÙYÛXŠ™^™]\š[™ÐÛX‹šY
CBˆ	‰ˆØ[™Y]K˜YÙHHˆ	‰ˆØ[™Y]K›Ý™\˜[H	‰ˆ
Ø[™Y]K›XY\œÚ\ÏÈ
HHH	‰ˆX[˜YÙ\Ú[˜ÙHÃBˆÛÛœÝ\ÜÚ\Ý[Ú[˜ÙHHÝX›TÙYY
	ØØ[™Y]KšYN˜\ÜÚ\Ý[XÛØXÚ\›Ý]X
H	HLÃBˆÛÛœÝ›ÛNˆÝY™”›ÛHH™XÛÛY\ÓX[˜YÙ\ˆÈ‘š\œÝUX[HX[˜YÙ\ˆˆˆØ[™Y]KœÜÚ][ÛˆOOH‘ÒÈˆÈ‘ÛØ[ÙY\[™ÈÛØXÚˆˆ\ÜÚ\Ý[Ú[˜ÙHM	‰ˆ
Ø[™Y]K›XY\œÚ\ÏÈ
HHÎÈ\ÜÚ\Ý[X[˜YÙ\ˆˆˆ‘š\œÝUX[HÛØXÚŽÃBˆYˆ
›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆˆ	‰ˆ
™]\š[™ÐÛX‹œÝY™ˆÏÈ×JK›[™ÝHLŠHÛÛ[YNÃBˆÛÛœÝ›ØÝ\ÈH›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆˆÈ‘š\œÝ]X[HXY\œÚ\[™XÝXØ[™\\˜][Ûˆˆˆ›ÛHOOH\ÜÚ\Ý[X[˜YÙ\ˆˆÈ”^Y\ˆXY\œÚ\[™X]Ú™\\˜][ÛˆˆˆØ[™Y]KœÜÚ][ÛˆOOH‘ÒÈˆÈ‘ÛØ[ÙY\\ˆ\ÝšX][Ûˆ[™ÚÝÝÜ[™ÈƒBˆˆØ[™Y]KœÜÚ][ÛˆOOH‘QˆˆÈ‘Y™[œÚ]™HÜ™Ø[š\Ø][ÛˆƒBˆˆØ[™Y]KœÜÚ][ÛˆOOH“RQˆÈ”\ÜÚ[™È]\›œÈ[™ZYšY[^HƒBˆˆ‘š[š\Ú[™È[™]XÚÚ[™È[Ý™[Y[ŽÃBˆÛÛœÝXš[]HHX]›X^
KX]›Z[ŠX]œ›Ý[™
Î
ÈØ[™Y]K›Ý™\˜[
ˆŒÌˆ
È
Ø[™Y]K›XY\œÚ\ÏÈL
H
ˆŒŠJJNÃBˆÛÛœÝY[ÜˆH›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆˆÈ[ˆÚÛÜÙTÝY™“Y[ÜŠ™]\š[™ÐÛX‹œÝY™ˆÏÈ×K›ÛJNÃBˆÛÛœÝXÝXØ[YXHH\ÓX[˜YÙYÛXŠ™^™]\š[™ÐÛX‹šY
HÈØY™Q›ÛÝ˜[Ý[J™^œÝ[JHˆ™]\š[™ÐÛX‹˜ZUXÝXÜÏËœÝ[HÏÈ™]\š[™ÐÛX‹™˜OËXÝXØ[Y[]HÏÈ”ÜÜÙ\ÜÚ[ÛˆŽÃBˆÛÛœÝ\Ú[YNˆÝY™“Y[X™\ˆHÃBˆYˆ›Ü›Y\‹\^Y\‹\ÝY™‹IØØ[™Y]KšYXBˆ›Ü›Y\”^Y\’YˆØ[™Y]KšYBˆ‹‹ŠY[ÜˆÈÈY[Ü”ÝY™’YˆY[Ü‹šYY[ÜœÚ\Ý\YÙX\ÛÛŽˆ™^œÙX\ÛÛ‹Y[ÜœÚ\›ÙÜ™\ÜÎˆY[ÜœÚ\YXNˆXÝXØ[YXHHˆßJKBˆ˜[YNˆØ[™Y]K›˜[YKBˆ›ÛKBˆYÙNˆØ[™Y]K˜YÙKBˆ˜][Û˜[]NˆØ[™Y]K›˜][Û˜[]HÏÈ™]\š[™ÐÛX‹˜ÛÝ[žKBˆ™YÚ[ÛŽˆ™]\š[™ÐÛX‹œ™YÚ[Û‹Bˆ^\šY[˜ÙNˆX]›X^
ËØ[™Y]K˜YÙHHN
KBˆXš[]KBˆØYÙNˆX]œ›Ý[™

L
ÈXš[]H
ˆLˆ
È™]\š[™ÐÛX‹œ™\]][Ûˆ
ˆ
HÈL
H
ˆLBˆ›ØÝ\ËBˆÛX’Yˆ™]\š[™ÐÛX‹šYBˆÛX“˜[YNˆ™]\š[™ÐÛX‹›˜[YKBˆNÃBˆ™]\š[™ÐÛX‹œÝY™ˆÏÏH×NÃBˆYˆ
›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠHÃBˆÛÛœÝÝ]ÛÚ[™ÈH™]\š[™ÐÛX‹œÝY™‹™š[™

Y[X™\ŠHOˆY[X™\‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠNÃBˆ™]\š[™ÐÛX‹œÝY™ˆH™]\š[™ÐÛX‹œÝY™‹™š[\Š
Y[X™\ŠHOˆY[X™\‹œ›ÛHOOH‘š\œÝUX[HX[˜YÙ\ˆŠNÃBˆYˆ
Ý]ÛÚ[™ÊHÃBˆ™^œÝY™Ú[™Ù\ÈÏÏHßNÃBˆ™^œÝY™Ú[™Ù\ÖÛÝ]ÛÚ[™ËšYHH[ÃBˆCBˆ™]\š[™ÐÛX‹œÝY™‹œ\Ú
\Ú[YJNÃBˆ™^œÝY™Ú[™Ù\ÈÏÏHßNÃBˆ™^œÝY™Ú[™Ù\ÖØ\Ú[YKšYHH™]\š[™ÐÛX‹šYÃBˆÛÛœÝ\Ú[Y[ˆRSX[˜YÙ\Ú[™ÙHHÃBˆYˆ›Ü›Y\‹\^Y\‹[X[˜YÙ\‹IÛ™^œÙX\ÛÛŸKIÜ™]\š[™ÐÛX‹šYKIØØ[™Y]KšYXBˆÛX’Yˆ™]\š[™ÐÛX‹šYBˆÛX“˜[YNˆ™]\š[™ÐÛX‹›˜[YKBˆÝ]ÛÚ[™ÓX[˜YÙ\’YˆÝ]ÛÚ[™ÏËšYÏÈ˜XØ[[X[˜YÙ\‹\ÜÝ‹BˆÝ]ÛÚ[™ÓX[˜YÙ\“˜[YNˆÝ]ÛÚ[™ÏË›˜[YHÏÈ•˜XØ[ÜÝ‹Bˆ[˜ÛÛZ[™ÓX[˜YÙ\’Yˆ\Ú[YKšYBˆ[˜ÛÛZ[™ÓX[˜YÙ\“˜[YNˆ\Ú[YK›˜[YKBˆÙX\ÛÛŽˆ™^œÙX\ÛÛ‹Bˆ›Ý[™ˆ™^œ›Ý[™Bˆ™X\ÛÛŽˆHÛXˆ\Ú[È›Ü›Y\ˆ^Y\ˆ	ØØ[™Y]K›˜[Y_HY\ˆ™]\™[Y[BˆNÃBˆ™^›X[˜YÙ\’\ÝÜžHÏÏH×NÃBˆ™^›X[˜YÙ\’\ÝÜžK[œÚY
\Ú[Y[
NÃBˆ™]\š[™ÐÛX‹˜ZUXÝXÜÈÏÏHÜ™X]PRPÛX•XÝXÜÊ™]\š[™ÐÛX‹šY™]\š[™ÐÛX‹œ™\]][ÛŠNÃBˆ™]\š[™ÐÛX‹˜ZUXÝXÜË›X[˜YÙ\”™\ÜÝ\™HHŒÃBˆ™]\š[™ÐÛX‹˜ZUXÝXÜËÚ[›\ÜÔ[ˆHÃBˆ™]\š[™ÐÛX‹˜ZUXÝXÜË˜Y\][ÛÛÛÛÝÛˆHŽÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆ\Ú[Y[šYBˆ]NˆŒH[‹BˆXY[™Nˆ	ØØ[™Y]K›˜[Y_H\Ú[Y]	Ü™]\š[™ÐÛX‹›˜[Y_XBˆ›ÙNˆH›Ü›Y\ˆ	Ü™]\š[™ÐÛX‹›˜[Y_H^Y\ˆ[Ý™\ÈÝ˜ZYÚ[ÈX[˜YÙ[Y[Y\ˆ™]\™[Y[œš[™Ú[™È	ØØ[™Y]K›Ý™\˜[H^Z[™ÈXš[]K	ØØ[™Y]K›XY\œÚ\IHXY\œÚ\[™HÝ›Û™ÈÛÛ›™XÝ[ÛˆÚ]HÛX‹˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆ[œÝ\™PÛX”™\ÜÛœÚXš[]Y\Ê™]\š[™ÐÛXŠNÃBˆH[ÙH™]\š[™ÐÛX‹œÝY™‹œ\Ú
\Ú[YJNÃBˆ›Ü›Y\”^Y\\Ú[Y[Ëœ\Ú
È^Y\’YˆØ[™Y]KšY˜[YNˆØ[™Y]K›˜[YKÛX’Yˆ™]\š[™ÐÛX‹šY›ÛHJNÃBˆCBˆÛÛœÝX[˜YÙYÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ\Ù\‘›Ü›Y\”^Y\\Ú[Y[ÈHX[˜YÙYÛX’YÈ›Ü›Y\”^Y\\Ú[Y[Ë™š[\Š
\Ú[Y[
HOˆ\Ú[Y[˜ÛX’YOOHX[˜YÙYÛX‹šY
Hˆ×NÃBˆ›Üˆ
ÛÛœÝ\Ú[Y[Ùˆ\Ù\‘›Ü›Y\”^Y\\Ú[Y[ÊHÃBˆÛÛœÝ›Ü›Y\”^Y\ˆH™]ÛT™]\™Y™š[™

^Y\ŠHOˆ^Y\‹šYOOH\Ú[Y[œ^Y\’Y
NÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆ›Ü›Y\‹\^Y\‹\ÝY™‹IÛ™^œÙX\ÛÛŸKIØ\Ú[Y[œ^Y\’YXBˆ]NˆŒH[‹BˆXY[™Nˆ	Ø\Ú[Y[›˜[Y_H™YÚ[œÈHÛØXÚ[™ÈØ\™Y\ˆ]	ÛX[˜YÙYÛX‹›˜[Y_XBˆ›ÙNˆY\ˆ™]\š[™Èœ›ÛH^Z[™ËH›Ü›Y\ˆ	ÛX[˜YÙYÛX‹›˜[Y_H^Y\ˆ›Ú[œÈH›ÛÝ˜[ÝY™ˆ\È	Ø\Ú[Y[œ›ÛKÓÝÙ\Ø\ÙJ
_Kœš[™Ú[™È	ÓX]›X^
Ë
›Ü›Y\”^Y\Ë˜YÙHÏÈŒJHHN
_HYX\œÈ[ˆHØ[YK˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆCBˆÛÛœÝ[Ý]ÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ[Ý]˜[Z[PØXÚHHÜ™X]V[Ý]˜[Z[PØXÚJ™^
NÃBˆÛÛœÝXØY[^HH[Ý]ÛX‹˜XØY[^S]™[ÃBˆÛÛœÝ˜Y][Û”Ý[X[›Û\ÈH[Ý]ÛX‹™˜OË˜XØY[^U˜Y][ÛˆOOH‘[]H›ÙXÝ[ÛˆˆÈˆ[Ý]ÛX‹™˜OË˜XØY[^U˜Y][ÛˆOOH•XÚšXØ[]Ø^HˆÈÈˆŽÃBˆÛÛœÝ]Ø^TÝ[X[›Û\ÈH[Ý]ÛX‹™˜OËœ™XÜZ]Y[ÛXÞHOOHXØY[^H]Ø^HˆÈˆˆÃBˆÛÛœÝ[YØ]YXØY[^P›Û\ÈHÙ]™\ÜÛœÚXš[]QY™™XÝÊ™^
K˜XØY[^TÝ[X[›Û\ÎÃBˆÛÛœÝ˜[™ÛHH˜[™ÛQœ›ÛJŒÈ
È™^œÙX\ÛÛˆ
ˆL
NÃBˆÛÛœÝ\Ù\”]Ø^QY™™XÝÈHÙ]ØØ[›ÛÝ˜[]Ø^QY™™XÝÊ[Ý]ÛX‹™^œÙX\ÛÛŠNÃBˆÛÛœÝ™]\™[Y[ÐžPÛXˆH™]ÈX\Ýš[™Ë[X™\Š
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™]ÛT™]\™Y
HÃBˆYˆ
\^Y\‹œ™]\™Yœ›ÛPÛX’Y
HÛÛ[YNÃBˆ™]\™[Y[ÐžPÛX‹œÙ]
^Y\‹œ™]\™Yœ›ÛPÛX’Y
™]\™[Y[ÐžPÛX‹™Ù]
^Y\‹œ™]\™Yœ›ÛPÛX’Y
HÏÈ
H
ÈJNÃBˆCBˆÛÛœÝš]™VYX\“Û[ZÙHH
ÛX’YˆÝš[™ÊHOˆH
ÈX]›Z[Š™]\™[Y[ÐžPÛX‹™Ù]
ÛX’Y
HÏÈ
NÃBˆÛÛœÝ[Ý]ÛÝ[HX[˜YÙYÛX’YÈ
ÈXØY[^H
È
[Ý]ÛX‹œÝY][K˜XØY[^PØ[\\Ó]™[ÏÈ
H
È
[Ý]ÛX‹œÝY][Kž[Ý]ÝY][S]™[ÏÈ
H
È\Ù\”]Ø^QY™™XÝËš[ZÙT^Y\œÈ
ÈX]›Z[Š™]\™[Y[ÐžPÛX‹™Ù]
[Ý]ÛX‹šY
HÏÈ
HˆÃBˆÛÛœÝÜÚ][ÛœÎˆÜÚ][Û–×HHÈ‘ÒÈ‹‘Qˆ‹“RQ‹‘•Ñ—NÃBˆÛÛœÝ\Ù\XØY[^T]X[]HHX]›X^
LËX]›Z[ŠK
XØY[^HHŠH
ˆKH
È
[Ý]ÛX‹œÝY][K˜XØY[^PØ[\\Ó]™[ÏÈ
H
ˆJJNÃBˆ›Üˆ
][™^HÈ[™^[Ý]ÛÝ[È[™^
ÏHJHÃBˆÛÛœÝ[Ý]HÜ™X]T^Y\ŠIÛ™^œÙX\ÛÛŸKIÚ[™^
È_X™^˜ÛX’YÜÚ][ÛœÖÚ[™^	HÜÚ][ÛœË›[™ÝKÈ
ÈXØY[^H
ˆKK˜[™ÛK[Ý]ÛX‹˜ÛÝ[žKŽMÊNÃBˆ[Ý]˜YÙHH[™^š]™VYX\“Û[ZÙJ[Ý]ÛX‹šY
HÈHˆˆ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆLŠNÃBˆ[Ý]›XY\œÚ\HXY\œÚ\›Ü”^Y\Š[Ý]šY[Ý]˜YÙK[Ý]œ\œÛÛ˜[]JNÃBˆ[Ý]›Ý™\˜[HX]›X^
NX]›Z[ŠŒ‹X]œ›Ý[™
Lˆ
È[Ý]˜YÙH
ˆKMH
È˜[™ÛJ
H
ˆÈ
È\Ù\XØY[^T]X[]JJJNÃBˆ[Ý]œÝ[X[HX]›Z[ŠLK[Ý]›Ý™\˜[
ÈŒ
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆN
H
È˜Y][Û”Ý[X[›Û\È
È]Ø^TÝ[X[›Û\È
È[YØ]YXØY[^P›Û\È
ÈX]œ›Ý[™
\Ù\”]Ø^QY™™XÝËœÝ[X[›Û\ÊJNÃBˆ[Ý]ØYÙHHÃBˆ[Ý]˜[YHHÃBˆ[Ý]œÜ]XY]™[HÜ]XY]™[›ÜYÙJ[Ý]˜YÙJNÃBˆ[Ý]›X[˜YÙ\”˜\ÜHMNÃBˆ[Ý]˜ÛÛ˜XÝYX\œÈH[Ý]˜YÙHHMˆÈˆˆÃBˆ™Yœ™\Ú^Y\”›Ùš[J[Ý]™^œÙX\ÛÛŠNÃBˆ[šÖ[Ý]›ÛÝ˜[˜[Z[J™^[Ý]ÛX‹[Ý][Ý]˜[Z[PØXÚJNÃBˆ™^œ^Y\œËœ\Ú
[Ý]
NÃBˆCBˆ]ZV[Ý][ZÙ\ÈHÃBˆ›Üˆ
ÛÛœÝXØY[^PÛXˆÙˆ™^˜ÛXœË™š[\Š
][JHOˆ][KšYOOHX[˜YÙYÛX’Y
JHÃBˆÛÛœÝ[ZÙT˜[™ÛHH˜[™ÛQœ›ÛJÝX›TÙYY
	Û™^šYN‰Û™^œÙX\ÛÛŸNž[Ý]Z[ZÙN‰ØXØY[^PÛX‹šYX
JNÃBˆÛÛœÝ™]\™[Y[™\XÙ[Y[ÈHX]›Z[Š™]\™[Y[ÐžPÛX‹™Ù]
XØY[^PÛX‹šY
HÏÈ
NÃBˆÛÛœÝ[ZÙPÛÝ[H
ÈX]™›ÛÜŠXØY[^PÛX‹˜XØY[^S]™[ÈŠH
È
XØY[^PÛX‹œÝY][K˜XØY[^PØ[\\Ó]™[ÏÈ
H
È™]\™[Y[™\XÙ[Y[ÎÃBˆÛÛœÝXØY[^T]X[]HHX]›X^
LËX]›Z[ŠK
XØY[^PÛX‹˜XØY[^S]™[HŠH
ˆKH
È
XØY[^PÛX‹œÝY][K˜XØY[^PØ[\\Ó]™[ÏÈ
H
ˆJJNÃBˆÛÛœÝ˜Y][Û›Û\ÈHXØY[^PÛX‹™˜OË˜XØY[^U˜Y][ÛˆOOH‘[]H›ÙXÝ[ÛˆˆÈˆXØY[^PÛX‹™˜OË˜XØY[^U˜Y][ÛˆOOH•XÚšXØ[]Ø^HˆÈÈˆŽÃBˆÛÛœÝ]Ø^P›Û\ÈHXØY[^PÛX‹™˜OËœ™XÜZ]Y[ÛXÞHOOHXØY[^H]Ø^HˆÈˆˆÃBˆ›Üˆ
][™^HÈ[™^[ZÙPÛÝ[È[™^
ÏHJHÃBˆÛÛœÝYÙHH[™^š]™VYX\“Û[ZÙJXØY[^PÛX‹šY
HÈHˆˆ
ÈX]™›ÛÜŠ[ZÙT˜[™ÛJ
H
ˆLŠNÃBˆÛÛœÝÜÚ][ÛˆHÜÚ][ÛœÖÓX]™›ÛÜŠ[ZÙT˜[™ÛJ
H
ˆÜÚ][ÛœË›[™Ý
WNÃBˆÛÛœÝ[Ý]HÜ™X]T^Y\ŠZK^IÛ™^œÙX\ÛÛŸKIØXØY[^PÛX‹šYKIÚ[™^
È_XXØY[^PÛX‹šYÜÚ][Û‹Í
ÈYÙH
ˆÈ
ÈXØY[^T]X[]K[ZÙT˜[™ÛKXØY[^PÛX‹˜ÛÝ[žKŽMÊNÃBˆ[Ý]˜YÙHHYÙNÃBˆ[Ý]›XY\œÚ\HXY\œÚ\›Ü”^Y\Š[Ý]šYYÙK[Ý]œ\œÛÛ˜[]JNÃBˆ[Ý]›Ý™\˜[HX]›X^
NX]›Z[ŠŒ‹X]œ›Ý[™
Lˆ
ÈYÙH
ˆKMH
È[ZÙT˜[™ÛJ
H
ˆÈ
ÈXØY[^T]X[]JJJNÃBˆ[Ý]œÝ[X[HX]›Z[ŠLK[Ý]›Ý™\˜[
ÈŒ
ÈX]™›ÛÜŠ[ZÙT˜[™ÛJ
H
ˆN
H
È˜Y][Û›Û\È
È]Ø^P›Û\ÊNÃBˆ[Ý]ØYÙHHÃBˆ[Ý]˜[YHHÃBˆ[Ý]˜ÛÛ˜XÝYX\œÈHYÙHHMˆÈˆˆÃBˆ[Ý]œÜ]XY]™[HÜ]XY]™[›ÜYÙJYÙJNÃBˆ[Ý]›X[˜YÙ\”˜\ÜHMNÃBˆ™Yœ™\Ú^Y\”›Ùš[J[Ý]™^œÙX\ÛÛŠNÃBˆ[šÖ[Ý]›ÛÝ˜[˜[Z[J™^XØY[^PÛX‹[Ý][Ý]˜[Z[PØXÚJNÃBˆ™^œ^Y\œËœ\Ú
[Ý]
NÃBˆZV[Ý][ZÙ\È
ÏHNÃBˆCBˆCBˆYˆ
ZV[Ý][ZÙ\ÊH™^›™]ÜË[œÚY
ÈYˆÛÜ›^[Ý]Z[ZÙK\ÉÛ™^œÙX\ÛÛŸX]NˆŒH[‹XY[™NˆH™]ÈÙ[™\˜][Ûˆ[\œÈHXØY[ZY\È‹›ÙNˆ	ØZV[Ý][ZÙ\ßH[Ý[™È^Y\œÈ›Ú[ˆXØY[^H]Ø^\ÈXÜ›ÜÜÈHXÝ]™HXYÝY\Ëˆ[Ý]]X[]H™Y›XÝÈXXÚÛX‰ÜÈ]™[ÜY[˜XÚ[]Y\Ë˜\Nˆ˜ÛXˆˆJNÃBˆ›Üˆ
][™^HÈ[™^MŽÈ[™^
ÏHJHÃBˆÛÛœÝYÙHHH
È[™^ÃBˆÛÛœÝ›ÜÜXÝHÜ™X]T^Y\ŠØÛÝ]IÛ™^œÙX\ÛÛŸKIÚ[™^
È_XØÛÝ]IÛ™^œÙX\ÛÛŸXÜÚ][ÛœÖÊ™^œÙX\ÛÛˆ
È[™^
H	HÜÚ][ÛœË›[™ÝKÍH
ÈYÙH
ˆK˜[™ÛK[Ý]ÛX‹˜ÛÝ[žKŽM
NÃBˆ›ÜÜXÝ˜YÙHHYÙNÃBˆ›ÜÜXÝ›XY\œÚ\HXY\œÚ\›Ü”^Y\Š›ÜÜXÝšY›ÜÜXÝ˜YÙK›ÜÜXÝœ\œÛÛ˜[]JNÃBˆ›ÜÜXÝ›Ý™\˜[HX]›X^
M‹X]œ›Ý[™
MH
ÈYÙH
ˆKÈ
È˜[™ÛJ
H
ˆ
JNÃBˆ›ÜÜXÝœÝ[X[HX]›Z[ŠLK›ÜÜXÝ›Ý™\˜[
È
ÈX]™›ÛÜŠ˜[™ÛJ
H
ˆŒ
JNÃBˆ›ÜÜXÝØYÙHHÃBˆ›ÜÜXÝ˜[YHHÃBˆ›ÜÜXÝ˜ÛÛ˜XÝYX\œÈHÃBˆ›ÜÜXÝ˜ÛX’YH[ÃBˆ›ÜÜXÝœÜ]XY]™[HÜ]XY]™[›ÜYÙJYÙJNÃBˆ™Yœ™\Ú^Y\”›Ùš[J›ÜÜXÝ™^œÙX\ÛÛŠNÃBˆ™^œ^Y\œËœ\Ú
›ÜÜXÝ
NÃBˆCBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
™]\™Y˜[Y\Ë›[™Ý
HÃBˆ™^›™]ÜË[œÚY
ÈYˆ™]\™[Y[Ë\ÉÛ™^œÙX\ÛÛŸKIÛ™^˜ÛX’YX]NˆŒH[‹XY[™Nˆ	Ü™]\™Y˜[Y\Ë›[™ÝH^Y\‰Ü™]\™Y˜[Y\Ë›[™ÝOOHHÈˆˆˆœÈŸH™]\™Hœ›ÛHHØ[YX›ÙNˆ	Ü™]\™Y˜[Y\ËœÛXÙJJKš›Ú[Š‹Š_IÜ™]\™Y˜[Y\Ë›[™ÝˆHÈ[™	Ü™]\™Y˜[Y\Ë›[™ÝH_H[Ü™XˆˆŸHØ[[YHÛˆZ\ˆ^Z[™ÈØ\™Y\œËˆZ\ˆ™XÛÜ™È™[XZ[ˆ[ˆH\˜Ú]™NÈ^H\™H›ÈÛ™Ù\ˆ]˜Z[X›HÈÚYÛ‹˜\Nˆ˜ÛXˆ‹ÛÝ\˜ÙNˆØ\™Y\ˆ™XÛÜ™È‹™[XXš[]NˆLJNÃBˆCBˆYˆ
\Ù\ÛÛ˜XÝ\\\™\Ë›[™Ý
HÃBˆÛÛœÝ˜[Y\ÈH\Ù\ÛÛ˜XÝ\\\™\ËœÛXÙJJKš›Ú[Š‹ŠNÃBˆ™^›™]ÜË[œÚY
ÈYˆÛÛ˜XÝËY^\™YIÛ™^œÙX\ÛÛŸKIØÛX‹šYX]NˆŒH[‹XY[™Nˆ	Ý\Ù\ÛÛ˜XÝ\\\™\Ë›[™ÝH^Y\ˆÛÛ˜XÝ	Ý\Ù\ÛÛ˜XÝ\\\™\Ë›[™ÝOOHHÈˆˆˆœÈŸH^\™H]	ØÛX‹›˜[Y_X›ÙNˆ	Û˜[Y\ßIÝ\Ù\ÛÛ˜XÝ\\\™\Ë›[™ÝˆHÈ[™	Ý\Ù\ÛÛ˜XÝ\\\™\Ë›[™ÝH_HÝ\œØˆˆŸHX]™H\Èœ™YHYÙ[ÈY\ˆZ\ˆX[È[ˆÝ]ˆ™[™]Ø[È™YYÈ™HYÜ™YY™Y›Ü™HHÙX\ÛÛˆ[™Ë˜\Nˆ˜[œÙ™\ˆˆJNÃBˆCBˆ›Üˆ
ÛÛœÝÛÛ˜XÝÙˆÛX‹œÜÛœÛÜÛÛ˜XÝÈÏÈ×JHÛÛ˜XÝžYX\œÔ™[XZ[š[™ÈOHNÃBˆÛX‹œÜÛœÛÜÛÛ˜XÝÈH
ÛX‹œÜÛœÛÜÛÛ˜XÝÈÏÈ×JK™š[\Š
ÛÛ˜XÝ
HOˆÛÛ˜XÝžYX\œÔ™[XZ[š[™Èˆ
NÃBˆÛÛœÝÚ\ÛÛ˜XÝHÛX‹œÜÛœÛÜÛÛ˜XÝË™š[™

ÛÛ˜XÝ
HOˆÛÛ˜XÝœÛÝOOHœÚ\ŠNÃBˆYˆ
Ú\ÛÛ˜XÝ
HÈÛX‹œÜÛœÛÜˆHÚ\ÛÛ˜XÝ˜ÛÛ\[žNÈÛX‹œÜÛœÛÜ[›X[HÚ\ÛÛ˜XÝ˜[›X[ÈCBˆÛÛœÝÜ[™[™Ñ˜XÝÜˆHÛX‹™˜OËœÜ[™[™ÔÛXÞHOOH›Û[Xš][ÛˆˆÈKŒMˆÛX‹™˜OËœÜ[™[™ÔÛXÞHOOH”Ý\ÝZ[˜X›HÜ›ÝÝˆÈŽˆNÃBˆ›Üˆ
ÛÛœÝXYÝYRYÙˆ™]ÈÙ]
™^˜ÛXœË›X\

][JHOˆ][K›XYÝYRY
JJHÃBˆÛÛœÝXYÝYHHXYÝYQYš[š][ÛŠXYÝYRY
NÃBˆÛÛœÝX›Q›Ü“XYÝYHHÙ]X›J™^XYÝYRY
NÃBˆ›Üˆ
ÛÛœÝXYÝYPÛXˆÙˆ™^˜ÛXœË™š[\Š
][JHOˆ][K›XYÝYRYOOHXYÝYRY
JHÃBˆÛÛœÝXÙHHX]›X^
KX›Q›Ü“XYÝYK™š[™[™^

][JHOˆ][K˜ÛX’YOOHXYÝYPÛX‹šY
H
ÈJNÃBˆÛÛœÝXÛÛ›Û^HHXYÝYQXÛÛ›Û^JXYÝYKY\ŠNÃBˆÛÛœÝ™\]][Û”ØØ[HHX]›X^
Ì‹X]›Z[ŠKŒÎN
ÈXYÝYPÛX‹œ™\]][ÛˆÈLJJNÃBˆÛÛœÝY\š]Ú\™HH
XYÝYK˜ÛXœÈHXÙJHÈX]›X^
KXYÝYK˜ÛXœÈHJNÃBˆÛÛœÝ\ÝšX][ÛˆHX]œ›Ý[™

XÛÛ›Û^K˜[›X[œ›ØYØ\Ý
ÈXÛÛ›Û^K˜[›X[Y\š]
ˆY\š]Ú\™JH
ˆ™\]][Û”ØØ[JNÃBˆXYÝYPÛX‹˜˜[[˜ÙH
ÏH\ÝšX][ÛŽÃBˆXYÝYPÛX‹˜[œÙ™\YÙ]
ÏHX]œ›Ý[™

\ÝšX][Ûˆ
ˆŒM
ÈXYÝYPÛX‹œ™\]][Ûˆ
ˆNÌ
H
ˆ
\ÓX[˜YÙYÛXŠ™^XYÝYPÛX‹šY
HÈÜ[™[™Ñ˜XÝÜˆˆJJNÃBˆXYÝYPÛX‹ØYÙPYÙ]HX]œ›Ý[™
XÛÛ›Û^KÙYZÛUØYÙPYÙ]
ˆ™\]][Û”ØØ[HÈLÌ
H
ˆLÌÃBˆYˆ
\ÓX[˜YÙYÛXŠ™^XYÝYPÛX‹šY
JHÃBˆ™^™š[˜[˜ÙK[œÚY
È]NˆŒH[‹X™[ˆ	ÛXYÝYK›˜[Y_Hœ›ØYØ\Ý	ˆY\š]\ÝšX][Ûˆ0­È	ÜXÙ_IÜXÙHOOHHÈœÝˆˆXÙHOOHˆÈ›™ˆˆXÙHOOHÈÈœ™ˆˆŸX[[Ý[ˆ\ÝšX][ÛˆJNÃBˆCBˆCBˆCBˆYˆ
X[˜YÙYÛX’Y
HÛX‹˜›Ø\™\ÝHX]›Z[ŠLX]›X^
ÛX‹˜›Ø\™\Ý
È
š[˜[ÜÚ][ÛˆHÛX‹\™Ù]ÜÚ][ÛˆÈHˆMJJJNÃBˆÛÛœÝXÚÙ]šXÙT˜][ÈH
ÛX‹XÚÙ]šXÙHÏÈÙ]Ý[™\™XÚÙ]šXÙJÛX‹œ™\]][ÛŠJHÈÙ]Ý[™\™XÚÙ]šXÙJÛX‹œ™\]][ÛŠNÃBˆÛÛœÝY™›Ü™Xš[]QY™™XÝHXÚÙ]šXÙT˜][ÈˆKŒÈÈLˆˆXÚÙ]šXÙT˜][ÈŽˆÈHˆÃBˆYˆ
X[˜YÙYÛX’Y
HÃBˆÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠLX]›X^
MKÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
È
š[˜[ÜÚ][ÛˆHÛX‹\™Ù]ÜÚ][ÛˆÈˆˆMÊH
ÈY™›Ü™Xš[]QY™™XÝ
JNÃBˆ™^œ™\ÜÝ\™HHX]›X^
L
™^œ™\ÜÝ\™HÏÈN
HH
š[˜[ÜÚ][ÛˆHÛX‹\™Ù]ÜÚ][ÛˆÈˆN
JNÃBˆ™^œ™\ÜÔ™\ÜÝ\™HHX]›X^

™^œ™\ÜÔ™\ÜÝ\™HÏÈLŠHHN
NÃBˆ™^Ú[›\ÜÔ[ˆHÃBˆYˆ
™^šÚ]ÛÛXÝ[Û”ÙX\ÛÛˆOOH™^œÙX\ÛÛŠH™^šÚ]\ÚYÛ”™XYHH˜[ÙNÃBˆCBˆ[”Ý[[Y\•˜[œÙ™\•Ú[™ÝÊ™^
NÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\Ê™^
NÃBˆYˆ
X[˜YÙYÛX’Y
HÙ]TÙX\ÛÛ”›ÛZ\Ù\Ê™^š[š\ÚYÙX\ÛÛ‹š[˜[ÜÚ][ÛŠNÃBˆ™]šY]ÐÛX”›Ú™XÝ
™^š[˜[ÜÚ][Û‹š[š\ÚYÙX\ÛÛŠNÃBˆ™^™š^\™\ÈHÙ[™\˜]PØ\™Y\‘š^\™\Ê™^œÙX\ÛÛ‹™^˜ÛXœÊNÃBˆÛÛœÝÛY\ÝXÐÝ\HÜ™X]QÛY\ÝXÐÝ\ÙX\ÛÛŠ™^œÙX\ÛÛ‹™^˜ÛXœËÙ]ÛXŠ™^
K˜ÛÝ[žJNÃBˆ™^™ÛY\ÝXÐÝ\HÛY\ÝXÐÝ\˜Ý\ÃBˆ™^™ÛY\ÝXÐÝ\š^\™\ÈHÛY\ÝXÐÝ\™š^\™\ÎÃBˆÛÛœÝÛÛ[™[[HÜ™X]PÛÛ[™[[ÛÛ\]][ÛœÊ™^œÙX\ÛÛ‹™^˜ÛXœË™^›XYÝYR\ÝÜžJNÃBˆ™^˜ÛÛ[™[[ÛÛ\]][ÛœÈHÛÛ[™[[˜ÛÛ\]][ÛœÎÃBˆ™^˜ÛÛ[™[[š^\™\ÈHÛÛ[™[[™š^\™\ÎÃBˆ™^š[\›˜][Û˜[š^\™\ÈHÙ[™\˜]R[\›˜][Û˜[š^\™\Ê™^œÙX\ÛÛŠNÃBˆYˆ
X[˜YÙYÛX’Y
H™^›[™]\HÜ™X]TÝ\[™ÖJ™^œ^Y\œËX[˜YÙYÛX’Y™^™›Ü›X][ÛŠNÃBˆ™^›\Ý™\ÜH[ÃBˆÛÛœÝ™]ÓXYÝYHHÙ]Ý\œ™[XYÝYJ™^
NÃBˆYˆ
X[˜YÙ\\Ú[Y[
HX[˜YÙ\\Ú[Y[›XYÝYRYH™]ÓXYÝYKšYÃBˆÛÛœÝX[˜YÙ\”ÙX\ÛÛˆHX[˜YÙ\\Ú[Y[ËœÙX\ÛÛœË™š[™

™\Ý[
HOˆ™\Ý[œÙX\ÛÛˆOOHš[š\ÚYÙX\ÛÛŠNÃBˆYˆ
X[˜YÙ\”ÙX\ÛÛŠHÃBˆX[˜YÙ\”ÙX\ÛÛ‹œ›Û[ÝYH™]ÓXYÝYKY\ˆÛXYÝYKY\ŽÃBˆX[˜YÙ\”ÙX\ÛÛ‹œ™[YØ]YH™]ÓXYÝYKY\ˆˆÛXYÝYKY\ŽÃBˆCBˆÛÛœÝX[˜YÙ\ÛÛ˜XÝH™^›X[˜YÙ\ÛÛ˜XÝÃBˆYˆ
X[˜YÙYÛX’Y	‰ˆX[˜YÙ\ÛÛ˜XÝË˜ÛX’YOOHX[˜YÙYÛX’Y
HÃBˆYˆ
X[˜YÙ\ÛÛ˜XÝ™[™ÙX\ÛÛˆHš[š\ÚYÙX\ÛÛŠHÃBˆÛÛœÝ›Ø\™Ø]\ÙšYYHÛX‹˜›Ø\™\ÝHH	‰ˆ
™^œ™\ÜÝ\™HÏÈN
Hš]˜]P›Ø\™Û\˜[˜ÙJÛXŠH
ˆÌŽÃBˆÛÛœÝ\™Ù]XÚY]™YHš[˜[ÜÚ][ÛˆHX[˜YÙ\ÛÛ˜XÝ\™Ù]ÜÚ][ÛŽÃBˆYˆ
\™Ù]XÚY]™Y	‰ˆ›Ø\™Ø]\ÙšYY
HÃBˆÛÛœÝ™[™]ÙYÛÛ˜XÝˆX[˜YÙ\ÛÛ˜XÝHÃBˆ‹‹›X[˜YÙ\ÛÛ˜XÝBˆÙYZÛUØYÙNˆX]›X^
X[˜YÙ\ÛÛ˜XÝÙYZÛUØYÙH
ÈLX]œ›Ý[™
X[˜YÙ\ÛÛ˜XÝÙYZÛUØYÙH
ˆKŒÈL
H
ˆL
KBˆÝ\ÙX\ÛÛŽˆ™^œÙX\ÛÛ‹Bˆ[™ÙX\ÛÛŽˆ™^œÙX\ÛÛˆ
ÈKBˆ\™Ù]ÜÚ][ÛŽˆÛX‹\™Ù]ÜÚ][Û‹BˆNÃBˆ™^›X[˜YÙ\ÛÛ˜XÝH™[™]ÙYÛÛ˜XÝÃBˆYˆ
X[˜YÙ\\Ú[Y[
HX[˜YÙ\\Ú[Y[˜ÛÛ˜XÝHÈ‹‹œ™[™]ÙYÛÛ˜XÝNÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆX[˜YÙ\‹XÛÛ˜XÝ\™[™]ÙYIÛ™^œÙX\ÛÛŸKIØÛX‹šYXBˆ]NˆŒH[‹BˆXY[™Nˆ	ØÛX‹›˜[Y_H™[™]È	Û™^›X[˜YÙ\Ÿx &\ÈÛÛ˜XÝBˆ›ÙNˆH›Ø\™^[™HX[˜YÙ\¸ &\ÈX[›ÝYÚÙX\ÛÛˆ	Ü™[™]ÙYÛÛ˜XÝ™[™ÙX\ÛÛŸHY\ˆHÙX\ÛÛˆ\™Ù]Ø\ÈXÚY]™YˆÙYZÛH^Hš\Ù\ÈÈ	Ù›Ü›X][Û™^J™[™]ÙYÛÛ˜XÝÙYZÛUØYÙJ_H[™H™]ÈØš™XÝ]™H\ÈHÜIÜ™[™]ÙYÛÛ˜XÝ\™Ù]ÜÚ][ÛŸHš[š\Ú˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆH[ÙHÃBˆ™^[™[\ÞYYHYNÃBˆ™^›X[˜YÙ\ÛÛ˜XÝH[ÃBˆ[™X[˜YÙ\Ø\™Y\\Ú[Y[
™^ÛÛ˜XÝ^\™Y‹ÛXYÝYKœ›Ý[™Ëš[š\ÚYÙX\ÛÛŠNÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆX[˜YÙ\‹XÛÛ˜XÝY^\™YIÙš[š\ÚYÙX\ÛÛŸKIØÛX‹šYXBˆ]NˆŒH[‹BˆXY[™Nˆ	ØÛX‹›˜[Y_HÈ›Ý™[™]È	Û™^›X[˜YÙ\Ÿx &\ÈÛÛ˜XÝBˆ›ÙNˆHX[\È[™YY\ˆ	ØÛX‹›˜[Y_Hš[š\ÚY	Ùš[˜[ÜÚ][ÛŸHÙˆ	ÛÛXYÝYK˜ÛXœßHÛXœËˆH›Ø\™XÚYY]HÙX\ÛÛˆ\™Ù]\Ý[™Ý™\˜[™\ÜÝ\™HY›Ý\ÝYžHH™]ÈÛÛ˜XÝˆ[ÝH]\Ý\H›Üˆ[›Ý\ˆ›ÛH™Y›Ü™HY˜[˜Ú[™ÈHØ[[™\‹˜Bˆ\Nˆ˜ÛXˆ‹Bˆ\™Ù[ˆYKBˆJNÃBˆCBˆH[ÙHYˆ
X[˜YÙ\ÛÛ˜XÝ™[™ÙX\ÛÛˆOOHš[š\ÚYÙX\ÛÛˆ
ÈJHÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆX[˜YÙ\‹XÛÛ˜XÝ[Û™K^YX\‹IÛ™^œÙX\ÛÛŸKIØÛX‹šYXBˆ]NˆŒH[‹BˆXY[™NˆÛ™HÙX\ÛÛˆYÛˆ	Û™^›X[˜YÙ\Ÿx &\È	ØÛX‹›˜[Y_HÛÛ˜XÝBˆ›ÙNˆHÝ\œ™[X[[œÈ›ÝYÚÙX\ÛÛˆ	ÛX[˜YÙ\ÛÛ˜XÝ™[™ÙX\ÛÛŸKˆ›Ø\™ÛÛ™šY[˜ÙH[™HÙX\ÛÛˆ\™Ù]Ú[Ú\H™[™]Ø[\ØÝ\ÜÚ[ÛœË˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆCBˆCBˆÛÛœÝÛX“[Ý™[Y[H™]ÓXYÝYKšYOOHÛXYÝYKšYÈ•HÛXˆÛÈ]ÈXÙH[ˆH\˜[ZYˆˆˆ	ÛÛXYÝYK›˜[Y_H8¡¤ˆ	Û™]ÓXYÝYK›˜[Y_H\ÈÛÛ™š\›YY˜ÃBˆÛÛœÝÛÜ›[Ý™[Y[›ÝHHÛÜ›[Ý™[Y[BˆÈ	ÝÛÜ›[Ý™[Y[œ›Û[ÝYYË›[™ÝHÛXœÈX\›ˆ›Û[Ý[Ûˆ[È	ÕÓÔ“ÓPQÕQTË™š[™

XYÝYJHOˆXYÝYK˜ÛÝ[žHOOHÛÜ›[Ý™[Y[˜ÛÝ[žH	‰ˆXYÝYKY\ˆOOHJOË›˜[Y_NÈ	ÝÛÜ›[Ý™[Y[œ™[YØ]YYË›[™ÝH[Ý™HÝÛˆÈ	ÕÓÔ“ÓPQÕQTË™š[™

XYÝYJHOˆXYÝYK˜ÛÝ[žHOOHÛÜ›[Ý™[Y[˜ÛÝ[žH	‰ˆXYÝYKY\ˆOOHŠOË›˜[Y_K˜BˆˆˆŽÃBˆÛÛœÝ˜XÚÙÜ›Ý[™ÛÜ››ÝHH˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛ‹œÝ[[X\šY\Ë›[™ÝBˆÈ	Ø˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛ‹œÝ[[X\šY\Ë›[™ÝHÝ\ˆ˜][Û˜[XYÝY\ÈÛÛ\]YZ\ˆÙX\ÛÛœË™\ÛÛš[™È	Ø˜XÚÙÜ›Ý[™ÛÜ›ÙX\ÛÛ‹›X]Ú\ËÓØØ[TÝš[™Ê™[‹QÐˆŠ_Hš^\™\È[™Z\ˆ›Û[Ý[Ûˆ›Ý]\Ë˜BˆˆˆŽÃBˆ™^›™]ÜË[œÚY
ÈYˆÙX\ÛÛ‹IÛ™^œÙX\ÛÛŸX]NˆŒH[‹XY[™Nˆ™K\ÙX\ÛÛˆ™YÚ[œÈ0­È	ÌŒˆ
È™^œÙX\ÛÛˆH_KÉÔÝš[™ÊŒÈ
È™^œÙX\ÛÛˆHJKœÛXÙJLŠ_X›ÙNˆX[˜YÙYÛX’YÈH™]ÈØ[\ZYÛˆ™YÚ[œËˆ	ØÛX“[Ý™[Y[H	ÝÛÜ›[Ý™[Y[›Ý_H	Ø˜XÚÙÜ›Ý[™ÛÜ››Ý_H	Þ[Ý]ÛÝ[H™]ÈXØY[^H^Y\œÈ›Ú[ˆH]Ø^K˜ˆH™]ÈØ[\ZYÛˆ™YÚ[œÈXÜ›ÜÜÈH›ÛÝ˜[ÛÜ›ˆ	ÝÛÜ›[Ý™[Y[›Ý_H	Ø˜XÚÙÜ›Ý[™ÛÜ››Ý_HÛXœÈ™\\™HZ\ˆÜ]XYËXØY[ZY\È[™š[˜[˜Ù\È›ÜˆHÙX\ÛÛˆZXY˜\Nˆ˜ÛXˆˆJNÃBˆ›Üˆ
ÛÛœÝ]Ø\™ÙˆÙX\ÛÛ]Ø\™ÊHÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆÙX\ÛÛ‹X]Ø\™IØ]Ø\™šYXBˆ]NˆŒH[‹BˆXY[™Nˆ	Ø]Ø\™œ^Y\“˜[Y_H˜[YY	Ø]Ø\™˜]Ø\™XBˆ›ÙNˆ]Ø\™›XYÝYRYOOH˜Ø\™Y\‹]ÛÜ›ƒBˆÈ	Ø]Ø\™œ^Y\“˜[Y_HÙˆ	Ø]Ø\™˜ÛX“˜[Y_HÚ[œÈH	Ø]Ø\™˜]Ø\™ÓÝÙ\Ø\ÙJ
_HY\ˆ	Ø]Ø\™˜\X\˜[˜Ù\ßH\X\˜[˜Ù\Ë	Ø]Ø\™™ÛØ[ßHÛØ[È[™	Ø]Ø\™˜\ÜÚ\ÝßH\ÜÚ\ÝËˆH]Ø\™\ÈYÙYXÜ›ÜÜÈHXÝ]™HØ\™Y\ˆXYÝY\Ë˜Bˆˆ	Ø]Ø\™œ^Y\“˜[Y_HÙˆ	Ø]Ø\™˜ÛX“˜[Y_HÚ[œÈ	Ø]Ø\™›XYÝYS˜[Y_IÜÈ	Ø]Ø\™˜]Ø\™ÓÝÙ\Ø\ÙJ
_KÚ]	Ø]Ø\™˜\X\˜[˜Ù\ßH\X\˜[˜Ù\Ë	Ø]Ø\™™ÛØ[ßHÛØ[È[™	Ø]Ø\™˜\ÜÚ\ÝßH\ÜÚ\ÝË˜Bˆ\Nˆ˜]Ø\™‹BˆÛÝ\˜ÙNˆ]Ø\™›XYÝYRYOOH˜Ø\™Y\‹]ÛÜ›ˆÈ•ÛÜ››ÛÝ˜[™]šY]Èˆˆ•HXYÝYHØ^™]H‹Bˆ™[XXš[]NˆNBˆJNÃBˆCBˆYˆ
X[˜YÙYÛX’Y
H™Yœ™\ÚÛX›Ø\™YÙ[™J™^
NÃBˆ™]\›ˆ›Ü›X[^™PØ\™Y\Š™^
NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\”Ù[XÝ[ÛŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
NÃBˆYˆ
[˜ÛÛZ[™ÏË˜ÛX’YOOHØ\™Y\‹˜ÛX’Y[˜ÛÛZ[™Ë˜YÙHMŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÙ[XÝYH™^›[™]\š[˜ÛY\Ê^Y\’Y
NÃBˆYˆ
Ù[XÝY
H™^›[™]\H™^›[™]\™š[\Š
Y
HOˆYOOH^Y\’Y
NÃBˆ[ÙHYˆ

™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
OËš[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
Hˆ
™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
OËœÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
Hˆ
H™]\›ˆØ\™Y\ŽÃBˆ[ÙHYˆ
™^›[™]\›[™ÝLJH™^›[™]\œ\Ú
^Y\’Y
NÃBˆ[ÙHÃBˆÛÛœÝÛÝÈHÙ]›Ü›X][Û”ÛÝÊ™^™›Ü›X][ÛŠNÃBˆÛÛœÝØ[YTÜÚ][Û”ÛÝH™^›[™]\™š[™[™^

Ù[XÝYY[™^
HOˆÛÝÖÚ[™^HOOH[˜ÛÛZ[™ËœÜÚ][Ûˆ	‰ˆÙ[XÝYYOOH^Y\’Y
NÃBˆ™^›[™]\ÜØ[YTÜÚ][Û”ÛÝHÈØ[YTÜÚ][Û”ÛÝˆ™^›[™]\›[™ÝHWHH^Y\’YÃBˆCBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆY]^Y\]šX]JØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë]šX]Nˆ^Y\]šX]RÙ^K˜[YNˆ[X™\ŠHÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆYˆ
\^Y\ˆS[X™\‹š\Ñš[š]J˜[YJJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ]šX]\ÈH^Y\‹˜]šX]\ÈÏÈ›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][ÛŠNÃBˆÛÛœÝ˜][™ÈHX]›X^
X]›Z[ŠLX]œ›Ý[™
˜[YJJJNÃBˆYˆ
]šX]\ÖØ]šX]WHOOH˜][™ÊH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝY]Y^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆYˆ
YY]Y^Y\ŠH™]\›ˆØ\™Y\ŽÃBˆY]Y^Y\‹˜]šX]\ÈHÈ‹‹˜]šX]\ËØ]šX]WNˆ˜][™ÈNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\’[“[™]\ÛÝ
Ø\™Y\ŽˆØ\™Y\‹ÛÝ[™^ˆ[X™\‹^Y\’YˆÝš[™ÊHÃBˆYˆ
S[X™\‹š\Ò[YÙ\ŠÛÝ[™^
HÛÝ[™^ÛÝ[™^HLJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ[˜ÛÛZ[™ÈHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y	‰ˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMŠNÃBˆYˆ
Z[˜ÛÛZ[™È
[˜ÛÛZ[™Ëš[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
Hˆ
[˜ÛÛZ[™ËœÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
Hˆ
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÝ\œ™[[™^H™^›[™]\š[™^ÙŠ^Y\’Y
NÃBˆYˆ
Ý\œ™[[™^OOHÛÝ[™^
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ\ÜXÙYH™^›[™]\ÜÛÝ[™^NÃBˆ™^›[™]\ÜÛÝ[™^HH^Y\’YÃBˆYˆ
Ý\œ™[[™^H
H™^›[™]\ØÝ\œ™[[™^HH\ÜXÙYÃBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ^T^Y\ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ËÙ™™\Žˆ[X™\‹\›\ÏÎˆ^Y\•˜[œÙ™\“Ù™™\ŠHÃBˆYˆ
Ø\™Y\‹œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
HØ\™Y\‹œ^Y\œËœÛÛYJ
][JHOˆ][KšYOOH^Y\’Y	‰ˆ][Kœ™]\™Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ]^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ™\ÜHÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
NÃBˆÛÛœÝ›Û\ÈH\›\ÏËœÚYÛš[™Ð›Û\ÈÏÈÃBˆÛÛœÝ\œ›Û\˜Ù[H\›\ÏË\œ›Û\˜Ù[ÏÈLÃBˆÛÛœÝ[œÝ[Y[ÈH\›\ÏËš[œÝ[Y[ÈÏÈÃBˆÛÛœÝ\œ›Û™YHHX]œ›Ý[™
Ù™™\ˆ
ˆ\œ›Û\˜Ù[ÈL
NÃBˆÛÛœÝY™\œ™Y™YHHÙ™™\ˆH\œ›Û™YNÃBˆYˆ
\™\ÜS[X™\‹š\Ñš[š]JÙ™™\ŠHÙ™™\ˆÙ™™\ˆˆÛX‹˜[œÙ™\YÙ]S[X™\‹š\Ñš[š]J›Û\ÊH›Û\È\œ›Û™YH
È›Û\ÈˆÛX‹˜˜[[˜ÙCBˆS[X™\‹š\Ò[YÙ\Š\œ›Û\˜Ù[
H\œ›Û\˜Ù[\œ›Û\˜Ù[ˆLS[X™\‹š\Ò[YÙ\Š[œÝ[Y[ÊH[œÝ[Y[È[œÝ[Y[ÈˆLƒBˆ
Y™\œ™Y™YHˆ	‰ˆ
[œÝ[Y[ÈHX]™›ÛÜŠY™\œ™Y™YHÈ[œÝ[Y[ÊHJJH
[œÝ[Y[Èˆ	‰ˆY™\œ™Y™YHOOH
CBˆ
\›\È	‰ˆ
\›\Ë™™YHOOHÙ™™\ˆS[X™\‹š\Ñš[š]J\›\ËÙYZÛUØYÙJH\›\ËÙYZÛUØYÙHLS[X™\‹š\Ò[YÙ\Š\›\ËžYX\œÊH\›\ËžYX\œÈH\›\ËžYX\œÈˆHVÈ”›ÜÜXÝ‹”›Ý][Ûˆ‹‘š\œÝX[H‹’[\Ü[‹”Ý\ˆ—Kš[˜ÛY\Ê\›\ËœÜ]XY›ÛJJJJH™]\›ˆØ\™Y\ŽÃBˆYˆ
\^Y\ŠHÃBˆÛÛœÝÛÜ›^Y\ˆHÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆYˆ
]ÛÜ›^Y\ˆÛÜ›^Y\‹˜YÙHN
H™]\›ˆØ\™Y\ŽÃBˆ^Y\ˆHÛÜ›^Y\•Ô^Y\ŠÛÜ›^Y\ŠNÃBˆ™^œ^Y\œËœ\Ú
^Y\ŠNÃBˆCBˆYˆ
^Y\‹˜YÙHN^Y\‹˜ÛX’YOOH™^˜ÛX’Y
™^œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH^Y\’Y	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠJH™]\›ˆØ\™Y\ŽÃBˆYˆ
^Y\‹˜ÛX’YOOH[	‰ˆ]\›\È	‰ˆÙ™™\ˆ^Y\‹˜[YH
ˆÌŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™]š[Ý\ÐÛXˆH^Y\‹˜ÛX’YÈ™^˜ÛXœË™š[™

][JHOˆ][KšYOOH^Y\ˆK˜ÛX’Y
HÏÈ[ˆ[ÃBˆYˆ

^Y\‹˜ÛX’YOOH[	‰ˆ\™]š[Ý\ÐÛXŠH
^Y\‹˜ÛX’YOOH[	‰ˆÙ™™\ˆOOH
JH™]\›ˆØ\™Y\ŽÃBˆYˆ
™]š[Ý\ÐÛXŠHÃBˆYˆ
™]š[Ý\ÐÛX‹˜Ø\Z[’YOOH^Y\‹šY
HÃBˆ™]š[Ý\ÐÛX‹˜Ø\Z[’YH™]š[Ý\ÐÛX‹šXÙPØ\Z[’Y	‰ˆ™]š[Ý\ÐÛX‹šXÙPØ\Z[’YOOH^Y\‹šYÈ™]š[Ý\ÐÛX‹šXÙPØ\Z[’Yˆ[š]X[XY\Š™]š[Ý\ÐÛX‹šY™^œ^Y\œË^Y\‹šY
OËšYÃBˆ™]š[Ý\ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›Z[ŠL
™]š[Ý\ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠH
ÈL
NÃBˆ™]š[Ý\ÐÛX‹šXÙPØ\Z[’YH[š]X[XY\Š™]š[Ý\ÐÛX‹šY™^œ^Y\œË™]š[Ý\ÐÛX‹˜Ø\Z[’Y
OËšYÃBˆ™^›™]ÜË[œÚY
ÈYˆØ\Z[‹Y^]IÛ™^œÙX\ÛÛŸKIÜ^Y\‹šYX]Nˆ•Ù^H‹XY[™Nˆ	Ü™]š[Ý\ÐÛX‹›˜[Y_HÜÙHZ\ˆØ\Z[˜›ÙNˆ	Ü^Y\‹›˜[Y_IÜÈ\\\™HX]™\ÈHÛXˆÈÙ]HH™]ÈXY\œÚ\Ü›Ý\˜\Nˆ˜[œÙ™\ˆˆJNÃBˆH[ÙHYˆ
™]š[Ý\ÐÛX‹šXÙPØ\Z[’YOOH^Y\‹šY
HÃBˆ™]š[Ý\ÐÛX‹šXÙPØ\Z[’YH[š]X[XY\Š™]š[Ý\ÐÛX‹šY™^œ^Y\œË™]š[Ý\ÐÛX‹˜Ø\Z[’Y
OËšYÃBˆ™]š[Ý\ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›Z[ŠL
™]š[Ý\ÐÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠH
È
NÃBˆCBˆ™]š[Ý\ÐÛX‹˜˜[[˜ÙH
ÏH\œ›Û™YNÃBˆ™]š[Ý\ÐÛX‹˜[œÙ™\YÙ]
ÏH\œ›Û™YH
ˆŒNÃBˆCBˆÛX‹˜˜[[˜ÙHOH\œ›Û™YH
È›Û\ÎÃBˆÛX‹˜[œÙ™\YÙ]OHÙ™™\ŽÃBˆ^Y\‹˜ÛX’YHÛX‹šYÃBˆ[]H^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\Ê™^
NÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈH\›\ÏËžYX\œÈÏÈÎÃBˆ^Y\‹ØYÙHH\›\ÏËÙYZÛUØYÙHÏÈX]›X^
^Y\‹ØYÙKX]œ›Ý[™
^Y\‹›Ý™\˜[
ˆ
JNÃBˆ^Y\‹˜ÛÛ˜XÝ›ÛHH\›\ÏËœÜ]XY›ÛHÏÈY˜][ÛÛ˜XÝÜ]XY›ÛJ^Y\ŠNÃBˆ^Y\‹›[Ü˜[HHŽÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHX]›X^
‹^Y\‹›X[˜YÙ\”˜\ÜÏÈN
NÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆH™^œÙX\ÛÛŽÈJNÃBˆ^Y\‹˜ÛX’\ÝÜžKœ\Ú
ÈÛX’YˆÛX‹šYÛX“˜[YNˆÛX‹›˜[YKÛÝ[žNˆÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆ™^œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ^Y\‹œÜ]XY]™[ÏÈÜ]XY]™[›ÜYÙJ^Y\‹˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆYˆ
\œ›Û™YHˆ
H™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆ˜[œÙ™\ˆ™YH0­È	Ü^Y\‹›˜[Y_X[[Ý[ˆ]\œ›Û™YHJNÃBˆYˆ
›Û\Èˆ
H™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆÚYÛš[™È›Û\È0­È	Ü^Y\‹›˜[Y_X[[Ý[ˆX›Û\ÈJNÃBˆÛÛœÝ˜[œÙ™\Žˆ˜[œÙ™\”™XÛÜ™HÃBˆYˆX[˜YÙ\‹]˜[œÙ™\‹\ÉÛ™^œÙX\ÛÛŸK\‰Û™^œ›Ý[™KIÜ^Y\‹šYXBˆÙX\ÛÛŽˆ™^œÙX\ÛÛ‹Bˆ^Y\’Yˆ^Y\‹šYBˆ^Y\“˜[YNˆ^Y\‹›˜[YKBˆœ›ÛPÛX’Yˆ™]š[Ý\ÐÛXËšYÏÈ[Bˆœ›ÛPÛX“˜[YNˆ™]š[Ý\ÐÛXË›˜[YHÏÈ‘œ™YHYÙ[‹BˆÐÛX’YˆÛX‹šYBˆÐÛX“˜[YNˆÛX‹›˜[YKBˆ™YNˆÙ™™\‹Bˆ\œ›Û™YKBˆY™\œ™Y™YKBˆ[œÝ[Y[ÎˆY™\œ™Y™YHˆÈ[œÝ[Y[ÈˆBˆ]Nˆ•Ù^H‹BˆNÃBˆ™^˜[œÙ™\’\ÝÜžHÏÏH×NÃBˆ™^˜[œÙ™\’\ÝÜžKœ\Ú
˜[œÙ™\ŠNÃBˆÛÛœÝÛÛ\]YšX[HÙ]^Y\•šX[
™^^Y\‹šY
NÃBˆYˆ
ÛÛ\]YšX[ËœÝ]\ÈOOHÛÛ\]HŠHÛÛ\]YšX[œÝ]\ÈH”ÚYÛ™YŽÃBˆYˆ
™]š[Ý\ÐÛXˆ	‰ˆY™\œ™Y™YHˆ
HÃBˆÛÛœÝ™YÝ[\’[œÝ[Y[HX]™›ÛÜŠY™\œ™Y™YHÈ[œÝ[Y[ÊNÃBˆ™^˜[œÙ™\’[œÝ[Y[ÈÏÏH×NÃBˆ™^˜[œÙ™\’[œÝ[Y[Ëœ\Ú
ÃBˆYˆ˜[œÙ™\‹šYBˆ^Y\’Yˆ^Y\‹šYBˆ^Y\“˜[YNˆ^Y\‹›˜[YKBˆ^Y\ÛX’YˆÛX‹šYBˆÙ[\ÛX’Yˆ™]š[Ý\ÐÛX‹šYBˆ[œÝ[Y[[[Ý[ˆ™YÝ[\’[œÝ[Y[Bˆš[˜[[œÝ[Y[[[Ý[ˆY™\œ™Y™YHH™YÝ[\’[œÝ[Y[
ˆ
[œÝ[Y[ÈHJKBˆ[œÝ[Y[Ô™[XZ[š[™Îˆ[œÝ[Y[ËBˆ™^YQ]NˆYØ[[™\‘^\ÊÙ]Ø[[™\‘]J™^
KÌ
KBˆJNÃBˆCBˆÛÛœÝ™YQ]Z[ÈHY™\œ™Y™YHˆÈ	Ù›Ü›X][Û™^J\œ›Û™YJ_H\œ›Û[™	Ú[œÝ[Y[ßH[ÛH[œÝ[Y[ÈÝ[[™È	Ù›Ü›X][Û™^JY™\œ™Y™YJ_XˆH	Ù›Ü›X][Û™^JÙ™™\Š_H™YXÃBˆ™^›™]ÜË[œÚY
ÈYˆ˜[œÙ™\‹šY]Nˆ•Ù^H‹XY[™Nˆ	Ü^Y\‹›˜[Y_H›Ú[œÈ	ØÛX‹›˜[Y_X›ÙNˆ	Ü™]š[Ý\ÐÛXˆÈ	Ü™]š[Ý\ÐÛX‹›˜[Y_HYÜ™YH	Ù™YQ]Z[ßXˆ•Hœ™YHYÙ[ÚYÛœÈŸKˆH^Y\ˆYÜ™Y\ÈH	Ü^Y\‹˜ÛÛ˜XÝYX\œßK^YX\ˆX[]	Ù›Ü›X][Û™^J^Y\‹ØYÙKYJ_H\ˆÙYZÈ\ÈH	Ü^Y\‹˜ÛÛ˜XÝ›ÛKÓÝÙ\Ø\ÙJ
_K˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÛÛ˜XÝ[X[™
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊNˆ^Y\ÛÛ˜XÝ[X[™[ÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ][K˜YÙHHMˆ	‰ˆJØ\™Y\‹œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH][KšY	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠJNÃBˆYˆ
\^Y\ŠH™]\›ˆ[ÃBˆÛÛœÝ›ÛHH^Y\‹˜ÛÛ˜XÝ›ÛHÏÈY˜][ÛÛ˜XÝÜ]XY›ÛJ^Y\ŠNÃBˆÛÛœÝÜ›ÝÝ™[Z][HHX]›X^
^Y\‹œÝ[X[H^Y\‹›Ý™\˜[
H
ˆ
^Y\‹˜YÙHÈLÈˆŠNÃBˆÛÛœÝ\œÛÛ˜[]T™[Z][HH^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈKŒLˆˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆˆÈKŒÈˆ^Y\‹œ\œÛÛ˜[]HOOH•X[KYš\œÝˆÈŽMÈˆNÃBˆÛÛœÝÛÛ˜XÝ™[Z][HH^Y\‹˜ÛÛ˜XÝYX\œÈHHÈKŒHˆ^Y\‹˜ÛÛ˜XÝYX\œÈOOHˆÈKŒˆNÃBˆÛÛœÝ™[][ÛœÚ\™[Z][HH
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HÍHÈKŒÈˆ^Y\‹›[Ü˜[HÈKŒˆNÃBˆÛÛœÝYÙQ˜XÝÜˆH^Y\‹˜YÙHˆÌˆÈŽLˆˆ^Y\‹˜YÙHŒHÈKŒHˆNÃBˆÛÛœÝØYÙP˜\ÙHHX]›X^
^Y\‹ØYÙK^Y\‹›Ý™\˜[
ˆ
ÈÜ›ÝÝ™[Z][JNÃBˆÛÛœÝÙYZÛUØYÙHHX]›X^
^Y\‹ØYÙKX]œ›Ý[™
ØYÙP˜\ÙH
ˆ\œÛÛ˜[]T™[Z][H
ˆÛÛ˜XÝ™[Z][H
ˆ™[][ÛœÚ\™[Z][H
ˆYÙQ˜XÝÜˆÈL
H
ˆL
NÃBˆÛÛœÝYX\œÈH^Y\‹˜YÙHHŒÈˆ^Y\‹˜YÙHHHÈ
^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈˆÊHˆ^Y\‹˜YÙHHÌÈˆˆNÃBˆÛÛœÝÚYÛš[™Ð›Û\ÈHX]œ›Ý[™
ÙYZÛUØYÙH
ˆ
^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆˆÈHˆÊHÈL
H
ˆLÃBˆÛÛœÝYÙ[™YHHX]œ›Ý[™
ÙYZÛUØYÙH
ˆˆÈL
H
ˆLÃBˆÛÛœÝ\X\˜[˜ÙP›Û\ÈHX]œ›Ý[™
ÙYZÛUØYÙH
ˆŒMÈL
H
ˆLÃBˆÛÛœÝÛØ[›Û\ÈHX]œ›Ý[™
ÙYZÛUØYÙH
ˆ
^Y\‹œÜÚ][ÛˆOOH‘•ÑˆÈˆˆ^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒÈˆŒŠHÈL
H
ˆLÃBˆÛÛœÝ\ÜÚ\Ý›Û\ÈHX]œ›Ý[™
ÙYZÛUØYÙH
ˆ
^Y\‹œÜÚ][ÛˆOOH“RQˆÈŒŽˆŒŠHÈL
H
ˆLÃBˆÛÛœÝÛX[”ÚY]›Û\ÈH^Y\‹œÜÚ][ÛˆOOH‘ÒÈˆ^Y\‹œÜÚ][ÛˆOOH‘QˆˆÈX]œ›Ý[™
ÙYZÛUØYÙH
ˆŒŒˆÈL
H
ˆLˆÃBˆÛÛœÝÞX[P›Û\ÈHYX\œÈˆHÈX]œ›Ý[™
ÙYZÛUØYÙH
ˆÊHˆÃBˆÛÛœÝ[›X[ØYÙTš\ÙT\˜Ù[HYX\œÈˆHÈÈˆÃBˆÛÛœÝ™X\ÛÛˆH^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈƒBˆÈ[Xš][Ûˆ˜Z\Ù\ÈHØYÙH[™Ü]XY\Ý]\È^XÝ][ÛœËˆƒBˆˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆƒBˆÈ•H^Y\ˆ˜[Y\ÈXY\œÚ\Ý]\È[™HÙXÝ\™H›ÛKˆƒBˆˆ^Y\‹˜YÙHHŒCBˆÈH[Ý[™È^Y\ˆ˜[Y\ÈHÛ™Ù\ˆ]™[ÜY[]Ø^KˆƒBˆˆ^Y\‹˜YÙHˆÌCBˆÈ]\ÈÝYÙHÙˆZ\ˆØ\™Y\‹H^Y\ˆ™Y™\œÈHÚÜ\ˆÛÛ[Z]Y[ˆƒBˆˆ‘›Ü›KÝ\œ™[ØYÙ\È[™H›ÛZ\ÙYÜ]XY›ÛHÚ\HH™\]Y\ÝˆŽÃBˆ™]\›ˆÈÙYZÛUØYÙKYX\œËÜ]XY›ÛNˆ›ÛKÚYÛš[™Ð›Û\ËYÙ[™YK\X\˜[˜ÙP›Û\ËÛØ[›Û\Ë\ÜÚ\Ý›Û\ËÛX[”ÚY]›Û\ËÞX[P›Û\Ë[›X[ØYÙTš\ÙT\˜Ù[™[YØ][Û•ØYÙQ›Ü\˜Ù[ˆ™[X\ÙPÛ]\ÙNˆ™X\ÛÛˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]˜[œÙ™\”^Y\ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊNˆ^Y\ˆ[ÃBˆÛÛœÝØ\™Y\”^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆYˆ
Ø\™Y\”^Y\ŠH™]\›ˆØ\™Y\”^Y\ŽÃBˆÛÛœÝÛÜ›^Y\ˆHÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆ™]\›ˆÛÜ›^Y\ˆÈÛÜ›^Y\•Ô^Y\ŠÛÜ›^Y\ŠHˆ[ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]XÝ]™T^Y\“Ø[œÊØ\™Y\ŽˆØ\™Y\‹ÛX’YHØ\™Y\‹˜ÛX’Y
HÃBˆ™]\›ˆ
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JK™š[\Š
Ø[ŠHOˆØ[‹œÝ]\ÈOOHXÝ]™Hˆ	‰ˆ
Ø[‹œ\™[ÛX’YOOHÛX’YØ[‹›Ø[ÛX’YOOHÛX’Y
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]Ø[‘\Ý[˜][Û“Ü[ÛœÊØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆYˆ
\^Y\ˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y^Y\‹˜YÙHMˆ^Y\‹˜ÛÛ˜XÝYX\œÈHØ\™Y\‹›[™]\š[˜ÛY\Ê^Y\’Y
JH™]\›ˆ×NÃBˆÛÛœÝ\™[HØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH^Y\‹˜ÛX’Y
NÃBˆYˆ
\\™[\™[˜Ø\Z[’YOOH^Y\’Y
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH^Y\’Y	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠJH™]\›ˆ×NÃBˆ™]\›ˆØ\™Y\‹˜ÛXœË™š[\Š
ÛXŠHOˆÛX‹šYOOH\™[šY	‰ˆØ\™Y\‹œ^Y\œË™š[\Š
][JHOˆ][K˜ÛX’YOOHÛX‹šY	‰ˆ][K˜YÙHHN
K›[™ÝÎ
CBˆœÛÜ

KŠHOˆ‹œ™\]][ÛˆHKœ™\]][ÛˆK›˜[YK›ØØ[PÛÛ\\™J‹›˜[YJJCBˆ›X\

ÛXŠHOˆ
ÈYˆÛX‹šY˜[YNˆÛX‹›˜[YKXYÝYNˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
K›˜[YK™\]][ÛŽˆÛX‹œ™\]][Û‹Ü]XYÚ^™NˆØ\™Y\‹œ^Y\œË™š[\Š
^Y\’][JHOˆ^Y\’][K˜ÛX’YOOHÛX‹šY	‰ˆ^Y\’][K˜YÙHHN
K›[™ÝJJNÃBŸCBƒB™[˜Ý[ÛˆÛÜÙPÛX”™XÛÜ™
^Y\Žˆ^Y\‹ÛX’YˆÝš[™ËÙX\ÛÛŽˆ[X™\ŠHÃBˆ^Y\‹˜ÛX’\ÝÜžHÏÏH×NÃBˆ^Y\‹˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÃBˆYˆ
™XÛÜ™˜ÛX’YOOHÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆHX]›X^
™XÛÜ™™œ›ÛTÙX\ÛÛ‹ÙX\ÛÛŠNÃBˆJNÃBŸCBƒB™^Ü[˜Ý[Ûˆ™YÛÝX]T^Y\“Ø[ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ËÙ™™\Žˆ^Y\“Ø[“Ù™™\ŠNˆ^Y\“Ø[“™YÛÝX][ÛˆÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆÛÛœÝ\™[H^Y\Ë˜ÛX’YÈØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH^Y\‹˜ÛX’Y
Hˆ[ÃBˆÛÛœÝ›Üœ›ÝÙ\ˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHÙ™™\‹›Ø[ÛX’Y
NÃBˆÛÛœÝ\Ó[™\ˆH›ÛÛX[Š\™[	‰ˆ\™[šYOOHØ\™Y\‹˜ÛX’Y
NÃBˆÛÛœÝ\Ð›Üœ›ÝÙ\ˆHÙ™™\‹›Ø[ÛX’YOOHØ\™Y\‹˜ÛX’YÃBˆÛÛœÝXÝ]™SØ[ˆH
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH^Y\’Y	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠNÃBˆYˆ
\^Y\ˆ\\™[X›Üœ›ÝÙ\ˆ
Z\Ó[™\ˆ	‰ˆZ\Ð›Üœ›ÝÙ\ŠH\™[šYOOH›Üœ›ÝÙ\‹šY^Y\‹˜YÙHMˆ^Y\‹˜ÛÛ˜XÝYX\œÈHXÝ]™SØ[ƒBˆS[X™\‹š\Ñš[š]JÙ™™\‹›Ø[‘™YJHÙ™™\‹›Ø[‘™YHS[X™\‹š\Ñš[š]JÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[
HÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[Ù™™\‹ØYÙPÛÛšX][Û”\˜Ù[ˆLBˆS[X™\‹š\Ò[YÙ\ŠÙ™™\‹™\˜][Û”›Ý[™ÊHÙ™™\‹™\˜][Û”›Ý[™ÈHS[X™\‹š\Ò[YÙ\ŠÙ™™\‹›Ø[‘™YJJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆHØ[ˆ™YYÈ[ˆ[YÚX›HÛÛ˜XÝY^Y\‹H˜[YÛX‹ØYÙHÚ\™K™YH[™\˜][Û‹ˆˆNÃBˆCBˆYˆ
\Ó[™\ˆ	‰ˆ
Ø\™Y\‹›[™]\š[˜ÛY\Ê^Y\’Y
H\™[˜Ø\Z[’YOOH^Y\’Y^Y\‹˜YÙHMŠJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ”™[[Ý™H\È^Y\ˆœ›ÛHHÝ\[™ÈH[™XY\œÚ\Ü›Ý\™Y›Ü™HÙ™™\š[™È[HÝ]È^Y\œÈ[™\ˆMˆØ[››Ý™HØ[™YˆˆNÃBˆCBˆYˆ
\Ð›Üœ›ÝÙ\ˆ	‰ˆYÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
JHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆÛÛ[Z\ÜÚ[ÛˆHØÛÝ][™È™\Ü™Y›Ü™H\ØÝ\ÜÚ[™ÈHØ[ˆ›Üˆ\È^Y\‹ˆˆNÃBˆCBˆYˆ
\Ð›Üœ›ÝÙ\ˆ	‰ˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
HÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•\È^Y\ˆ\È[™XYH™YÚ\Ý\™YÚ][Ý\ˆÛX‹ˆˆNÃBˆCBˆÛÛœÝXYÝYHHXYÝYQYš[š][ÛŠÙ]ÛXŠØ\™Y\ŠK›XYÝYRY
NÃBˆÛÛœÝ™[XZ[š[™Ô›Ý[™ÈHX]›X^
KXYÝYKœ›Ý[™ÈHØ\™Y\‹œ›Ý[™
ÈJNÃBˆYˆ
Ù™™\‹™\˜][Û”›Ý[™Èˆ™[XZ[š[™Ô›Ý[™ÈØ\™Y\‹œ›Ý[™ˆXYÝYKœ›Ý[™ÊHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•HØ[ˆ\˜][Ûˆ]\Ý[™™Y›Ü™H\ÈÙX\ÛÛ‰ÜÈš[˜[XYÝYHX]ÚˆˆNÃBˆCBˆÛÛœÝ™\]Y\ÝY™YHHX]›X^
WÌX]œ›Ý[™
^Y\‹˜[YH
ˆŒLˆÈWÌ
H
ˆWÌ
NÃBˆÛÛœÝ™\]Y\ÝYÚ\™HH^Y\‹˜YÙHHŒHÈÍHˆLÃBˆÛÛœÝÛÝ[\“Ù™™\Žˆ^Y\“Ø[“Ù™™\ˆHÃBˆØ[ÛX’YˆÙ™™\‹›Ø[ÛX’YBˆØ[‘™YNˆ™\]Y\ÝY™YKBˆØYÙPÛÛšX][Û”\˜Ù[ˆX]›X^
™\]Y\ÝYÚ\™KÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[
KBˆ\˜][Û”›Ý[™ÎˆX]›Z[ŠÙ™™\‹™\˜][Û”›Ý[™Ë™[XZ[š[™Ô›Ý[™ÊKBˆNÃBˆÛÛœÝ™YSÚØ^HHÙ™™\‹›Ø[‘™YHH™\]Y\ÝY™YNÃBˆÛÛœÝÚ\™SÚØ^HHÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[H™\]Y\ÝYÚ\™NÃBˆYˆ
Y™YSÚØ^H\Ú\™SÚØ^JHÃBˆYˆ
Ù™™\‹›Ø[‘™YHH™\]Y\ÝY™YH
ˆMH	‰ˆÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[H™\]Y\ÝYÚ\™H
ˆMJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆ˜ÛÝ[\™Y‹ÛÝ[\“Ù™™\‹Y\ÜØYÙNˆ	Ü\™[›˜[Y_HØ[H	Ù›Ü›X][Û™^J™\]Y\ÝY™YJ_HØ[ˆ™YH[™]X\Ý	Ü™\]Y\ÝYÚ\™_IHÙˆH^Y\‰ÜÈØYÙ\Ë˜NÃBˆCBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ	Ü\™[›˜[Y_H™Z™XÝHØ[ˆ\›\ËˆZ\ˆZ[š[][H\È	Ù›Ü›X][Û™^J™\]Y\ÝY™YJ_HÚ]H	Ü™\]Y\ÝYÚ\™_IHØYÙHÛÛšX][Û‹˜NÃBˆCBˆÛÛœÝ\Ù\ÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆYˆ
\Ð›Üœ›ÝÙ\ˆ	‰ˆ
Ù™™\‹›Ø[‘™YHˆ\Ù\ÛX‹˜[œÙ™\YÙ]Ù™™\‹›Ø[‘™YHˆ\Ù\ÛX‹˜˜[[˜ÙJJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•HØ[ˆ™YH\ÈX›Ý™HHÛX‰ÜÈ]˜Z[X›H˜[œÙ™\ˆYÙ]ÜˆØ\Ú˜[[˜ÙKˆˆNÃBˆCBˆYˆ
\Ó[™\ˆ	‰ˆ
Ù™™\‹›Ø[‘™YHˆ›Üœ›ÝÙ\‹˜[œÙ™\YÙ]Ù™™\‹›Ø[‘™YHˆ›Üœ›ÝÙ\‹˜˜[[˜ÙJJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ	Ø›Üœ›ÝÙ\‹›˜[Y_HØ[››ÝÛÝ™\ˆHØ[ˆ™YHœ›ÛH]ÈÝ\œ™[[™Ë˜NÃBˆCBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝØ[”^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
HNÃBˆÛÛœÝ™^\™[H™^˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH\™[šY
HNÃBˆÛÛœÝ™^›Üœ›ÝÙ\ˆH™^˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH›Üœ›ÝÙ\‹šY
HNÃBˆÛÜÙPÛX”™XÛÜ™
Ø[”^Y\‹™^\™[šY™^œÙX\ÛÛŠNÃBˆØ[”^Y\‹˜ÛX’YH™^›Üœ›ÝÙ\‹šYÃBˆØ[”^Y\‹˜ÛX’\ÝÜžHKœ\Ú
ÈÛX’Yˆ™^›Üœ›ÝÙ\‹šYÛX“˜[YNˆ™^›Üœ›ÝÙ\‹›˜[YKÛÝ[žNˆ™^›Üœ›ÝÙ\‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆ™^œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆØ[”^Y\‹œÜ]XY]™[ÏÈÜ]XY]™[›ÜYÙJØ[”^Y\‹˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆÛÛœÝØ[’YHØ[‹IÛ™^šYK\ÉÛ™^œÙX\ÛÛŸK\‰Û™^œ›Ý[™KIÜ^Y\’YKIÊ™^œ^Y\“Ø[œÈÏÈ×JK›[™Ý
È_XÃBˆÛÛœÝØ[Žˆ^Y\“Ø[ˆHÃBˆYˆØ[’Y^Y\’Y^Y\“˜[YNˆØ[”^Y\‹›˜[YKBˆ\™[ÛX’Yˆ™^\™[šY\™[ÛX“˜[YNˆ™^\™[›˜[YKØ[ÛX’Yˆ™^›Üœ›ÝÙ\‹šYØ[ÛX“˜[YNˆ™^›Üœ›ÝÙ\‹›˜[YKBˆÝ\ÙX\ÛÛŽˆ™^œÙX\ÛÛ‹Ý\›Ý[™ˆ™^œ›Ý[™[™ÙX\ÛÛŽˆ™^œÙX\ÛÛ‹[™›Ý[™ˆ™^œ›Ý[™
ÈÙ™™\‹™\˜][Û”›Ý[™ÈHKBˆØ[‘™YNˆÙ™™\‹›Ø[‘™YKØYÙPÛÛšX][Û”\˜Ù[ˆÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[Ý]\ÎˆXÝ]™H‹BˆÝ\\X\˜[˜Ù\ÎˆØ[”^Y\‹œÙX\ÛÛ”Ý]ÏË˜\X\˜[˜Ù\ÈÏÈÝ\ÛØ[ÎˆØ[”^Y\‹œÙX\ÛÛ”Ý]ÏË™ÛØ[ÈÏÈBˆNÃBˆ™^œ^Y\“Ø[œÈÏÏH×NÃBˆ™^œ^Y\“Ø[œËœ\Ú
Ø[ŠNÃBˆ™^\™[˜˜[[˜ÙH
ÏHÙ™™\‹›Ø[‘™YNÃBˆ™^\™[˜[œÙ™\YÙ]
ÏHX]œ›Ý[™
Ù™™\‹›Ø[‘™YH
ˆŒJNÃBˆ™^›Üœ›ÝÙ\‹˜˜[[˜ÙHOHÙ™™\‹›Ø[‘™YNÃBˆ™^›Üœ›ÝÙ\‹˜[œÙ™\YÙ]HX]›X^
™^›Üœ›ÝÙ\‹˜[œÙ™\YÙ]HÙ™™\‹›Ø[‘™YJNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆØ[ˆ™YH0­È	ÛØ[”^Y\‹›˜[Y_X[[Ý[ˆ\Ó[™\ˆÈÙ™™\‹›Ø[‘™YHˆ[Ù™™\‹›Ø[‘™YHJNÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\Ê™^
NÃBˆ™^›™]ÜË[œÚY
ÈYˆØ[’Y]Nˆ•Ù^H‹XY[™Nˆ	ÛØ[”^Y\‹›˜[Y_H›Ú[œÈ	Û™^›Üœ›ÝÙ\‹›˜[Y_HÛˆØ[˜›ÙNˆ	Û™^\™[›˜[Y_HYÜ™YHH	ÛØ[‹™[™›Ý[™HØ[‹œÝ\›Ý[™
È_K[X]Ú^HØ[ˆÚ]H	ÛÙ™™\‹›Ø[‘™YHÈ›Ü›X][Û™^JÙ™™\‹›Ø[‘™YJH
Èˆ™YHˆˆ››È™YHŸKˆ	Û™^›Üœ›ÝÙ\‹›˜[Y_HÛÝ™\ˆ	ÛÙ™™\‹ØYÙPÛÛšX][Û”\˜Ù[IHÙˆH^Y\‰ÜÈØYÙ\Ë˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆÈØ\™Y\Žˆ™^Ý]\Îˆ˜XØÙ\Y‹Y\ÜØYÙNˆ	ÛØ[”^Y\‹›˜[Y_H›Ú[œÈ	Û™^›Üœ›ÝÙ\‹›˜[Y_HÛˆØ[ˆ[[X]Ú^H	ÛØ[‹™[™›Ý[™K˜NÃBŸCBƒB™[˜Ý[ÛˆÛÜÙT^Y\“Ø[ŠØ\™Y\ŽˆØ\™Y\‹Ø[Žˆ^Y\“Ø[‹™X\ÛÛŽˆÛÛ\]Yˆ”™XØ[Yˆ”™]\›™Yˆ”™[X\ÙYŠHÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOHØ[‹œ^Y\’Y
NÃBˆYˆ
\^Y\ŠH™]\›ŽÃBˆÛÛœÝ\™[HØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHØ[‹œ\™[ÛX’Y
NÃBˆÛÛœÝØ[ÛXˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHØ[‹›Ø[ÛX’Y
NÃBˆÛÛœÝÝ]ÈH^Y\‹œÙX\ÛÛ”Ý]ÈÏÈ[\T^Y\”Ý]Ê
NÃBˆØ[‹˜\X\˜[˜Ù\ÈHX]›X^
Ý]Ë˜\X\˜[˜Ù\ÈH
Ø[‹œÝ\\X\˜[˜Ù\ÈÏÈ
JNÃBˆØ[‹™ÛØ[ÈHX]›X^
Ý]Ë™ÛØ[ÈH
Ø[‹œÝ\ÛØ[ÈÏÈ
JNÃBˆØ[‹œÝ]\ÈH™X\ÛÛŽÃBˆØ[‹œ™]\›”ÙX\ÛÛˆHØ\™Y\‹œÙX\ÛÛŽÃBˆØ[‹œ™]\›”™X\ÛÛˆH™X\ÛÛˆOOHÛÛ\]YˆÈYÜ™YYØ[ˆ\š[Ù[™Yˆˆ™X\ÛÛˆOOH”™XØ[YˆÈ”™XØ[YžH\™[ÛXˆˆˆ™X\ÛÛˆOOH”™[X\ÙYˆÈ”\™[ÛXˆÛÛ˜XÝ[™Yˆˆ”™]\›™YX\›HžH›Üœ›ÝÚ[™ÈÛXˆŽÃBˆÛÜÙPÛX”™XÛÜ™
^Y\‹Ø[‹›Ø[ÛX’Y™X\ÛÛˆOOHÛÛ\]YˆÈØ[‹™[™ÙX\ÛÛˆˆØ\™Y\‹œÙX\ÛÛŠNÃBˆÛÛœÝ›Üœ›ÝÙ\ˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHØ[‹›Ø[ÛX’Y
NÃBˆYˆ
›Üœ›ÝÙ\Ë˜Ø\Z[’YOOH^Y\‹šY
H›Üœ›ÝÙ\‹˜Ø\Z[’YH[š]X[XY\ŠØ[ÛXËšYÏÈˆ‹Ø\™Y\‹œ^Y\œË^Y\‹šY
OËšYÃBˆYˆ
›Üœ›ÝÙ\ËšXÙPØ\Z[’YOOH^Y\‹šY
H›Üœ›ÝÙ\‹šXÙPØ\Z[’YH[š]X[XY\ŠØ[ÛXËšYÏÈˆ‹Ø\™Y\‹œ^Y\œË›Üœ›ÝÙ\‹˜Ø\Z[’Y
OËšYÃBˆ^Y\‹˜ÛX’YH™X\ÛÛˆOOH”™[X\ÙYˆ\\™[^Y\‹˜ÛÛ˜XÝYX\œÈHÈ[ˆ\™[šYÃBˆYˆ
^Y\‹˜ÛX’Y	‰ˆ\™[
HÃBˆ^Y\‹˜ÛX’\ÝÜžHKœ\Ú
ÈÛX’Yˆ\™[šYÛX“˜[YNˆ\™[›˜[YKÛÝ[žNˆ\™[˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ^Y\‹œÜ]XY]™[ÏÈÜ]XY]™[›ÜYÙJ^Y\‹˜YÙJK\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆCBˆYˆ
Ø\™Y\‹˜ÛX’YOOHØ[‹›Ø[ÛX’Y
HØ\™Y\‹›[™]\HÜ™X]TÝ\[™ÖJØ\™Y\‹œ^Y\œËØ\™Y\‹˜ÛX’YØ\™Y\‹™›Ü›X][ÛŠNÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆ	ÛØ[‹šYKIÜ™X\ÛÛ‹ÓÝÙ\Ø\ÙJ
_K\ÉØØ\™Y\‹œÙX\ÛÛŸK\‰ØØ\™Y\‹œ›Ý[™X]Nˆ•Ù^H‹XY[™Nˆ™X\ÛÛˆOOHÛÛ\]YˆÈ	Ü^Y\‹›˜[Y_H™]\›œÈœ›ÛHØ[˜ˆ	Ü^Y\‹›˜[Y_IÜÈØ[ˆ[™Ø›ÙNˆ™X\ÛÛˆOOH”™[X\ÙYˆÈ	Ü^Y\‹›˜[Y_H™XÛÛY\ÈHœ™YHYÙ[Y\ˆZ\ˆ\™[ÛXˆÛÛ˜XÝ^\™\Ë˜ˆ	Ü^Y\‹›˜[Y_H™]\›œÈÈ	Ü\™[Ë›˜[YHÏÈ™œ™YHYÙ[˜ÞHŸHY\ˆ	ÛØ[‹˜\X\˜[˜Ù\ßH\X\˜[˜Ù\È[™	ÛØ[‹™ÛØ[ßHÛØ[È›Üˆ	ÛØ[ÛXË›˜[YHÏÈØ[‹›Ø[ÛX“˜[Y_K˜\Nˆ˜[œÙ™\ˆˆJNÃBˆØ\™Y\‹›™]ÜÈHØ\™Y\‹›™]ÜËœÛXÙJŽ
NÃBŸCBƒB™^Ü[˜Ý[Ûˆ[™^Y\“Ø[ŠØ\™Y\ŽˆØ\™Y\‹Ø[’YˆÝš[™ÊHÃBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝØ[ˆH
™^œ^Y\“Ø[œÈÏÈ×JK™š[™

][JHOˆ][KšYOOHØ[’Y	‰ˆ][KœÝ]\ÈOOHXÝ]™HŠNÃBˆYˆ
[Ø[ˆ
Ø[‹œ\™[ÛX’YOOH™^˜ÛX’Y	‰ˆØ[‹›Ø[ÛX’YOOH™^˜ÛX’Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÜÙT^Y\“Ø[Š™^Ø[‹Ø[‹œ\™[ÛX’YOOH™^˜ÛX’YÈ”™XØ[Yˆˆ”™]\›™YŠNÃBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\Ê™^
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆÙ]QYT^Y\“Ø[œÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆ›Üˆ
ÛÛœÝØ[ˆÙˆØ\™Y\‹œ^Y\“Ø[œÈÏÈ×JHÃBˆYˆ
Ø[‹œÝ]\ÈOOHXÝ]™HˆØ[‹™[™ÙX\ÛÛˆˆØ\™Y\‹œÙX\ÛÛˆ
Ø[‹™[™ÙX\ÛÛˆOOHØ\™Y\‹œÙX\ÛÛˆ	‰ˆØ\™Y\‹œ›Ý[™HØ[‹™[™›Ý[™
JHÛÛ[YNÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOHØ[‹œ^Y\’Y
NÃBˆÛÜÙT^Y\“Ø[ŠØ\™Y\‹Ø[‹\^Y\ˆ^Y\‹˜YÙHHÍˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÈ”™[X\ÙYˆˆÛÛ\]YŠNÃBˆCBˆ™Yœ™\Ú^Y\”™[][ÛœÚ\ÊØ\™Y\ŠNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]˜[œÙ™\‘[X[™
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊNˆ^Y\•˜[œÙ™\‘[X[™[ÃBˆYˆ
YÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
H
Ø\™Y\‹œ^Y\“Ø[œÈÏÈ×JKœÛÛYJ
Ø[ŠHOˆØ[‹œ^Y\’YOOH^Y\’Y	‰ˆØ[‹œÝ]\ÈOOHXÝ]™HŠJH™]\›ˆ[ÃBˆÛÛœÝ^Y\ˆHÙ]˜[œÙ™\”^Y\ŠØ\™Y\‹^Y\’Y
NÃBˆYˆ
\^Y\ˆ^Y\‹˜YÙHN^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
H™]\›ˆ[ÃBˆÛÛœÝÙ[\ˆH^Y\‹˜ÛX’YÈØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOH^Y\‹˜ÛX’Y
Hˆ[ÃBˆYˆ
^Y\‹˜ÛX’Y	‰ˆ\Ù[\ŠH™]\›ˆ[ÃBˆÛÛœÝ^\š[™Ñ\ØÛÝ[H^Y\‹˜ÛÛ˜XÝYX\œÈHHÈÌˆˆ^Y\‹˜ÛÛ˜XÝYX\œÈOOHˆÈŽˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÈŽNˆŽLNÃBˆÛÛœÝ™]\˜[‘\ØÛÝ[H^Y\‹˜YÙHHÌHÈÎˆNÃBˆÛÛœÝš[˜[˜ÚX[™\ÜÝ\™HHÙ[\ˆ	‰ˆÙ[\‹˜˜[[˜ÙHÍLÌÈŽˆNÃBˆÛÛœÝÝ\”™[Z][HHÙ[\ˆ	‰ˆ^Y\‹›Ý™\˜[HÙ[\‹œ™\]][Ûˆ
ÈNÈKŒHˆNÃBˆÛÛœÝ™YHHÙ[\ˆÈX]›X^
LÌX]œ›Ý[™
^Y\‹˜[YH
ˆ^\š[™Ñ\ØÛÝ[
ˆ™]\˜[‘\ØÛÝ[
ˆš[˜[˜ÚX[™\ÜÝ\™H
ˆÝ\”™[Z][HÈWÌ
H
ˆWÌ
HˆÃBˆÛÛœÝÜ›ÝÝ™[Z][HHX]›X^
^Y\‹œÝ[X[H^Y\‹›Ý™\˜[
H
ˆ
^Y\‹˜YÙHÈLÈˆŠNÃBˆÛÛœÝ\œÛÛ˜[]T™[Z][HH^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈKŒLˆˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆˆÈKŒÈˆ^Y\‹œ\œÛÛ˜[]HOOH•X[KYš\œÝˆÈŽMÈˆNÃBˆÛÛœÝÙYZÛUØYÙHHX]›X^
^Y\‹ØYÙKX]œ›Ý[™
X]›X^
^Y\‹›Ý™\˜[
ˆ
ÈÜ›ÝÝ™[Z][K^Y\‹ØYÙJH
ˆ\œÛÛ˜[]T™[Z][HÈL
H
ˆL
NÃBˆÛÛœÝYX\œÈH^Y\‹˜YÙHHŒÈˆ^Y\‹˜YÙHHHÈÈˆ^Y\‹˜YÙHHÌÈˆˆNÃBˆÛÛœÝ›ÛHH^Y\‹˜ÛÛ˜XÝ›ÛHÏÈY˜][ÛÛ˜XÝÜ]XY›ÛJ^Y\ŠNÃBˆÛÛœÝÚYÛš[™Ð›Û\ÈHX]œ›Ý[™
ÙYZÛUØYÙH
ˆ
^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈˆJHÈL
H
ˆLÃBˆÛÛœÝ™X\ÛÛˆHÙ[\ƒBˆÈÙ[\‹›˜[YH
Èˆ˜[YHH^Y\ˆ]ˆ
È›Ü›X][Û™^J™YJH
È
^Y\‹˜ÛÛ˜XÝYX\œÈHHÈˆ™XØ]\ÙHHÝ\œ™[X[\È™X\š[™È^\žHˆˆ^Y\‹˜ÛÛ˜XÝYX\œÈHÈˆÚ]Ù]™\˜[YX\œÈYÛˆHÝ\œ™[X[ˆˆˆŠH
È‹ˆH^Y\ˆØ[ÈHˆ
ÈYX\œÈ
È‹^YX\ˆX[\Èˆ
È›ÛKÓÝÙ\Ø\ÙJ
H
È‹ˆƒBˆˆ•Hœ™YHYÙ[\ÈÛÚÚ[™È›ÜˆHˆ
ÈYX\œÈ
È‹^YX\ˆX[\Èˆ
È›ÛKÓÝÙ\Ø\ÙJ
H
È‹Ú]HÚYÛš[™È›Û\ÈÈÛÛ\]HH[Ý™KˆŽÃBˆ™]\›ˆÈ™YKÙYZÛUØYÙKYX\œËÜ]XY›ÛNˆ›ÛKÚYÛš[™Ð›Û\ËÙ[\ÛX“˜[YNˆÙ[\Ë›˜[YHÏÈ‘œ™YHYÙ[‹™X\ÛÛˆNÃBŸCBƒB™^Ü[˜Ý[Ûˆ™YÛÝX]U˜[œÙ™\“Ù™™\ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ËÙ™™\Žˆ^Y\•˜[œÙ™\“Ù™™\ŠNˆ^Y\•˜[œÙ™\“™YÛÝX][ÛˆÃBˆÛÛœÝ^Y\ˆHÙ]˜[œÙ™\”^Y\ŠØ\™Y\‹^Y\’Y
NÃBˆÛÛœÝ[X[™HÙ]˜[œÙ™\‘[X[™
Ø\™Y\‹^Y\’Y
NÃBˆYˆ
\^Y\ˆY[X[™VÈ”›ÜÜXÝ‹”›Ý][Ûˆ‹‘š\œÝX[H‹’[\Ü[‹”Ý\ˆ—Kš[˜ÛY\ÊÙ™™\‹œÜ]XY›ÛJCBˆS[X™\‹š\Ñš[š]JÙ™™\‹™™YJHÙ™™\‹™™YHS[X™\‹š\Ñš[š]JÙ™™\‹ÙYZÛUØYÙJHÙ™™\‹ÙYZÛUØYÙHLBˆS[X™\‹š\Ò[YÙ\ŠÙ™™\‹žYX\œÊHÙ™™\‹žYX\œÈHÙ™™\‹žYX\œÈˆHS[X™\‹š\Ñš[š]JÙ™™\‹œÚYÛš[™Ð›Û\ÊHÙ™™\‹œÚYÛš[™Ð›Û\ÈBˆ
Ù™™\‹\œ›Û\˜Ù[OOH[™Yš[™Y	‰ˆ
S[X™\‹š\Ò[YÙ\ŠÙ™™\‹\œ›Û\˜Ù[
HÙ™™\‹\œ›Û\˜Ù[Ù™™\‹\œ›Û\˜Ù[ˆL
JCBˆ
Ù™™\‹š[œÝ[Y[ÈOOH[™Yš[™Y	‰ˆ
S[X™\‹š\Ò[YÙ\ŠÙ™™\‹š[œÝ[Y[ÊHÙ™™\‹š[œÝ[Y[ÈÙ™™\‹š[œÝ[Y[ÈˆLŠJJHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•\ÈšY™YYÈH˜[Y˜[œÙ™\ˆ™YKØYÙKÛ™K]ËYš]™K^YX\ˆÛÛ˜XÝÜ]XY›ÛH[™ÚYÛš[™È›Û\ËˆˆNÃBˆCBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ\œ›Û™YHHX]œ›Ý[™
Ù™™\‹™™YH
ˆ
Ù™™\‹\œ›Û\˜Ù[ÏÈL
HÈL
NÃBˆÛÛœÝY™\œ™Y™YHHÙ™™\‹™™YHH\œ›Û™YNÃBˆÛÛœÝ[œÝ[Y[ÛÝ[HÙ™™\‹š[œÝ[Y[ÈÏÈÃBˆYˆ

Y™\œ™Y™YHˆ	‰ˆ
[œÝ[Y[ÛÝ[HX]™›ÛÜŠY™\œ™Y™YHÈ[œÝ[Y[ÛÝ[
HJJH
[œÝ[Y[ÛÝ[ˆ	‰ˆY™\œ™Y™YHOOH
JHÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ”Ù]H˜[Y[ÛH^[Y[ÛÝ[›ÜˆHY™\œ™Y\ÙˆH™YKˆˆNÃBˆCBˆYˆ
Ù™™\‹™™YHˆÛX‹˜[œÙ™\YÙ]
H™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•H˜[œÙ™\ˆ™YH\ÈX›Ý™HHÛX‰ÜÈ™[XZ[š[™È˜[œÙ™\ˆYÙ]ˆˆNÃBˆYˆ
\œ›Û™YH
ÈÙ™™\‹œÚYÛš[™Ð›Û\ÈˆÛX‹˜˜[[˜ÙJH™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•HÛXˆØ[››ÝÛÝ™\ˆH\œ›Û™YH[™ÚYÛš[™È›Û\Èœ›ÛH]ÈÝ\œ™[˜[[˜ÙKˆˆNÃBƒBˆÛÛœÝÙ[\ˆH^Y\‹˜ÛX’YÈØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOH^Y\‹˜ÛX’Y
Hˆ[ÃBˆYˆ
\Ù[\ˆ	‰ˆÙ™™\‹™™YHˆ
H™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆHœ™YHYÙ[\È›ÈÙ[[™ÈÛX‹ÛÈH˜[œÙ™\ˆ™YH]\Ý™H™\›ËˆˆNÃBˆYˆ
Ù[\ˆ	‰ˆÙ™™\‹™™YH[X[™™™YJHÃBˆYˆ
Ù™™\‹™™YHH[X[™™™YH
ˆŒŠHÃBˆÛÛœÝÛÝ[\“Ù™™\ˆHÈ‹‹›Ù™™\‹™YNˆ[X[™™™YHNÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆ˜ÛÝ[\™Y‹ÛÝ[\“Ù™™\‹Y\ÜØYÙNˆÙ[\‹›˜[YH
Èˆ™Z™XÝHÜ[š[™ÈšY[™ÛÝ[\ˆ]ˆ
È›Ü›X][Û™^J[X[™™™YJH
È‹ˆˆNÃBˆCBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆÙ[\‹›˜[YH
Èˆ\›ˆÝÛˆHšYˆZ\ˆÝ\œ™[˜[X][Ûˆ\Èˆ
È›Ü›X][Û™^J[X[™™™YJH
È‹ˆˆNÃBˆCBƒBˆÛÛœÝY™™XÝ]™T^HHÙ™™\‹ÙYZÛUØYÙH
ÈÙ™™\‹œÚYÛš[™Ð›Û\ÈÈX]›X^
L‹Ù™™\‹žYX\œÈ
ˆLŠNÃBˆÛÛœÝ^T˜][ÈHY™™XÝ]™T^HÈX]›X^
K[X[™ÙYZÛUØYÙJNÃBˆÛÛœÝ›ÛQØ\HÓÓ•PÕÔ“ÓWÓU‘SÛÙ™™\‹œÜ]XY›ÛWHHÓÓ•PÕÔ“ÓWÓU‘SÙ[X[™œÜ]XY›ÛWNÃBˆÛÛœÝ\›QØ\HÙ™™\‹žYX\œÈH[X[™žYX\œÎÃBˆÛÛœÝ^TØÛÜ™HHX]›X^
MMKX]›Z[ŠŒ‹
^T˜][ÈHJH
ˆL
JNÃBˆÛÛœÝ›ÛTØÛÜ™HH›ÛQØ\HÈ›ÛQØ\
ˆHˆ›ÛQØ\
ˆMÃBˆÛÛœÝ\›TØÛÜ™HH\›QØ\HÈX]›Z[Š\›QØ\
ˆŠHˆ\›QØ\
ˆNÃBˆÛÛœÝ\œÛÛ˜[]TØÛÜ™HH^Y\‹œ\œÛÛ˜[]HOOH•X[KYš\œÝˆÈˆ^Y\‹œ\œÛÛ˜[]HOOH”›Ù™\ÜÚ[Û˜[ˆÈÈˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆˆÈˆˆ^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈMHˆ^Y\‹œ\œÛÛ˜[]HOOH‘šY\žHˆÈLˆˆÃBˆÛÛœÝÚ[[™Û™\ÜÈHX]›X^
X]›Z[ŠLX]œ›Ý[™
Ž
È^TØÛÜ™H
È›ÛTØÛÜ™H
È\›TØÛÜ™H
È\œÛÛ˜[]TØÛÜ™JJJNÃBˆYˆ
^T˜][ÈŽÚ[[™Û™\ÜÈŒ
HÃBˆYˆ
^T˜][ÈMH	‰ˆ›ÛQØ\LJH™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ^Y\‹›˜[YH
Èˆ[™Z\ˆ™\™\Ù[]]™H™Z™XÝH\œÛÛ˜[\›\ËˆˆNÃBˆÛÛœÝÛÝ[\“Ù™™\Žˆ^Y\•˜[œÙ™\“Ù™™\ˆHÃBˆ‹‹›Ù™™\‹BˆÙYZÛUØYÙNˆX]›X^
[X[™ÙYZÛUØYÙKÙ™™\‹ÙYZÛUØYÙJKBˆYX\œÎˆ\›QØ\È[X[™žYX\œÈˆÙ™™\‹žYX\œËBˆÜ]XY›ÛNˆ›ÛQØ\È[X[™œÜ]XY›ÛHˆÙ™™\‹œÜ]XY›ÛKBˆÚYÛš[™Ð›Û\ÎˆX]›X^
[X[™œÚYÛš[™Ð›Û\ËÙ™™\‹œÚYÛš[™Ð›Û\ÊKBˆNÃBˆ™]\›ˆÈØ\™Y\‹Ý]\Îˆ˜ÛÝ[\™Y‹ÛÝ[\“Ù™™\‹Y\ÜØYÙNˆ^Y\‹›˜[YH
È‰ÜÈ™\™\Ù[]]™HÛÝ[\ˆÚ][\›Ý™Y^KÛÛ˜XÝ[™ÝÜˆÜ]XYÝ]\ËˆˆNÃBˆCBƒBˆÛÛœÝ™^H^T^Y\ŠØ\™Y\‹^Y\’YÙ™™\‹™™YKÙ™™\ŠNÃBˆYˆ
™^OOHØ\™Y\ŠH™]\›ˆÈØ\™Y\‹Ý]\Îˆœ™Z™XÝY‹Y\ÜØYÙNˆ•H˜[œÙ™\ˆÛÝ[›Ý™HÛÛ\]YÚ]HÛX‰ÜÈ]˜Z[X›H[™ËˆˆNÃBˆ™]\›ˆÈØ\™Y\Žˆ™^Ý]\Îˆ˜XØÙ\Y‹Y\ÜØYÙNˆ^Y\‹›˜[YH
ÈˆYÜ™Y\ÈH[Ý™HÈˆ
ÈÛX‹›˜[YH
ÈˆÛˆHˆ
ÈÙ™™\‹žYX\œÈ
È‹^YX\ˆX[ˆˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆØ[“Ü[ÛÛ˜XÝ[ÜÊØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
NÃBˆ™]\›ˆ›ÛÛX[Š^Y\ˆ	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆJ^Y\‹›\ÝÛÛ˜XÝ[ÔÙX\ÛÛˆOOHØ\™Y\‹œÙX\ÛÛˆ	‰ˆØ\™Y\‹œ›Ý[™H
^Y\‹›\ÝÛÛ˜XÝ[Ô›Ý[™ÏÈØ\™Y\‹œ›Ý[™
HÊJNÃBŸCBƒB™[˜Ý[ÛˆXZÙT^Y\ÛÛ˜XÝ\›\ÊÛX’YˆÝš[™ËÙX\ÛÛŽˆ[X™\‹Ù™™\Žˆ^Y\ÛÛ˜XÝÙ™™\ŠNˆ^Y\ÛÛ˜XÝ\›\ÈÃBˆ™]\›ˆÃBˆÛX’YBˆÚYÛ™YÙX\ÛÛŽˆÙX\ÛÛ‹BˆÞX[TZY›ÝYÚÙX\ÛÛŽˆÙX\ÛÛˆHKBˆYÙ[™YNˆÙ™™\‹˜YÙ[™YHÏÈBˆ\X\˜[˜ÙP›Û\ÎˆÙ™™\‹˜\X\˜[˜ÙP›Û\ÈÏÈBˆÛØ[›Û\ÎˆÙ™™\‹™ÛØ[›Û\ÈÏÈBˆ\ÜÚ\Ý›Û\ÎˆÙ™™\‹˜\ÜÚ\Ý›Û\ÈÏÈBˆÛX[”ÚY]›Û\ÎˆÙ™™\‹˜ÛX[”ÚY]›Û\ÈÏÈBˆÞX[P›Û\ÎˆÙ™™\‹›ÞX[P›Û\ÈÏÈBˆ[›X[ØYÙTš\ÙT\˜Ù[ˆÙ™™\‹˜[›X[ØYÙTš\ÙT\˜Ù[ÏÈBˆ™[YØ][Û•ØYÙQ›Ü\˜Ù[ˆÙ™™\‹œ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÏÈBˆ™[X\ÙPÛ]\ÙNˆÙ™™\‹œ™[X\ÙPÛ]\ÙHÏÈBˆNÃBŸCBƒB™^Ü[˜Ý[Ûˆ™YÛÝX]T^Y\ÛÛ˜XÝ
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ËÙ™™\Žˆ^Y\ÛÛ˜XÝÙ™™\ŠNˆ^Y\ÛÛ˜XÝ™YÛÝX][ÛˆÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ][K˜YÙHHMŠNÃBˆÛÛœÝ[X[™HÙ]ÛÛ˜XÝ[X[™
Ø\™Y\‹^Y\’Y
NÃBˆÛÛœÝ[Û™^U\›\ÈHÛÙ™™\‹˜YÙ[™YHÏÈÙ™™\‹˜\X\˜[˜ÙP›Û\ÈÏÈÙ™™\‹™ÛØ[›Û\ÈÏÈÙ™™\‹˜\ÜÚ\Ý›Û\ÈÏÈÙ™™\‹˜ÛX[”ÚY]›Û\ÈÏÈÙ™™\‹›ÞX[P›Û\ÈÏÈÙ™™\‹œ™[X\ÙPÛ]\ÙHÏÈNÃBˆYˆ
\^Y\ˆY[X[™VÈ”›ÜÜXÝ‹”›Ý][Ûˆ‹‘š\œÝX[H‹’[\Ü[‹”Ý\ˆ—Kš[˜ÛY\ÊÙ™™\‹œÜ]XY›ÛJCBˆS[X™\‹š\Ñš[š]JÙ™™\‹ÙYZÛUØYÙJHÙ™™\‹ÙYZÛUØYÙHLS[X™\‹š\Ò[YÙ\ŠÙ™™\‹žYX\œÊHÙ™™\‹žYX\œÈHÙ™™\‹žYX\œÈˆCBˆS[X™\‹š\Ñš[š]JÙ™™\‹œÚYÛš[™Ð›Û\ÊHÙ™™\‹œÚYÛš[™Ð›Û\È[Û™^U\›\ËœÛÛYJ
[[Ý[
HOˆS[X™\‹š\ÔØY™R[YÙ\Š[[Ý[
H[[Ý[[[Ý[ˆLÌÌ
CBˆS[X™\‹š\Ò[YÙ\ŠÙ™™\‹˜[›X[ØYÙTš\ÙT\˜Ù[ÏÈ
H
Ù™™\‹˜[›X[ØYÙTš\ÙT\˜Ù[ÏÈ
H
Ù™™\‹˜[›X[ØYÙTš\ÙT\˜Ù[ÏÈ
HˆMCBˆS[X™\‹š\Ò[YÙ\ŠÙ™™\‹œ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÏÈ
H
Ù™™\‹œ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÏÈ
H
Ù™™\‹œ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÏÈ
HˆL
HÃBˆ™]\›ˆÈØ\™Y\‹XØÙ\Yˆ˜[ÙKÚ[[™Û™\ÜÎˆY\ÜØYÙNˆ•HÙ™™\ˆ™YYÈ˜[YØYÙ\ËÛÛ˜XÝ\›\Ë›Û\Ù\È[™™YHÛ]\Ù\ËˆˆNÃBˆCBˆYˆ
XØ[“Ü[ÛÛ˜XÝ[ÜÊØ\™Y\‹^Y\’Y
JHÃBˆ™]\›ˆÈØ\™Y\‹XØÙ\Yˆ˜[ÙKÚ[[™Û™\ÜÎˆY\ÜØYÙNˆ	Ü^Y\‹›˜[Y_H\È\ÚÙY›Üˆ[YHY\ˆH\ÝYY][™Ëˆ™]\›ˆY\ˆ™YHX]Ú^\Ë˜NÃBˆCBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ[[YYX]Q™Y\ÈHÙ™™\‹œÚYÛš[™Ð›Û\È
È
Ù™™\‹˜YÙ[™YHÏÈ
NÃBˆYˆ
[[YYX]Q™Y\ÈˆÛX‹˜˜[[˜ÙJHÃBˆ™]\›ˆÈØ\™Y\‹XØÙ\Yˆ˜[ÙKÚ[[™Û™\ÜÎˆY\ÜØYÙNˆHÛXˆØ[››ÝÛÝ™\ˆH	Ù›Ü›X][Û™^J[[YYX]Q™Y\ËYJ_HÚYÛš[™È[™YÙ[™Y\Èœ›ÛH]ÈÝ\œ™[˜[[˜ÙK˜NÃBˆCBƒBˆÛÛœÝY™™XÝ]™UÙYZÛT^HHÙ™™\‹ÙYZÛUØYÙH
ÈÙ™™\‹œÚYÛš[™Ð›Û\ÈÈX]›X^
L‹Ù™™\‹žYX\œÈ
ˆLŠNÃBˆÛÛœÝ^T˜][ÈHY™™XÝ]™UÙYZÛT^HÈX]›X^
K[X[™ÙYZÛUØYÙJNÃBˆÛÛœÝ›ÛQØ\HÓÓ•PÕÔ“ÓWÓU‘SÛÙ™™\‹œÜ]XY›ÛWHHÓÓ•PÕÔ“ÓWÓU‘SÙ[X[™œÜ]XY›ÛWNÃBˆÛÛœÝ\›QØ\HÙ™™\‹žYX\œÈH[X[™žYX\œÎÃBˆÛÛœÝ^TØÛÜ™HHX]›X^
MMKX]›Z[ŠŒ‹
^T˜][ÈHJH
ˆL
JNÃBˆÛÛœÝ›ÛTØÛÜ™HH›ÛQØ\HÈ›ÛQØ\
ˆLˆ›ÛQØ\
ˆMNÃBˆÛÛœÝ\›TØÛÜ™HH\›QØ\HÈX]›Z[Š\›QØ\
ˆ
^Y\‹˜YÙHˆÌHÈLÈˆŠJHˆ\›QØ\
ˆNÃBˆÛÛœÝ˜\ÜØÛÜ™HH

^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HHMJH
ˆŒNÃBˆÛÛœÝ™[][ÛœÚ\\ÝÜžTØÛÜ™HH
Ù]^Y\”™[][ÛœÚ\Y[[ÜžJØ\™Y\‹^Y\’Y
K\ÝHL
H
ˆŒMÃBˆÛÛœÝ\œÛÛ˜[]TØÛÜ™HH^Y\‹œ\œÛÛ˜[]HOOH•X[KYš\œÝˆÈˆ^Y\‹œ\œÛÛ˜[]HOOH”›Ù™\ÜÚ[Û˜[ˆÈÈˆ^Y\‹œ\œÛÛ˜[]HOOH“˜]\˜[XY\ˆˆÈˆˆ^Y\‹œ\œÛÛ˜[]HOOH[Xš][Ý\ÈˆÈMHˆ^Y\‹œ\œÛÛ˜[]HOOH‘šY\žHˆÈLˆˆÃBˆÛÛœÝYÙ[ØÛÜ™HHX]›X^
NX]›Z[Š

Ù™™\‹˜YÙ[™YHÏÈ
HH[X[™˜YÙ[™YHJHÈX]›X^
K[X[™˜YÙ[™YHJH
ˆ
JNÃBˆÛÛœÝÛ]\ÙTØÛÜ™HHX]›X^
NX]›Z[Š
Ù™™\‹˜[›X[ØYÙTš\ÙT\˜Ù[ÏÈ
H
ˆÈ
È
Ù™™\‹œ™[X\ÙPÛ]\ÙHÈÈˆ
HH
Ù™™\‹œ™[YØ][Û•ØYÙQ›Ü\˜Ù[ÏÈ
H
ˆŒŠJNÃBˆÛÛœÝÚ[[™Û™\ÜÈHX]›X^
X]›Z[ŠLX]œ›Ý[™
È
È^TØÛÜ™H
È›ÛTØÛÜ™H
È\›TØÛÜ™H
È˜\ÜØÛÜ™H
È™[][ÛœÚ\\ÝÜžTØÛÜ™H
È\œÛÛ˜[]TØÛÜ™H
ÈYÙ[ØÛÜ™H
ÈÛ]\ÙTØÛÜ™JJJNÃBˆÛÛœÝXØÙ\YH^T˜][ÈHŽ	‰ˆÚ[[™Û™\ÜÈHŒÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ™^^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
HNÃBˆÛÛœÝ™^ÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
XØÙ\Y
HÃBˆ™^^Y\‹ØYÙHHX]œ›Ý[™
Ù™™\‹ÙYZÛUØYÙHÈL
H
ˆLÃBˆ™^^Y\‹˜ÛÛ˜XÝYX\œÈHÙ™™\‹žYX\œÎÃBˆ™^^Y\‹˜ÛÛ˜XÝ›ÛHHÙ™™\‹œÜ]XY›ÛNÃBˆ™^^Y\‹˜ÛÛ˜XÝ\›\ÈHXZÙT^Y\ÛÛ˜XÝ\›\Ê™^ÛX‹šY™^œÙX\ÛÛ‹Ù™™\ŠNÃBˆ™^^Y\‹›[Ü˜[HHX]›Z[ŠL™^^Y\‹›[Ü˜[H
ÈJNÃBˆ™^^Y\‹›X[˜YÙ\”˜\ÜHX]›Z[ŠL
™^^Y\‹›X[˜YÙ\”˜\ÜÏÈN
H
ÈŠNÃBˆ[]H™^^Y\‹›\ÝÛÛ˜XÝ[ÔÙX\ÛÛŽÃBˆ[]H™^^Y\‹›\ÝÛÛ˜XÝ[Ô›Ý[™ÃBˆ™^ÛX‹˜˜[[˜ÙHOH[[YYX]Q™Y\ÎÃBˆYˆ
Ù™™\‹œÚYÛš[™Ð›Û\Èˆ
H™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆÛÛ˜XÝÚYÛš[™È›Û\È0­È	Û™^^Y\‹›˜[Y_X[[Ý[ˆ[Ù™™\‹œÚYÛš[™Ð›Û\ÈJNÃBˆYˆ

Ù™™\‹˜YÙ[™YHÏÈ
Hˆ
H™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆYÙ[™YH0­È	Û™^^Y\‹›˜[Y_X[[Ý[ˆJÙ™™\‹˜YÙ[™YHÏÈ
HJNÃBˆÛÛœÝ\›\ÈH™^^Y\‹˜ÛÛ˜XÝ\›\ÎÃBˆÛÛœÝ›Û\Õ^HÃBˆ\›\Ë˜\X\˜[˜ÙP›Û\ÈÈ	Ù›Ü›X][Û™^J\›\Ë˜\X\˜[˜ÙP›Û\ËYJ_H\ˆ\X\˜[˜ÙXˆˆ‹Bˆ\›\Ë™ÛØ[›Û\ÈÈ	Ù›Ü›X][Û™^J\›\Ë™ÛØ[›Û\ËYJ_H\ˆÛØ[ˆˆ‹Bˆ\›\Ë˜\ÜÚ\Ý›Û\ÈÈ	Ù›Ü›X][Û™^J\›\Ë˜\ÜÚ\Ý›Û\ËYJ_H\ˆ\ÜÚ\Ýˆˆ‹Bˆ\›\Ë˜ÛX[”ÚY]›Û\ÈÈ	Ù›Ü›X][Û™^J\›\Ë˜ÛX[”ÚY]›Û\ËYJ_H\ˆÛX[ˆÚY]ˆˆ‹BˆK™š[\Š›ÛÛX[ŠKš›Ú[Š‹ŠNÃBˆ™^›™]ÜË[œÚY
ÈYˆ^Y\‹XÛÛ˜XÝIÜ^Y\’YKIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™X]Nˆ•Ù^H‹XY[™Nˆ	Û™^^Y\‹›˜[Y_HÛÛ[Z]ÈÈ	Û™^ÛX‹›˜[Y_X›ÙNˆ	Û™^^Y\‹›˜[Y_HÚYÛœÈ›Üˆ	ÛÙ™™\‹žYX\œßHYX\‰ÛÙ™™\‹žYX\œÈOOHHÈˆˆˆœÈŸHÛˆ	Ù›Ü›X][Û™^J™^^Y\‹ØYÙKYJ_H\ˆÙYZÈ\ÈH	ÛÙ™™\‹œÜ]XY›ÛKÓÝÙ\Ø\ÙJ
_KˆHÚYÛš[™È›Û\È\È	Ù›Ü›X][Û™^JÙ™™\‹œÚYÛš[™Ð›Û\ËYJ_NÈHYÙ[™XÙZ]™\È	Ù›Ü›X][Û™^JÙ™™\‹˜YÙ[™YHÏÈYJ_Kˆ	Ø›Û\Õ^È\™›Ü›X[˜ÙH›Û\Ù\Îˆ	Ø›Û\Õ^K˜ˆ“›È\™›Ü›X[˜ÙH›Û\Ù\È\™H]XÚYˆŸH	Ý\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[ÈØYÙ\Èš\ÙHžH	Ý\›\Ë˜[›X[ØYÙTš\ÙT\˜Ù[IHXXÚÙX\ÛÛ‹˜ˆ•\™H\È›ÈØÚY[Y[›X[ØYÙHš\ÙKˆŸH	Ý\›\Ëœ™[X\ÙPÛ]\ÙHÈH^Y\ˆ\ÈH	Ù›Ü›X][Û™^J\›\Ëœ™[X\ÙPÛ]\ÙKYJ_H™[X\ÙHÛ]\ÙK˜ˆ•\™H\È›È™[X\ÙHÛ]\ÙKˆŸX\Nˆ˜ÛXˆˆJNÃBˆY™[][ÛœÚ\Y[[ÜžQ]™[
™^ÈÝXš™XÝ\Nˆ”^Y\ˆ‹ÝXš™XÝYˆ™^^Y\‹šYÝXš™XÝ˜[YNˆ™^^Y\‹›˜[YK[\˜XÝ[ÛŽˆÛÛ˜XÝ‹Ý]ÛÛYNˆXØÙ\Y‹\Ý[Nˆ‹]Z[ˆ	Û™^^Y\‹›˜[Y_HXØÙ\YH	ÛÙ™™\‹žYX\œßK^YX\ˆ	ÛÙ™™\‹œÜ]XY›ÛKÓÝÙ\Ø\ÙJ
_HÛÛ˜XÝY\ˆ™YÛÝX][ÛœÈÚ]	Û™^›X[˜YÙ\ŸK˜JNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆÈØ\™Y\Žˆ™^XØÙ\YˆYKÚ[[™Û™\ÜËY\ÜØYÙNˆ	Ü^Y\‹›˜[Y_HXØÙ\È	ÛÙ™™\‹žYX\œßHYX\‰ÛÙ™™\‹žYX\œÈOOHHÈˆˆˆœÈŸH]	Ù›Ü›X][Û™^J™^^Y\‹ØYÙKYJ_H\ˆÙYZÈ\ÈH	ÛÙ™™\‹œÜ]XY›ÛKÓÝÙ\Ø\ÙJ
_K˜NÃBˆCBƒBˆ™^^Y\‹›[Ü˜[HHX]›X^
MK™^^Y\‹›[Ü˜[HH
Ú[[™Û™\ÜÈÈˆŠJNÃBˆ™^^Y\‹›X[˜YÙ\”˜\ÜHX]›X^

™^^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HH
Ú[[™Û™\ÜÈÈHˆÊJNÃBˆ™^^Y\‹›\ÝÛÛ˜XÝ[ÔÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆ™^^Y\‹›\ÝÛÛ˜XÝ[Ô›Ý[™H™^œ›Ý[™ÃBˆÛÛœÝ™X\ÛÛˆH›ÛQØ\BˆÈ^HØ[]X\ÝH	Ù[X[™œÜ]XY›ÛKÓÝÙ\Ø\ÙJ
_HÜ]XY›ÛK˜BˆˆÙ™™\‹žYX\œÈ[X[™žYX\œÃBˆÈ^HØ[HÛÛ˜XÝÛÜÙ\ˆÈ	Ù[X[™žYX\œßHYX\œË˜Bˆˆ
Ù™™\‹˜YÙ[™YHÏÈ
H[X[™˜YÙ[™YHCBˆÈZ\ˆ™\™\Ù[]]™HØ[È[ˆYÙ[™YHÙˆ	Ù›Ü›X][Û™^J[X[™˜YÙ[™YHKYJ_K˜Bˆˆ^H\™HÙYZÚ[™È]X\Ý	Ù›Ü›X][Û™^J[X[™ÙYZÛUØYÙKYJ_H\ˆÙYZËÚ]H	Ù›Ü›X][Û™^J[X[™œÚYÛš[™Ð›Û\ËYJ_HÚYÛš[™È›Û\Ë˜ÃBˆ™^›™]ÜË[œÚY
ÈYˆÛÛ˜XÝ][ÜËIÜ^Y\’YKIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™X]Nˆ•Ù^H‹XY[™NˆÛÛ˜XÝ[ÜÈÝ[Ú]	Ü^Y\‹›˜[Y_X›ÙNˆ	Ü^Y\‹›˜[Y_H\È\›™YÝÛˆHÝ\œ™[›ÜÜØ[ˆ	Ü™X\ÛÛŸHH^Y\ˆØ[È[YH™Y›Ü™H[›Ý\ˆYY][™Ë˜\Nˆœ™\ÜÈˆJNÃBˆY™[][ÛœÚ\Y[[ÜžQ]™[
™^ÈÝXš™XÝ\Nˆ”^Y\ˆ‹ÝXš™XÝYˆ™^^Y\‹šYÝXš™XÝ˜[YNˆ™^^Y\‹›˜[YK[\˜XÝ[ÛŽˆÛÛ˜XÝ‹Ý]ÛÛYNˆ”™Z™XÝY‹\Ý[NˆLË]Z[ˆ	Û™^^Y\‹›˜[Y_H™Z™XÝYHÛÛ˜XÝÙ™™\ˆœ›ÛH	Û™^›X[˜YÙ\ŸKˆ	Ü™X\ÛÛŸXJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆÈØ\™Y\Žˆ™^XØÙ\Yˆ˜[ÙKÚ[[™Û™\ÜËY\ÜØYÙNˆ	Ü^Y\‹›˜[Y_H\›œÈÝÛˆHÙ™™\‹ˆ	Ü™X\ÛÛŸHØZ]™YHX]Ú^\È™Y›Ü™H™[Ü[š[™È[ÜË˜NÃBŸCBƒB™^Ü[˜Ý[Ûˆ™[™]ÐÛÛ˜XÝ
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ[X[™HÙ]ÛÛ˜XÝ[X[™
Ø\™Y\‹^Y\’Y
NÃBˆYˆ
Y[X[™
H™]\›ˆØ\™Y\ŽÃBˆ™]\›ˆ™YÛÝX]T^Y\ÛÛ˜XÝ
Ø\™Y\‹^Y\’Y[X[™
K˜Ø\™Y\ŽÃBŸCBƒB™^Ü[˜Ý[ÛˆÜÛœÛÜ”›ÜÜØ[
Ø\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝÛÛ\[šY\ÈHÈ“[Üœ›ÝÈÛÜšÜÈ‹“[Y[ˆ[Øš[H‹Ü›ÝÛÙ[[œÝ\˜[˜ÙH‹“›ÜÝ\ˆ[™\™ÞH‹\Ý\›Ûˆ[ÝÜœÈ‹›YZ]™[ˆ˜[šÈ‹ÛÜ\›[™H˜]™[‹‘]™\™Ü™Y[ˆ›ÛÙÈ‹‘›Ý[™žHÛÝY‹‘Ü˜[š]H[XÛÛH‹’\˜›Üˆ	ˆX]‹’[š\\ˆ]]XÈ‹’Ù\Ý™[ÜÜÝÙX\ˆ‹“\šÜÜ\ˆÝ[È‹“Y\šYX[ˆ[Øš[]H‹”™YÛÛÙœ™]Ú[™È—NÃBˆÛÛœÝÛÝÎˆÜÛœÛÜ”ÛÝ×HHÈœÚ\‹œÝY][H‹˜›Ø\™È‹˜Z[š[™È‹˜XØY[^H—NÃBˆÛÛœÝÙYYH™^œÙX\ÛÛˆ
ˆLH
È™^œ›Ý[™
ˆÈ
È™^›™]ÜË›[™ÝÃBˆÛÛœÝÛÛ[Y\˜ÚX[\YHÙ]™\ÜÛœÚXš[]QY™™XÝÊ™^
K˜ÛÛ[Y\˜ÚX[\YÃBˆÛX‹œÜÛœÛÜ“Ù™™\œÈH\œ˜^K™œ›ÛJÈ[™ÝˆHK
Ë[™^
HOˆÃBˆÛÛœÝÛÝHÛÝÖÚ[™^NÃBˆÛÛœÝÛÛ\[žHHÛÛ\[šY\ÖÊÙYY
È[™^
ˆÊH	HÛÛ\[šY\Ë›[™ÝNÃBˆÛÛœÝ][\Y\ˆHÛÝOOHœÚ\ˆÈNˆÛÝOOHœÝY][HˆÈMLˆÛÝOOH˜›Ø\™ÈˆÈLˆLÃBˆÛÛœÝ[›X[HX]œ›Ý[™

ÛX‹œ™\]][Ûˆ
ˆ
][\Y\ˆ
È™^œÙX\ÛÛˆ
ˆN
H
ˆ
Žˆ
È[™^
ˆŒ
H
ˆ
H
ÈÛÛ[Y\˜ÚX[\Y
JHÈL
H
ˆLÃBˆÛÛœÝYX\œÈHH
È

ÙYY
È[™^
H	H
NÃBˆ™]\›ˆÈYˆÙ™™\‹IÛ™^œÙX\ÛÛŸKIÜÙYYKIÚ[™^XÛÛ\[žKÛÝ[›X[YX\œËÚYÛš[™Ð›Û\ÎˆX]œ›Ý[™
[›X[
ˆ
ŒLˆ
È
[™^	HÊH
ˆŒ
JHNÃBˆJNÃBˆÛÛœÝXYHÛX‹œÜÛœÛÜ“Ù™™\œÖÌNÃBˆÛX‹œÜÛœÛÜ“Ù™™\ˆHÈ˜[YNˆXY˜ÛÛ\[žK[›X[ˆXY˜[›X[NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆXØÙ\ÜÛœÛÜŠØ\™Y\ŽˆØ\™Y\‹Ù™™\’YÎˆÝš[™ÊHÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝÙ™™\ˆHÛX‹œÜÛœÛÜ“Ù™™\œÏË™š[™

][JHOˆ][KšYOOHÙ™™\’Y
HÏÈÛX‹œÜÛœÛÜ“Ù™™\œÏË–ÌNÃBˆYˆ
[Ù™™\ˆ	‰ˆXÛX‹œÜÛœÛÜ“Ù™™\ŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝXØÙ\YHÙ™™\ˆÏÈÈYˆYØXÞKIÑ]K››ÝÊ
_XÛÛ\[žNˆÛX‹œÜÛœÛÜ“Ù™™\ˆK›˜[YKÛÝˆœÚ\ˆ\ÈÜÛœÛÜ”ÛÝ[›X[ˆÛX‹œÜÛœÛÜ“Ù™™\ˆK˜[›X[YX\œÎˆ‹ÚYÛš[™Ð›Û\ÎˆNÃBˆÛX‹œÜÛœÛÜÛÛ˜XÝÈH
ÛX‹œÜÛœÛÜÛÛ˜XÝÈÏÈ×JK™š[\Š
ÛÛ˜XÝ
HOˆÛÛ˜XÝœÛÝOOHXØÙ\YœÛÝ
NÃBˆÛX‹œÜÛœÛÜÛÛ˜XÝËœ\Ú
ÈYˆÛÛ˜XÝIØXØÙ\YšYXÛÛ\[žNˆXØÙ\Y˜ÛÛ\[žKÛÝˆXØÙ\YœÛÝ[›X[ˆXØÙ\Y˜[›X[YX\œÔ™[XZ[š[™ÎˆXØÙ\YžYX\œËÚYÛ™YÙX\ÛÛŽˆ™^œÙX\ÛÛˆJNÃBˆYˆ
XØÙ\YœÛÝOOHœÚ\ŠHÃBˆÛX‹œÜÛœÛÜˆHXØÙ\Y˜ÛÛ\[žNÃBˆÛX‹œÜÛœÛÜ[›X[HXØÙ\Y˜[›X[ÃBˆCBˆÛX‹˜˜[[˜ÙH
ÏHXØÙ\YœÚYÛš[™Ð›Û\ÎÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆ	ØXØÙ\YœÛÝHÜÛœÛÜœÚ\ÚYÛš[™È›Û\È0­È	ØXØÙ\Y˜ÛÛ\[ž_X[[Ý[ˆXØÙ\YœÚYÛš[™Ð›Û\ÈJNÃBˆÛX‹œÜÛœÛÜ“Ù™™\œÈH
ÛX‹œÜÛœÛÜ“Ù™™\œÈÏÈ×JK™š[\Š
][JHOˆ][KšYOOHXØÙ\YšY
NÃBˆÛX‹œÜÛœÛÜ“Ù™™\ˆH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[Ûˆ\Ð›Ø\™›ÛJ›ÛNˆÝY™”›ÛJHÃBˆ™]\›ˆ›ÛHOOHÚZ\œ\œÛÛˆˆ›ÛHOOH”ÜÜ[™È\™XÝÜˆˆ›ÛHOOH‘š[˜[˜ÙH\™XÝÜˆˆ›ÛHOOH”Ý\Ü\ˆ\™XÝÜˆŽÃBŸCBƒB™[˜Ý[Ûˆ™\ÜÛœÚXš[]T[ÜJÛXŽˆÛXŠHÃBˆ™]\›ˆË‹‹ŠÛX‹œÝY™ˆÏÈ×JK‹‹ŠÛX‹˜›Ø\™ÏÈ×JWNÃBŸCBƒB™[˜Ý[ÛˆY˜][ÛX”™\ÜÛœÚXš[]Y\ÊÝY™ŽˆÝY™“Y[X™\–×HH×K›Ø\™ˆÝY™“Y[X™\–×HH×JNˆÛX”™\ÜÛœÚXš[]Y\ÈÃBˆÛÛœÝ[ÜHHË‹‹œÝY™‹‹‹˜›Ø\™NÃBˆ™]\›ˆØš™XÝ™œ›ÛQ[šY\ÊÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”Ë›X\

Yš[š][ÛŠHOˆÃBˆÛÛœÝ™\ÝH[ÜK™š[\Š
\œÛÛŠHOˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™˜Xš[]HHš\œÝ˜Xš[]JVÌNÃBˆ™]\›ˆÙYš[š][Û‹šY™\ÝËšYÏÈ[NÃBˆJJH\ÈÛX”™\ÜÛœÚXš[]Y\ÎÃBŸCBƒB™[˜Ý[Ûˆ[œÝ\™PÛX”™\ÜÛœÚXš[]Y\ÊÛXŽˆÛXŠHÃBˆÛÛœÝ[ÜHH™\ÜÛœÚXš[]T[ÜJÛXŠNÃBˆYˆ
XÛX‹œ™\ÜÛœÚXš[]Y\È\[ÙˆÛX‹œ™\ÜÛœÚXš[]Y\ÈOOH›Øš™XÝˆ\œ˜^Kš\Ð\œ˜^JÛX‹œ™\ÜÛœÚXš[]Y\ÊJHÃBˆÛX‹œ™\ÜÛœÚXš[]Y\ÈHY˜][ÛX”™\ÜÛœÚXš[]Y\ÊÛX‹œÝY™‹ÛX‹˜›Ø\™
NÃBˆCBˆ›Üˆ
ÛÛœÝYš[š][ÛˆÙˆÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”ÊHÃBˆYˆ
SØš™XÝœ›ÝÝ\Kš\ÓÝÛ”›Ü\K˜Ø[
ÛX‹œ™\ÜÛœÚXš[]Y\ËYš[š][Û‹šY
JHÃBˆÛÛœÝ™\XÙ[Y[H[ÜK™š[\Š
\œÛÛŠHOˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™˜Xš[]HHš\œÝ˜Xš[]JVÌNÃBˆÛX‹œ™\ÜÛœÚXš[]Y\ÖÙYš[š][Û‹šYHH™\XÙ[Y[ËšYÏÈ[ÃBˆÛÛ[YNÃBˆCBˆÛÛœÝÝ\œ™[YHÛX‹œ™\ÜÛœÚXš[]Y\ÖÙYš[š][Û‹šYNÃBˆYˆ
Ý\œ™[YOOH[
HÛÛ[YNÃBˆÛÛœÝÝ\œ™[H[ÜK™š[™

\œÛÛŠHOˆ\œÛÛ‹šYOOHÝ\œ™[Y	‰ˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJNÃBˆYˆ
Ý\œ™[
HÛÛ[YNÃBˆÛÛœÝ™\XÙ[Y[H[ÜK™š[\Š
\œÛÛŠHOˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™˜Xš[]HHš\œÝ˜Xš[]JVÌNÃBˆÛX‹œ™\ÜÛœÚXš[]Y\ÖÙYš[š][Û‹šYHH™\XÙ[Y[ËšYÏÈ[ÃBˆCBŸCBƒB™[˜Ý[Ûˆ™\ÜÛœÚXš[]SY[X™\ŠÛXŽˆÛX‹\™XNˆ™\ÜÛœÚXš[]P\™XJHÃBˆÛÛœÝYš[š][ÛˆHÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”Ë™š[™

][JHOˆ][KšYOOH\™XJHNÃBˆ™]\›ˆ™\ÜÛœÚXš[]T[ÜJÛXŠK™š[™

\œÛÛŠHOˆ\œÛÛ‹šYOOHÛX‹œ™\ÜÛœÚXš[]Y\ÏË–Ø\™XWH	‰ˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJHÏÈ[ÃBŸCBƒB™[˜Ý[Ûˆ™\ÜÛœÚXš[]PXš[]JØ\™Y\ŽˆØ\™Y\‹\™XNˆ™\ÜÛœÚXš[]P\™XJHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ\œÛÛˆH™\ÜÛœÚXš[]SY[X™\ŠÛX‹\™XJNÃBˆYˆ
\\œÛÛŠH™]\›ˆLÃBˆÛÛœÝÛÜšÛØYHØš™XÝ˜[Y\ÊÛX‹œ™\ÜÛœÚXš[]Y\ÈÏÈßJK™š[\Š
\œÛÛ’Y
HOˆ\œÛÛ’YOOH\œÛÛ‹šY
K›[™ÝÃBˆ™]\›ˆX]›X^
Œ\œÛÛ‹˜Xš[]HHX]›X^
ÛÜšÛØYHJH
ˆÊNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]™\ÜÛœÚXš[]SÜ[ÛœÊØ\™Y\ŽˆØ\™Y\‹\™XNˆ™\ÜÛœÚXš[]P\™XJHÃBˆÛÛœÝYš[š][ÛˆHÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”Ë™š[™

][JHOˆ][KšYOOH\™XJHNÃBˆ™]\›ˆ™\ÜÛœÚXš[]T[ÜJÙ]ÛXŠØ\™Y\ŠJK™š[\Š
\œÛÛŠHOˆYš[š][Û‹œ›Û\Ëš[˜ÛY\Ê\œÛÛ‹œ›ÛJJKœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™˜Xš[]HHš\œÝ˜Xš[]JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÛX”™\ÜÛœÚXš[]Y\ÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝYš[š][ÛœÈHÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”ÎÃBˆ™]\›ˆYš[š][ÛœË›X\

Yš[š][ÛŠHOˆÃBˆÛÛœÝ\ÜÚYÛ™YH™\ÜÛœÚXš[]SY[X™\ŠÛX‹Yš[š][Û‹šY
NÃBˆÛÛœÝXš[]HH™\ÜÛœÚXš[]PXš[]JØ\™Y\‹Yš[š][Û‹šY
NÃBˆÛÛœÝY™™XÝHYš[š][Û‹šYOOH›X]Ú™\\˜][ÛˆˆÈ\ÜÚ\Ý[[œÚYÚ	ØXš[]_KÌLBˆˆYš[š][Û‹šYOOH™š\œÝX[U˜Z[š[™ÈˆÈ	ÙÙ]™\ÜÛœÚXš[]U˜Z[š[™Ð›Û\ÊXš[]JHHÈŠÈˆˆˆŸIÊÙ]™\ÜÛœÚXš[]U˜Z[š[™Ð›Û\ÊXš[]JH
ˆL
KÑš^Y
J_IHÙYZÛH]™[ÜY[Ú[˜ÙXBˆˆYš[š][Û‹šYOOH˜XØY[^Q]™[ÜY[ˆÈ
ÉÓX]›X^
X]œ›Ý[™

Xš[]HHL
H
ˆŒ
J_H[ZÙHÝ[X[BˆˆYš[š][Û‹šYOOHœØÛÝ][™ÈˆÈ	ÓX]œ›Ý[™
X]›X^
X]›Z[ŠŒ‹
Xš[]HHL
H
ˆŒÊJH
ˆL
_IH™\Ü\ØÛÝ[BˆˆYš[š][Û‹šYOOH˜ÛÛ[Y\˜ÚX[ˆÈ	ÓX]œ›Ý[™
X]›X^
X]›Z[ŠŒL‹
Xš[]HHL
H
ˆŒJJH
ˆL
_IHÜÛœÛÜˆ\YBˆˆ	ÓX]›X^
X]›Z[Š‹X]™›ÛÜŠ
Xš[]HHL
HÈŒ
JJ_HÛÛ™šY[˜ÙH›ÝXÝYY\ˆHY™X]ÃBˆ™]\›ˆÈ‹‹™Yš[š][Û‹Ü[ÛœÎˆÙ]™\ÜÛœÚXš[]SÜ[ÛœÊØ\™Y\‹Yš[š][Û‹šY
K\ÜÚYÛ™YY™™XÝ]™PXš[]NˆXš[]KY™™XÝNÃBˆJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]™\ÜÛœÚXš[]QY™™XÝÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝXš[]HH
\™XNˆ™\ÜÛœÚXš[]P\™XJHOˆ™\ÜÛœÚXš[]PXš[]JØ\™Y\‹\™XJNÃBˆ™]\›ˆÃBˆX]Ú[œÚYÚˆXš[]J›X]Ú™\\˜][ÛˆŠKBˆ˜Z[š[™Ð›Û\ÎˆÙ]™\ÜÛœÚXš[]U˜Z[š[™Ð›Û\ÊXš[]J™š\œÝX[U˜Z[š[™ÈŠJKBˆXØY[^TÝ[X[›Û\ÎˆX]›X^
X]›Z[ŠKX]œ›Ý[™

Xš[]J˜XØY[^Q]™[ÜY[ŠHHL
H
ˆŒ
JJKBˆØÛÝ][™Ñ\ØÛÝ[ˆX]›X^
X]›Z[ŠŒ‹
Xš[]JœØÛÝ][™ÈŠHHL
H
ˆŒÊJKBˆÛÛ[Y\˜ÚX[\YˆX]›X^
X]›Z[ŠŒL‹
Xš[]J˜ÛÛ[Y\˜ÚX[ŠHHL
H
ˆŒJJKBˆÝ\Ü\ÛÛ™šY[˜ÙTÚY[ˆX]›X^
X]›Z[Š‹X]™›ÛÜŠ
Xš[]JœÝ\Ü\œÈŠHHL
HÈŒ
JJKBˆNÃBŸCBƒB™[˜Ý[ÛˆÙ]™\ÜÛœÚXš[]U˜Z[š[™Ð›Û\ÊXš[]Nˆ[X™\ŠHÃBˆ™]\›ˆX]›X^
LŒKX]›Z[ŠŒL‹
Xš[]HHL
H
ˆŒJJNÃBŸCBƒB˜ÛÛœÝ“Ò‘PÕÔ“ÓWÐSQÓ“QS•ˆ™XÛÜ™ÛX”›Ú™XÝÚ[™\X[™XÛÜ™ÝY™”›ÛK[X™\ˆHÃBˆXYÝYNˆÈÚZ\œ\œÛÛŽˆL‹”ÜÜ[™È\™XÝÜˆŽˆN‘š[˜[˜ÙH\™XÝÜˆŽˆN”Ý\Ü\ˆ\™XÝÜˆŽˆHKBˆXØY[^NˆÈÚZ\œ\œÛÛŽˆ”ÜÜ[™È\™XÝÜˆŽˆL‹‘š[˜[˜ÙH\™XÝÜˆŽˆL‹”Ý\Ü\ˆ\™XÝÜˆŽˆNKBˆÝY][NˆÈÚZ\œ\œÛÛŽˆL‹”ÜÜ[™È\™XÝÜˆŽˆË‘š[˜[˜ÙH\™XÝÜˆŽˆM”Ý\Ü\ˆ\™XÝÜˆŽˆLˆKBˆš[˜[˜Ù\ÎˆÈÚZ\œ\œÛÛŽˆ”ÜÜ[™È\™XÝÜˆŽˆM‘š[˜[˜ÙH\™XÝÜˆŽˆŒ‹”Ý\Ü\ˆ\™XÝÜˆŽˆKBŸNÃBƒB\H›Ø\™YÙ[™P›Y\š[HÃBˆ]NˆÝš[™ÎÃBˆÜÛœÛÜ”›ÛNˆÝY™”›ÛNÃBˆÚÚXÙ\ÎˆÈYˆ›Ø\™YÙ[™PÚÚXÙRYÈX™[ˆÝš[™ÎÈ[YÛ›Y[ˆ\X[™XÛÜ™ÝY™”›ÛK[X™\ˆV×NÃBŸNÃBƒB˜ÛÛœÝ“ÐT‘ÐQÑS‘WÐ“QT’S•Îˆ™XÛÜ™›Ø\™YÙ[™RÚ[™›Ø\™YÙ[™P›Y\š[ˆHÃBˆ™\Ý[ÎˆÃBˆ]Nˆ”™\Ý[È[™HÛX‰ÜÈ\™XÝ[Ûˆ‹BˆÜÛœÛÜ”›ÛNˆÚZ\œ\œÛÛˆ‹BˆÚÚXÙ\ÎˆÃBˆÈYˆœX›XËX˜XÚÚ[™È‹X™[ˆ˜XÚÈHX[˜YÙ\ˆX›XÛH‹[YÛ›Y[ˆÈÚZ\œ\œÛÛŽˆ”Ý\Ü\ˆ\™XÝÜˆŽˆ‘š[˜[˜ÙH\™XÝÜˆŽˆK”ÜÜ[™È\™XÝÜˆŽˆˆHKBˆÈYˆXÝXØ[\™]šY]È‹X™[ˆÛÛ[Z\ÜÚ[ÛˆHXÝXØ[™]šY]È‹[YÛ›Y[ˆÈ”ÜÜ[™È\™XÝÜˆŽˆL‹ÚZ\œ\œÛÛŽˆL‹‘š[˜[˜ÙH\™XÝÜˆŽˆË”Ý\Ü\ˆ\™XÝÜˆŽˆHHKBˆKBˆKBˆš[˜[˜ÙNˆÃBˆ]NˆØ\Ú›ÝÈ[™Ü[™[™ÈÛÛ›ÛÈ‹BˆÜÛœÛÜ”›ÛNˆ‘š[˜[˜ÙH\™XÝÜˆ‹BˆÚÚXÙ\ÎˆÃBˆÈYˆ˜Ø\ÚXÛÛ›ÛÈ‹X™[ˆ“[Ý™H˜[œÙ™\ˆ[™È[È™\Ù\™\È‹[YÛ›Y[ˆÈ‘š[˜[˜ÙH\™XÝÜˆŽˆMÚZ\œ\œÛÛŽˆË”ÜÜ[™È\™XÝÜˆŽˆLË”Ý\Ü\ˆ\™XÝÜˆŽˆHHKBˆÈYˆÛÜšÚ[™ËXØ\][‹X™[ˆ•ZÙHHÚÜ]\›HÛÜšÚ[™ËXØ\][Ø[ˆ‹[YÛ›Y[ˆÈ‘š[˜[˜ÙH\™XÝÜˆŽˆNÚZ\œ\œÛÛŽˆË”ÜÜ[™È\™XÝÜˆŽˆ”Ý\Ü\ˆ\™XÝÜˆŽˆHHKBˆKBˆKBˆÝ\Ü\œÎˆÃBˆ]Nˆ”Ý\Ü\ˆÛÛ™šY[˜ÙH[™ÛÛ[][š]HÛÛXÝ‹BˆÜÛœÛÜ”›ÛNˆ”Ý\Ü\ˆ\™XÝÜˆ‹BˆÚÚXÙ\ÎˆÃBˆÈYˆœÝ\Ü\‹Y›Ü[H‹X™[ˆ’ÛHÝ\Ü\ˆ\Ý[š[™È›Ü[H‹[YÛ›Y[ˆÈ”Ý\Ü\ˆ\™XÝÜˆŽˆL‹ÚZ\œ\œÛÛŽˆË‘š[˜[˜ÙH\™XÝÜˆŽˆ‹”ÜÜ[™È\™XÝÜˆŽˆHHKBˆÈYˆ˜ÛÛ[][š]KY^H‹X™[ˆ‘[™HÛÛ[][š]HÜ[ˆ^H‹[YÛ›Y[ˆÈ”Ý\Ü\ˆ\™XÝÜˆŽˆÚZ\œ\œÛÛŽˆ‘š[˜[˜ÙH\™XÝÜˆŽˆMK”ÜÜ[™È\™XÝÜˆŽˆˆHKBˆKBˆKBˆ™™\ÜÚ[™Ë\›ÛÛHŽˆÃBˆ]Nˆ‘™\ÜÚ[™Ë\›ÛÛHÛÛ™šY[˜ÙH‹BˆÜÛœÛÜ”›ÛNˆ”ÜÜ[™È\™XÝÜˆ‹BˆÚÚXÙ\ÎˆÃBˆÈYˆ˜Ø\Z[œËXÛÝ[˜Ú[‹X™[ˆ“]HØ\Z[ˆXYHÜ]XYÛÝ[˜Ú[‹[YÛ›Y[ˆÈ”Ý\Ü\ˆ\™XÝÜˆŽˆ”ÜÜ[™È\™XÝÜˆŽˆKÚZ\œ\œÛÛŽˆK‘š[˜[˜ÙH\™XÝÜˆŽˆHKBˆÈYˆ›X[˜YÙ\‹\Ý[™\™È‹X™[ˆ”Ù]™]ÈÝ[™\™ÈÚ]HX[˜YÙ\ˆ‹[YÛ›Y[ˆÈ”ÜÜ[™È\™XÝÜˆŽˆÚZ\œ\œÛÛŽˆ‘š[˜[˜ÙH\™XÝÜˆŽˆK”Ý\Ü\ˆ\™XÝÜˆŽˆMHHKBˆKBˆKBˆXØY[^NˆÃBˆ]Nˆ–[Ý]]™[ÜY[[™\ÝY[‹BˆÜÛœÛÜ”›ÛNˆ”ÜÜ[™È\™XÝÜˆ‹BˆÚÚXÙ\ÎˆÃBˆÈYˆ˜XØY[^KY^[œÚ[Ûˆ‹X™[ˆ‘^[™XØY[^H›Ýš\Ú[Ûˆ‹[YÛ›Y[ˆÈ”ÜÜ[™È\™XÝÜˆŽˆLK”Ý\Ü\ˆ\™XÝÜˆŽˆÚZ\œ\œÛÛŽˆ‹‘š[˜[˜ÙH\™XÝÜˆŽˆMÈHKBˆÈYˆ˜ÛØXÚZ[™\ÝY[‹X™[ˆ’[™\Ý[ˆš\œÝ]X[H[™[Ý]ÛØXÚ[™È‹[YÛ›Y[ˆÈ”ÜÜ[™È\™XÝÜˆŽˆÚZ\œ\œÛÛŽˆ‹”Ý\Ü\ˆ\™XÝÜˆŽˆ‘š[˜[˜ÙH\™XÝÜˆŽˆLÈHKBˆKBˆKBŸNÃBƒB˜ÛÛœÝQÑS‘WÐÒÒPÑWÑURSÎˆ™XÛÜ™›Ø\™YÙ[™PÚÚXÙRYÝš[™ÏˆHÃBˆ˜Ø\ÚXÛÛ›ÛÈŽˆ”™YXÙHH˜[œÙ™\ˆYÙ][™[Ý™HHØ[YH[[Ý[[ÈHÛXˆ˜[[˜ÙKˆ›È™]ÈX\ÈÜ™X]Yˆ‹BˆÛÜšÚ[™ËXØ\][Žˆœš[™È[ˆÚÜ]\›HØ\Ú›ÜˆÜ\˜][ÛœËÚ[H™XÛÜ™[™ÈHØ[YH[[Ý[\È™]ÈXˆ‹BˆœÝ\Ü\‹Y›Ü[HŽˆ“\Ý[ˆÈÝ\Ü\ˆÛÛ˜Ù\›œÈ[™™XZ[ÛÛ™šY[˜ÙHÚ]Ý]HXZ›Üˆ]™[ÛÜÝˆ‹Bˆ˜ÛÛ[][š]KY^HŽˆ”^H›ÜˆHÛX‹ZÜÝYÛÛ[][š]H]™[ÈXZÙHHÝ›Û™Ù\ˆX›XÈÛÛ[Z]Y[ˆ‹Bˆ˜Ø\Z[œËXÛÝ[˜Ú[Žˆ‘Ú]™HÙ[š[Üˆ^Y\œÈH\™XÝ›ÛH[ˆ™\Z\š[™È[š]H[™Z\ˆ™[][ÛœÚ\Ú]HX[˜YÙ\‹ˆ‹Bˆ›X[˜YÙ\‹\Ý[™\™ÈŽˆ•HX[˜YÙ\ˆXYÈHÝY™‹\Ý\ÜY™\Ù]ˆ^Y\œÈ™[ÝÈHÛX‰ÜÈ›Ù™\ÜÚ[Û˜[Ý[™\™™XÙZ]™H\™Ù]YY[Üš[™ÎÈ˜\ÜX^H\Ú[H^XÝ][ÛœÈÚ[™ÙKˆ‹BˆœX›XËX˜XÚÚ[™ÈŽˆ”X›XÈÝ\ÜÝXYY\ÈH›Ø\™^Y\œÈ[™Ý\Ü\œÈÚ[H™\Ý[È\™HØÜ][š\ÙYˆ‹BˆXÝXØ[\™]šY]ÈŽˆ‘Ú]™HHÜÜ[™È\\Y[]]Üš]HÈ™]šY]ÈHÞ\Ý[NÈXÝXØ[˜[Z[X\š]H[\›Ý™\Ë]HX›XÈ˜XÚÚ[™È\ÈÛÛÛ\‹ˆ‹Bˆ˜XØY[^KY^[œÚ[ÛˆŽˆ”^H›ÜˆÛ™HXØY[^H]™[›ÝË[\›Ýš[™È]\™H]™[ÜY[[™[Ý][ZÙH]X[]Kˆ‹Bˆ˜ÛØXÚZ[™\ÝY[Žˆ”^H›ÜˆÛ™H˜Z[š[™È]™[›ÝË[\›Ýš[™È^Y\ˆ]™[ÜY[XÜ›ÜÜÈHÛX‹ˆ‹BŸNÃBƒB™[˜Ý[Ûˆ›Ø\™YÙ[™PÚÚXÙPÛÜÝ
Ø\™Y\ŽˆØ\™Y\‹ÚÚXÙRYˆ›Ø\™YÙ[™PÚÚXÙRY
HÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆYˆ
ÚÚXÙRYOOHÛÜšÚ[™ËXØ\][ŠHÃBˆÛÛœÝÙYZÛUØYÙ\ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY
Kœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È^Y\‹ØYÙK
CBˆ
ÈÙYZÛSX[˜YÙ[Y[^\›Û
Ø\™Y\‹ÛXŠNÃBˆ™]\›ˆX]›X^
LÌÙYZÛUØYÙ\È
ˆLŠNÃBˆCBˆYˆ
ÚÚXÙRYOOH˜ÛÛ[][š]KY^HŠH™]\›ˆX]›X^
L—ÌX]œ›Ý[™
ÛX‹œ™\]][Ûˆ
ˆL
JNÃBˆYˆ
ÚÚXÙRYOOH˜XØY[^KY^[œÚ[ÛˆŠH™]\›ˆÙ]ÛX‘˜XÚ[]U\Ü˜YPÛÜÝ
ÛX‹˜XØY[^S]™[˜XØY[^S]™[ŠNÃBˆYˆ
ÚÚXÙRYOOH˜ÛØXÚZ[™\ÝY[ŠH™]\›ˆÙ]ÛX‘˜XÚ[]U\Ü˜YPÛÜÝ
ÛX‹˜Z[š[™Ó]™[˜Z[š[™Ó]™[ŠNÃBˆ™]\›ˆÃBŸCBƒB™[˜Ý[Ûˆ\Ð›Ø\™YÙ[™Q^[œÙJÚÚXÙRYˆ›Ø\™YÙ[™PÚÚXÙRY
HÃBˆ™]\›ˆÚÚXÙRYOOH˜ÛÛ[][š]KY^HˆÚÚXÙRYOOH˜XØY[^KY^[œÚ[ÛˆˆÚÚXÙRYOOH˜ÛØXÚZ[™\ÝY[ŽÃBŸCBƒB™[˜Ý[Ûˆ›Ø\™YÙ[™U›Ý\ÊØ\™Y\ŽˆØ\™Y\‹ÚÚXÙRYˆ›Ø\™YÙ[™PÚÚXÙRY
Nˆ›Ø\™›Ú™XÝ›ÝV×HÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ›Y\š[HØš™XÝ˜[Y\Ê“ÐT‘ÐQÑS‘WÐ“QT’S•ÊK™›]X\

][JHOˆ][K˜ÚÚXÙ\ÊK™š[™

ÚÚXÙJHOˆÚÚXÙKšYOOHÚÚXÙRY
NÃBˆYˆ
X›Y\š[
H™]\›ˆ×NÃBˆ™]\›ˆ
ÛX‹˜›Ø\™ÏÈ×JK›X\

\œÛÛŠHOˆÃBˆÛÛœÝ›ÛP[YÛ›Y[H›Y\š[˜[YÛ›Y[Ü\œÛÛ‹œ›ÛWHÏÈÃBˆÛÛœÝØÛÜ™HHX]›X^
X]›Z[ŠLX]œ›Ý[™

È
ÛX‹˜›Ø\™\ÝHL
H
ˆŒN
È
\œÛÛ‹˜Xš[]HHL
H
ˆŒˆ
È›ÛP[YÛ›Y[
JJNÃBˆ™]\›ˆÈY[X™\’Yˆ\œÛÛ‹šY˜[YNˆ\œÛÛ‹›˜[YK›ÛNˆ\œÛÛ‹œ›ÛKØÛÜ™K›ÝNˆØÛÜ™HHLÈ‘›ÜˆˆˆYØZ[œÝˆNÃBˆJNÃBŸCBƒB™[˜Ý[Ûˆ™Yœ™\ÚÛX›Ø\™YÙ[™JØ\™Y\ŽˆØ\™Y\ŠHÃBˆYˆ
Ø\™Y\‹[™[\ÞYY
H™]\›ŽÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛX‹˜›Ø\™YÙ[™HÏÏH×NÃBˆÛÛœÝÝ\œ™[ÙX\ÛÛ’][\ÈHÛX‹˜›Ø\™YÙ[™K™š[\Š
][JHOˆ][KœÙX\ÛÛˆOOHØ\™Y\‹œÙX\ÛÛŠNÃBˆYˆ
Ý\œ™[ÙX\ÛÛ’][\ËœÛÛYJ
][JHOˆ][KœÝ]\ÈOOH“Ü[ˆŠHÝ\œ™[ÙX\ÛÛ’][\Ë›[™ÝHŠH™]\›ŽÃBƒBˆÛÛœÝš\œÝX[HHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÛX‹šY	‰ˆ^Y\‹˜YÙHHMŠNÃBˆÛÛœÝ]™\˜YÙT˜\ÜHš\œÝX[K›[™ÝÈš\œÝX[Kœ™YXÙJ
Ý[K^Y\ŠHOˆÝ[H
È
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
K
HÈš\œÝX[K›[™ÝˆNÃBˆÛÛœÝØ[™Y]\ÎˆÈÚ[™ˆ›Ø\™YÙ[™RÚ[™È™X\ÛÛŽˆÝš[™ÈV×HH×NÃBˆÛÛœÝX[\HX]›X^
ÌÌÛX‹œ™\]][Ûˆ
ˆLÌ
NÃBˆYˆ
ÛX‹˜˜[[˜ÙHÛX‹™XˆX[\
HØ[™Y]\Ëœ\Ú
ÈÚ[™ˆ™š[˜[˜ÙH‹™X\ÛÛŽˆÛX‹˜˜[[˜ÙHÈHÛXˆ˜[[˜ÙH\È	Ù›Ü›X][Û™^JÛX‹˜˜[[˜ÙKYJ_H[™Ü\˜][™ÈÛÜÝÈ™YYH™\ÜÛœÙK˜ˆÛXˆX\È™XXÚY	Ù›Ü›X][Û™^JÛX‹™XYJ_NÈ\™XÝÜœÈØ[H[ˆÈ›ÝXÝØ\Ú›ÝË˜JNÃBˆYˆ

ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈ
HH]™\˜YÙT˜\ÜH
HØ[™Y]\Ëœ\Ú
ÈÚ[™ˆ™™\ÜÚ[™Ë\›ÛÛH‹™X\ÛÛŽˆ
ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈ
HHÈ™\ÜÚ[™Ë\›ÛÛH[œÚ[Ûˆ\È	ÓX]œ›Ý[™
ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈ
_HÝ]ÙˆL˜ˆš\œÝ]X[H˜\ÜÚ]HX[˜YÙ\ˆ\È˜[[ˆÈ	ÓX]œ›Ý[™
]™\˜YÙT˜\Ü
_HÝ]ÙˆL˜JNÃBˆYˆ
ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHJHØ[™Y]\Ëœ\Ú
ÈÚ[™ˆœÝ\Ü\œÈ‹™X\ÛÛŽˆÝ\Ü\ˆÛÛ™šY[˜ÙH\È˜[[ˆÈ	ØÛX‹œÝ\Ü\ÛÛ™šY[˜Ù_HÝ]ÙˆL˜JNÃBˆYˆ

Ø\™Y\‹œ™\ÜÝ\™HÏÈ
HHˆ
Ø\™Y\‹Ú[›\ÜÔ[ˆÏÈ
HH
Ø\™Y\‹œ™\ÜÔ™\ÜÝ\™HÏÈ
HHN
HØ[™Y]\Ëœ\Ú
ÈÚ[™ˆœ™\Ý[È‹™X\ÛÛŽˆX[˜YÙ\šX[™\ÜÝ\™H\È	ÊØ\™Y\‹œ™\ÜÝ\™HÏÈ
KÑš^Y
J_NÈ›Ü›K™\ÜÈØÜ][žH[™HÙX\ÛÛˆ\™Ù]\™HÛˆHYÙ[™K˜JNÃBˆYˆ
ÛX‹˜XØY[^S]™[Hˆ	‰ˆØ\™Y\‹œÙX\ÛÛˆHÈ	‰ˆØ\™Y\‹œÙX\ÛÛˆ	HÈOOH
HØ[™Y]\Ëœ\Ú
ÈÚ[™ˆ˜XØY[^H‹™X\ÛÛŽˆHXØY[^H\È]™[	ØÛX‹˜XØY[^S]™[NÈ\™XÝÜœÈØ[È™]šY]ÈH™^Ý\[ˆH[Ý]]Ø^K˜JNÃBƒBˆÛÛœÝØ[™Y]HHØ[™Y]\Ë™š[™

ÈÚ[™JHOˆXÝ\œ™[ÙX\ÛÛ’][\ËœÛÛYJ
][JHOˆ][KšÚ[™OOHÚ[™
JNÃBˆYˆ
XØ[™Y]JH™]\›ŽÃBˆÛÛœÝ›Y\š[H“ÐT‘ÐQÑS‘WÐ“QT’S•ÖØØ[™Y]KšÚ[™NÃBˆÛÛœÝÜÛœÛÜˆH
ÛX‹˜›Ø\™ÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOH›Y\š[œÜÛœÛÜ”›ÛJHÏÈ
ÛX‹˜›Ø\™ÏÈ×JK™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOHÚZ\œ\œÛÛˆŠNÃBˆÛÛœÝÚÚXÙ\Îˆ›Ø\™YÙ[™PÚÚXÙV×HH›Y\š[˜ÚÚXÙ\Ë›X\

ÈYX™[JHOˆÃBˆÛÛœÝÛÜÝH›Ø\™YÙ[™PÚÚXÙPÛÜÝ
Ø\™Y\‹Y
NÃBˆÛÛœÝÛÜÝ^HÛÜÝÈYOOHÛÜšÚ[™ËXØ\][ˆÈØ[ˆ[[Ý[ˆ	Ù›Ü›X][Û™^JÛÜÝYJ_K˜ˆÛÜÝˆ	Ù›Ü›X][Û™^JÛÜÝYJ_K˜ˆˆŽÃBˆ™]\›ˆÈYX™[]Z[ˆ	ÐQÑS‘WÐÒÒPÑWÑURSÖÚY_IØÛÜÝ^XÛÜÝ›Ý\Îˆ›Ø\™YÙ[™U›Ý\ÊØ\™Y\‹Y
HNÃBˆJNÃBˆÛÛœÝYÙ[™NˆÛX›Ø\™YÙ[™HHÃBˆYˆ	ØÛX‹šYKXYÙ[™KIØØ\™Y\‹œÙX\ÛÛŸKIØØ[™Y]KšÚ[™XBˆÛX’YˆÛX‹šYBˆÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹Bˆ›Ý[™ˆØ\™Y\‹œ›Ý[™BˆÚ[™ˆØ[™Y]KšÚ[™Bˆ]Nˆ›Y\š[]KBˆœšYYŽˆ•H›Ø\™\È]\È\ÜÝYHÈHXÚ\Ú[Û‹ˆÚÛÜÙHH™\ÜÛœÙH[™H™XÛÜ™Y\™XÝÜˆ›Ý\ÈÚ[Ú\HH\ÝY\ÝY[ˆ‹Bˆ™X\ÛÛŽˆØ[™Y]Kœ™X\ÛÛ‹BˆÜÛœÛÜ“˜[YNˆÜÛœÛÜË›˜[YHÏÈ›Ø\™ÚZ\ˆ‹BˆÜÛœÛÜ”›ÛNˆÜÛœÛÜËœ›ÛHÏÈ›Y\š[œÜÛœÛÜ”›ÛKBˆÚÚXÙ\ËBˆÝ]\Îˆ“Ü[ˆ‹BˆNÃBˆÛX‹˜›Ø\™YÙ[™HHË‹‹˜ÛX‹˜›Ø\™YÙ[™KYÙ[™WKœÛXÙJM
NÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆYÙ[™KšY]Nˆ›Ø\™YY][™È‹XY[™Nˆ	ØYÙ[™KœÜÛœÛÜ“˜[Y_HØ[ÈH›Ø\™YY][™Ø›ÙNˆ	ØYÙ[™K]_Nˆ	ØYÙ[™Kœ™X\ÛÛŸX\Nˆ˜ÛXˆˆJNÃBˆØ\™Y\‹›™]ÜÈHØ\™Y\‹›™]ÜËœÛXÙJŽ
NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]Ý\œ™[›Ø\™YÙ[™JØ\™Y\ŽˆØ\™Y\ŠHÃBˆ™]\›ˆ
Ù]ÛXŠØ\™Y\ŠK˜›Ø\™YÙ[™HÏÈ×JK™š[\Š
][JHOˆ][KœÙX\ÛÛˆOOHØ\™Y\‹œÙX\ÛÛŠNÃBŸCBƒB™^Ü[˜Ý[Ûˆ™\ÛÛ™P›Ø\™YÙ[™JØ\™Y\ŽˆØ\™Y\‹YÙ[™RYˆÝš[™ËÚÚXÙRYˆ›Ø\™YÙ[™PÚÚXÙRY
HÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝYÙ[™HH
ÛX‹˜›Ø\™YÙ[™HÏÈ×JK™š[™

][JHOˆ][KšYOOHYÙ[™RY	‰ˆ][K˜ÛX’YOOHÛX‹šY	‰ˆ][KœÝ]\ÈOOH“Ü[ˆŠNÃBˆÛÛœÝÚÚXÙHHYÙ[™OË˜ÚÚXÙ\Ë™š[™

][JHOˆ][KšYOOHÚÚXÙRY
NÃBˆYˆ
XYÙ[™HXÚÚXÙHXYÙ[™K˜ÚÚXÙ\ËœÛÛYJ
][JHOˆ][KšYOOHÚÚXÙRY
JH™]\›ˆØ\™Y\ŽÃBˆYˆ
\Ð›Ø\™YÙ[™Q^[œÙJÚÚXÙRY
H	‰ˆÚÚXÙK˜ÛÜÝˆÛX‹˜˜[[˜ÙJH™]\›ˆØ\™Y\ŽÃBƒBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ™^ÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ™^YÙ[™HH™^ÛX‹˜›Ø\™YÙ[™HK™š[™

][JHOˆ][KšYOOHYÙ[™RY
HNÃBˆÛÛœÝ™^ÚÚXÙHH™^YÙ[™K˜ÚÚXÙ\Ë™š[™

][JHOˆ][KšYOOHÚÚXÙRY
HNÃBˆÛÛœÝš\œÝX[HH™^œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOH™^ÛX‹šY	‰ˆ^Y\‹˜YÙHHMŠNÃBˆ]™\ÛÛ][ÛˆH•H›Ø\™™XÛÜ™ÈHXÚ\Ú[Û‹ˆŽÃBˆYˆ
ÚÚXÙRYOOH˜Ø\ÚXÛÛ›ÛÈŠHÃBˆÛÛœÝ™\Ù\™HHX]›Z[Š™^ÛX‹˜[œÙ™\YÙ]X]›X^
LÌX]œ›Ý[™
™^ÛX‹˜[œÙ™\YÙ]
ˆŒJJJNÃBˆ™^ÛX‹˜[œÙ™\YÙ]OH™\Ù\™NÃBˆ™^ÛX‹˜˜[[˜ÙH
ÏH™\Ù\™NÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ›Ø\™YY][™È‹X™[ˆ•˜[œÙ™\ˆ™\Ù\™H[Ý™YÈØ\Ú‹[[Ý[ˆ™\Ù\™HJNÃBˆ™\ÛÛ][ÛˆH	Ù›Ü›X][Û™^J™\Ù\™KYJ_H[Ý™Yœ›ÛHH˜[œÙ™\ˆYÙ][ÈØ\Ú™\Ù\™\Ë˜ÃBˆH[ÙHYˆ
ÚÚXÙRYOOHÛÜšÚ[™ËXØ\][ŠHÃBˆ™^ÛX‹˜˜[[˜ÙH
ÏHÚÚXÙK˜ÛÜÝÃBˆ™^ÛX‹™X
ÏHÚÚXÙK˜ÛÜÝÃBˆ™^ÛX‹˜[œÙ™\YÙ]
ÏHX]œ›Ý[™
ÚÚXÙK˜ÛÜÝ
ˆŒÍJNÃBˆ™^ÛX‹˜›Ø\™\ÝHX]›X^
™^ÛX‹˜›Ø\™\ÝHÊNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ›Ø\™YY][™È‹X™[ˆ•ÛÜšÚ[™ËXØ\][Ø[ˆ‹[[Ý[ˆÚÚXÙK˜ÛÜÝJNÃBˆ™\ÛÛ][ÛˆH	Ù›Ü›X][Û™^JÚÚXÙK˜ÛÜÝYJ_H™XÙZ]™Y\ÈÛÜšÚ[™ÈØ\][ÈHØ[YH[[Ý[\ÈYYÈÛXˆX˜ÃBˆH[ÙHYˆ
ÚÚXÙRYOOHœÝ\Ü\‹Y›Ü[HŠHÃBˆ™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠL™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
ÈJNÃBˆÚ[™ÙTÝ\Ü\\›Ý˜[
™^ÛX‹›ÝÛ™\œÚ\‹‹JNÃBˆ™^ÛX‹˜›Ø\™\ÝHX]›Z[ŠL™^ÛX‹˜›Ø\™\Ý
ÈJNÃBˆ™\ÛÛ][ÛˆH”Ý\Ü\ˆÛÛ™šY[˜ÙHš\Ù\ÈY\ˆH›Ø\™X\œÈÛÛ˜Ù\›œÈ\™XÝKˆŽÃBˆH[ÙHYˆ
ÚÚXÙRYOOH˜ÛÛ[][š]KY^HŠHÃBˆ™^ÛX‹˜˜[[˜ÙHOHÚÚXÙK˜ÛÜÝÃBˆ™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠL™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
ÈJNÃBˆÚ[™ÙTÝ\Ü\\›Ý˜[
™^ÛX‹›ÝÛ™\œÚ\‹ËÈ™˜[Z[Y\È‹[™\‹L\È—JNÃBˆ™^ÛX‹˜›Ø\™\ÝHX]›Z[ŠL™^ÛX‹˜›Ø\™\Ý
ÈJNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ›Ø\™YY][™È‹X™[ˆÛÛ[][š]HÜ[ˆ^H‹[[Ý[ˆXÚÚXÙK˜ÛÜÝJNÃBˆ™\ÛÛ][ÛˆHHÛXˆ[™ÈHÛÛ[][š]HÜ[ˆ^H›Üˆ	Ù›Ü›X][Û™^JÚÚXÙK˜ÛÜÝYJ_NÈÝ\Ü\ˆÛÛ™šY[˜ÙHš\Ù\Ë˜ÃBˆH[ÙHYˆ
ÚÚXÙRYOOH˜Ø\Z[œËXÛÝ[˜Ú[ŠHÃBˆ™^ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›X^

™^ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠHHM
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆš\œÝX[JHÈ^Y\‹›[Ü˜[HHX]›Z[ŠL^Y\‹›[Ü˜[H
ÈÊNÈ^Y\‹›X[˜YÙ\”˜\ÜHX]›Z[ŠL
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
H
ÈŠNÈCBˆÛÛœÝØ\Z[ˆH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH™^ÛX‹˜Ø\Z[’Y
NÃBˆYˆ
Ø\Z[ŠHØ\Z[‹›X[˜YÙ\”˜\ÜHX]›Z[ŠL
Ø\Z[‹›X[˜YÙ\”˜\ÜÏÈN
H
ÈÊNÃBˆ™\ÛÛ][ÛˆH•HØ\Z[‰ÜÈÛÝ[˜Ú[ÝÙ\œÈ[œÚ[Ûˆ[™™\ÝÜ™\È\ÝXÜ›ÜÜÈHš\œÝX[KˆŽÃBˆH[ÙHYˆ
ÚÚXÙRYOOH›X[˜YÙ\‹\Ý[™\™ÈŠHÃBˆ™^ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆHX]›X^

™^ÛX‹™™\ÜÚ[™Ô›ÛÛU[œÚ[ÛˆÏÈLŠHHJNÃBˆ™^XÝXØ[˜[Z[X\š]HHX]›Z[ŠL
™^XÝXØ[˜[Z[X\š]HÏÈMJH
È
NÃBˆ]Y[Ü™Y^Y\œÈHÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆš\œÝX[JHÃBˆÛÛœÝÝ\œ™[›Ù™\ÜÚ[Û˜[\ÛHH^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHÏÈ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY^Y\‹œ\œÛÛ˜[]JNÃBˆÛÛœÝ[\›Ý™[Y[HÝ\œ™[›Ù™\ÜÚ[Û˜[\ÛHMHÈÈˆÝ\œ™[›Ù™\ÜÚ[Û˜[\ÛHÌÈHˆÃBˆYˆ
[\›Ý™[Y[ˆ
HÃBˆ^Y\‹œ›Ù™\ÜÚ[Û˜[\ÛHHX]›Z[ŠNKÝ\œ™[›Ù™\ÜÚ[Û˜[\ÛH
È[\›Ý™[Y[
NÃBˆY[Ü™Y^Y\œÈ
ÏHNÃBˆCBˆ^Y\‹›X[˜YÙ\”˜\ÜHX]›X^

^Y\‹›X[˜YÙ\”˜\ÜÏÈN
HHŠNÃBˆCBˆ™\ÛÛ][ÛˆH	ÛY[Ü™Y^Y\œßH^Y\‰ÛY[Ü™Y^Y\œÈOOHHÈˆ™XÙZ]™\ÈˆˆœÈ™XÙZ]™HŸH\™Ù]Y›Ù™\ÜÚ[Û˜[Y[Üš[™ËˆXÝXØ[˜[Z[X\š]H[\›Ý™\ÎÈ˜\Ü\ÈÚ[H^XÝ][ÛœÈ™\Ù]˜ÃBˆH[ÙHYˆ
ÚÚXÙRYOOHœX›XËX˜XÚÚ[™ÈŠHÃBˆ™^ÛX‹˜›Ø\™\ÝHX]›Z[ŠL™^ÛX‹˜›Ø\™\Ý
È
NÃBˆ™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠL™^ÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
ÈŠNÃBˆÚ[™ÙTÝ\Ü\\›Ý˜[
™^ÛX‹›X[˜YÙ\ˆ‹KJNÃBˆ™^œ™\ÜÔ™\ÜÝ\™HHX]›X^

™^œ™\ÜÔ™\ÜÝ\™HÏÈLŠHHJNÃBˆ™^œ™\ÜÝ\™HHX]›X^

™^œ™\ÜÝ\™HÏÈN
HH
NÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆš\œÝX[JHÈ^Y\‹›[Ü˜[HHX]›Z[ŠL^Y\‹›[Ü˜[H
ÈŠNÈ^Y\‹›X[˜YÙ\”˜\ÜHX]›Z[ŠL
^Y\‹›X[˜YÙ\”˜\ÜÏÈN
H
ÈÊNÈCBˆ™\ÛÛ][ÛˆH•HX›XÈÝ][Y[ÝXYY\ÈHX[˜YÙ\‹^Y\œÈ[™Ý\Ü\œËˆŽÃBˆH[ÙHYˆ
ÚÚXÙRYOOHXÝXØ[\™]šY]ÈŠHÃBˆ™^XÝXØ[˜[Z[X\š]HHX]›Z[ŠL
™^XÝXØ[˜[Z[X\š]HÏÈMJH
ÈÊNÃBˆ™^œ™\ÜÝ\™HHX]›Z[ŠL
™^œ™\ÜÝ\™HÏÈN
H
ÈŠNÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆš\œÝX[JH^Y\‹›[Ü˜[HHX]›X^
^Y\‹›[Ü˜[HHŠNÃBˆ™\ÛÛ][ÛˆH•HÜÜ[™È\\Y[Ý\ÈHXÝXØ[™]šY]ÎÈ˜[Z[X\š]H[\›Ý™\È\ÈHÜ]XYXØÙ\ÈHÚÜ]\›HÚ[[™ÙKˆŽÃBˆH[ÙHYˆ
ÚÚXÙRYOOH˜XØY[^KY^[œÚ[ÛˆŠHÃBˆYˆ
™^ÛX‹˜XØY[^S]™[HŒ
H™]\›ˆØ\™Y\ŽÃBˆ™^ÛX‹˜XØY[^S]™[
ÏHNÃBˆ™^ÛX‹˜˜[[˜ÙHOHÚÚXÙK˜ÛÜÝÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ›Ø\™YY][™È‹X™[ˆ›Ø\™X\›Ý™YXØY[^H^[œÚ[Ûˆ‹[[Ý[ˆXÚÚXÙK˜ÛÜÝJNÃBˆ™\ÛÛ][ÛˆHXØY[^H›Ýš\Ú[Ûˆš\Ù\ÈÈ]™[	Û™^ÛX‹˜XØY[^S]™[K˜ÃBˆH[ÙHYˆ
ÚÚXÙRYOOH˜ÛØXÚZ[™\ÝY[ŠHÃBˆYˆ
™^ÛX‹˜Z[š[™Ó]™[HŒ
H™]\›ˆØ\™Y\ŽÃBˆ™^ÛX‹˜Z[š[™Ó]™[
ÏHNÃBˆ™^ÛX‹˜˜[[˜ÙHOHÚÚXÙK˜ÛÜÝÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ›Ø\™YY][™È‹X™[ˆ›Ø\™X\›Ý™YÛØXÚ[™È[™\ÝY[‹[[Ý[ˆXÚÚXÙK˜ÛÜÝJNÃBˆ™\ÛÛ][ÛˆH˜Z[š[™È[™ÛØXÚ[™È›Ýš\Ú[Ûˆš\Ù\ÈÈ]™[	Û™^ÛX‹˜Z[š[™Ó]™[K˜ÃBˆCBƒBˆÛÛœÝ›Ý\Ñ›ÜˆH™^ÚÚXÙK›Ý\Ë™š[\Š
›ÝJHOˆ›ÝK›ÝHOOH‘›ÜˆŠK›[™ÝÃBˆÛÛœÝ›Ý\ÐYØZ[œÝH™^ÚÚXÙK›Ý\Ë›[™ÝH›Ý\Ñ›ÜŽÃBˆÛÛœÝ›Ø\™˜XÚÙYH›Ý\Ñ›Üˆˆ›Ý\ÐYØZ[œÝ
›Ý\Ñ›ÜˆOOH›Ý\ÐYØZ[œÝ	‰ˆ™^ÚÚXÙK›Ý\Ë™š[™

›ÝJHOˆ›ÝKœ›ÛHOOHÚZ\œ\œÛÛˆŠOË›ÝHOOH‘›ÜˆŠNÃBˆ™^ÛX‹˜›Ø\™\ÝHX]›X^
X]›Z[ŠL™^ÛX‹˜›Ø\™\Ý
È
›Ø\™˜XÚÙYÈˆˆLŠJJNÃBˆ™^YÙ[™KœÝ]\ÈH”™\ÛÛ™YŽÃBˆ™^YÙ[™KœÙ[XÝYÚÚXÙHHÚÚXÙRYÃBˆ™^YÙ[™Kœ™\ÛÛ][ÛˆH™\ÛÛ][ÛŽÃBˆ™^YÙ[™Kœ™\ÛÛ™Y›Ý[™H™^œ›Ý[™ÃBˆ™^›™]ÜË[œÚY
ÈYˆ	ØYÙ[™RYK\™\ÛÛ™Y]Nˆ›Ø\™YY][™È‹XY[™Nˆ	Û™^YÙ[™K]_H0­ÈXÚ\Ú[Ûˆ™XÛÜ™Y›ÙNˆ	Û™^ÚÚXÙK›X™[Nˆ	Ü™\ÛÛ][ÛŸH\™XÝÜˆ›ÝNˆ	Ý›Ý\Ñ›ÜŸH›Ü‹	Ý›Ý\ÐYØZ[œÝHYØZ[œÝ˜\Nˆ˜ÛXˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÛX”›Ú™XÝ›ÙÜ™\ÜÊ›Ú™XÝˆÛX”›Ú™XÝ
HÃBˆÛÛœÝÜ[ˆH›Ú™XÝ\™Ù]H›Ú™XÝ˜˜\Ù[[™NÃBˆYˆ
Ü[ˆH
H™]\›ˆ›Ú™XÝ˜Ý\œ™[H›Ú™XÝ\™Ù]ÈLˆÃBˆ™]\›ˆX]›X^
X]›Z[ŠLX]œ›Ý[™


›Ú™XÝ˜Ý\œ™[H›Ú™XÝ˜˜\Ù[[™JHÈÜ[ŠH
ˆL
JJNÃBŸCBƒB™^Ü[˜Ý[Ûˆ›ÜÜÙPÛX”›Ú™XÝ
Ø\™Y\ŽˆØ\™Y\‹Ú[™ˆÛX”›Ú™XÝÚ[™\˜][ÛŽˆ[X™\ŠHÃBˆYˆ
VÌËWKš[˜ÛY\Ê\˜][ÛŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ›Y\š[HÓP—Ô“Ò‘PÕÐ“QT’S•Ë™š[™

][JHOˆ][KšYOOHÚ[™
NÃBˆÛÛœÝÝ\œ™[ÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆYˆ
X›Y\š[Ý\œ™[ÛX‹œ›Ú™XÝËœÝ]\ÈOOHXÝ]™HŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÙYZÛUØYÙ\ÈHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHÝ\œ™[ÛX‹šY
Kœ™YXÙJ
Ý[^Y\ŠHOˆÝ[
È^Y\‹ØYÙK
CBˆ
ÈÙYZÛSX[˜YÙ[Y[^\›Û
Ø\™Y\‹Ý\œ™[ÛXŠNÃBˆÛÛœÝ˜\Ù[[™HHÚ[™OOH›XYÝYHˆÈBˆˆÚ[™OOH˜XØY[^HˆÈÝ\œ™[ÛX‹˜XØY[^S]™[BˆˆÚ[™OOHœÝY][HˆÈÝ\œ™[ÛX‹œÝY][K˜Ø\XÚ]CBˆˆÝ\œ™[ÛX‹˜˜[[˜ÙNÃBˆÛÛœÝ\™Ù]HÚ[™OOH›XYÝYHˆÈX]›X^
KX]˜ÙZ[
\˜][Ûˆ
ˆŠJCBˆˆÚ[™OOH˜XØY[^HˆÈX]›Z[ŠŒ˜\Ù[[™H
ÈX]›X^
KX]˜ÙZ[
\˜][ÛˆÈÊJJCBˆˆÚ[™OOHœÝY][HˆÈ˜\Ù[[™H
ÈX]›X^
—ÍLX]œ›Ý[™
˜\Ù[[™H
ˆŒLŠJCBˆˆ˜\Ù[[™H
ÈX]›X^
ÍLÌX]œ›Ý[™
ÙYZÛUØYÙ\È
ˆLˆ
ˆ\˜][Ûˆ
ˆŒ
JNÃBˆYˆ
\™Ù]H˜\Ù[[™JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝY]šXÓX™[HÚ[™OOH›XYÝYHˆÈYY]HÜ	ØÝ\œ™[ÛX‹\™Ù]ÜÚ][ÛŸH\™Ù]BˆˆÚ[™OOH˜XØY[^HˆÈXØY[^H]™[ƒBˆˆÚ[™OOHœÝY][HˆÈ”ÝY][HØ\XÚ]HƒBˆˆÛXˆ˜[[˜ÙHŽÃBˆÛÛœÝ[š]HÚ[™OOH›XYÝYHˆÈ\™Ù]š[š\Ú\ÈƒBˆˆÚ[™OOH˜XØY[^HˆÈ˜XØY[^H]™[ÈƒBˆˆÚ[™OOHœÝY][HˆÈ˜Y][Û˜[ÙX]ÈƒBˆˆ˜Ø\ÚÜ›ÝÝŽÃBˆÛÛœÝœšYYˆHÚ[™OOH›XYÝYHˆÈš[š\Ú[ˆHÜ	ØÝ\œ™[ÛX‹\™Ù]ÜÚ][ÛŸH[ˆ]X\Ý	Ý\™Ù]HÙˆH™^	Ù\˜][ÛŸHÙX\ÛÛœË˜BˆˆÚ[™OOH˜XØY[^HˆÈ˜Z\ÙHHXØY[^Hœ›ÛH]™[	Ø˜\Ù[[™_HÈ]™[	Ý\™Ù]HÚ][ˆ	Ù\˜][ÛŸHÙX\ÛÛœË˜BˆˆÚ[™OOHœÝY][HˆÈ^[™HÝY][Hœ›ÛH	Ø˜\Ù[[™KÓØØ[TÝš[™Ê™[‹QÐˆŠ_HÈ	Ý\™Ù]ÓØØ[TÝš[™Ê™[‹QÐˆŠ_HÙX]ÈÚ][ˆ	Ù\˜][ÛŸHÙX\ÛÛœË˜BˆˆÜ›ÝÈHÛXˆ˜[[˜ÙHžH	Ù›Ü›X][Û™^J\™Ù]H˜\Ù[[™KYJ_HÚ][ˆ	Ù\˜][ÛŸHÙX\ÛÛœË˜ÃBˆÛÛœÝ›Ý\Îˆ›Ø\™›Ú™XÝ›ÝV×HH
Ý\œ™[ÛX‹˜›Ø\™ÏÈ×JK›X\

\œÛÛŠHOˆÃBˆÛÛœÝ[YÛ›Y[H“Ò‘PÕÔ“ÓWÐSQÓ“QS•ÚÚ[™VÜ\œÛÛ‹œ›ÛWHÏÈÃBˆÛÛœÝØÛÜ™HHX]›X^
X]›Z[ŠLX]œ›Ý[™
H
È
Ý\œ™[ÛX‹˜›Ø\™\ÝHL
H
ˆˆ
È
\œÛÛ‹˜Xš[]HHL
H
ˆŒˆ
È[YÛ›Y[
JJNÃBˆ™]\›ˆÈY[X™\’Yˆ\œÛÛ‹šY˜[YNˆ\œÛÛ‹›˜[YK›ÛNˆ\œÛÛ‹œ›ÛKØÛÜ™K›ÝNˆØÛÜ™HHLÈ‘›ÜˆˆˆYØZ[œÝˆNÃBˆJNÃBˆÛÛœÝ›Ü•›Ý\ÈH›Ý\Ë™š[\Š
›ÝJHOˆ›ÝK›ÝHOOH‘›ÜˆŠK›[™ÝÃBˆÛÛœÝYØZ[œÝ›Ý\ÈH›Ý\Ë›[™ÝH›Ü•›Ý\ÎÃBˆÛÛœÝÚZ\•›ÝHH›Ý\Ë™š[™

›ÝJHOˆ›ÝKœ›ÛHOOHÚZ\œ\œÛÛˆŠNÃBˆÛÛœÝ\›Ý™YH›Ü•›Ý\ÈˆYØZ[œÝ›Ý\È
›Ü•›Ý\ÈOOHYØZ[œÝ›Ý\È	‰ˆÚZ\•›ÝOË›ÝHOOH‘›ÜˆŠNÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
ÛX‹œ›Ú™XÝ
HÛX‹œ›Ú™XÝ\ÝÜžHHØÛX‹œ›Ú™XÝ‹‹ŠÛX‹œ›Ú™XÝ\ÝÜžHÏÈ×JWKœÛXÙJŒ
NÃBˆÛÛœÝ›Ú™XÝˆÛX”›Ú™XÝHÃBˆYˆ	ØÛX‹šYK\›Ú™XÝIØØ\™Y\‹œÙX\ÛÛŸKIØØ\™Y\‹œ›Ý[™KIÊÛX‹œ›Ú™XÝ\ÝÜžHÏÈ×JK›[™Ý
È_XBˆÚ[™Bˆ]Nˆ›Y\š[]KBˆœšYY‹BˆY]šXÓX™[Bˆ[š]BˆÝ\ÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹Bˆ\˜][Û‹BˆÙX\ÛÛœÔ™]šY]ÙYˆBˆÙX\ÛÛœÔ™[XZ[š[™Îˆ\˜][Û‹Bˆ˜\Ù[[™KBˆ\™Ù]BˆÝ\œ™[ˆ˜\Ù[[™KBˆ‹‹ŠÚ[™OOH›XYÝYHˆÈÈ\™Ù]ÜÚ][ÛŽˆÛX‹\™Ù]ÜÚ][ÛˆHˆßJKBˆÝ]\Îˆ\›Ý™YÈXÝ]™Hˆˆ”™Z™XÝY‹Bˆ›Ý\ËBˆNÃBˆÛX‹œ›Ú™XÝH›Ú™XÝÃBˆYˆ
\›Ý™Y
HÛX‹˜›Ø\™\ÝHX]›Z[ŠLÛX‹˜›Ø\™\Ý
ÈŠNÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆÛX‹\›Ú™XÝ]›ÝKIÜ›Ú™XÝšYXBˆ]Nˆ•Ù^H‹BˆXY[™Nˆ\›Ý™YÈ›Ø\™\›Ý™\È	Ü›Ú™XÝ]KÓÝÙ\Ø\ÙJ
_Xˆ›Ø\™™Z™XÝÈ	Ü›Ú™XÝ]KÓÝÙ\Ø\ÙJ
_XBˆ›ÙNˆ	Ù›Ü•›Ý\ßH›Üˆ0­È	ØYØZ[œÝ›Ý\ßHYØZ[œÝˆ	Ü›Ú™XÝ˜œšYYŸXBˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[Ûˆ™]šY]ÐÛX”›Ú™XÝ
Ø\™Y\ŽˆØ\™Y\‹š[˜[ÜÚ][ÛŽˆ[X™\‹š[š\ÚYÙX\ÛÛŽˆ[X™\ŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ›Ú™XÝHÛX‹œ›Ú™XÝÃBˆYˆ
\›Ú™XÝ›Ú™XÝœÝ]\ÈOOHXÝ]™HŠH™]\›ŽÃBˆÛÛœÝÝ\œ™[H›Ú™XÝšÚ[™OOH›XYÝYHƒBˆÈ›Ú™XÝ˜Ý\œ™[
È
š[˜[ÜÚ][ÛˆH
›Ú™XÝ\™Ù]ÜÚ][ÛˆÏÈÛX‹\™Ù]ÜÚ][ÛŠHÈHˆ
CBˆˆ›Ú™XÝšÚ[™OOH˜XØY[^HƒBˆÈÛX‹˜XØY[^S]™[Bˆˆ›Ú™XÝšÚ[™OOHœÝY][HƒBˆÈÛX‹œÝY][K˜Ø\XÚ]CBˆˆÛX‹˜˜[[˜ÙNÃBˆÛÛœÝÙX\ÛÛœÔ™]šY]ÙYH›Ú™XÝœÙX\ÛÛœÔ™]šY]ÙY
ÈNÃBˆÛÛœÝÙX\ÛÛœÔ™[XZ[š[™ÈHX]›X^
›Ú™XÝ™\˜][ÛˆHÙX\ÛÛœÔ™]šY]ÙY
NÃBˆÛÛœÝÛÛ\]YHÝ\œ™[H›Ú™XÝ\™Ù]ÃBˆÛÛœÝZ\ÜÙYHXÛÛ\]Y	‰ˆÙX\ÛÛœÔ™[XZ[š[™ÈOOHÃBˆÛÛœÝÝ]\ÎˆÛX”›Ú™XÝÝ]\ÈHÛÛ\]YÈÛÛ\]YˆˆZ\ÜÙYÈ“Z\ÜÙYˆˆXÝ]™HŽÃBˆÛX‹œ›Ú™XÝHÈ‹‹œ›Ú™XÝÝ\œ™[ÙX\ÛÛœÔ™]šY]ÙYÙX\ÛÛœÔ™[XZ[š[™ËÝ]\ÈNÃBˆÛÛœÝ›ÙÜ™\ÜÓX™[H›Ú™XÝšÚ[™OOH›XYÝYHƒBˆÈ	ØÝ\œ™[HÙˆ	Ü›Ú™XÝ\™Ù]H\™Ù]š[š\Ú\ØBˆˆ›Ú™XÝšÚ[™OOH˜XØY[^HƒBˆÈXØY[^H]™[	ØÝ\œ™[HÙˆ	Ü›Ú™XÝ\™Ù]XBˆˆ›Ú™XÝšÚ[™OOHœÝY][HƒBˆÈ	ØÝ\œ™[ÓØØ[TÝš[™Ê™[‹QÐˆŠ_HÙˆ	Ü›Ú™XÝ\™Ù]ÓØØ[TÝš[™Ê™[‹QÐˆŠ_HÙX]ØBˆˆ	Ù›Ü›X][Û™^JÝ\œ™[YJ_HÙˆ	Ù›Ü›X][Û™^J›Ú™XÝ\™Ù]YJ_XÃBˆYˆ
ÛÛ\]Y
HÃBˆÛX‹˜›Ø\™\ÝHX]›Z[ŠLÛX‹˜›Ø\™\Ý
ÈŠNÃBˆØ\™Y\‹œ™\ÜÝ\™HHX]›X^

Ø\™Y\‹œ™\ÜÝ\™HÏÈN
HHJNÃBˆH[ÙHYˆ
Z\ÜÙY
HÃBˆÛX‹˜›Ø\™\ÝHX]›X^
ÛX‹˜›Ø\™\ÝHÊNÃBˆØ\™Y\‹œ™\ÜÝ\™HHX]›Z[ŠL
Ø\™Y\‹œ™\ÜÝ\™HÏÈN
H
ÈŠNÃBˆCBˆÛÛœÝXY[™HHÛÛ\]YÈ	Ü›Ú™XÝ]_H[]™\™Y]	ØÛX‹›˜[Y_XBˆˆZ\ÜÙYÈ	ØÛX‹›˜[Y_H˜[ÚÜÙˆH	Ü›Ú™XÝ]KÓÝÙ\Ø\ÙJ
_H[˜Bˆˆ	Ü›Ú™XÝ]_H™]šY]ÙY0­È	ØÛX‹›˜[Y_XÃBˆÛÛœÝÝ]ÛÛYHHÛÛ\]YÈ•H›Ø\™™XÛÜ™ÈH[ˆ\ÈXÚY]™YˆƒBˆˆZ\ÜÙYÈ•HXY[™H\È\ÜÙYÈH›Ø\™™XÛÜ™ÈH[ˆ\ÈZ\ÜÙYˆƒBˆˆ	ÜÙX\ÛÛœÔ™[XZ[š[™ßHÙX\ÛÛ‰ÜÙX\ÛÛœÔ™[XZ[š[™ÈOOHHÈˆˆˆœÈŸH™[XZ[‹˜ÃBˆØ\™Y\‹›™]ÜË[œÚY
ÈYˆÛX‹\›Ú™XÝ\™]šY]ËIÜ›Ú™XÝšYKIÙš[š\ÚYÙX\ÛÛŸX]NˆŒH[‹XY[™K›ÙNˆ	Ü›ÙÜ™\ÜÓX™[Kˆ	ÛÝ]ÛÛY_X\Nˆ˜ÛXˆˆJNÃBˆØ\™Y\‹›™]ÜÈHØ\™Y\‹›™]ÜËœÛXÙJŽ
NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÛX”™\ÜÛœÚXš[]JØ\™Y\ŽˆØ\™Y\‹\™XNˆ™\ÜÛœÚXš[]P\™XKÝY™’YˆÝš[™È[
HÃBˆÛÛœÝYš[š][ÛˆHÓP—Ô‘TÔÓ”ÒP’SUWÑQ’S’USÓ”Ë™š[™

][JHOˆ][KšYOOH\™XJNÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ\œÛÛˆHÝY™’YÈ™\ÜÛœÚXš[]T[ÜJÛXŠK™š[™

Y[X™\ŠHOˆY[X™\‹šYOOHÝY™’Y	‰ˆYš[š][ÛËœ›Û\Ëš[˜ÛY\ÊY[X™\‹œ›ÛJJHˆ[ÃBˆYˆ
YYš[š][Ûˆ
ÝY™’Y	‰ˆ\\œÛÛŠJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ™^ÛXˆHÙ]ÛXŠ™^
NÃBˆ[œÝ\™PÛX”™\ÜÛœÚXš[]Y\Ê™^ÛXŠNÃBˆ™^ÛX‹œ™\ÜÛœÚXš[]Y\ÈVØ\™XWHH\œÛÛËšYÏÈ[ÃBˆ™^›™]ÜË[œÚY
ÈYˆ™\ÜÛœÚXš[]KIØ\™X_KIØØ\™Y\‹œÙX\ÛÛŸKIØØ\™Y\‹œ›Ý[™KIØØ\™Y\‹›™]ÜË›[™ÝKIÜÝY™’YÏÈ›X[˜YÙ\ˆŸX]Nˆ•Ù^H‹XY[™Nˆ\œÛÛˆÈ	Ü\œÛÛ‹›˜[Y_HZÙ\È™\ÜÛœÚXš[]H›Üˆ	ÙYš[š][Û‹]KÓÝÙ\Ø\ÙJ
_Xˆ	ÙYš[š][Û‹]_H]Y\È™]\›ˆÈHX[˜YÙ\˜›ÙNˆ\œÛÛˆÈ	Ü\œÛÛ‹œ›Û_H0­È	Ü\œÛÛ‹˜Xš[]_HXš[]H0­È	ÙYš[š][Û‹˜œšYYŸK˜ˆHX[˜YÙ\ˆÚ[[™H	ÙYš[š][Û‹˜œšYY‹ÓÝÙ\Ø\ÙJ
_H\™XÝK˜\Nˆ˜ÛXˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ\™TÝY™ŠØ\™Y\ŽˆØ\™Y\‹ÝY™’YˆÝš[™ÊHÃBˆÛÛœÝØ[™Y]HHÙ]ÛÜ›ÝY™žRY
ÝY™’Y
NÃBˆYˆ
XØ[™Y]JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ\ÜÚYÛ›Y[HØš™XÝœ›ÝÝ\Kš\ÓÝÛ”›Ü\K˜Ø[
Ø\™Y\‹œÝY™Ú[™Ù\ÈÏÈßKÝY™’Y
HÈØ\™Y\‹œÝY™Ú[™Ù\ÏË–ÜÝY™’YHˆØ[™Y]K˜ÛX’YÃBˆYˆ
\ÜÚYÛ›Y[OOH[
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ›ÜÝ\ˆH\Ð›Ø\™›ÛJØ[™Y]Kœ›ÛJHÈ
ÛX‹˜›Ø\™ÏÏH×JHˆ
ÛX‹œÝY™ˆÏÏH×JNÃBˆÛÛœÝ™YXÙ\ÜÛÜˆH›ÜÝ\‹™š[™

\œÛÛŠHOˆ\œÛÛ‹œ›ÛHOOHØ[™Y]Kœ›ÛJNÃBˆÛÛœÝÚYÛš[™Ñ™YHHX]›X^
—ÌØ[™Y]KØYÙH
ˆ
NÃBˆYˆ
ÛX‹˜˜[[˜ÙHÚYÛš[™Ñ™YJH™]\›ˆØ\™Y\ŽÃBˆYˆ
™YXÙ\ÜÛÜŠHÃBˆ›ÜÝ\‹œÜXÙJ›ÜÝ\‹š[™^ÙŠ™YXÙ\ÜÛÜŠKJNÃBˆ™^œÝY™Ú[™Ù\ÈVÜ™YXÙ\ÜÛÜ‹šYHH[ÃBˆCBˆÛÛœÝÚYÛ™YˆÝY™“Y[X™\ˆHÈ‹‹˜Ø[™Y]KÛX’YˆÛX‹šYÛX“˜[YNˆÛX‹›˜[YHNÃBˆ›ÜÝ\‹œ\Ú
ÚYÛ™Y
NÃBˆ[œÝ\™PÛX”™\ÜÛœÚXš[]Y\ÊÛXŠNÃBˆ™^œÝY™Ú[™Ù\ÈVØØ[™Y]KšYHHÛX‹šYÃBˆÛX‹˜˜[[˜ÙHOHÚYÛš[™Ñ™YNÃBˆYˆ
Ø[™Y]Kœ›ÛHOOHÚZ\œ\œÛÛˆŠHÛX‹˜›Ø\™\ÝHX]›Z[ŠLÛX‹˜›Ø\™\Ý
ÈX]œ›Ý[™

Ø[™Y]K˜Xš[]HH
™YXÙ\ÜÛÜË˜Xš[]HÏÈL
JH
ˆŒ
JNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆÝY™ˆ\Ú[Y[0­È	ØØ[™Y]K›˜[Y_H0­È	ØØ[™Y]Kœ›Û_X[[Ý[ˆ\ÚYÛš[™Ñ™YHJNÃBˆ™^›™]ÜË[œÚY
ÈYˆÝY™‹Z\™KIØØ[™Y]KšYKIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™X]Nˆ•Ù^H‹XY[™Nˆ	ØØ[™Y]K›˜[Y_H\Ú[Y	ØØ[™Y]Kœ›ÛKÓÝÙ\Ø\ÙJ
_H]	ØÛX‹›˜[Y_X›ÙNˆ	ØØ[™Y]K›˜[Y_H›Ú[œÈœ›ÛH	ØØ[™Y]Kœ™YÚ[ÛŸHÚ]	ØØ[™Y]K™^\šY[˜Ù_HYX\œÈ[ˆ›ÛÝ˜[[™H›ØÝ\ÈÛˆ	ØØ[™Y]K™›ØÝ\ËÓÝÙ\Ø\ÙJ
_K˜\Nˆ˜ÛXˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ™[X\ÙTÝY™ŠØ\™Y\ŽˆØ\™Y\‹ÝY™’YˆÝš[™ÊHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝÛÛXÝ[ÛˆHØÛX‹œÝY™ˆÏÈ×KÛX‹˜›Ø\™ÏÈ×WK™š[™

[ÜJHOˆ[ÜKœÛÛYJ
\œÛÛŠHOˆ\œÛÛ‹šYOOHÝY™’Y
JNÃBˆÛÛœÝY[X™\ˆHÛÛXÝ[ÛË™š[™

\œÛÛŠHOˆ\œÛÛ‹šYOOHÝY™’Y
NÃBˆYˆ
XÛÛXÝ[Ûˆ[Y[X™\ŠH™]\›ˆØ\™Y\ŽÃBˆÛÛXÝ[Û‹œÜXÙJÛÛXÝ[Û‹š[™^ÙŠY[X™\ŠKJNÃBˆ[œÝ\™PÛX”™\ÜÛœÚXš[]Y\ÊÛXŠNÃBˆ™^œÝY™Ú[™Ù\ÈVÜÝY™’YHH[ÃBˆÛÛœÝÙ]™\˜[˜ÙHHX]œ›Ý[™
Y[X™\‹ØYÙH
ˆ
NÃBˆÛX‹˜˜[[˜ÙHOHÙ]™\˜[˜ÙNÃBˆYˆ
\Ð›Ø\™›ÛJY[X™\‹œ›ÛJJHÛX‹˜›Ø\™\ÝHX]›X^
ÛX‹˜›Ø\™\ÝH
Y[X™\‹œ›ÛHOOHÚZ\œ\œÛÛˆˆÈˆŠJNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆÝY™ˆÛÛ˜XÝ[™Y0­È	ÛY[X™\‹›˜[Y_H0­È	ÛY[X™\‹œ›Û_X[[Ý[ˆ\Ù]™\˜[˜ÙHJNÃBˆ™^›™]ÜË[œÚY
ÈYˆÝY™‹\™[X\ÙKIÛY[X™\‹šYKIÛ™^œÙX\ÛÛŸKIÛ™^œ›Ý[™X]Nˆ•Ù^H‹XY[™Nˆ	ÛY[X™\‹›˜[Y_HX]™\È	ØÛX‹›˜[Y_X›ÙNˆ•HÛXˆ™]šY]ÜÈ[YØ]Y™\ÜÛœÚXš[]Y\È[™™X\ÜÚYÛœÈ[HÈ[YÚX›HÝY™ˆÚ\™HÜÜÚX›Kˆ‹\Nˆ˜ÛXˆˆJNÃBˆ™^›™]ÜÈH™^›™]ÜËœÛXÙJŽ
NÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ][˜ÚÚ]ÛÛXÝ[ÛŠØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
™^œ›Ý[™HÙ]ÙX\ÛÛ•ÙYZÐÛÝ[
™^
H™^šÚ]ÛÛXÝ[Û”ÙX\ÛÛˆOOH™^œÙX\ÛÛˆ[™^šÚ]\ÚYÛ”™XYJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ]\›ÛÝ[HØš™XÝ˜[Y\Ê™^šÚ]]\›œÈJK™š[\Š
]\›ŠHOˆ]\›ˆOOH”ÛÛYŠK›[™ÝÃBˆÛÛœÝÚ]˜\šX[ÎˆÚ]˜\šX[×HHÈšÛYH‹˜]Ø^H‹\™—NÃBˆÛÛœÝ]Z[ÈH™^šÚ]\ÚYÛ‘]Z[ÈNÃBˆÛÛœÝ\Ý[˜ÝÜ[ÛœÈH
šY[ˆ˜ÛÛ\ˆˆœÛY]™\ÈˆœÚÜÈˆœÛØÚÜÈŠHOˆ™]ÈÙ]
Ú]˜\šX[Ë›X\

˜\šX[
HOˆšY[OOHœÚÜÈˆšY[OOHœÛØÚÜÈˆÈ]Z[ÖÝ˜\šX[VÙšY[KÓÝÙ\Ø\ÙJ
Hˆ]Z[ÖÝ˜\šX[VÙšY[JJKœÚ^™NÃBˆÛÛœÝ\ÚYÛ•˜\šY]HHÈ˜ÛÛ\ˆ‹œÛY]™\È‹œÚÜÈ‹œÛØÚÜÈ—Kœ™YXÙJ
ØÛÜ™KšY[
HOˆØÛÜ™H
ÈX]›X^
\Ý[˜ÝÜ[ÛœÊšY[\È˜ÛÛ\ˆˆœÛY]™\ÈˆœÚÜÈˆœÛØÚÜÈŠHHJK
NÃBˆÛÛœÝ\X[HX]›Z[ŠKŒH
È\ÚYÛ•˜\šY]H
ˆŒÊNÃBˆÛÛœÝ™]™[YHHX]œ›Ý[™
ÛX‹œ™\]][Ûˆ
ˆ
ML
È]\›ÛÝ[
ˆNL
H
ˆ
ÍH
ÈÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHÈŒ
H
ˆ\X[
NÃBˆÛX‹˜˜[[˜ÙH
ÏH™]™[YNÃBˆ™^šÚ]ÛÛXÝ[Û”ÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆ™^šÚ]\ÚYÛ”™XYHHYNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ‘[™ÙˆÙX\ÛÛˆ‹X™[ˆ“™]ÈÚ]ÛÛXÝ[ÛˆØ[\È‹[[Ý[ˆ™]™[YHJNÃBˆ™^›™]ÜË[œÚY
ÈYˆÚ]ËIÛ™^œÙX\ÛÛŸX]Nˆ‘[™ÙˆÙX\ÛÛˆ‹XY[™Nˆ	ØÛX‹›˜[Y_H][˜Ú™^ÙX\ÛÛ‰ÜÈÚ]ÛÛXÝ[Û˜›ÙNˆH™]ÈÛYK]Ø^H[™\™Ú\ÈÙ[™\˜]H	Ù›Ü›X][Û™^J™]™[YJ_H[ˆ][˜ÚØ[\Ë˜\Nˆ˜ÛXˆˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÝX›Z]Ú]\ÚYÛœÕÐ›Ø\™
Ø\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆYˆ
™^œ›Ý[™HÙ]ÙX\ÛÛ•ÙYZÐÛÝ[
™^
H™^šÚ]ÛÛXÝ[Û”ÙX\ÛÛˆOOH™^œÙX\ÛÛˆ™^šÚ]\ÚYÛ”™XYJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
ÛX‹˜›Ø\™\ÝÌ
H™]\›ˆØ\™Y\ŽÃBˆ™^šÚ]\ÚYÛ”™XYHHYNÃBˆÛÛœÝ™^ÙX\ÛÛ–YX\ˆHŒˆ
È™^œÙX\ÛÛŽÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆÚ]X\›Ý™YIÛ™^œÙX\ÛÛŸXBˆ]Nˆ‘[™ÙˆÙX\ÛÛˆ‹BˆXY[™Nˆ	ØÛX‹›˜[Y_H›Ø\™\›Ý™\ÈH™]ÈÚ]ÛÛXÝ[Û˜Bˆ›ÙNˆH›Ø\™ÚYÛœÈÙ™ˆHÛYK]Ø^H[™\™Ú]\ÚYÛœÈ›ÜˆH	Û™^ÙX\ÛÛ–YX\ŸKÉÔÝš[™Ê™^ÙX\ÛÛ–YX\ˆ
ÈJKœÛXÙJLŠ_HÙX\ÛÛ‹ˆHX[˜YÙ\ˆØ[ˆ›ÝÈ™[X\ÙH[HÈHÛXˆÝ\\œÝÜ™K˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]XØY[^T^Y\œÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆ™]\›ˆØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHŒJKœÛÜ

KŠHOˆK˜YÙHH‹˜YÙH‹œÝ[X[HKœÝ[X[
NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ][Ý]Ø[™Y]\ÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆ™]\›ˆØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ\^Y\‹œ™]\™Y	‰ˆ^Y\‹˜ÛX’YOOH[	‰ˆ^Y\‹˜YÙHN
KœÛÜ

KŠHOˆK˜YÙHH‹˜YÙH‹œÝ[X[HKœÝ[X[
NÃBŸCBƒB™^Ü[˜Ý[Ûˆ]™[ÜØØ[›ÛÝ˜[›ÙÜ˜[[YJØ\™Y\ŽˆØ\™Y\‹YˆØØ[›ÛÝ˜[›ÙÜ˜[[YRY
HÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ›ÙÜ˜[[YHHÐÐSÑ“ÓÕSÔ“ÑÔSSQTË™š[™

[žJHOˆ[žKšYOOHY
NÃBˆÛÛœÝ]™[HÙ]ØØ[›ÛÝ˜[›ÙÜ˜[[YS]™[
ÛX‹Y
NÃBˆYˆ
\›ÙÜ˜[[YH]™[HÊH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÝ[ÛÜÝHÙ]ØØ[›ÛÝ˜[›ÙÜ˜[[YR[™\ÝY[ÛÜÝ
ÛX‹Y™^œÙX\ÛÛŠNÃBˆYˆ
ÛX‹˜˜[[˜ÙHÝ[ÛÜÝ
H™]\›ˆØ\™Y\ŽÃBˆÛX‹›ØØ[]™[ÜY[ÏÏHßNÃBˆÛX‹›ØØ[]™[ÜY[ÚYHH]™[
ÈNÃBˆÛX‹›ØØ[]Ø^\Ñ[™YÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆÛX‹˜˜[[˜ÙHOHÝ[ÛÜÝÃBˆÛX‹˜›Ø\™\ÝHX]›Z[ŠLÛX‹˜›Ø\™\Ý
ÈJNÃBˆÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›Z[ŠLÛX‹œÝ\Ü\ÛÛ™šY[˜ÙH
ÈJNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆ	Ü›ÙÜ˜[[YKœÚÜ˜[Y_H0­È]™[	Û]™[
È_H[™š\œÝ^YX\ˆ[]™\žX[[Ý[ˆ]Ý[ÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÈYˆØØ[\]Ø^KIÛ™^œÙX\ÛÛŸKIÚYKIÛ]™[
È_X]Nˆ•Ù^H‹XY[™Nˆ	ØÛX‹›˜[Y_H^[™Z\ˆØØ[›ÛÝ˜[]Ø^X›ÙNˆ	Ü›ÙÜ˜[[YKœÚÜ˜[Y_H™XXÚ\È]™[	Û]™[
È_KˆHÛXˆ[™\ÝÈ[ˆØØ[]™[ÜY[[™[™ÈH›ÙÜ˜[[YIÜÈš\œÝYX\ˆÙˆ[]™\žK˜\Nˆ˜ÛXˆˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ[™ØØ[›ÛÝ˜[]Ø^\ÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ[›X[ÛÜÝHÙ]ØØ[›ÛÝ˜[]Ø^QY™™XÝÊÛXŠK˜[›X[ÛÜÝÃBˆYˆ
X[›X[ÛÜÝÛX‹›ØØ[]Ø^\Ñ[™YÙX\ÛÛˆOOH™^œÙX\ÛÛˆÛX‹˜˜[[˜ÙH[›X[ÛÜÝ
H™]\›ˆØ\™Y\ŽÃBˆÛX‹˜˜[[˜ÙHOH[›X[ÛÜÝÃBˆÛX‹›ØØ[]Ø^\Ñ[™YÙX\ÛÛˆH™^œÙX\ÛÛŽÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆ“ØØ[›ÛÝ˜[›ÙÜ˜[[YH[]™\žH‹[[Ý[ˆX[›X[ÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÈYˆ]Ø^\Ë\™Y[™YIÛ™^œÙX\ÛÛŸX]Nˆ•Ù^H‹XY[™NˆÛÛ[][š]H›ÛÝ˜[›ÙÜ˜[[Y\È™]\›ˆ‹›ÙNˆ	ØÛX‹›˜[Y_HÛÛ[Z]È	Ù›Ü›X][Û™^J[›X[ÛÜÝ
_HÈ™\Ý\ØØ[[Ý][]™\žH›ÜˆH™\ÝÙˆHÙX\ÛÛ‹˜\Nˆ˜ÛXˆˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆÛÜ›^Y\•Ô^Y\Š^Y\Žˆ›Û“[X›O™]\›•\O\[ÙˆÙ]ÛÜ›^Y\‘]Z[ÏŠNˆ^Y\ˆÃBˆÛÛœÝ\œÛÛ˜[]HH\œÛÛ˜[]Q›Ü”^Y\Š^Y\‹šY
NÃBˆ™]\›ˆÃBˆYˆ^Y\‹šYBˆ˜[YNˆ^Y\‹›˜[YKBˆ˜[YSØØ[U™\œÚ[ÛŽˆKBˆYÙNˆ^Y\‹˜YÙKBˆÜÚ][ÛŽˆ^Y\‹œÜÚ][Û‹BˆÝ™\˜[ˆ^Y\‹›Ý™\˜[BˆÝ[X[ˆ^Y\‹œÝ[X[BˆØYÙNˆ^Y\‹ØYÙKBˆ˜[YNˆ^Y\‹˜[YKBˆÛÛ˜XÝYX\œÎˆ^Y\‹˜ÛÛ˜XÝYX\œËBˆ[Ü˜[Nˆ^Y\‹›[Ü˜[KBˆÛX’Yˆ^Y\‹˜ÛX’YBˆ˜Z[š[™Ñ›ØÝ\Îˆ^Y\‹˜Z[š[™Ñ›ØÝ\ËBˆ˜][Û˜[]Nˆ^Y\‹›˜][Û˜[]KBˆÛÝ[žNˆ^Y\‹˜ÛÝ[žKBˆÜ]XY]™[ˆ^Y\‹œÜ]XY]™[BˆX[˜YÙ\”˜\Üˆ^Y\‹›X[˜YÙ\”˜\ÜBˆ›ÛNˆ^Y\‹œ›ÛKBˆ]SÙš\ˆ^Y\‹™]SÙš\Bˆš\XÙNˆ^Y\‹˜š\XÙKBˆÛX’\ÝÜžNˆ^Y\‹˜ÛX’\ÝÜžKBˆXØY[^R\ÝÜžNˆ^Y\‹˜XØY[^R\ÝÜžKBˆØ\™Y\”Ý]Îˆ^Y\‹˜Ø\™Y\”Ý]ËBˆÙX\ÛÛ”Ý]Îˆ^Y\‹œÙX\ÛÛ”Ý]ËBˆ]šX]\Îˆ^Y\‹˜]šX]\ËBˆ\œÛÛ˜[]KBˆ›Ù™\ÜÚ[Û˜[\ÛNˆ›Ù™\ÜÚ[Û˜[\ÛQ›Ü”^Y\Š^Y\‹šY\œÛÛ˜[]JKBˆXY\œÚ\ˆXY\œÚ\›Ü”^Y\Š^Y\‹šY^Y\‹˜YÙK\œÛÛ˜[]JKBˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ØÛÝ][™Ð\ÜÚYÛ›Y[
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆ™]\›ˆ
Ø\™Y\‹œØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×JK™š[™

\ÜÚYÛ›Y[
HOˆ\ÜÚYÛ›Y[œ^Y\’YOOH^Y\’Y	‰ˆ\ÜÚYÛ›Y[›X[˜YÙ\’YOOHØ\™Y\‹šY	‰ˆ\ÜÚYÛ›Y[˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
HÏÈ[ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ØÛÝ][™Ñ^\Ô™[XZ[š[™ÊØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ\ÜÚYÛ›Y[HÙ]ØÛÝ][™Ð\ÜÚYÛ›Y[
Ø\™Y\‹^Y\’Y
NÃBˆYˆ
X\ÜÚYÛ›Y[
H™]\›ˆÃBˆÛÛœÝÝ\œ™[H™]È]J	ÙÙ]Ø[[™\‘]JØ\™Y\Š_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆÛÛœÝ]˜Z[X›HH™]È]J	Ø\ÜÚYÛ›Y[˜]˜Z[X›Q]_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆ™]\›ˆX]›X^
X]˜ÙZ[

]˜Z[X›HHÝ\œ™[
HÈ—ÍÌ
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ™\ÜH
Ø\™Y\‹œØÛÝ][™Ô™\ÜÈÏÈ×JK™š[™

][JHOˆ][Kœ^Y\’YOOH^Y\’Y	‰ˆ
][K›X[˜YÙ\’YOOHØ\™Y\‹šY][K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
JHÏÈ[ÃBˆ™]\›ˆ™\Ü	‰ˆ
\™\Ü˜]˜Z[X›Q]HÙ]Ø[[™\‘]JØ\™Y\ŠHH™\Ü˜]˜Z[X›Q]JHÈ™\Üˆ[ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\•šX[
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆ™]\›ˆ
Ø\™Y\‹œ^Y\•šX[ÈÏÈ×JK™š[™

šX[
HOˆšX[œ^Y\’YOOH^Y\’Y	‰ˆšX[›X[˜YÙ\’YOOHØ\™Y\‹šY	‰ˆšX[˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
HÏÈ[ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\•šX[^\Ô™[XZ[š[™ÊØ\™Y\ŽˆØ\™Y\‹šX[ˆ^Y\•šX[
HÃBˆYˆ
šX[œÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈŠH™]\›ˆÃBˆÛÛœÝÝ\œ™[H™]È]J	ÙÙ]Ø[[™\‘]JØ\™Y\Š_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆÛÛœÝ]˜Z[X›HH™]È]J	ÝšX[˜]˜Z[X›Q]_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆ™]\›ˆX]›X^
X]˜ÙZ[

]˜Z[X›HHÝ\œ™[
HÈ—ÍÌ
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÝ\^Y\•šX[
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆYˆ
Ø\™Y\‹[™[\ÞYYØ\™Y\‹›ÝÛ™\œÚ\Ø\™Y\ˆÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
HÙ]^Y\•šX[
Ø\™Y\‹^Y\’Y
OËœÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÛÝ\˜ÙHHØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
HÏÈÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆYˆ
\ÛÝ\˜ÙHÛÝ\˜ÙKœ™]\™YÛÝ\˜ÙK˜YÙHHÛÝ\˜ÙK˜YÙHˆŒÛÝ\˜ÙK˜ÛX’YOOH[Ø\™Y\‹œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝšX[^\ÈHÛÝ\˜ÙK˜YÙHNÈÈˆLÃBˆÛÛœÝšX[ÛÜÝHÛÝ\˜ÙK˜YÙHNÈÍLˆ—ÌÃBˆYˆ
ÛX‹˜˜[[˜ÙHšX[ÛÜÝ
H™]\›ˆØ\™Y\ŽÃBˆYˆ
[™^œ^Y\œËœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
JH™^œ^Y\œËœ\Ú
ÛÜ›^Y\•Ô^Y\ŠÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
HJJNÃBˆ™^œ^Y\•šX[ÈÏÏH×NÃBˆÛÛœÝÝ\]HHÙ]Ø[[™\‘]J™^
NÃBˆÛÛœÝ]˜Z[X›Q]HHYØ[[™\‘^\ÊÝ\]KšX[^\ÊNÃBˆÛÛœÝšX[ˆ^Y\•šX[HÃBˆYˆšX[IÛ™^šYKIÜ^Y\’YKIÜÝ\]_XBˆ^Y\’YBˆ^Y\“˜[YNˆÛÝ\˜ÙK›˜[YKBˆYÙNˆÛÝ\˜ÙK˜YÙKBˆX[˜YÙ\’Yˆ™^šYBˆÛX’YˆÛX‹šYBˆÝ\]KBˆ]˜Z[X›Q]KBˆÝ]\Îˆ’[ˆ›ÙÜ™\ÜÈ‹BˆNÃBˆ™^œ^Y\•šX[Ë[œÚY
šX[
NÃBˆ™^œ^Y\•šX[ÈH™^œ^Y\•šX[ËœÛXÙJ
NÃBˆÛX‹˜˜[[˜ÙHOHšX[ÛÜÝÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
Ý\]JKX™[ˆ^Y\ˆšX[0­È	ÜÛÝ\˜ÙK›˜[Y_X[[Ý[ˆ]šX[ÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÃBˆYˆšX[šYBˆ]Nˆ]SX™[
Ý\]JKBˆXY[™Nˆ	ÜÛÝ\˜ÙK›˜[Y_H\œš]™\ÈÛˆšX[Bˆ›ÙNˆ	ÜÛÝ\˜ÙK˜YÙ_K^YX\‹[Û	ÜÛÝ\˜ÙK›˜][Û˜[]HÏÈœ›ÜÜXÝŸH›Ú[œÈ	ØÛX‹›˜[Y_H›ÜˆH	ÝšX[^\ßKY^H\ÜÙ\ÜÛY[ˆÛØXÚ\È[™ØÛÝ]ÈÚ[š[H[ˆXš[]KÝ[X[[™˜[X][Ûˆ™\ÜÛˆ	Ù]SX™[
]˜Z[X›Q]J_K˜Bˆ\Nˆ˜ÛXˆ‹Bˆ[˜›ÞØ]YÛÜžNˆ”ØÛÝ][™È‹Bˆ[˜›Þ›Ý]Nˆ˜[œÙ™\œÈ‹Bˆ™[]Y^Y\’YÎˆÜ^Y\’YKBˆ™[]YÛX’YÎˆØÛX‹šYKBˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆÛÛ\]QYTØÛÝ][™Ð\ÜÚYÛ›Y[ÊØ\™Y\ŽˆØ\™Y\‹›ÝYÚ]NˆÝš[™ÊHÃBˆÛÛœÝ[™[™ÈHØ\™Y\‹œØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×NÃBˆÛÛœÝÛÛ\]YˆØÛÝ][™Ð\ÜÚYÛ›Y[×HH×NÃBˆ›Üˆ
][™^H[™[™Ë›[™ÝHNÈ[™^HÈ[™^OHJHÃBˆÛÛœÝ\ÜÚYÛ›Y[H[™[™ÖÚ[™^NÃBˆYˆ
\ÜÚYÛ›Y[˜]˜Z[X›Q]Hˆ›ÝYÚ]JHÛÛ[YNÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH\ÜÚYÛ›Y[œ^Y\’Y
HÏÈÙ]ÛÜ›^Y\‘]Z[Ê\ÜÚYÛ›Y[œ^Y\’Y
NÃBˆ[™[™ËœÜXÙJ[™^JNÃBˆYˆ
\^Y\ˆ
Ø\™Y\‹œØÛÝ][™Ô™\ÜÈÏÈ×JKœÛÛYJ
™\Ü
HOˆ™\Üœ^Y\’YOOH\ÜÚYÛ›Y[œ^Y\’Y	‰ˆ™\Ü›X[˜YÙ\’YOOH\ÜÚYÛ›Y[›X[˜YÙ\’Y	‰ˆ™\Ü˜ÛX’YOOH\ÜÚYÛ›Y[˜ÛX’Y
JHÛÛ[YNÃBˆØ\™Y\‹œØÛÝ][™Ô™\ÜÈÏÏH×NÃBˆØ\™Y\‹œØÛÝ][™Ô™\ÜËœ\Ú
ÃBˆYˆ\ÜÚYÛ›Y[šYBˆ^Y\’Yˆ^Y\‹šYBˆX[˜YÙ\’Yˆ\ÜÚYÛ›Y[›X[˜YÙ\’YBˆÛX’Yˆ\ÜÚYÛ›Y[˜ÛX’YBˆÝ\œ™[Xš[]Nˆ^Y\‹›Ý™\˜[BˆÝ[X[ˆ^Y\‹œÝ[X[BˆX\šÙ]˜[YNˆ^Y\‹˜[YKBˆÙX\ÛÛŽˆ\ÜÚYÛ›Y[œÙX\ÛÛ‹Bˆ›Ý[™ˆ\ÜÚYÛ›Y[œ›Ý[™Bˆ]˜Z[X›Q]Nˆ\ÜÚYÛ›Y[˜]˜Z[X›Q]KBˆJNÃBˆØ\™Y\‹›™]ÜË[œÚY
ÃBˆYˆØÛÝ]XÛÛ\]KIØ\ÜÚYÛ›Y[šYXBˆ]Nˆ]SX™[
\ÜÚYÛ›Y[˜]˜Z[X›Q]JKBˆXY[™Nˆ	Ü^Y\‹›˜[Y_HØÛÝ][™È\ÜÙ\ÜÛY[ÛÛ\]XBˆ›ÙNˆHš]™KY^H\ÜÙ\ÜÛY[\Èš[Y[ˆ	ØØ\™Y\‹›X[˜YÙ\ŸIÜÈX[˜YÙ\ˆš[H[™	ÙÙ]ÛXŠØ\™Y\‹\ÜÚYÛ›Y[˜ÛX’Y
K›˜[Y_IÜÈÛXˆØÛÝ][™Èš[KˆXš[]KÝ[X[[™˜[X][Ûˆ\™H›ÝÈ]˜Z[X›K˜Bˆ\Nˆ˜ÛXˆ‹BˆJNÃBˆÛÛ\]Yœ\Ú
\ÜÚYÛ›Y[
NÃBˆCBˆ›Üˆ
ÛÛœÝšX[ÙˆØ\™Y\‹œ^Y\•šX[ÈÏÈ×JHÃBˆYˆ
šX[œÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈˆšX[˜]˜Z[X›Q]Hˆ›ÝYÚ]JHÛÛ[YNÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOHšX[œ^Y\’Y
NÃBˆYˆ
\^Y\ˆ^Y\‹œ™]\™Y
HÛÛ[YNÃBˆšX[œÝ]\ÈHÛÛ\]HŽÃBˆØ\™Y\‹œØÛÝ][™Ô™\ÜÈÏÏH×NÃBˆYˆ
XØ\™Y\‹œØÛÝ][™Ô™\ÜËœÛÛYJ
™\Ü
HOˆ™\Üœ^Y\’YOOH^Y\‹šY	‰ˆ™\Ü›X[˜YÙ\’YOOHšX[›X[˜YÙ\’Y	‰ˆ™\Ü˜ÛX’YOOHšX[˜ÛX’Y
JHÃBˆØ\™Y\‹œØÛÝ][™Ô™\ÜËœ\Ú
ÃBˆYˆšX[šYBˆ^Y\’Yˆ^Y\‹šYBˆX[˜YÙ\’YˆšX[›X[˜YÙ\’YBˆÛX’YˆšX[˜ÛX’YBˆÝ\œ™[Xš[]Nˆ^Y\‹›Ý™\˜[BˆÝ[X[ˆ^Y\‹œÝ[X[BˆX\šÙ]˜[YNˆ^Y\‹˜[YKBˆÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹Bˆ›Ý[™ˆØ\™Y\‹œ›Ý[™Bˆ]˜Z[X›Q]NˆšX[˜]˜Z[X›Q]KBˆJNÃBˆCBˆØ\™Y\‹›™]ÜË[œÚY
ÃBˆYˆšX[XÛÛ\]KIÝšX[šYXBˆ]Nˆ]SX™[
šX[˜]˜Z[X›Q]JKBˆXY[™Nˆ	Ü^Y\‹›˜[Y_HšX[™\Ü\È™XYXBˆ›ÙNˆH	ÝšX[˜YÙ_K^YX\‹[Û	ÜÈšX[\ÜÙ\ÜÛY[\Èš[Y[ˆHÛXˆ[™X[˜YÙ\ˆØÛÝ][™È™XÛÜ™ËˆÛØXÚ\È™\Ü	Ü^Y\‹›Ý™\˜[HÝ\œ™[Xš[]K	Ü^Y\‹œÝ[X[HÝ[X[[™H	Ù›Ü›X][Û™^J^Y\‹˜[YJ_H˜[X][Û‹ˆHÛXˆØ[ˆ›ÝÈÙ™™\ˆH[Ý]™YÚ\Ý˜][ÛˆÜˆÛÛ˜XÝ˜Bˆ\Nˆ˜ÛXˆ‹Bˆ[˜›ÞØ]YÛÜžNˆ”ØÛÝ][™È‹Bˆ[˜›Þ›Ý]Nˆ˜[œÙ™\œÈ‹Bˆ™[]Y^Y\’YÎˆÜ^Y\‹šYKBˆ™[]YÛX’YÎˆÝšX[˜ÛX’YKBˆJNÃBˆCBˆ›Üˆ
ÛÛœÝ\ÜÚYÛ›Y[ÙˆØ\™Y\‹˜\™XTØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×JHÃBˆYˆ
\ÜÚYÛ›Y[œÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈˆ\ÜÚYÛ›Y[˜]˜Z[X›Q]Hˆ›ÝYÚ]JHÛÛ[YNÃBˆÛÛœÝXYÝYHH\ÜÚYÛ›Y[œØÛÜHOOH›XYÝYHƒBˆÈË‹‹‘S‘ÓTÒÓPQÕQTË‹‹•ÓÔ“ÓPQÕQT×K™š[™

][JHOˆ][KšYOOH\ÜÚYÛ›Y[\™Ù]Y
CBˆˆ[ÃBˆÛÛœÝ™YÚ[Û”\ÈH\ÜÚYÛ›Y[\™Ù]YœÜ]
ŽŽˆŠNÃBˆÛÛœÝÜš]\šXHH\ÜÚYÛ›Y[œØÛÜHOOH˜XØY[^HƒBˆÈÈÛX’Yˆ\ÜÚYÛ›Y[\™Ù]YCBˆˆ\ÜÚYÛ›Y[œØÛÜHOOHœ™YÚ[ÛˆƒBˆÈÈÛÝ[žNˆ™YÚ[Û”\ÖÌK™YÚ[ÛŽˆ™YÚ[Û”\ÖÌWHCBˆˆ\ÜÚYÛ›Y[œØÛÜHOOH˜ÛÛ[™[ƒBˆÈÈÛÛ[™[ˆ\ÜÚYÛ›Y[\™Ù]Y\ÈÛÜ›ÛÛ[™[CBˆˆ\ÜÚYÛ›Y[œØÛÜHOOH›˜][ÛˆƒBˆÈÈÛÝ[žNˆ\ÜÚYÛ›Y[\™Ù]YCBˆˆÈXYÝYS˜[YNˆXYÝYOË›˜[YHÏÈ\ÜÚYÛ›Y[\™Ù]X™[NÃBˆÛÛœÝÜ›Ý\H\ÜÚYÛ›Y[œØÛÜHOOH˜XØY[^HˆÈXØY[^Hˆˆ[^Y\œÈŽÃBˆÛÛœÝYÙT˜[™ÙHHT‘PWÔÐÓÕUS‘×ÐQÑWÐS‘ÖØ\ÜÚYÛ›Y[˜YÙP˜[™ÏÈ[žHYÙH—HÏÈßNÃBˆÛÛœÝZ[š[][PYÙHHX]›X^
\ÜÚYÛ›Y[œØÛÜHOOH˜XØY[^HˆÈHˆYÙT˜[™ÙK›Z[YÙHÏÈ
H[™Yš[™YÃBˆÛÛœÝXY[Z]HÙ]\™XTØÛÝ][™ÓXY[Z]
Ø\™Y\‹\ÜÚYÛ›Y[œØÛÝ]Xš[]HÏÈL\ÜÚYÛ›Y[œØÛÝ]™YÚ[Û˜[^\\ÙHÏÈ
NÃBˆÛÛœÝ›ÛPœšYYˆH\ÜÚYÛ›Y[XÝXØ[›ÛH	‰ˆ\ÜÚYÛ›Y[XÝXØ[›ÛHOOH[žHƒBˆÈ\ÜÚYÛ›Y[XÝXØ[›ÛCBˆˆ\ÜÚYÛ›Y[œ^Y\”ÜÚ][Ûˆ	‰ˆ\ÜÚYÛ›Y[œ^Y\”ÜÚ][ÛˆOOH[žHˆÈ	Ø\ÜÚYÛ›Y[œ^Y\”ÜÚ][ÛŸH^Y\œØˆHÚY\ˆ^Y\ˆÛÛŽÃBˆÛÛœÝYÙPœšYYˆH\ÜÚYÛ›Y[˜YÙP˜[™	‰ˆ\ÜÚYÛ›Y[˜YÙP˜[™OOH[žHYÙHˆÈYÙY	Ø\ÜÚYÛ›Y[˜YÙP˜[™œÜ]
°­ÈŠK˜]
LJOËš[J
HÏÈ\ÜÚYÛ›Y[˜YÙP˜[™XˆˆŽÃBˆÛÛœÝš[™[™ÜÈHÙX\˜ÚÛÜ›]X˜\ÙJˆ‹Ü›Ý\XY[Z]ÃBˆ‹‹˜Üš]\šXKBˆZ[YÙNˆZ[š[][PYÙKBˆX^YÙNˆYÙT˜[™ÙK›X^YÙKBˆÜÚ][ÛŽˆ\ÜÚYÛ›Y[œ^Y\”ÜÚ][Ûˆ	‰ˆ\ÜÚYÛ›Y[œ^Y\”ÜÚ][ÛˆOOH[žHˆÈ\ÜÚYÛ›Y[œ^Y\”ÜÚ][Ûˆˆ[™Yš[™YBˆ›ÛNˆ\ÜÚYÛ›Y[XÝXØ[›ÛH	‰ˆ\ÜÚYÛ›Y[XÝXØ[›ÛHOOH[žHˆÈ\ÜÚYÛ›Y[XÝXØ[›ÛHˆ[™Yš[™YBˆJKœ^Y\œÎÃBˆ\ÜÚYÛ›Y[œ™\Ý[^Y\’YÈHš[™[™ÜË›X\

^Y\ŠHOˆ^Y\‹šY
NÃBˆ\ÜÚYÛ›Y[œÝ]\ÈHÛÛ\]HŽÃBˆØ\™Y\‹›™]ÜË[œÚY
ÃBˆYˆ\™XK\ØÛÝ]XÛÛ\]KIØ\ÜÚYÛ›Y[šYXBˆ]Nˆ]SX™[
\ÜÚYÛ›Y[˜]˜Z[X›Q]JKBˆXY[™Nˆ	Ø\ÜÚYÛ›Y[\™Ù]X™[H™XÜZ]Y[™\ÜÛÛ\]XBˆ›ÙNˆ	Ø\ÜÚYÛ›Y[œØÛÝ]˜[YHÏÈ•HÛXˆØÛÝ][™È™]ÛÜšÈŸH\ÈY[YšYY	Ùš[™[™ÜË›[™ÝH	Ü›ÛPœšYYŸHXYÉØYÙPœšYYŸH[ˆ\È	Ø\ÜÚYÛ›Y[œØÛÜ_H\ÜÚYÛ›Y[ˆ˜[Y\ËÛXœËÜÚ][ÛœÈ[™YÙ\È\™Hš[Y[ˆHØÛÝ][™È\ÚÎÈXš[]H[™Ý[X[™[XZ[ˆY[ˆ[[XXÚ^Y\ˆ™XÙZ]™\È[ˆ[™]šYX[\ÜÙ\ÜÛY[ÜˆšX[˜Bˆ\Nˆ˜ÛXˆ‹Bˆ[˜›ÞØ]YÛÜžNˆ”ØÛÝ][™È‹Bˆ[˜›Þ›Ý]Nˆ˜[œÙ™\œÈ‹Bˆ™[]Y^Y\’YÎˆš[™[™ÜËœÛXÙJŠK›X\

^Y\ŠHOˆ^Y\‹šY
KBˆJNÃBˆCBˆ™]\›ˆÛÛ\]YÃBŸCBƒB™[˜Ý[ÛˆÛÛ\]QYSÜÜÚ][Û”ØÛÝ][™ÊØ\™Y\ŽˆØ\™Y\‹›ÝYÚ]NˆÝš[™ÊHÃBˆ›Üˆ
ÛÛœÝ\ÜÚYÛ›Y[ÙˆØ\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×JHÃBˆYˆ
\ÜÚYÛ›Y[œÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈˆ\ÜÚYÛ›Y[˜]˜Z[X›Q]Hˆ›ÝYÚ]JHÛÛ[YNÃBˆ\ÜÚYÛ›Y[œÝ]\ÈHÛÛ\]HŽÃBˆYˆ

Ø\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ô™\ÜÈÏÈ×JKœÛÛYJ
™\Ü
HOˆ™\Ü™š^\™RYOOH\ÜÚYÛ›Y[™š^\™RYBˆ	‰ˆ™\Ü›X[˜YÙ\’YOOH\ÜÚYÛ›Y[›X[˜YÙ\’Y	‰ˆ™\Ü˜ÛX’YOOH\ÜÚYÛ›Y[˜ÛX’Y
JHÛÛ[YNÃBˆÛÛœÝš^\™HHÙ]Ø\™Y\‘š^\™JØ\™Y\‹\ÜÚYÛ›Y[™š^\™RY
NÃBˆYˆ
Yš^\™Hš^\™Kœ^YYš^\™K™]HH›ÝYÚ]Hš^\™KšÛYPÛX’YOOH\ÜÚYÛ›Y[›ÜÛ™[ÛX’Y	‰ˆš^\™K˜]Ø^PÛX’YOOH\ÜÚYÛ›Y[›ÜÛ™[ÛX’Y
HÛÛ[YNÃBˆÛÛœÝš[™[™ÜÈHZ[ÜÜÚ][Û”ØÛÝ][™ÔÛ˜\ÚÝ
Ø\™Y\‹š^\™K\ÜÚYÛ›Y[›ÜÛ™[ÛX’Y
NÃBˆÛÛœÝ™\ÜˆÜÜÚ][Û”ØÛÝ][™Ô™\ÜHÃBˆYˆ\ÜÚYÛ›Y[šYBˆš^\™RYˆ\ÜÚYÛ›Y[™š^\™RYBˆÜÛ™[ÛX’Yˆ\ÜÚYÛ›Y[›ÜÛ™[ÛX’YBˆX[˜YÙ\’Yˆ\ÜÚYÛ›Y[›X[˜YÙ\’YBˆÛX’Yˆ\ÜÚYÛ›Y[˜ÛX’YBˆÛÛ[Z\ÜÚ[Û™Y]Nˆ\ÜÚYÛ›Y[˜ÛÛ[Z\ÜÚ[Û™Y]KBˆÛÛ\]Y]Nˆ\ÜÚYÛ›Y[˜]˜Z[X›Q]KBˆ‹‹™š[™[™ÜËBˆNÃBˆØ\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ô™\ÜÈÏÏH×NÃBˆØ\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ô™\ÜË[œÚY
™\Ü
NÃBˆØ\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ô™\ÜÈHØ\™Y\‹›ÜÜÚ][Û”ØÛÝ][™Ô™\ÜËœÛXÙJL
NÃBˆÛÛœÝÜÛ™[HÙ]ÛXŠØ\™Y\‹\ÜÚYÛ›Y[›ÜÛ™[ÛX’Y
NÃBˆØ\™Y\‹›™]ÜË[œÚY
ÃBˆYˆÜÜÚ][Û‹\ØÛÝ]XÛÛ\]KIØ\ÜÚYÛ›Y[šYXBˆ]Nˆ]SX™[
\ÜÚYÛ›Y[˜]˜Z[X›Q]JKBˆXY[™NˆÜÜÚ][Ûˆ™\Üš[Y0­È	ÛÜÛ™[›˜[Y_XBˆ›ÙNˆH[˜[\Ú\ÈX[H\Èš[YH	Ùš[™[™ÜË›ÜÛ™[ÛÛ™šY[˜Ù_IHÛÛ™šY[˜ÙH™\ÜˆZ\ˆ™XÙ[]\›Žˆ	Ùš[™[™ÜË›ÜÛ™[]\›ŸHH™\Ü[™ÝYÙÙ\ÝY	Ùš[™[™ÜËœ™XÛÛ[Y[™Y[‹ÓÝÙ\Ø\ÙJ
_H™ZX\œØ[\™HØ]™Y[ˆHX[˜YÙ\ˆ[™ÛXˆš[\Ë˜Bˆ\Nˆ˜ÛXˆ‹Bˆ[˜›ÞØ]YÛÜžNˆ”ØÛÝ][™È‹Bˆ[˜›Þ›Ý]NˆXÝXÜÈ‹Bˆ™[]YÛX’YÎˆÛÜÛ™[šYKBˆJNÃBˆCBŸCBƒB™[˜Ý[ÛˆYØÛÝ][™ÐÛÛ\][Û“™]ÜÊØ\™Y\ŽˆØ\™Y\‹Ùœ›ÛQ]NˆÝš[™Ë›ÝYÚ]NˆÝš[™ÊHÃBˆÛÛ\]QYTØÛÝ][™Ð\ÜÚYÛ›Y[ÊØ\™Y\‹›ÝYÚ]JNÃBˆÛÛ\]QYSÜÜÚ][Û”ØÛÝ][™ÊØ\™Y\‹›ÝYÚ]JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ØÛÝ][™ÐÛÜÝ
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆYˆ
Ù]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
HÙ]ØÛÝ][™Ð\ÜÚYÛ›Y[
Ø\™Y\‹^Y\’Y
JH™]\›ˆÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
HÏÈÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆYˆ
\^Y\ˆ^Y\‹œ™]\™YØ\™Y\‹œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
H^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y
H™]\›ˆÃBˆÛÛœÝ˜\ÙHH^Y\‹˜YÙHNÈWÍˆ^Y\‹˜ÛX’YOOH[ÈWÎˆ—ÎÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ]™[\ØÛÝ[HX]›Z[ŠŒ‹X]›X^
ÛX‹œØÛÝ]]™[HJH
ˆŒ
NÃBˆÛÛœÝ\ØÛÝ[HHHX]›Z[ŠŒÍ‹]™[\ØÛÝ[
ÈÙ]™\ÜÛœÚXš[]QY™™XÝÊØ\™Y\ŠKœØÛÝ][™Ñ\ØÛÝ[
NÃBˆÛÛœÝ˜HHÛX‹™˜HÏÈÜ™X]PÛX‘JÛX‹šYÛX‹›˜[YKÛX‹œ™\]][ÛŠNÃBˆÛÛœÝ^Y\ÛÝ[žHH˜ÛÝ[žHˆ[ˆ^Y\ˆÈÝš[™Ê^Y\‹˜ÛÝ[žHÏÈˆŠHˆˆŽÃBˆÛÛœÝ™XÜZ]Y[\ØÛÝ[H˜Kœ™XÜZ]Y[ÛXÞHOOHXØY[^H]Ø^Hˆ	‰ˆ^Y\‹˜YÙHNBˆÈŒNBˆˆ˜Kœ™XÜZ]Y[ÛXÞHOOH”™YÚ[Û˜[ØÛÝ][™Èˆ	‰ˆ^Y\ÛÝ[žHOOHÛX‹˜ÛÝ[žCBˆÈŒNBˆˆ˜Kœ™XÜZ]Y[ÛXÞHOOH•˜[YHX\šÙ]ˆ	‰ˆ^Y\‹˜ÛX’YOOH[BˆÈŒMƒBˆˆ˜Kœ™XÜZ]Y[ÛXÞHOOH”›Ý™[ˆ[[ˆ	‰ˆ^Y\‹˜YÙHHCBˆÈŒLƒBˆˆÃBˆ™]\›ˆX]œ›Ý[™

˜\ÙH
ˆ\ØÛÝ[
ˆ
HH™XÜZ]Y[\ØÛÝ[
JHÈL
H
ˆLÃBŸCBƒB™^Ü[˜Ý[ÛˆØÛÝ]^Y\ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆYˆ
Ù]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
HÙ]ØÛÝ][™Ð\ÜÚYÛ›Y[
Ø\™Y\‹^Y\’Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
HÏÈÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
\^Y\ˆ^Y\‹œ™]\™Y™^œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
H^Y\‹˜ÛX’YOOHÛX‹šY
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÛÜÝHÙ]ØÛÝ][™ÐÛÜÝ
Ø\™Y\‹^Y\’Y
NÃBˆYˆ
XÛÜÝÛX‹˜˜[[˜ÙHÛÜÝ
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÛÛ[Z\ÜÚ[Û™Y]HHÙ]Ø[[™\‘]J™^
NÃBˆÛÛœÝ]˜Z[X›Q]HHYØ[[™\‘^\ÊÛÛ[Z\ÜÚ[Û™Y]KJNÃBˆÛÛœÝ\ÜÚYÛ›Y[ˆØÛÝ][™Ð\ÜÚYÛ›Y[HÃBˆYˆØÛÝ]IØØ\™Y\‹šYKIÜ^Y\’YXBˆ^Y\’YBˆX[˜YÙ\’YˆØ\™Y\‹šYBˆÛX’YˆÛX‹šYBˆÛÛ[Z\ÜÚ[Û™Y]KBˆ]˜Z[X›Q]KBˆÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹Bˆ›Ý[™ˆØ\™Y\‹œ›Ý[™BˆNÃBˆ™^œØÛÝ][™Ð\ÜÚYÛ›Y[ÈKœ\Ú
\ÜÚYÛ›Y[
NÃBˆÛX‹˜˜[[˜ÙHOHÛÜÝÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
ÛÛ[Z\ÜÚ[Û™Y]JKX™[ˆØÛÝ][™È\ÜÙ\ÜÛY[0­È	Ü^Y\‹›˜[Y_X[[Ý[ˆXÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÈYˆ\ÜÚYÛ›Y[šY]Nˆ]SX™[
ÛÛ[Z\ÜÚ[Û™Y]JKXY[™NˆØÛÝ]È™YÚ[ˆHš]™KY^H\ÜÙ\ÜÛY[Ùˆ	Ü^Y\‹›˜[Y_X›ÙNˆH]Z[YXš[]KÝ[X[[™˜[X][Ûˆ™\Ü\ÈYH	Ù]SX™[
]˜Z[X›Q]J_KˆHÛÛ[Z\ÜÚ[Ûˆ\ÈØ]™YÈ	ØØ\™Y\‹›X[˜YÙ\ŸIÜÈX[˜YÙ\ˆš[H[™	ØÛX‹›˜[Y_IÜÈÛXˆš[K˜\Nˆ˜ÛXˆˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙÙÛTØÛÝ][™ÔÚÜ\Ý
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝÝ\œ™[YÈHØ\™Y\‹œØÛÝ][™ÔÚÜ\Ý^Y\’YÈÏÈ×NÃBˆYˆ
Ý\œ™[YËš[˜ÛY\Ê^Y\’Y
JH™]\›ˆÈ‹‹˜Ø\™Y\‹ØÛÝ][™ÔÚÜ\Ý^Y\’YÎˆÝ\œ™[YË™š[\Š
Y
HOˆYOOH^Y\’Y
HNÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
HÏÈÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆYˆ
\^Y\ˆ^Y\‹œ™]\™YØ\™Y\‹œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
HÝ\œ™[YË›[™ÝH
H™]\›ˆØ\™Y\ŽÃBˆ™]\›ˆÈ‹‹˜Ø\™Y\‹ØÛÝ][™ÔÚÜ\Ý^Y\’YÎˆË‹‹˜Ý\œ™[YË^Y\’YHNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™Ñ^\Ô™[XZ[š[™ÊØ\™Y\ŽˆØ\™Y\‹\ÜÚYÛ›Y[ˆ\™XTØÛÝ][™Ð\ÜÚYÛ›Y[
HÃBˆYˆ
\ÜÚYÛ›Y[œÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈŠH™]\›ˆÃBˆÛÛœÝÝ\œ™[H™]È]J	ÙÙ]Ø[[™\‘]JØ\™Y\Š_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆÛÛœÝ]˜Z[X›HH™]È]J	Ø\ÜÚYÛ›Y[˜]˜Z[X›Q]_ULŽŒŒŒ˜
K™Ù][YJ
NÃBˆ™]\›ˆX]›X^
X]˜ÙZ[

]˜Z[X›HHÝ\œ™[
HÈ—ÍÌ
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™ÐÜ™]ÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝØÛÝ]H™\ÜÛœÚXš[]SY[X™\ŠÛX‹œØÛÝ][™ÈŠNÃBˆ™]\›ˆØÛÝ]BˆÈÈYˆØÛÝ]šY˜[YNˆØÛÝ]›˜[YKXš[]Nˆ™\ÜÛœÚXš[]PXš[]JØ\™Y\‹œØÛÝ][™ÈŠHCBˆˆÈYˆ[˜[YNˆØ\™Y\‹›X[˜YÙ\‹Xš[]NˆLNÃBŸCBƒB˜ÛÛœÝÐÓÕUÓUSÓSUWÐÓÕS•–Nˆ™XÛÜ™Ýš[™ËÝš[™ÏˆHÃBˆ[™Û\Úˆ‘[™Û[™‹ØÛÝ\Úˆ”ØÛÝ[™‹Ù[Úˆ•Ø[\È‹\š\Úˆ’\™[[™‹œ™[˜Úˆ‘œ˜[˜ÙH‹Ù\›X[Žˆ‘Ù\›X[žH‹BˆÜ[š\Úˆ”ÜZ[ˆ‹][X[Žˆ’][H‹]Úˆ“™]\›[™È‹ÜYÝY\ÙNˆ”ÜYØ[‹[š\Úˆ‘[›X\šÈ‹ÝÙY\Úˆ”ÝÙY[ˆ‹Bˆ›ÜÙYÚX[Žˆ“›ÜØ^H‹šYÙ\šX[Žˆ“šYÙ\šXH‹Ú[˜ZX[Žˆ‘Ú[˜H‹”ÛÝ]YœšXØ[ˆŽˆ”ÛÝ]YœšXØH‹[Y\šXØ[Žˆ•[š]YÝ]\È‹Bˆ˜\[™\ÙNˆ’˜\[ˆ‹]\Ý˜[X[Žˆ]\Ý˜[XH‹Ø[˜YX[ŽˆØ[˜YH‹Û\Úˆ”Û[™‹Ü›Ø]X[ŽˆÜ›Ø]XH‹œ˜^š[X[Žˆœ˜^š[‹\™Ù[[™Nˆ\™Ù[[˜H‹BŸNÃBƒB™[˜Ý[ÛˆÙ]ØÛÝ][™Õ\™Ù]Ù[ÙÜ˜\JØ\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK\™Ù]YˆÝš[™ÊHÃBˆÛÛœÝÙYYÛXœÈHË‹‹ÓP—ÔÑQQË›X\

ÙYY
HOˆ
È‹‹œÙYYÛÝ[žNˆ‘[™Û[™ˆJJK‹‹•ÓÔ“ÐÓP—ÔÑQQ×NÃBˆYˆ
ØÛÜHOOH˜XØY[^HŠHÃBˆÛÛœÝÛXˆHØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOH\™Ù]Y
HÏÈÙYYÛXœË™š[™

][JHOˆ][KœÚÜOOH\™Ù]Y
NÃBˆ™]\›ˆÛXˆÈÈÛÝ[žNˆÛX‹˜ÛÝ[žK™YÚ[ÛŽˆÛX‹œ™YÚ[ÛˆHˆ[ÃBˆCBˆYˆ
ØÛÜHOOHœ™YÚ[ÛˆŠHÃBˆÛÛœÝØÛÝ[žK™YÚ[Û—HH\™Ù]YœÜ]
ŽŽˆŠNÃBˆ™]\›ˆÛÝ[žH	‰ˆ™YÚ[ÛˆÈÈÛÝ[žK™YÚ[ÛˆHˆ[ÃBˆCBˆYˆ
ØÛÜHOOH›˜][ÛˆŠH™]\›ˆÈÛÝ[žNˆ\™Ù]YNÃBˆYˆ
ØÛÜHOOH˜ÛÛ[™[ŠH™]\›ˆÈÛÛ[™[ˆ\™Ù]Y\ÈÛÜ›ÛÛ[™[NÃBˆÛÛœÝXYÝYHHË‹‹‘S‘ÓTÒÓPQÕQTË‹‹•ÓÔ“ÓPQÕQT×K™š[™

][JHOˆ][KšYOOH\™Ù]Y
NÃBˆYˆ
[XYÝYJH™]\›ˆ[ÃBˆÛÛœÝÙYYHÙYYÛXœË™š[™

][JHOˆ][K›XYÝYRYOOH\™Ù]Y
NÃBˆ™]\›ˆÈÛÝ[žNˆXYÝYK˜ÛÝ[žHÏÈÙYYË˜ÛÝ[žK™YÚ[ÛŽˆÙYYËœ™YÚ[ÛˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™Ô™YÚ[Û˜[^\\ÙJØ\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK\™Ù]YˆÝš[™ÊHÃBˆÛÛœÝØÛÝ]H™\ÜÛœÚXš[]SY[X™\ŠÙ]ÛXŠØ\™Y\ŠKœØÛÝ][™ÈŠNÃBˆYˆ
\ØÛÝ]
H™]\›ˆÃBˆÛÛœÝ\™Ù]HÙ]ØÛÝ][™Õ\™Ù]Ù[ÙÜ˜\JØ\™Y\‹ØÛÜK\™Ù]Y
NÃBˆYˆ
]\™Ù]
H™]\›ˆÃBˆÛÛœÝØÛÝ]ÛÝ[žHHÐÓÕUÓUSÓSUWÐÓÕS•–VÜØÛÝ]›˜][Û˜[]WNÃBˆÛÛœÝØÛÝ]ÛÛ[™[HÓÔ“ÐÓÕS•’QTË™š[™

][JHOˆ][K˜ÛÝ[žHOOHØÛÝ]ÛÝ[žJOË˜ÛÛ[™[BˆÏÈ
Ê]\›ÜJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈ‘]\›ÜHˆˆÊ\ÚXJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈ\ÚXHˆˆÊYœšXØJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈYœšXØHˆˆÊ›Ü[Y\šXØJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈ“›Ü[Y\šXØHˆˆÊÛÝ][Y\šXØJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈ”ÛÝ][Y\šXØHˆˆÊØÙX[šXJKÚK\Ý
ØÛÝ]œ™YÚ[ÛŠHÈ“ØÙX[šXHˆˆ[™Yš[™Y
NÃBˆÛÛœÝ\™Ù]ÛÝ[žHH˜ÛÝ[žHˆ[ˆ\™Ù]È\™Ù]˜ÛÝ[žHˆ[™Yš[™YÃBˆÛÛœÝ\™Ù]ÛÛ[™[H˜ÛÛ[™[ˆ[ˆ\™Ù]È\™Ù]˜ÛÛ[™[ˆ\™Ù]ÛÝ[žHÈÓÔ“ÐÓÕS•’QTË™š[™

][JHOˆ][K˜ÛÝ[žHOOH\™Ù]ÛÝ[žJOË˜ÛÛ[™[ˆ[™Yš[™YÃBˆ]^\\ÙHHÃBˆYˆ
œ™YÚ[Ûˆˆ[ˆ\™Ù]	‰ˆ\™Ù]œ™YÚ[Ûˆ	‰ˆØÛÝ]œ™YÚ[Û‹ÓØØ[SÝÙ\Ø\ÙJ
HOOH\™Ù]œ™YÚ[Û‹ÓØØ[SÝÙ\Ø\ÙJ
JH^\\ÙH
ÏHMÃBˆYˆ
\™Ù]ÛÝ[žH	‰ˆØÛÝ]ÛÝ[žHOOH\™Ù]ÛÝ[žJH^\\ÙH
ÏHLÃBˆYˆ
\™Ù]ÛÛ[™[	‰ˆØÛÝ]ÛÛ[™[OOH\™Ù]ÛÛ[™[
H^\\ÙH
ÏHŽÃBˆYˆ

ØÛÜHOOH›˜][ÛˆˆØÛÜHOOH˜ÛÛ[™[ˆØÛÜHOOH›XYÝYHŠH	‰ˆØÛÝ]™›ØÝ\ËÓØØ[SÝÙ\Ø\ÙJ
Kš[˜ÛY\Êš[\›˜][Û˜[ŠJH^\\ÙH
ÏHÎÃBˆ™]\›ˆX]›X^
X]›Z[Š^\\ÙJJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™Ñ\˜][ÛŠØ\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK™YÚ[Û˜[^\\ÙHH
HÃBˆÛÛœÝ˜\ÙQ^\ÈHØÛÜHOOH˜XØY[^HˆÈLˆØÛÜHOOHœ™YÚ[ÛˆˆÈLˆˆØÛÜHOOH˜ÛÛ[™[ˆÈMHˆØÛÜHOOH›˜][ÛˆˆÈˆŽÃBˆÛÛœÝØÛÝ]HÙ]\™XTØÛÝ][™ÐÜ™]ÊØ\™Y\ŠNÃBˆÛÛœÝXš[]Q^\ÈHX]œ›Ý[™
˜\ÙQ^\È
ˆ
KŒHHX]›X^
ŒX]›Z[ŠLØÛÝ]˜Xš[]JJH
ˆŒJJNÃBˆ™]\›ˆX]›X^
ËXš[]Q^\ÈH
™YÚ[Û˜[^\\ÙHHLˆÈHˆ
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™ÓXY[Z]
Ø\™Y\ŽˆØ\™Y\‹Xš[]HHÙ]\™XTØÛÝ][™ÐÜ™]ÊØ\™Y\ŠK˜Xš[]K™YÚ[Û˜[^\\ÙHH
HÃBˆÛÛœÝY™™XÝ]™PXš[]HHX]›X^
ŒX]›Z[ŠLXš[]JJNÃBˆ™]\›ˆX]›X^
X]›Z[ŠŽX]œ›Ý[™

ÈY™™XÝ]™PXš[]H
ˆŒMŠH
ÈX]œ›Ý[™
X]›X^
X]›Z[Š™YÚ[Û˜[^\\ÙJJHÈŠJJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™Õ˜]™[ÛÜÝ
Ø\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK\™Ù]YÎˆÝš[™ÊHÃBˆYˆ
]\™Ù]Y
H™]\›ˆÃBˆÛÛœÝ˜\ÙU˜]™[HØÛÜHOOH˜XØY[^HˆÈWÍLˆØÛÜHOOHœ™YÚ[ÛˆˆÈ×ÌˆØÛÜHOOH›XYÝYHˆÈWÌˆØÛÜHOOH›˜][ÛˆˆÈÌˆŽÌÃBˆÛÛœÝ^\\ÙHHÙ]\™XTØÛÝ][™Ô™YÚ[Û˜[^\\ÙJØ\™Y\‹ØÛÜK\™Ù]Y
NÃBˆ™]\›ˆX]œ›Ý[™
˜\ÙU˜]™[
ˆ
HHX]›Z[ŠK^\\ÙHÈ
JHÈWÌ
H
ˆWÌÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]\™XTØÛÝ][™ÐÛÜÝ
Ø\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK\™Ù]YÎˆÝš[™ÊHÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ˜\ÙPÛÜÝHØÛÜHOOH˜XØY[^HˆÈÌÌˆØÛÜHOOHœ™YÚ[ÛˆˆÈWÌˆØÛÜHOOH˜ÛÛ[™[ˆÈLÌˆØÛÜHOOH›˜][ÛˆˆÈÎÌˆÌÃBˆÛÛœÝØÛÝ][™ÕX[PÛÜÝHX]œ›Ý[™
˜\ÙPÛÜÝ
ˆX]›X^
Œ‹HH
ÛX‹œØÛÝ]]™[HJH
ˆŒJHÈWÌ
H
ˆWÌÃBˆ™]\›ˆX]›X^
ÌØÛÝ][™ÕX[PÛÜÝ
ÈÙ]\™XTØÛÝ][™Õ˜]™[ÛÜÝ
Ø\™Y\‹ØÛÜK\™Ù]Y
JNÃBŸCBƒB™^Ü[˜Ý[ÛˆÝ\\™XTØÛÝ][™ÊØ\™Y\ŽˆØ\™Y\‹ØÛÜNˆ\™XTØÛÝ][™ÔØÛÜK\™Ù]YˆÝš[™ËœšYYŽˆ\™XTØÛÝ][™ÐœšYYˆHßJHÃBˆYˆ
Ø\™Y\‹[™[\ÞYYØ\™Y\‹›ÝÛ™\œÚ\Ø\™Y\ŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ^Y\”ÜÚ][ÛˆHœšYY‹œÜÚ][ÛˆÏÈ[žHŽÃBˆÛÛœÝXÝXØ[›ÛHHœšYY‹œ›ÛHÏÈ[žHŽÃBˆÛÛœÝYÙP˜[™HœšYY‹˜YÙP˜[™ÏÈ[žHYÙHŽÃBˆYˆ
^Y\”ÜÚ][ÛˆOOH[žHˆ	‰ˆVÈ‘ÒÈ‹‘Qˆ‹“RQ‹‘•Ñ—Kš[˜ÛY\Ê^Y\”ÜÚ][ÛŠJH™]\›ˆØ\™Y\ŽÃBˆYˆ
SØš™XÝš\ÓÝÛŠT‘PWÔÐÓÕUS‘×ÐQÑWÐS‘ËYÙP˜[™
JH™]\›ˆØ\™Y\ŽÃBˆYˆ
XÝXØ[›ÛHOOH[žHŠHÃBˆÛÛœÝ›ÛQš]ÔÜÚ][ÛˆH^Y\”ÜÚ][ÛˆOOH[žHƒBˆÈØš™XÝ˜[Y\ÊÔÒUSÓ—Ô“ÓWÓÔSÓ”ÊKœÛÛYJ
›Û\ÊHOˆ›Û\Ëš[˜ÛY\ÊXÝXØ[›ÛJJCBˆˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\”ÜÚ][Û—Kš[˜ÛY\ÊXÝXØ[›ÛJNÃBˆYˆ
\›ÛQš]ÔÜÚ][ÛŠH™]\›ˆØ\™Y\ŽÃBˆCBˆÛÛœÝ\™Ù]ÛXˆHØÛÜHOOH˜XØY[^HˆÈØ\™Y\‹˜ÛXœË™š[™

][JHOˆ][KšYOOH\™Ù]Y
Hˆ[ÃBˆÛÛœÝXYÝYHHØÛÜHOOH›XYÝYHˆÈË‹‹‘S‘ÓTÒÓPQÕQTË‹‹•ÓÔ“ÓPQÕQT×K™š[™

][JHOˆ][KšYOOH\™Ù]Y
Hˆ[ÃBˆÛÛœÝÛÝ[žHHØÛÜHOOH›˜][ÛˆˆÈÓÔ“ÐÓÕS•’QTË™š[™

][JHOˆ][K˜ÛÝ[žHOOH\™Ù]Y
Hˆ[ÃBˆÛÛœÝÛÛ[™[HØÛÜHOOH˜ÛÛ[™[ˆÈÓÔ“ÐÓÕS•’QTË™š[™

][JHOˆ][K˜ÛÛ[™[OOH\™Ù]Y
Hˆ[ÃBˆÛÛœÝÝ\™Ù]™YÚ[ÛÛÝ[žK\™Ù]™YÚ[Û“˜[YWHHØÛÜHOOHœ™YÚ[ÛˆˆÈ\™Ù]YœÜ]
ŽŽˆŠHˆ×NÃBˆÛÛœÝ™YÚ[Û‘^\ÝÈHØÛÜHOOHœ™YÚ[Ûˆˆ	‰ˆÃBˆ‹‹ÓP—ÔÑQQË›X\

][JHOˆ
È‹‹š][KÛÝ[žNˆ‘[™Û[™ˆJJKBˆ‹‹•ÓÔ“ÐÓP—ÔÑQQËBˆKœÛÛYJ
][JHOˆ][K˜ÛÝ[žHOOH\™Ù]™YÚ[ÛÛÝ[žH	‰ˆ][Kœ™YÚ[ÛˆOOH\™Ù]™YÚ[Û“˜[YJNÃBˆYˆ
ØÛÜHOOH˜XØY[^Hˆ	‰ˆ]\™Ù]ÛXˆØÛÜHOOH›XYÝYHˆ	‰ˆ[XYÝYHØÛÜHOOH›˜][Ûˆˆ	‰ˆXÛÝ[žHØÛÜHOOH˜ÛÛ[™[ˆ	‰ˆXÛÛ[™[ØÛÜHOOHœ™YÚ[Ûˆˆ	‰ˆ\™YÚ[Û‘^\ÝÊH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÛXˆHÙ]ÛXŠØ\™Y\ŠNÃBˆÛÛœÝ\™Ù]X™[HØÛÜHOOH˜XØY[^HˆÈ	Ý\™Ù]ÛXˆK›˜[Y_HXØY[^XˆØÛÜHOOH›XYÝYHˆÈXYÝYHK›˜[YHˆØÛÜHOOH›˜][ÛˆˆÈÛÝ[žHK˜ÛÝ[žHˆØÛÜHOOH˜ÛÛ[™[ˆÈÛÛ[™[K˜ÛÛ[™[ˆØÛÜHOOHœ™YÚ[ÛˆˆÈ	Ý\™Ù]™YÚ[Û“˜[Y_H0­È	Ý\™Ù]™YÚ[ÛÛÝ[ž_Xˆ\™Ù]YÃBˆÛÛœÝ\XØ]HH
Ø\™Y\‹˜\™XTØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×JKœÛÛYJ
][JHOˆ][KœÝ]\ÈOOH’[ˆ›ÙÜ™\ÜÈƒBˆ	‰ˆ][KœØÛÜHOOHØÛÜH	‰ˆ][K\™Ù]YOOH\™Ù]YBˆ	‰ˆ
][Kœ^Y\”ÜÚ][ÛˆÏÈ[žHŠHOOH^Y\”ÜÚ][Ûˆ	‰ˆ
][KXÝXØ[›ÛHÏÈ[žHŠHOOHXÝXØ[›ÛCBˆ	‰ˆ
][K˜YÙP˜[™ÏÈ[žHYÙHŠHOOHYÙP˜[™
NÃBˆYˆ
\XØ]JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ\ÜÚYÛ›Y[ÛÜÝHÙ]\™XTØÛÝ][™ÐÛÜÝ
Ø\™Y\‹ØÛÜK\™Ù]Y
NÃBˆYˆ
ÛX‹˜˜[[˜ÙH\ÜÚYÛ›Y[ÛÜÝ
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝØÛÝ]HÙ]\™XTØÛÝ][™ÐÜ™]Ê™^
NÃBˆÛÛœÝ™YÚ[Û˜[^\\ÙHHÙ]\™XTØÛÝ][™Ô™YÚ[Û˜[^\\ÙJ™^ØÛÜK\™Ù]Y
NÃBˆÛÛœÝ^\ÈHÙ]\™XTØÛÝ][™Ñ\˜][ÛŠ™^ØÛÜK™YÚ[Û˜[^\\ÙJNÃBˆÛÛœÝÛÛ[Z\ÜÚ[Û™Y]HHÙ]Ø[[™\‘]J™^
NÃBˆÛÛœÝYH	Û™^šYKIÜØÛÜ_KIÜÝX›TÙYY
	Û™^œÙX\ÛÛŸN‰Ý\™Ù]YN‰Ü^Y\”ÜÚ][ÛŸN‰ÝXÝXØ[›Û_N‰ØYÙP˜[™N‰ØÛÛ[Z\ÜÚ[Û™Y]_N‰Û™^˜\™XTØÛÝ][™Ð\ÜÚYÛ›Y[ÏË›[™ÝÏÈX
_XÃBˆÛÛœÝ\ÜÚYÛ›Y[ˆ\™XTØÛÝ][™Ð\ÜÚYÛ›Y[HÈYØÛÜK\™Ù]Y\™Ù]X™[ÛÛ[Z\ÜÚ[Û™Y]K]˜Z[X›Q]NˆYØ[[™\‘^\ÊÛÛ[Z\ÜÚ[Û™Y]K^\ÊKX[˜YÙ\’Yˆ™^šYÛX’YˆÛX‹šYØÛÝ]YˆØÛÝ]šYØÛÝ]˜[YNˆØÛÝ]›˜[YKØÛÝ]Xš[]NˆØÛÝ]˜Xš[]KØÛÝ]™YÚ[Û˜[^\\ÙNˆ™YÚ[Û˜[^\\ÙK^Y\”ÜÚ][Û‹XÝXØ[›ÛKYÙP˜[™Ý]\Îˆ’[ˆ›ÙÜ™\ÜÈ‹™\Ý[^Y\’YÎˆ×HNÃBˆÛÛœÝ\ÜÚYÛ›Y[ÈH™^˜\™XTØÛÝ][™Ð\ÜÚYÛ›Y[ÈÏÈ×NÃBˆ\ÜÚYÛ›Y[Ë[œÚY
\ÜÚYÛ›Y[
NÃBˆ™^˜\™XTØÛÝ][™Ð\ÜÚYÛ›Y[ÈH\ÜÚYÛ›Y[ËœÛXÙJ
NÃBˆÙ]ÛXŠ™^
K˜˜[[˜ÙHOH\ÜÚYÛ›Y[ÛÜÝÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ]SX™[
ÛÛ[Z\ÜÚ[Û™Y]JKX™[ˆ	ÜØÛÜVÌKÕ\\Ø\ÙJ
_IÜØÛÜKœÛXÙJJ_HØÛÝ][™È0­È	Ý\™Ù]X™[X[[Ý[ˆX\ÜÚYÛ›Y[ÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÈYˆ\™XK\ØÛÝ]\Ý\IÚYX]Nˆ]SX™[
ÛÛ[Z\ÜÚ[Û™Y]JKXY[™NˆØÛÝ]È™YÚ[ˆÛÜšÈ[ˆ	Ý\™Ù]X™[X›ÙNˆH	ÜØÛÜ_H\ÜÚYÛ›Y[\È^XÝYÈ™\Ü[ˆ	Ù^\ßHØ[YH^\Ëˆ]Èš[™[™ÜÈÚ[Y[YžH^Y\œÈ›Üˆ[™]šYX[›ÛÝË]\È˜][™ÜÈ\™H›Ý[˜ÛYY[[XXÚ^Y\ˆ\È\ÜÙ\ÜÙY˜\Nˆ˜ÛXˆ‹[˜›ÞØ]YÛÜžNˆ”ØÛÝ][™È‹[˜›Þ›Ý]Nˆ˜[œÙ™\œÈˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÚYÛ–[Ý]^Y\ŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆYˆ
YÙ]ØÛÝ][™Ô™\Ü
Ø\™Y\‹^Y\’Y
HØ\™Y\‹œ™]\™Y^Y\’YÏËš[˜ÛY\Ê^Y\’Y
HØ\™Y\‹œ^Y\œËœÛÛYJ
^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y	‰ˆ^Y\‹œ™]\™Y
JH™]\›ˆØ\™Y\ŽÃBˆ]›ÜÜXÝH™^œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
NÃBˆYˆ
\›ÜÜXÝ
HÃBˆÛÛœÝÛÜ›^Y\ˆHÙ]ÛÜ›^Y\‘]Z[Ê^Y\’Y
NÃBˆYˆ
ÛÜ›^Y\ŠHÃBˆ›ÜÜXÝHÛÜ›^Y\•Ô^Y\ŠÛÜ›^Y\ŠNÃBˆ™^œ^Y\œËœ\Ú
›ÜÜXÝ
NÃBˆCBˆCBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
\›ÜÜXÝ›ÜÜXÝ˜YÙHHN›ÜÜXÝ˜ÛX’YOOHÛX‹šY
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™YHHÌ
È›ÜÜXÝ˜YÙH
ˆ×ÍL
ÈÛX‹˜XØY[^S]™[
ˆÌÃBˆYˆ
ÛX‹˜˜[[˜ÙH™YJH™]\›ˆØ\™Y\ŽÃBˆ›ÜÜXÝ˜ÛX’YHÛX‹šYÃBˆ›ÜÜXÝœÜ]XY]™[HÜ]XY]™[›ÜYÙJ›ÜÜXÝ˜YÙJNÃBˆ›ÜÜXÝ˜ÛÛ˜XÝYX\œÈH›ÜÜXÝ˜YÙHHMˆÈˆˆÃBˆ›ÜÜXÝØYÙHH›ÜÜXÝ˜YÙHHMˆÈX]œ›Ý[™
›ÜÜXÝ›Ý™\˜[
ˆŠHˆÃBˆ›ÜÜXÝ›[Ü˜[HHÎÃBˆ›ÜÜXÝ›X[˜YÙ\”˜\ÜHNÃBˆ›ÜÜXÝ˜ÛX’\ÝÜžHÏÏH×NÃBˆ›ÜÜXÝ˜ÛX’\ÝÜžK™›Ü‘XXÚ

™XÛÜ™
HOˆÈYˆ
™XÛÜ™ÔÙX\ÛÛˆOOH[
H™XÛÜ™ÔÙX\ÛÛˆH™^œÙX\ÛÛŽÈJNÃBˆ›ÜÜXÝ˜ÛX’\ÝÜžKœ\Ú
ÈÛX’YˆÛX‹šYÛX“˜[YNˆ	ØÛX‹›˜[Y_HXØY[^XÛÝ[žNˆÛX‹˜ÛÝ[žKœ›ÛTÙX\ÛÛŽˆ™^œÙX\ÛÛ‹ÔÙX\ÛÛŽˆ[Ü]XY]™[ˆ›ÜÜXÝœÜ]XY]™[\X\˜[˜Ù\ÎˆÛØ[Îˆ\ÜÚ\ÝÎˆÛX[”ÚY]ÎˆJNÃBˆ›ÜÜXÝ˜XØY[^R\ÝÜžHÏÏH×NÃBˆ›ÜÜXÝ˜XØY[^R\ÝÜžKœ\Ú
ÈÙX\ÛÛŽˆ™^œÙX\ÛÛ‹YÙNˆ›ÜÜXÝ˜YÙKÜ]XY]™[ˆ›ÜÜXÝœÜ]XY]™[XØY[^S]™[ˆÛX‹˜XØY[^S]™[JNÃBˆÛX‹˜˜[[˜ÙHOH™YNÃBˆÛÛœÝšX[HÙ]^Y\•šX[
™^^Y\’Y
NÃBˆYˆ
šX[ËœÝ]\ÈOOHÛÛ\]HŠHšX[œÝ]\ÈH”ÚYÛ™YŽÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆXØY[^H™YÚ\Ý˜][Ûˆ0­È	Ü›ÜÜXÝ›˜[Y_X[[Ý[ˆY™YHJNÃBˆ™^›™]ÜË[œÚY
ÈYˆ[Ý]\ÚYÛ‹IÜ›ÜÜXÝšYX]Nˆ•Ù^H‹XY[™Nˆ	Ü›ÜÜXÝ›˜[Y_H›Ú[œÈH	ØÛX‹›˜[Y_HXØY[^X›ÙNˆH	Ü›ÜÜXÝ˜YÙ_K^YX\‹[Û›ÜÜXÝÚYÛœÈH	Ü›ÜÜXÝ˜YÙHHMˆÈœØÚÛ\œÚ\YÜ™Y[Y[ˆˆž[Ý]]™[ÜY[™YÚ\Ý˜][ÛˆŸK˜\Nˆ˜[œÙ™\ˆˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ][Ý]˜Z[š[™ÊØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë›ØÝ\ÎˆÝš[™ÊHÃBˆYˆ
URS’S‘×ÓÔSÓ”Ëš[˜ÛY\Ê›ØÝ\ÊJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOH™^˜ÛX’Y	‰ˆ][K˜YÙHŒJNÃBˆYˆ
\^Y\ŠH™]\›ˆØ\™Y\ŽÃBˆ^Y\‹˜Z[š[™Ñ›ØÝ\ÈH›ØÝ\ÎÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\•˜Z[š[™ÊØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë›ØÝ\ÎˆÝš[™ÊHÃBˆYˆ
URS’S‘×ÓÔSÓ”Ëš[˜ÛY\Ê›ØÝ\ÊJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOH™^˜ÛX’Y
NÃBˆYˆ
\^Y\ŠH™]\›ˆØ\™Y\ŽÃBˆ^Y\‹˜Z[š[™Ñ›ØÝ\ÈH›ØÝ\ÎÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\”›ÛJØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë›ÛNˆÝš[™ÊHÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOH™^˜ÛX’Y
NÃBˆYˆ
\^Y\ˆTÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê›ÛH\ÈXÝXØ[›ÛJH^Y\‹œ›ÛHOOH›ÛJH™]\›ˆØ\™Y\ŽÃBˆ^Y\‹œ›ÛHH›ÛNÃBˆ^Y\‹œ›ÛQ˜[Z[X\š]HHX]›X^
K
^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJHH
NÃBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\’[™]šYX[[œÝXÝ[ÛŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë[œÝXÝ[ÛŽˆÝš[™ÊHÃBˆÛÛœÝ^Y\ˆHØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ][K˜YÙHHMŠNÃBˆYˆ
\^Y\ˆTÔÒUSÓ—ÒS”Õ•PÕSÓ—ÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê[œÝXÝ[Ûˆ\È^Y\•XÝXØ[[œÝXÝ[ÛŠJH™]\›ˆØ\™Y\ŽÃBˆYˆ
Ù]^Y\’[™]šYX[[œÝXÝ[ÛŠØ\™Y\‹^Y\’Y
HOOH[œÝXÝ[ÛŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^š[™]šYX[[œÝXÝ[ÛœÈÏÏHßNÃBˆ™^š[™]šYX[[œÝXÝ[ÛœÖÜ^Y\’YHHÈ[œÝXÝ[ÛŽˆ[œÝXÝ[Ûˆ\È^Y\•XÝXØ[[œÝXÝ[Û‹˜[Z[X\š]Nˆ[œÝXÝ[ÛˆOOH˜[[˜ÙYˆÈMHˆˆNÃBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB‹ÊŠˆØ]™HHÝ\œ™[X]Ú[ˆ\ÈH™]\ØX›H˜[YYÞ\Ý[KˆZYÚ™\Ù]È\™HÙ\\ˆØ\™Y\‹ˆ
‹ÃB™^Ü[˜Ý[ÛˆØ]™UXÝXØ[Þ\Ý[JØ\™Y\ŽˆØ\™Y\‹™\]Y\ÝY˜[YNˆÝš[™Ë™\XÙRYÎˆÝš[™ÊHÃBˆÛÛœÝ˜[YHH™\]Y\ÝY˜[YKš[J
Kœ™\XÙJ×ÊËÙËˆŠKœÛXÙJÍŠNÃBˆYˆ
[˜[YJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝÞ\Ý[\ÈHØ\™Y\‹XÝXØ[Þ\Ý[\ÈÏÈ×NÃBˆÛÛœÝ^\Ý[™ÈHÞ\Ý[\Ë™š[™

Þ\Ý[JHOˆÞ\Ý[KšYOOH™\XÙRY
NÃBˆYˆ
Y^\Ý[™È	‰ˆÞ\Ý[\Ë›[™ÝH
H™]\›ˆØ\™Y\ŽÃBˆYˆ
Þ\Ý[\ËœÛÛYJ
Þ\Ý[JHOˆÞ\Ý[KšYOOH^\Ý[™ÏËšY	‰ˆÞ\Ý[K›˜[YKÓØØ[SÝÙ\Ø\ÙJ
HOOH˜[YKÓØØ[SÝÙ\Ø\ÙJ
JJH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝX[˜YÙY^Y\œÈH™]ÈÙ]
Ø\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMŠK›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆÛÛœÝ[™]\HË‹‹›™]ÈÙ]
Ø\™Y\‹›[™]\™š[\Š
^Y\’Y
HOˆX[˜YÙY^Y\œËš\Ê^Y\’Y
JJWKœÛXÙJLJNÃBˆ]YH^\Ý[™ÏËšYÏÈ	ØØ\™Y\‹šYK]XÝXËIØØ\™Y\‹œÙX\ÛÛŸKIØØ\™Y\‹œ›Ý[™KIÜÞ\Ý[\Ë›[™Ý
È_XÃBˆ›Üˆ
]ÝY™š^HŽÈY^\Ý[™È	‰ˆÞ\Ý[\ËœÛÛYJ
Þ\Ý[JHOˆÞ\Ý[KšYOOHY
NÈÝY™š^
ÏHJHYH	ØØ\™Y\‹šYK]XÝXËIØØ\™Y\‹œÙX\ÛÛŸKIØØ\™Y\‹œ›Ý[™KIÜÞ\Ý[\Ë›[™Ý
È_KIÜÝY™š^XÃBˆÛÛœÝÞ\Ý[NˆXÝXØ[Þ\Ý[HHÃBˆYBˆ˜[YKBˆØ]™YÙX\ÛÛŽˆØ\™Y\‹œÙX\ÛÛ‹BˆØ]™Y›Ý[™ˆØ\™Y\‹œ›Ý[™Bˆ›Ü›X][ÛŽˆØš™XÝš\ÓÝÛŠ“Ô“PUSÓ”ËØ\™Y\‹™›Ü›X][ÛŠHÈØ\™Y\‹™›Ü›X][ÛˆˆLËLÈ‹BˆY[[]NˆÈØ]][Ý\È‹˜[[˜ÙY‹]XÚÚ[™È—Kš[˜ÛY\ÊØ\™Y\‹›Y[[]JHÈØ\™Y\‹›Y[[]H\ÈXÝXØ[Þ\Ý[VÈ›Y[[]H—Hˆ˜[[˜ÙY‹BˆÝ[Nˆ“ÓÕSÔÕSTËš[˜ÛY\ÊØ\™Y\‹œÝ[H\È›ÛÝ˜[Ý[JHÈØ\™Y\‹œÝ[H\È›ÛÝ˜[Ý[Hˆ”ÜÜÙ\ÜÚ[Ûˆ‹Bˆ™\ÜÚ[™Ò[[œÚ]NˆX]›X^
X]›Z[ŠLX]œ›Ý[™
Ø\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈMJJJKBˆY™[œÚ]™S[™NˆX]›X^
X]›Z[ŠLX]œ›Ý[™
Ø\™Y\‹™Y™[œÚ]™S[™HÏÈL
JJKBˆ\ÜÚ[™Õ[\ÎˆX]›X^
X]›Z[ŠLX]œ›Ý[™
Ø\™Y\‹œ\ÜÚ[™Õ[\ÈÏÈL
JJKBˆ]XÚÚ[™ÕÚYˆX]›X^
X]›Z[ŠLX]œ›Ý[™
Ø\™Y\‹˜]XÚÚ[™ÕÚYÏÈL
JJKBˆXÝXØ[˜[Z[X\š]NˆX]›X^
X]›Z[ŠLX]œ›Ý[™
Ø\™Y\‹XÝXØ[˜[Z[X\š]HÏÈMJJJKBˆ[™]\Bˆ^Y\”ÜÚ][ÛœÎˆØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ™[šY\ÊØ\™Y\‹œ^Y\”ÜÚ][ÛœÈÏÈßJK™š[\Š
ÚÙ^KÚ[JHOˆÃBˆÛÛœÝÜ\ÙK^Y\’YHHÙ^KœÜ]
ŸŠNÃBˆ™]\›ˆÈ’[ˆÜÜÙ\ÜÚ[Ûˆ‹“Ý]ÙˆÜÜÙ\ÜÚ[Ûˆ—Kš[˜ÛY\Ê\ÙJH	‰ˆX[˜YÙY^Y\œËš\Ê^Y\’Y
H	‰ˆ[X™\‹š\Ñš[š]JÚ[Ëž
H	‰ˆ[X™\‹š\Ñš[š]JÚ[ËžJNÃBˆJK›X\

ÚÙ^KÚ[JHOˆÚÙ^KÈˆX]œ›Ý[™
Ú[ž
KNˆX]œ›Ý[™
Ú[žJHWJJKBˆ^Y\”›Û\ÎˆØš™XÝ™œ›ÛQ[šY\ÊØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆX[˜YÙY^Y\œËš\Ê^Y\‹šY
H	‰ˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê^Y\‹œ›ÛH\ÈXÝXØ[›ÛJJK›X\

^Y\ŠHOˆÜ^Y\‹šY^Y\‹œ›ÛHWJJKBˆ^Y\”›ÛQ˜[Z[X\š]NˆØš™XÝ™œ›ÛQ[šY\ÊØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆX[˜YÙY^Y\œËš\Ê^Y\‹šY
H	‰ˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê^Y\‹œ›ÛH\ÈXÝXØ[›ÛJJK›X\

^Y\ŠHOˆÜ^Y\‹šYX]›X^
X]›Z[ŠLX]œ›Ý[™
^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJJJWJJKBˆ[™]šYX[[œÝXÝ[ÛœÎˆØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ™[šY\ÊØ\™Y\‹š[™]šYX[[œÝXÝ[ÛœÈÏÈßJK™š[\Š
Ü^Y\’Y[—JHOˆX[˜YÙY^Y\œËš\Ê^Y\’Y
H	‰ˆÔÒUSÓ—ÒS”Õ•PÕSÓ—ÓÔSÓ”ÖØØ\™Y\‹œ^Y\œË™š[™

^Y\ŠHOˆ^Y\‹šYOOH^Y\’Y
HKœÜÚ][Û—Kš[˜ÛY\Ê[‹š[œÝXÝ[ÛŠJK›X\

Ü^Y\’Y[—JHOˆÜ^Y\’YÈ‹‹œ[ˆWJJKBˆÙ]YXÙT[ŽˆÙ]Ù]YXÙT[ŠÈ‹‹˜Ø\™Y\‹[™]\JKBˆNÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^XÝXØ[Þ\Ý[\ÈH^\Ý[™ÈÈÞ\Ý[\Ë›X\

][JHOˆ][KšYOOH^\Ý[™ËšYÈÞ\Ý[Hˆ][JHˆË‹‹œÞ\Ý[\ËÞ\Ý[WNÃBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYHÞ\Ý[KšYÃBˆ™]\›ˆ™^ÃBŸCBƒB‹ÊŠˆ™\ÝÜ™HHXÝXØ[Þ\Ý[H[™™\XÙH[˜]˜Z[X›HÝ\\œÈÚ]š]]˜Z[X›HÜ]XY^Y\œËˆ
‹ÃB™^Ü[˜Ý[ÛˆØYXÝXØ[Þ\Ý[JØ\™Y\ŽˆØ\™Y\‹Þ\Ý[RYˆÝš[™ÊHÃBˆÛÛœÝÞ\Ý[HHØ\™Y\‹XÝXØ[Þ\Ý[\ÏË™š[™

][JHOˆ][KšYOOHÞ\Ý[RY
NÃBˆYˆ
\Þ\Ý[JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ]˜Z[X›HHØ\™Y\‹œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOHØ\™Y\‹˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMˆ	‰ˆ
^Y\‹š[š\žUÙYZÜÔ™[XZ[š[™ÈÏÈ
HH	‰ˆ
^Y\‹œÝ\Ü[œÚ[Û“X]Ú\Ô™[XZ[š[™ÈÏÈ
HH
NÃBˆÛÛœÝÛÝÈHÙ]›Ü›X][Û”ÛÝÊÞ\Ý[K™›Ü›X][ÛŠNÃBˆÛÛœÝÙ[XÝYH™]ÈÙ]Ýš[™ÏŠ
NÃBˆÛÛœÝ[™]\HÛÝË›X\

ÛÝÜÚ][Û‹[™^
HOˆÃBˆÛÛœÝ™Y™\œ™YH]˜Z[X›K™š[™

^Y\ŠHOˆ^Y\‹šYOOHÞ\Ý[K›[™]\Ú[™^H	‰ˆ\Ù[XÝYš\Ê^Y\‹šY
JNÃBˆÛÛœÝ™\XÙ[Y[H™Y™\œ™YÏÈ]˜Z[X›K™š[\Š
^Y\ŠHOˆ\Ù[XÝYš\Ê^Y\‹šY
JKœÛÜ

KŠHOˆ[X™\Š‹œÜÚ][ÛˆOOHÛÝÜÚ][ÛŠHH[X™\ŠKœÜÚ][ÛˆOOHÛÝÜÚ][ÛŠH‹›Ý™\˜[HK›Ý™\˜[K›˜[YK›ØØ[PÛÛ\\™J‹›˜[YJJVÌNÃBˆYˆ
™\XÙ[Y[
HÙ[XÝY˜Y
™\XÙ[Y[šY
NÃBˆ™]\›ˆ™\XÙ[Y[ËšYÃBˆJK™š[\Š
^Y\’Y
Nˆ^Y\’Y\ÈÝš[™ÈOˆ›ÛÛX[Š^Y\’Y
JNÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^™›Ü›X][ÛˆHÞ\Ý[K™›Ü›X][ÛŽÃBˆ™^›Y[[]HHÞ\Ý[K›Y[[]NÃBˆ™^œÝ[HHÞ\Ý[KœÝ[NÃBˆ™^œ™\ÜÚ[™Ò[[œÚ]HHÞ\Ý[Kœ™\ÜÚ[™Ò[[œÚ]NÃBˆ™^™Y™[œÚ]™S[™HHÞ\Ý[K™Y™[œÚ]™S[™NÃBˆ™^œ\ÜÚ[™Õ[\ÈHÞ\Ý[Kœ\ÜÚ[™Õ[\ÎÃBˆ™^˜]XÚÚ[™ÕÚYHÞ\Ý[K˜]XÚÚ[™ÕÚYÃBˆ™^XÝXØ[˜[Z[X\š]HHÞ\Ý[KXÝXØ[˜[Z[X\š]NÃBˆ™^›[™]\H[™]\ÃBˆ™^œ^Y\”ÜÚ][ÛœÈHØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ™[šY\ÊÞ\Ý[Kœ^Y\”ÜÚ][ÛœÊK™š[\Š
ÚÙ^WJHOˆ[™]\š[˜ÛY\ÊÙ^KœÜ]
ŸŠVÌWJJJNÃBˆÛÛœÝX[˜YÙYÙ[š[Ü’YÈH™]ÈÙ]
™^œ^Y\œË™š[\Š
^Y\ŠHOˆ^Y\‹˜ÛX’YOOH™^˜ÛX’Y	‰ˆ^Y\‹˜YÙHHMŠK›X\

^Y\ŠHOˆ^Y\‹šY
JNÃBˆ™^š[™]šYX[[œÝXÝ[ÛœÈHØš™XÝ™œ›ÛQ[šY\ÊØš™XÝ™[šY\ÊÞ\Ý[Kš[™]šYX[[œÝXÝ[ÛœÊK™š[\Š
Ü^Y\’YJHOˆX[˜YÙYÙ[š[Ü’YËš\Ê^Y\’Y
JK›X\

Ü^Y\’Y[—JHOˆÜ^Y\’YÈ‹‹œ[ˆWJJNÃBˆ›Üˆ
ÛÛœÝÜ^Y\’Y›ÛWHÙˆØš™XÝ™[šY\ÊÞ\Ý[Kœ^Y\”›Û\ÊJHÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆX[˜YÙYÙ[š[Ü’YËš\Ê][KšY
JNÃBˆYˆ
\^Y\ŠHÛÛ[YNÃBˆYˆ
›ÛH	‰ˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê›ÛH\ÈXÝXØ[›ÛJJHÃBˆ^Y\‹œ›ÛHH›ÛH\ÈXÝXØ[›ÛNÃBˆ^Y\‹œ›ÛQ˜[Z[X\š]HHÞ\Ý[Kœ^Y\”›ÛQ˜[Z[X\š]VÜ^Y\’YHÏÈ^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMNÃBˆCBˆCBˆ™^œÙ]YXÙT[ˆHÙ]Ù]YXÙT[ŠÈ‹‹›™^Ù]YXÙT[ŽˆÞ\Ý[KœÙ]YXÙT[ˆJNÃBˆ™^˜XÝ]™UXÝXØ[Þ\Ý[RYHÞ\Ý[KšYÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ[]UXÝXØ[Þ\Ý[JØ\™Y\ŽˆØ\™Y\‹Þ\Ý[RYˆÝš[™ÊHÃBˆYˆ
XØ\™Y\‹XÝXØ[Þ\Ý[\ÏËœÛÛYJ
Þ\Ý[JHOˆÞ\Ý[KšYOOHÞ\Ý[RY
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^XÝXØ[Þ\Ý[\ÈH™^XÝXØ[Þ\Ý[\ÈK™š[\Š
Þ\Ý[JHOˆÞ\Ý[KšYOOHÞ\Ý[RY
NÃBˆYˆ
™^˜XÝ]™UXÝXØ[Þ\Ý[RYOOHÞ\Ý[RY
H™^˜XÝ]™UXÝXØ[Þ\Ý[RYH[ÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ›Û[ÝV[Ý]
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆÛÛœÝ^Y\ˆH™^œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y	‰ˆ][K˜ÛX’YOOH™^˜ÛX’Y	‰ˆ][K˜YÙHHMˆ	‰ˆ][K˜YÙHŒJNÃBˆYˆ
\^Y\ŠH™]\›ˆØ\™Y\ŽÃBˆYˆ
^Y\‹œÜ]XY]™[OOH‘š\œÝX[HŠH™]\›ˆØ\™Y\ŽÃBˆYˆ
^Y\‹œÜ]XY]™[OOH•LNˆ	‰ˆ^Y\‹˜YÙHHMŠH^Y\‹œÜ]XY]™[H”™\Ù\™\ÈŽÃBˆ[ÙHYˆ
^Y\‹œÜ]XY]™[OOH”™\Ù\™\Èˆ	‰ˆ^Y\‹˜YÙHHN
H^Y\‹œÜ]XY]™[H‘š\œÝX[HŽÃBˆ[ÙH™]\›ˆØ\™Y\ŽÃBˆ^Y\‹˜ÛÛ˜XÝYX\œÈHX]›X^
Ë^Y\‹˜ÛÛ˜XÝYX\œÊNÃBˆ^Y\‹ØYÙHHX]›X^
^Y\‹ØYÙKX]œ›Ý[™
^Y\‹›Ý™\˜[
ˆ
^Y\‹œÜ]XY]™[OOH‘š\œÝX[HˆÈˆLŠJJNÃBˆÛÛœÝÝ\œ™[H^Y\‹˜ÛX’\ÝÜžOË™š[™

™XÛÜ™
HOˆ™XÛÜ™˜ÛX’YOOH™^˜ÛX’Y	‰ˆ™XÛÜ™ÔÙX\ÛÛˆOOH[
NÃBˆYˆ
Ý\œ™[
HÝ\œ™[œÜ]XY]™[H^Y\‹œÜ]XY]™[ÃBˆYˆ
^Y\‹˜XØY[^R\ÝÜžOË˜]
LJOËœÜ]XY]™[OOH^Y\‹œÜ]XY]™[
H^Y\‹˜XØY[^R\ÝÜžOËœ\Ú
ÈÙX\ÛÛŽˆ™^œÙX\ÛÛ‹YÙNˆ^Y\‹˜YÙKÜ]XY]™[ˆ^Y\‹œÜ]XY]™[XØY[^S]™[ˆÙ]ÛXŠ™^
K˜XØY[^S]™[JNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÝ\ÝY][T›Ú™XÝ
Ø\™Y\ŽˆØ\™Y\‹˜[YNˆÝš[™ËÛÜÝˆ[X™\‹ÙYZÜÎˆ[X™\‹\Ü˜Y\Îˆ\X[ÝY][OŠHÃBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆYˆ
ÛX‹œÝY][Kœ›Ú™XÝÛX‹˜›Ø\™\ÝÍHÛX‹˜˜[[˜ÙHÛÜÝ
ˆMJH™]\›ˆØ\™Y\ŽÃBˆÛX‹˜˜[[˜ÙHOHÛÜÝÃBˆÛX‹˜[œÙ™\YÙ]HX]›X^
ÛX‹˜[œÙ™\YÙ]HX]œ›Ý[™
ÛÜÝ
ˆŒJJNÃBˆÛX‹œÝY][Kœ›Ú™XÝHÈ˜[YKÙYZÜÓYˆÙYZÜËÛÜÝ\Ü˜Y\ÈNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆÛÛœÝXÝ[Ûˆ0­È	Û˜[Y_X[[Ý[ˆXÛÜÝJNÃBˆ™^›™]ÜË[œÚY
ÈYˆÛÜšÜËIÑ]K››ÝÊ
_X]Nˆ•Ù^H‹XY[™NˆÛÜšÈÝ\ÈÛˆ	Û˜[Y_X›ÙNˆH›Ø\™\›Ý™\ÈH	ÝÙYZÜßK]ÙYZÈ›Ú™XÝ›Üˆ	Ù›Ü›X][Û™^JÛÜÝ
_K˜\NˆœÝY][HˆJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ\Ü˜YPÛX‘˜XÚ[]JØ\™Y\ŽˆØ\™Y\‹˜XÚ[]Nˆ˜XØY[^S]™[ˆ˜Z[š[™Ó]™[ˆœØÛÝ]]™[ŠHÃBˆÛÛœÝ™^ˆØ\™Y\ˆHÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝÛXˆHÙ]ÛXŠ™^
NÃBˆÛÛœÝ]™[HÛX–Ù˜XÚ[]WNÃBˆYˆ
]™[HŒ
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝšXÙHHÙ]ÛX‘˜XÚ[]U\Ü˜YPÛÜÝ
]™[˜XÚ[]JNÃBˆYˆ
ÛX‹˜˜[[˜ÙHšXÙJH™]\›ˆØ\™Y\ŽÃBˆÛX–Ù˜XÚ[]WH
ÏHNÃBˆÛX‹˜˜[[˜ÙHOHšXÙNÃBˆ™^™š[˜[˜ÙK[œÚY
È]Nˆ•Ù^H‹X™[ˆ˜XÚ[]H[™\ÝY[0­È	Ù˜XÚ[]Kœ™\XÙJ“]™[‹ˆŠ_X[[Ý[ˆ\šXÙHJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]ÛX‘˜XÚ[]U\Ü˜YPÛÜÝ
Ý\œ™[]™[ˆ[X™\‹˜XÚ[]Nˆ˜XØY[^S]™[ˆ˜Z[š[™Ó]™[ˆœØÛÝ]]™[ŠHÃBˆÛÛœÝ˜\ÙHH˜XÚ[]HOOHœØÛÝ]]™[ˆÈMŒÌˆŒWÌÃBˆÛÛœÝ™^]™[HX]›X^
KX]™›ÛÜŠÝ\œ™[]™[
H
ÈJNÃBˆÛÛœÝ›ÙÜ™\ÜÚ[ÛˆH™^]™[HMCBˆÈX]œÝÊ™^]™[KŒÍJCBˆˆX]œÝÊMKKŒÍJH
ˆX]œÝÊ‹Œ‹™^]™[HMJNÃBˆ™]\›ˆX]œ›Ý[™
˜\ÙH
ˆ›ÙÜ™\ÜÚ[ÛˆÈL
H
ˆLÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]X[˜YÙ\’›Ø•˜XØ[˜ÚY\ÊØ\™Y\ŽˆØ\™Y\ŠHÃBˆYˆ
XØ\™Y\‹[™[\ÞYYØ\™Y\‹›ÝÛ™\œÚ\Ø\™Y\ŠH™]\›ˆ×NÃBˆÛÛœÝ›Ü›Y\ÛXˆHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHØ\™Y\‹˜ÛX’Y
NÃBˆYˆ
Y›Ü›Y\ÛXŠH™]\›ˆ×NÃBˆÛÛœÝÝ\œ™[Y\ˆHXYÝYQYš[š][ÛŠ›Ü›Y\ÛX‹›XYÝYRY
KY\ŽÃBˆ™]\›ˆØ\™Y\‹˜ÛXœÃBˆ™š[\Š
ÛXŠHOˆÃBˆYˆ
ÛX‹šYOOH›Ü›Y\ÛX‹šYÛX‹˜ÛÝ[žHOOH›Ü›Y\ÛX‹˜ÛÝ[žJH™]\›ˆ˜[ÙNÃBˆÛÛœÝY\ˆHXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
KY\ŽÃBˆ™]\›ˆY\ˆHÝ\œ™[Y\ˆ	‰ˆY\ˆHÝ\œ™[Y\ˆ
ÈH	‰ˆÛX‹œ™\]][ÛˆHØ\™Y\‹›X[˜YÙ\”™\]][Ûˆ
ÈŽÃBˆJCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÃBˆÛÛœÝš\œÝY\ˆHXYÝYQYš[š][ÛŠš\œÝ›XYÝYRY
KY\ŽÃBˆÛÛœÝÙXÛÛ™Y\ˆHXYÝYQYš[š][ÛŠÙXÛÛ™›XYÝYRY
KY\ŽÃBˆ™]\›ˆš\œÝY\ˆHÙXÛÛ™Y\ˆÙXÛÛ™œ™\]][ÛˆHš\œÝœ™\]][Ûˆš\œÝ›˜[YK›ØØ[PÛÛ\\™JÙXÛÛ™›˜[YJNÃBˆJCBˆœÛXÙJŠNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]›Ø’[\šY]Ô]Y\Ý[ÛœÊØ\™Y\ŽˆØ\™Y\ŠNˆ›Ø’[\šY]Ô]Y\Ý[Û–×HÃBˆÛÛœÝ™]š[Ý\ÈHØ\™Y\‹›X[˜YÙ\Ø\™Y\’\ÝÜžOË˜]
LJOË˜ÛX“˜[YCBˆÏÈØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHØ\™Y\‹˜ÛX’Y
OË›˜[YCBˆÏÈž[Ý\ˆ™]š[Ý\ÈÛXˆŽÃBˆ™]\›ˆÃBˆÈ›Û\ˆÚ]Y[Ý\ˆ[YH]	Ü™]š[Ý\ßHXXÚ[ÝOØÜ[ÛœÎˆÞÈX™[ˆ’HØ[ˆÚÝÈÝÈ^HÛÜšÈ[\›Ý™YHÛX‹]™[ˆÚ[ˆ™\ÛÝ\˜Ù\ÈÙ\™HYÚˆ‹ØÛÜ™NˆLKÈX™[ˆ’HX\›™Yœ›ÛHH^\šY[˜ÙH[™Ú[›ØÝ\ÈÛˆH™^Ú[[™ÙKˆ‹ØÛÜ™NˆÈKÈX™[ˆ•HÛXˆXYHHÜ›Û™ÈXÚ\Ú[ÛœÎÈH™\Ý[ÈÙ\™H›Ý^H™\ÜÛœÚXš[]Kˆ‹ØÛÜ™NˆˆWHKBˆÈ›Û\ˆ•ÚH\™H[ÝH\Z[™È›Üˆ\È›ÛH]\ÈÚ[[ˆ[Ý\ˆØ\™Y\È‹Ü[ÛœÎˆÞÈX™[ˆ•HÛX‰ÜÈ]™[[™Øš™XÝ]™\Èš]^H™XÛÜ™[™™^Ý\ˆ‹ØÛÜ™NˆLKÈX™[ˆ’HØ[ÈÙ]˜XÚÈ[ÈÛÜšÈ[™›Ý™H^\Ù[ˆÝ™\ˆ[YKˆ‹ØÛÜ™NˆÈKÈX™[ˆ’H^XÝHšYÙÙ\ˆÛXˆÈ\™HYH[[YYX][Kˆ‹ØÛÜ™NˆHWHKBˆÈ›Û\ˆ’ÝÈÛÝ[[ÝH\›ØXÚ[Ý\ˆš\œÝ[ÛÚ]HÜ]XYÈ‹Ü[ÛœÎˆÞÈX™[ˆ\ÜÙ\ÜÈHÜ]XY\Ý[ˆÈXY\œËÙ]ÛX\ˆÝ[™\™È[™Z[Û™HÛÚ\™[[‹ˆ‹ØÛÜ™NˆLKÈX™[ˆ”Ý\Ú]HÚ[\HÞ\Ý[H[™XZÙHYX\Ý\™YÚ[™Ù\ÈY\ˆÙYZ[™ÈHX[H^Kˆ‹ØÛÜ™NˆKÈX™[ˆ”™\XÙHH^\Ý[™È\›ØXÚ[[YYX][K™YØ\™\ÜÈÙˆH^Y\œËˆ‹ØÛÜ™NˆÈWHKBˆÈ›Û\ˆ•Ú]ÛÝ[[ÝHÙ™™\ˆ\ÈÛXˆ™^[Û™X]Ú^H™\Ý[ÏÈ‹Ü[ÛœÎˆÞÈX™[ˆHÛX\ˆY[]K^Y\ˆÜ›ÝÝ[™Û™\Ý[YÛ›Y[Ú]H›Ø\™ˆ‹ØÛÜ™NˆLKÈX™[ˆ’\™ÛÜšËÜ™Ø[š\Ø][Ûˆ[™HÚ[[™Û™\ÜÈÈX\›ˆHÛX‹ˆ‹ØÛÜ™NˆKÈX™[ˆH›ÛZ\ÙHÙˆ›Û[Ý[ÛˆÜˆH]H[ˆ^Hš\œÝÙX\ÛÛ‹ˆ‹ØÛÜ™NˆˆWHKBˆÈ›Û\ˆ’ÝÈÈ[ÝHZ[\ÝÚ]Ù[š[Üˆ^Y\œÈ[™[Ý[™È›ÜÜXÝÏÈ‹Ü[ÛœÎˆÞÈX™[ˆ”Ù][™]šYX[›Û\ËÛÛ[][šXØ]HÛÛœÚ\Ý[H[™™]Ø\™›ÙÜ™\ÜËˆ‹ØÛÜ™NˆLKÈX™[ˆ•™X]]™\ž[Û™H˜Z\›H[™]˜Z[š[™È\™›Ü›X[˜Ù\ÈÝZYHÙ[XÝ[Û‹ˆ‹ØÛÜ™NˆKÈX™[ˆ•\ÙHHØ[YHY\ÜØYÙH[™›ÛH›Üˆ]™\žH^Y\‹ˆ‹ØÛÜ™NˆÈWHKBˆÈ›Û\ˆ–[Ý\ˆ™Y™\œ™YÞ\Ý[H\È™Z[™ÈÛÝ[\™YˆÚ]È[ÝHÏÈ‹Ü[ÛœÎˆÞÈX™[ˆ’ÙY\HX[IÜÈš[˜Ú\\È]Y\HX]Ú[ˆÈHÜÛ™[ˆ‹ØÛÜ™NˆLKÈX™[ˆ•\ÙHH˜[Z[X\ˆ[\›˜]]™H[™™]šY]ÈH]HY\ˆHX]Úˆ‹ØÛÜ™NˆKÈX™[ˆ“XZÙHÙ]™\˜[˜\ÝXÈÚ[™Ù\È\š[™ÈHX]ÚÚ]Ý]™\\˜][Û‹ˆ‹ØÛÜ™NˆÈWHKBˆÈ›Û\ˆ”™\Ý[È\›ˆYØZ[œÝ[ÝKˆÝÈÈ[ÝH™\ÜÛ™È‹Ü[ÛœÎˆÞÈX™[ˆ”™]šY]ÈH\™›Ü›X[˜Ù\ËÝÛˆ^HXÚ\Ú[ÛœÈ[™\™Ù]ÜXÚYšXÈ[\›Ý™[Y[Ëˆ‹ØÛÜ™NˆLKÈX™[ˆ”Ý^HØ[KÝ\ÜHÜ›Ý\[™XZÙHÛ™HÜˆÛÈ˜XÝXØ[Y\ÝY[Ëˆ‹ØÛÜ™NˆKÈX™[ˆ”X›XÛH›[YH^Y\œËÙ™šXÚX[È[™H›Ø\™ˆ‹ØÛÜ™NˆHWHKBˆÈ›Û\ˆ•HÛXˆ\ÈH[Z]Y™XÜZ]Y[YÙ]ˆÚ]\È[Ý\ˆš[Üš]OÈ‹Ü[ÛœÎˆÞÈX™[ˆ”Ý™[™Ý[ˆHšYÙÙ\ÝÙXZÛ™\ÜÈÚ]Y™›Ü™X›K›ÛK\ÜXÚYšXÈ™XÜZ]Y[ˆ‹ØÛÜ™NˆLKÈX™[ˆ•\ÙHHXØY[^H[™Ø[œÈÚ[H›ÝXÝ[™ÈHØYÙHÝXÝ\™Kˆ‹ØÛÜ™NˆHKÈX™[ˆ”Ü[™™^[Û™HYÙ]Ûˆ™\]][Ûˆ[Û™Kˆ‹ØÛÜ™NˆHWHKBˆÈ›Û\ˆ’ÝÈÚ[[ÝHÛÜšÈÚ]›Ý\›˜[\ÝÈY\ˆHY™šXÝ[™\Ý[È‹Ü[ÛœÎˆÞÈX™[ˆ™H\™XÝ›ÝXÝH^Y\œÈ[™^Z[ˆH™^Ý\ÈÚ]Ý]^Ý\Ù\Ëˆ‹ØÛÜ™NˆLKÈX™[ˆ’ÙY\ÛÛ[Y[ÈYX\Ý\™Y[™›ØÝ\ÈÛˆH™^š^\™Kˆ‹ØÛÜ™NˆKÈX™[ˆ”™Y\ÙH[XØÛÝ[Xš[]H[™]XÚÈH™\ÜËˆ‹ØÛÜ™NˆˆWHKBˆÈ›Û\ˆ•Ú]ÚÝ[Ý\Ü\œÈ^XÝœ›ÛH[Ý\ˆš\œÝÙX\ÛÛÈ‹Ü[ÛœÎˆÞÈX™[ˆÛÛ[Z]Y[[™H™XÛÙÛš\ØX›H[ŽÈ\™Ù]È\[™ÛˆÜ]XY[™™\ÛÝ\˜Ù\Ëˆ‹ØÛÜ™NˆLKÈX™[ˆÛÛ\]H[ˆ]™\žHX]Ú[™ÙY\HÛXˆ[Ýš[™È›ÜØ\™ˆ‹ØÛÜ™NˆKÈX™[ˆ‘ÝX\˜[YY›Û[Ý[Û‹™YØ\™\ÜÈÙˆHÜ]XYÜˆš[˜[˜Ù\Ëˆ‹ØÛÜ™NˆˆWHKBˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÝ\›Ø’[\šY]ÊØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆYˆ
YÙ]X[˜YÙ\’›Ø•˜XØ[˜ÚY\ÊØ\™Y\ŠKœÛÛYJ
ÛXŠHOˆÛX‹šYOOHÛX’Y
JH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^œ[™[™Ò›Ø’[\šY]ÈHÈÛX’Y]Y\Ý[Û’[™^ˆ[œÝÙ\œÎˆ×KÝ]\Îˆš[‹\›ÙÜ™\ÜÈˆNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ[œÝÙ\’›Ø’[\šY]Ô]Y\Ý[ÛŠØ\™Y\ŽˆØ\™Y\‹Ü[Û’[™^ˆ[X™\ŠHÃBˆÛÛœÝ[\šY]ÈHØ\™Y\‹œ[™[™Ò›Ø’[\šY]ÎÃBˆYˆ
Z[\šY]È[\šY]ËœÝ]\ÈOOHš[‹\›ÙÜ™\ÜÈŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ]Y\Ý[ÛˆHÙ]›Ø’[\šY]Ô]Y\Ý[ÛœÊØ\™Y\ŠVÚ[\šY]Ëœ]Y\Ý[Û’[™^NÃBˆYˆ
\]Y\Ý[ÛˆS[X™\‹š\Ò[YÙ\ŠÜ[Û’[™^
HÜ[Û’[™^Ü[Û’[™^H]Y\Ý[Û‹›Ü[ÛœË›[™Ý
H™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆÛÛœÝ[œÝÙ\œÈHË‹‹š[\šY]Ë˜[œÝÙ\œËÜ[Û’[™^NÃBˆÛÛœÝ]Y\Ý[Û’[™^H[\šY]Ëœ]Y\Ý[Û’[™^
ÈNÃBˆ™^œ[™[™Ò›Ø’[\šY]ÈH]Y\Ý[Û’[™^HÙ]›Ø’[\šY]Ô]Y\Ý[ÛœÊØ\™Y\ŠK›[™ÝBˆÈÈ‹‹š[\šY]Ë]Y\Ý[Û’[™^[œÝÙ\œËØÛÜ™Nˆ[œÝÙ\œËœ™YXÙJ
Ý[K[œÝÙ\‹[™^
HOˆÝ[H
ÈÙ]›Ø’[\šY]Ô]Y\Ý[ÛœÊØ\™Y\ŠVÚ[™^K›Ü[ÛœÖØ[œÝÙ\—KœØÛÜ™K
KÝ]\Îˆ[œÝXØÙ\ÜÙ[ˆCBˆˆÈ‹‹š[\šY]Ë]Y\Ý[Û’[™^[œÝÙ\œÈNÃBˆYˆ
™^œ[™[™Ò›Ø’[\šY]Ëœ]Y\Ý[Û’[™^HÙ]›Ø’[\šY]Ô]Y\Ý[ÛœÊØ\™Y\ŠK›[™Ý
HÃBˆÛÛœÝØÛÜ™HH™^œ[™[™Ò›Ø’[\šY]ËœØÛÜ™HÏÈÃBˆ™^œ[™[™Ò›Ø’[\šY]ËœÝ]\ÈHØÛÜ™HHˆÈ›Ù™™\™Yˆˆ[œÝXØÙ\ÜÙ[ŽÃBˆCBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[ÛˆXÛ[™R›Ø’[\šY]ÓÙ™™\ŠØ\™Y\ŽˆØ\™Y\ŠHÃBˆÛÛœÝ[\šY]ÈHØ\™Y\‹œ[™[™Ò›Ø’[\šY]ÎÃBˆYˆ
Z[\šY]È[\šY]ËœÝ]\ÈOOH›Ù™™\™YŠH™]\›ˆØ\™Y\ŽÃBˆÛÛœÝ™^HÝXÝ\™YÛÛ™JØ\™Y\ŠNÃBˆ™^œ[™[™Ò›Ø’[\šY]ÈHÈ‹‹š[\šY]ËÝ]\Îˆ™XÛ[™YˆNÃBˆ™]\›ˆ™^ÃBŸCBƒB™[˜Ý[ÛˆÛÛ\]SX[˜YÙ\\Ú[Y[
Ø\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆÛÛœÝ™^H›Ü›X[^™PØ\™Y\ŠØ\™Y\ŠNÃBˆ™^˜ÛX’YHÛX’YÃBˆ™^[™[\ÞYYH˜[ÙNÃBˆÛÛœÝ\Ú[YÛXˆHÙ]ÛXŠ™^
NÃBˆ\Ú[YÛX‹˜›Ø\™\ÝHX]›X^
\Ú[YÛX‹˜›Ø\™\ÝJNÃBˆ\Ú[YÛX‹œÝ\Ü\ÛÛ™šY[˜ÙHHX]›X^
\Ú[YÛX‹œÝ\Ü\ÛÛ™šY[˜ÙK
NÃBˆÛÛœÝ™]š[Ý\Ð\Ú[Y[HXÝ]™SX[˜YÙ\Ø\™Y\\Ú[Y[
™^
NÃBˆYˆ
™]š[Ý\Ð\Ú[Y[
H[™X[˜YÙ\Ø\™Y\\Ú[Y[
™^“[Ý™Y‹™^œ›Ý[™
NÃBˆ™^›X[˜YÙ\Ø\™Y\’\ÝÜžHÏÏH×NÃBˆ™^›X[˜YÙ\ÛÛ˜XÝHÜ™X]SX[˜YÙ\ÛÛ˜XÝ
\Ú[YÛX‹™^›X[˜YÙ\”™\]][Û‹™^œÙX\ÛÛŠNÃBˆ™^›X[˜YÙ\Ø\™Y\’\ÝÜžKœ\Ú
Ü™X]SX[˜YÙ\Ø\™Y\\Ú[Y[
™^šY\Ú[YÛX‹™^œÙX\ÛÛ‹™^œ›Ý[™™^›X[˜YÙ\Ø\™Y\’\ÝÜžK›[™Ý™^›X[˜YÙ\ÛÛ˜XÝ
JNÃBˆ™^œ™\ÜÝ\™HHX]›X^
X]›Z[ŠŒ
È
\Ú[YÛX‹œ™\]][ÛˆH™^›X[˜YÙ\”™\]][ÛŠH
ˆŒH
È
ŒˆH\Ú[YÛX‹˜›Ø\™\Ý
H
ˆŒN
JNÃBˆ™^œ™\ÜÔ™\ÜÝ\™HHLŽÃBˆ™^Ú[›\ÜÔ[ˆHÃBˆ™^XÝXØ[˜[Z[X\š]HHŽÃBˆ™^›X[˜YÙ\”›ÛZ\Ù\ÈH×NÃBˆ™^›X]Ú™\\˜][ÛˆH[™Yš[™YÃBˆ™^›X[˜YÙ\“X]™HH[ÃBˆ›Üˆ
ÛÛœÝ^Y\ˆÙˆ™^œ^Y\œË™š[\Š
][JHOˆ][K˜ÛX’YOOHÛX’Y	‰ˆ][K˜YÙHHMŠJHÃBˆ^Y\‹›X[˜YÙ\”˜\ÜHX]›X^
ÎX]›Z[ŠŒ‹L
È
™^›X[˜YÙ\”™\]][ÛˆHL
H
ˆŒŠJNÃBˆCBˆ™^›[™]\HÜ™X]TÝ\[™ÖJ™^œ^Y\œËÛX’Y™^™›Ü›X][ÛŠNÃBˆ™^œ[™[™Ò›Ø’[\šY]ÈH[ÃBˆ™^›™]ÜË[œÚY
ÈYˆ›Ø‹IÛ™^šYKIØÛX’YK\ÉÛ™^œÙX\ÛÛŸK\‰Û™^œ›Ý[™X]Nˆ]SX™[
Ù]Ø[[™\‘]J™^
JKXY[™Nˆ	Û™^›X[˜YÙ\ŸHZÙ\ÈÚ\™ÙH]	ÙÙ]ÛXŠ™^
K›˜[Y_X›ÙNˆH›Ø\™YÜ™YHHÛÛ˜XÝ›ÝYÚÙX\ÛÛˆ	Û™^›X[˜YÙ\ÛÛ˜XÝ™[™ÙX\ÛÛŸKÛÜ	Ù›Ü›X][Û™^J™^›X[˜YÙ\ÛÛ˜XÝÙYZÛUØYÙJ_H\ˆÙYZËÚ]HÜIÛ™^›X[˜YÙ\ÛÛ˜XÝ\™Ù]ÜÚ][ÛŸH\™Ù]˜\Nˆ˜ÛXˆ‹™[]YÛX’YÎˆØÛX’YHJNÃBˆ™]\›ˆ™^ÃBŸCBƒB™^Ü[˜Ý[Ûˆ\Q›Ü’›ØŠØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆÛÛœÝ[\šY]ÈHØ\™Y\‹œ[™[™Ò›Ø’[\šY]ÎÃBˆYˆ
XØ\™Y\‹[™[\ÞYYZ[\šY]È[\šY]Ë˜ÛX’YOOHÛX’Y[\šY]ËœÝ]\ÈOOH›Ù™™\™YˆYÙ]X[˜YÙ\’›Ø•˜XØ[˜ÚY\ÊØ\™Y\ŠKœÛÛYJ
ÛXŠHOˆÛX‹šYOOHÛX’Y
JH™]\›ˆØ\™Y\ŽÃBˆ™]\›ˆÛÛ\]SX[˜YÙ\\Ú[Y[
Ø\™Y\‹ÛX’Y
NÃBŸCBƒB™^Ü[˜Ý[Ûˆ›Ü›X][Û™^J[[Ý[ˆ[X™\‹ÛÛ\XÝH˜[ÙJHÃBˆ™]\›ˆ›Ü›X]Ø[YPÝ\œ™[˜ÞJ[[Ý[ÛÛ\XÝ
NÃBŸCBƒB™^Ü[˜Ý[Ûˆ›Ü›X]^Y\•˜[YJ[[Ý[ˆ[X™\ŠHÃBˆ™]\›ˆ›Ü›X][Û™^J[[Ý[YJNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]›Ü›X][Û”ÛÝÊ›Ü›X][ÛŽˆÝš[™ÊHÃBˆ™]\›ˆ“Ô“PUSÓ”ÖÙ›Ü›X][Û—HÏÈ“Ô“PUSÓ”ÖÈLËLÈ—NÃBŸCBƒB™^Ü\H[™]\ÜÚ][Û\ÜÙ\ÜÛY[HÃBˆ^Y\’YˆÝš[™ÎÃBˆ^Y\“˜[YNˆÝš[™ÎÃBˆ˜]\˜[ÜÚ][ÛŽˆÜÚ][ÛŽÃBˆ\ÜÚYÛ™YÜÚ][ÛŽˆÜÚ][ÛŽÃBˆš]ˆ[X™\ŽÃBˆZ\ÛX]ÚÙ]™\š]Nˆ[X™\ŽÃBŸNÃBƒB™^Ü[˜Ý[ÛˆÙ][™]\ÜÚ][Û”™\Ü
Ø\™Y\ŽˆØ\™Y\‹^Y\œÎˆ
^Y\ˆ[
V×HHš^\™VJØ\™Y\‹Ø\™Y\‹˜ÛX’Y
K›Ü›X][ÛˆHØ\™Y\‹™›Ü›X][ÛŠHÃBˆÛÛœÝÛÝÈHÙ]›Ü›X][Û”ÛÝÊ›Ü›X][ÛŠNÃBˆÛÛœÝ\ÜÙ\ÜÛY[Îˆ[™]\ÜÚ][Û\ÜÙ\ÜÛY[×HH^Y\œË™›]X\

^Y\‹[™^
HOˆÃBˆYˆ
\^Y\ŠH™]\›ˆ×NÃBˆÛÛœÝ\ÜÚYÛ™YÜÚ][ÛˆHÛÝÖÚ[™^HÏÈ^Y\‹œÜÚ][ÛŽÃBˆÛÛœÝ˜]\˜[ÜÚ][ÛˆH^Y\‹œÜÚ][ÛŽÃBˆÛÛœÝZ\ÛX]ÚÙ]™\š]HH˜]\˜[ÜÚ][ÛˆOOH\ÜÚYÛ™YÜÚ][ÛˆÈBˆˆ˜]\˜[ÜÚ][ÛˆOOH‘ÒÈˆÈCBˆˆ\ÜÚYÛ™YÜÚ][ÛˆOOH‘ÒÈˆÈNBˆˆ
˜]\˜[ÜÚ][ÛˆOOH‘Qˆˆ	‰ˆ\ÜÚYÛ™YÜÚ][ÛˆOOH‘•ÑŠH
˜]\˜[ÜÚ][ÛˆOOH‘•Ñˆ	‰ˆ\ÜÚYÛ™YÜÚ][ÛˆOOH‘QˆŠHÈBˆˆ˜]\˜[ÜÚ][ÛˆOOH“RQˆÈKˆKŽÃBˆ™]\›ˆÞÃBˆ^Y\’Yˆ^Y\‹šYBˆ^Y\“˜[YNˆ^Y\‹›˜[YKBˆ˜]\˜[ÜÚ][Û‹Bˆ\ÜÚYÛ™YÜÚ][Û‹Bˆš]ˆX]›X^
MKX]œ›Ý[™
LHZ\ÛX]ÚÙ]™\š]H
ˆJJKBˆZ\ÛX]ÚÙ]™\š]KBˆWNÃBˆJNÃBˆÛÛœÝ]™\˜YÙQš]H\ÜÙ\ÜÛY[Ë›[™ÝBˆÈX]œ›Ý[™
\ÜÙ\ÜÛY[Ëœ™YXÙJ
Ý[K\ÜÙ\ÜÛY[
HOˆÝ[H
È\ÜÙ\ÜÛY[™š]
HÈ\ÜÙ\ÜÛY[Ë›[™Ý
CBˆˆÃBˆÛÛœÝÝ[Ù]™\š]HH\ÜÙ\ÜÛY[Ëœ™YXÙJ
Ý[K\ÜÙ\ÜÛY[
HOˆÝ[H
È\ÜÙ\ÜÛY[›Z\ÛX]ÚÙ]™\š]K
NÃBˆ™]\›ˆÃBˆ]™\˜YÙQš]BˆÝ]Ù”ÜÚ][ÛŽˆ\ÜÙ\ÜÛY[Ë™š[\Š
\ÜÙ\ÜÛY[
HOˆ\ÜÙ\ÜÛY[›Z\ÛX]ÚÙ]™\š]Hˆ
K›[™ÝBˆX]Ú[˜[NˆX]œ›Ý[™
X]›Z[ŠNÝ[Ù]™\š]H
ˆÊH
ˆL
HÈLBˆ^Y\œÎˆ\ÜÙ\ÜÛY[ËBˆNÃBŸCBƒB˜ÛÛœÝS•T“USÓSÐÐT‘QT—ÓÔSÓ”ÈHÓÔ“ÐÓP—ÔÑQQË›X\

ÛXŠHOˆ
È‹‹˜ÛX‹XYÝYS˜[YNˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
K›˜[YHJJNÃB™^ÜÛÛœÝÓP—ÓÔSÓ”ÈHË‹‹ÓP—ÔÑQQË‹‹’S•T“USÓSÐÐT‘QT—ÓÔSÓ”×K›X\

ÛXŠHOˆÃBˆÛÛœÝ›Ý[™YYX\ˆHNÌ
ÈÝX›TÙYY
ÛX‹œÚÜ
H	HÃBˆ™]\›ˆÈYˆÛX‹œÚÜ˜[YNˆÛX‹›˜[YKÚ]NˆÛX‹˜Ú]KÛÝ[žNˆÛX‹˜ÛÝ[žHÏÈ‘[™Û[™‹™YÚ[ÛŽˆÛX‹œ™YÚ[Û‹XYÝYRYˆÛX‹›XYÝYRYXYÝYS˜[YNˆXYÝYQYš[š][ÛŠÛX‹›XYÝYRY
K›˜[YK™\]][ÛŽˆÛX‹œ™\]][Û‹ÛÛÜœÎˆÛX‹˜ÛÛÜœËØ\XÚ]NˆÛX‹˜Ø\XÚ]K›Ý[™YYX\‹˜YÙNˆÜ™X]PÛX˜YÙJÛX‹œÚÜÛX‹˜ÛÛÜœË›Ý[™YYX\ŠHNÃBŸJNÃBƒB‹ÊŠƒBˆ
ˆ\™XÝÜžHÙYYÈØ[ˆ]›Û™H™]ÙY[ˆØ[YH™\œÚ[ÛœËÚ[HHØ\™Y\ˆÙY\È]ÃBˆ
ˆÜšYÚ[˜[ÛXˆY[]Kˆ™Y™\ˆHØ]™YÛXˆ™XÛÜ™Ú[™]™\ˆ]ÛXˆ\ÃBˆ
ˆ\ÙˆHØ\™Y\ˆÛÈYØXÞHØ]™\È™]™\ˆÛÛXš[™HÛ™HÛX‰ÜÈ˜[YHÚ]Bˆ
ˆ[›Ý\ˆÛX‰ÜÈ˜YÙKÚ]KÛÛÝ\œÈÜˆÜ›Ý[™ƒBˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]ÛX‘\™XÝÜžT›Ùš[JØ\™Y\ŽˆØ\™Y\‹ÛX’YˆÝš[™ÊHÃBˆÛÛœÝ\™XÝÜžHHÓP—ÓÔSÓ”Ë™š[™

ÛXŠHOˆÛX‹šYOOHÛX’Y
NÃBˆYˆ
Y\™XÝÜžJH™]\›ˆ[™Yš[™YÃBˆÛÛœÝØ]™YHØ\™Y\‹˜ÛXœË™š[™

ÛXŠHOˆÛX‹šYOOHÛX’Y
NÃBˆÛÛœÝXYÝYRYHØ]™YË›XYÝYRYÏÈÛÜ›XYÝYRY›ÜÛXŠÛX’YØ\™Y\‹ÛÜ›XYÝYSÝ™\œšY\ÊHÏÈ\™XÝÜžK›XYÝYRYÃBˆYˆ
\Ø]™Y	‰ˆXYÝYRYOOH\™XÝÜžK›XYÝYRY
H™]\›ˆ\™XÝÜžNÃBˆ™]\›ˆÃBˆ‹‹™\™XÝÜžKBˆ˜[YNˆØ]™YË›˜[YHÏÈ\™XÝÜžK›˜[YKBˆÚ]NˆØ]™YË˜Ú]HÏÈ\™XÝÜžK˜Ú]KBˆÛÝ[žNˆØ]™YË˜ÛÝ[žHÏÈ\™XÝÜžK˜ÛÝ[žKBˆ™YÚ[ÛŽˆØ]™YËœ™YÚ[ÛˆÏÈ\™XÝÜžKœ™YÚ[Û‹BˆXYÝYRYBˆXYÝYS˜[YNˆXYÝYQYš[š][ÛŠXYÝYRY
K›˜[YKBˆ™\]][ÛŽˆØ]™YËœ™\]][ÛˆÏÈ\™XÝÜžKœ™\]][Û‹BˆÛÛÜœÎˆØ]™YË˜ÛÛÜœÈÏÈ\™XÝÜžK˜ÛÛÜœËBˆØ\XÚ]NˆØ]™YËœÝY][K˜Ø\XÚ]HÏÈ\™XÝÜžK˜Ø\XÚ]KBˆ›Ý[™YYX\ŽˆØ]™YË™›Ý[™YYX\ˆÏÈ\™XÝÜžK™›Ý[™YYX\‹Bˆ˜YÙNˆØ]™YË˜˜YÙHÏÈ\™XÝÜžK˜˜YÙKBˆNÃBŸCBƒB™^ÜÛÛœÝ“Ô“PUSÓ—ÓÔSÓ”ÈHØš™XÝšÙ^\Ê“Ô“PUSÓ”ÊNÃB™^ÜÛÛœÝRS’S‘×ÓÔSÓ”ÈHÈ˜[[˜ÙY‹‘[™[Y[[È‹•XÚšXØ[‹•XÝXØ[‹”\ÚXØ[‹‘š[š\Ú[™È‹‘ÛØ[ÙY\[™È‹”™\Ý—NÃB™^Ü[˜Ý[ÛˆÙ]^Y\”›ÛSÜ[ÛœÊ^Y\ŽˆXÚÏ^Y\‹œÜÚ][ÛˆŠHÃBˆ™]\›ˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\”›ÛP\ÜÙ\ÜÛY[
^Y\Žˆ^Y\ŠHÃBˆÛÛœÝ›ÛHHÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—Kš[˜ÛY\Ê^Y\‹œ›ÛH\ÈXÝXØ[›ÛJCBˆÈ^Y\‹œ›ÛH\ÈXÝXØ[›ÛCBˆˆÔÒUSÓ—Ô“ÓWÓÔSÓ”ÖÜ^Y\‹œÜÚ][Û—VÌNÃBˆÛÛœÝÙZYÚÈH“ÓWÐU’P•UWÕÑRQÒÖÜ›ÛWNÃBˆÛÛœÝ]šX]\ÈH^Y\‹˜]šX]\ÈÏÈ›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][Û‹^Y\‹˜]šX]QÜ›ÝÝ
NÃBˆÛÛœÝÝ[ÙZYÚHØš™XÝ˜[Y\ÊÙZYÚÊKœ™YXÙJ
Ý[KÙZYÚ
HOˆÝ[H
È
ÙZYÚÏÈ
K
NÃBˆÛÛœÝÚÚ[š]HÝ[ÙZYÚBˆÈØš™XÝ™[šY\ÊÙZYÚÊKœ™YXÙJ
Ý[KÚÙ^KÙZYÚJHOˆÝ[H
È
]šX]\ÖÚÙ^H\È^Y\]šX]RÙ^WHÏÈ^Y\‹›Ý™\˜[
H
ˆ
ÙZYÚÏÈ
K
HÈÝ[ÙZYÚBˆˆ^Y\‹›Ý™\˜[ÃBˆÛÛœÝ˜[Z[X\š]HHX]›X^
X]›Z[ŠL^Y\‹œ›ÛQ˜[Z[X\š]HÏÈMJJNÃBˆÛÛœÝš]HX]œ›Ý[™
ÚÚ[š]
ˆŽLˆ
È˜[Z[X\š]H
ˆŒ
NÃBˆ™]\›ˆÃBˆ›ÛKBˆš]BˆÚÚ[š]ˆX]œ›Ý[™
ÚÚ[š]
KBˆ˜[Z[X\š]NˆX]œ›Ý[™
˜[Z[X\š]JKBˆX™[ˆš]HˆÈ“˜]\˜[ˆˆš]HÌÈ”Ý›Û™Èˆˆš]HMHÈ‘]™[Ü[™Èˆˆ“X\›š[™È‹BˆNÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\’[™]šYX[[œÝXÝ[ÛŠØ\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™ÊNˆ^Y\•XÝXØ[[œÝXÝ[ÛˆÃBˆ™]\›ˆØ\™Y\‹š[™]šYX[[œÝXÝ[ÛœÏË–Ü^Y\’YOËš[œÝXÝ[ÛˆÏÈ˜[[˜ÙYŽÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\’[™]šYX[[œÝXÝ[Û“Ü[ÛœÊÜÚ][ÛŽˆÜÚ][ÛŠHÃBˆ™]\›ˆÔÒUSÓ—ÒS”Õ•PÕSÓ—ÓÔSÓ”ÖÜÜÚ][Û—NÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\’[œÝXÝ[Û\ÜÙ\ÜÛY[
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë^Y\œÐžRYÎˆ™XYÛ›SX\Ýš[™Ë^Y\ŠHÃBˆÛÛœÝ^Y\ˆH^Y\œÐžRYË™Ù]
^Y\’Y
HÏÈØ\™Y\‹œ^Y\œË™š[™

][JHOˆ][KšYOOH^Y\’Y
NÃBˆÛÛœÝ[œÝXÝ[ÛˆH^Y\ˆÈÙ]^Y\’[™]šYX[[œÝXÝ[ÛŠØ\™Y\‹^Y\‹šY
Hˆ˜[[˜ÙYŽÃBˆÛÛœÝ˜[Z[X\š]HHX]›X^
X]›Z[ŠLØ\™Y\‹š[™]šYX[[œÝXÝ[ÛœÏË–Ü^Y\’YOË™˜[Z[X\š]HÏÈMJJNÃBˆÛÛœÝÙZYÚÈH[œÝXÝ[ÛˆOOH˜[[˜ÙYˆÈ[™Yš[™YˆS”Õ•PÕSÓ—ÐU’P•UWÕÑRQÒÖÚ[œÝXÝ[Û—NÃBˆÛÛœÝ]šX]\ÈH^Y\Ë˜]šX]\ÈÏÈ
^Y\ˆÈ›Ùš[P]šX]\Ê^Y\‹šY^Y\‹›Ý™\˜[^Y\‹œÜÚ][Û‹^Y\‹˜]šX]QÜ›ÝÝ
Hˆ[
NÃBˆÛÛœÝÙZYÚÝ[HÙZYÚÈÈØš™XÝ˜[Y\ÊÙZYÚÊKœ™YXÙJ
Ý[KÙZYÚ
HOˆÝ[H
È
ÙZYÚÏÈ
K
HˆÃBˆÛÛœÝÚÚ[š]HÙZYÚÈ	‰ˆ]šX]\È	‰ˆÙZYÚÝ[ˆBˆÈØš™XÝ™[šY\ÊÙZYÚÊKœ™YXÙJ
Ý[KÚÙ^KÙZYÚJHOˆÝ[H
È
]šX]\ÖÚÙ^H\È^Y\]šX]RÙ^WHÏÈ^Y\Ë›Ý™\˜[ÏÈL
H
ˆ
ÙZYÚÏÈ
K
HÈÙZYÚÝ[BˆˆMNÃBˆÛÛœÝš]HX]œ›Ý[™
ÚÚ[š]
ˆŽˆ
È˜[Z[X\š]H
ˆŒN
NÃBˆ™]\›ˆÃBˆ[œÝXÝ[Û‹Bˆ˜[Z[X\š]NˆX]œ›Ý[™
˜[Z[X\š]JKBˆÚÚ[š]ˆX]œ›Ý[™
ÚÚ[š]
KBˆš]BˆÝZY[˜ÙNˆS”Õ•PÕSÓ—ÑÕRQSÑVÚ[œÝXÝ[Û—KBˆX™[ˆš]HˆÈ“˜]\˜[ˆˆš]HÌÈ”Ý›Û™Èˆˆš]HMHÈ‘]™[Ü[™Èˆˆ“X\›š[™È‹BˆNÃBŸCBƒB‹ÊŠˆH[Ù\ÝØ\YÛÛšX][ÛˆÙY\È[™]šYX[[œÝXÝ[ÛœÈœ›ÛHÝ™\œÝÙ\š[™È^Y\ˆ]X[]Kˆ
‹ÃB™^Ü[˜Ý[ÛˆÙ]^Y\’[œÝXÝ[Û“X]Ú[\XÝ
Ø\™Y\ŽˆØ\™Y\‹^Y\’YˆÝš[™Ë^Y\œÐžRYÎˆ™XYÛ›SX\Ýš[™Ë^Y\ŠHÃBˆÛÛœÝ\ÜÙ\ÜÛY[HÙ]^Y\’[œÝXÝ[Û\ÜÙ\ÜÛY[
Ø\™Y\‹^Y\’Y^Y\œÐžRY
NÃBˆYˆ
\ÜÙ\ÜÛY[š[œÝXÝ[ÛˆOOH˜[[˜ÙYŠH™]\›ˆÃBˆÛÛœÝÝ[HHØY™Q›ÛÝ˜[Ý[JØ\™Y\‹œÝ[JNÃBˆÛÛœÝ[œÝXÝ[ÛˆH\ÜÙ\ÜÛY[š[œÝXÝ[ÛŽÃBˆÛÛœÝÝ[Qš]H
Ý[HOOH’YÚ™\ÜÈˆ	‰ˆÈ”™\ÜÈYÙÜ™\ÜÚ]™[H‹”™\ÜÈœ›ÛHœ›Û—Kš[˜ÛY\Ê[œÝXÝ[ÛŠJCBˆ
Ý[HOOH”ÜÜÙ\ÜÚ[Ûˆˆ	‰ˆÈ•ZÙH[Ü™Hš\ÚÜÈ‹”ÝÚ]Ú^H‹ÛÛYHÚÜ—Kš[˜ÛY\Ê[œÝXÝ[ÛŠJCBˆ
Ý[HOOHÛÝ[\ˆ]XÚÈˆ	‰ˆÈ”[ˆ[ˆ™Z[™‹‘Ù]›ÜØ\™‹‘\ÝšX]H]ZXÚÛH—Kš[˜ÛY\Ê[œÝXÝ[ÛŠJNÃBˆÛÛœÝÛÛ^š]H
È“Ý™\›\‹”Ý^HÚY\ˆ‹”›Ø[HÚYH—Kš[˜ÛY\Ê[œÝXÝ[ÛŠH	‰ˆ
Ø\™Y\‹˜]XÚÚ[™ÕÚYÏÈL
HHŒŠCBˆ
[œÝXÝ[ÛˆOOH”™\ÜÈYÙÜ™\ÜÚ]™[Hˆ	‰ˆ
Ø\™Y\‹œ™\ÜÚ[™Ò[[œÚ]HÏÈL
HHŒŠCBˆ
[œÝXÝ[ÛˆOOH’ÛÜÚ][Ûˆˆ	‰ˆ
Ø\™Y\‹™Y™[œÚ]™S[™HÏÈL
HHŠNÃBˆÛÛœÝ˜]ÈH
\ÜÙ\ÜÛY[œÚÚ[š]HŒ
H
ˆŒH
È
\ÜÙ\ÜÛY[™˜[Z[X\š]HHL
H
ˆŒ
È[X™\ŠÝ[Qš]
H
ˆŒLˆ
È[X™\ŠÛÛ^š]
H
ˆŒÃBˆ™]\›ˆX]œ›Ý[™
X]›X^
L‹X]›Z[Š‹˜]ÊJH
ˆL
HÈLÃBŸCBƒB™^Ü[˜Ý[ÛˆÙ]^Y\•˜Z[š[™ÔÝ[[X\žJ^Y\Žˆ^Y\ŠHÃBˆÛÛœÝ\™Ù]ÈHRS’S‘×ÐU’P•UWÕT‘ÑUÖÜ^Y\‹˜Z[š[™Ñ›ØÝ\×HÏÈ×NÃBˆÛÛœÝ›ÙÜ™\ÜÈH^Y\‹˜]šX]U˜Z[š[™Ô›ÙÜ™\ÜÈÏÈßNÃBˆÛÛœÝ[\›Ý™Y]šX]\ÈHØš™XÝ™[šY\Ê^Y\‹˜]šX]QÜ›ÝÝÏÈßJCBˆ™š[\Š
[žJNˆ[žH\ÈÔ^Y\]šX]RÙ^K[X™\—HOˆ›ÛÛX[Š[žVÌWH	‰ˆ[žVÌWHˆ
JCBˆœÛÜ

š\œÝÙXÛÛ™
HOˆÙXÛÛ™ÌWHHš\œÝÌWJCBˆ›X\

ÚÙ^K˜[YWJHOˆ
È˜[YNˆÙ^VÌKÕ\\Ø\ÙJ
H
ÈÙ^KœÛXÙJJK˜[YHJJNÃBˆ™]\›ˆÃBˆ›ØÝ\Îˆ^Y\‹˜Z[š[™Ñ›ØÝ\ËBˆ›ØÝ\Ð]šX]\Îˆ\™Ù]Ë›X\

Ù^JHOˆÙ^VÌKÕ\\Ø\ÙJ
H
ÈÙ^KœÛXÙJJJKBˆ›ÙÜ™\ÜÔ\˜Ù[ˆ\™Ù]Ë›[™ÝÈX]œ›Ý[™
\™Ù]Ëœ™YXÙJ
Ý[KÙ^JHOˆÝ[H
ÈX]›Z[ŠK›ÙÜ™\ÜÖÚÙ^WHÏÈ
K
HÈ\™Ù]Ë›[™Ý
ˆL
HˆBˆ[\›Ý™Y]šX]\ËBˆÝ[[\›Ý™[Y[Îˆ[\›Ý™Y]šX]\Ëœ™YXÙJ
Ý[K]šX]JHOˆÝ[H
È]šX]K˜[YK
KBˆNÃBŸCB™^ÜÛÛœÝ“ÓÑ—ÓÔSÓ”Îˆ›ÛÙ–×HHÈ“Ü[ˆÚÞH‹‘›]Ø[›ÜH‹Ø[[]™\ˆ‹ÛÛ[[Ý\È›ÝÛ—NÃB