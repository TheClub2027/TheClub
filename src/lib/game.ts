import { getWorldPlayerDetails, searchWorldDatabase, WORLD_FIRST_TEAM_COUNT, WORLD_PLAYER_COUNTRIES } from "./world-database";
import { calculatePlayerMarketValue } from "./player-economy";
import { getPlayerNameParts, isLegacyGeneratedPlayerName, isPlayerNameCompatible } from "./player-names";
import { BASE_CLUB_STAFF_COUNT, createClubPersonnel, getWorldStaffById, searchWorldStaff, staffStartIndexForClub, STAFF_ROLES } from "./world-staff-database";
import type { StaffMember, StaffProfessionalQualification, StaffRole } from "./world-staff-database";
import { ENGLISH_CLUB_SEEDS, ENGLISH_LEAGUES, ENGLISH_REGIONAL_FEEDERS, leagueDefinition } from "./league-pyramid";
import type { LeagueId } from "./league-pyramid";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, type WorldContinent } from "./world-leagues";
import legacyDefaultClubNames from "./legacy-club-default-names.json";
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
import { playerFootballQuality } from "./squad-quality";
import { simulateBackgroundWorldSeason, worldLeagueIdForClub, type WorldLeagueSeasonSummary as BackgroundWorldLeagueSeasonSummary } from "./world-season-simulation";

const CLUB_SEEDS = ENGLISH_CLUB_SEEDS;
const CLUB_SEED_BY_SHORT = new Map(CLUB_SEEDS.map((club) => [club.short, club]));
const WORLD_CLUB_SEED_BY_SHORT = new Map(WORLD_CLUB_SEEDS.map((club) => [club.short, club]));
const DEFAULT_CLUB_NAME_BY_ID = new Map([...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map((club) => [club.short, club.name]));
const LEGACY_DEFAULT_CLUB_NAMES = legacyDefaultClubNames as Record<string, string>;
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
export type PositionTrainingIntensity = "Steady" | "Focused" | "Intensive";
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
    third: { collar: "Polo collar", sleeves: "Shoulder flashes", shorts: kit.third, socks: kit.third },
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
export type PlayerAttributeSeasonSnapshot = {
  season: number;
  startOverall: number;
  endOverall: number;
  startAttributes: PlayerAttributes;
  endAttributes: PlayerAttributes;
  changes: PlayerAttributeMap;
};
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
/** Shared on-pitch minutes are retained only for player pairs from the manager's club. */
export type PlayerPairChemistry = { playerAId: string; playerBId: string; sharedMinutes: number; sharedTrainingSessions?: number; lastPlayedSeason: number; lastPlayedRound: number };
export type PlayerTacticalInstruction = "Balanced" | "Distribute quickly" | "Sweep behind defence" | "Hold position" | "Step into midfield" | "Overlap" | "Tight marking" | "Stay wider" | "Get forward" | "Press aggressively" | "Take more risks" | "Switch play" | "Press from front" | "Run in behind" | "Stay central" | "Roam wide" | "Come short";
export type PlayerTacticalInstructionPlan = { instruction: PlayerTacticalInstruction; familiarity: number };
export type ManagerPromiseKind = "League target" | "Regular starts" | "Winning run";
export type ManagerPromise = { id: string; kind: ManagerPromiseKind; audience: "Board" | "Player" | "Supporters"; season: number; createdRound: number; deadlineRound: number; target: number; progress: number; playerId?: string; status: "Active" | "Kept" | "Broken"; resolvedRound?: number };
export type RelationshipMemoryEvent = { id: string; date: string; season: number; round: number; manager: string; clubId: string; subjectType: "Player" | "Board" | "Supporters"; subjectId?: string; subjectName: string; interaction: "Promise" | "Contract"; outcome: "Made" | "Kept" | "Broken" | "Accepted" | "Rejected"; trustDelta: number; detail: string };
export type FootballStyle = "Possession" | "High press" | "Counter attack";
export type TacticalPhasePlan = {
  onBall: "Patient build-up" | "Quick combinations" | "Direct play" | "Play through the press" | "Overload the flanks" | "Switch play early";
  transition: "Counter-press" | "Counter-attack" | "Regroup" | "Hold shape" | "Release quickly" | "Secure possession";
  offBall: "High press" | "Mid block" | "Low block" | "Press on goal kicks" | "Force play wide" | "Protect the centre";
};
export const DEFAULT_TACTICAL_PHASE_PLAN: TacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
function tacticalPhasePlanForStyle(style: FootballStyle): TacticalPhasePlan {
  if (style === "High press") return { onBall: "Quick combinations", transition: "Counter-press", offBall: "High press" };
  if (style === "Counter attack") return { onBall: "Direct play", transition: "Counter-attack", offBall: "Low block" };
  return DEFAULT_TACTICAL_PHASE_PLAN;
}
export function normalizeTacticalPhasePlan(plan?: Partial<TacticalPhasePlan> | null): TacticalPhasePlan {
  const onBall = ["Patient build-up", "Quick combinations", "Direct play", "Play through the press", "Overload the flanks", "Switch play early"] as const;
  const transition = ["Counter-press", "Counter-attack", "Regroup", "Hold shape", "Release quickly", "Secure possession"] as const;
  const offBall = ["High press", "Mid block", "Low block", "Press on goal kicks", "Force play wide", "Protect the centre"] as const;
  return {
    onBall: onBall.includes(plan?.onBall as (typeof onBall)[number]) ? plan!.onBall! : DEFAULT_TACTICAL_PHASE_PLAN.onBall,
    transition: transition.includes(plan?.transition as (typeof transition)[number]) ? plan!.transition! : DEFAULT_TACTICAL_PHASE_PLAN.transition,
    offBall: offBall.includes(plan?.offBall as (typeof offBall)[number]) ? plan!.offBall! : DEFAULT_TACTICAL_PHASE_PLAN.offBall,
  };
}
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
  defensiveCompactness: number;
  tacticalPhasePlan?: TacticalPhasePlan;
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
  defensiveCompactness?: number;
  tacticalPhasePlan?: TacticalPhasePlan;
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
  const tacticalPhasePlan = tacticalPhasePlanForStyle(style);
  return { formation, mentality, style, pressingIntensity: 55, defensiveLine: 50, passingTempo: 50, attackingWidth: 50, defensiveCompactness: 55, tacticalPhasePlan, winlessRun: 0, adaptationCooldown: 0, adaptations: 0, managerPressure: 18 };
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
  preferredFoot?: "Left" | "Right" | "Both";
  preferredFlank?: "Left" | "Right" | "Either";
  preferredPositions?: Position[];
  preferredRoles?: TacticalRole[];
  /** Saved only for a player's natural/actively retrained positions; other fit is derived from their profile. */
  positionProficiency?: Partial<Record<Position, number>>;
  positionTrainingProgress?: Partial<Record<Position, number>>;
  positionTrainingIntensity?: PositionTrainingIntensity;
  dateOfBirth?: string;
  birthPlace?: string;
  clubHistory?: PlayerClubRecord[];
  academyHistory?: AcademyRecord[];
  careerStats?: PlayerStats;
  seasonStats?: PlayerStats;
  attributes?: PlayerAttributes;
  attributeGrowth?: PlayerAttributeMap;
  attributeTrainingProgress?: PlayerAttributeMap;
  /** Annual snapshots are stored only for the managed club and players in its scouting file. */
  seasonAttributeHistory?: PlayerAttributeSeasonSnapshot[];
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

const ROLE_POSITIONS: Record<TacticalRole, Position> = {
  "Goalkeeper": "GK", "Sweeper keeper": "GK",
  "Defender": "DEF", "Centre-back": "DEF", "Ball-playing defender": "DEF", "Full-back": "DEF", "Wing-back": "DEF",
  "Midfielder": "MID", "Holding midfielder": "MID", "Box-to-box": "MID", "Playmaker": "MID", "Wide midfielder": "MID",
  "Forward": "FWD", "Pressing forward": "FWD", "Target forward": "FWD", "Inside forward": "FWD",
};
const ALL_TACTICAL_ROLES = Object.values(POSITION_ROLE_OPTIONS).flat();

export function getPlayerPositionProficiency(player: Player, position: Position) {
  const stored = player.positionProficiency?.[position];
  if (Number.isFinite(stored)) return Math.max(0, Math.min(100, Math.round(stored!)));
  if (position === player.position) return 100;
  if (position === "GK" || player.position === "GK") return Math.max(5, Math.min(18, 8 + stableSeed(`${player.id}:${position}:keeper`) % 9));
  const attributes = player.attributes ?? profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
  const skill = (key: PlayerAttributeKey) => attributes[key] ?? player.overall;
  let base = 20;
  if (position === "DEF") {
    base = player.position === "MID"
      ? 24 + skill("defending") * .22 + skill("tackling") * .18 + skill("positioning") * .12 + skill("stamina") * .08
      : 13 + skill("defending") * .18 + skill("tackling") * .14 + skill("positioning") * .12 + skill("physical") * .08;
  } else if (position === "MID") {
    base = player.position === "DEF"
      ? 20 + skill("passing") * .2 + skill("vision") * .18 + skill("stamina") * .12 + skill("dribbling") * .08
      : 22 + skill("passing") * .18 + skill("vision") * .18 + skill("stamina") * .1 + skill("dribbling") * .1;
  } else if (position === "FWD") {
    base = player.position === "MID"
      ? 22 + skill("finishing") * .18 + skill("pace") * .14 + skill("shooting") * .13 + skill("positioning") * .13
      : 11 + skill("finishing") * .16 + skill("pace") * .12 + skill("shooting") * .12 + skill("positioning") * .09;
  }
  const roleExperience = player.role && ROLE_POSITIONS[player.role as TacticalRole] === position
    ? Math.min(5, (player.careerStats?.appearances ?? 0) / 180)
    : 0;
  const variation = stableSeed(`${player.id}:secondary-position:${position}`) % 11 - 5;
  return Math.max(12, Math.min(82, Math.round(base + variation + roleExperience)));
}

const POSITION_CONVERSION_ATTRIBUTE_WEIGHTS: Record<Exclude<Position, "GK">, Partial<Record<PlayerAttributeKey, number>>> = {
  DEF: { defending: .24, tackling: .2, positioning: .17, pace: .1, stamina: .1, strength: .08, passing: .06, physical: .05 },
  MID: { passing: .22, vision: .2, stamina: .16, dribbling: .14, positioning: .12, composure: .08, tackling: .05, pace: .03 },
  FWD: { finishing: .24, shooting: .18, pace: .17, positioning: .15, dribbling: .1, composure: .08, strength: .05, stamina: .03 },
};

const POSITION_TRAINING_INTENSITY_MULTIPLIER: Record<PositionTrainingIntensity, number> = {
  Steady: .78,
  Focused: 1,
  Intensive: 1.24,
};

function getPositionConversionAttributeFit(player: Player, target: Position) {
  if (target === "GK") return 0;
  const attributes = player.attributes ?? profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
  const weights = POSITION_CONVERSION_ATTRIBUTE_WEIGHTS[target];
  return Math.round(Object.entries(weights).reduce((sum, [key, weight]) => sum + (attributes[key as PlayerAttributeKey] ?? player.overall) * (weight ?? 0), 0));
}

function positionTrainingSessionRate(player: Player, target: Position, intensity: PositionTrainingIntensity, trainingEnvironment: number) {
  if (target === "GK" || target === player.position || player.age < 14 || player.age >= 36) return 0;
  const ageRate = player.age < 21 ? .28 : player.age < 25 ? .22 : player.age < 29 ? .16 : player.age < 33 ? .1 : .05;
  const fitFactor = .65 + getPositionConversionAttributeFit(player, target) / 180;
  return ageRate * fitFactor * POSITION_TRAINING_INTENSITY_MULTIPLIER[intensity] * Math.max(.65, Math.min(1.5, trainingEnvironment));
}

export function getPositionConversionAssessment(
  player: Player,
  target: Position,
  intensity: PositionTrainingIntensity = player.positionTrainingIntensity ?? "Focused",
  trainingEnvironment = 1,
) {
  const currentProficiency = getPlayerPositionProficiency(player, target);
  const attributeFit = getPositionConversionAttributeFit(player, target);
  const proficiencyCeiling = target === "GK" ? currentProficiency : Math.max(currentProficiency, Math.min(82, Math.max(58, attributeFit + 22)));
  const trainingRate = positionTrainingSessionRate(player, target, intensity, trainingEnvironment);
  const targetProficiency = Math.min(70, proficiencyCeiling);
  const sessionsToTarget = proficiencyCeiling >= 70 && targetProficiency > currentProficiency && trainingRate > 0
    ? Math.ceil((targetProficiency - currentProficiency) / trainingRate)
    : proficiencyCeiling >= 70 && currentProficiency >= 70 ? 0 : null;
  const fitBand = target === "GK" ? "Unsupported" : attributeFit >= 68 ? "Strong" : attributeFit >= 54 ? "Workable" : "Uphill";
  const recommendation = target === "GK"
    ? "Goalkeeper conversion is not available through outfield training."
    : proficiencyCeiling < 70
      ? `Current attributes project a ceiling near ${proficiencyCeiling}. Build the relevant skills before a full conversion.`
      : fitBand === "Strong"
        ? "Strong attribute base for this position; focused work should transfer well."
        : fitBand === "Workable"
          ? "The move is workable, though position-specific training and match minutes will take time."
          : "This is a difficult conversion. Progress is possible, but the player may not reach a reliable first-team standard.";
  return {
    target,
    currentProficiency,
    attributeFit,
    proficiencyCeiling,
    fitBand,
    readyToConvert: target !== "GK" && target !== player.position && currentProficiency >= 70,
    sessionsToTarget,
    progressPerMatchweek: trainingRate,
    progressPercent: proficiencyCeiling >= 70 ? Math.min(100, Math.round(currentProficiency / 70 * 100)) : Math.min(100, Math.round(currentProficiency / Math.max(1, proficiencyCeiling) * 100)),
    recommendation,
  } as const;
}

export function getCoachPositionConversionRecommendation(player: Player, trainingEnvironment = 1) {
  if (player.position === "GK" || player.age < 14 || player.age >= 36 || player.retired) return null;
  const candidates = (["DEF", "MID", "FWD"] as const)
    .filter((target) => target !== player.position && getPlayerPositionProficiency(player, target) < 78)
    .map((target) => {
      const assessment = getPositionConversionAssessment(player, target, "Focused", trainingEnvironment);
      const preference = player.preferredPositions?.includes(target) ? 8 : 0;
      const rolePreference = player.preferredRoles?.some((role) => ROLE_POSITIONS[role] === target) ? 3 : 0;
      return { target, assessment, score: assessment.attributeFit + preference + rolePreference - assessment.currentProficiency * .08 };
    })
    .filter((candidate) => candidate.assessment.proficiencyCeiling >= 70)
    .sort((first, second) => second.score - first.score || first.target.localeCompare(second.target));
  return candidates[0] ?? null;
}

export function getPositionConversionPlayerFeedback(player: Player, target: Position, assessment = getPositionConversionAssessment(player, target)) {
  const rapport = player.managerRapport ?? 55;
  const professionalism = player.professionalism ?? professionalismForPlayer(player.id, player.personality);
  const preference = player.preferredPositions?.includes(target) ?? false;
  const resistant = rapport < 38 || (player.personality === "Ambitious" && assessment.fitBand === "Uphill") || professionalism < 38;
  if (resistant) {
    return {
      stance: "resistant" as const,
      message: preference
        ? "The player likes this role but is wary of the current plan and wants a clear explanation of the route into the side."
        : "The player is hesitant about the change. Low trust or a difficult attribute fit may slow progress until the plan is discussed.",
    };
  }
  if (preference || (rapport >= 70 && (player.personality === "Professional" || player.personality === "Team-first" || player.personality === "Natural leader"))) {
    return { stance: "positive" as const, message: "The player is receptive to this role and believes regular practice can make it a useful part of their game." };
  }
  if (assessment.fitBand === "Strong" && player.personality === "Ambitious") {
    return { stance: "positive" as const, message: "The player sees a chance to add another route into the first team and is keen to test the role." };
  }
  return { stance: "guarded" as const, message: "The player is willing to try the role but wants match opportunities to judge whether the change suits them." };
}

function positionConversionBuyIn(player: Player, target: Position, assessment: ReturnType<typeof getPositionConversionAssessment>) {
  const rapport = player.managerRapport ?? 55;
  const professionalism = player.professionalism ?? professionalismForPlayer(player.id, player.personality);
  const preference = player.preferredPositions?.includes(target) ? .045 : 0;
  const personality = player.personality === "Professional" || player.personality === "Team-first" ? .025 : player.personality === "Ambitious" && assessment.fitBand === "Uphill" ? -.035 : 0;
  const fitAdjustment = assessment.fitBand === "Uphill" ? -.035 : assessment.fitBand === "Strong" ? .02 : 0;
  return Math.max(.78, Math.min(1.12, .94 + (rapport - 55) * .0022 + (professionalism - 60) * .001 + preference + personality + fitAdjustment));
}

function reportPositionConversionMilestones(career: Career, player: Player, target: Position, before: number, after: number, assessment: ReturnType<typeof getPositionConversionAssessment>) {
  if (player.clubId !== career.clubId || after <= before) return;
  for (const milestone of [40, 55, 70]) {
    if (before >= milestone || after < milestone) continue;
    const id = `position-progress-s${career.season}-r${career.round}-${player.id}-${target}-${milestone}`;
    if (career.news.some((item) => item.id === id)) continue;
    const feedback = getPositionConversionPlayerFeedback(player, target, assessment);
    const stage = milestone === 70 ? "a reliable playing level" : milestone === 55 ? "a workable level" : "early familiarity";
    const briefing: NewsItem = {
      id,
      date: dateLabel(career.calendarDate ?? "Today"),
      headline: `${player.name} reaches ${target} training milestone`,
      body: `The coaching staff report that ${player.name} has reached ${milestone} positional proficiency in ${target}, building ${stage}. ${feedback.message} Current attributes suggest a ceiling near ${assessment.proficiencyCeiling}; this remains a coach's estimate, not a guaranteed first-team role.`,
      type: "club",
      source: "Coaching notebook",
      inboxCategory: "Training",
      inboxRoute: "squad",
      inboxPriority: "Update",
      relatedPlayerIds: [player.id],
      relatedClubIds: [career.clubId],
    };
    career.managerDailyBriefings = [...(career.managerDailyBriefings ?? []), briefing].slice(-180);
    career.news.unshift(briefing);
  }
}

export function getPositionTrainingEnvironment(career: Career, player: Player) {
  const club = career.clubs.find((item) => item.id === player.clubId);
  if (!club) return 1;
  const trainingStandards = getClubProfessionalStandards(career, club.id).trainingMultiplier;
  const facilities = 1 + Math.min(.4, (club.stadium.trainingCentreLevel ?? 0) * .025 + (club.stadium.trainingPitchesLevel ?? 0) * .02 + club.trainingLevel * .015);
  const professionalism = .9 + (player.professionalism ?? professionalismForPlayer(player.id, player.personality)) / 500;
  return trainingStandards * facilities * professionalism;
}

export function getPlayerPositionPreferences(player: Player) {
  const positions: Position[] = ["GK", "DEF", "MID", "FWD"];
  const savedOrder = player.preferredPositions?.filter((position, index, list) => positions.includes(position) && list.indexOf(position) === index) ?? [];
  return positions.map((position) => {
    const proficiency = getPlayerPositionProficiency(player, position);
    const historyPreference = Math.min(6, (player.clubHistory ?? []).reduce((sum, record) => sum + (record.appearances ? 1 : 0), 0));
    const preferenceScore = proficiency * 0.88 + (savedOrder.includes(position) ? 14 - savedOrder.indexOf(position) * 3 : 0) + (position === player.position ? 8 : 0) + (position !== player.position && historyPreference ? stableSeed(`${player.id}:career-position:${position}`) % 4 : 0);
    return { position, proficiency, preferenceScore: Math.round(preferenceScore), preferred: savedOrder.includes(position) || position === player.position };
  })
    .sort((first, second) => second.preferenceScore - first.preferenceScore || first.position.localeCompare(second.position))
    .filter((entry) => entry.position === player.position || entry.proficiency >= 48)
    .slice(0, 3);
}

export function getPlayerFootProfile(player: Player) {
  const footRoll = stableSeed(`${player.id}:preferred-foot`) % 100;
  const preferredFoot = player.preferredFoot ?? (footRoll < 7 ? "Both" : footRoll < 31 ? "Left" : "Right");
  const flankRoll = stableSeed(`${player.id}:preferred-flank`) % 3;
  const preferredFlank = player.preferredFlank ?? (flankRoll === 0 ? "Left" : flankRoll === 1 ? "Right" : "Either");
  return { preferredFoot, preferredFlank } as const;
}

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

export type ManagerJobInterview = { clubId: string; questionIndex: number; answers: number[]; status: "shortlisted" | "not-shortlisted" | "in-progress" | "offered" | "unsuccessful" | "declined"; score?: number; applicationScore?: number };
export type JobInterviewQuestion = { prompt: string; options: { label: string; score: number }[] };
export type AreaScoutingScope = "academy" | "region" | "continent" | "nation" | "league";
export type AreaScoutingAgeBand = "Any age" | "Foundation · 5–8" | "Academy · 9–11" | "U16 · 12–15" | "U18 · 16–17" | "Senior · 18+";
export const AREA_SCOUTING_AGE_BANDS: Record<AreaScoutingAgeBand, { minAge?: number; maxAge?: number }> = {
  "Any age": {},
  "Foundation · 5–8": { minAge: 5, maxAge: 8 },
  "Academy · 9–11": { minAge: 9, maxAge: 11 },
  "U16 · 12–15": { minAge: 12, maxAge: 15 },
  "U18 · 16–17": { minAge: 16, maxAge: 17 },
  "Senior · 18+": { minAge: 18, maxAge: 99 },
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
  { id: "open-training-day", name: "Open training day", audience: "Families · under-25s", description: "Invite local schools and families to meet the squad and try a coaching session.", baseCost: 18_000, capacityRate: 0.34, reputationRate: 0, groups: ["families", "under-25s"] as const, growth: 0.045, loyalty: 3, confidence: 3 },
  { id: "family-matchday", name: "Family matchday", audience: "Local families", description: "Fund accessible family tickets, a junior fan zone and matchday activities.", baseCost: 12_000, capacityRate: 0.25, reputationRate: 0, groups: ["families"] as const, growth: 0.08, loyalty: 4, confidence: 2 },
  { id: "heritage-weekend", name: "Heritage weekend", audience: "Heritage members · regulars", description: "Bring former players and long-standing supporters together to celebrate the club's history.", baseCost: 9_000, capacityRate: 0.16, reputationRate: 0, groups: ["heritage", "regulars"] as const, growth: 0.04, loyalty: 4, confidence: 2 },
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
  next.finance.unshift({ date, label: `Supporter programme · ${initiative.name}`, amount: -cost });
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
    tactics.tacticalPhasePlan = tacticalPhasePlanForStyle(identity);
    return identity;
  }

  const adaptation = dna.styleAdaptation[counter] ?? 0;
  const tacticalReadiness = Math.max(0, Math.min(88, (managerAbility - 50) * 2.2 + adaptation * 0.28 + tactics.winlessRun * 9));
  const decisionRoll = stableSeed(`${club.id}:${season}:${round}:style-read`) % 100;
  const style = managerAbility >= 90 || decisionRoll < tacticalReadiness ? counter : identity;
  tactics.style = style;
  tactics.tacticalPhasePlan = tacticalPhasePlanForStyle(style);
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

export type MatchEventType = "goal" | "yellow-card" | "red-card" | "injury" | "substitution" | "tactical-change" | "pass" | "carry" | "shot" | "foul" | "offside" | "corner" | "throw-in" | "free-kick" | "shout" | "half-time" | "full-time";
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
export type LiveMatchAction = { id: string; minute: number; clubId: string; type: "kickoff" | "pass" | "carry" | "shot" | "corner" | "throw-in" | "free-kick"; playerId: string; playerName: string; targetPlayerId?: string; targetPlayerName?: string; x: number; y: number; targetX: number; targetY: number; description: string };

export type MatchShapePhase = "In possession" | "In transition" | "Out of possession";
export type MatchShapeSettings = {
  attackingWidth?: number;
  defensiveLine?: number;
  defensiveCompactness?: number;
  pressingIntensity?: number;
  tacticalFamiliarity?: number;
  teamFatigue?: number;
  phase?: MatchShapePhase;
  ballY?: number;
};

/** Shape points use a 100 × 64 metre-proportional pitch. Tactics alter the
 * team's actual spread and line spacing, with a small ball-side shift. */
export function getMatchFormationPoints(formation: string, attacksRight: boolean, settings: MatchShapeSettings = {}) {
  const lanes = formation.split("-").map(Number).filter((count) => Number.isFinite(count) && count > 0);
  const bounded = (value: number | undefined, fallback = 50) => Number.isFinite(value) ? Math.max(0, Math.min(100, value!)) : fallback;
  const phase = settings.phase ?? "In possession";
  const width = bounded(settings.attackingWidth);
  const compactness = bounded(settings.defensiveCompactness, 55);
  const lineHeight = bounded(settings.defensiveLine);
  const press = bounded(settings.pressingIntensity, 55);
  const familiarity = bounded(settings.tacticalFamiliarity, 55);
  const fatigue = bounded(settings.teamFatigue) / 100;
  const defensivePhase = phase === "Out of possession";
  const coordinationLoss = (100 - familiarity) * 0.00055 + fatigue * 0.14;
  const widthScale = (defensivePhase ? 1.24 - compactness * 0.0048 : 0.68 + width * 0.0064)
    + coordinationLoss * (defensivePhase ? 0.55 : 0.25);
  const lineScale = (defensivePhase ? 1.22 - compactness * 0.0044 : phase === "In transition" ? 1.08 - compactness * 0.0016 : 1)
    + coordinationLoss;
  const effectivePress = press * (1 - fatigue * 0.32) * (0.78 + familiarity * 0.0022);
  const lineAdvance = defensivePhase ? (lineHeight - 50) * 0.095 + (effectivePress - 50) * 0.035 : 0;
  const ballShift = Number.isFinite(settings.ballY) ? Math.max(-6, Math.min(6, (settings.ballY! - 32) * 0.18)) : 0;
  const points: { x: number; y: number; role: string }[] = [{ x: attacksRight ? 8 : 92, y: 32, role: "GK" }];
  lanes.forEach((count, laneIndex) => {
    // Spread the defensive, midfield and attacking lines across the pitch,
    // while leaving the front line just behind a typical opponent back four.
    // The 22-66 range compressed every attack into midfield and left the
    // forwards with no believable room to run in behind.
    const x = lanes.length <= 1 ? 66 : 22 + laneIndex * (54 / (lanes.length - 1));
    for (let index = 0; index < count; index += 1) {
      const role = laneIndex === 0 ? "DEF" : laneIndex === lanes.length - 1 ? "FWD" : "MID";
      const axisX = 50 + (x - 50) * lineScale + lineAdvance * (laneIndex === 0 ? 1 : laneIndex === lanes.length - 1 ? 0.3 : 0.65);
      const y = 32 + (8 + (index + 1) * (48 / (count + 1)) - 32) * widthScale + ballShift;
      points.push({ x: attacksRight ? axisX : 100 - axisX, y: Math.max(2, Math.min(62, y)), role });
    }
  });
  return points;
}

/**
 * Assign saved XI players to the slots their playing positions can fill.
 * Career lineups are stored in selection order, which can differ from the
 * shape order. Mapping by array index put full-backs into midfield slots and
 * broke level defensive lines in the match view.
 */
export function assignMatchFormationSlots(formation: string, players: Array<{ id: string; position: string }>) {
  const slotRoles = getMatchFormationPoints(formation, true).map((point) => point.role);
  const assigned = new Map<string, number>();
  const usedSlots = new Set<number>();
  const usedPlayers = new Set<string>();

  for (const role of ["GK", "DEF", "MID", "FWD"]) {
    const roleSlots = slotRoles.flatMap((slotRole, index) => slotRole === role ? [index] : []);
    const rolePlayers = players.filter((player) => player.position === role && !usedPlayers.has(player.id));
    const count = Math.min(roleSlots.length, rolePlayers.length);
    for (let index = 0; index < count; index += 1) {
      const player = rolePlayers[index];
      const slot = roleSlots[index];
      assigned.set(player.id, slot);
      usedPlayers.add(player.id);
      usedSlots.add(slot);
    }
  }

  const remainingPlayers = players.filter((player) => !usedPlayers.has(player.id));
  const remainingSlots = slotRoles.flatMap((_, index) => usedSlots.has(index) ? [] : [index]);
  for (let index = 0; index < Math.min(remainingPlayers.length, remainingSlots.length); index += 1) {
    assigned.set(remainingPlayers[index].id, remainingSlots[index]);
  }
  return assigned;
}

/** Legal pre-kickoff shape: ten outfield players stay in their own half and
 * the named taker stands on the centre mark. The coordinates share the same
 * 100 × 64 scale as the live broadcast and are mirrored after half-time. */
export function getMatchKickoffFormationPoints(formation: string, attacksRight: boolean, kickerIndex = -1) {
  const lanes = formation.split("-").map(Number).filter((count) => Number.isFinite(count) && count > 0);
  const points: { x: number; y: number; role: string }[] = [{ x: attacksRight ? 8 : 92, y: 32, role: "GK" }];
  let playerIndex = 1;
  lanes.forEach((count, laneIndex) => {
    // Keep everyone other than the taker outside the centre circle as well as
    // in their own half; 40.4 is just over 10 metres from the centre mark.
    const ownHalfAxis = lanes.length <= 1 ? 40.4 : 16 + laneIndex * (24.4 / (lanes.length - 1));
    for (let index = 0; index < count; index += 1) {
      const role = laneIndex === 0 ? "DEF" : laneIndex === lanes.length - 1 ? "FWD" : "MID";
      const y = 32 + (8 + (index + 1) * (48 / (count + 1)) - 32) * 0.88;
      const isKicker = playerIndex === kickerIndex;
      const axisX = isKicker ? 50 : ownHalfAxis;
      points.push({ x: attacksRight ? axisX : 100 - axisX, y: isKicker ? 32 : Math.max(3, Math.min(61, y)), role });
      playerIndex += 1;
    }
  });
  return points;
}

/** Law 11 check at the instant the pass is played. Coordinates are normalized
 * to the attacker's direction; the second-last opponent includes the keeper. */
export function isOffsideAtPass(attackerX: number, ballX: number, opponentXs: number[], attacksRight: boolean) {
  const towardGoal = (x: number) => attacksRight ? x : 100 - x;
  const attacker = towardGoal(attackerX);
  const ball = towardGoal(ballX);
  const defenders = opponentXs.map(towardGoal).sort((first, second) => second - first);
  const secondLastOpponent = defenders[1] ?? 0;
  return attacker > 50 && attacker > ball && attacker > secondLastOpponent;
}

export function getMatchShapeMetrics(formation: string, attacksRight: boolean, settings: MatchShapeSettings = {}) {
  const outfield = getMatchFormationPoints(formation, attacksRight, settings).filter((point) => point.role !== "GK");
  const ys = outfield.map((point) => point.y);
  const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const roleMean = (role: "DEF" | "MID" | "FWD") => mean(outfield.filter((point) => point.role === role).map((point) => attacksRight ? point.x : 100 - point.x));
  const defence = roleMean("DEF");
  const midfield = roleMean("MID");
  const forward = roleMean("FWD");
  const metres = (distance: number) => Math.round(distance * 1.05);
  const defenceMidfieldGapMeters = metres(Math.abs(defence - midfield));
  const midfieldForwardGapMeters = metres(Math.abs(midfield - forward));
  const gaps = [defenceMidfieldGapMeters, midfieldForwardGapMeters].filter((gap) => gap > 0);
  return {
    blockWidthMeters: Math.round((Math.max(...ys, 32) - Math.min(...ys, 32)) * (68 / 64)),
    averageLineGapMeters: Math.round(mean(gaps)),
    defenceMidfieldGapMeters,
    midfieldForwardGapMeters,
    pressingLineHeightMeters: metres(forward),
  };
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
  defensiveCompactness?: number;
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
  return minute > 90 ? `90+${minute - 90}′` : `${minute}′`;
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
export const MANAGER_INBOX_DELEGATION_OPTIONS = [
  { category: "Training", area: "firstTeamTraining" },
  { category: "Match analysis", area: "matchPreparation" },
  { category: "Scouting", area: "scouting" },
  { category: "Commercial", area: "commercial" },
  { category: "Club news", area: "supporters" },
] as const satisfies readonly { category: ManagerInboxCategory; area: ResponsibilityArea }[];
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
export type DeadlineDayEvent = { id: string; minute: number; status: "Completed" | "Offer" | "Rumour" | "Failed" | "Update"; headline: string; body: string; leagueId?: LeagueId; clubId?: string; playerId?: string; fee?: number };
export type DeadlineDayState = { date: string; minute: number; closed: boolean; delegated?: boolean; events: DeadlineDayEvent[] };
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
export type LoanPlayingTimeExpectation = "Development minutes" | "Rotation" | "Regular starter" | "Key player";
const LOAN_PLAYING_TIME_EXPECTATIONS: LoanPlayingTimeExpectation[] = ["Development minutes", "Rotation", "Regular starter", "Key player"];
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
  status: "Active" | "Completed" | "Recalled" | "Returned" | "Released" | "Purchased";
  expectedPlayingTime?: LoanPlayingTimeExpectation;
  expectedPosition?: Position;
  purchaseOptionFee?: number;
  startAppearances?: number;
  startGoals?: number;
  startOverall?: number;
  /** Last elapsed matchday covered by the managed parent's monitoring inbox report. */
  lastReportElapsedRounds?: number;
  appearances?: number;
  goals?: number;
  returnSeason?: number;
  returnReason?: string;
};
export type PlayerLoanOffer = {
  loanClubId: string;
  loanFee: number;
  wageContributionPercent: number;
  durationRounds: number;
  expectedPlayingTime?: LoanPlayingTimeExpectation;
  expectedPosition?: Position;
  purchaseOptionFee?: number;
};
export type PlayerLoanNegotiation = { career: Career; status: "accepted" | "countered" | "rejected"; message: string; counterOffer?: PlayerLoanOffer };
export type CareerTimelineOrigin = { careerId: string; saveName: string; season: number; round: number; date: string };
export type StaffCourseStatus = "Awaiting board" | "In progress" | "Passed" | "Failed" | "Declined" | "Withdrawn";
export type StaffCourseApplication = {
  id: string;
  clubId: string;
  staffId: string;
  courseId: string;
  status: StaffCourseStatus;
  submittedDate: string;
  decisionDate: string;
  completionDate?: string;
  attempt: number;
  boardScore?: number;
  outcomeReason?: string;
};
export type StaffCareerRequest = {
  id: string;
  clubId: string;
  staffId: string;
  kind: "Pay review" | "Promotion" | "Course request";
  status: "Awaiting manager" | "Approved" | "Declined" | "Deferred";
  date: string;
  requestedWeeklyWage: number;
  currentRole?: StaffRole;
  targetRole?: StaffRole;
  courseId?: string;
  reason: string;
  response?: string;
};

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
  playerPairChemistry?: PlayerPairChemistry[];
  managerPromises?: ManagerPromise[];
  relationshipMemory?: RelationshipMemoryEvent[];
  relationshipMemorySequence?: number;
  awardHistory?: SeasonAward[];
  managerHistory?: AIManagerChange[];
  managerCareerHistory?: ManagerCareerAppointment[];
  managerContract?: ManagerContract | null;
  ownershipCareer?: OwnershipCareer | null;
  pendingJobInterview?: ManagerJobInterview | null;
  jobApplicationSequence?: number;
  /** Contract alerts the manager has explicitly decided not to renew this season. */
  contractReviewDecisions?: string[];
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
  /** Recent operational briefings remain available in the manager inbox after newsroom trimming. */
  managerDailyBriefings?: NewsItem[];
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
  defensiveCompactness?: number;
  tacticalPhasePlan?: TacticalPhasePlan;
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
  staffCourseApplications?: StaffCourseApplication[];
  staffCareerRequests?: StaffCareerRequest[];
  managerQualifications?: StaffProfessionalQualification[];
  inboxReadIds?: string[];
  delegatedInboxCategories?: ManagerInboxCategory[];
  pressConferenceResponses?: Record<string, PressConferenceChoice>;
  incomingTransferOffers?: ClubTransferBid[];
  /** Saved, deterministic market activity for the currently processed transfer deadline. */
  deadlineDay?: DeadlineDayState | null;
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
    : `${seed.name} were formed in ${foundingYear} by ${origin} around ${seed.city}. Supporters gave the club its “${nickname.replace(/^the /i, "")}" nickname as it grew alongside the town's working life, and generations of families have made the ground a meeting place on matchday. ${heritage} Today the club remains locally rooted while ${sponsor} backs its next chapter.`;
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
  Europe: "European Champions Cup",
  Asia: "Asian Crown Cup",
  Africa: "African Crown Cup",
  "North America": "North American Crown Cup",
  "South America": "South American Crown Cup",
  Oceania: "Oceania Crown Cup",
};

const ENGLISH_LEAGUE_CUP_NAME = "English League Cup";
const ENGLISH_LOWER_LEAGUE_CUP_NAME = "National League Trophy";
const EUROPEAN_LEAGUE_TROPHY_NAME = "European League Trophy";
const EUROPEAN_CONFERENCE_TROPHY_NAME = "European Conference Trophy";

const LEGACY_COMPETITION_NAMES: Record<string, string> = {
  "The Club Champions Cup": CONTINENTAL_COMPETITION_NAMES.Europe,
  "Asian Champions Cup": CONTINENTAL_COMPETITION_NAMES.Asia,
  "African Champions Cup": CONTINENTAL_COMPETITION_NAMES.Africa,
  "North American Champions Cup": CONTINENTAL_COMPETITION_NAMES["North America"],
  "South American Champions Cup": CONTINENTAL_COMPETITION_NAMES["South America"],
  "Oceania Champions Cup": CONTINENTAL_COMPETITION_NAMES.Oceania,
  "The Club Europa Trophy": EUROPEAN_LEAGUE_TROPHY_NAME,
  "The Club Conference Trophy": EUROPEAN_CONFERENCE_TROPHY_NAME,
  "The Club League Cup": ENGLISH_LEAGUE_CUP_NAME,
  "The Club Trophy": ENGLISH_LOWER_LEAGUE_CUP_NAME,
};

function normalizeLegacyCompetitionNames(career: Career) {
  const replacements = Object.entries(LEGACY_COMPETITION_NAMES)
    .sort(([first], [second]) => second.length - first.length)
    .map(([oldName, newName]) => [new RegExp(oldName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), newName] as const);
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (typeof child === "string" && key !== "id" && !key.endsWith("Id") && !key.endsWith("Ids")) {
        let label = child;
        for (const [pattern, newName] of replacements) label = label.replace(pattern, newName);
        (value as Record<string, unknown>)[key] = label;
      } else visit(child);
    }
  };
  visit(career);
}

export const CONTINENTAL_STAGE_NAMES = ["Round of 32", "Round of 16", "Quarter-final", "Semi-final", "Final"] as const;

function continentalRoundDate(season: number, round: number, competition: ContinentalCompetitionSeason) {
  const startYear = 2026 + season - 1;
  const participantClubs = CLUB_OPTIONS.filter((club) => WORLD_COUNTRIES.some((entry) => entry.country === club.country) && leagueDefinition(club.leagueId).tier === 1);
  const longestLeague = Math.max(18, ...participantClubs.map((club) => leagueDefinition(club.leagueId).rounds));
  const firstLeagueDate = new Date(Date.UTC(startYear, 7, 8));
  const firstTarget = new Date(firstLeagueDate.getTime() + 28 * 86_400_000);
  const targetWeekday = competition.scope === "league-cup" ? 0 : competition.scope === "lower-league-cup" ? 1 : competition.name.includes("League Trophy") ? 4 : competition.name.includes("Conference Trophy") ? 5 : 2;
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
      ? [CONTINENTAL_COMPETITION_NAMES.Europe, EUROPEAN_LEAGUE_TROPHY_NAME, EUROPEAN_CONFERENCE_TROPHY_NAME]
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
  addEnglishKnockoutCup(ENGLISH_LEAGUE_CUP_NAME, "league-cup", leagueCupClubs);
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
  addEnglishKnockoutCup(ENGLISH_LOWER_LEAGUE_CUP_NAME, "lower-league-cup", lowerLeagueClubs);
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
        body: `${winner.name} defeat ${runnerUp.name} ${final.homeGoals}–${final.awayGoals}${final.homePenalties === undefined ? "" : ` on penalties ${final.homePenalties}–${final.awayPenalties}`} in the ${competition.name} final. The title is added to ${competition.scope === "continental" || !competition.scope ? "the continental" : "the domestic cup"} record book.`,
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
      const group = `${confederation} · Group ${String.fromCharCode(65 + groupIndex)}`;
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
  const resultSummary = scheduled.slice(0, 4).map((fixture) => `${fixture.homeCountry} ${fixture.homeGoals}–${fixture.awayGoals} ${fixture.awayCountry}`).join(" · ");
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

function readableClubShortName(name: string, city?: string) {
  const ignored = new Set(["the", "club", "football", "fc", "afc", "association", "sporting", "athletic", "district", "county", "of", "and", "on", "upon", "in", "at", "by", "de", "del", "la", "le", "el"]);
  const tokens = (value: string) => value.normalize("NFKD").replace(/[^\p{L}\p{N} -]/gu, " ").split(/[\s-]+/)
    .filter((word) => word && !/^\d+$/.test(word) && !/^[A-Z]{1,8}\d{1,5}$/i.test(word));
  const words = tokens(name).filter((word) => !ignored.has(word.toLowerCase()));
  const cityWords = city ? tokens(city).filter((word) => !ignored.has(word.toLowerCase())).map((word) => word.toLowerCase()) : [];
  const hasCity = cityWords.length > 0 && words.some((word) => cityWords.includes(word.toLowerCase()));
  // Preserve compact two-word names. For longer names, anchor the badge to
  // the real city and add the club's distinctive local identity word.
  let label = words.length <= 2
    ? words.slice(0, 2).join(" ")
    : hasCity
      ? [words.find((word) => cityWords.includes(word.toLowerCase())), words.find((word) => !cityWords.includes(word.toLowerCase()))].filter(Boolean).join(" ")
      : words.slice(0, 2).join(" ");
  // Keep the distinctive local word even for longer city names. Individual
  // score rows can visually truncate the label; dropping the identity here
  // made several clubs from one city appear to be the same side.
  return label || "Club";
}

function isOpaqueClubShortName(shortName: string, clubId: string) {
  const value = shortName.trim();
  return value === clubId || /\d/.test(value) || /(?:^|[\s·:–—_-])(?:[A-Z]{1,32}\d{1,10}|\d{1,10})$/i.test(value)
    || (/^[A-Z0-9]{5,10}$/i.test(value) && /\d+$/.test(value))
    // Older fixture imports used short uppercase database keys as badge names
    // even when the key did not match the club's saved ID (for example WKV).
    // Seeded readable labels are title case, so these are safe to repair.
    || /^[A-Z]{3,6}$/.test(value);
}

function stripOpaqueClubSuffix(value: string) {
  return value.trim()
    .replace(/(?:^|[\s·:–—_-])[A-Z]{1,10}\d{1,8}[A-Z]{0,2}$/, "")
    .replace(/(?<=\p{Ll})[A-Z]{1,10}\d{1,8}[A-Z]{0,2}$/u, "")
    .replace(/(?<=\p{Ll})\d{1,8}[A-Z]{0,2}$/u, "")
    .replace(/(?:^|[\s·:–—_-])(?:[A-Z]{1,32}\d{1,10}|\d{1,10})$/, "")
    // A few legacy labels joined the short internal code to the proper name
    // without a separator (for example, "PlymouthSoundWPR158"). Remove that
    // final uppercase-code-and-number block before handling numeric ordinals.
    .replace(/(?<=\p{L})[A-Z]{2,10}\d{2,8}$/u, "")
    // Some older exports used the short uppercase key without its numeric
    // suffix, joined directly to the town name ("PlymouthSoundWPR").
    .replace(/(?<=\p{Ll})[A-Z]{3,6}$/u, "")
    // Some older generated names joined the internal code directly to the
    // human-readable name (for example, "PlymouthSound206"). Never expose
    // those database ordinals in the interface or saved career text.
    .replace(/\d+$/g, "")
    .replace(/(?<=\p{L})\d+(?=\p{L})/gu, "")
    .replace(/\s+/g, " ")
    .replace(/[\s·:–—-]+$/g, "")
    .trim();
}

function stripClubCodeSuffix(value: string, clubId: string) {
  const code = clubId.trim();
  if (!code || value.length <= code.length || !value.endsWith(code)) return value.trim();
  const prefix = value.slice(0, -code.length);
  const separated = /[\s·:–—_-]$/.test(prefix);
  const joined = /^[A-Z0-9]{2,10}$/.test(code) && /\p{Ll}$/u.test(prefix);
  return separated || joined ? prefix.replace(/[\s·:–—_-]+$/g, "").trim() : value.trim();
}

function looksLikeClubDatabaseKey(name: string) {
  const value = name.trim();
  return !/\s/.test(value)
    && /^[\p{L}\p{N}]{4,24}$/u.test(value)
    && /\p{L}/u.test(value)
    && /\d/.test(value);
}

function isOpaqueClubDisplayName(name: string, clubId: string) {
  const value = name.trim();
  // Compare against the original label. Comparing the result of
  // stripOpaqueClubSuffix() on both sides made joined database codes invisible
  // to the legacy-save migration (for example, "PlymouthSoundWPR158").
  return value === clubId || stripClubCodeSuffix(value, clubId) !== value || stripOpaqueClubSuffix(value) !== value
    || looksLikeClubDatabaseKey(value) || /^\d{1,15}$/.test(value) || /^[A-Z]{1,32}\d{1,10}$/i.test(value)
    || /^[A-Z]{3,6}$/.test(value) || /(?<=\p{Ll})[A-Z]{3,6}$/u.test(value);
}

function cleanClubDisplayName(name: string, clubId: string, city: string) {
  const original = name.trim();
  const looksLikeDatabaseKey = looksLikeClubDatabaseKey(original);
  let value = stripClubCodeSuffix(stripOpaqueClubSuffix(original), clubId)
    // A few saved careers kept generated ordinals inside the visible name,
    // rather than only at the end (for example "Riverside 163 Vale"). Club
    // identities in this game are words; internal numeric tokens belong to
    // stable IDs, never to the name shown to the player.
    .replace(/\d+/g, " ")
    .replace(/(?<=\p{Ll})(?=\p{Lu})/gu, " ")
    .replace(/\s+/g, " ").trim();
  const place = city.trim().replace(/\d+/g, " ").replace(/\s+/g, " ").trim();
  // Early generated English saves occasionally duplicated the old locality
  // ending when composing a town and club suffix (for example,
  // "Redhavenwick FC" in Redhaven). Repair only an exact city + "wick" join;
  // actual places such as Wickford and Wicklow remain unchanged.
  if (place && !/wick$/i.test(place)) {
    const escapedPlace = place.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    value = value.replace(new RegExp(`^(${escapedPlace})wick(?=\\s|$)`, "i"), "$1");
  }
  // Some old match, archive and transfer records stored the compact fixture
  // key as the club label (for example `WKV` or `SABO68`). Treat pure codes as
  // opaque too; otherwise they look like valid club names and leak into every
  // screen that consumes a saved label.
  const looksLikeCodeFragment = looksLikeDatabaseKey && !/\s/.test(value)
    && (/^[A-Z0-9]{1,8}$/.test(value) || /^[A-Z]{2,}\p{Ll}$/u.test(value));
  if (!looksLikeCodeFragment && value && !isOpaqueClubDisplayName(value, clubId)) return value;
  return place ? `${place} Athletic` : "Independent Athletic Club";
}

function readableClubDisplayName(club: Club) {
  const clubKey = club.id.trim().toUpperCase();
  const resolvedSeedId = resolveClubDirectoryId(club.id)?.toUpperCase();
  const seed = CLUB_SEED_BY_SHORT.get(clubKey) ?? WORLD_CLUB_SEED_BY_SHORT.get(clubKey)
    ?? (resolvedSeedId ? CLUB_SEED_BY_SHORT.get(resolvedSeedId) ?? WORLD_CLUB_SEED_BY_SHORT.get(resolvedSeedId) : undefined);
  const readableSeedName = seed?.name ? cleanClubDisplayName(seed.name, club.id, club.city) : "";
  if (readableSeedName && !isOpaqueClubDisplayName(readableSeedName, club.id)) return readableSeedName;
  const legacyName = LEGACY_DEFAULT_CLUB_NAMES[clubKey];
  const readableLegacyName = legacyName ? cleanClubDisplayName(legacyName, club.id, club.city) : "";
  if (readableLegacyName && !isOpaqueClubDisplayName(readableLegacyName, club.id)) return readableLegacyName;
  const rawCity = club.city.trim();
  const city = stripClubCodeSuffix(stripOpaqueClubSuffix(rawCity), club.id).replace(/\b\d+\b/g, " ").replace(/\s+/g, " ").trim();
  if (city && !isOpaqueClubDisplayName(rawCity, club.id)) return `${city} Athletic`;
  const region = club.region.trim();
  if (region && !isOpaqueClubDisplayName(region, club.id)) return `${region} Athletic`;
  return "Independent Athletic Club";
}

function normalizeLegacyClubLabels(career: Career, previousLabels: Map<string, string>) {
  const knownNames = new Map<string, string>();
  for (const club of [...CLUB_SEEDS, ...WORLD_CLUB_SEEDS]) knownNames.set(club.short, cleanClubDisplayName(club.name, club.short, club.city));
  for (const club of career.clubs) {
    const directoryId = resolveClubDirectoryId(club.id);
    const directoryName = directoryId ? knownNames.get(directoryId) : undefined;
    const name = isOpaqueClubDisplayName(club.name, club.id) && directoryName
      ? directoryName
      : cleanClubDisplayName(club.name, club.id, club.city);
    knownNames.set(club.id, name);
  }
  const knownName = (reference: string) => {
    const direct = knownNames.get(reference) ?? knownNames.get(reference.toUpperCase());
    if (direct) return direct;
    const resolvedId = resolveClubDirectoryId(reference);
    return resolvedId ? knownNames.get(resolvedId) : undefined;
  };

  const clubNamePairs: Array<[string, string]> = [
    ["clubId", "clubName"], ["clubId", "club"],
    ["fromClubId", "fromClubName"], ["toClubId", "toClubName"],
    ["homeClubId", "homeClubName"], ["awayClubId", "awayClubName"],
    ["homeClubId", "homeShortName"], ["awayClubId", "awayShortName"],
    ["clubId", "shortName"], ["opponentClubId", "opponentShortName"],
    ["parentClubId", "parentClubName"], ["loanClubId", "loanClubName"],
    ["sellerClubId", "sellerClubName"], ["buyerClubId", "buyerClubName"],
    ["opponentClubId", "opponent"],
  ];
  const readableTextFields = new Set([
    "headline", "body", "title", "detail", "description", "reason", "message", "notes",
    "club", "clubName", "fromClubName", "toClubName", "homeClubName", "awayClubName",
    "shortName", "homeShortName", "awayShortName", "opponentShortName",
    "parentClubName", "loanClubName", "sellerClubName", "buyerClubName", "opponent",
  ]);
  const replacements = [...previousLabels.entries()]
    .filter(([oldLabel, newLabel]) => oldLabel.trim() && oldLabel !== newLabel)
    .sort(([first], [second]) => second.length - first.length);
  const escapePattern = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const replaceLegacyText = (text: string) => {
    let readable = text;
    for (const [oldLabel, newLabel] of replacements) {
      const escapedLabel = escapePattern(oldLabel);
      // A few early career saves joined the internal club code directly to a
      // story label (for example, "PlymouthSoundWPR158"). Keep normal prose
      // boundaries for ordinary names, but recognize those unmistakable code
      // suffixes so they cannot leak through news, archives or inbox copy.
      const internalCode = /^[A-Z]{2,10}[0-9]{2,8}[A-Z]{0,2}$/.test(oldLabel) || /^[A-Z]{3,6}$/.test(oldLabel);
      if (internalCode) {
        // An attached code is noise, so remove just that suffix. A standalone
        // code is still expanded to the club's proper name below.
        readable = readable.replace(new RegExp(`(?<=\\p{Ll})${escapedLabel}(?![\\p{L}\\p{N}])`, "gu"), "");
      }
      const isolatedLabel = `(?<![\\p{L}\\p{N}])${escapedLabel}(?![\\p{L}\\p{N}])`;
      readable = readable.replace(new RegExp(isolatedLabel, "gu"), newLabel);
    }
    return readable;
  };
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    for (const [idField, nameField] of clubNamePairs) {
      const id = record[idField];
      const name = record[nameField];
      if (typeof id !== "string" || typeof name !== "string" || !isOpaqueClubDisplayName(name, id)) continue;
       record[nameField] = knownName(id) ?? knownName(name) ?? cleanClubDisplayName(name, id, "");
    }
    for (const [key, child] of Object.entries(record)) {
      if (typeof child === "string" && readableTextFields.has(key)) {
        record[key] = replaceLegacyText(child);
      } else if (Array.isArray(child) && readableTextFields.has(key)) {
        record[key] = child.map((item) => typeof item === "string" ? replaceLegacyText(item) : item);
        visit(record[key]);
      } else visit(child);
    }
  };
  visit(career);
}

function isClippedClubShortName(shortName: string) {
  return /\b(?:of|the|and|on|upon|in|at|by|to|under|over|de|del|la|le|el)$/i.test(shortName.trim());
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
    const clubName = cleanClubDisplayName(club.name, club.short, club.city);
    const league = leagueDefinition(club.leagueId);
    const economy = leagueEconomy(league.tier);
    const reputationScale = Math.max(0.72, Math.min(1.38, 0.58 + club.reputation / 125));
    const weeklyBudget = Math.round(economy.weeklyWageBudget * reputationScale / 10_000) * 10_000;
    const initialCapacity = club.capacity;
    const identity = STADIUM_IDENTITIES[index % STADIUM_IDENTITIES.length];
    const maximumDefaultTiers = initialCapacity < 8_000 ? 1 : initialCapacity < 25_000 ? 2 : initialCapacity < 45_000 ? 3 : 4;
    const standTiers = Object.fromEntries(Object.entries(identity.tiers).map(([side, tier]) => [side, Math.min(maximumDefaultTiers, tier)])) as StandTiers;
    const story = makeClubStory({ ...club, name: clubName }, index);
    const personnel = createClubPersonnel(club.short, clubName, staffStartIndexForClub(club.short));
    const stadiumName = index < STADIUM_IDENTITIES.length ? identity.name : `${club.city} ${["Park", "Ground", "Lane", "Stadium", "Field", "End"][index % 6]}`;
    const standDesigns = defaultStandDesigns(identity.architecture, club.short);
    const boxes = Math.max(2, Math.round(club.reputation / 5));
    return {
      id: club.short,
      name: clubName,
      shortName: readableClubShortName(clubName, club.city),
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
      dna: createClubDNA(club.short, clubName, club.reputation),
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
    schemaVersion: 53,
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
    defensiveCompactness: 55,
    matchMode: "Highlights",
    activeMatch: null,
    teamTalk: "Encouraging",
    kitDesignReady: false,
    kitPatterns: { home: "Stripes", away: "Clean Block", third: "Pixel Fade" },
    kitCollectionSeason: 0,
    scoutingReports: [],
    inboxReadIds: [],
    contractReviewDecisions: [],
    pressConferenceResponses: {},
    incomingTransferOffers: [],
    jobApplicationSequence: 0,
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
  const selectionRating = (player: Player, position: Position) => playerFootballQuality(player) + getPlayerConditionModifier(player.condition ?? 100) + (player.morale - 60) * 0.025 + (getPlayerPositionProficiency(player, position) - 55) * 0.095;
  const available = (clubPlayers ?? players.filter((player) => player.clubId === clubId)).filter((player) => player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0);
  const lineup: Player[] = [];
  for (const position of getFormationSlots(formation)) {
    available.sort((first, second) => selectionRating(second, position) - selectionRating(first, position) || first.id.localeCompare(second.id));
    const chosen = available.shift();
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
  const score = (player: Player, position: Position) => {
    const attributes = player.attributes;
    const tacticalAttributeAverage = styleAttributes.reduce((sum, attribute) => sum + (attributes?.[attribute] ?? 50), 0) / styleAttributes.length;
    const roleBonus = styleRoles.includes(player.role ?? "") ? 0.8 + managerAbility * 0.012 : 0;
    const roleLearning = ((player.roleFamiliarity ?? 55) - 55) * 0.018;
    // Selection needs to respond strongly to the chosen style. The match
    // ability baseline applies role-weighted quality separately once selected.
    return player.overall
      + getPlayerConditionModifier(player.condition ?? 100)
      + (player.morale - 60) * 0.025
      + (tacticalAttributeAverage - 50) * tacticalWeight
      + roleBonus
      + roleLearning
      + (getPlayerPositionProficiency(player, position) - 55) * 0.095;
  };
  const eligible = (playersByClub?.get(clubId) ?? career.players.filter((player) => player.clubId === clubId))
    .filter((player) => player.clubId === clubId && player.age >= 16 && !player.retired && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0);
  const available = [...eligible];
  const selected: Player[] = [];
  for (const position of getFormationSlots(tactics.formation)) {
    available.sort((first, second) => score(second, position) - score(first, position) || first.id.localeCompare(second.id));
    const chosen = available[0];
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
  const previousClubLabels = new Map<string, string>();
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
      const savedNameIsDefault = oldClub.name === LEGACY_DEFAULT_CLUB_NAMES[oldClub.id.toUpperCase()];
      return {
        ...baseClub,
        ...oldClub,
        ...(refreshWorldIdentity ? {
          name: savedNameIsDefault ? baseClub.name : oldClub.name,
          shortName: isOpaqueClubShortName(oldClub.shortName, oldClub.id) || isClippedClubShortName(oldClub.shortName) ? baseClub.shortName : oldClub.shortName,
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
  next.managerQualifications = (next.managerQualifications ?? []).filter((qualification) =>
    qualification && typeof qualification.courseId === "string" && typeof qualification.title === "string"
    && typeof qualification.focus === "string" && typeof qualification.completedDate === "string"
    && Number.isInteger(qualification.attempt) && qualification.attempt > 0);
  if (!next.managerCareerHistory?.length) next.managerCareerHistory = migrateManagerCareerHistory(next);
  else if (!next.unemployed && !activeManagerCareerAppointment(next)) {
    next.managerCareerHistory.push(createManagerCareerAppointment(next.id, getClub(next), next.season, next.round, next.managerCareerHistory.length));
  }
  if (next.unemployed) next.managerContract = null;
  else if (!next.managerContract || next.managerContract.clubId !== next.clubId) next.managerContract = createManagerContract(getClub(next), next.managerReputation, next.season);
  const activeAppointment = activeManagerCareerAppointment(next);
  if (activeAppointment && next.managerContract) activeAppointment.contract ??= { ...next.managerContract };
  next.playerLoans ??= [];
  for (const loan of next.playerLoans) {
    if (!LOAN_PLAYING_TIME_EXPECTATIONS.includes(loan.expectedPlayingTime as LoanPlayingTimeExpectation)) delete loan.expectedPlayingTime;
    if (!["GK", "DEF", "MID", "FWD"].includes(loan.expectedPosition ?? "")) delete loan.expectedPosition;
    if (!Number.isSafeInteger(loan.purchaseOptionFee) || (loan.purchaseOptionFee ?? 0) <= 0 || (loan.purchaseOptionFee ?? 0) > 1_000_000_000) delete loan.purchaseOptionFee;
    if (loan.startOverall !== undefined && (!Number.isFinite(loan.startOverall) || loan.startOverall < 1 || loan.startOverall > 99)) delete loan.startOverall;
    if (loan.lastReportElapsedRounds !== undefined && (!Number.isSafeInteger(loan.lastReportElapsedRounds) || loan.lastReportElapsedRounds < 0)) delete loan.lastReportElapsedRounds;
  }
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
      next.news.unshift({ id: `continental-calendar-migration-s${next.season}`, date: dateLabel(getCalendarDate(next)), headline: "Continental qualifiers confirmed for next season", body: "The new continental club schedule was introduced after this season’s opening qualifying round. Clubs will begin their regional competitions from the opening weeks next season.", type: "club" });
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
  next.staffCourseApplications = (next.staffCourseApplications ?? []).filter((application) =>
    application && typeof application.id === "string" && typeof application.staffId === "string"
    && typeof application.clubId === "string" && typeof application.courseId === "string" && typeof application.submittedDate === "string"
    && typeof application.decisionDate === "string"
    && ["Awaiting board", "In progress", "Passed", "Failed", "Declined", "Withdrawn"].includes(application.status)
    && Number.isInteger(application.attempt) && application.attempt > 0);
  next.staffCareerRequests = (next.staffCareerRequests ?? []).filter((request) =>
    request && typeof request.id === "string" && typeof request.clubId === "string" && typeof request.staffId === "string"
    && ["Pay review", "Promotion", "Course request"].includes(request.kind)
    && ["Awaiting manager", "Approved", "Declined", "Deferred"].includes(request.status)
    && typeof request.date === "string" && Number.isFinite(request.requestedWeeklyWage) && typeof request.reason === "string"
    && (request.kind !== "Course request" || typeof request.courseId === "string"));
  for (const club of next.clubs) {
    const previousName = club.name;
    const previousShortName = club.shortName;
    const clubKey = club.id.toUpperCase();
    const legacyDefaultName = LEGACY_DEFAULT_CLUB_NAMES[clubKey];
    const currentDefaultName = DEFAULT_CLUB_NAME_BY_ID.get(clubKey);
    if (legacyDefaultName && previousName === legacyDefaultName && currentDefaultName) club.name = currentDefaultName;
    if (isOpaqueClubDisplayName(club.name, club.id)) club.name = readableClubDisplayName(club);
    else club.name = cleanClubDisplayName(club.name, club.id, club.city);
    if (isOpaqueClubShortName(club.shortName, club.id) || isClippedClubShortName(club.shortName)) {
      club.shortName = readableClubShortName(club.name, club.city);
    }
    // Old saves sometimes embedded internal club IDs or abbreviated labels in
    // news copy and season records. Keep aliases so those references can be
    // expanded alongside the club's own name when the save is normalized.
    if (club.id.trim()) previousClubLabels.set(club.id, club.name);
    if (isOpaqueClubShortName(previousShortName, club.id)) previousClubLabels.set(previousShortName, club.name);
    if (previousName !== club.name) previousClubLabels.set(previousName, club.name);
    if (previousShortName !== club.shortName) previousClubLabels.set(previousShortName, club.name);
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
      person.professionalQualifications = (person.professionalQualifications ?? []).filter((qualification) =>
        qualification && typeof qualification.courseId === "string" && typeof qualification.title === "string"
        && typeof qualification.completedDate === "string" && Number.isInteger(qualification.attempt));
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
    club.aiTactics.tacticalPhasePlan = normalizeTacticalPhasePlan(club.aiTactics.tacticalPhasePlan ?? tacticalPhasePlanForStyle(club.aiTactics.style));
    club.aiTactics.defensiveCompactness = Number.isFinite(club.aiTactics.defensiveCompactness)
      ? Math.max(0, Math.min(100, Math.round(club.aiTactics.defensiveCompactness!)))
      : 55;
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
    // Repair this exact sentence pattern in existing saves as well as using
    // the corrected wording for newly generated club biographies.
    club.bio = club.bio.replace(/The club's the ([^ ]+) identity grew alongside the town's working life,/i, (_match, nickname: string) =>
      `Supporters gave the club its “${nickname.charAt(0).toUpperCase()}${nickname.slice(1)}” nickname as it grew alongside the town's working life,`);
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
    if (Array.isArray(player.seasonAttributeHistory)) {
      player.seasonAttributeHistory = player.seasonAttributeHistory
        .filter((entry) => entry && Number.isFinite(entry.season) && entry.startAttributes && entry.endAttributes && entry.changes)
        .slice(-12);
    }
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
    if (!getPlayerRoleOptions(player).includes(player.role as TacticalRole)) player.role = POSITION_ROLE_OPTIONS[player.position][0];
    player.roleFamiliarity = Math.max(0, Math.min(100, Number.isFinite(player.roleFamiliarity) ? player.roleFamiliarity! : 55));
    if (player.preferredFoot && !["Left", "Right", "Both"].includes(player.preferredFoot)) delete player.preferredFoot;
    if (player.preferredFlank && !["Left", "Right", "Either"].includes(player.preferredFlank)) delete player.preferredFlank;
    if (player.preferredPositions) player.preferredPositions = [...new Set(player.preferredPositions.filter((position) => ["GK", "DEF", "MID", "FWD"].includes(position)))].slice(0, 4);
    if (player.preferredRoles) player.preferredRoles = [...new Set(player.preferredRoles.filter((role) => ALL_TACTICAL_ROLES.includes(role)))].slice(0, 5);
    if (player.positionProficiency) player.positionProficiency = Object.fromEntries(Object.entries(player.positionProficiency).filter(([position, value]) =>
      ["GK", "DEF", "MID", "FWD"].includes(position) && Number.isFinite(value)).map(([position, value]) => [position, Math.max(0, Math.min(100, Math.round(value!)))])) as Partial<Record<Position, number>>;
    if (player.positionTrainingProgress) player.positionTrainingProgress = Object.fromEntries(Object.entries(player.positionTrainingProgress).filter(([position, value]) =>
      ["GK", "DEF", "MID", "FWD"].includes(position) && Number.isFinite(value)).map(([position, value]) => [position, Math.max(0, Math.min(5.99, value!))])) as Partial<Record<Position, number>>;
    if (player.positionTrainingIntensity && !["Steady", "Focused", "Intensive"].includes(player.positionTrainingIntensity)) delete player.positionTrainingIntensity;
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
  const chemistryPairs = new Map<string, PlayerPairChemistry>();
  for (const pair of next.playerPairChemistry ?? []) {
    if (!pair || typeof pair.playerAId !== "string" || typeof pair.playerBId !== "string" || pair.playerAId === pair.playerBId
      || !knownPlayerIds.has(pair.playerAId) || !knownPlayerIds.has(pair.playerBId)) continue;
    const [playerAId, playerBId] = [pair.playerAId, pair.playerBId].sort();
    const sharedMinutes = Math.max(0, Math.min(20_000, Math.floor(Number.isFinite(pair.sharedMinutes) ? pair.sharedMinutes : 0)));
    const sharedTrainingSessions = Math.max(0, Math.min(100, Number.isFinite(pair.sharedTrainingSessions) ? pair.sharedTrainingSessions! : 0));
    if (sharedMinutes < 1 && sharedTrainingSessions <= 0) continue;
    const key = `${playerAId}\u0000${playerBId}`;
    const current = chemistryPairs.get(key);
    const normalized: PlayerPairChemistry = {
      playerAId,
      playerBId,
      sharedMinutes,
      ...(sharedTrainingSessions > 0 ? { sharedTrainingSessions } : {}),
      lastPlayedSeason: Math.max(1, Math.floor(Number.isFinite(pair.lastPlayedSeason) ? pair.lastPlayedSeason : next.season)),
      lastPlayedRound: Math.max(0, Math.floor(Number.isFinite(pair.lastPlayedRound) ? pair.lastPlayedRound : next.round)),
    };
    if (!current || normalized.sharedMinutes > current.sharedMinutes || normalized.lastPlayedSeason > current.lastPlayedSeason
      || normalized.lastPlayedSeason === current.lastPlayedSeason && normalized.lastPlayedRound > current.lastPlayedRound) chemistryPairs.set(key, normalized);
  }
  next.playerPairChemistry = [...chemistryPairs.values()]
    .sort((first, second) => second.lastPlayedSeason - first.lastPlayedSeason || second.lastPlayedRound - first.lastPlayedRound || second.sharedMinutes - first.sharedMinutes)
    .slice(0, 800);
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
  next.defensiveCompactness = Number.isFinite(next.defensiveCompactness) ? Math.max(0, Math.min(100, Math.round(next.defensiveCompactness!))) : 55;
  next.tacticalPhasePlan = normalizeTacticalPhasePlan(next.tacticalPhasePlan);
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
  next.kitPatterns ??= { home: "Stripes", away: "Clean Block", third: "Pixel Fade" };
  if (!next.kitDesignReady && next.kitCollectionSeason !== next.season && next.kitPatterns.home === "Engineered Grid" && next.kitPatterns.away === "Clean Block" && next.kitPatterns.third === "Pixel Fade") {
    next.kitPatterns = { ...next.kitPatterns, home: "Stripes" };
  }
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
  next.jobApplicationSequence ??= 0;
  next.contractReviewDecisions ??= [];
  next.inboxReadIds ??= [];
  const delegableInboxCategories = new Set<ManagerInboxCategory>(MANAGER_INBOX_DELEGATION_OPTIONS.map((option) => option.category));
  next.delegatedInboxCategories = [...new Set((next.delegatedInboxCategories ?? []).filter((category): category is ManagerInboxCategory => delegableInboxCategories.has(category)))];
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
      if (!(["In possession", "In transition", "Out of possession"].includes(phase)) || !managedSeniorPlayerIds.has(playerId) || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return [];
      return [[`${phase}|${playerId}`, { x: Math.round(Math.min(408, Math.max(32, point.x))), y: Math.round(Math.min(648, Math.max(32, point.y))) }]];
    }));
    const playerRoles = Object.fromEntries(Object.entries(system.playerRoles ?? {}).flatMap(([playerId, role]) => {
      const player = next.players.find((item) => item.id === playerId);
      return player && managedSeniorPlayerIds.has(playerId) && getPlayerRoleOptions(player).includes(role as TacticalRole) ? [[playerId, role]] : [];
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
      defensiveCompactness: bounded(system.defensiveCompactness, 55),
      tacticalPhasePlan: normalizeTacticalPhasePlan(system.tacticalPhasePlan),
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
  normalizeLegacyClubLabels(next, previousClubLabels);
  normalizeLegacyCompetitionNames(next);
  next.schemaVersion = Math.max(next.schemaVersion ?? 1, 54);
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
    saveName: source.saveName?.trim() || `${source.manager} · ${sourceClub.name}`,
    season: source.season,
    round: source.round,
    date: getCalendarDate(source),
  };
  branch.timelineDepth = (source.timelineDepth ?? 0) + 1;
  branch.schemaVersion = 53;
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
  const rows = career.clubs.filter((club) => club.leagueId === leagueId).map((club) => ({ clubId: club.id, club: getClub(career, club.id).name, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }));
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
    if (career.news.some((item) => item.id === id) || career.managerDailyBriefings?.some((item) => item.id === id)) continue;
    const seed = stableSeed(`${career.id}:${date}:daily-office`);
    const seasonStart = `${2026 + career.season - 1}-07-01`;
    const dayNumber = Math.floor((new Date(`${date}T12:00:00.000Z`).getTime() - new Date(`${seasonStart}T12:00:00.000Z`).getTime()) / 86_400_000);
    const injured = seniorSquad.filter((player) => (player.injuryWeeksRemaining ?? 0) > 0);
    const unsettled = seniorSquad.filter((player) => player.morale <= 42 || (player.managerRapport ?? 50) <= 38).sort((first, second) => first.morale - second.morale || first.name.localeCompare(second.name));
    const nextFixture = getNextFixture(career);
    const opponentId = nextFixture ? nextFixture.homeClubId === club.id ? nextFixture.awayClubId : nextFixture.homeClubId : null;
    const opponent = opponentId ? career.clubs.find((item) => item.id === opponentId) : null;
    const daysUntilFixture = nextFixture
      ? Math.round((new Date(`${nextFixture.date}T12:00:00.000Z`).getTime() - new Date(`${date}T12:00:00.000Z`).getTime()) / 86_400_000)
      : Number.POSITIVE_INFINITY;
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
    } else if (opponent && nextFixture && daysUntilFixture >= 0 && daysUntilFixture <= 3) {
      const homeClub = career.clubs.find((item) => item.id === nextFixture.homeClubId);
      const ground = homeClub?.stadium.name ?? homeClub?.name ?? "the home ground";
      const unavailable = seniorSquad.filter((player) => (player.injuryWeeksRemaining ?? 0) > 0 || (player.suspensionMatchesRemaining ?? 0) > 0);
      const opponentResults = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
        .filter((result) => result.season === career.season && result.played && result.date < date
          && result.homeGoals !== null && result.awayGoals !== null
          && (result.homeClubId === opponent.id || result.awayClubId === opponent.id))
        .sort((first, second) => second.date.localeCompare(first.date))
        .slice(0, 2)
        .map((result) => {
          const opponentAtHome = result.homeClubId === opponent.id;
          const scored = opponentAtHome ? result.homeGoals! : result.awayGoals!;
          const conceded = opponentAtHome ? result.awayGoals! : result.homeGoals!;
          const opponentOfOpponentId = opponentAtHome ? result.awayClubId : result.homeClubId;
          const opponentOfOpponent = career.clubs.find((item) => item.id === opponentOfOpponentId)?.name ?? "their opponent";
          const outcome = scored > conceded ? "W" : scored < conceded ? "L" : "D";
          return `${outcome} ${scored}–${conceded} vs ${opponentOfOpponent}`;
        });
      const scoutingReport = getOppositionScoutingReport(career, nextFixture.id);
      const unavailableSummary = unavailable.length
        ? `${unavailable.length} unavailable: ${unavailable.slice(0, 4).map((player) => `${player.name} (${(player.injuryWeeksRemaining ?? 0) > 0 ? `injured, ${player.injuryWeeksRemaining}w` : `suspended, ${player.suspensionMatchesRemaining} match${player.suspensionMatchesRemaining === 1 ? "" : "es"}`})`).join(", ")}${unavailable.length > 4 ? `, plus ${unavailable.length - 4} more` : ""}.`
        : "No first-team injuries or suspensions are currently recorded.";
      const resultsSummary = opponentResults.length ? `Recent results: ${opponentResults.join(" · ")}.` : "No earlier competitive results are recorded for them this season.";
      const scoutingSummary = scoutingReport
        ? `Scouting report: ${opponent.name} have been observed using ${scoutingReport.opponentStyle.toLowerCase()} in a ${scoutingReport.opponentFormation}; staff recommend ${scoutingReport.recommendedPlan.toLowerCase()}.`
        : "No opposition scouting report has been filed, so their shape, style and personnel are unverified. Review Tactics or commission analysis if time allows.";
      headline = `Match briefing · ${opponent.name} in ${daysUntilFixture} day${daysUntilFixture === 1 ? "" : "s"}`;
      body = `Fixture: ${homeClub?.name ?? club.name} vs ${career.clubs.find((item) => item.id === nextFixture.awayClubId)?.name ?? opponent.name} on ${dateLabel(nextFixture.date)} at ${ground}. ${resultsSummary} Squad availability: ${unavailableSummary} ${scoutingSummary}`;
      category = "Match analysis";
      route = "tactics";
      relatedPlayerIds = unavailable.slice(0, 6).map((player) => player.id);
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
    const briefing: NewsItem = { id, date: dateLabel(date), headline, body, type: category === "Press conference" ? "press" : "club", source: category === "Press conference" ? "Club press office" : "The Club · Internal", inboxCategory: category, inboxRoute: route, inboxPriority: "Update", relatedPlayerIds, relatedClubIds: opponent ? [opponent.id] : [club.id] };
    career.managerDailyBriefings = [...(career.managerDailyBriefings ?? []), briefing].slice(-180);
    career.news.unshift(briefing);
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
  const resolvedId = resolveClubDirectoryId(clubId) ?? clubId;
  const club = career.clubs.find((item) => item.id === resolvedId)
    ?? career.clubs.find((item) => item.id.toUpperCase() === resolvedId.toUpperCase())
    ?? getClubArchiveProfile(career, resolvedId);
  // Repair legacy/generated identifiers once on the shared object so club
  // names, badges, scores and news use the same readable identity everywhere.
  if (isOpaqueClubDisplayName(club.name, club.id)) club.name = readableClubDisplayName(club);
  else club.name = cleanClubDisplayName(club.name, club.id, club.city);
  if (isOpaqueClubShortName(club.shortName, club.id) || isClippedClubShortName(club.shortName)) {
    club.shortName = readableClubShortName(club.name, club.city);
  } else {
    const cleanShortName = stripClubCodeSuffix(stripOpaqueClubSuffix(club.shortName), club.id).replace(/\s+/g, " ").trim();
    club.shortName = cleanShortName || readableClubShortName(club.name, club.city);
  }
  return club;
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
    next.finance.unshift({ date: getCalendarDate(next), label: `Owner investment received · ${club.name}`, amount: investment });
    if (debtRepayment > 0) next.finance.unshift({ date: getCalendarDate(next), label: `Debt repaid from owner investment · ${club.name}`, amount: -debtRepayment });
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
    recordOwnershipEvent(career, { id: `${career.id}-owner-review-${clubId}-s${finishedSeason}`, season: finishedSeason, clubId, clubName: club.name, kind: "Season review", title: `${club.name} ownership review · objective ${outcome}`, detail, amount: 0 });
    career.news.unshift({ id: `owner-review-${clubId}-s${finishedSeason}`, date: "Season review", headline: `${club.name} ownership review · objective ${outcome}`, body: detail, type: "club", source: "Ownership office", reliability: 100, relatedClubIds: [clubId] });
  }
  ownership.lastReviewedSeason = finishedSeason;
}

function getClubArchiveProfile(career: Career, clubId: string): Club {
  const resolvedId = resolveClubDirectoryId(clubId) ?? clubId;
  const active = career.clubs.find((item) => item.id === resolvedId);
  if (active) return active;
  const directory = CLUB_DIRECTORY_BY_ID.get(resolvedId);
  if (!directory) throw new Error(`Club ${clubId} is not present in this career or the world directory.`);
  const leagueId = worldLeagueIdForClub(resolvedId, career.worldLeagueOverrides) ?? directory.leagueId;
  const league = leagueDefinition(leagueId);
  const template = career.clubs.find((item) => item.country === directory.country) ?? career.clubs[0];
  const foundedYear = directory.foundedYear;
  return {
    ...structuredClone(template),
    id: directory.id,
    shortName: readableClubShortName(directory.name, directory.city),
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
      const penalties = final.homePenalties === undefined ? undefined : `${final.homeClubId === club.id ? final.homePenalties : final.awayPenalties}–${final.homeClubId === club.id ? final.awayPenalties : final.homePenalties}`;
      return [{
        season: record.season,
        competition: record.competition,
        scope: "National" as const,
        result: isWinner ? "Winner" as const : "Runner-up" as const,
        opponent: isWinner ? record.runnerUpClubName : record.winnerClubName,
        opponentClubId: opponentId,
        score: `${goalsFor}–${goalsAgainst}`,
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
      const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}–${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
      return [{
        season: record.season,
        competition: record.competition,
        scope: "Continental" as const,
        result: isWinner ? "Winner" as const : "Runner-up" as const,
        opponent: isWinner ? record.runnerUpClubName : record.winnerClubName,
        opponentClubId: opponentId,
        score: `${goalsFor}–${goalsAgainst}`,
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
    const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}–${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
    return [{
      season: record.season,
      competition: record.name,
      scope: "National" as const,
      result: isWinner ? "Winner" as const : "Runner-up" as const,
      opponent: getClub(career, opponentId).name,
      opponentClubId: opponentId,
      score: `${goalsFor}–${goalsAgainst}`,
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
    const penalties = record.final.homePenalties === undefined ? undefined : `${record.final.homeClubId === club.id ? record.final.homePenalties : record.final.awayPenalties}–${record.final.homeClubId === club.id ? record.final.awayPenalties : record.final.homePenalties}`;
    return [{
      season: record.season,
      competition: record.name,
      scope: "Continental" as const,
      result: isWinner ? "Winner" as const : "Runner-up" as const,
      opponent: getClub(career, opponentId).name,
      opponentClubId: opponentId,
      score: `${goalsFor}–${goalsAgainst}`,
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
  if (biggestWin) resultHighlights.push({ kind: "result", headline: "Largest recorded win", detail: `${biggestWin.goalsFor}–${biggestWin.goalsAgainst} against ${biggestWin.opponent.club} · round ${biggestWin.round}.`, clubId: biggestWin.opponent.clubId });
  if (biggestDefeat) resultHighlights.push({ kind: "result", headline: "Heaviest recorded defeat", detail: `${biggestDefeat.goalsFor}–${biggestDefeat.goalsAgainst} against ${biggestDefeat.opponent.club} · round ${biggestDefeat.round}.`, clubId: biggestDefeat.opponent.clubId });
  if (entry.position === 1) resultHighlights.push({ kind: "honour", headline: `${record.leagueName} champions`, detail: `${entry.club} finished first with ${entry.points} points.` });
  if (entry.promoted) resultHighlights.push({ kind: "moment", headline: "Promotion secured", detail: `${entry.club} moved up from the ${record.leagueName} after this campaign.` });
  if (entry.relegated) resultHighlights.push({ kind: "moment", headline: "Relegation confirmed", detail: `${entry.club} dropped out of the ${record.leagueName} at the end of the season.` });
  const cupFinal = cup?.final.homeClubId === clubId || cup?.final.awayClubId === clubId ? cup.final : null;
  const cupOpponent = cupFinal ? (cupFinal.homeClubId === clubId ? cupFinal.awayClubId : cupFinal.homeClubId) : null;
  if (cup && cupFinal && cupOpponent) {
    const cupWon = cup.winnerClubId === clubId;
    const goalsFor = cupFinal.homeClubId === clubId ? cupFinal.homeGoals : cupFinal.awayGoals;
    const goalsAgainst = cupFinal.homeClubId === clubId ? cupFinal.awayGoals : cupFinal.homeGoals;
    const penalties = cupFinal.homePenalties === undefined ? "" : ` after a ${cupFinal.homeClubId === clubId ? cupFinal.homePenalties : cupFinal.awayPenalties}–${cupFinal.homeClubId === clubId ? cupFinal.awayPenalties : cupFinal.homePenalties} shoot-out`;
    const opponentName = cupOpponent === cup.winnerClubId ? cup.winnerClubName : cup.runnerUpClubName;
    resultHighlights.push({ kind: "honour", headline: `${cup.competition} · ${cupWon ? "winners" : "finalists"}`, detail: `${entry.club} ${goalsFor}–${goalsAgainst} ${opponentName}${penalties}.`, clubId: cupOpponent });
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
    const penalties = continentalFinal.homePenalties === undefined ? "" : ` after a ${continentalFinal.homeClubId === clubId ? continentalFinal.homePenalties : continentalFinal.awayPenalties}–${continentalFinal.homeClubId === clubId ? continentalFinal.awayPenalties : continentalFinal.homePenalties} shoot-out`;
    const opponentName = continentalOpponent === continental.winnerClubId ? continental.runnerUpClubName : continental.winnerClubName;
    resultHighlights.push({ kind: "honour", headline: `${continental.competition} · ${won ? "winners" : "finalists"}`, detail: `${entry.club} ${goalsFor}–${goalsAgainst} ${opponentName}${penalties}.`, clubId: continentalOpponent });
  }
  for (const playoff of record.playoffResults ?? []) {
    if (playoff.homeClubId !== clubId && playoff.awayClubId !== clubId) continue;
    const opponentId = playoff.homeClubId === clubId ? playoff.awayClubId : playoff.homeClubId;
    const opponent = record.table.find((row) => row.clubId === opponentId);
    const homeWon = playoff.winnerClubId === playoff.homeClubId;
    const won = playoff.winnerClubId === clubId;
    resultHighlights.push({ kind: "moment", headline: `${playoff.stage} · ${won ? "won" : "lost"}`, detail: `${playoff.homeGoals}–${playoff.awayGoals}${opponent ? ` against ${opponent.club}` : ""}${homeWon ? " · advanced" : " · eliminated"}.`, ...(opponent ? { clubId: opponent.clubId } : {}) });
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
  if (biggestWin) highlights.push({ kind: "result", headline: "Largest recorded win", detail: `${biggestWin.forGoals}–${biggestWin.againstGoals} against ${biggestWin.opponent?.name ?? "an unlisted opponent"} · round ${biggestWin.fixture.round}.`, ...(biggestWin.opponent ? { clubId: biggestWin.opponent.id } : {}) });
  if (highestScoring && highestScoring.fixture.id !== biggestWin?.fixture.id) highlights.push({ kind: "result", headline: "Highest-scoring recorded match", detail: `${highestScoring.forGoals}–${highestScoring.againstGoals} against ${highestScoring.opponent?.name ?? "an unlisted opponent"} · round ${highestScoring.fixture.round}.`, ...(highestScoring.opponent ? { clubId: highestScoring.opponent.id } : {}) });
  for (const fixture of matches) for (const event of fixture.events ?? []) {
    if (event.type === "goal" && event.clubId === clubId && event.playerId) {
      const scorer = scorerTotals.get(event.playerId) ?? { playerId: event.playerId, playerName: event.playerName ?? career.players.find((player) => player.id === event.playerId)?.name ?? "Unknown player", goals: 0 };
      scorer.goals += 1;
      scorerTotals.set(event.playerId, scorer);
    }
    if (event.type === "goal" && event.clubId === clubId && event.minute >= 80) {
      const match = scores.find((item) => item.fixture.id === fixture.id);
      if (match && match.margin > 0) highlights.push({ kind: "moment", headline: `Late goal · ${event.minute}′`, detail: `${event.playerName ?? "A goalscorer"} scored in the closing stages of a ${match.forGoals}–${match.againstGoals} win${match.opponent ? ` over ${match.opponent.name}` : ""}.`, ...(event.playerId ? { playerId: event.playerId } : {}), ...(match.opponent ? { clubId: match.opponent.id } : {}) });
    }
  }
  const leadingScorers = [...scorerTotals.values()].sort((a, b) => b.goals - a.goals || a.playerName.localeCompare(b.playerName)).slice(0, 5);
  const awardHighlights = (career.awardHistory ?? []).filter((award) => award.clubId === clubId && award.season === season)
    .sort((a, b) => a.award.localeCompare(b.award) || a.playerName.localeCompare(b.playerName));
  for (const award of awardHighlights.slice(0, 3)) highlights.push({ kind: "honour", headline: award.award, detail: `${award.playerName} · ${award.appearances} appearances, ${award.goals} goals and ${award.assists} assists in ${award.leagueName}.`, playerId: award.playerId });
  const seasonTransfers = (career.transferHistory ?? []).filter((transfer) => transfer.season === season && (transfer.fromClubId === clubId || transfer.toClubId === clubId))
    .sort((a, b) => b.fee - a.fee || a.playerName.localeCompare(b.playerName));
  for (const transfer of seasonTransfers.slice(0, 2)) highlights.push({ kind: "transfer", headline: `${transfer.playerName} ${transfer.toClubId === clubId ? "arrives" : "departs"}`, detail: `${transfer.fromClubName} → ${transfer.toClubName} · ${transfer.fee > 0 ? formatMoney(transfer.fee) : "free transfer"}.`, playerId: transfer.playerId, clubId: transfer.toClubId === clubId ? transfer.fromClubId ?? undefined : transfer.toClubId });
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

function rolePairCompatibility(first: Player, second: Player) {
  const firstRoleName = (first.role ?? POSITION_ROLE_OPTIONS[first.position][0]) as TacticalRole;
  const secondRoleName = (second.role ?? POSITION_ROLE_OPTIONS[second.position][0]) as TacticalRole;
  const firstPosition = ROLE_POSITIONS[firstRoleName] ?? first.position;
  const secondPosition = ROLE_POSITIONS[secondRoleName] ?? second.position;
  const firstRole = firstRoleName.toLowerCase();
  const secondRole = secondRoleName.toLowerCase();
  const has = (role: string, ...terms: string[]) => terms.some((term) => role.includes(term));
  const defender = firstPosition === "DEF" ? first : secondPosition === "DEF" ? second : null;
  const midfielder = firstPosition === "MID" ? first : secondPosition === "MID" ? second : null;
  const forward = firstPosition === "FWD" ? first : secondPosition === "FWD" ? second : null;
  if (firstPosition === "GK" && secondPosition === "DEF" || secondPosition === "GK" && firstPosition === "DEF") return 4;
  if (firstPosition === "DEF" && secondPosition === "DEF") return 3;
  if (defender && midfielder) {
    const defenderRole = (defender.role ?? POSITION_ROLE_OPTIONS.DEF[0]).toLowerCase();
    const midfieldRole = (midfielder.role ?? POSITION_ROLE_OPTIONS.MID[0]).toLowerCase();
    if (has(defenderRole, "wing-back", "full-back") && has(midfieldRole, "wide midfielder", "inside forward")) return 9;
    if (has(defenderRole, "ball-playing") && has(midfieldRole, "playmaker", "holding midfielder", "box-to-box")) return 8;
    return 2;
  }
  if (firstPosition === "MID" && secondPosition === "MID") {
    const complementary = has(firstRole, "holding midfielder") && has(secondRole, "playmaker", "box-to-box")
      || has(secondRole, "holding midfielder") && has(firstRole, "playmaker", "box-to-box");
    return complementary ? 8 : 4;
  }
  if (midfielder && forward) {
    const midfieldRole = (midfielder.role ?? POSITION_ROLE_OPTIONS.MID[0]).toLowerCase();
    const forwardRole = (forward.role ?? POSITION_ROLE_OPTIONS.FWD[0]).toLowerCase();
    if (has(midfieldRole, "playmaker") || has(forwardRole, "inside forward", "pressing forward", "target forward")) return 8;
    return 4;
  }
  if (firstPosition === "FWD" && secondPosition === "FWD") return has(firstRole, "inside forward", "pressing forward") || has(secondRole, "inside forward", "pressing forward") ? 5 : 2;
  return 0;
}

function priorSharedClubSeasons(first: Player, second: Player, currentClubId: string, currentSeason: number) {
  let best = 0;
  const secondRecords = second.clubHistory ?? [];
  for (const firstRecord of first.clubHistory ?? []) {
    if (!firstRecord.clubId || firstRecord.clubId === currentClubId || firstRecord.appearances < 1) continue;
    for (const secondRecord of secondRecords) {
      if (secondRecord.clubId !== firstRecord.clubId || secondRecord.appearances < 1) continue;
      const start = Math.max(firstRecord.fromSeason, secondRecord.fromSeason);
      const end = Math.min(firstRecord.toSeason ?? currentSeason, secondRecord.toSeason ?? currentSeason);
      if (end >= start) best = Math.max(best, Math.min(4, end - start + 1));
    }
  }
  return best;
}

export type TacticalChemistryLink = {
  playerId: string;
  linkedPlayerId: string;
  rating: number;
  sharedMinutes: number;
  sharedTrainingSessions: number;
  roleCompatibility: number;
  tacticalFit: number;
  tacticalFitBand: "good" | "mixed" | "poor";
  explanation: string;
  tacticalExplanation: string;
  label: "Unfamiliar" | "Early link" | "Building" | "Connected";
};

export function getTacticalChemistry(career: Career, playerIds = career.lineup) {
  const roster = new Map(career.players.filter((player) => player.clubId === career.clubId && player.age >= 16).map((player) => [player.id, player]));
  const players = [...new Set(playerIds)].flatMap((id) => { const player = roster.get(id); return player ? [player] : []; });
  const pairRecords = new Map((career.playerPairChemistry ?? []).map((pair) => [[pair.playerAId, pair.playerBId].sort().join("\u0000"), pair] as const));
  const relationshipByPair = new Map<string, PlayerRelationship[]>();
  for (const relationship of career.playerRelationships ?? []) {
    const key = [relationship.playerId, relationship.linkedPlayerId].sort().join("\u0000");
    const entries = relationshipByPair.get(key) ?? [];
    entries.push(relationship);
    relationshipByPair.set(key, entries);
  }
  const links: TacticalChemistryLink[] = [];
  const allScores: number[] = [];
  const experiencedScores: number[] = [];
  for (let firstIndex = 0; firstIndex < players.length; firstIndex += 1) {
    const first = players[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < players.length; secondIndex += 1) {
      const second = players[secondIndex];
      const [playerAId, playerBId] = [first.id, second.id].sort();
      const key = `${playerAId}\u0000${playerBId}`;
      const record = pairRecords.get(key);
      const sharedMinutes = record?.sharedMinutes ?? 0;
      const priorSeasons = priorSharedClubSeasons(first, second, career.clubId, career.season);
      const roleCompatibility = rolePairCompatibility(first, second);
      const sharedTrainingSessions = record?.sharedTrainingSessions ?? 0;
      const relationship = (relationshipByPair.get(key) ?? []).reduce((sum, link) => sum + (link.type === "Friend" ? 0.055 : link.type === "Mentor" ? 0.04 : -0.065) * Math.max(0, Math.min(100, link.strength)), 0);
      const roleLearning = Math.max(-4, Math.min(4, (((first.roleFamiliarity ?? 55) + (second.roleFamiliarity ?? 55)) / 2 - 50) * 0.08));
      const roleFitAverage = (getPlayerRoleAssessment(first).positionFit + getPlayerRoleAssessment(second).positionFit) / 2;
      const familiarityAverage = ((first.roleFamiliarity ?? 55) + (second.roleFamiliarity ?? 55)) / 2;
      const style = FOOTBALL_STYLES.includes(career.style as FootballStyle) ? career.style as FootballStyle : "Possession";
      const styleRoles: Record<FootballStyle, string[]> = {
        Possession: ["playmaker", "ball-playing", "holding midfielder", "sweeper keeper"],
        "High press": ["pressing", "box-to-box", "wing-back", "wide midfielder"],
        "Counter attack": ["inside forward", "pressing forward", "target forward", "wing-back"],
      };
      const firstRoleName = (first.role ?? POSITION_ROLE_OPTIONS[first.position][0]).toLowerCase();
      const secondRoleName = (second.role ?? POSITION_ROLE_OPTIONS[second.position][0]).toLowerCase();
      const styleAlignment = Number(styleRoles[style].some((item) => firstRoleName.includes(item)) || styleRoles[style].some((item) => secondRoleName.includes(item)));
      const tacticalFit = Math.max(0, Math.min(100, Math.round(roleCompatibility * 4.4 + roleFitAverage * 0.28 + familiarityAverage * 0.14 + styleAlignment * 8)));
      const tacticalFitBand: TacticalChemistryLink["tacticalFitBand"] = tacticalFit >= 74 ? "good" : tacticalFit >= 56 ? "mixed" : "poor";
      const experience = Math.min(20, sharedMinutes / 300);
      const trainingExperience = Math.min(8, sharedTrainingSessions * 0.28);
      const rating = Math.max(35, Math.min(90, Math.round(50 + experience + trainingExperience + priorSeasons * 1.5 + roleCompatibility * 0.55 + roleLearning + Math.max(-6, Math.min(6, relationship)))));
      allScores.push(rating);
      const established = sharedMinutes >= 90 || sharedTrainingSessions >= 3 || priorSeasons > 0 || Math.abs(relationship) >= 1;
      if (established) experiencedScores.push(rating);
      if (!established && roleCompatibility < 4) continue;
      const explanation = sharedMinutes >= 90
        ? `${first.name} and ${second.name} have shared ${Math.round(sharedMinutes / 90)} match-equivalent minutes for this team.`
        : priorSeasons > 0
          ? `Their senior careers overlapped for ${priorSeasons} season${priorSeasons === 1 ? "" : "s"} at a previous club.`
          : sharedTrainingSessions > 0
            ? `They have completed ${Math.floor(sharedTrainingSessions)} shared tactical session${sharedTrainingSessions >= 2 ? "s" : ""}; role fit shapes how that work connects.`
            : Math.abs(relationship) >= 1
            ? `Their saved ${relationship > 0 ? "supportive" : "competitive"} dressing-room connection also shapes this pairing.`
            : roleCompatibility >= 8
              ? "Their roles offer a natural combination; match experience together is still limited."
              : "Their roles can support each other, but this partnership is still new.";
      const tacticalExplanation = tacticalFitBand === "good"
        ? `${style} fit: their roles complement each other and both players suit their assigned positions.`
        : tacticalFitBand === "mixed"
          ? `Mixed fit: role familiarity, positional suitability or the ${style.toLowerCase()} plan limits the connection.`
          : `Poor fit: the selected jobs conflict with positional suitability or the ${style.toLowerCase()} plan.`;
      links.push({
        playerId: first.id,
        linkedPlayerId: second.id,
        rating,
        sharedMinutes,
        sharedTrainingSessions,
        roleCompatibility,
        tacticalFit,
        tacticalFitBand,
        explanation,
        tacticalExplanation,
        label: rating >= 75 ? "Connected" : rating >= 62 ? "Building" : rating >= 50 ? "Early link" : "Unfamiliar",
      });
    }
  }
  links.sort((first, second) => second.rating - first.rating || second.sharedMinutes - first.sharedMinutes || first.playerId.localeCompare(second.playerId));
  const averageRating = allScores.length ? Math.round(allScores.reduce((sum, score) => sum + score, 0) / allScores.length) : 50;
  const matchImpact = experiencedScores.length
    ? Math.max(-0.22, Math.min(0.32, (experiencedScores.reduce((sum, score) => sum + score, 0) / experiencedScores.length - 50) * 0.012))
    : 0;
  return { links: links.slice(0, 8), averageRating, matchImpact, tacticalFamiliarity: Math.max(0, Math.min(100, career.tacticalFamiliarity ?? 55)), connectionCount: links.length };
}

function recordManagedPairChemistry(career: Career, appearances: { player: Player; minutes: number }[]) {
  if (career.unemployed || career.ownershipCareer || !career.clubId) return;
  const onPitch = appearances.filter(({ player, minutes }) => player.age >= 16 && player.clubId === career.clubId && minutes >= 15);
  const byKey = new Map<string, PlayerPairChemistry>((career.playerPairChemistry ?? []).map((pair) => [[pair.playerAId, pair.playerBId].sort().join("\u0000"), { ...pair }]));
  for (const [key, pair] of byKey) {
    const bothPlaying = onPitch.some(({ player }) => player.id === pair.playerAId) && onPitch.some(({ player }) => player.id === pair.playerBId);
    if (!bothPlaying) pair.sharedMinutes = Math.max(0, pair.sharedMinutes - 24);
    if (pair.sharedMinutes < 1 && !(pair.sharedTrainingSessions ?? 0)) byKey.delete(key);
  }
  for (let firstIndex = 0; firstIndex < onPitch.length; firstIndex += 1) {
    const first = onPitch[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < onPitch.length; secondIndex += 1) {
      const second = onPitch[secondIndex];
      const sharedMinutes = Math.min(first.minutes, second.minutes);
      if (sharedMinutes < 15) continue;
      const [playerAId, playerBId] = [first.player.id, second.player.id].sort();
      const key = `${playerAId}\u0000${playerBId}`;
      const existing = byKey.get(key);
      byKey.set(key, {
        playerAId,
        playerBId,
        sharedMinutes: Math.min(20_000, (existing?.sharedMinutes ?? 0) + sharedMinutes),
        sharedTrainingSessions: existing?.sharedTrainingSessions ?? 0,
        lastPlayedSeason: career.season,
        lastPlayedRound: career.round,
      });
    }
  }
  career.playerPairChemistry = [...byKey.values()]
    .filter((pair) => pair.sharedMinutes > 0 || (pair.sharedTrainingSessions ?? 0) > 0)
    .sort((first, second) => second.lastPlayedSeason - first.lastPlayedSeason || second.lastPlayedRound - first.lastPlayedRound || second.sharedMinutes - first.sharedMinutes)
    .slice(0, 800);
}

function recordManagedPairTraining(career: Career, clubId: string) {
  if (career.unemployed || career.ownershipCareer || clubId !== career.clubId) return;
  const tacticalPlayers = career.players.filter((player) => player.clubId === clubId && player.age >= 16
    && player.trainingFocus === "Tactical" && (player.injuryWeeksRemaining ?? 0) <= 0);
  if (tacticalPlayers.length < 2) return;
  const byKey = new Map<string, PlayerPairChemistry>((career.playerPairChemistry ?? []).map((pair) => [[pair.playerAId, pair.playerBId].sort().join("\u0000"), { ...pair }]));
  for (let firstIndex = 0; firstIndex < tacticalPlayers.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < tacticalPlayers.length; secondIndex += 1) {
      const [playerAId, playerBId] = [tacticalPlayers[firstIndex].id, tacticalPlayers[secondIndex].id].sort();
      const key = `${playerAId}\u0000${playerBId}`;
      const existing = byKey.get(key);
      byKey.set(key, {
        playerAId,
        playerBId,
        sharedMinutes: existing?.sharedMinutes ?? 0,
        sharedTrainingSessions: Math.min(100, (existing?.sharedTrainingSessions ?? 0) + 1),
        lastPlayedSeason: career.season,
        lastPlayedRound: career.round,
      });
    }
  }
  career.playerPairChemistry = [...byKey.values()]
    .filter((pair) => pair.sharedMinutes > 0 || (pair.sharedTrainingSessions ?? 0) > 0)
    .sort((first, second) => second.lastPlayedSeason - first.lastPlayedSeason || second.lastPlayedRound - first.lastPlayedRound || second.sharedMinutes - first.sharedMinutes)
    .slice(0, 800);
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

export type TransferDeadline = { date: string; window: "Summer" | "Winter"; country: string };

function transferDeadlineDates(country: string, year: number): TransferDeadline[] {
  const normalizedCountry = country.toLowerCase();
  const summer = normalizedCountry === "australia" ? `${year}-10-15` : `${year}-08-31`;
  const winter = normalizedCountry === "brazil" || normalizedCountry === "japan"
    ? `${year}-03-31`
    : normalizedCountry === "australia" ? `${year}-02-28` : `${year}-01-31`;
  return [
    { date: summer, window: "Summer", country },
    { date: winter, window: "Winter", country },
  ];
}

/** The deadline is tied to the managed club's league country and is surfaced by the live calendar. */
export function getNextTransferDeadline(career: Career): TransferDeadline {
  const today = getCalendarDate(career);
  const country = getClub(career).country || "England";
  const year = Number(today.slice(0, 4));
  const candidates = [year - 1, year, year + 1].flatMap((candidateYear) => transferDeadlineDates(country, candidateYear))
    .filter((deadline) => deadline.date >= today)
    .filter((deadline) => !(deadline.date === today && career.deadlineDay?.date === today && career.deadlineDay.closed))
    .sort((first, second) => first.date.localeCompare(second.date));
  return candidates[0] ?? transferDeadlineDates(country, year + 2)[0];
}

function cloneCareerForDeadline(career: Career): Career {
  return {
    ...career,
    clubs: career.clubs.map((club) => ({ ...club })),
    players: [...career.players],
    finance: [...career.finance],
    news: [...career.news],
    transferHistory: [...(career.transferHistory ?? [])],
    incomingTransferOffers: (career.incomingTransferOffers ?? []).map((offer) => ({ ...offer })),
    deadlineDay: career.deadlineDay ? { ...career.deadlineDay, events: career.deadlineDay.events.map((event) => ({ ...event })) } : null,
  };
}

function deadlineEvent(career: Career, event: DeadlineDayEvent) {
  career.deadlineDay!.events.push(event);
  career.deadlineDay!.events = career.deadlineDay!.events.slice(-32);
}

function resolveDeadlineOfferEvent(career: Career, offerId: string, status: DeadlineDayEvent["status"], headline: string, body: string) {
  const event = career.deadlineDay?.events.find((item) => item.id === `deadline-incoming:${offerId}`);
  if (!event) return;
  event.status = status;
  event.headline = headline;
  event.body = body;
}

function simulateDeadlineMarketInterval(career: Career, minute: number) {
  const date = getCalendarDate(career);
  const seed = stableSeed(`${career.id}:${career.season}:${date}:deadline:${minute}`);
  const random = randomFrom(seed);
  const lateWindow = minute >= 21 * 60;
  const clubs = career.clubs.filter((club) => club.id !== career.clubId && !isManagedClub(career, club.id));
  const buyers = clubs.filter((club) => club.balance >= 1_500_000 && club.transferBudget >= 1_000_000)
    .sort((first, second) => second.reputation - first.reputation || second.transferBudget - first.transferBudget || first.id.localeCompare(second.id));
  const mayDeal = minute < 23 * 60 && random() < (lateWindow ? 0.62 : 0.34);
  if (mayDeal && buyers.length) {
    const buyer = buyers[Math.floor(random() * Math.min(90, buyers.length))];
    const position = (['GK', 'DEF', 'MID', 'FWD'] as Position[])[Math.floor(random() * 4)];
    const maxFee = Math.max(0, Math.min(buyer.transferBudget, Math.round(buyer.balance * 0.42)));
    const target = findWorldRecruitmentTarget(
      career,
      buyer,
      random,
      new Set(career.players.map((player) => player.id)),
      position,
      Math.max(38, Math.min(78, buyer.reputation - 15)),
      Math.min(90, buyer.reputation + 12),
      maxFee,
      (player) => Math.round(player.value * (lateWindow ? 1.3 : 1.12) / 50_000) * 50_000,
    );
    if (target) {
      career.transferHistory ??= [];
      const record = completeAITransfer(career, buyer, target.player, target.fee, dateLabel(date));
      deadlineEvent(career, {
        id: `deadline-deal:${date}:${record.id}`,
        minute,
        status: "Completed",
        headline: `${record.playerName} completes a late move`,
        body: `${record.fromClubName} receive ${formatMoney(record.fee)} as ${record.playerName} joins ${buyer.name}. The deal is recorded once in both club accounts and the transfer archive.`,
        leagueId: buyer.leagueId,
        clubId: buyer.id,
        playerId: record.playerId,
        fee: record.fee,
      });
      return;
    }
  }

  const managedBidBefore = (career.incomingTransferOffers ?? []).length;
  maybeGenerateIncomingTransferBid(career, date, seed);
  const managedBid = (career.incomingTransferOffers ?? []).slice(managedBidBefore).at(0);
  if (managedBid) {
    const player = career.players.find((entry) => entry.id === managedBid.playerId);
    const bidder = career.clubs.find((entry) => entry.id === managedBid.bidderClubId);
    if (player && bidder) {
      deadlineEvent(career, { id: `deadline-incoming:${managedBid.id}`, minute, status: "Offer", headline: `Formal bid arrives for ${player.name}`, body: `${bidder.name} offer ${formatMoney(managedBid.fee)}. Resolve the decision in the manager inbox before the deadline expires.`, leagueId: bidder.leagueId, clubId: bidder.id, playerId: player.id, fee: managedBid.fee });
      return;
    }
  }

  const agentLeads = (career.scoutingShortlistPlayerIds ?? [])
    .map((id) => career.players.find((player) => player.id === id) ?? getWorldPlayerDetails(id))
    .filter((player): player is NonNullable<typeof player> => Boolean(player && player.age >= 18 && player.clubId !== career.clubId));
  if (agentLeads.length && random() < 0.22) {
    const player = agentLeads[Math.floor(random() * agentLeads.length)];
    const playerClub = player.clubId ? career.clubs.find((club) => club.id === player.clubId) : null;
    deadlineEvent(career, {
      id: `deadline-agent:${date}:${minute}:${player.id}`,
      minute,
      status: "Offer",
      headline: `${player.name}'s representative requests a conversation`,
      body: `The agent says ${player.name} is open to hearing a credible sporting proposal. This is an enquiry only; no transfer fee or personal terms have been agreed. Review the player's scouting file before making an offer.`,
      leagueId: playerClub?.leagueId,
      clubId: playerClub?.id,
      playerId: player.id,
    });
    return;
  }

  if (clubs.length && random() < 0.55) {
    const club = clubs[Math.floor(random() * Math.min(120, clubs.length))];
    deadlineEvent(career, {
      id: `deadline-rumour:${date}:${minute}:${club.id}`,
      minute,
      status: random() < 0.52 ? "Rumour" : "Failed",
      headline: random() < 0.52 ? `New interest reported at ${club.name}` : `Talks stall at ${club.name}`,
      body: random() < 0.52 ? `Local sources say ${club.name} have made a late enquiry, although no agreement is registered yet.` : `${club.name} explore a final squad move, but the fee and contract terms do not align before the paperwork cutoff.`,
      leagueId: club.leagueId,
      clubId: club.id,
    });
  }
}

/**
 * Moves a deadline day in hour-sized steps, then quarter-hour steps after 21:00.
 * Skips use the same deterministic event sequence as manual advances, so delegation
 * cannot bypass AI activity or create duplicate transfer records.
 */
export function advanceTransferDeadline(career: Career, requestedMinutes = 60, delegated = false) {
  const today = getCalendarDate(career);
  if (getNextTransferDeadline(career).date !== today || !Number.isFinite(requestedMinutes) || requestedMinutes <= 0) return career;
  if (career.deadlineDay?.date === today && career.deadlineDay.closed) return career;
  const next = cloneCareerForDeadline(career);
  if (!next.deadlineDay || next.deadlineDay.date !== today) {
    next.deadlineDay = {
      date: today,
      minute: 9 * 60,
      closed: false,
      delegated,
      events: [{ id: `deadline-open:${today}:${getClub(career).leagueId}`, minute: 9 * 60, status: "Update", headline: `${getClub(career).country} transfer deadline desk is open`, body: `The ${getClub(career).name} desk opens at 09:00 local time. League registration and club budgets remain live while AI clubs continue to negotiate.` }],
    };
  }
  next.deadlineDay.delegated = Boolean(next.deadlineDay.delegated || delegated);
  let remaining = Math.min(24 * 60, Math.floor(requestedMinutes));
  while (remaining > 0 && !next.deadlineDay.closed) {
    const current = next.deadlineDay.minute;
    const step = current >= 21 * 60 ? 15 : 60;
    const consumed = Math.min(step, remaining, 23 * 60 - current);
    if (consumed <= 0) {
      next.deadlineDay.closed = true;
      break;
    }
    next.deadlineDay.minute = current + consumed;
    remaining -= consumed;
    if (next.deadlineDay.minute >= 23 * 60) {
      next.deadlineDay.closed = true;
      deadlineEvent(next, { id: `deadline-close:${today}`, minute: 23 * 60, status: "Update", headline: "The transfer window is closed", body: "New registrations are locked for this window. Completed moves, unresolved offers and late failures remain on the desk and in the career record." });
      break;
    }
    if (next.deadlineDay.minute % 120 === 0 || next.deadlineDay.minute >= 21 * 60) simulateDeadlineMarketInterval(next, next.deadlineDay.minute);
  }
  return next;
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
      if (buyer.id === career.clubId) career.finance.unshift({ date: dateLabel(dueDate), label: `Transfer instalment · ${plan.playerName}`, amount: -payment });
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
    clubs: career.clubs.map((club) => ({
      ...club,
      staff: club.staff?.map((person) => ({ ...person, professionalQualifications: person.professionalQualifications?.map((qualification) => ({ ...qualification })) })),
      board: club.board?.map((person) => ({ ...person, professionalQualifications: person.professionalQualifications?.map((qualification) => ({ ...qualification })) })),
    })),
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
    staffCourseApplications: career.staffCourseApplications?.map((application) => ({ ...application })),
    staffCareerRequests: career.staffCareerRequests?.map((request) => ({ ...request })),
    managerQualifications: career.managerQualifications?.map((qualification) => ({ ...qualification })),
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
  const requiredInboxActions = getRequiredManagerInboxActions(career);
  if (requiredInboxActions.length) return { career, event: "inbox", advancedDays: 0, message: `Resolve ${requiredInboxActions.length} required inbox decision${requiredInboxActions.length === 1 ? "" : "s"} before advancing the calendar.` };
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
    if (userContinentalFixture) return { career: prepareCalendarArrival(career, currentDate), event: "matchday", advancedDays: 0, message: `${nextContinentalFixture.competitionName} · ${CONTINENTAL_STAGE_NAMES[Math.max(0, (continentalRound ?? 1) - 1)]}. Select your team and match plan.` };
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
    if (userContinentalFixture) return { career: prepareCalendarArrival(career, continentalDate, currentDate), event: "matchday", advancedDays: days, message: `${nextContinentalFixture.competitionName} · ${CONTINENTAL_STAGE_NAMES[Math.max(0, (continentalRound ?? 1) - 1)]}. Select your team and match plan.` };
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
  const requiredInboxActions = getRequiredManagerInboxActions(career);
  if (requiredInboxActions.length) return { career, advancedDays: 0, event: "unavailable", urgentNews: [], message: `Resolve ${requiredInboxActions.length} required inbox decision${requiredInboxActions.length === 1 ? "" : "s"} before advancing the calendar.` };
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
  next.finance.unshift({ date: dateLabel(commissionedDate), label: `Opposition analysis · ${getClub(next, opponentClubId).name}`, amount: -cost });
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
        ? `${player.name} · Suspended ${player.suspensionMatchesRemaining} match${player.suspensionMatchesRemaining === 1 ? "" : "es"}`
        : `${player.name} · ${player.injuryWeeksRemaining} week${player.injuryWeeksRemaining === 1 ? "" : "s"}`).join("  /  "),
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
      evidence: `${winlessRun} without a win · ${signals.averageRapport}% player rapport · ${club.supporterConfidence}% supporter confidence`,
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
      evidence: report ? `${report.opponentFormation} · ${report.opponentMentality} · confidence ${report.opponentConfidence}% · staff insight ${preparation.coachInsight}/100` : `Report ${preparation.assignment ? `due ${dateLabel(preparation.assignment.availableDate)}` : "not commissioned"} · fixture ${dateLabel(preparation.fixture.date)}`,
      actionLabel: report ? "Review match preparation" : "Scout the opposition",
      route: "tactics",
    });
  }

  const expiringDeals = career.players
    .filter((player) => player.clubId === career.clubId && player.age >= 16 && player.contractYears <= 1)
    .sort((first, second) => second.overall - first.overall || first.name.localeCompare(second.name));
  if (expiringDeals.length) {
    const names = expiringDeals.slice(0, 2).map((player) => `${player.name} (${player.contractYears} yr${player.contractYears === 1 ? "" : "s"})`).join(" · ");
    items.push({
      id: "contract-watch",
      priority: expiringDeals.some((player) => player.contractYears === 0) ? "Urgent" : "Watch",
      headline: `${expiringDeals.length} senior contract${expiringDeals.length === 1 ? "" : "s"} need attention`,
      detail: `${names}${expiringDeals.length > 2 ? ` · and ${expiringDeals.length - 2} more` : ""}. Start talks early to protect the squad's value and avoid a last-minute decision.`,
      evidence: `${expiringDeals.filter((player) => player.contractYears === 1).length} due within a season · ${expiringDeals.filter((player) => player.contractYears === 0).length} already expired`,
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
      evidence: `Current balance ${formatMoney(club.balance)} · outstanding debt ${formatMoney(club.debt)}`,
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
      evidence: `${academyProspect.squadLevel ?? "Academy"} · ${academyProspect.overall} current · ${academyProspect.potential} potential`,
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
      evidence: `${position ? `League position ${position}/${table.length}` : "League table not started"} · target top ${club.targetPosition} · ${row.points} points`,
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

export function setManagerInboxDelegation(career: Career, category: ManagerInboxCategory, delegated: boolean) {
  const option = MANAGER_INBOX_DELEGATION_OPTIONS.find((item) => item.category === category);
  if (!option) return career;
  const staff = responsibilityMember(getClub(career), option.area);
  if (delegated && (!staff || staff.role === "First-Team Manager")) return career;
  const categories = new Set(career.delegatedInboxCategories ?? []);
  if (delegated) categories.add(category);
  else categories.delete(category);
  if (categories.size === (career.delegatedInboxCategories ?? []).length && [...categories].every((item) => (career.delegatedInboxCategories ?? []).includes(item))) return career;
  return { ...career, delegatedInboxCategories: [...categories] };
}

/** Collects saved club news and time-sensitive decisions into one manager inbox. */
export function getManagerInbox(career: Career): ManagerInboxMessage[] {
  const today = getCalendarDate(career);
  const messages: ManagerInboxMessage[] = [];
  const add = (message: Omit<ManagerInboxMessage, "read">) => messages.push({ ...message, read: inboxRead(career, message.id) });
  const newsRoutes: Record<NewsItem["type"], ManagerInboxRoute> = {
    match: "fixtures", club: "overview", transfer: "transfers", stadium: "stadium", press: "newsroom", award: "newsroom",
  };
  const inboxNews = new Map<string, NewsItem>();
  for (const news of [...career.news.slice(0, 24), ...(career.managerDailyBriefings ?? [])]) inboxNews.set(news.id, news);
  for (const news of inboxNews.values()) {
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
    subject: `Opposition briefing · ${preparation.opponent.name}`,
    body: `${preparation.opponent.name} are expected to use ${preparation.report.opponentStyle.toLowerCase()} football in a ${preparation.report.opponentFormation}. Staff recommend ${preparation.report.recommendedPlan.toLowerCase()}. ${preparation.feedback}`,
    priority: "Action needed",
    route: "tactics",
    references: [{ kind: "club", id: preparation.opponent.id, label: preparation.opponent.name }],
  });

  const fixture = getNextFixture(career);
  const daysUntilMatch = fixture ? Math.round((new Date(`${fixture.date}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86_400_000) : Infinity;
  if (fixture && daysUntilMatch >= 0 && daysUntilMatch <= 2 && !career.pressConferenceResponses?.[fixture.id]) {
    const opponent = getClub(career, fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId);
    const topic = (career.winlessRun ?? 0) >= 3
      ? `Reporters will ask how you plan to stop the ${career.winlessRun}-match winless run.`
      : `Expect questions about the squad's preparation for ${opponent.name}.`;
    add({
      id: `press-conference:${fixture.id}`,
      date: dateLabel(today),
      category: "Press conference",
      subject: `Pre-match media briefing · ${opponent.name}`,
      body: `${topic} Choose a tone. Your response affects press pressure, player rapport and the next team talk.`,
      priority: "Action needed",
      route: "newsroom",
      choices: [
        { id: "Back the players", label: "Back the players" },
        { id: "Keep expectations measured", label: "Keep expectations measured" },
        { id: "Demand a response", label: "Demand a response" },
      ],
    });
  }

  const club = getClub(career);
  const openBids = (career.incomingTransferOffers ?? []).filter((offer) => offer.status === "Pending" && offer.expiresDate >= today);
  for (const offer of openBids) {
    const player = career.players.find((item) => item.id === offer.playerId);
    const bidder = career.clubs.find((item) => item.id === offer.bidderClubId);
    if (!player || !bidder) continue;
    add({
      id: `transfer-bid:${offer.id}`,
      date: dateLabel(offer.date),
      category: "Transfer offer",
      subject: `${bidder.name} bid for ${player.name}`,
      body: `${bidder.name} offer ${formatMoney(offer.fee)} for ${player.name}. The bid expires ${dateLabel(offer.expiresDate)}. Accept the fee or reject the approach.`,
      priority: "Urgent",
      route: "transfers",
      references: [
        { kind: "player", id: player.id, label: player.name },
        { kind: "club", id: bidder.id, label: bidder.name },
      ],
    });
  }

  const expiring = career.players
    .filter((player) => player.clubId === career.clubId && player.age >= 16 && player.contractYears <= 1)
    .sort((first, second) => second.overall - first.overall || first.name.localeCompare(second.name))
    .slice(0, 8);
  for (const player of expiring.filter((item) => !(career.contractReviewDecisions ?? []).includes(`contract:${career.season}:${item.id}`))) add({
    id: `contract:${career.season}:${player.id}`,
    date: dateLabel(today),
    category: "Contracts",
    subject: `${player.name} contract needs review`,
    body: `${player.name} has ${player.contractYears <= 0 ? "no contracted seasons remaining" : "one season remaining"}. Open contract talks or review the player's role before the next renewal window.`,
    priority: player.contractYears <= 0 ? "Urgent" : "Action needed",
    route: "transfers",
    references: [{ kind: "player", id: player.id, label: player.name }],
  });

  const completedReports = (career.scoutingReports ?? []).filter((report) => report.clubId === career.clubId && report.managerId === career.id && (!report.availableDate || report.availableDate <= today)).slice(-8);
  for (const report of completedReports) {
    const player = career.players.find((item) => item.id === report.playerId) ?? getWorldPlayerDetails(report.playerId);
    if (!player) continue;
    add({
      id: `scouting:${report.id}`,
      date: dateLabel(report.availableDate ?? today),
      category: "Scouting",
      subject: `Scouting assessment ready · ${player.name}`,
      body: `The five-day report is ready in the player directory. The assessment records current ability ${report.currentAbility}, potential ${report.potential} and a value of ${formatMoney(report.marketValue)}.`,
      priority: "Update",
      route: "transfers",
      references: [{ kind: "player", id: player.id, label: player.name }],
    });
  }

  const sponsorOffers = club.sponsorOffers ?? [];
  if (sponsorOffers.length) add({
    id: `commercial-offers:${career.season}:${sponsorOffers.map((offer) => offer.id).sort().join("|")}`,
    date: dateLabel(today),
    category: "Commercial",
    subject: `${sponsorOffers.length} sponsorship proposal${sponsorOffers.length === 1 ? "" : "s"} await a decision`,
    body: `The commercial team have partner terms ready for the club's shirt, ground and development assets. Compare their values and contract lengths before accepting.`,
    priority: "Action needed",
    route: "commercial",
  });

  const priority: Record<ManagerInboxPriority, number> = { Urgent: 0, "Action needed": 1, Update: 2 };
  const delegatedCategories = new Set(career.delegatedInboxCategories ?? []);
  return messages
    .filter((message) => !(delegatedCategories.has(message.category) && message.priority === "Update" && !message.choices))
    .sort((first, second) => priority[first.priority] - priority[second.priority] || Number(first.read) - Number(second.read) || second.id.localeCompare(first.id));
}

export function getUnreadManagerInboxCount(career: Career) {
  return getManagerInbox(career).filter((message) => !message.read).length;
}

/** Decisions that must be answered before the manager can advance the career. */
export function getRequiredManagerInboxActions(career: Career) {
  if (career.unemployed) return [] as ManagerInboxMessage[];
  return getManagerInbox(career).filter((message) => message.id.startsWith("press-conference:") || message.id.startsWith("transfer-bid:") || message.id.startsWith("commercial-offers:") || (message.id.startsWith("contract:") && message.priority !== "Update"));
}

/** Record the explicit decision to let an expiring player leave. */
export function resolveContractReview(career: Career, playerId: string) {
  const player = career.players.find((item) => item.id === playerId && item.clubId === career.clubId && item.age >= 16 && item.contractYears <= 1);
  const decisionId = `contract:${career.season}:${playerId}`;
  if (!player || (career.contractReviewDecisions ?? []).includes(decisionId)) return career;
  const next = structuredClone(career);
  next.contractReviewDecisions = [...(next.contractReviewDecisions ?? []), decisionId].slice(-500);
  next.news.unshift({
    id: `contract-not-renewing-${career.season}-${playerId}`,
    date: dateLabel(getCalendarDate(career)),
    headline: `${player.name} will leave when their contract expires`,
    body: `The club has decided not to offer ${player.name} a new deal. The contract alert has been closed and the player will leave at the end of the current agreement.`,
    type: "transfer",
    inboxCategory: "Contracts",
    inboxPriority: "Update",
    relatedPlayerIds: [player.id],
  });
  return next;
}

export function markManagerInboxRead(career: Career, ids: string[]) {
  const validIds = new Set(getManagerInbox(career).map((message) => message.id));
  const readIds = new Set(career.inboxReadIds ?? []);
  for (const id of ids) if (validIds.has(id)) readIds.add(id);
  if (readIds.size === (career.inboxReadIds ?? []).length) return career;
  return { ...career, inboxReadIds: [...readIds].slice(-1000) };
}

export function markAllManagerInboxRead(career: Career) {
  return markManagerInboxRead(career, getManagerInbox(career).map((message) => message.id));
}

export function respondToPressConference(career: Career, fixtureId: string, choice: PressConferenceChoice) {
  const allowed: PressConferenceChoice[] = ["Back the players", "Keep expectations measured", "Demand a response"];
  const fixture = getNextFixture(career);
  if (!fixture || fixture.id !== fixtureId || !allowed.includes(choice) || career.pressConferenceResponses?.[fixtureId]) return career;
  const next = structuredClone(career);
  const club = getClub(next);
  next.pressConferenceResponses ??= {};
  next.pressConferenceResponses[fixtureId] = choice;
  next.inboxReadIds ??= [];
  next.inboxReadIds.push(`press-conference:${fixtureId}`);
  if (choice === "Back the players") {
    for (const player of next.players) if (player.clubId === next.clubId && next.lineup.includes(player.id)) player.managerRapport = Math.min(100, (player.managerRapport ?? 58) + 2);
    next.pressPressure = Math.max(0, Math.min(100, (next.pressPressure ?? 12) + 2));
    changeSupporterApproval(club, "manager", 1.4);
  } else if (choice === "Keep expectations measured") {
    next.pressPressure = Math.max(0, (next.pressPressure ?? 12) - 6);
    club.boardTrust = Math.min(100, club.boardTrust + 1);
    changeSupporterApproval(club, "manager", 0.5);
    changeSupporterApproval(club, "ownership", 0.8);
  } else {
    next.teamTalk = "Demanding";
    next.pressPressure = Math.max(0, Math.min(100, (next.pressPressure ?? 12) + 3));
    for (const player of next.players) if (player.clubId === next.clubId && next.lineup.includes(player.id)) player.morale = Math.max(20, player.morale - 1);
    changeSupporterApproval(club, "manager", -0.8);
  }
  const consequence = choice === "Back the players" ? "The squad appreciate the public support." : choice === "Keep expectations measured" ? "The measured response cools the press cycle and reassures the board." : "The demand is carried into the pre-match team talk; some players feel the pressure.";
  next.news.unshift({ id: `conference-response:${fixtureId}`, date: dateLabel(getCalendarDate(next)), headline: `${next.manager} addresses the press before ${getClub(next, fixture.homeClubId === next.clubId ? fixture.awayClubId : fixture.homeClubId).name}`, body: `${choice}. ${consequence}`, type: "press" });
  next.news = next.news.slice(0, 28);
  return next;
}

export function resolveClubTransferBid(career: Career, offerId: string, decision: "Accept" | "Reject") {
  const offer = (career.incomingTransferOffers ?? []).find((item) => item.id === offerId && item.status === "Pending");
  if (!offer) return career;
  const today = getCalendarDate(career);
  if (offer.expiresDate < today) {
    const expired = structuredClone(career);
    expired.incomingTransferOffers!.find((item) => item.id === offerId)!.status = "Expired";
    const player = expired.players.find((item) => item.id === offer.playerId);
    resolveDeadlineOfferEvent(expired, offerId, "Failed", "Transfer bid expired", `${player?.name ?? "The player"} received no decision before the offer expired. No transfer or budget change was recorded.`);
    return expired;
  }
  const player = career.players.find((item) => item.id === offer.playerId && item.clubId === career.clubId && item.age >= 16);
  const buyer = career.clubs.find((item) => item.id === offer.bidderClubId && item.id !== career.clubId);
  const releaseClauseTriggered = Boolean(player?.contractTerms?.clubId === career.clubId && player.contractTerms.releaseClause > 0 && offer.fee >= player.contractTerms.releaseClause);
  const acceptedByClause = decision === "Reject" && releaseClauseTriggered;
  const acceptTransfer = decision === "Accept" || acceptedByClause;
  if (!player || !buyer || acceptTransfer && (buyer.balance < offer.fee || (career.playerLoans ?? []).some((loan) => loan.playerId === player.id && loan.status === "Active"))) return career;
  if (acceptTransfer && career.lineup.includes(player.id)) {
    const replacement = career.players.filter((item) => item.clubId === career.clubId && item.id !== player.id && !career.lineup.includes(item.id) && item.age >= 16 && (item.injuryWeeksRemaining ?? 0) === 0 && (item.suspensionMatchesRemaining ?? 0) === 0)
      .sort((first, second) => Number(second.position === player.position) - Number(first.position === player.position) || second.overall - first.overall)[0];
    if (!replacement) return career;
  }

  const next = structuredClone(career);
  const nextOffer = next.incomingTransferOffers!.find((item) => item.id === offerId)!;
  next.inboxReadIds ??= [];
  next.inboxReadIds.push(`transfer-bid:${offerId}`);
  if (!acceptTransfer) {
    nextOffer.status = "Rejected";
    resolveDeadlineOfferEvent(next, offerId, "Failed", `Bid rejected for ${player.name}`, `The manager rejects the ${formatMoney(offer.fee)} offer from ${buyer.name}. ${player.name} remains with ${getClub(next).name}.`);
    return next;
  }
  const nextPlayer = next.players.find((item) => item.id === player.id)!;
  const sellingClub = getClub(next);
  const buyingClub = next.clubs.find((item) => item.id === buyer.id)!;
  const oldRecord = nextPlayer.clubHistory?.find((record) => record.clubId === sellingClub.id && record.toSeason === null);
  if (oldRecord) oldRecord.toSeason = next.season;
  nextPlayer.clubHistory ??= [];
  nextPlayer.clubHistory.push({ clubId: buyingClub.id, clubName: buyingClub.name, country: buyingClub.country, fromSeason: next.season, toSeason: null, squadLevel: nextPlayer.squadLevel ?? squadLevelForAge(nextPlayer.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  nextPlayer.clubId = buyingClub.id;
  delete nextPlayer.contractTerms;
  sellingClub.balance += offer.fee;
  sellingClub.transferBudget += Math.round(offer.fee * 0.65);
  buyingClub.balance -= offer.fee;
  buyingClub.transferBudget = Math.max(0, buyingClub.transferBudget - offer.fee);
  if (sellingClub.captainId === nextPlayer.id || sellingClub.viceCaptainId === nextPlayer.id) {
    sellingClub.captainId = initialLeader(sellingClub.id, next.players, nextPlayer.id)?.id;
    sellingClub.viceCaptainId = initialLeader(sellingClub.id, next.players, sellingClub.captainId)?.id;
    sellingClub.dressingRoomTension = Math.min(100, (sellingClub.dressingRoomTension ?? 12) + 6);
  }
  if (next.lineup.includes(nextPlayer.id)) {
    const replacement = next.players.filter((item) => item.clubId === sellingClub.id && item.age >= 16 && (item.injuryWeeksRemaining ?? 0) === 0 && (item.suspensionMatchesRemaining ?? 0) === 0 && !next.lineup.includes(item.id))
      .sort((first, second) => Number(second.position === nextPlayer.position) - Number(first.position === nextPlayer.position) || second.overall - first.overall)[0];
    next.lineup[next.lineup.indexOf(nextPlayer.id)] = replacement.id;
  }
  nextPlayer.managerRapport = Math.max(35, (nextPlayer.managerRapport ?? 58) - 4);
  nextOffer.status = "Accepted";
  resolveDeadlineOfferEvent(next, offerId, "Completed", `${nextPlayer.name} completes a move to ${buyingClub.name}`, `${sellingClub.name} accept ${acceptedByClause ? "the release clause" : "the bid"} of ${formatMoney(offer.fee)}. The transfer is recorded in both clubs' finances and the career archive.`);
  next.transferHistory ??= [];
  next.transferHistory.push({ id: offer.id, season: next.season, playerId: nextPlayer.id, playerName: nextPlayer.name, fromClubId: sellingClub.id, fromClubName: sellingClub.name, toClubId: buyingClub.id, toClubName: buyingClub.name, fee: offer.fee, date: dateLabel(today) });
  next.finance.unshift({ date: dateLabel(today), label: `Transfer fee · ${nextPlayer.name}`, amount: offer.fee });
  next.news.unshift({ id: `incoming-bid-accepted:${offer.id}`, date: dateLabel(today), headline: `${nextPlayer.name} joins ${buyingClub.name}`, body: `${sellingClub.name} ${acceptedByClause ? "must accept the release clause" : "accept a bid"} of ${formatMoney(offer.fee)}. The fee is added to the club balance and transfer allocation.`, type: "transfer" });
  next.news = next.news.slice(0, 28);
  refreshPlayerRelationships(next);
  return next;
}

function maybeGenerateIncomingTransferBid(career: Career, date: string, seed: number) {
  const month = Number(date.slice(5, 7));
  if (![8, 1, 2].includes(month)) return;
  if ((career.incomingTransferOffers ?? []).some((offer) => offer.status === "Pending" && offer.expiresDate >= date)) return;
  const random = randomFrom(stableSeed(`${career.id}:${career.season}:${career.round}:${date}:${seed}:outside-bid`));
  if (random() > 0.2) return;
  const candidates = career.players.filter((player) => player.clubId === career.clubId && player.age >= 18 && player.contractYears >= 1 && !(career.playerLoans ?? []).some((loan) => loan.playerId === player.id && loan.status === "Active"))
    .sort((first, second) => second.overall + second.potential * 0.12 - (first.overall + first.potential * 0.12) || first.id.localeCompare(second.id));
  if (!candidates.length) return;
  const player = candidates[Math.floor(random() * Math.min(6, candidates.length))];
  const fee = Math.max(50_000, Math.round(player.value * (1.2 + random() * 0.6) / 10_000) * 10_000);
  const managerClub = getClub(career);
  const buyers = career.clubs.filter((club) => club.id !== managerClub.id && club.balance >= fee && (club.country === managerClub.country || club.reputation >= managerClub.reputation + 12))
    .sort((first, second) => second.reputation - first.reputation || first.id.localeCompare(second.id));
  if (!buyers.length) return;
  const bidder = buyers[Math.floor(random() * Math.min(5, buyers.length))];
  career.incomingTransferOffers ??= [];
  const offer: ClubTransferBid = { id: `bid-${career.season}-${career.round}-${player.id}-${bidder.id}`, playerId: player.id, bidderClubId: bidder.id, fee, date, expiresDate: addCalendarDays(date, 5), season: career.season, round: career.round, status: "Pending" };
  career.incomingTransferOffers.push(offer);
  const target = career.players.find((player) => player.id === offer.playerId)!;
  const buyingClub = career.clubs.find((club) => club.id === offer.bidderClubId)!;
  career.news.unshift({ id: `incoming-bid:${offer.id}`, date: dateLabel(date), headline: `Formal bid received for ${target.name}`, body: `${buyingClub.name} have offered ${formatMoney(offer.fee)} for ${target.name}. The offer expires ${dateLabel(offer.expiresDate)}; resolve it in the manager inbox.`, type: "transfer", urgent: true, source: "Transfer desk", reliability: 100 });
  career.news = career.news.slice(0, 28);
}

export function setMatchPreparation(career: Career, plan: MatchPreparationPlan) {
  const preparation = getMatchPreparation(career);
  if (!preparation?.report || !MATCH_PREPARATION_PLANS.includes(plan)) return career;
  const next = structuredClone(career);
  next.matchPreparation = { fixtureId: preparation.fixture.id, plan };
  return next;
}

function isManagedClub(career: Career, clubId: string) {
  return !career.unemployed && !career.ownershipCareer && clubId === career.clubId;
}

function isManagerAway(career: Career, clubId: string) {
  const leave = career.managerLeave;
  return isManagedClub(career, clubId) && leave?.status === "active" && career.calendarDate !== undefined
    && career.calendarDate >= leave.startDate && career.calendarDate <= leave.endDate;
}

function isAIControlledClub(career: Career, clubId: string) {
  return !isManagedClub(career, clubId) || isManagerAway(career, clubId);
}

/** Shared shape readiness for the tactics preview and live match simulation. */
export function getMatchShapeReadiness(career: Career, clubId: string, minute = 0) {
  const club = getClub(career, clubId);
  const managed = !isAIControlledClub(career, clubId);
  const tactics = managed ? career : club.aiTactics ?? createAIClubTactics(club.id, club.reputation);
  const players = career.activeMatch
    ? playersOnPitch(career, clubId, minute, career.activeMatch.plan)
    : fixtureXI(career, clubId);
  const condition = players.length
    ? players.reduce((sum, player) => sum + Math.max(0, Math.min(100, player.condition ?? 100)), 0) / players.length
    : 100;
  const stamina = players.length
    ? players.reduce((sum, player) => sum + Math.max(0, Math.min(100, player.attributes?.stamina ?? 55)), 0) / players.length
    : 55;
  const style = managed ? safeFootballStyle(career.style) : tactics.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const press = tactics.pressingIntensity ?? 55;
  const tempo = tactics.passingTempo ?? 50;
  const exertion = 10 + Math.max(0, press - 50) * 0.22 + Math.max(0, tempo - 50) * 0.08 + (style === "High press" ? 6 : 0);
  const accumulatedFatigue = Math.max(0, minute) / 90 * exertion * (1.25 - stamina * 0.005);
  return {
    tacticalFamiliarity: Math.max(0, Math.min(100, managed ? career.tacticalFamiliarity ?? 55 : club.tacticalFamiliarity ?? 55)),
    teamFatigue: Math.max(0, Math.min(100, 100 - condition + accumulatedFatigue)),
  };
}

function getMatchFatigueLoad(career: Career, clubId: string, styleOverride?: FootballStyle) {
  const club = getClub(career, clubId);
  const managed = !isAIControlledClub(career, clubId);
  const style = styleOverride ?? (managed ? safeFootballStyle(career.style) : club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession");
  const pressing = managed ? career.pressingIntensity ?? 55 : club.aiTactics?.pressingIntensity ?? 55;
  const tempo = managed ? career.passingTempo ?? 55 : club.aiTactics?.passingTempo ?? 55;
  const styleLoad = style === "High press" ? 0.12 : style === "Counter attack" ? -0.04 : 0;
  return Math.max(0.75, Math.min(1.45, 1 + (pressing - 50) * 0.0035 + (tempo - 50) * 0.0015 + styleLoad));
}

function playerMatchFatiguePenalty(player: Player, minutesPlayed: number, fatigueLoad: number) {
  const stamina = Math.max(0, Math.min(100, player.attributes?.stamina ?? 55));
  return Math.max(0, minutesPlayed - 20) * Math.max(0, 62 - stamina) * 0.0016 * fatigueLoad;
}

function clubPower(career: Career, clubId: string, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>, isHome = true, teamTalkOverride?: ManagerTeamTalk) {
  const club = getClub(career, clubId);
  const pitchFit = isHome ? (club.stadium.pitchQuality - 3) * 0.18 : 0;
  const managed = !isAIControlledClub(career, clubId);
  const tactics = club.aiTactics ?? createAIClubTactics(club.id, club.reputation);
  const formation = managed ? career.formation : tactics.formation;
  const style = managed ? safeFootballStyle(career.style) : tactics.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const mentality = managed ? career.mentality : tactics.mentality;
  const selected = fixtureXI(career, clubId, playersByClub, playersById);
  const average = selected.length ? selected.reduce((sum, player) => sum + playerFootballQuality(player) + getPlayerConditionModifier(player.condition ?? 100) + (player.morale - 60) * 0.035 + ((player.managerRapport ?? 58) - 50) * 0.025, 0) / selected.length : getClub(career, clubId).reputation * 0.78;
  const relevantCoaches = (club.staff ?? []).filter((person) => ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Goalkeeping Coach", "Fitness Coach"].includes(person.role));
  const staffAverage = relevantCoaches.length ? relevantCoaches.reduce((sum, person) => sum + person.ability, 0) / relevantCoaches.length : 50;
  const backroomBonus = (staffAverage - 50) * 0.025;
  const professionalStandards = getClubProfessionalStandards(career, clubId, playersByClub);
  const leadershipBonus = getLeadershipDynamics(career, clubId, playersByClub).matchImpact;
  const roleBonus = selected.length ? selected.reduce((sum, player) => {
    const assessment = getPlayerRoleAssessment(player);
    const role = assessment.role.toLowerCase();
    const styleFit = (style === "Possession" && role.includes("playmaker")) || (style === "High press" && role.includes("pressing"));
    const shapeFit = (formation.includes("3-") && role.includes("wing-back")) || (formation === "4-3-3" && role.includes("inside forward")) || ((managed ? career.defensiveLine ?? 50 : tactics.defensiveLine ?? 50) > 65 && role.includes("sweeper"));
    return sum + (assessment.skillFit - 60) * 0.012 + Number(styleFit) * 0.12 + Number(shapeFit) * 0.08;
  }, 0) / selected.length : 0;
  const instructionBonus = selected.length
    ? selected.reduce((sum, player) => sum + getPlayerInstructionMatchImpact(career, player.id, playersById), 0) / selected.length
    : 0;
  const pressingIntensity = managed ? career.pressingIntensity ?? 55 : tactics.pressingIntensity ?? 55;
  const defensiveLine = managed ? career.defensiveLine ?? 50 : tactics.defensiveLine ?? 50;
  const passingTempo = managed ? career.passingTempo ?? 50 : tactics.passingTempo ?? 50;
  const attackingWidth = managed ? career.attackingWidth ?? 50 : tactics.attackingWidth ?? 50;
  const pressFit = style === "High press" ? (pressingIntensity - 50) * 0.018 : 0;
  const lineRisk = (defensiveLine - 50) * (mentality === "Cautious" ? -0.012 : 0.009);
  const tempoFit = (passingTempo - 50) * 0.008;
  const widthFit = (attackingWidth - 50) * (formation === "3-5-2" || formation === "5-3-2" ? -0.006 : 0.008);
  const phasePlan = normalizeTacticalPhasePlan(managed ? career.tacticalPhasePlan : tactics.tacticalPhasePlan);
  const onBallFit = phasePlan.onBall === "Patient build-up" ? (style === "Possession" ? 0.3 : -0.08)
    : phasePlan.onBall === "Quick combinations" ? (passingTempo >= 45 && passingTempo <= 75 ? 0.26 : -0.08)
      : phasePlan.onBall === "Direct play" ? (passingTempo >= 58 ? 0.3 : -0.08)
        : phasePlan.onBall === "Play through the press" ? ((passingTempo >= 42 && passingTempo <= 72 ? 0.16 : -0.08) + (selected.some((player) => (player.attributes?.passing ?? 50) >= 62) ? 0.13 : -0.1))
          : phasePlan.onBall === "Overload the flanks" ? (attackingWidth >= 58 ? 0.27 : -0.07)
            : (attackingWidth <= 64 && passingTempo >= 48 ? 0.19 : -0.08);
  const transitionFit = phasePlan.transition === "Counter-press" ? (pressingIntensity >= 62 ? 0.3 : -0.12)
    : phasePlan.transition === "Counter-attack" ? (style === "Counter attack" ? 0.32 : -0.08)
      : phasePlan.transition === "Regroup" ? (mentality !== "Attacking" ? 0.24 : -0.1)
        : phasePlan.transition === "Hold shape" ? (defensiveLine <= 66 ? 0.24 : -0.1)
          : phasePlan.transition === "Release quickly" ? (passingTempo >= 55 ? 0.26 : -0.08)
            : (style === "Possession" || mentality !== "Attacking" ? 0.22 : -0.08);
  const offBallFit = phasePlan.offBall === "High press" ? (pressingIntensity >= 62 && defensiveLine >= 52 ? 0.28 : -0.12)
    : phasePlan.offBall === "Mid block" ? (defensiveLine >= 35 && defensiveLine <= 72 ? 0.22 : -0.08)
      : phasePlan.offBall === "Low block" ? (defensiveLine <= 48 ? 0.28 : -0.12)
        : phasePlan.offBall === "Press on goal kicks" ? (pressingIntensity >= 58 ? 0.24 : -0.08)
          : phasePlan.offBall === "Force play wide" ? (attackingWidth <= 72 ? 0.2 : -0.08)
            : (defensiveLine <= 68 ? 0.23 : -0.1);
  const phaseFit = onBallFit + transitionFit + offBallFit;
  const defensiveCompactness = managed ? career.defensiveCompactness ?? 55 : tactics.defensiveCompactness ?? 55;
  const preferredCompactness = phasePlan.offBall === "Low block" || phasePlan.offBall === "Protect the centre" ? 78
    : phasePlan.offBall === "High press" || phasePlan.offBall === "Press on goal kicks" ? 44
      : phasePlan.offBall === "Force play wide" ? 50 : 58;
  const compactnessFit = 0.14 - Math.abs(defensiveCompactness - preferredCompactness) * 0.0025;
  const dna = club.dna ?? createClubDNA(club.id, club.name, club.reputation);
  const identityFit = dnaStyleFit(dna, style);
  const dnaTacticalBonus = (identityFit - 55) * 0.018;
  const matchPreparationBonus = managed ? getMatchPreparation(career)?.matchRatingAdjustment ?? 0 : 0;
  const managerDevelopmentBonus = managed ? getManagerQualificationEffects(career).matchRatingBonus : 0;
  const positionalPenalty = getLineupPositionReport(career, selected, formation).matchPenalty;
  const managerPressure = managed ? career.pressure ?? 18 : tactics.managerPressure ?? 18;
  const chosenTalk = managed ? teamTalkOverride ?? career.activeMatch?.plan.teamTalk ?? career.teamTalk ?? "Encouraging" : chooseAIManagerTeamTalk(selected, managerPressure);
  const talkRapport = selected.length ? selected.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / selected.length : 58;
  const talkAdjustment = teamTalkPerformanceAdjustment(talkRapport, managerPressure, chosenTalk);
  return average + backroomBonus + professionalStandards.matchBonus + roleBonus + instructionBonus + pitchFit + pressFit + lineRisk + tempoFit + widthFit + phaseFit + compactnessFit + dnaTacticalBonus + matchPreparationBonus + managerDevelopmentBonus + leadershipBonus + talkAdjustment - positionalPenalty;
}

/** Shared pre-match strength estimate used to verify the same squad and tactical inputs across control modes. */
export function getClubMatchStrength(career: Career, clubId: string, isHome = true) {
  return clubPower(career, clubId, undefined, undefined, isHome);
}

/** Shared chance baseline for quick results and each live match segment. */
export function expectedMatchGoalsPer90(attack: number, defence: number, homeAdvantage: number, xgAdjustment = 0) {
  // Keep the scoring model bounded while allowing squad strength, home support
  // and set-piece quality to shift the quality and volume of chances.
  return Math.max(0.24, Math.min(3.5, 1.3 + (attack - defence) * 0.05 + homeAdvantage + xgAdjustment));
}

export function simulateGoalsFromMatchPower(attack: number, defence: number, homeAdvantage: number, random: () => number, minutes = 90, xgAdjustment = 0) {
  const duration = Math.max(0, Math.min(90, minutes));
  return samplePoisson(expectedMatchGoalsPer90(attack, defence, homeAdvantage, xgAdjustment) * duration / 90, random);
}

function goalsFor(attack: number, defence: number, homeAdvantage: number, random: () => number, minutes = 90, xgAdjustment = 0) {
  return simulateGoalsFromMatchPower(attack, defence, homeAdvantage, random, minutes, xgAdjustment);
}

function updateDressingRoomAfterResult(career: Career, clubId: string, result: "win" | "draw" | "loss") {
  const club = getClub(career, clubId);
  const captain = career.players.find((player) => player.id === club.captainId && player.clubId === clubId);
  const change = result === "win" ? -2 - (captain && (captain.managerRapport ?? 58) >= 68 ? 1 : 0)
    : result === "draw" ? (club.dressingRoomTension ?? 12) >= 35 ? 1 : 0
      : 3 + (captain?.personality === "Fiery" ? 2 : 0);
  club.dressingRoomTension = Math.max(0, Math.min(100, (club.dressingRoomTension ?? 12) + change));
}

function updateAIClubTactics(club: Club, result: "win" | "draw" | "loss", season: number, round: number) {
  const tactics = club.aiTactics ?? (club.aiTactics = createAIClubTactics(club.id, club.reputation));
  tactics.adaptationCooldown = Math.max(0, tactics.adaptationCooldown - 1);
  tactics.winlessRun = result === "win" ? 0 : tactics.winlessRun + 1;
  const manager = (club.staff ?? []).find((person) => person.role === "First-Team Manager");
  const tacticalCoaches = (club.staff ?? []).filter((person) => person.role === "Assistant Manager" || person.role === "First-Team Coach");
  const coachingAbility = tacticalCoaches.length
    ? tacticalCoaches.reduce((sum, person) => sum + person.ability, 0) / tacticalCoaches.length
    : 50;
  const familiarityGain = Math.max(0.75, Math.min(1.5,
    1.15 + ((manager?.ability ?? 50) - 50) * 0.006 + (coachingAbility - 50) * 0.003));
  club.tacticalFamiliarity = Math.min(100, (club.tacticalFamiliarity ?? 55) + familiarityGain);
  const changeThreshold = (manager?.ability ?? 50) >= 78 ? 2 : (manager?.ability ?? 50) < 48 ? 4 : 3;
  if (tactics.winlessRun < changeThreshold || tactics.adaptationCooldown > 0) return false;

  const style = club.dna?.tacticalIdentity ?? "Possession";
  const suitable = (style === "Possession" ? ["4-3-3", "4-2-3-1", "4-1-4-1"]
    : style === "High press" ? ["4-3-3", "4-2-3-1", "3-5-2"]
      : ["4-4-2", "5-3-2", "4-2-3-1"]).filter((formation) => formation !== tactics.formation);
  if (suitable.length) tactics.formation = suitable[(tactics.adaptations + stableSeed(`${club.id}:${season}:${round}:tactical-reset`)) % suitable.length];
  tactics.mentality = tactics.winlessRun >= 5 || tactics.mentality === "Cautious" ? "Attacking" : tactics.mentality === "Attacking" ? "Balanced" : "Attacking";
  tactics.adaptations += 1;
  tactics.adaptationCooldown = 5;
  club.tacticalFamiliarity = Math.max(32, (club.tacticalFamiliarity ?? 55) - 8);
  return true;
}

function tacticalMatchAdjustment(career: Career, clubId: string, ownPower: number, oppositionPower: number) {
  const club = getClub(career, clubId);
  const managed = !isAIControlledClub(career, clubId);
  const tactics = club.aiTactics ?? createAIClubTactics(club.id, club.reputation);
  const mentality = managed ? career.mentality : tactics.mentality;
  const style = managed ? safeFootballStyle(career.style) : tactics.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const formation = managed ? career.formation : tactics.formation;
  const familiarity = managed ? career.tacticalFamiliarity ?? 55 : club.tacticalFamiliarity ?? 55;
  const edge = ownPower - oppositionPower;
  const mentalityAdjustment = mentality === "Attacking" ? edge >= 0 ? 0.38 : -0.28
    : mentality === "Cautious" ? edge < 0 ? 0.34 : -0.18
      : 0.08;
  // System understanding is built through consistent selection and training.
  // A settled, well-drilled side gets a meaningful but bounded edge; a side
  // repeatedly asked to play beyond its familiarity loses some coordination.
  const cohesion = Math.max(-1.75, Math.min(1.75, (familiarity - 50) * 0.035));
  const playerChemistry = managed && clubId === career.clubId ? getTacticalChemistry(career).matchImpact : 0;
  return mentalityAdjustment + cohesion + aiFormationFit(style, formation) * 0.45 + playerChemistry;
}

function updatePlayerRecord(player: Player, clubId: string, clubName: string, country: string, season: number, change: Partial<PlayerStats>) {
  const add = (stats: PlayerStats): PlayerStats => ({
    appearances: stats.appearances + (change.appearances ?? 0), goals: stats.goals + (change.goals ?? 0), assists: stats.assists + (change.assists ?? 0),
    cleanSheets: stats.cleanSheets + (change.cleanSheets ?? 0), minutes: stats.minutes + (change.minutes ?? 0),
  });
  player.careerStats = add(player.careerStats ?? emptyPlayerStats());
  player.seasonStats = add(player.seasonStats ?? emptyPlayerStats());
  player.clubHistory ??= [];
  let current = player.clubHistory.find((record) => record.clubId === clubId && record.toSeason === null);
  if (!current) {
    player.clubHistory.forEach((record) => { if (record.toSeason === null) record.toSeason = Math.max(record.fromSeason, season - 1); });
    current = { clubId, clubName, country, fromSeason: season, toSeason: null, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 };
    player.clubHistory.push(current);
  }
  current.appearances += change.appearances ?? 0;
  current.goals += change.goals ?? 0;
  current.assists += change.assists ?? 0;
  current.cleanSheets += change.cleanSheets ?? 0;
}

function creditPlayerStatistic(player: Player, field: "goals" | "assists", clubId: string, clubName: string, country: string, season: number) {
  const current = player.clubHistory?.find((record) => record.clubId === clubId && record.toSeason === null);
  if (!current) updatePlayerRecord(player, clubId, clubName, country, season, { [field]: 1 });
  else {
    player.careerStats ??= emptyPlayerStats();
    player.seasonStats ??= emptyPlayerStats();
    player.careerStats[field] += 1;
    player.seasonStats[field] += 1;
    current[field] += 1;
  }
}

function dateLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function payPlayerMatchContractBonuses(career: Career, club: Club, player: Player, date: string, appearances: number, goals: number, assists: number, cleanSheets: number) {
  const terms = player.contractTerms;
  if (!terms || terms.clubId !== club.id || player.contractYears <= 0) return;
  const total = appearances * terms.appearanceBonus + goals * terms.goalBonus + assists * terms.assistBonus + cleanSheets * terms.cleanSheetBonus;
  if (total <= 0) return;
  club.balance -= total;
  if (club.id === career.clubId) {
    const parts = [
      appearances * terms.appearanceBonus ? "appearance" : "",
      goals * terms.goalBonus ? "goals" : "",
      assists * terms.assistBonus ? "assists" : "",
      cleanSheets * terms.cleanSheetBonus ? "clean sheet" : "",
    ].filter(Boolean);
    career.finance.unshift({ date: dateLabel(date), label: `Contract bonuses · ${player.name} · ${parts.join(" + ")}`, amount: -total });
  }
}

function fixtureXI(career: Career, clubId: string, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>) {
  const club = getClub(career, clubId);
  const savedStartingIds = career.activeMatch?.startingPlayerIdsByClub?.[clubId];
  if (savedStartingIds?.length) {
    const savedStarting = savedStartingIds.map((id) => playersById?.get(id) ?? career.players.find((player) => player.id === id))
      .filter((player): player is Player => Boolean(player && player.clubId === clubId));
    if (savedStarting.length === savedStartingIds.length) return savedStarting;
  }
  if (!isAIControlledClub(career, clubId)) {
    const selected = career.lineup.map((id) => playersById?.get(id) ?? career.players.find((player) => player.id === id)).filter((player): player is Player => Boolean(player && player.clubId === clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0));
    if (selected.length === 11) return selected;
  }
  if (isAIControlledClub(career, clubId)) return getAIManagerStartingXI(career, clubId, playersByClub);
  return createStartingXI(career.players, clubId, isManagedClub(career, clubId) ? career.formation : club.aiTactics?.formation ?? "4-2-3-1", playersByClub?.get(clubId))
    .map((id) => playersById?.get(id) ?? career.players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));
}

export function getMatchdaySubstitutionOptions(career: Career) {
  const starting = fixtureXI(career, career.clubId);
  const startingIds = new Set(starting.map((player) => player.id));
  const eligible = (player: Player) => player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0;
  return {
    starting: starting.filter(eligible).map(({ id, name, position, overall, morale }) => ({ id, name, position, overall, morale })),
    bench: career.players.filter((player) => eligible(player) && !startingIds.has(player.id))
      .sort((a, b) => b.overall + b.morale * 0.04 - a.overall - a.morale * 0.04)
      .slice(0, 12)
      .map(({ id, name, position, overall, morale }) => ({ id, name, position, overall, morale })),
  };
}

export function getLiveMatchSubstitutionOptions(career: Career) {
  const live = career.activeMatch;
  const starting = fixtureXI(career, career.clubId);
  const onField = new Map(starting.map((player) => [player.id, player]));
  const withdrawn = new Set<string>();
  for (const substitution of [...(live?.executedSubstitutions ?? [])].sort((a, b) => a.minute - b.minute)) {
    onField.delete(substitution.playerOffId);
    withdrawn.add(substitution.playerOffId);
    const incoming = career.players.find((player) => player.id === substitution.playerOnId);
    if (incoming) onField.set(incoming.id, incoming);
  }
  const dismissedPlayers = new Set(live?.events.filter((event) => event.type === "red-card" && event.playerId).map((event) => event.playerId) ?? []);
  const eligible = (player: Player) => player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0 && !dismissedPlayers.has(player.id);
  const currentIds = new Set(onField.keys());
  const project = ({ id, name, position, overall, morale }: Player) => ({ id, name, position, overall, morale });
  return {
    starting: [...onField.values()].filter(eligible).map(project),
    bench: career.players.filter((player) => eligible(player) && !currentIds.has(player.id) && !withdrawn.has(player.id))
      .sort((a, b) => b.overall + b.morale * 0.04 - a.overall - a.morale * 0.04)
      .slice(0, 18)
      .map(project),
  };
}

export function validateMatchdayManagementPlan(career: Career, plan: MatchdayManagementPlan) {
  const allowedDirectives: SecondHalfDirective[] = ["Balanced", "Raise the press", "Protect the lead", "Overload the wings", "Keep possession"];
  const allowedMinutes = new Set([45, 60, 75]);
  if (!allowedDirectives.includes(plan.secondHalfDirective) || (plan.attackingFocus !== undefined && !["Left", "Middle", "Right"].includes(plan.attackingFocus)) || !Array.isArray(plan.substitutions) || plan.substitutions.length > 5) return false;
  const starting = fixtureXI(career, career.clubId);
  const onField = new Set(starting.map((player) => player.id));
  const eligible = new Set(career.players.filter((player) => player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0).map((player) => player.id));
  const onBench = new Set([...eligible].filter((id) => !onField.has(id)));
  const players = new Map(career.players.map((player) => [player.id, player]));
  const windows = new Set<number>();
  const substitutions = [...plan.substitutions].sort((first, second) => first.minute - second.minute);
  for (const substitution of substitutions) {
    const outgoing = players.get(substitution.playerOffId);
    const incoming = players.get(substitution.playerOnId);
    if (!allowedMinutes.has(substitution.minute) || !outgoing || !incoming || outgoing.id === incoming.id
      || !onField.has(outgoing.id) || !onBench.has(incoming.id) || outgoing.position !== incoming.position) return false;
    onField.delete(outgoing.id);
    onBench.delete(incoming.id);
    onField.add(incoming.id);
    windows.add(substitution.minute);
  }
  return windows.size <= 3;
}

export type SecondHalfTacticalEffects = { attack: number; defence: number };

export function getSecondHalfDirectiveEffects(career: Career, directive: SecondHalfDirective): SecondHalfTacticalEffects {
  const familiarity = Math.max(0, Math.min(100, career.tacticalFamiliarity ?? 50));
  const round = (value: number) => Math.round(value * 10) / 10;
  if (directive === "Raise the press") {
    const pressReadiness = Math.max(-0.5, Math.min(0.5, ((career.pressingIntensity ?? 50) - 50) * 0.02));
    return { attack: round(1 + (career.style === "High press" ? 0.55 : 0) + pressReadiness), defence: round(0.45 + pressReadiness) };
  }
  if (directive === "Protect the lead") {
    const lineFit = Math.max(-0.45, Math.min(0.45, (50 - (career.defensiveLine ?? 50)) * 0.015));
    return { attack: -0.8, defence: round(1.15 + lineFit + (career.mentality === "Cautious" ? 0.25 : 0)) };
  }
  if (directive === "Overload the wings") {
    const widthFit = (career.attackingWidth ?? 50) >= 60 ? 0.55 : 0.05;
    const wingbackFit = career.formation.includes("3-") ? 0.2 : 0;
    return { attack: round(0.7 + widthFit + wingbackFit), defence: -0.7 };
  }
  if (directive === "Keep possession") {
    const controlFit = (career.style === "Possession" ? 0.55 : 0) + (familiarity - 50) * 0.01;
    return { attack: round(0.55 + controlFit), defence: round(0.45 + controlFit * 0.65) };
  }
  return { attack: 0, defence: 0 };
}

export type MatchupPowers = { homeAttack: number; homeDefence: number; awayAttack: number; awayDefence: number };

export function getSecondHalfMatchupPowers(homePower: number, awayPower: number, userIsHome: boolean, effects: SecondHalfTacticalEffects): MatchupPowers {
  return {
    homeAttack: homePower + (userIsHome ? effects.attack : 0),
    homeDefence: homePower + (userIsHome ? effects.defence : 0),
    awayAttack: awayPower + (!userIsHome ? effects.attack : 0),
    awayDefence: awayPower + (!userIsHome ? effects.defence : 0),
  };
}

function emptyMatchStats(): MatchStats {
  const team = (): MatchTeamStats => ({ shots: 0, shotsOnTarget: 0, possession: 50, corners: 0, expectedGoals: 0 });
  return { home: team(), away: team() };
}

function samplePoisson(lambda: number, random: () => number) {
  const threshold = Math.exp(-Math.max(0, lambda));
  let product = 1;
  let count = 0;
  do {
    count += 1;
    product *= random();
  } while (product > threshold && count < 8);
  return count - 1;
}

function playersOnPitch(career: Career, clubId: string, minute: number, plan: MatchdayManagementPlan) {
  const dismissed = new Set(career.activeMatch?.events.filter((event) => event.type === "red-card" && event.clubId === clubId && event.playerId).map((event) => event.playerId) ?? []);
  const players = new Map(fixtureXI(career, clubId).filter((player) => !dismissed.has(player.id)).map((player) => [player.id, player]));
  if (isAIControlledClub(career, clubId)) {
    for (const substitution of [...(career.activeMatch?.aiSubstitutions ?? [])].filter((item) => item.clubId === clubId).sort((a, b) => a.minute - b.minute)) {
      if (minute < substitution.minute || dismissed.has(substitution.playerOffId)) continue;
      players.delete(substitution.playerOffId);
      const incoming = career.players.find((player) => player.id === substitution.playerOnId && player.clubId === clubId);
      if (incoming && !dismissed.has(incoming.id)) players.set(incoming.id, incoming);
    }
    return [...players.values()];
  }
  for (const substitution of [...plan.substitutions].sort((a, b) => a.minute - b.minute)) {
    if (minute < substitution.minute) continue;
    if (dismissed.has(substitution.playerOffId)) continue;
    players.delete(substitution.playerOffId);
    const incoming = career.players.find((player) => player.id === substitution.playerOnId);
    if (incoming && !dismissed.has(incoming.id)) players.set(incoming.id, incoming);
  }
  return [...players.values()];
}

/** Keep substitutes in the formation slot of the player they replace. */
function matchFormationSlotIndices(career: Career, clubId: string, players: Player[], plan: MatchdayManagementPlan, formation: string) {
  const slotByPlayerId = assignMatchFormationSlots(formation, fixtureXI(career, clubId));
  const substitutions = clubId === career.clubId
    ? plan.substitutions
    : (career.activeMatch?.aiSubstitutions ?? []).filter((item) => item.clubId === clubId);
  for (const substitution of [...substitutions].sort((first, second) => first.minute - second.minute)) {
    const slot = slotByPlayerId.get(substitution.playerOffId);
    if (slot !== undefined) slotByPlayerId.set(substitution.playerOnId, slot);
  }
  return new Map(players.map((player, index) => [player.id, slotByPlayerId.get(player.id) ?? index]));
}

function playerEntryMinutes(career: Career, clubId: string, minute: number, plan: MatchdayManagementPlan) {
  const dismissed = new Set(career.activeMatch?.events.filter((event) => event.type === "red-card" && event.clubId === clubId && event.playerId).map((event) => event.playerId) ?? []);
  const enteredAt = new Map(fixtureXI(career, clubId).filter((player) => !dismissed.has(player.id)).map((player) => [player.id, 0]));
  const substitutions: readonly MatchdaySubstitution[] = isAIControlledClub(career, clubId)
    ? (career.activeMatch?.aiSubstitutions ?? []).filter((item) => item.clubId === clubId)
    : plan.substitutions;
  for (const substitution of [...substitutions].sort((first, second) => first.minute - second.minute)) {
    if (substitution.minute > minute || dismissed.has(substitution.playerOffId)) continue;
    const outgoing = enteredAt.get(substitution.playerOffId);
    if (outgoing === undefined) continue;
    enteredAt.delete(substitution.playerOffId);
    const incoming = career.players.find((player) => player.id === substitution.playerOnId && player.clubId === clubId);
    if (incoming && !dismissed.has(incoming.id)) enteredAt.set(incoming.id, substitution.minute);
  }
  return enteredAt;
}

/** Match-strength penalty from current players' stamina and their actual minutes played. */
export function getLiveMatchFatiguePowerAdjustment(career: Career, clubId: string, minute: number, plan: MatchdayManagementPlan, style?: FootballStyle) {
  const current = playersOnPitch(career, clubId, minute, plan);
  if (!current.length) return 0;
  const enteredAt = playerEntryMinutes(career, clubId, minute, plan);
  const fatigueLoad = getMatchFatigueLoad(career, clubId, style);
  return -current.reduce((sum, player) => sum + playerMatchFatiguePenalty(player, Math.max(0, minute - (enteredAt.get(player.id) ?? minute)), fatigueLoad), 0) / current.length;
}

function chooseAIManagedMatchSubstitution(career: Career, clubId: string, minute: 45 | 60 | 75): AIManagedMatchSubstitution | null {
  const live = career.activeMatch;
  const fixture = live ? getCareerFixture(career, live.fixtureId) : null;
  if (!live || !fixture || !isAIControlledClub(career, clubId)) return null;
  const club = getClub(career, clubId);
  const managerAbility = (club.staff ?? []).find((person) => person.role === "First-Team Manager")?.ability ?? 50;
  const teamGoals = fixture.homeClubId === clubId ? live.homeGoals : live.awayGoals;
  const rivalGoals = fixture.homeClubId === clubId ? live.awayGoals : live.homeGoals;
  const goalDifference = teamGoals - rivalGoals;
  if (minute === 45 && goalDifference >= 0) return null;
  const planned = (live.aiSubstitutions ?? []).filter((substitution) => substitution.clubId === clubId);
  if (planned.length >= 5 || planned.some((substitution) => substitution.minute === minute)) return null;
  const onField = playersOnPitch(career, clubId, minute, live.plan);
  const dismissed = new Set(live.events.filter((event) => event.type === "red-card" && event.clubId === clubId && event.minute <= minute && event.playerId).map((event) => event.playerId));
  const outgoingIds = new Set(planned.map((substitution) => substitution.playerOffId));
  const incomingIds = new Set(planned.map((substitution) => substitution.playerOnId));
  const available = career.players.filter((player) => player.clubId === clubId && player.age >= 16 && !player.retired
    && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0
    && !dismissed.has(player.id) && !outgoingIds.has(player.id) && !incomingIds.has(player.id));
  const tiredness = (player: Player) => Math.max(0, (100 - (player.condition ?? 100)) / 28)
    + Math.max(0, 58 - (player.attributes?.stamina ?? 55)) / 35 + minute / 180;
  const rating = (player: Player) => live.playerRatings?.[player.id] ?? 6.2;
  const urgency = goalDifference < 0 ? minute === 45 ? 0.8 : 0.42 : goalDifference > 0 ? -0.15 : 0;
  const need = (player: Player) => tiredness(player) + Math.max(0, 6.35 - rating(player)) * 0.75
    + (goalDifference < 0 && player.position === "FWD" ? 0.22 : 0);
  const outgoing = [...onField].filter((player) => player.position !== "GK" && !outgoingIds.has(player.id) && !dismissed.has(player.id))
    .map((player) => ({ player, need: need(player) }))
    .sort((first, second) => second.need - first.need || first.player.id.localeCompare(second.player.id))[0];
  if (!outgoing) return null;
  const managerRead = (managerAbility - 50) * 0.007;
  const trigger = (minute === 75 ? 1.28 : minute === 60 ? 1.42 : 1.58) + urgency - managerRead;
  if (outgoing.need < trigger) return null;
  const style = club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const roleFit = (player: Player) => Number((style === "Possession" && ["Playmaker", "Holding midfielder", "Ball-playing defender"].includes(player.role ?? ""))
    || (style === "High press" && ["Pressing forward", "Box-to-box", "Wing-back"].includes(player.role ?? ""))
    || (style === "Counter attack" && ["Inside forward", "Pressing forward", "Target forward"].includes(player.role ?? "")));
  const quality = (player: Player) => player.overall + getPlayerConditionModifier(player.condition ?? 100)
    + (player.morale - 60) * 0.025 + (player.roleFamiliarity ?? 55) * 0.008 + roleFit(player);
  const candidate = available.filter((player) => player.position === outgoing.player.position && !onField.some((current) => current.id === player.id))
    .sort((first, second) => quality(second) - quality(first) || first.id.localeCompare(second.id))[0];
  if (!candidate || (quality(candidate) < quality(outgoing.player) - 4 && outgoing.need < 2.6)) return null;
  return {
    clubId,
    minute,
    playerOffId: outgoing.player.id,
    playerOnId: candidate.id,
    reason: goalDifference < 0 ? "Chasing the game" : goalDifference > 0 ? "Protecting the lead" : "Fresh legs",
  };
}

function adaptAIManagerAtHalfTime(career: Career, clubId: string, opponentStyle: FootballStyle, goalDifference: number) {
  if (!isAIControlledClub(career, clubId)) return null;
  const club = getClub(career, clubId);
  const tactics = club.aiTactics ?? (club.aiTactics = createAIClubTactics(club.id, club.reputation));
  const managerAbility = (club.staff ?? []).find((person) => person.role === "First-Team Manager")?.ability ?? 50;
  const before = { style: tactics.style, mentality: tactics.mentality, pressingIntensity: tactics.pressingIntensity ?? 55, defensiveLine: tactics.defensiveLine ?? 50 };
  if (goalDifference < 0) {
    const counter = counterStyleFor(opponentStyle);
    if (managerAbility >= 68 && tacticalStyleAdvantage(counter, opponentStyle) > tacticalStyleAdvantage(tactics.style, opponentStyle)) tactics.style = counter;
    if (before.style !== tactics.style) tactics.tacticalPhasePlan = tacticalPhasePlanForStyle(tactics.style);
    tactics.mentality = "Attacking";
    tactics.pressingIntensity = Math.min(88, Math.max(62, (tactics.pressingIntensity ?? 55) + 9));
    tactics.defensiveLine = Math.min(78, Math.max(52, (tactics.defensiveLine ?? 50) + 6));
  } else if (goalDifference > 0) {
    tactics.mentality = tactics.mentality === "Attacking" ? "Balanced" : "Cautious";
    tactics.pressingIntensity = Math.max(38, (tactics.pressingIntensity ?? 55) - 7);
    tactics.defensiveLine = Math.max(32, (tactics.defensiveLine ?? 50) - 7);
  }
  const changed = before.style !== tactics.style || before.mentality !== tactics.mentality
    || before.pressingIntensity !== tactics.pressingIntensity || before.defensiveLine !== tactics.defensiveLine;
  if (!changed) return null;
  club.tacticalFamiliarity = Math.max(30, (club.tacticalFamiliarity ?? 55) - 2);
  const reason = goalDifference < 0 ? "chasing the game" : goalDifference > 0 ? "protecting their lead" : "adjusting their approach";
  return `${club.name} alter their ${tactics.style.toLowerCase()} approach at half-time, ${reason}.`;
}

export function getManagedMatchPlayerRatings(career: Career) {
  const live = career.activeMatch;
  const fixture = live ? getCareerFixture(career, live.fixtureId) : null;
  if (!live || !fixture) return null;
  const playersFor = (clubId: string) => playersOnPitch(career, clubId, live.minute, live.plan)
    .map((player) => ({
      id: player.id,
      name: player.name,
      position: player.position,
      rating: Math.round((live.playerRatings?.[player.id] ?? 6.2) * 10) / 10,
      role: player.role ?? "",
      pace: player.attributes?.pace ?? 58,
      stamina: player.attributes?.stamina ?? 58,
      condition: player.condition ?? 100,
    }));
  return { home: playersFor(fixture.homeClubId), away: playersFor(fixture.awayClubId) };
}

export const CORNER_DELIVERIES: CornerDelivery[] = ["Inswinging", "Outswinging", "Short routine"];
export const CORNER_ROUTINES: CornerRoutine[] = ["Near-post dart", "Far-post overload", "Screen goalkeeper"];
export const CORNER_DEFENCES: CornerDefence[] = ["Zonal", "Man marking", "Hybrid"];
export const FREE_KICK_ROUTINES: FreeKickRoutine[] = ["Direct shot", "Whipped delivery", "Short combination"];

function setPieceCandidates(career: Career, clubId = career.clubId, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>) {
  return fixtureXI(career, clubId, playersByClub, playersById).filter((player) => player.age >= 16);
}

function bestSetPiecePlayer(players: Player[], score: (player: Player) => number, fallbackPosition?: Position) {
  return [...players].sort((first, second) => score(second) - score(first) || first.id.localeCompare(second.id))[0]
    ?? players.find((player) => player.position === fallbackPosition)
    ?? players[0];
}

/**
 * Existing saves receive sensible assignments from their selected XI. If a player
 * is removed from the XI later, their responsibility moves to the next-best starter.
 */
export function getSetPiecePlan(career: Career, clubId = career.clubId, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>): SetPiecePlan {
  const candidates = setPieceCandidates(career, clubId, playersByClub, playersById);
  const saved = isManagedClub(career, clubId) ? career.setPiecePlan : undefined;
  const isSelected = (id: string | undefined) => Boolean(id && candidates.some((player) => player.id === id));
  const cornerScore = (player: Player) => (player.attributes?.crossing ?? 50) * 0.7 + (player.attributes?.passing ?? 50) * 0.3;
  const freeKickScore = (player: Player) => (player.attributes?.shooting ?? 50) * 0.35 + (player.attributes?.passing ?? 50) * 0.35 + (player.attributes?.composure ?? 50) * 0.3;
  const penaltyScore = (player: Player) => (player.attributes?.finishing ?? 50) * 0.58 + (player.attributes?.composure ?? 50) * 0.42;
  const throwInScore = (player: Player) => (player.attributes?.physical ?? 50) * 0.4 + (player.attributes?.crossing ?? 50) * 0.35 + (player.attributes?.strength ?? 50) * 0.25;
  const makeDuty = (duty: SetPieceDuty, savedPrimary: string | undefined, score: (player: Player) => number): SetPieceDutyAssignment => {
    const savedFallbacks = saved?.duties?.[duty]?.fallbackIds ?? [];
    const primaryId = isSelected(savedPrimary) ? savedPrimary! : savedFallbacks.find(isSelected) ?? bestSetPiecePlayer(candidates, score)?.id ?? "";
    const selectedBackups = savedFallbacks.filter((id) => id !== primaryId && isSelected(id));
    const rankedBackups = [...candidates].sort((first, second) => score(second) - score(first) || first.id.localeCompare(second.id)).map((player) => player.id);
    const fallbackIds = [...new Set([...selectedBackups, ...rankedBackups.filter((id) => id !== primaryId)])].slice(0, 2);
    return { primaryId, fallbackIds };
  };
  const leftCorner = makeDuty("leftCorner", saved?.duties?.leftCorner?.primaryId ?? saved?.cornerTakerId, cornerScore);
  const rightCorner = makeDuty("rightCorner", saved?.duties?.rightCorner?.primaryId ?? saved?.cornerTakerId, cornerScore);
  const cornerTarget = isSelected(saved?.cornerTargetId) ? saved!.cornerTargetId : bestSetPiecePlayer(candidates.filter((player) => player.position !== "GK"), (player) => (player.attributes?.strength ?? 50) * 0.4 + (player.attributes?.physical ?? 50) * 0.25 + player.overall * 0.2 + (player.position === "FWD" || player.position === "DEF" ? 15 : 0), "FWD")?.id ?? "";
  const freeKick = makeDuty("freeKick", saved?.duties?.freeKick?.primaryId ?? saved?.freeKickTakerId, freeKickScore);
  const penalty = makeDuty("penalty", saved?.duties?.penalty?.primaryId ?? saved?.penaltyTakerId, penaltyScore);
  const throwIn = makeDuty("throwIn", saved?.duties?.throwIn?.primaryId, throwInScore);
  return {
    cornerDelivery: CORNER_DELIVERIES.includes(saved?.cornerDelivery as CornerDelivery) ? saved!.cornerDelivery : "Inswinging",
    cornerRoutine: CORNER_ROUTINES.includes(saved?.cornerRoutine as CornerRoutine) ? saved!.cornerRoutine : "Near-post dart",
    cornerTakerId: leftCorner.primaryId,
    cornerTargetId: cornerTarget,
    freeKickRoutine: FREE_KICK_ROUTINES.includes(saved?.freeKickRoutine as FreeKickRoutine) ? saved!.freeKickRoutine : "Whipped delivery",
    freeKickTakerId: freeKick.primaryId,
    penaltyTakerId: penalty.primaryId,
    cornerDefence: CORNER_DEFENCES.includes(saved?.cornerDefence as CornerDefence) ? saved!.cornerDefence : "Hybrid",
    duties: { leftCorner, rightCorner, freeKick, penalty, throwIn },
  };
}

export function setSetPieceDutyPlayer(career: Career, duty: SetPieceDuty, slot: "primary" | "backup-1" | "backup-2", playerId: string) {
  const candidates = setPieceCandidates(career);
  if (!candidates.some((player) => player.id === playerId)) return career;
  const plan = getSetPiecePlan(career);
  const assignment = plan.duties[duty];
  if (slot === "primary") {
    const formerBackup = assignment.fallbackIds.indexOf(playerId);
    if (formerBackup >= 0) assignment.fallbackIds[formerBackup] = assignment.primaryId;
    assignment.primaryId = playerId;
  } else {
    const index = slot === "backup-1" ? 0 : 1;
    if (assignment.primaryId === playerId) {
      assignment.primaryId = assignment.fallbackIds[index];
      assignment.fallbackIds[index] = playerId;
    } else if (assignment.fallbackIds[1 - index] === playerId) {
      assignment.fallbackIds[1 - index] = assignment.fallbackIds[index];
      assignment.fallbackIds[index] = playerId;
    } else {
      assignment.fallbackIds[index] = playerId;
    }
  }
  plan.cornerTakerId = plan.duties.leftCorner.primaryId;
  plan.freeKickTakerId = plan.duties.freeKick.primaryId;
  plan.penaltyTakerId = plan.duties.penalty.primaryId;
  return { ...career, setPiecePlan: plan, activeTacticalSystemId: null };
}

export function getSetPieceDutyTaker(career: Career, duty: SetPieceDuty, availablePlayerIds?: string[]) {
  const assignment = getSetPiecePlan(career).duties[duty];
  const order = [assignment.primaryId, ...assignment.fallbackIds];
  const available = availablePlayerIds ? new Set(availablePlayerIds) : null;
  return order.find((playerId) => playerId && (!available || available.has(playerId))) ?? "";
}

export function setSetPieceSelection(career: Career, field: keyof SetPiecePlan, value: string) {
  const plan = getSetPiecePlan(career);
  if (field === "cornerDelivery" && CORNER_DELIVERIES.includes(value as CornerDelivery)) plan.cornerDelivery = value as CornerDelivery;
  else if (field === "cornerRoutine" && CORNER_ROUTINES.includes(value as CornerRoutine)) plan.cornerRoutine = value as CornerRoutine;
  else if (field === "cornerDefence" && CORNER_DEFENCES.includes(value as CornerDefence)) plan.cornerDefence = value as CornerDefence;
  else if (field === "freeKickRoutine" && FREE_KICK_ROUTINES.includes(value as FreeKickRoutine)) plan.freeKickRoutine = value as FreeKickRoutine;
  else if (field === "cornerTakerId" && setPieceCandidates(career).some((player) => player.id === value)) {
    plan.cornerTakerId = value;
    plan.duties.leftCorner.primaryId = value;
    plan.duties.rightCorner.primaryId = value;
  }
  else if (field === "cornerTargetId" && setPieceCandidates(career).some((player) => player.id === value)) plan.cornerTargetId = value;
  else if (field === "freeKickTakerId" && setPieceCandidates(career).some((player) => player.id === value)) { plan.freeKickTakerId = value; plan.duties.freeKick.primaryId = value; }
  else if (field === "penaltyTakerId" && setPieceCandidates(career).some((player) => player.id === value)) { plan.penaltyTakerId = value; plan.duties.penalty.primaryId = value; }
  else return career;
  return { ...career, setPiecePlan: plan, activeTacticalSystemId: null };
}

export type SetPieceMatchEffects = { attackingXg: number; defendingXg: number };

/** The routine quality feeds the same expected-goals model used by both match modes. */
export function getSetPieceMatchEffects(career: Career, clubId = career.clubId, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>): SetPieceMatchEffects {
  const plan = getSetPiecePlan(career, clubId, playersByClub, playersById);
  const candidates = setPieceCandidates(career, clubId, playersByClub, playersById);
  const player = (id: string) => candidates.find((candidate) => candidate.id === id);
  const leftCornerTaker = player(plan.duties.leftCorner.primaryId);
  const rightCornerTaker = player(plan.duties.rightCorner.primaryId);
  const cornerTarget = player(plan.cornerTargetId);
  const freeKickTaker = player(plan.duties.freeKick.primaryId);
  const penaltyTaker = player(plan.duties.penalty.primaryId);
  const throwInTaker = player(plan.duties.throwIn.primaryId);
  const crossingQuality = (taker: Player | undefined) => taker?.attributes
    ? taker.attributes.crossing * 0.7 + taker.attributes.passing * 0.3
    : 50;
  const cornerDelivery = (crossingQuality(leftCornerTaker) + crossingQuality(rightCornerTaker)) / 2;
  const aerialThreat = cornerTarget
    ? (cornerTarget.attributes?.strength ?? 50) * 0.4 + (cornerTarget.attributes?.physical ?? 50) * 0.25 + cornerTarget.overall * 0.2 + (cornerTarget.position === "FWD" || cornerTarget.position === "DEF" ? 15 : 0)
    : 50;
  const cornerDeliveryEdge = plan.cornerDelivery === "Inswinging" ? 0.035 : plan.cornerDelivery === "Short routine" ? 0.018 : 0.012;
  const cornerRoutineEdge = plan.cornerRoutine === "Near-post dart" ? 0.014 + ((cornerTarget?.attributes?.positioning ?? 50) - 50) * 0.00006
    : plan.cornerRoutine === "Far-post overload" ? 0.026 + ((cornerTarget?.attributes?.strength ?? 50) - 50) * 0.00006
      : 0.038 + ((cornerTarget?.attributes?.physical ?? 50) - 50) * 0.00006;
  const freeKickQuality = freeKickTaker?.attributes
    ? plan.freeKickRoutine === "Direct shot"
      ? freeKickTaker.attributes.shooting * 0.55 + freeKickTaker.attributes.composure * 0.45
      : plan.freeKickRoutine === "Whipped delivery"
        ? freeKickTaker.attributes.crossing * 0.55 + freeKickTaker.attributes.passing * 0.45
        : freeKickTaker.attributes.passing * 0.55 + freeKickTaker.attributes.vision * 0.45
    : 50;
  const freeKickEdge = plan.freeKickRoutine === "Direct shot" ? 0.014 : 0.024;
  const penaltyQuality = penaltyTaker?.attributes ? (penaltyTaker.attributes.finishing + penaltyTaker.attributes.composure) / 2 : 50;
  const throwInQuality = throwInTaker?.attributes ? throwInTaker.attributes.physical * 0.4 + throwInTaker.attributes.strength * 0.35 + throwInTaker.attributes.crossing * 0.25 : 50;
  const attack = 0.015 + (cornerDelivery - 50) * 0.00075 + (aerialThreat - 50) * 0.00055 + cornerDeliveryEdge + cornerRoutineEdge
    + (freeKickQuality - 50) * 0.00045 + freeKickEdge + (penaltyQuality - 50) * 0.00016 + (throwInQuality - 50) * 0.00012;
  const defenders = candidates.filter((candidate) => candidate.position === "DEF" || candidate.position === "GK");
  const defensiveQuality = defenders.length
    ? defenders.reduce((sum, candidate) => sum + ((candidate.attributes?.defending ?? 50) * 0.55 + (candidate.attributes?.positioning ?? 50) * 0.45), 0) / defenders.length
    : 50;
  const defenceShapeEdge = plan.cornerDefence === "Hybrid" ? 0.045 : plan.cornerDefence === "Zonal" ? 0.03 : 0.018;
  return {
    attackingXg: Math.round(Math.max(0, Math.min(0.24, attack)) * 1000) / 1000,
    defendingXg: Math.round(Math.max(0, Math.min(0.12, 0.035 + (defensiveQuality - 50) * 0.00055 + defenceShapeEdge)) * 1000) / 1000,
  };
}

function managedClubPower(career: Career, clubId: string, minute: number, plan: MatchdayManagementPlan, isHome: boolean, style: FootballStyle) {
  let power = clubPower(career, clubId, undefined, undefined, isHome);
  const original = fixtureXI(career, clubId);
  const current = playersOnPitch(career, clubId, minute, plan);
  const average = (players: Player[]) => players.length ? players.reduce((sum, player) => sum + playerFootballQuality(player), 0) / players.length : 0;
  const redCards = career.activeMatch?.events.filter((event) => event.type === "red-card" && event.clubId === clubId).length ?? 0;
  power += (average(current) - average(original)) * 0.75 - redCards * 4.5
    + getLiveMatchFatiguePowerAdjustment(career, clubId, minute, plan, style);
  const fixture = career.activeMatch ? getCareerFixture(career, career.activeMatch.fixtureId) : null;
  const opponentId = fixture ? fixture.homeClubId === clubId ? fixture.awayClubId : fixture.homeClubId : null;
  const opponentPower = opponentId ? clubPower(career, opponentId, undefined, undefined, !isHome) : power;
  power += tacticalMatchAdjustment(career, clubId, power, opponentPower);
  return power;
}

export function getTeamTalkPerformanceAdjustment(career: Career, talk: NonNullable<Career["teamTalk"]>) {
  const xi = fixtureXI(career, career.clubId);
  const rapport = xi.length ? xi.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / xi.length : 58;
  return teamTalkPerformanceAdjustment(rapport, career.pressure ?? 18, talk);
}

function sortMatchEvents(events: MatchEvent[]) {
  const priority = (type: MatchEventType) => type === "foul" ? 0 : type === "goal" || type === "yellow-card" || type === "red-card" || type === "injury" ? 1 : type === "offside" || type === "corner" || type === "throw-in" || type === "free-kick" ? 2 : type === "half-time" ? 3 : type === "tactical-change" ? 4 : type === "substitution" ? 5 : 6;
  return events.sort((first, second) => first.minute - second.minute || priority(first.type) - priority(second.type));
}

export type LiveWireEntry = {
  event: MatchEvent;
  homeGoals: number;
  awayGoals: number;
};

export type MatchdayLiveWireEntry = LiveWireEntry & {
  fixtureId: string;
  homeClubId: string;
  awayClubId: string;
};

/** Whether a locked fixture has reached its saved full-time event on the shared clock. */
export function isLiveFixtureComplete(result: LockedFixtureResult, minute: number) {
  const currentMinute = Math.max(0, Math.floor(Number.isFinite(minute) ? minute : 0));
  const fullTime = result.events?.find((event) => event.type === "full-time");
  if (fullTime) return currentMinute >= fullTime.minute;
  // Old saves may not have an event log. Keep their known final score hidden
  // until regulation time has elapsed; new match results always save full time.
  return !result.events?.length && currentMinute >= 90;
}

/** Read another match's locked result only as far as the shared match clock allows. */
export function getLiveFixtureScore(result: LockedFixtureResult, homeClubId: string, awayClubId: string, minute: number) {
  const currentMinute = Math.max(0, Math.floor(Number.isFinite(minute) ? minute : 0));
  if (isLiveFixtureComplete(result, currentMinute)) return { homeGoals: result.homeGoals, awayGoals: result.awayGoals };
  const visibleGoals = (result.events ?? []).filter((event) => event.type === "goal" && event.minute <= currentMinute);
  return {
    homeGoals: visibleGoals.filter((event) => event.clubId === homeClubId).length,
    awayGoals: visibleGoals.filter((event) => event.clubId === awayClubId).length,
  };
}

/** Build the compact broadcast event strip from the saved match event stream. */
export function getLiveWireEntries(match: Pick<ActiveManagedMatch, "minute" | "events">, homeClubId: string, awayClubId: string, limit = 6): LiveWireEntry[] {
  const safeLimit = Math.max(0, Math.min(12, Number.isFinite(limit) ? Math.floor(limit) : 6));
  if (!safeLimit) return [];
  const eventPriority = (type: MatchEventType) => type === "foul" ? 0 : type === "goal" || type === "yellow-card" || type === "red-card" || type === "injury" ? 1 : type === "offside" || type === "corner" || type === "throw-in" || type === "free-kick" ? 2 : type === "half-time" ? 3 : type === "tactical-change" ? 4 : type === "substitution" ? 5 : 6;
  const events = match.events
    .map((event, order) => ({ event, order }))
    .filter(({ event }) => event.minute <= match.minute)
    .sort((first, second) => first.event.minute - second.event.minute || eventPriority(first.event.type) - eventPriority(second.event.type) || first.order - second.order);
  let homeGoals = 0;
  let awayGoals = 0;
  const scored: LiveWireEntry[] = [];
  for (const { event } of events) {
    if (event.type === "goal") {
      if (event.clubId === homeClubId) homeGoals += 1;
      else if (event.clubId === awayClubId) awayGoals += 1;
    }
    if (event.type === "goal" || event.type === "yellow-card" || event.type === "red-card" || event.type === "corner" || event.type === "throw-in" || event.type === "free-kick" || event.type === "half-time" || event.type === "full-time") {
      scored.push({ event, homeGoals, awayGoals });
    }
  }
  return scored.slice(-safeLimit);
}

/** Merge the current match and locked same-round event timelines for the six newest broadcast updates. */
export function getMatchdayLiveWireEntries(
  match: Pick<ActiveManagedMatch, "minute" | "events" | "otherFixtureResults">,
  currentFixture: Pick<Fixture, "id" | "homeClubId" | "awayClubId">,
  fixtures: Array<Pick<Fixture, "id" | "homeClubId" | "awayClubId" | "played" | "events">>,
  limit = 6,
): MatchdayLiveWireEntry[] {
  const safeLimit = Math.max(0, Math.min(12, Number.isFinite(limit) ? Math.floor(limit) : 6));
  if (!safeLimit) return [];
  const results = new Map((match.otherFixtureResults ?? []).map((result) => [result.fixtureId, result]));
  const fixtureMap = new Map<string, Pick<Fixture, "id" | "homeClubId" | "awayClubId" | "played" | "events">>();
  fixtureMap.set(currentFixture.id, { ...currentFixture, played: false, events: undefined });
  fixtures.forEach((fixture) => fixtureMap.set(fixture.id, fixture));
  const eventPriority = (type: MatchEventType) => type === "goal" || type === "yellow-card" || type === "red-card" ? 0 : type === "offside" || type === "corner" || type === "throw-in" || type === "free-kick" ? 1 : type === "half-time" ? 2 : type === "full-time" ? 3 : 4;
  const rows: Array<MatchdayLiveWireEntry & { order: number }> = [];
  for (const fixture of fixtureMap.values()) {
    const isCurrent = fixture.id === currentFixture.id;
    const result = results.get(fixture.id);
    const events = isCurrent ? match.events : result?.events ?? (fixture.played ? fixture.events ?? [] : []);
    const ordered = events
      .map((event, order) => ({ event, order }))
      .filter(({ event }) => event.minute <= match.minute)
      .sort((first, second) => first.event.minute - second.event.minute || eventPriority(first.event.type) - eventPriority(second.event.type) || first.order - second.order);
    let homeGoals = 0;
    let awayGoals = 0;
    for (const { event, order } of ordered) {
      if (event.type === "goal") {
        if (event.clubId === fixture.homeClubId) homeGoals += 1;
        else if (event.clubId === fixture.awayClubId) awayGoals += 1;
      }
      if (event.type === "goal" || event.type === "yellow-card" || event.type === "red-card" || event.type === "corner" || event.type === "throw-in" || event.type === "free-kick" || event.type === "half-time" || event.type === "full-time") {
        rows.push({ fixtureId: fixture.id, homeClubId: fixture.homeClubId, awayClubId: fixture.awayClubId, event, homeGoals, awayGoals, order });
      }
    }
  }
  return rows
    .sort((first, second) => first.event.minute - second.event.minute || first.fixtureId.localeCompare(second.fixtureId) || first.order - second.order)
    .slice(-safeLimit)
    .map(({ order: _order, ...entry }) => entry);
}

export function startManagedMatch(career: Career, plan: MatchdayManagementPlan, seed?: number) {
  if (career.activeMatch) return career;
  const next = normalizeCareer(career);
  if (next.round > getSeasonWeekCount(next)) return career;
  const fixture = getNextFixture(next);
  if (!fixture || !validateMatchdayManagementPlan(next, plan)) return career;
  const previousDate = getCalendarDate(career);
  next.calendarDate = fixture.date;
  addScoutingCompletionNews(next, previousDate, fixture.date);
  next.teamTalk = plan.teamTalk ?? next.teamTalk;
  const opponent = getClub(next, fixture.homeClubId === next.clubId ? fixture.awayClubId : fixture.homeClubId);
  const opponentStyle = selectAIManagerStyle(opponent, safeFootballStyle(next.style), next.season, next.round);
  const tacticalEvents: MatchEvent[] = opponentStyle !== (opponent.dna?.tacticalIdentity ?? "Possession") ? [{
    id: `${fixture.id}-${opponent.id}-scouting-plan`, minute: 1, type: "tactical-change", clubId: opponent.id,
    description: `${opponent.name} use a ${opponentStyle.toLowerCase()} plan to counter ${safeFootballStyle(next.style).toLowerCase()} football.`,
  }] : [];
  const matchSeed = seed ?? (Date.now() ^ Math.floor(Math.random() * 0xffffffff));
  const startingXIs = {
    [fixture.homeClubId]: fixtureXI(next, fixture.homeClubId),
    [fixture.awayClubId]: fixtureXI(next, fixture.awayClubId),
  };
  const homeStarting = startingXIs[fixture.homeClubId];
  const kickoffTaker = homeStarting.find((player) => player.position === "FWD") ?? homeStarting.find((player) => player.position === "MID") ?? homeStarting[0];
  const kickoffReceiver = homeStarting.find((player) => player.id !== kickoffTaker?.id && player.position === "MID")
    ?? homeStarting.find((player) => player.id !== kickoffTaker?.id && player.position !== "GK");
  const openingKickoff: LiveMatchAction[] = kickoffTaker ? [{
    id: `${fixture.id}-kickoff`, minute: 0, clubId: fixture.homeClubId, type: "kickoff",
    playerId: kickoffTaker.id, playerName: kickoffTaker.name,
    ...(kickoffReceiver ? { targetPlayerId: kickoffReceiver.id, targetPlayerName: kickoffReceiver.name } : {}),
    x: 50, y: 32, targetX: 45, targetY: 32, description: `${kickoffTaker.name} gets the match underway for ${getClub(next, fixture.homeClubId).name}.`,
  }] : [];
  const liveMatch: ActiveManagedMatch = {
    fixtureId: fixture.id,
    seed: matchSeed,
    minute: 0,
    stoppageMinutes: 2 + stableSeed(`${matchSeed}:${fixture.id}:stoppage`) % 5,
    homeGoals: 0,
    awayGoals: 0,
    events: tacticalEvents,
    playSequence: openingKickoff,
    playHistory: [],
    stats: emptyMatchStats(),
    plan: { ...structuredClone(plan), attackingFocus: plan.attackingFocus ?? "Middle" },
    executedSubstitutions: [],
    startingPlayerIdsByClub: Object.fromEntries(Object.entries(startingXIs).map(([clubId, players]) => [clubId, players.map((player) => player.id)])),
    playerRatings: Object.fromEntries(Object.values(startingXIs).flat().map((player) => [player.id, 6.2])),
  };
  // Lock the rest of the round at kick-off so the in-game score ticker and live
  // table show the same results that will be committed at full-time.
  const cupRound = fixture.competition === "national-cup" || fixture.competition === "continental-cup" ? fixture.competitionRound : undefined;
  const cupCompetition = fixture.competition === "national-cup" || fixture.competition === "continental-cup" ? fixture.competition : undefined;
  const competitionOverride = cupRound !== undefined && cupCompetition ? { competition: cupCompetition, competitionRound: cupRound, competitionName: fixture.competitionName } : undefined;
  const roundPreview = playMatchday(structuredClone(next), liveMatch.seed, liveMatch.plan, undefined, competitionOverride);
  const previewFixtures = cupCompetition === "national-cup" ? roundPreview.domesticCupFixtures ?? [] : cupCompetition === "continental-cup" ? roundPreview.continentalFixtures ?? [] : roundPreview.fixtures;
  liveMatch.otherFixtureResults = previewFixtures
    .filter((item) => item.id !== fixture.id && (cupRound
      ? item.competition === cupCompetition && item.competitionRound === cupRound && (cupCompetition !== "continental-cup" || item.competitionName === fixture.competitionName)
      : item.leagueId === fixture.leagueId && item.round === fixture.round) && item.played && item.homeGoals !== null && item.awayGoals !== null)
    .map((item) => ({
      fixtureId: item.id,
      homeGoals: item.homeGoals!,
      awayGoals: item.awayGoals!,
      events: (item.events ?? []).filter((event) => event.type === "goal" || event.type === "red-card" || event.type === "half-time" || event.type === "full-time"),
    }));
  next.activeMatch = liveMatch;
  return next;
}

export function setManagedMatchDirective(career: Career, directive: SecondHalfDirective) {
  const live = career.activeMatch;
  const allowed: SecondHalfDirective[] = ["Balanced", "Raise the press", "Protect the lead", "Overload the wings", "Keep possession"];
  if (!live || live.minute < 45 || isManagedMatchComplete(live) || !allowed.includes(directive) || live.plan.secondHalfDirective === directive) return career;
  const next = normalizeCareer(career);
  const state = next.activeMatch!;
  state.plan.secondHalfDirective = directive;
  const fixture = getCareerFixture(next, state.fixtureId)!;
  if (state.minute === 45) {
    state.events = state.events.filter((event) => event.id !== `${fixture.id}-directive`);
    if (directive !== "Balanced") {
      state.events.push({ id: `${fixture.id}-directive`, minute: 45, type: "tactical-change", clubId: next.clubId, description: `Half-time instruction · ${directive}.` });
    }
  } else {
    const id = `${fixture.id}-live-directive-${state.minute}`;
    state.events = state.events.filter((event) => event.id !== id);
    state.events.push({ id, minute: state.minute, type: "tactical-change", clubId: next.clubId, description: `Tactical instruction changed · ${directive}.` });
  }
  sortMatchEvents(state.events);
  return next;
}

export function setManagedMatchTeamTalk(career: Career, talk: NonNullable<Career["teamTalk"]>) {
  const live = career.activeMatch;
  const allowed: NonNullable<Career["teamTalk"]>[] = ["Calm", "Encouraging", "Demanding"];
  if (!live || live.minute < 45 || isManagedMatchComplete(live) || !allowed.includes(talk) || live.plan.teamTalk === talk) return career;
  const next = normalizeCareer(career);
  const state = next.activeMatch!;
  state.plan.teamTalk = talk;
  next.teamTalk = talk;
  const fixture = getCareerFixture(next, state.fixtureId)!;
  const eventId = `${fixture.id}-half-time-talk`;
  state.events = state.events.filter((event) => event.id !== eventId);
  state.events.push({ id: eventId, minute: 45, type: "tactical-change", clubId: next.clubId, description: `Half-time team talk · ${talk}.` });
  sortMatchEvents(state.events);
  return next;
}

export function applyLiveMatchTactics(career: Career, changes: LiveMatchTacticalChanges) {
  const live = career.activeMatch;
  if (!live || isManagedMatchComplete(live)) return career;
  const next = normalizeCareer(career);
  const state = next.activeMatch!;
  const accepted: LiveMatchTacticalChanges = {};
  const numericFields = ["pressingIntensity", "defensiveLine", "passingTempo", "attackingWidth", "defensiveCompactness"] as const;
  for (const field of numericFields) {
    const value = changes[field];
    if (value !== undefined && Number.isFinite(value)) accepted[field] = Math.max(0, Math.min(100, Math.round(value)));
  }
  if (changes.attackingFocus && ["Left", "Middle", "Right"].includes(changes.attackingFocus)) accepted.attackingFocus = changes.attackingFocus;
  if (changes.mentality && ["Attacking", "Balanced", "Cautious"].includes(changes.mentality)) accepted.mentality = changes.mentality;
  if (changes.style && FOOTBALL_STYLES.includes(changes.style)) accepted.style = changes.style;
  const currentFocus = state.plan.attackingFocus ?? "Middle";
  const changed = numericFields.some((field) => accepted[field] !== undefined && accepted[field] !== (career[field] ?? (field === "pressingIntensity" || field === "defensiveCompactness" ? 55 : 50)))
    || (accepted.attackingFocus !== undefined && accepted.attackingFocus !== currentFocus)
    || (accepted.mentality !== undefined && accepted.mentality !== career.mentality)
    || (accepted.style !== undefined && accepted.style !== career.style);
  if (!changed) return career;
  for (const field of numericFields) if (accepted[field] !== undefined) next[field] = accepted[field];
  if (accepted.mentality) next.mentality = accepted.mentality;
  if (accepted.style) next.style = accepted.style;
  if (accepted.attackingFocus) state.plan.attackingFocus = accepted.attackingFocus;
  const focus = accepted.attackingFocus ?? currentFocus;
  const details = [
    accepted.style ? `${accepted.style} style` : "",
    accepted.mentality ? `${accepted.mentality.toLowerCase()} mentality` : "",
    accepted.attackingFocus ? `${focus.toLowerCase()} channel` : "",
    ...numericFields.filter((field) => accepted[field] !== undefined).map((field) => `${field.replace(/([A-Z])/g, " $1").toLowerCase()} ${accepted[field]}`),
  ].filter(Boolean).join(" · ");
  state.events.push({ id: `${state.fixtureId}-live-tactics-${state.minute}-${state.events.length}`, minute: state.minute, type: "tactical-change", clubId: next.clubId, description: `Touchline adjustment · ${details}.` });
  sortMatchEvents(state.events);
  return next;
}

export function addManagedMatchSubstitution(career: Career, minute: 45 | 60 | 75, playerOffId: string, playerOnId: string) {
  const live = career.activeMatch;
  if (!live || minute <= live.minute || ![45, 60, 75].includes(minute) || live.plan.substitutions.length >= 5) return career;
  const options = getLiveMatchSubstitutionOptions(career);
  const outgoing = options.starting.find((player) => player.id === playerOffId);
  const incoming = options.bench.find((player) => player.id === playerOnId);
  const nextPlan = { ...live.plan, substitutions: [...live.plan.substitutions, { minute, playerOffId, playerOnId }].sort((a, b) => a.minute - b.minute) };
  if (!outgoing || !incoming || outgoing.position !== incoming.position || !validateMatchdayManagementPlan(career, nextPlan)) return career;
  const next = normalizeCareer(career);
  next.activeMatch!.plan = nextPlan;
  return next;
}

export function applyLiveMatchShout(career: Career, shout: LiveMatchShout, targetPlayerId?: string) {
  const live = career.activeMatch;
  const allowed: LiveMatchShout[] = ["Encourage", "Praise", "Demand more", "Show frustration", "Anger", "Calm down"];
  if (!live || isManagedMatchComplete(live) || !allowed.includes(shout)) return career;
  const playersInPlay = playersOnPitch(career, career.clubId, live.minute, live.plan);
  const targetedPlayer = targetPlayerId ? playersInPlay.find((player) => player.id === targetPlayerId) : undefined;
  if (targetPlayerId && !targetedPlayer) return career;
  const next = normalizeCareer(career);
  const state = next.activeMatch!;
  const lineupIds = new Set(targetedPlayer ? [targetedPlayer.id] : playersInPlay.map((player) => player.id));
  const baseMood = shout === "Praise" ? 3 : shout === "Encourage" ? 2 : shout === "Calm down" ? 1 : shout === "Show frustration" ? -2 : shout === "Anger" ? -3 : -1;
  const baseRapport = shout === "Praise" || shout === "Encourage" ? 2 : shout === "Demand more" ? -1 : shout === "Show frustration" ? -2 : shout === "Anger" ? -3 : 0;
  const personalityMood: Record<PlayerPersonality, Partial<Record<LiveMatchShout, number>>> = {
    Professional: { "Demand more": 1, "Show frustration": -1, Anger: -1 },
    Ambitious: { Encourage: 1, Praise: 1, "Demand more": 1, "Show frustration": -1, Anger: -2 },
    "Team-first": { Encourage: 2, Praise: 2, "Show frustration": -1, Anger: -2, "Calm down": 1 },
    Reserved: { Praise: 1, "Demand more": -1, "Show frustration": -1, Anger: -2, "Calm down": 1 },
    Fiery: { Encourage: 1, "Demand more": 2, "Show frustration": 1, Anger: 2, "Calm down": -1 },
    "Natural leader": { Encourage: 1, Praise: 2, "Demand more": 1, Anger: -1 },
  };
  const personalityRapport: Record<PlayerPersonality, Partial<Record<LiveMatchShout, number>>> = {
    Professional: { "Demand more": 1, "Show frustration": -1, Anger: -1 },
    Ambitious: { Praise: 1, "Demand more": 1, Anger: -1 },
    "Team-first": { Encourage: 1, Praise: 1, "Show frustration": -1, Anger: -2 },
    Reserved: { Praise: 1, "Demand more": -1, "Show frustration": -1, Anger: -1 },
    Fiery: { "Demand more": 1, "Show frustration": 1, Anger: 1 },
    "Natural leader": { Encourage: 1, Praise: 2, Anger: -1 },
  };
  for (const player of next.players) {
    if (!lineupIds.has(player.id)) continue;
    const personality = player.personality ?? personalityForPlayer(player.id);
    const rapport = player.managerRapport ?? 58;
    const rapportAdjustment = rapport >= 76 && (shout === "Praise" || shout === "Encourage") ? 1
      : rapport < 38 && (shout === "Show frustration" || shout === "Anger") ? -1 : 0;
    const mood = baseMood + (personalityMood[personality][shout] ?? 0) + rapportAdjustment;
    const relationshipChange = baseRapport + (personalityRapport[personality][shout] ?? 0);
    player.morale = Math.max(10, Math.min(100, player.morale + mood));
    player.managerRapport = Math.max(0, Math.min(100, rapport + relationshipChange));
  }
  if (!targetedPlayer && shout === "Calm down") next.pressPressure = Math.max(0, (next.pressPressure ?? 12) - 2);
  if (!targetedPlayer && (shout === "Show frustration" || shout === "Anger")) next.pressPressure = Math.min(100, (next.pressPressure ?? 12) + (shout === "Anger" ? 3 : 1));
  const fixture = getCareerFixture(next, state.fixtureId);
  const clubName = fixture ? getClub(next, fixture.homeClubId === next.clubId ? fixture.awayClubId : fixture.homeClubId).name : "the opposition";
  state.events.push({ id: `${state.fixtureId}-shout-${state.minute}-${state.events.length}`, minute: state.minute, type: "shout", clubId: next.clubId, ...(targetedPlayer ? { playerId: targetedPlayer.id, playerName: targetedPlayer.name } : {}), description: targetedPlayer
    ? `${next.manager} directs “${shout.toLowerCase()}” at ${targetedPlayer.name}. The individual response is shaped by their personality.`
    : `${next.manager} shouts “${shout.toLowerCase()}” from the touchline. The team responds.` });
  state.events.sort((first, second) => first.minute - second.minute);
  if (state.minute === 0 && fixture) next.news.unshift({
    id: `match-shout-${state.fixtureId}-${state.events.length}`,
    date: dateLabel(fixture.date),
    headline: targetedPlayer ? `${next.manager} speaks to ${targetedPlayer.name} before kickoff` : `${next.manager} gives the team an early message`,
    body: targetedPlayer ? `The manager directs a ${shout.toLowerCase()} message to ${targetedPlayer.name} before facing ${clubName}.` : `The manager calls for the team to ${shout.toLowerCase()} against ${clubName}.`,
    type: "match",
  });
  return next;
}

export function advanceManagedMatch(career: Career) {
  const live = career.activeMatch;
  if (!live || isManagedMatchComplete(live)) return career;
  const next = normalizeCareer(career);
  const state = next.activeMatch!;
  const fixture = getCareerFixture(next, state.fixtureId);
  if (!fixture || fixture.played) return career;
  const from = state.minute;
  const to = Math.min(getManagedMatchDuration(state), from + 15);
  const duration = to - from;
  const home = getClub(next, fixture.homeClubId);
  const away = getClub(next, fixture.awayClubId);
  const userHome = fixture.homeClubId === next.clubId;
  const plans = state.plan;
  const homeStyle = isAIControlledClub(next, home.id) ? home.aiTactics?.style ?? home.dna?.tacticalIdentity ?? "Possession" : safeFootballStyle(next.style);
  const awayStyle = isAIControlledClub(next, away.id) ? away.aiTactics?.style ?? away.dna?.tacticalIdentity ?? "Possession" : safeFootballStyle(next.style);
  // Score the passage at its midpoint. A change at 45′/60′/75′ applies to the
  // following passage, not retroactively to the minutes before it.
  const sampleMinute = (from + to) / 2;
  const homeBasePower = managedClubPower(next, home.id, sampleMinute, plans, true, homeStyle) + tacticalStyleAdvantage(homeStyle, awayStyle);
  const awayBasePower = managedClubPower(next, away.id, sampleMinute, plans, false, awayStyle) + tacticalStyleAdvantage(awayStyle, homeStyle);
  const userDirective = from >= 45 ? getSecondHalfDirectiveEffects(next, plans.secondHalfDirective) : { attack: 0, defence: 0 };
  const matchupPowers = getSecondHalfMatchupPowers(homeBasePower, awayBasePower, userHome, userDirective);
  const setPieceEffects = new Map([home, away].map((club) => [club.id, getSetPieceMatchEffects(next, club.id)]));
  const simulateSide = (club: Club, attack: number, defence: number, homeAdvantage: number, startingBall?: { x: number; y: number }, actionWindow: { from: number; to: number; kickoff?: boolean } = { from, to }) => {
    const random = randomFrom(stableSeed(`${state.seed}:${fixture.id}:live:${from}-${to}:${club.id}`));
    const attackingEffects = setPieceEffects.get(club.id)!;
    const defendingEffects = setPieceEffects.get(club.id === home.id ? away.id : home.id)!;
    const setPieceAdjustment = attackingEffects.attackingXg - defendingEffects.defendingXg;
    const expected = expectedMatchGoalsPer90(attack, defence, homeAdvantage, setPieceAdjustment) * duration / 90;
    let goals = simulateGoalsFromMatchPower(attack, defence, homeAdvantage, random, duration, setPieceAdjustment);
    const players = playersOnPitch(next, club.id, to, plans);
    const defendingClub = club.id === home.id ? away : home;
    const defendingPlayers = playersOnPitch(next, defendingClub.id, to, plans);
    const events: MatchEvent[] = [];
    const playSequence: LiveMatchAction[] = [];
    for (let index = 0; index < goals; index += 1) {
      const minute = from + 1 + Math.floor(random() * duration);
      const onField = playersOnPitch(next, club.id, minute, plans);
      const weighted = onField.map((player) => ({ player, weight: (player.position === "FWD" ? 5 : player.position === "MID" ? 3 : player.position === "DEF" ? 1.1 : 0.12) * (0.75 + player.overall / 100) }));
      const total = weighted.reduce((sum, item) => sum + item.weight, 0);
      let draw = random() * total;
      let scorer = weighted[0]?.player;
      for (const item of weighted) { draw -= item.weight; if (draw <= 0) { scorer = item.player; break; } }
      if (!scorer) continue;
      const assistPool = onField.filter((player) => player.id !== scorer!.id && player.position !== "GK");
      const assister = assistPool.length && random() < 0.72 ? assistPool[Math.floor(random() * assistPool.length)] : undefined;
      const attacksRight = (club.id === home.id) !== (from >= 45);
      events.push({ id: `${fixture.id}-${club.id}-live-${minute}-goal-${index + 1}`, minute, type: "goal", clubId: club.id, playerId: scorer.id, playerName: scorer.name, assistPlayerId: assister?.id, assistPlayerName: assister?.name, x: attacksRight ? 90 + Math.floor(random() * 8) : 2 + Math.floor(random() * 8), y: 43 + Math.floor(random() * 14), description: assister ? `Goal! ${scorer.name} finishes a move created by ${assister.name}.` : `Goal! ${scorer.name} finds the net.` });
    }
    // Teams change ends at half-time. Keep the action coordinates, player
    // shape, restarts and goal targets aligned with the players on screen.
    const attacksRight = (club.id === home.id) !== (from >= 45);
    const direction = attacksRight ? 1 : -1;
    const style = isAIControlledClub(next, club.id) ? club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession" : safeFootballStyle(next.style);
    const roleGroups = [players.filter((player) => player.position === "DEF" || player.position === "GK"), players.filter((player) => player.position === "MID"), players.filter((player) => player.position === "MID"), players.filter((player) => player.position === "MID" || player.position === "FWD"), players.filter((player) => player.position === "FWD")];
    const formation = isAIControlledClub(next, club.id) ? club.aiTactics?.formation ?? "4-2-3-1" : next.formation;
    const shapeTactics = isAIControlledClub(next, club.id) ? club.aiTactics : next;
    const shapeSettings = {
      attackingWidth: shapeTactics?.attackingWidth ?? 50,
      defensiveLine: shapeTactics?.defensiveLine ?? 50,
      defensiveCompactness: shapeTactics?.defensiveCompactness ?? 55,
      pressingIntensity: shapeTactics?.pressingIntensity ?? 55,
      ...getMatchShapeReadiness(next, club.id, sampleMinute),
    };
    let ballX = startingBall?.x ?? 50;
    let ballY = startingBall?.y ?? 32;
    let formationPoints = getMatchFormationPoints(formation, attacksRight, { ...shapeSettings, phase: "In possession", ballY });
    const formationSlotIndex = matchFormationSlotIndices(next, club.id, players, plans, formation);
    let playerSlots = new Map(players.map((player, index) => [player.id, formationPoints[formationSlotIndex.get(player.id) ?? index] ?? { x: 50, y: 32, role: player.position }]));
    const opposingClub = defendingClub;
    const oppositionTactics = isAIControlledClub(next, opposingClub.id) ? opposingClub.aiTactics : next;
    const oppositionFormation = isAIControlledClub(next, opposingClub.id) ? oppositionTactics?.formation ?? "4-2-3-1" : next.formation;
    const oppositionFormationPoints = getMatchFormationPoints(oppositionFormation, !attacksRight, {
      phase: "Out of possession",
      defensiveLine: oppositionTactics?.defensiveLine ?? 50,
      defensiveCompactness: oppositionTactics?.defensiveCompactness ?? 55,
      attackingWidth: oppositionTactics?.attackingWidth ?? 50,
      pressingIntensity: oppositionTactics?.pressingIntensity ?? 55,
    });
    const oppositionSlotIndex = matchFormationSlotIndices(next, defendingClub.id, defendingPlayers, plans, oppositionFormation);
    const opponentXs = defendingPlayers.map((player, index) => oppositionFormationPoints[oppositionSlotIndex.get(player.id) ?? index]?.x ?? (attacksRight ? 78 : 22));
    const oppositionCompactness = Math.max(0, Math.min(100, oppositionTactics?.defensiveCompactness ?? 55));
    const attackingFocus = isAIControlledClub(next, club.id) ? "Middle" : plans.attackingFocus ?? "Middle";
    const focusLane = attackingFocus === "Middle" ? 32
      : attackingFocus === "Left" ? (club.id === home.id ? 17 : 47)
        : (club.id === home.id ? 47 : 17);
    let previousPasser: Player | undefined;
    let previousReceiver: Player | undefined;
    let previousAction: LiveMatchAction | undefined;

    if (actionWindow.kickoff) {
      const taker = players.find((player) => player.position === "FWD") ?? players.find((player) => player.position === "MID") ?? players[0];
      const receiver = players.find((player) => player.id !== taker?.id && player.position === "MID")
        ?? players.find((player) => player.id !== taker?.id && player.position !== "GK");
      if (taker) {
        const kickoff: LiveMatchAction = {
          id: `${fixture.id}-${club.id}-kickoff-${actionWindow.from}`,
          minute: actionWindow.from,
          clubId: club.id,
          type: "kickoff",
          playerId: taker.id,
          playerName: taker.name,
          ...(receiver ? { targetPlayerId: receiver.id, targetPlayerName: receiver.name } : {}),
          x: 50,
          y: 32,
          targetX: direction > 0 ? 45 : 55,
          targetY: 32,
          description: `${taker.name} gets play underway for ${club.name}.`,
        };
        playSequence.push(kickoff);
        events.push({ ...kickoff, type: "pass" as const });
        ballX = kickoff.targetX;
        ballY = kickoff.targetY;
        previousPasser = taker;
        previousReceiver = receiver;
        previousAction = kickoff;
      }
    }

    // Generate fouls before the restart so a free-kick sequence can begin at
    // the incident that earned it, with the correct player taking the kick.
    const foulCandidates = defendingPlayers.filter((player) => player.position === "DEF" || player.position === "MID");
    const fouledCandidates = players.filter((player) => player.position !== "GK");
    const foulCount = 1 + (random() < 0.45 ? 1 : 0);
    const foulIncidents: MatchEvent[] = [];
    for (let index = 0; index < foulCount; index += 1) {
      const offender = foulCandidates[Math.floor(random() * Math.max(1, foulCandidates.length))] ?? defendingPlayers[0];
      const fouled = fouledCandidates[Math.floor(random() * Math.max(1, fouledCandidates.length))] ?? players[0];
      if (!offender || !fouled) continue;
      const minute = from + 1 + Math.floor(random() * duration);
      const x = direction > 0 ? 48 + random() * 43 : 52 - random() * 43;
      const y = 5 + random() * 54;
      const incident: MatchEvent = { id: `${fixture.id}-${defendingClub.id}-foul-${minute}-${index}`, minute, type: "foul", clubId: defendingClub.id, playerId: offender.id, playerName: offender.name, x, y: Math.round(y * 100 / 64), description: `${offender.name} fouls ${fouled.name}; ${club.name} win a free kick.` };
      foulIncidents.push(incident);
      events.push(incident);
      const bookedEarlier = [...state.events, ...events].some((event) => event.type === "yellow-card" && event.playerId === offender.id);
      const cardRoll = random();
      const cardType = bookedEarlier
        ? cardRoll < 0.045 ? "red-card" : cardRoll < 0.05 ? "red-card" : null
        : cardRoll < 0.15 ? "yellow-card" : cardRoll < 0.155 ? "red-card" : null;
      if (cardType) {
        const cardDescription = cardType === "red-card"
          ? bookedEarlier ? `Second yellow · ${offender.name} is sent off after fouling ${fouled.name}.` : `Straight red · ${offender.name} is dismissed for serious foul play.`
          : `Yellow card · ${offender.name} is booked for the foul on ${fouled.name}.`;
        events.push({ id: `${fixture.id}-${defendingClub.id}-${cardType}-${minute}-${offender.id}`, minute, type: cardType, clubId: defendingClub.id, playerId: offender.id, playerName: offender.name, x, y: Math.round(y * 100 / 64), description: cardDescription });
      }
    }

    // Show a restart only when the passage produced a matching incident.
    // The old picker invented a dead-ball action for most passages, even when
    // the ball had not gone out and no foul had been awarded.
    const hasShot = goals > 0 || random() < 0.46;
    // A corner comes from a missed attacking effort that is turned behind,
    // while fouls always award a free kick. Keep the scoreboard count tied to
    // the actual restart shown in the broadcast instead of inventing corners.
    const corners = foulIncidents.length === 0 && hasShot && goals === 0 && random() < 0.18 ? 1 : 0;
    const restartType: "corner" | "free-kick" | "throw-in" | null = foulIncidents.length
      ? "free-kick"
      : corners > 0 ? "corner"
        : random() > 0.94 ? "throw-in" : null;
    const setPiecePlan = getSetPiecePlan(next, club.id);
    const restartDuty: SetPieceDuty | null = restartType === "corner"
      ? random() < 0.5 ? "leftCorner" : "rightCorner"
      : restartType === "throw-in" ? "throwIn" : restartType === "free-kick" ? "freeKick" : null;
    const dutyAssignment = restartDuty ? setPiecePlan.duties[restartDuty] : undefined;
    const restartTaker = [dutyAssignment?.primaryId, ...(dutyAssignment?.fallbackIds ?? [])]
      .map((id) => players.find((player) => player.id === id))
      .find((player): player is Player => Boolean(player))
      ?? players.find((player) => player.position !== "GK");
    const awardedFoul = restartType === "free-kick" ? foulIncidents[Math.floor(random() * Math.max(1, foulIncidents.length))] : undefined;
    const restartMinute = awardedFoul?.minute ?? actionWindow.from + 1;
    const cornerY = random() < 0.5 ? 1 : 63;
    const restartSource = restartType === "corner"
      ? { x: direction > 0 ? 99 : 1, y: cornerY }
      : restartType === "throw-in"
        ? { x: direction > 0 ? 62 + random() * 26 : 38 - random() * 26, y: cornerY }
        : { x: awardedFoul?.x ?? 50, y: awardedFoul ? Math.round((awardedFoul.y ?? 50) * 64 / 100) : 32 };
    const restartTarget = restartType === "corner"
      ? { x: direction > 0 ? 89 : 11, y: 27 + random() * 10 }
      : restartType === "throw-in"
        ? { x: Math.max(3, Math.min(97, restartSource.x + direction * (4 + random() * 8))), y: cornerY < 32 ? 5 + random() * 5 : 54 + random() * 5 }
        : { x: Math.max(3, Math.min(97, restartSource.x + direction * (5 + random() * 12))), y: 24 + random() * 16 };
    const namedCornerTarget = restartType === "corner" ? players.find((player) => player.id === setPiecePlan.cornerTargetId) : undefined;
    const restartTargetCandidates = players.filter((player) => player.id !== restartTaker?.id && player.position !== "GK");
    const restartTargetPlayer = namedCornerTarget && namedCornerTarget.id !== restartTaker?.id
      ? namedCornerTarget
      : restartTargetCandidates[Math.floor(random() * Math.max(1, restartTargetCandidates.length))];
    if (restartTaker && restartType) {
      const description = restartType === "corner"
        ? `${restartTaker.name} swings in a corner; ${restartTargetPlayer?.name ?? "the attack"} attacks the box.`
        : restartType === "throw-in"
          ? `${restartTaker.name} takes a throw-in and looks for a teammate down the line.`
          : `${restartTaker.name} takes the free kick after ${awardedFoul?.playerName ?? "a foul"} brings down a player.`;
      const action = {
        id: `${fixture.id}-${club.id}-restart-${from}-${restartType}`,
        minute: restartMinute,
        clubId: club.id,
        type: restartType,
        playerId: restartTaker.id,
        playerName: restartTaker.name,
        ...(restartTargetPlayer ? { targetPlayerId: restartTargetPlayer.id, targetPlayerName: restartTargetPlayer.name } : {}),
        x: restartSource.x,
        y: restartSource.y,
        targetX: restartTarget.x,
        targetY: restartTarget.y,
        description,
      };
      playSequence.push(action);
      events.push({ ...action, x: restartSource.x, y: Math.round(restartSource.y * 100 / 64) });
      ballX = restartTarget.x;
      ballY = restartTarget.y;
      previousPasser = restartTaker;
      previousReceiver = restartTargetPlayer;
      previousAction = action;
    }
    // Carry the ball position between passages so the broadcast doesn't reset
    // every side's attack to the centre circle every fifteen minutes.
    let sequenceGoal = events.find((event) => event.type === "goal");
    let offsideStoppedMove = false;
    const sequenceLength = hasShot ? 3 + Math.floor(random() * 3) : 2 + Math.floor(random() * 3);
    for (let step = 0; step < sequenceLength; step += 1) {
      const isFinalAction = step === sequenceLength - 1;
      const phase: MatchShapePhase = step === 0 ? "In transition" : "In possession";
      formationPoints = getMatchFormationPoints(formation, attacksRight, { ...shapeSettings, phase, ballY });
      playerSlots = new Map(players.map((player, index) => [player.id, formationPoints[formationSlotIndex.get(player.id) ?? index] ?? { x: 50, y: 32, role: player.position }]));
      const roleStep = Math.min(step, roleGroups.length - 1);
      const group = roleGroups[roleStep];
      const preferredRoles = roleStep === 0 ? ["Ball-playing defender", "Sweeper keeper"]
        : roleStep === 1 || roleStep === 2 ? style === "Possession" ? ["Playmaker", "Holding midfielder"] : ["Box-to-box", "Playmaker", "Wide midfielder"]
          : roleStep === 3 ? ["Inside forward", "Wide midfielder", "Pressing forward"]
            : ["Inside forward", "Target forward", "Pressing forward"];
      const preferredInstructions = roleStep === 0 ? ["Step into midfield", "Switch play", "Distribute quickly"]
        : roleStep === 1 || roleStep === 2 ? style === "Possession" ? ["Take more risks", "Switch play", "Come short"] : style === "High press" ? ["Press aggressively", "Get forward", "Press from front"] : ["Get forward", "Run in behind"]
          : roleStep === 3 ? ["Overlap", "Roam wide", "Stay wider", "Get forward"]
            : ["Stay central", "Run in behind", "Press from front"];
      const preferredPlayers = group.filter((player) => preferredRoles.includes(player.role ?? ""));
      const instructionPlayers = group.filter((player) => preferredInstructions.includes(next.individualInstructions?.[player.id]?.instruction ?? "Balanced"));
      const roleAndInstructionPlayers = preferredPlayers.filter((player) => instructionPlayers.some((item) => item.id === player.id));
      const selectionPool = (roleAndInstructionPlayers.length ? roleAndInstructionPlayers : instructionPlayers.length ? instructionPlayers : preferredPlayers.length ? preferredPlayers : group).filter((player) => player.id !== previousPasser?.id);
      const candidatePasser = selectionPool.length ? selectionPool[Math.floor(random() * selectionPool.length)] : group.find((player) => player.id !== previousPasser?.id) ?? players[(step + Math.floor(random() * 3)) % Math.max(players.length, 1)];
      const plannedScorerId = sequenceGoal?.playerId;
      const goalScorer = plannedScorerId ? players.find((player) => player.id === plannedScorerId) : undefined;
      const receivedRestart = previousAction?.type === "kickoff" || previousAction?.type === "corner" || previousAction?.type === "throw-in" || previousAction?.type === "free-kick";
      const passer = isFinalAction && hasShot && goalScorer ? goalScorer
        : step === 0 && receivedRestart ? previousReceiver ?? candidatePasser
          : step === 0 ? candidatePasser : previousAction?.type === "pass" ? previousReceiver ?? candidatePasser : previousPasser ?? candidatePasser;
      if (!passer) continue;
      const passerInstruction = next.individualInstructions?.[passer.id]?.instruction ?? "Balanced";
      const rolePrefersCarry = ["Box-to-box", "Wing-back", "Full-back", "Wide midfielder", "Inside forward"].includes(passer.role ?? "");
      const instructionPrefersCarry = ["Overlap", "Get forward", "Run in behind", "Roam wide", "Stay wider"].includes(passerInstruction);
      const instructionPrefersPass = ["Distribute quickly", "Step into midfield", "Take more risks", "Switch play", "Come short", "Hold position"].includes(passerInstruction);
      let type: Exclude<LiveMatchAction["type"], "kickoff"> = isFinalAction && hasShot ? "shot"
        : instructionPrefersCarry ? "carry"
          : instructionPrefersPass ? "pass"
        : step === 0 && ["Ball-playing defender", "Sweeper keeper"].includes(passer.role ?? "") ? "pass"
          : rolePrefersCarry ? "carry"
          : style === "Counter attack" ? (step === 0 || step === 2 ? "carry" : "pass")
            : style === "High press" ? (step === 1 || step === 3 ? "carry" : "pass")
              : step === 2 ? "carry" : "pass";
      if (!isFinalAction && step >= 2 && previousAction?.type === "carry") type = "pass";
      if (step === sequenceLength - 2 && sequenceGoal && sequenceGoal.playerId !== passer.id) type = "pass";
      const following = roleGroups[Math.min(step + 1, roleGroups.length - 1)] ?? [];
      const availableReceivers = following.filter((player) => player.id !== passer.id && player.id !== previousPasser?.id);
      const goalReceiver = step === sequenceLength - 2 && plannedScorerId ? players.find((player) => player.id === plannedScorerId && player.id !== passer.id) : undefined;
      const receiver = type === "pass" && !isFinalAction
        ? goalReceiver ?? (availableReceivers.length ? availableReceivers[Math.floor(random() * availableReceivers.length)] : undefined)
        : undefined;
      const passerSlot = playerSlots.get(passer.id) ?? { x: 50, y: 32, role: passer.position };
      const sourceX = step === 0 && !startingBall && !receivedRestart ? passerSlot.x : ballX;
      const sourceY = step === 0 && !startingBall && !receivedRestart ? passerSlot.y : ballY;
      const receiverSlot = receiver ? playerSlots.get(receiver.id) ?? { x: 50, y: 32, role: receiver.position } : undefined;
      const receiverInstruction = receiver ? next.individualInstructions?.[receiver.id]?.instruction : undefined;
      const runBehindChance = receiverInstruction === "Run in behind" ? 1
        : style === "Counter attack" ? 0.28
          : receiver?.position === "FWD" ? 0.12 : 0;
      const receiverRunsInBehind = type === "pass" && receiver?.position === "FWD" && random() < runBehindChance;
      const receiverAtPassX = receiverSlot
        ? Math.max(0, Math.min(100, receiverSlot.x + direction * (receiverRunsInBehind ? 14 : 0)))
        : undefined;
      const instructionDepth = ["Run in behind", "Get forward", "Step into midfield"].includes(passerInstruction) ? 5
        : passerInstruction === "Come short" || passerInstruction === "Hold position" ? -3 : 0;
      const channelOffset = ["Overlap", "Stay wider", "Roam wide"].includes(passerInstruction) ? (passerSlot.y < 32 ? -8 : 8) : 0;
      const lineBreak = style === "Counter attack" ? 9 + Math.floor(random() * 7)
        : style === "High press" ? 5 + Math.floor(random() * 7)
          : 2 + Math.floor(random() * 6);
      const laneDrift = style === "Possession" ? Math.floor(random() * 15) - 7 : Math.floor(random() * 21) - 10;
      const targetX = type === "shot" ? (sequenceGoal?.x ?? (direction > 0 ? 97 : 3))
        : type === "carry" ? Math.max(3, Math.min(97, Math.round(sourceX + direction * (lineBreak + Math.floor(random() * 6) + instructionDepth))))
          : Math.max(3, Math.min(97, Math.round((receiverAtPassX ?? sourceX + direction * 8) + direction * (lineBreak * 0.45 + instructionDepth))));
      const switchedLane = passerInstruction === "Switch play" ? (sourceY < 32 ? 13 : -13) : 0;
      const baseTargetY = type === "shot" && sequenceGoal ? Math.round((sequenceGoal.y ?? 50) * 64 / 100)
        : type === "shot" ? Math.max(19, Math.min(45, Math.round(32 + laneDrift)))
          : type === "carry" ? Math.max(6, Math.min(58, Math.round(sourceY + laneDrift * 0.6 + channelOffset)))
            : Math.max(6, Math.min(58, Math.round((receiverSlot?.y ?? sourceY) + laneDrift * 0.45 + channelOffset + switchedLane)));
      const centralBlockFactor = 0.86 + oppositionCompactness * 0.0028;
      const targetY = type === "shot" ? baseTargetY : Math.max(6, Math.min(58, Math.round(32 + (baseTargetY * 0.4 + focusLane * 0.6 - 32) * centralBlockFactor)));
      const actionWindowDuration = Math.max(1, actionWindow.to - actionWindow.from);
      const minute = actionWindow.from + Math.min(actionWindowDuration, Math.max(1, Math.ceil((step + 1) * actionWindowDuration / sequenceLength)));
      if (type === "pass" && receiver && receiverSlot && receiverAtPassX !== undefined && isOffsideAtPass(receiverAtPassX, sourceX, opponentXs, attacksRight)) {
        offsideStoppedMove = true;
        goals = 0;
        sequenceGoal = undefined;
        for (let index = events.length - 1; index >= 0; index -= 1) {
          if (events[index].type === "goal") events.splice(index, 1);
        }
        const incidentX = receiverAtPassX;
        const incidentY = receiverSlot.y;
        const attemptedPass: LiveMatchAction = {
          id: `${fixture.id}-${club.id}-offside-pass-${minute}-${receiver.id}`,
          minute,
          clubId: club.id,
          type: "pass",
          playerId: passer.id,
          playerName: passer.name,
          targetPlayerId: receiver.id,
          targetPlayerName: receiver.name,
          x: sourceX,
          y: sourceY,
          targetX: incidentX,
          targetY: incidentY,
          description: `${passer.name} sends ${receiver.name} in behind; the assistant flags for offside.`,
        };
        playSequence.push(attemptedPass);
        events.push({
          id: `${fixture.id}-${club.id}-offside-${minute}-${receiver.id}`,
          minute,
          type: "offside",
          clubId: club.id,
          playerId: receiver.id,
          playerName: receiver.name,
          x: incidentX,
          y: Math.round(incidentY * 100 / 64),
          description: `Offside against ${receiver.name}; ${defendingClub.name} restart with an indirect free kick.`,
        });
        const taker = defendingPlayers.find((player) => player.position === "DEF")
          ?? defendingPlayers.find((player) => player.position !== "GK");
        if (taker) {
          const restart: LiveMatchAction = {
            id: `${fixture.id}-${defendingClub.id}-offside-free-kick-${from}-${step}`,
            minute,
            clubId: defendingClub.id,
            type: "free-kick",
            playerId: taker.id,
            playerName: taker.name,
            x: incidentX,
            y: incidentY,
            targetX: Math.max(3, Math.min(97, Math.round(incidentX - direction * 8))),
            targetY: Math.max(5, Math.min(58, Math.round(incidentY))),
            description: `${taker.name} restarts for ${defendingClub.name} after the offside decision.`,
          };
          playSequence.push(restart);
          events.push({ ...restart, type: "free-kick", y: Math.round(restart.y * 100 / 64) });
          ballX = restart.targetX;
          ballY = restart.targetY;
        }
        break;
      }
      const roleAction: Record<string, { pass?: string; carry?: string; shot?: string }> = {
        "Ball-playing defender": { pass: "steps into midfield and threads a progressive pass" },
        "Sweeper keeper": { pass: "moves beyond the defensive line and starts the attack with a driven pass" },
        "Full-back": { carry: "overlaps down the flank to give the attack width" },
        "Wing-back": { carry: "surges down the touchline to stretch the defence" },
        "Holding midfielder": { pass: "wins the ball and recycles it through the centre" },
        "Box-to-box": { carry: "drives beyond midfield into the attacking third" },
        Playmaker: { pass: "turns under pressure and threads a line-breaking pass" },
        "Wide midfielder": { carry: "carries the ball into the channel and holds the width" },
        "Pressing forward": { shot: "presses onto the loose ball and shoots" },
        "Target forward": { pass: "holds off the defender and lays the ball into a teammate's feet", shot: "uses their strength to hold off the centre-back before shooting" },
        "Inside forward": { carry: "cuts inside from the flank", shot: "cuts inside from the channel and shoots across goal" },
      };
      const instructionAction: Partial<Record<PlayerTacticalInstruction, Partial<Record<LiveMatchAction["type"], string>>>> = {
        "Distribute quickly": { pass: "releases a quick forward pass before the defence can reset" },
        "Hold position": { pass: "keeps the defensive shape and recycles possession" },
        "Step into midfield": { pass: "steps into midfield and looks to split the lines" },
        Overlap: { carry: "surges beyond the wide player on an overlapping run" },
        "Stay wider": { carry: "holds the touchline and drives into the wide channel" },
        "Get forward": { carry: "bursts beyond the ball to join the attack" },
        "Take more risks": { pass: "attempts a demanding line-breaking pass" },
        "Switch play": { pass: "switches play with a diagonal pass across the pitch" },
        "Run in behind": { carry: "sprints into space behind the defensive line" },
        "Stay central": { shot: "holds a central position and finishes the move" },
        "Roam wide": { carry: "drifts into the channel to receive and carry forward" },
        "Come short": { pass: "drops short to link play and moves the ball on" },
      };
      const instructionDescription = instructionAction[passerInstruction]?.[type];
      const roleDescription = roleAction[passer.role ?? ""]?.[type];
      const scoredGoal = isFinalAction && hasShot ? sequenceGoal : undefined;
      const description = scoredGoal ? `${passer.name} drives a shot towards goal.`
        : instructionDescription ? `${passer.name} ${instructionDescription}.`
        : roleDescription ? `${passer.name} ${roleDescription}.`
        : type === "carry" ? `${passer.name} carries the ball into space.`
          : type === "shot" ? `${passer.name} drives a shot towards goal.`
            : receiver ? `${passer.name} passes forward to ${receiver.name}.` : `${passer.name} moves the ball on.`;
      const action: LiveMatchAction = { id: `${fixture.id}-${club.id}-action-${from}-${step}`, minute, clubId: club.id, type, playerId: passer.id, playerName: passer.name, ...(receiver ? { targetPlayerId: receiver.id, targetPlayerName: receiver.name } : {}), x: sourceX, y: sourceY, targetX, targetY, description };
      playSequence.push(action);
      events.push({ id: action.id, minute, type, clubId: club.id, playerId: passer.id, playerName: passer.name, x: targetX, y: targetY, description });
      previousPasser = passer;
      previousReceiver = receiver;
      previousAction = action;
      ballX = targetX;
      ballY = targetY;
    }
    const scoringGoals = events.filter((event) => event.type === "goal");
    if (scoringGoals.length && playSequence.length) {
      const sequenceShot = playSequence[playSequence.length - 1];
      const setup = playSequence[playSequence.length - 2];
      const sequenceAssister = setup?.type === "pass" ? players.find((player) => player.id === setup.playerId) : undefined;
      for (const [goalIndex, goal] of scoringGoals.entries()) {
        let shot = sequenceShot;
        let assister = sequenceAssister;
        if (goalIndex > 0) {
          const scorer = players.find((player) => player.id === goal.playerId)
            ?? players[goalIndex % Math.max(1, players.length)];
          if (!scorer) continue;
          const slot = playerSlots.get(scorer.id) ?? formationPoints[goalIndex % Math.max(1, formationPoints.length)] ?? { x: 50, y: 32, role: scorer.position };
          const targetX = goal.x ?? (club.id === home.id ? 97 : 3);
          const targetY = Math.round((goal.y ?? 50) * 64 / 100);
          shot = {
            id: `${fixture.id}-${club.id}-action-${from}-goal-shot-${goalIndex}`,
            minute: goal.minute,
            clubId: club.id,
            type: "shot",
            playerId: scorer.id,
            playerName: scorer.name,
            x: slot.x,
            y: slot.y,
            targetX,
            targetY,
            description: `${scorer.name} shoots at goal.`,
          };
          goal.playerId = scorer.id;
          goal.playerName = scorer.name;
          goal.x = targetX;
          goal.y = Math.round(targetY * 100 / 64);
          playSequence.push(shot);
          events.push({ ...shot, id: `${shot.id}-event`, type: "shot" as const, x: targetX, y: targetY });
          assister = undefined;
        }
        goal.minute = shot.minute;
        goal.playerId = shot.playerId;
        goal.playerName = shot.playerName;
        goal.assistPlayerId = assister?.id;
        goal.assistPlayerName = assister?.name;
        goal.x = shot.targetX;
        goal.y = Math.round(shot.targetY * 100 / 64);
        goal.description = assister ? `Goal! ${shot.playerName} scores after a pass from ${assister.name}.` : `Goal! ${shot.playerName} finishes the move.`;
      }
    }
    const shots = offsideStoppedMove ? 0 : hasShot ? goals + 1 + Math.floor(random() * 3) : goals;
    const shotsOnTarget = Math.min(shots, goals + Math.floor(random() * 2));
    const stylePossession = style === "Possession" ? 4 : style === "High press" ? 2 : -3;
    const possession = Math.max(35, Math.min(65, Math.round(50 + (attack - defence) * 0.42 + stylePossession + (random() - 0.5) * 6)));
    return { goals, expected, shots, shotsOnTarget, corners, possession, events, playSequence, random };
  };
  const previousLiveAction = state.playSequence?.at(-1);
  const lastGoal = [...state.events].reverse().find((event) => event.type === "goal" && event.minute <= from);
  const kickoffClubId = from === 0 ? home.id : from === 45 ? away.id
    : lastGoal ? lastGoal.clubId === home.id ? away.id : home.id : null;
  const ballAtStart = kickoffClubId ? { x: 50, y: 32 }
    : previousLiveAction ? { x: previousLiveAction.targetX, y: previousLiveAction.targetY } : undefined;
  // Play the two broadcast passages in chronological order and alternate which
  // side starts each interval. Previously the arrays were concatenated home
  // then away, even when the away actions had earlier match minutes. The ball
  // could visibly travel backwards in time and restart from an old position.
  const splitMinute = from + Math.floor(duration / 2);
  const firstWindow = { from, to: Math.max(from + 1, splitMinute), kickoff: from === 0 || from === 45 };
  const secondWindow = { from: Math.min(to - 1, Math.max(from, splitMinute)), to };
  const scheduledHomeFirst = Math.floor(from / 15) % 2 === 0;
  const firstClub = kickoffClubId === home.id ? home : kickoffClubId === away.id ? away : scheduledHomeFirst ? home : away;
  const secondClub = firstClub.id === home.id ? away : home;
  const firstWindowWithRestart = { ...firstWindow, kickoff: kickoffClubId === firstClub.id };
  const firstPeriod = firstClub.id === home.id
    ? simulateSide(home, matchupPowers.homeAttack, matchupPowers.awayDefence, 0.18, ballAtStart, firstWindowWithRestart)
    : simulateSide(away, matchupPowers.awayAttack, matchupPowers.homeDefence, 0, ballAtStart, firstWindowWithRestart);
  const firstLastAction = firstPeriod.playSequence.at(-1);
  const ballForSecond = firstPeriod.goals > 0 ? { x: 50, y: 32 }
    : firstLastAction ? { x: firstLastAction.targetX, y: firstLastAction.targetY } : ballAtStart;
  const secondWindowWithRestart = { ...secondWindow, kickoff: firstPeriod.goals > 0 || kickoffClubId === secondClub.id };
  const secondPeriod = secondClub.id === home.id
    ? simulateSide(home, matchupPowers.homeAttack, matchupPowers.awayDefence, 0.18, ballForSecond, secondWindowWithRestart)
    : simulateSide(away, matchupPowers.awayAttack, matchupPowers.homeDefence, 0, ballForSecond, secondWindowWithRestart);
  const homePeriod = firstClub.id === home.id ? firstPeriod : secondPeriod;
  const awayPeriod = firstClub.id === away.id ? firstPeriod : secondPeriod;
  state.playerRatings ??= Object.fromEntries([...fixtureXI(next, home.id), ...fixtureXI(next, away.id)].map((player) => [player.id, 6.2]));
  const ratingRandom = randomFrom(stableSeed(`${state.seed}:${fixture.id}:ratings:${from}-${to}`));
  for (const [club, performance] of [[home, homePeriod], [away, awayPeriod]] as const) {
    for (const player of playersOnPitch(next, club.id, to, plans)) {
      const currentRating = state.playerRatings[player.id] ?? 6.2;
      const positionWeight = player.position === "FWD" ? 0.055 : player.position === "MID" ? 0.04 : player.position === "DEF" ? 0.025 : 0.01;
      const chanceImpact = Math.max(-0.12, Math.min(0.16, (performance.expected - 0.22) * positionWeight));
      state.playerRatings[player.id] = Math.round(Math.max(4, Math.min(10, currentRating + (ratingRandom() - 0.44) * 0.22 + chanceImpact)) * 10) / 10;
    }
  }
  state.homeGoals += homePeriod.goals;
  state.awayGoals += awayPeriod.goals;
  state.stats.home.shots += homePeriod.shots;
  state.stats.home.shotsOnTarget += homePeriod.shotsOnTarget;
  state.stats.home.expectedGoals = Math.round((state.stats.home.expectedGoals + homePeriod.expected) * 10) / 10;
  state.stats.home.corners += homePeriod.corners;
  state.stats.away.shots += awayPeriod.shots;
  state.stats.away.shotsOnTarget += awayPeriod.shotsOnTarget;
  state.stats.away.expectedGoals = Math.round((state.stats.away.expectedGoals + awayPeriod.expected) * 10) / 10;
  state.stats.away.corners += awayPeriod.corners;
  state.stats.home.possession = Math.round((state.stats.home.possession * from + homePeriod.possession * duration) / to);
  state.stats.away.possession = 100 - state.stats.home.possession;
  state.events.push(...homePeriod.events, ...awayPeriod.events);
  state.playSequence = [...homePeriod.playSequence, ...awayPeriod.playSequence]
    .sort((first, second) => first.minute - second.minute);
  // Seven intervals can be needed when a match reaches the maximum stoppage time.
  // Keep one extra segment so every goal in a full match remains replayable.
  state.playHistory = [...(state.playHistory ?? []), { from, to, actions: state.playSequence.map((action) => ({ ...action })) }].slice(-8);
  for (const event of [...homePeriod.events, ...awayPeriod.events]) {
    if (event.type === "goal" && event.playerId) state.playerRatings[event.playerId] = Math.min(10, Math.round(((state.playerRatings[event.playerId] ?? 6.2) + 0.75) * 10) / 10);
    if (event.type === "goal" && event.assistPlayerId) state.playerRatings[event.assistPlayerId] = Math.min(10, Math.round(((state.playerRatings[event.assistPlayerId] ?? 6.2) + 0.35) * 10) / 10);
    if (event.type === "yellow-card" && event.playerId) state.playerRatings[event.playerId] = Math.max(4, Math.round(((state.playerRatings[event.playerId] ?? 6.2) - 0.3) * 10) / 10);
    if (event.type === "red-card" && event.playerId) state.playerRatings[event.playerId] = 4;
  }
  for (const substitution of plans.substitutions) {
    if (substitution.minute <= from || substitution.minute > to) continue;
    const outgoing = next.players.find((player) => player.id === substitution.playerOffId);
    const incoming = next.players.find((player) => player.id === substitution.playerOnId);
    if (!outgoing || !incoming) continue;
    state.executedSubstitutions.push(substitution);
    state.playerRatings[incoming.id] ??= 6.2;
    state.events.push({ id: `${fixture.id}-${next.clubId}-sub-${substitution.minute}-${incoming.id}`, minute: substitution.minute, type: "substitution", clubId: next.clubId, playerId: incoming.id, playerName: incoming.name, playerOffId: outgoing.id, description: `${outgoing.name} replaced by ${incoming.name}.` });
  }
  state.minute = to;
  if (to === 45) state.events.push({ id: `${fixture.id}-half-time`, minute: 45, type: "half-time", clubId: null, description: "Half-time" });
  if (to === 45 && plans.secondHalfDirective !== "Balanced") state.events.push({ id: `${fixture.id}-directive`, minute: 45, type: "tactical-change", clubId: next.clubId, description: `Half-time instruction · ${plans.secondHalfDirective}.` });
  if ([45, 60, 75].includes(to)) {
    for (const [team, opponent, teamGoals, opponentGoals] of [
      [home, away, state.homeGoals, state.awayGoals],
      [away, home, state.awayGoals, state.homeGoals],
    ] as const) {
      const opponentStyle = isAIControlledClub(next, opponent.id) ? opponent.aiTactics?.style ?? opponent.dna?.tacticalIdentity ?? "Possession" : safeFootballStyle(next.style);
      if (to === 45) {
        const description = adaptAIManagerAtHalfTime(next, team.id, opponentStyle, teamGoals - opponentGoals);
        if (description) state.events.push({ id: `${fixture.id}-${team.id}-halftime-tactics`, minute: 45, type: "tactical-change", clubId: team.id, description });
      }
      const substitution = chooseAIManagedMatchSubstitution(next, team.id, to as 45 | 60 | 75);
      if (!substitution) continue;
      state.aiSubstitutions ??= [];
      state.aiSubstitutions.push(substitution);
      const outgoing = next.players.find((player) => player.id === substitution.playerOffId);
      const incoming = next.players.find((player) => player.id === substitution.playerOnId);
      if (!outgoing || !incoming) continue;
      state.playerRatings ??= {};
      state.playerRatings[incoming.id] = state.playerRatings[incoming.id] ?? 6.2;
      state.events.push({ id: `${fixture.id}-${team.id}-ai-sub-${to}-${incoming.id}`, minute: to, type: "substitution", clubId: team.id, playerId: incoming.id, playerName: incoming.name, playerOffId: outgoing.id, description: `${outgoing.name} replaced by ${incoming.name} · ${substitution.reason.toLowerCase()}.` });
    }
  }
  if (isManagedMatchComplete(state)) state.events.push({ id: `${fixture.id}-full-time`, minute: to, type: "full-time", clubId: null, description: "Full-time" });
  sortMatchEvents(state.events);
  return next;
}

function chooseAIQuickMatchSubstitutions(career: Career, clubId: string, startingXI: Player[], playersByClub?: Map<string, Player[]>): AIManagedMatchSubstitution[] {
  const club = getClub(career, clubId);
  const tactics = club.aiTactics ?? createAIClubTactics(club.id, club.reputation);
  const managerAbility = (club.staff ?? []).find((person) => person.role === "First-Team Manager")?.ability ?? 50;
  const style = tactics.style ?? club.dna?.tacticalIdentity ?? "Possession";
  const styleAttributes = AI_STYLE_ATTRIBUTES[style];
  const styleRoles = AI_STYLE_ROLES[style];
  const onPitch = new Map(startingXI.map((player) => [player.id, player]));
  const available = (playersByClub?.get(clubId) ?? career.players.filter((player) => player.clubId === clubId)).filter((player) => player.age >= 16 && !player.retired
    && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0);
  const substitutions: AIManagedMatchSubstitution[] = [];
  const outgoingIds = new Set<string>();
  const incomingIds = new Set<string>();
  for (const minute of [45, 60, 75] as const) {
    if (substitutions.length >= 3) break;
    const tiredness = (player: Player) => Math.max(0, (100 - (player.condition ?? 100)) / 28)
      + Math.max(0, 58 - (player.attributes?.stamina ?? 55)) / 35 + minute / 80;
    const outgoing = [...onPitch.values()].filter((player) => player.position !== "GK" && !outgoingIds.has(player.id))
      .map((player) => ({ player, need: tiredness(player) }))
      .sort((first, second) => second.need - first.need || first.player.id.localeCompare(second.player.id))[0];
    if (!outgoing) continue;
    const managerRead = (managerAbility - 50) * 0.007;
    const trigger = (minute === 75 ? 1.28 : minute === 60 ? 1.42 : 1.58) - managerRead;
    if (outgoing.need < trigger) continue;
    const quality = (player: Player) => {
      const attributes = player.attributes;
      const tacticalAverage = styleAttributes.reduce((sum, attribute) => sum + (attributes?.[attribute] ?? 50), 0) / styleAttributes.length;
      const roleBonus = styleRoles.includes(player.role ?? "") ? 0.8 + managerAbility * 0.012 : 0;
      return playerFootballQuality(player) + getPlayerConditionModifier(player.condition ?? 100)
        + (player.morale - 60) * 0.025 + (tacticalAverage - 50) * (0.035 + managerAbility * 0.00045)
        + roleBonus + ((player.roleFamiliarity ?? 55) - 55) * 0.018;
    };
    const candidate = available.filter((player) => player.position === outgoing.player.position
      && !onPitch.has(player.id) && !incomingIds.has(player.id) && !outgoingIds.has(player.id))
      .sort((first, second) => quality(second) - quality(first) || first.id.localeCompare(second.id))[0];
    if (!candidate || (quality(candidate) < quality(outgoing.player) - 4 && outgoing.need < 2.6)) continue;
    substitutions.push({ clubId, minute, playerOffId: outgoing.player.id, playerOnId: candidate.id, reason: "Fresh legs" });
    outgoingIds.add(outgoing.player.id);
    incomingIds.add(candidate.id);
    onPitch.delete(outgoing.player.id);
    onPitch.set(candidate.id, candidate);
  }
  return substitutions;
}

export function getSubstitutionMatchPowerChange(startingXI: Player[], substitutions: readonly MatchdaySubstitution[], playersById: Map<string, Player>, fatigueMultiplier = 1) {
  if (!startingXI.length || !substitutions.length) return 0;
  const playerStrength = (player: Player, minutesPlayed: number) => {
    const base = playerFootballQuality(player) + getPlayerConditionModifier(player.condition ?? 100)
      + (player.morale - 60) * 0.035 + ((player.managerRapport ?? 58) - 50) * 0.025;
    // Stamina is a match-long attribute: it has little effect in the opening
    // stages, then increasingly separates a tiring starter from fresh legs.
    return base - playerMatchFatiguePenalty(player, minutesPlayed, fatigueMultiplier);
  };
  const integratedAverage = (changes: readonly MatchdaySubstitution[]) => {
    const onPitch = new Map(startingXI.map((player) => [player.id, { player, minutesPlayed: 0 }]));
    let minuteCursor = 0;
    let weightedPower = 0;
    const integrateUntil = (minute: number) => {
      const elapsed = Math.max(0, minute - minuteCursor);
      if (!elapsed || !onPitch.size) return;
      const players = [...onPitch.values()];
      const atStart = players.reduce((sum, entry) => sum + playerStrength(entry.player, entry.minutesPlayed), 0) / players.length;
      const atEnd = players.reduce((sum, entry) => sum + playerStrength(entry.player, entry.minutesPlayed + elapsed), 0) / players.length;
      weightedPower += (atStart + atEnd) * 0.5 * elapsed;
      for (const entry of players) entry.minutesPlayed += elapsed;
      minuteCursor = minute;
    };
    for (const substitution of [...changes].sort((first, second) => first.minute - second.minute)) {
      const minute = Math.max(minuteCursor, Math.min(90, substitution.minute));
      integrateUntil(minute);
      const outgoing = onPitch.get(substitution.playerOffId);
      const incoming = playersById.get(substitution.playerOnId);
      if (!outgoing || !incoming || incoming.clubId !== outgoing.player.clubId) continue;
      onPitch.delete(outgoing.player.id);
      onPitch.set(incoming.id, { player: incoming, minutesPlayed: 0 });
    }
    integrateUntil(90);
    return weightedPower / 90;
  };
  return integratedAverage(substitutions) - integratedAverage([]);
}

function simulateFixtureDetails(career: Career, fixture: Fixture, seed: number, managementPlan?: MatchdayManagementPlan, liveResult?: ActiveManagedMatch, playersByClub?: Map<string, Player[]>, playersById?: Map<string, Player>, plannedAISubstitutions?: Map<string, AIManagedMatchSubstitution[]>) {
  const home = getClub(career, fixture.homeClubId);
  const away = getClub(career, fixture.awayClubId);
  const homeXI = fixtureXI(career, home.id, playersByClub, playersById);
  const awayXI = fixtureXI(career, away.id, playersByClub, playersById);
  const userIsPlaying = isManagedClub(career, fixture.homeClubId) || isManagedClub(career, fixture.awayClubId);
  const substitutions = userIsPlaying ? managementPlan?.substitutions ?? [] : [];
  const aiSubstitutionsByTeam = new Map<string, AIManagedMatchSubstitution[]>();
  const substitutionsForTeam = (teamId: string) => {
    if (!isAIControlledClub(career, teamId)) return substitutions;
    if (liveResult) return (liveResult.aiSubstitutions ?? []).filter((substitution) => substitution.clubId === teamId);
    const planned = plannedAISubstitutions?.get(teamId) ?? aiSubstitutionsByTeam.get(teamId) ?? [];
    aiSubstitutionsByTeam.set(teamId, planned);
    return planned;
  };
  const random = randomFrom(seed);
  const onFieldAt = (minute: number, xi: Player[], teamId: string) => {
    const dismissed = new Set(liveResult?.events.filter((event) => event.type === "red-card" && event.clubId === teamId && event.minute <= minute && event.playerId).map((event) => event.playerId) ?? []);
    const players = new Map(xi.filter((player) => !dismissed.has(player.id)).map((player) => [player.id, player]));
    for (const substitution of substitutionsForTeam(teamId)) {
      if (minute < substitution.minute) continue;
      if (dismissed.has(substitution.playerOffId)) continue;
      players.delete(substitution.playerOffId);
      const substitute = playersById?.get(substitution.playerOnId) ?? career.players.find((player) => player.id === substitution.playerOnId);
      if (substitute && !dismissed.has(substitute.id)) players.set(substitute.id, substitute);
    }
    return [...players.values()];
  };
  const goalsForSide = (teamId: string, goals: number) => {
    const club = getClub(career, teamId);
    const xi = teamId === home.id ? homeXI : awayXI;
    const events: MatchEvent[] = [];
    const sideSubs = substitutionsForTeam(teamId);
    const appearances = new Map<string, { player: Player; minutes: number }>();
    const matchDuration = liveResult ? liveResult.minute : 90;
    for (const player of xi) appearances.set(player.id, { player, minutes: matchDuration });
    const dismissalMinutes = new Map((liveResult?.events ?? []).filter((event) => event.type === "red-card" && event.clubId === teamId && event.playerId).map((event) => [event.playerId!, event.minute]));
    for (const [playerId, minute] of dismissalMinutes) {
      const dismissed = appearances.get(playerId);
      if (dismissed) dismissed.minutes = Math.max(0, Math.min(dismissed.minutes, minute));
    }
    for (const substitution of sideSubs) {
      const outgoing = appearances.get(substitution.playerOffId);
      if ((dismissalMinutes.get(substitution.playerOffId) ?? Infinity) <= substitution.minute) continue;
      const incoming = playersById?.get(substitution.playerOnId) ?? career.players.find((player) => player.id === substitution.playerOnId);
      if (outgoing) outgoing.minutes = substitution.minute;
      if (incoming) appearances.set(incoming.id, { player: incoming, minutes: matchDuration - substitution.minute });
      const outgoingPlayer = outgoing?.player;
      const reason = "reason" in substitution && typeof substitution.reason === "string" ? ` · ${substitution.reason.toLowerCase()}` : "";
      if (outgoingPlayer && incoming) events.push({
        id: `${fixture.id}-${teamId}-sub-${substitution.minute}-${incoming.id}`,
        minute: substitution.minute,
        type: "substitution",
        clubId: teamId,
        playerId: incoming.id,
        playerName: incoming.name,
        playerOffId: outgoingPlayer.id,
        description: `${outgoingPlayer.name} replaced by ${incoming.name}${reason}.`,
      });
    }
    for (const { player, minutes } of appearances.values()) {
      if (minutes <= 0) continue;
      const teamStyle = isAIControlledClub(career, teamId) ? club.aiTactics?.style ?? club.dna?.tacticalIdentity ?? "Possession" : career.style;
      const pressIntensity = isAIControlledClub(career, teamId) ? club.aiTactics?.pressingIntensity ?? 55 : career.pressingIntensity ?? 55;
      const stamina = Math.max(0, Math.min(100, player.attributes?.stamina ?? 55));
      const matchLoad = (minutes / 90) * (20 + (teamStyle === "High press" ? pressIntensity * 0.045 : 0)) * (1.08 - stamina * 0.0016);
      player.condition = Math.max(0, Math.min(100, (player.condition ?? 100) - matchLoad));
      updatePlayerRecord(player, club.id, club.name, club.country, career.season, {
        appearances: 1,
        minutes,
        cleanSheets: (teamId === home.id ? fixture.awayGoals : fixture.homeGoals) === 0 && (player.position === "GK" || player.position === "DEF") ? 1 : 0,
      });
    }
    for (let index = 0; index < goals; index += 1) {
      const minute = 1 + Math.floor(random() * 89);
      const onField = onFieldAt(minute, xi, teamId);
      const weighted = onField.map((player) => ({ player, weight: (player.position === "FWD" ? 5 : player.position === "MID" ? 3 : player.position === "DEF" ? 1.1 : 0.12) * (0.75 + player.overall / 100) }));
      const total = weighted.reduce((sum, item) => sum + item.weight, 0);
      let draw = random() * total;
      let scorer = weighted[0]?.player;
      for (const item of weighted) { draw -= item.weight; if (draw <= 0) { scorer = item.player; break; } }
      if (!scorer) continue;
      const assistPool = onField.filter((player) => player.id !== scorer!.id && player.position !== "GK");
      const assister = assistPool.length && random() < 0.72 ? assistPool[Math.floor(random() * assistPool.length)] : undefined;
      creditPlayerStatistic(scorer, "goals", club.id, club.name, club.country, career.season);
      if (assister) creditPlayerStatistic(assister, "assists", club.id, club.name, club.country, career.season);
      events.push({
        id: `${fixture.id}-${teamId}-goal-${index + 1}`,
        minute,
        type: "goal",
        clubId: teamId,
        playerId: scorer.id,
        playerName: scorer.name,
        assistPlayerId: assister?.id,
        assistPlayerName: assister?.name,
        x: teamId === home.id ? 90 + Math.floor(random() * 8) : 2 + Math.floor(random() * 8),
        y: 24 + Math.floor(random() * 53),
        description: assister ? `Goal! ${scorer.name} finishes a move created by ${assister.name}.` : `Goal! ${scorer.name} finds the net.`,
      });
    }
    if (xi.length && random() < 0.77) {
      const cardMinute = 8 + Math.floor(random() * 79);
      const cardCandidates = onFieldAt(cardMinute, xi, teamId).filter((player) => player.position === "DEF" || player.position === "MID");
      const player = cardCandidates[Math.floor(random() * cardCandidates.length)];
      if (player) events.push({ id: `${fixture.id}-${teamId}-yellow`, minute: cardMinute, type: "yellow-card", clubId: teamId, playerId: player.id, playerName: player.name, x: 20 + Math.floor(random() * 61), y: 18 + Math.floor(random() * 65), description: `Yellow card · ${player.name}` });
    }
    const keptCleanSheet = (teamId === home.id ? fixture.awayGoals : fixture.homeGoals) === 0;
    for (const { player, minutes } of appearances.values()) {
      if (minutes <= 0) continue;
      const goalsScored = events.filter((event) => event.type === "goal" && event.playerId === player.id).length;
      const assistsMade = events.filter((event) => event.type === "goal" && event.assistPlayerId === player.id).length;
      const cleanSheet = keptCleanSheet && (player.position === "GK" || player.position === "DEF") ? 1 : 0;
      payPlayerMatchContractBonuses(career, club, player, fixture.date, 1, goalsScored, assistsMade, cleanSheet);
    }
    if (teamId === career.clubId && !career.unemployed && !career.ownershipCareer) recordManagedPairChemistry(career, [...appearances.values()]);
    return events;
  };

  if (liveResult) {
    // Record player minutes and appearances through the same path used by a quick-sim match,
    // then credit goals from the exact live timeline that produced the final score.
    goalsForSide(home.id, 0);
    goalsForSide(away.id, 0);
    for (const event of liveResult.events) {
      if (event.type !== "goal" || !event.playerId || !event.clubId) continue;
      const scorer = playersById?.get(event.playerId) ?? career.players.find((player) => player.id === event.playerId);
      const club = career.clubs.find((candidate) => candidate.id === event.clubId);
      if (scorer && club) creditPlayerStatistic(scorer, "goals", club.id, club.name, club.country, career.season);
      const assister = event.assistPlayerId ? playersById?.get(event.assistPlayerId) ?? career.players.find((player) => player.id === event.assistPlayerId) : null;
      if (assister && club) creditPlayerStatistic(assister, "assists", club.id, club.name, club.country, career.season);
    }
    return { events: structuredClone(liveResult.events), stats: structuredClone(liveResult.stats) };
  }

  const events = [
    ...goalsForSide(home.id, fixture.homeGoals ?? 0),
    ...goalsForSide(away.id, fixture.awayGoals ?? 0),
    ...(userIsPlaying && managementPlan && managementPlan.secondHalfDirective !== "Balanced" ? [{ id: `${fixture.id}-${career.clubId}-directive`, minute: 45, type: "tactical-change" as const, clubId: career.clubId, description: `Half-time instruction · ${managementPlan.secondHalfDirective}.` }] : []),
    { id: `${fixture.id}-half-time`, minute: 45, type: "half-time" as const, clubId: null, description: "Half-time" },
    { id: `${fixture.id}-full-time`, minute: 90, type: "full-time" as const, clubId: null, description: "Full-time" },
  ].sort((first, second) => {
    if (first.minute !== second.minute) return first.minute - second.minute;
    const priority = (type: MatchEventType) => type === "goal" || type === "yellow-card" || type === "red-card" || type === "injury" ? 0 : type === "half-time" ? 1 : type === "tactical-change" ? 2 : type === "substitution" ? 3 : 4;
    return priority(first.type) - priority(second.type);
  });
  const setPieceEffects = new Map([home, away].map((club) => [club.id, getSetPieceMatchEffects(career, club.id, playersByClub, playersById)]));
  const homeSetPieceAdjustment = setPieceEffects.get(home.id)!.attackingXg - setPieceEffects.get(away.id)!.defendingXg;
  const awaySetPieceAdjustment = setPieceEffects.get(away.id)!.attackingXg - setPieceEffects.get(home.id)!.defendingXg;
  const statLine = (goals: number, xgAdjustment: number): MatchTeamStats => {
    const shots = goals + 3 + Math.floor(random() * 9);
    const shotsOnTarget = Math.min(shots, goals + Math.floor(random() * 5));
    const expectedGoals = Math.round(Math.max(0.12, goals * 0.72 + shotsOnTarget * 0.18 + random() * 0.6 + xgAdjustment) * 10) / 10;
    return { shots, shotsOnTarget, possession: 0, corners: 2 + Math.floor(random() * 9), expectedGoals };
  };
  const homeStats = statLine(fixture.homeGoals ?? 0, homeSetPieceAdjustment);
  const awayStats = statLine(fixture.awayGoals ?? 0, awaySetPieceAdjustment);
  homeStats.possession = Math.max(34, Math.min(66, 48 + Math.floor(random() * 13)));
  awayStats.possession = 100 - homeStats.possession;
  return { events, stats: { home: homeStats, away: awayStats } };
}

export function estimateStadiumCommercialIncome(stadium: Stadium, reputation: number) {
  const plan = normalizeFacilityPlan(stadium.facilityPlan);
  const frontageYield = { "None": 0, "Club superstore": 4_800, Restaurant: 5_600, "Supporters bar": 3_700, "Club museum": 2_600 };
  const standFrontageIncome = Object.values(stadium.standFrontages ?? {}).reduce((sum, frontage) => sum + frontageYield[frontage], 0);
  const base = (stadium.carParkLevel ?? Number(stadium.carPark)) * 8500 * facilityRevenueFactor(plan.carPark)
    + (stadium.superstoreLevel ?? Number(stadium.superstore)) * 8000 * facilityRevenueFactor(plan.superstore)
    + (stadium.restaurantLevel ?? Number(stadium.restaurant)) * 12000 * facilityRevenueFactor(plan.restaurant)
    + (stadium.hotelLevel ?? Number(stadium.hotel)) * 18000 * facilityRevenueFactor(plan.hotel)
    + (stadium.fanZoneLevel ?? 0) * 9000 * facilityRevenueFactor(plan.fanZone)
    + (stadium.museumLevel ?? 0) * 4500 * facilityRevenueFactor(plan.museum)
    + (stadium.transportHubLevel ?? 0) * 6000 * facilityRevenueFactor(plan.transportHub)
    + standFrontageIncome
    + (stadium.ledBoardsLevel ?? 0) * 6500 + stadium.boxes * (350 + reputation * 1.2);
  return Math.round(base * (0.65 + reputation / 100));
}

export type ClubFinancialForecastYear = {
  year: number;
  income: number;
  expenditure: number;
  net: number;
  closingBalance: number;
  closingDebt: number;
};

function weeklyManagementPayroll(career: Career, club: Club) {
  const contract = !career.unemployed && career.managerContract?.clubId === club.id ? career.managerContract : null;
  const staff = (club.staff ?? []).filter((person) => !contract || person.role !== "First-Team Manager");
  return [...staff, ...(club.board ?? [])].reduce((sum, person) => sum + person.wage, 0) + (contract?.weeklyWage ?? 0);
}

/**
 * Ten-year planning estimate using the same gate, sponsor, stadium upkeep,
 * payroll and debt repayment rules as matchday finance. It assumes the club
 * keeps its current league place, squad, facilities and sponsor value; transfer
 * business and new borrowing are excluded.
 */
export function getClubFinancialForecast(career: Career, clubId = career.clubId, horizon = 10): ClubFinancialForecastYear[] {
  const club = career.clubs.find((item) => item.id === clubId) ?? getClub(career);
  const league = leagueDefinition(club.leagueId);
  const matches = league.rounds;
  const homeMatches = Math.floor(matches / 2);
  const table = getTable(career, club.leagueId);
  const position = Math.max(1, table.findIndex((row) => row.clubId === club.id) + 1);
  const economy = leagueEconomy(league.tier);
  const reputationScale = Math.max(0.72, Math.min(1.38, 0.58 + club.reputation / 125));
  const meritShare = (league.clubs - position) / Math.max(1, league.clubs - 1);
  const broadcast = Math.round((economy.annualBroadcast + economy.annualMerit * meritShare) * reputationScale);
  const sponsorship = (club.sponsorContracts ?? []).filter((contract) => contract.yearsRemaining > 0).reduce((sum, contract) => sum + contract.annual, 0) || club.sponsorAnnual;
  const gateEstimate = estimateMatchdayGate(club);
  const gate = gateEstimate.gate * homeMatches;
  const commercial = estimateStadiumCommercialIncome(club.stadium, club.reputation) * homeMatches;
  const activeLoans = (career.playerLoans ?? []).filter((loan) => loan.status === "Active" && (loan.parentClubId === club.id || loan.loanClubId === club.id));
  const incomingLoanIds = new Set(activeLoans.filter((loan) => loan.loanClubId === club.id).map((loan) => loan.playerId));
  const playerWages = career.players.filter((player) => player.clubId === club.id && !incomingLoanIds.has(player.id)).reduce((sum, player) => sum + player.wage, 0);
  const loanWages = activeLoans.reduce((sum, loan) => {
    const player = career.players.find((item) => item.id === loan.playerId);
    if (!player) return sum;
    const share = loan.wageContributionPercent / 100;
    return sum + player.wage * (loan.loanClubId === club.id ? share : 1 - share);
  }, 0);
  const staffWages = weeklyManagementPayroll(career, club);
  const annualPayroll = (playerWages + loanWages + staffWages) * matches;
  const contractedPlayers = career.players.filter((player) => player.clubId === club.id && player.contractTerms?.clubId === club.id);
  const s = club.stadium;
  const upkeepPerHomeMatch = Math.round((
    (s.groundskeepingLevel ?? 0) * 1600 + (s.securityLevel ?? 0) * 1200
    + (s.transportHubLevel ?? 0) * 900 + (s.carParkLevel ?? Number(s.carPark)) * 700
    + s.pitchQuality * 700
  ) * (s.underfloorHeating ? 1.18 : 1));
  const annualUpkeep = upkeepPerHomeMatch * homeMatches;
  const startingYear = Number(getCalendarDate(career).slice(0, 4)) || (2026 + career.season - 1);
  const years = Math.max(1, Math.min(10, Math.floor(horizon)));
  let balance = club.balance;
  let debt = club.debt;
  const scheduledTransferCashBetween = (clubId: string, yearStart: string, yearEnd: string, side: "buyer" | "seller") => (career.transferInstallments ?? [])
    .filter((plan) => (side === "buyer" ? plan.buyerClubId : plan.sellerClubId) === clubId)
    .reduce((sum, plan) => {
      let dueDate = plan.nextDueDate;
      let remaining = plan.installmentsRemaining;
      let payments = 0;
      while (remaining > 0 && dueDate <= yearEnd) {
        if (dueDate >= yearStart) payments += remaining === 1 ? plan.finalInstallmentAmount : plan.installmentAmount;
        remaining -= 1;
        dueDate = addCalendarDays(dueDate, 30);
      }
      return sum + payments;
    }, 0);
  return Array.from({ length: years }, (_, index) => {
    const inflation = Math.pow(1.02, index);
    const wageInflation = Math.pow(1.03, index);
    const yearStart = index === 0 ? getCalendarDate(career) : `${startingYear + index}-01-01`;
    const yearEnd = `${startingYear + index}-12-31`;
    const scheduledTransferIncome = scheduledTransferCashBetween(club.id, yearStart, yearEnd, "seller");
    const income = Math.round((broadcast + sponsorship + gate + commercial) * inflation) + scheduledTransferIncome;
    let repayment = 0;
    for (let match = 0; match < matches && debt > 0; match += 1) {
      const payment = Math.min(debt, Math.round(debt / 80));
      repayment += payment;
      debt -= payment;
    }
    const scheduledTransfers = scheduledTransferCashBetween(club.id, yearStart, yearEnd, "buyer");
    const contractCommitments = contractedPlayers.reduce((sum, player) => {
      const terms = player.contractTerms!;
      if (index >= player.contractYears) return sum;
      const expectedAppearanceShare = ({ Prospect: 0.2, Rotation: 0.42, "First team": 0.64, Important: 0.78, Star: 0.9 } as const)[player.contractRole ?? "Rotation"] ?? 0.42;
      const expectedAppearances = matches * expectedAppearanceShare;
      const expectedGoalsPerAppearance = player.position === "FWD" ? 0.42 : player.position === "MID" ? 0.16 : player.position === "DEF" ? 0.045 : 0.012;
      const expectedAssistsPerAppearance = player.position === "MID" ? 0.22 : player.position === "FWD" ? 0.18 : player.position === "DEF" ? 0.07 : 0.015;
      const expectedCleanSheetsPerAppearance = player.position === "GK" ? 0.28 : player.position === "DEF" ? 0.22 : 0;
      const matchBonusEstimate = expectedAppearances * (
        terms.appearanceBonus + expectedGoalsPerAppearance * terms.goalBonus
        + expectedAssistsPerAppearance * terms.assistBonus + expectedCleanSheetsPerAppearance * terms.cleanSheetBonus
      );
      const loyaltyPayment = terms.loyaltyPaidThroughSeason < career.season + index ? terms.loyaltyBonus : 0;
      return sum + matchBonusEstimate + loyaltyPayment;
    }, 0);
    const explicitWageRiseAdjustment = contractedPlayers.reduce((sum, player) => {
      const terms = player.contractTerms!;
      if (index <= 0 || index >= player.contractYears || terms.annualWageRisePercent <= 0) return sum;
      const yearsWithRise = Math.min(index, Math.max(0, player.contractYears - 1));
      return sum + player.wage * matches * (Math.pow(1 + terms.annualWageRisePercent / 100, yearsWithRise) - wageInflation);
    }, 0);
    const expenditure = Math.round((annualPayroll * wageInflation) + explicitWageRiseAdjustment + contractCommitments + (annualUpkeep * inflation) + repayment + scheduledTransfers);
    const net = income - expenditure;
    balance += net;
    return { year: startingYear + index, income, expenditure, net, closingBalance: balance, closingDebt: debt };
  });
}

export type SquadSuccessionScenario = "Agreed terms" | "3% annual growth";
export type SquadSuccessionSeason = {
  season: number;
  year: number;
  seniorSquad: number;
  academyArrivals: { playerId: string; age: number; position: Position; overall: number; potential: number }[];
  expiringContracts: { playerId: string; age: number; position: Position; overall: number }[];
  ageingCore: { playerId: string; age: number; position: Position; overall: number; contractYearsRemaining: number }[];
  weeklyWages: number;
  annualWages: number;
  expectedMatchBonuses: number;
  loyaltyPayments: number;
  transferInstalments: number;
  knownCommitments: number;
};

/**
 * Five-season squad-planning view. It forecasts only active player contracts
 * and already-agreed transfer schedules; academy ratings and renewals are not
 * invented. Future wages use each signed rise while the contract is active, or
 * a selectable flat 3% planning assumption.
 */
export function getSquadSuccessionPlan(career: Career, clubId = career.clubId, horizon = 5, scenario: SquadSuccessionScenario = "Agreed terms"): SquadSuccessionSeason[] {
  const club = career.clubs.find((item) => item.id === clubId) ?? getClub(career);
  const years = Math.max(1, Math.min(5, Math.floor(horizon)));
  const roster = career.players.filter((player) => player.clubId === club.id && !player.retired);
  const incomingLoans = (career.playerLoans ?? []).filter((loan) => loan.status === "Active" && loan.loanClubId === club.id);
  const transferPlans = (career.transferInstallments ?? []).filter((plan) => plan.buyerClubId === club.id && plan.installmentsRemaining > 0);
  return Array.from({ length: years }, (_, offset) => {
    const season = career.season + offset;
    const startYear = 2026 + season - 1;
    const seasonStart = `${startYear}-07-01`;
    const seasonEnd = `${startYear + 1}-06-30`;
    const contractedPlayers = roster.filter((player) => player.contractYears > offset);
    const weeklyWages = contractedPlayers.reduce((sum, player) => {
      const terms = player.contractTerms?.clubId === club.id ? player.contractTerms : null;
      const multiplier = scenario === "3% annual growth"
        ? Math.pow(1.03, offset)
        : terms
          ? Math.pow(1 + terms.annualWageRisePercent / 100, Math.min(offset, Math.max(0, player.contractYears - 1)))
          : Math.pow(1.03, offset);
      const loan = offset === 0 ? (career.playerLoans ?? []).find((item) => item.playerId === player.id && item.status === "Active") : undefined;
      const share = loan?.parentClubId === club.id ? (100 - loan.wageContributionPercent) / 100 : 1;
      return sum + player.wage * multiplier * share;
    }, 0) + (offset === 0 ? incomingLoans.reduce((sum, loan) => {
      const player = career.players.find((item) => item.id === loan.playerId);
      return sum + (player?.contractYears ? player.wage * loan.wageContributionPercent / 100 : 0);
    }, 0) : 0);
    const expectedAppearancesShare = (player: Player) => ({ Prospect: 0.2, Rotation: 0.42, "First team": 0.64, Important: 0.78, Star: 0.9 } as const)[player.contractRole ?? "Rotation"] ?? 0.42;
    const activeTerms = contractedPlayers.filter((player) => player.contractTerms?.clubId === club.id);
    const expectedMatchBonuses = activeTerms.reduce((sum, player) => {
      const terms = player.contractTerms!;
      const appearances = leagueDefinition(club.leagueId).rounds * expectedAppearancesShare(player);
      const goalRate = player.position === "FWD" ? 0.42 : player.position === "MID" ? 0.16 : player.position === "DEF" ? 0.045 : 0.012;
      const assistRate = player.position === "MID" ? 0.22 : player.position === "FWD" ? 0.18 : player.position === "DEF" ? 0.07 : 0.015;
      const cleanSheetRate = player.position === "GK" ? 0.28 : player.position === "DEF" ? 0.22 : 0;
      return sum + appearances * (terms.appearanceBonus + goalRate * terms.goalBonus + assistRate * terms.assistBonus + cleanSheetRate * terms.cleanSheetBonus);
    }, 0);
    const loyaltyPayments = activeTerms.reduce((sum, player) => player.contractTerms!.loyaltyPaidThroughSeason < season ? sum + player.contractTerms!.loyaltyBonus : sum, 0);
    const transferInstalments = transferPlans.reduce((sum, plan) => {
      let dueDate = plan.nextDueDate;
      let remaining = plan.installmentsRemaining;
      let amount = 0;
      while (remaining > 0 && dueDate <= seasonEnd) {
        if (dueDate >= seasonStart || offset === 0 && dueDate < seasonStart) amount += remaining === 1 ? plan.finalInstallmentAmount : plan.installmentAmount;
        remaining -= 1;
        dueDate = addCalendarDays(dueDate, 30);
      }
      return sum + amount;
    }, 0);
    const academyArrivals = career.players.filter((player) => player.clubId === club.id && !player.retired && player.age < 16 && player.age + offset >= 16 && player.age + offset < 21)
      .map((player) => ({ playerId: player.id, age: player.age + offset, position: player.position, overall: player.overall, potential: player.potential }))
      .sort((first, second) => second.potential - first.potential || first.age - second.age);
    const expiringContracts = roster.filter((player) => player.age + offset >= 16 && player.contractYears - offset <= 1 && player.contractYears - offset >= 0)
      .map((player) => ({ playerId: player.id, age: player.age + offset, position: player.position, overall: player.overall }))
      .sort((first, second) => first.age - second.age || second.overall - first.overall);
    const ageingCore = contractedPlayers.filter((player) => player.age + offset >= 32)
      .map((player) => ({ playerId: player.id, age: player.age + offset, position: player.position, overall: player.overall, contractYearsRemaining: player.contractYears - offset }))
      .sort((first, second) => second.age - first.age || second.overall - first.overall);
    const annualWages = Math.round(weeklyWages * 52);
    const expectedBonusCash = Math.round(expectedMatchBonuses);
    const loyaltyCash = Math.round(loyaltyPayments);
    return {
      season,
      year: startYear,
      seniorSquad: contractedPlayers.filter((player) => player.age + offset >= 16).length + (offset === 0 ? incomingLoans.length : 0),
      academyArrivals,
      expiringContracts,
      ageingCore,
      weeklyWages: Math.round(weeklyWages),
      annualWages,
      expectedMatchBonuses: expectedBonusCash,
      loyaltyPayments: loyaltyCash,
      transferInstalments,
      knownCommitments: annualWages + expectedBonusCash + loyaltyCash + transferInstalments,
    };
  });
}

/** AI clubs can identify and work on one realistic positional conversion at a time. */
export function runAIPositionDevelopmentWeek(career: Career, clubId: string, roster = career.players.filter((player) => player.clubId === clubId), startingPlayerIds: readonly string[] = []) {
  if (clubId === career.clubId || !career.clubs.some((club) => club.id === clubId)) return;
  const senior = roster.filter((player) => player.clubId === clubId && !player.retired && player.age >= 16);
  if (!senior.length) return;

  let active = senior.find((player) => positionTrainingTarget(player.trainingFocus) !== null);
  if (!active) {
    const positionCounts = Object.fromEntries(((["DEF", "MID", "FWD"] as const).map((position) => [position, senior.filter((player) => player.position === position).length]))) as Record<Exclude<Position, "GK">, number>;
    const quota: Record<Exclude<Position, "GK">, number> = { DEF: 6, MID: 7, FWD: 4 };
    const candidates = senior.flatMap((player) => {
      if (player.age >= 32 || player.position === "GK" || player.trainingFocus !== "Balanced" || (player.injuryWeeksRemaining ?? 0) > 0) return [];
      return (["DEF", "MID", "FWD"] as const).filter((target) => target !== player.position).map((target) => {
        const assessment = getPositionConversionAssessment(player, target, "Focused", getPositionTrainingEnvironment(career, player));
        if (assessment.attributeFit < 58 || assessment.proficiencyCeiling < 70 || assessment.currentProficiency >= 70) return null;
        const positionalNeed = positionCounts[target] < quota[target] ? 12 : 0;
        const preference = player.preferredPositions?.includes(target) ? 8 : 0;
        const potential = Math.max(0, player.potential - player.overall) * 0.16;
        const score = assessment.attributeFit + positionalNeed + preference + potential - assessment.currentProficiency * 0.22;
        return { player, target, score, tieBreak: stableSeed(`${career.season}:${career.round}:${clubId}:${player.id}:${target}:ai-conversion`) };
      }).filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null);
    }).sort((first, second) => second.score - first.score || first.tieBreak - second.tieBreak || first.player.id.localeCompare(second.player.id));
    const selected = candidates[0];
    if (!selected) return;
    selected.player.trainingFocus = `Position: ${selected.target}`;
    selected.player.positionTrainingIntensity = "Focused";
    active = selected.player;
  }

  const target = positionTrainingTarget(active.trainingFocus);
  if (!target || target === "GK" || target === active.position || active.age >= 36 || (active.injuryWeeksRemaining ?? 0) > 0) return;
  const intensity = active.positionTrainingIntensity ?? "Focused";
  const assessment = getPositionConversionAssessment(active, target, intensity, getPositionTrainingEnvironment(career, active));
  const progress = (active.positionTrainingProgress?.[target] ?? 0) + assessment.progressPerMatchweek * (startingPlayerIds.includes(active.id) ? 1.12 : 0.95) * positionConversionBuyIn(active, target, assessment);
  const gained = Math.floor(progress);
  active.positionProficiency ??= {};
  if (gained > 0) active.positionProficiency[target] = Math.min(assessment.proficiencyCeiling, assessment.currentProficiency + gained);
  active.positionTrainingProgress ??= {};
  active.positionTrainingProgress[target] = progress - gained;

  if (getPlayerPositionProficiency(active, target) < Math.min(70, assessment.proficiencyCeiling)) return;
  const previousPosition = active.position;
  const quota: Record<Exclude<Position, "GK">, number> = { DEF: 6, MID: 7, FWD: 4 };
  const targetCount = senior.filter((player) => player.position === target).length;
  const previousCount = senior.filter((player) => player.position === previousPosition).length;
  const promotedToNewPosition = targetCount < quota[target] && previousCount > quota[previousPosition as Exclude<Position, "GK">];
  if (promotedToNewPosition) {
    active.positionProficiency[previousPosition] = Math.max(100, active.positionProficiency[previousPosition] ?? 100);
    active.preferredPositions = [target, previousPosition, ...(active.preferredPositions ?? []).filter((position) => position !== target && position !== previousPosition)].slice(0, 3);
    active.position = target;
    if (!POSITION_ROLE_OPTIONS[target].includes(active.role as TacticalRole)) active.role = POSITION_ROLE_OPTIONS[target][0];
    active.roleFamiliarity = 35;
    const managedLeagueId = getClub(career).leagueId;
    if (career.clubs.find((club) => club.id === clubId)?.leagueId === managedLeagueId) {
      const id = `ai-position-conversion-s${career.season}-r${career.round}-${active.id}-${target}`;
      if (!career.news.some((item) => item.id === id)) {
        career.news.unshift({
          id,
          date: dateLabel(career.calendarDate ?? "Today"),
          headline: `${active.name} learns a new role at ${career.clubs.find((club) => club.id === clubId)?.name ?? "a league rival"}`,
          body: `Coaches have moved ${active.name} from ${previousPosition} to ${target} after sustained, attribute-led training. The player retains ${previousPosition} as a familiar secondary position.`,
          type: "club",
          source: "Coaching notebook",
          relatedPlayerIds: [active.id],
          relatedClubIds: [clubId],
        });
        career.news = career.news.slice(0, 40);
      }
    }
  }
  active.trainingFocus = "Balanced";
  active.positionTrainingProgress[target] = 0;
}

/** AI squads receive the same weekly training cycle as the managed squad. */
export function runAIPlayerTrainingWeek(career: Career, clubId: string, roster = career.players.filter((player) => player.clubId === clubId), startingPlayerIds: readonly string[] = []) {
  if (isManagedClub(career, clubId) || !career.clubs.some((club) => club.id === clubId)) return;
  const club = getClub(career, clubId);
  const squad = roster.filter((player) => player.clubId === clubId && !player.retired);
  const standards = getClubProfessionalStandards(career, clubId, new Map([[clubId, squad]]));
  const localPathways = getLocalFootballPathwayEffects(club, career.season);
  const trainingGroundBonus = Math.min(0.03, (club.stadium.trainingCentreLevel ?? 0) * 0.003 + (club.stadium.trainingPitchesLevel ?? 0) * 0.002 + club.trainingLevel * 0.002);
  const academyDirector = (club.staff ?? []).find((person) => person.role === "Academy Director")?.ability ?? 50;
  const trainingBonus = getResponsibilityTrainingBonus(standards.coachingQuality);
  const starters = new Set(startingPlayerIds);

  for (const player of squad) {
    const started = starters.has(player.id);
    if (started) player.roleFamiliarity = Math.min(100, (player.roleFamiliarity ?? 55) + 1.15);
    const positionRetraining = positionTrainingTarget(player.trainingFocus) !== null;
    const technicalPlan = ["Technical", "Tactical", "Physical", "Finishing", "Goalkeeping", "Fundamentals"].includes(player.trainingFocus);
    const youthCoaching = player.age < 21 ? Math.max(-0.025, Math.min(0.055, (academyDirector - 50) * 0.0015)) : 0;
    const professionalism = player.professionalism ?? professionalismForPlayer(player.id, player.personality);
    const professionalismFactor = 0.9 + professionalism / 500;
    const trainingBoost = player.trainingFocus === "Rest" || positionRetraining
      ? 0
      : Math.max(0, (technicalPlan ? 0.035 : 0.012) + youthCoaching + trainingGroundBonus + trainingBonus)
        * standards.trainingMultiplier * professionalismFactor;
    const trainingRandom = randomFrom(stableSeed(`${career.id}:${career.season}:${career.round}:${clubId}:${player.id}:ai-weekly-training`));
    const ageTrainingFactor = player.age < 13 ? 0.65 : player.age < 18 ? 1.15 : player.age < 24 ? 1 : player.age < 29 ? 0.62 : 0;
    const canGainOverall = player.age < 29 && player.overall < player.potential && trainingBoost > 0;
    const facilityWork = player.trainingFocus !== "Rest" && ageTrainingFactor > 0 && (TRAINING_ATTRIBUTE_TARGETS[player.trainingFocus]?.length ?? 0) > 0;
    if (!started && !canGainOverall && !facilityWork) continue;
    const facilityFactor = 1 + Math.min(0.4, (club.stadium.trainingCentreLevel ?? 0) * 0.025 + (club.stadium.trainingPitchesLevel ?? 0) * 0.02 + club.trainingLevel * 0.015);
    const coachingFactor = player.age < 21
      ? Math.max(0.82, Math.min(1.18, 1 + (academyDirector - 50) * 0.003))
      : Math.max(0.85, Math.min(1.18, 1 + trainingBonus * 2));
    const targets = TRAINING_ATTRIBUTE_TARGETS[player.trainingFocus] ?? [];
    const previousOverall = player.overall;
    let attributeChanged = false;
    if (canGainOverall && trainingRandom() < trainingBoost) player.overall += 1;
    if (player.trainingFocus !== "Rest" && ageTrainingFactor > 0 && targets.length) {
      player.attributeGrowth ??= {};
      player.attributeTrainingProgress ??= {};
      const baseline = profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
      const pathwayGrowth = player.age <= 15 ? localPathways.earlyGrowthMultiplier : 1;
      const progressPerSession = (ATTRIBUTE_TRAINING_RATE[player.trainingFocus] ?? 0.012)
        * ageTrainingFactor * facilityFactor * coachingFactor * standards.trainingMultiplier * professionalismFactor * pathwayGrowth;
      for (const key of targets) {
        if (baseline[key] >= 99) continue;
        const progress = (player.attributeTrainingProgress[key] ?? 0) + progressPerSession;
        const earned = Math.floor(progress);
        if (earned > 0) {
          const increase = Math.min(earned, 99 - baseline[key]);
          player.attributeGrowth[key] = (player.attributeGrowth[key] ?? 0) + increase;
          player.attributeTrainingProgress[key] = increase < earned ? 0 : progress - earned;
          attributeChanged ||= increase > 0;
        } else player.attributeTrainingProgress[key] = progress;
      }
    }
    if (player.overall !== previousOverall || attributeChanged) player.attributes = profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
    if (player.overall !== previousOverall) player.value = calculatePlayerMarketValue(player.overall, player.potential, player.age);
  }
}

export function playMatchday(career: Career, seed?: number, managementPlan?: MatchdayManagementPlan, liveResult?: ActiveManagedMatch, competitionOverride?: { competition: "national-cup" | "continental-cup"; competitionRound: number; competitionName?: string }): Career {
  if (career.activeMatch && !isManagedMatchComplete(career.activeMatch)) return career;
  if (career.round > getSeasonWeekCount(career)) return career;
  const next: Career = normalizeCareer(career);
  const activeFixture = (liveResult?.fixtureId ?? career.activeMatch?.fixtureId) ? getCareerFixture(career, liveResult?.fixtureId ?? career.activeMatch!.fixtureId) : null;
  const cupCompetition = competitionOverride?.competition
    ?? (activeFixture?.competition === "national-cup" || activeFixture?.competition === "continental-cup" ? activeFixture.competition : undefined);
  const cupRound = competitionOverride?.competitionRound
    ?? (activeFixture?.competition === "national-cup" || activeFixture?.competition === "continental-cup" ? activeFixture.competitionRound : undefined);
  const cupCompetitionName = competitionOverride?.competitionName ?? activeFixture?.competitionName;
  const cupMatchday = cupRound !== undefined;
  const domesticCupMatchday = cupMatchday && cupCompetition === "national-cup";
  const continentalCupMatchday = cupMatchday && cupCompetition === "continental-cup";
  const managedClubId = next.unemployed ? null : next.clubId;
  const fixtures = domesticCupMatchday
    ? (next.domesticCupFixtures ?? []).filter((fixture) => fixture.competitionRound === cupRound && !fixture.played)
    : continentalCupMatchday
      ? (next.continentalFixtures ?? []).filter((fixture) => fixture.competitionRound === cupRound && !fixture.played && (cupCompetitionName ? fixture.competitionName === cupCompetitionName : (next.continentalCompetitions ?? []).find((competition) => competition.name === fixture.competitionName)?.scope !== "league-cup" && (next.continentalCompetitions ?? []).find((competition) => competition.name === fixture.competitionName)?.scope !== "lower-league-cup"))
      : next.fixtures.filter((fixture) => fixture.round === next.round && !fixture.played && fixture.competition !== "national-cup");
  if (!fixtures.length) return next;
  if (continentalCupMatchday) addContinentalCompetitionSquads(next.players, next.continentalCompetitions ?? [], next.clubs, [...new Set(fixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId]))]);
  const clubsThatPlayed = new Set(fixtures.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId]));
  const rosterClubIds = new Set(clubsThatPlayed);
  rosterClubIds.add(next.clubId);
  const playersById = new Map<string, Player>();
  const playersByClub = new Map<string, Player[]>();
  const injuriesAtRoundStart: Player[] = [];
  const suspensionsAtRoundStart: Player[] = [];
  for (const player of next.players) {
    if ((player.injuryWeeksRemaining ?? 0) > 0) injuriesAtRoundStart.push(player);
    if ((player.suspensionMatchesRemaining ?? 0) > 0) suspensionsAtRoundStart.push(player);
    if (!player.clubId || !rosterClubIds.has(player.clubId)) continue;
    playersById.set(player.id, player);
    const roster = playersByClub.get(player.clubId) ?? [];
    roster.push(player);
    playersByClub.set(player.clubId, roster);
  }
  const matchdayPlayers = [...clubsThatPlayed].flatMap((clubId) => playersByClub.get(clubId) ?? []);
  settleTransferInstallments(next, fixtures[0].date);
  const simulationSeed = seed ?? (Date.now() ^ Math.floor(Math.random() * 0xffffffff));
  const random = randomFrom(simulationSeed);
  const userFixture = managedClubId ? fixtures.find((fixture) => fixture.homeClubId === managedClubId || fixture.awayClubId === managedClubId) : undefined;
  const appliedPlan = !next.ownershipCareer && managementPlan && userFixture && validateMatchdayManagementPlan(next, managementPlan) ? managementPlan : undefined;
  const preparation = getMatchPreparation(next);
  const userOpponent = userFixture ? getClub(next, userFixture.homeClubId === next.clubId ? userFixture.awayClubId : userFixture.homeClubId) : null;
  const userStartingXI = userFixture ? fixtureXI(next, next.clubId, playersByClub, playersById) : [];
  const userMatchParticipants = new Set(userStartingXI.map((player) => player.id));
  const debutingPlayers = userStartingXI.filter((player) => (player.careerStats?.appearances ?? 0) === 0);
  const appearanceMilestones = userStartingXI.filter((player) => [49, 99, 199, 299].includes(player.careerStats?.appearances ?? 0)).map((player) => ({ name: player.name, milestone: (player.careerStats?.appearances ?? 0) + 1 }));
  const notes: string[] = [];
  const AIResults: { clubId: string; result: "win" | "draw" | "loss"; date: string; startingPlayerIds: string[] }[] = [];
  let userGoals = 0;
  let opponentGoals = 0;
  for (const fixture of fixtures) {
    // Each fixture owns its result and injury random stream. A different
    // manager-control path in another match must never shift this scoreline.
    const fixtureRandom = randomFrom(stableSeed(`${simulationSeed}:${fixture.id}:matchday`));
    const home = getClub(next, fixture.homeClubId);
    const away = getClub(next, fixture.awayClubId);
    const homeManaged = isManagedClub(next, home.id);
    const awayManaged = isManagedClub(next, away.id);
    const homeBaseStyle = homeManaged ? safeFootballStyle(next.style) : home.dna?.tacticalIdentity ?? "Possession";
    const awayBaseStyle = awayManaged ? safeFootballStyle(next.style) : away.dna?.tacticalIdentity ?? "Possession";
    const homeStyle = homeManaged ? safeFootballStyle(next.style) : selectAIManagerStyle(home, awayBaseStyle, next.season, next.round);
    const awayStyle = awayManaged ? safeFootballStyle(next.style) : selectAIManagerStyle(away, homeBaseStyle, next.season, next.round);
    const userTalk = fixture.id === userFixture?.id ? appliedPlan?.teamTalk : undefined;
    const homeXI = fixtureXI(next, home.id, playersByClub, playersById);
    const awayXI = fixtureXI(next, away.id, playersByClub, playersById);
    const quickAISubstitutions = new Map<string, AIManagedMatchSubstitution[]>();
    if (fixture.id !== liveResult?.fixtureId) {
      if (isAIControlledClub(next, home.id)) quickAISubstitutions.set(home.id, chooseAIQuickMatchSubstitutions(next, home.id, homeXI, playersByClub));
      if (isAIControlledClub(next, away.id)) quickAISubstitutions.set(away.id, chooseAIQuickMatchSubstitutions(next, away.id, awayXI, playersByClub));
    }
    const homePlannedSubstitutions = homeManaged && fixture.id === userFixture?.id && !liveResult
      ? appliedPlan?.substitutions ?? []
      : quickAISubstitutions.get(home.id) ?? [];
    const awayPlannedSubstitutions = awayManaged && fixture.id === userFixture?.id && !liveResult
      ? appliedPlan?.substitutions ?? []
      : quickAISubstitutions.get(away.id) ?? [];
    const homeSubstitutionPower = getSubstitutionMatchPowerChange(homeXI, homePlannedSubstitutions, playersById, getMatchFatigueLoad(next, home.id, homeStyle));
    const awaySubstitutionPower = getSubstitutionMatchPowerChange(awayXI, awayPlannedSubstitutions, playersById, getMatchFatigueLoad(next, away.id, awayStyle));
    const homeBasePower = clubPower(next, home.id, playersByClub, playersById, true, homeManaged ? userTalk : undefined);
    const awayBasePower = clubPower(next, away.id, playersByClub, playersById, false, awayManaged ? userTalk : undefined);
    const homePowerWithSubs = homeBasePower + homeSubstitutionPower;
    const awayPowerWithSubs = awayBasePower + awaySubstitutionPower;
    let homePower = homePowerWithSubs + tacticalMatchAdjustment(next, home.id, homePowerWithSubs, awayPowerWithSubs);
    let awayPower = awayPowerWithSubs + tacticalMatchAdjustment(next, away.id, awayPowerWithSubs, homePowerWithSubs);
    homePower += tacticalStyleAdvantage(homeStyle, awayStyle);
    awayPower += tacticalStyleAdvantage(awayStyle, homeStyle);
    const lockedRoundResult = fixture.id !== userFixture?.id ? liveResult?.otherFixtureResults?.find((result) => result.fixtureId === fixture.id) : undefined;
    const setPieceEffects = new Map([home, away].map((club) => [club.id, getSetPieceMatchEffects(next, club.id, playersByClub, playersById)]));
    const homeSetPieceXg = setPieceEffects.get(home.id)!.attackingXg - setPieceEffects.get(away.id)!.defendingXg;
    const awaySetPieceXg = setPieceEffects.get(away.id)!.attackingXg - setPieceEffects.get(home.id)!.defendingXg;
    const halfTimeAdjustments: { clubId: string; description: string }[] = [];
    if (lockedRoundResult) {
      fixture.homeGoals = lockedRoundResult.homeGoals;
      fixture.awayGoals = lockedRoundResult.awayGoals;
    } else if (fixture.id === userFixture?.id && liveResult?.fixtureId === fixture.id && isManagedMatchComplete(liveResult)) {
      fixture.homeGoals = liveResult.homeGoals;
      fixture.awayGoals = liveResult.awayGoals;
    } else {
      const firstHalfHomeGoals = goalsFor(homePower, awayPower, 0.18, fixtureRandom, 45, homeSetPieceXg);
      const firstHalfAwayGoals = goalsFor(awayPower, homePower, 0, fixtureRandom, 45, awaySetPieceXg);
      for (const [team, opponent, opponentStyle, goalDifference] of [
        [home, away, awayStyle, firstHalfHomeGoals - firstHalfAwayGoals],
        [away, home, homeStyle, firstHalfAwayGoals - firstHalfHomeGoals],
      ] as const) {
        if (!isAIControlledClub(next, team.id)) continue;
        const description = adaptAIManagerAtHalfTime(next, team.id, opponentStyle, goalDifference);
        if (description) halfTimeAdjustments.push({ clubId: team.id, description });
      }
      const homeSecondStyle = isAIControlledClub(next, home.id)
        ? home.aiTactics?.style ?? home.dna?.tacticalIdentity ?? homeStyle
        : safeFootballStyle(next.style);
      const awaySecondStyle = isAIControlledClub(next, away.id)
        ? away.aiTactics?.style ?? away.dna?.tacticalIdentity ?? awayStyle
        : safeFootballStyle(next.style);
      const homeSecondBase = clubPower(next, home.id, playersByClub, playersById, true, homeManaged ? userTalk : undefined) + homeSubstitutionPower;
      const awaySecondBase = clubPower(next, away.id, playersByClub, playersById, false, awayManaged ? userTalk : undefined) + awaySubstitutionPower;
      let homeSecondPower = homeSecondBase + tacticalMatchAdjustment(next, home.id, homeSecondBase, awaySecondBase);
      let awaySecondPower = awaySecondBase + tacticalMatchAdjustment(next, away.id, awaySecondBase, homeSecondBase);
      homeSecondPower += tacticalStyleAdvantage(homeSecondStyle, awaySecondStyle);
      awaySecondPower += tacticalStyleAdvantage(awaySecondStyle, homeSecondStyle);
      const directiveEffects = fixture.id === userFixture?.id && appliedPlan?.secondHalfDirective
        ? getSecondHalfDirectiveEffects(next, appliedPlan.secondHalfDirective)
        : { attack: 0, defence: 0 };
      const secondHalfPowers = getSecondHalfMatchupPowers(homeSecondPower, awaySecondPower, fixture.homeClubId === next.clubId, directiveEffects);
      fixture.homeGoals = firstHalfHomeGoals
        + goalsFor(secondHalfPowers.homeAttack, secondHalfPowers.awayDefence, 0.18, fixtureRandom, 45, homeSetPieceXg);
      fixture.awayGoals = firstHalfAwayGoals
        + goalsFor(secondHalfPowers.awayAttack, secondHalfPowers.homeDefence, 0, fixtureRandom, 45, awaySetPieceXg);
    }
    fixture.played = true;
    if (cupMatchday && fixture.homeGoals === fixture.awayGoals) {
      const shootout = randomFrom(stableSeed(`${simulationSeed}:${fixture.id}:shootout`));
      let homePenalties = 0;
      let awayPenalties = 0;
      const kick = (clubId: string) => {
        const takers = fixtureXI(next, clubId, playersByClub, playersById);
        const quality = takers.length ? takers.reduce((sum, player) => sum + ((player.attributes?.finishing ?? 50) * 0.45 + (player.attributes?.composure ?? 50) * 0.55), 0) / takers.length : 50;
        return shootout() < 0.69 + (quality - 50) * 0.0025;
      };
      for (let attempt = 0; attempt < 5; attempt += 1) {
        if (kick(fixture.homeClubId)) homePenalties += 1;
        if (kick(fixture.awayClubId)) awayPenalties += 1;
      }
      let suddenDeath = 0;
      while (homePenalties === awayPenalties && suddenDeath < 10) {
        if (kick(fixture.homeClubId)) homePenalties += 1;
        if (kick(fixture.awayClubId)) awayPenalties += 1;
        suddenDeath += 1;
      }
      if (homePenalties === awayPenalties) {
        if (shootout() < 0.5) homePenalties += 1;
        else awayPenalties += 1;
      }
      fixture.homePenalties = homePenalties;
      fixture.awayPenalties = awayPenalties;
      fixture.winnerClubId = homePenalties > awayPenalties ? fixture.homeClubId : fixture.awayClubId;
    } else if (cupMatchday) fixture.winnerClubId = fixture.homeGoals! > fixture.awayGoals! ? fixture.homeClubId : fixture.awayClubId;
    const homeStartingPlayerIds = fixtureXI(next, home.id, playersByClub, playersById).map((player) => player.id);
    const awayStartingPlayerIds = fixtureXI(next, away.id, playersByClub, playersById).map((player) => player.id);
    const details = simulateFixtureDetails(next, fixture, stableSeed(`${simulationSeed}:${fixture.id}:match-report`), fixture.id === userFixture?.id ? (liveResult?.fixtureId === fixture.id ? liveResult.plan : appliedPlan) : undefined, fixture.id === userFixture?.id && liveResult?.fixtureId === fixture.id ? liveResult : undefined, playersByClub, playersById, quickAISubstitutions);
    if (fixture.id === userFixture?.id) {
      for (const event of details.events) if (event.type === "substitution" && event.playerId) userMatchParticipants.add(event.playerId);
    }
    const suspensionNoticesThisMatch = new Set<string>();
    for (const event of details.events) {
      if ((event.type !== "yellow-card" && event.type !== "red-card") || !event.playerId) continue;
      const player = playersById.get(event.playerId);
      if (!player) continue;
      const secondYellow = event.type === "red-card";
      if (event.type === "yellow-card" || secondYellow) {
        const previous = player.yellowCardsThisSeason ?? 0;
        const current = previous + 1;
        player.yellowCardsThisSeason = current;
        const threshold = [{ cards: 15, matches: 3 }, { cards: 10, matches: 2 }, { cards: 5, matches: 1 }].find((item) => previous < item.cards && current >= item.cards);
        if (threshold) {
          player.suspensionMatchesRemaining = Math.max(player.suspensionMatchesRemaining ?? 0, threshold.matches);
          event.description = `${event.description} · ${current} bookings this season; ${threshold.matches}-match suspension.`;
          if (isManagedClub(next, player.clubId ?? "")) {
            next.news.unshift({ id: `suspension-${next.season}-${next.round}-${player.id}`, date: dateLabel(fixture.date), headline: `${player.name} suspended after ${current} bookings`, body: `${player.name} receives a ${threshold.matches}-match suspension after reaching the ${current}-booking disciplinary threshold. The ban is saved to the squad and selection will exclude the player until served.`, type: "match" });
            suspensionNoticesThisMatch.add(player.id);
          }
        } else if (event.type === "yellow-card") {
          event.description = `${event.description} · ${current} booking${current === 1 ? "" : "s"} this season.`;
        }
      }
      if (secondYellow) {
        player.suspensionMatchesRemaining = Math.max(player.suspensionMatchesRemaining ?? 0, 1);
        event.description = `${event.description} · Suspended for the next match.`;
        if (isManagedClub(next, player.clubId ?? "") && !suspensionNoticesThisMatch.has(player.id)) next.news.unshift({ id: `red-card-${next.season}-${next.round}-${player.id}`, date: dateLabel(fixture.date), headline: `${player.name} sent off and suspended`, body: `${player.name} sees red after a second yellow card and will miss the next league fixture.`, type: "match" });
      }
    }
    const injuryEvents: MatchEvent[] = [];
    for (const team of [home, away]) {
      const available = fixtureXI(next, team.id, playersByClub, playersById);
      if (!available.length) continue;
      const averageCondition = available.reduce((sum, player) => sum + (player.condition ?? 100), 0) / available.length;
      const style = isManagedClub(next, team.id) ? next.style : team.aiTactics?.style ?? team.dna?.tacticalIdentity ?? "Possession";
      const intensity = isManagedClub(next, team.id) ? next.pressingIntensity ?? 55 : 55;
      const standards = getClubProfessionalStandards(next, team.id, playersByClub);
      const averageProfessionalism = available.reduce((sum, player) => sum + (player.professionalism ?? professionalismForPlayer(player.id, player.personality)), 0) / available.length;
      const professionalismRisk = 1 - (averageProfessionalism - 60) * 0.0014;
      const injuryChance = Math.min(0.16, (0.085 + Math.max(0, 78 - averageCondition) * 0.001 + (style === "High press" ? Math.max(0, intensity - 50) * 0.00035 : 0)) * standards.injuryRiskModifier * professionalismRisk);
      if (fixtureRandom() >= injuryChance) continue;
      const weightedPlayers = available.map((player) => ({ player, weight: Math.max(0.25, 1 + (75 - (player.condition ?? 100)) * 0.012 + (55 - (player.attributes?.stamina ?? 55)) * 0.004 + (60 - (player.professionalism ?? 55)) * 0.003) }));
      const totalWeight = weightedPlayers.reduce((sum, item) => sum + item.weight, 0);
      let injuryDraw = fixtureRandom() * totalWeight;
      let player = weightedPlayers[0].player;
      for (const item of weightedPlayers) { injuryDraw -= item.weight; if (injuryDraw <= 0) { player = item.player; break; } }
      const injury = ["hamstring strain", "ankle sprain", "calf strain", "groin injury", "knee knock"][Math.floor(fixtureRandom() * 5)];
      const weeks = fixtureRandom() < 0.18 ? 6 + Math.floor(fixtureRandom() * 5) : 1 + Math.floor(fixtureRandom() * 4);
      const minute = 12 + Math.floor(fixtureRandom() * 73);
      player.injury = injury;
      player.injuryWeeksRemaining = weeks;
      player.careerInjuryWeeks = (player.careerInjuryWeeks ?? 0) + weeks;
      injuryEvents.push({ id: `${fixture.id}-${team.id}-injury-${player.id}`, minute, type: "injury", clubId: team.id, playerId: player.id, playerName: player.name, x: 35 + Math.floor(fixtureRandom() * 30), y: 22 + Math.floor(fixtureRandom() * 56), description: `${player.name} suffers a ${injury}; expected out for ${weeks} week${weeks === 1 ? "" : "s"}.` });
      if (isManagedClub(next, team.id) || (next.ownershipCareer && team.id === next.clubId)) {
        notes.push(`${player.name} suffers a ${injury}; the medical team expect ${weeks} week${weeks === 1 ? "" : "s"} out.`);
        next.news.unshift({ id: `${fixture.id}-${player.id}-injury-news`, date: dateLabel(fixture.date), headline: `${player.name} ruled out at ${team.name}`, body: `The medical team diagnose a ${injury}. The player is expected to miss ${weeks} week${weeks === 1 ? "" : "s"}.`, type: "match", urgent: weeks >= 5 });
      }
    }
    const tacticalEvents: MatchEvent[] = halfTimeAdjustments.map(({ clubId, description }) => ({
      id: `${fixture.id}-${clubId}-quick-halftime`, minute: 45, type: "tactical-change", clubId, description,
    }));
    for (const [team, style, opponentStyle] of [[home, homeStyle, awayStyle], [away, awayStyle, homeStyle]] as const) {
      const identity = team.dna?.tacticalIdentity ?? "Possession";
      if (isManagedClub(next, team.id) || style === identity || liveResult?.events.some((event) => event.id === `${fixture.id}-${team.id}-scouting-plan`)) continue;
      tacticalEvents.push({ id: `${fixture.id}-${team.id}-scouting-plan`, minute: 1, type: "tactical-change", clubId: team.id, description: `${team.name} use a ${style.toLowerCase()} plan to counter ${opponentStyle.toLowerCase()} football.` });
    }
    fixture.events = [...details.events, ...injuryEvents, ...tacticalEvents].sort((first, second) => first.minute - second.minute);
    fixture.stats = details.stats;
    fixture.homeStartingPlayerIds = [...new Set(homeStartingPlayerIds)].slice(0, 11);
    fixture.awayStartingPlayerIds = [...new Set(awayStartingPlayerIds)].slice(0, 11);
    if (fixture.competition === "national-cup" || fixture.competition === "continental-cup") {
      const participantsFor = (clubId: string, starters: string[]) => [...new Set([
        ...starters,
        ...fixture.events!.filter((event) => event.clubId === clubId).flatMap((event) => [event.playerId, event.assistPlayerId]).filter((id): id is string => Boolean(id)),
      ])];
      fixture.homePlayerIds = participantsFor(home.id, homeStartingPlayerIds);
      fixture.awayPlayerIds = participantsFor(away.id, awayStartingPlayerIds);
    }
    const homeOutcome = fixture.homeGoals > fixture.awayGoals ? "win" : fixture.homeGoals === fixture.awayGoals ? "draw" : "loss";
    const awayOutcome = homeOutcome === "win" ? "loss" : homeOutcome === "loss" ? "win" : "draw";
    if (!homeManaged) AIResults.push({ clubId: home.id, result: homeOutcome, date: fixture.date, startingPlayerIds: homeStartingPlayerIds });
    if (!awayManaged) AIResults.push({ clubId: away.id, result: awayOutcome, date: fixture.date, startingPlayerIds: awayStartingPlayerIds });
    if (!homeManaged) recordClubStyleResult(home, homeStyle, homeOutcome);
    if (!awayManaged) recordClubStyleResult(away, awayStyle, awayOutcome);
    const homeAdapted = homeManaged ? false : updateAIClubTactics(home, homeOutcome, next.season, next.round);
    const awayAdapted = awayManaged ? false : updateAIClubTactics(away, awayOutcome, next.season, next.round);
    for (const [team, adapted] of [[home, homeAdapted], [away, awayAdapted]] as const) {
      if (!adapted || team.reputation < 68) continue;
      next.news.unshift({ id: `ai-tactics-${next.season}-${next.round}-${team.id}`, date: dateLabel(fixture.date), headline: `${team.name} change their tactical approach`, body: `${team.name} move to ${team.aiTactics?.formation} with a ${team.aiTactics?.mentality.toLowerCase()} mentality after a difficult run. The manager is asking the squad to learn the revised system quickly.`, type: "club" });
    }
    if (fixture.id === userFixture?.id) {
      userGoals = fixture.homeClubId === next.clubId ? fixture.homeGoals : fixture.awayGoals;
      opponentGoals = fixture.homeClubId === next.clubId ? fixture.awayGoals : fixture.homeGoals;
      if (next.round === getCurrentLeague(next).rounds - 8) {
        const expiringContracts = next.players.filter((player) => player.clubId === next.clubId && player.age >= 16 && player.contractYears === 1);
        if (expiringContracts.length) {
          const names = expiringContracts.slice(0, 4).map((player) => player.name).join(", ");
          notes.push(`Contract deadline: ${names}${expiringContracts.length > 4 ? ` and ${expiringContracts.length - 4} others` : ""} can leave at season end unless new terms are agreed.`);
          next.news.unshift({ id: `contract-watch-${next.season}-${next.clubId}`, date: dateLabel(fixture.date), headline: `${expiringContracts.length} contracts enter their final year`, body: `${names}${expiringContracts.length > 4 ? ` and ${expiringContracts.length - 4} others` : ""} can negotiate with other clubs as the season ends. Open contract talks before the final matchday.`, type: "transfer" });
        }
      }
      notes.push(userGoals > opponentGoals ? "The dressing room leaves with three points." : userGoals === opponentGoals ? "A hard-earned point keeps the season moving." : "The squad will be asked to respond next week.");
      notes.push(`${home.name} ${fixture.homeGoals}–${fixture.awayGoals} ${away.name}`);
      if (preparation?.plan) notes.push(preparation.feedback);
      if (appliedPlan?.secondHalfDirective && appliedPlan.secondHalfDirective !== "Balanced") notes.push(`Half-time instruction applied: ${appliedPlan.secondHalfDirective}.`);
      if (appliedPlan?.substitutions.length) notes.push(`Substitution plan completed: ${appliedPlan.substitutions.length} change${appliedPlan.substitutions.length === 1 ? "" : "s"}, with match minutes and events recorded.`);
      if (userOpponent && (getClub(next).rivals ?? []).includes(userOpponent.id)) notes.push(`Derby context: ${userOpponent.name} are one of ${getClub(next).name}'s established rivals.`);
      if (debutingPlayers.length) notes.push(`First-team debut${debutingPlayers.length === 1 ? "" : "s"} for ${debutingPlayers.slice(0, 3).map((player) => player.name).join(", ")}${debutingPlayers.length > 3 ? ` and ${debutingPlayers.length - 3} more` : ""}.`);
      const scorers = details.events.filter((event) => event.type === "goal" && event.clubId === next.clubId).map((event) => event.playerName).filter((name): name is string => Boolean(name));
      if (scorers.length) notes.push(`Scorers: ${scorers.join(", ")}.`);
      const formerClubScorer = details.events.find((event) => event.type === "goal" && event.clubId === next.clubId && event.playerId && next.players.find((player) => player.id === event.playerId)?.clubHistory?.some((record) => record.clubId === userOpponent?.id && record.toSeason !== null));
      if (formerClubScorer?.playerName && userOpponent) notes.push(`${formerClubScorer.playerName} scores against a former club, ${userOpponent.name}.`);
      if (appearanceMilestones.length) notes.push(`${appearanceMilestones.slice(0, 2).map((item) => `${item.name} reaches ${item.milestone} first-team appearances`).join(" · ")}.`);
    }
  }
  const outcome = userGoals > opponentGoals ? "win" : userGoals === opponentGoals ? "draw" : "loss";
  if (userFixture) recordManagerCareerMatch(next, outcome);
  if (userFixture && !next.ownershipCareer) updateSquadAfterMatchResult(playersByClub.get(next.clubId) ?? [], outcome, userStartingXI.map((player) => player.id), next.teamTalk ?? "Encouraging");
  for (const matchResult of AIResults) {
    const club = getClub(next, matchResult.clubId);
    updateAIManagerAfterResult(next, club, matchResult.result, next.season, next.round, matchResult.date, playersByClub.get(club.id) ?? [], matchResult.startingPlayerIds);
    runAIPositionDevelopmentWeek(next, club.id, playersByClub.get(club.id) ?? [], matchResult.startingPlayerIds);
    if (club.id !== managedClubId) runAIPlayerTrainingWeek(next, club.id, playersByClub.get(club.id) ?? [], matchResult.startingPlayerIds);
    changeSupporterApproval(club, "manager", supporterMatchResponse(club.reputation, matchResult.result));
  }
  if (userFixture) changeSupporterApproval(getClub(next, managedClubId!), "manager", supporterMatchResponse(getClub(next, managedClubId!).reputation, outcome));
  if (managedClubId) {
  const userClub = getClub(next, managedClubId);
  const matchdayStyleFit = dnaStyleFit(userClub.dna ?? createClubDNA(userClub.id, userClub.name, userClub.reputation), next.style);
  if (userFixture && !next.ownershipCareer) recordClubStyleResult(userClub, next.style, outcome);
  if (userFixture && !next.ownershipCareer && outcome === "win") {
    userClub.boardTrust = Math.min(100, userClub.boardTrust + 3);
    userClub.supporterConfidence = Math.min(100, userClub.supporterConfidence + 4);
    next.managerReputation = Math.min(100, next.managerReputation + 2);
    next.winlessRun = 0;
  } else if (userFixture && !next.ownershipCareer && outcome === "draw") {
    userClub.boardTrust = Math.min(100, userClub.boardTrust + 1);
    userClub.supporterConfidence = Math.min(100, userClub.supporterConfidence + 1);
    next.winlessRun = (next.winlessRun ?? 0) + 1;
  } else if (userFixture && !next.ownershipCareer) {
    userClub.boardTrust = Math.max(0, userClub.boardTrust - 4);
    const dna = userClub.dna ?? createClubDNA(userClub.id, userClub.name, userClub.reputation);
    const supporterBacklash = matchdayStyleFit < 45 && supporterStyleAffinity(dna, next.style) < 50
      ? dna.identityStrength >= 80 ? 2 : 1
      : 0;
    const supporterShield = getResponsibilityEffects(next).supporterConfidenceShield;
    userClub.supporterConfidence = Math.max(0, userClub.supporterConfidence - 3 - supporterBacklash + supporterShield);
    next.managerReputation = Math.max(0, next.managerReputation - 1);
    next.winlessRun = (next.winlessRun ?? 0) + 1;
  }
  if (userFixture && !next.ownershipCareer) {
    const leaders = getLeadershipDynamics(next);
    const captainSupport = (leaders.captain?.managerRapport ?? 58) >= 68 ? 1 : 0;
    const resultTension = outcome === "win" ? -3 - captainSupport : outcome === "draw" ? 1 : 4 + (leaders.captain?.personality === "Fiery" ? 2 : 0) + Math.min(4, Math.floor((next.winlessRun ?? 0) / 3));
    userClub.dressingRoomTension = Math.max(0, Math.min(100, (userClub.dressingRoomTension ?? 12) + resultTension));
    if (userClub.dressingRoomTension >= 48) notes.push("Frustration is spreading through the dressing room; a strong response is needed to restore unity.");
    else if (leaders.matchImpact >= 0.65) notes.push("The captain's leadership and strong player connections helped the starting XI play as a unit.");
    updateManagerPromisesAfterMatch(next, outcome, userStartingXI);
  }

  const userHome = Boolean(userFixture && userFixture.homeClubId === next.clubId);
  const gateEstimate = estimateMatchdayGate(userClub);
  const gate = userHome ? gateEstimate.gate : 0;
  const activeLoans = getActivePlayerLoans(next, next.clubId);
  const incomingLoanIds = new Set(activeLoans.filter((loan) => loan.loanClubId === next.clubId).map((loan) => loan.playerId));
  const playerWages = next.players.filter((player) => player.clubId === next.clubId && !incomingLoanIds.has(player.id)).reduce((sum, player) => sum + player.wage, 0);
  const loanWages = activeLoans.reduce((sum, loan) => {
    const loanPlayer = next.players.find((player) => player.id === loan.playerId);
    if (!loanPlayer) return sum;
    const contribution = loan.wageContributionPercent / 100;
    return sum + loanPlayer.wage * (loan.loanClubId === next.clubId ? contribution : 1 - contribution);
  }, 0);
  const staffWages = weeklyManagementPayroll(next, userClub);
  const wages = playerWages + loanWages + staffWages;
  const contractedAnnual = userClub.sponsorContracts!.reduce((sum, contract) => sum + contract.annual, 0);
  const sponsor = Math.round((contractedAnnual || userClub.sponsorAnnual) / getCurrentLeague(next).rounds);
  const commercialIncome = userHome ? estimateStadiumCommercialIncome(userClub.stadium, userClub.reputation) : 0;
  const groundsUpkeep = userHome ? Math.round((userClub.stadium.groundskeepingLevel! * 1600 + userClub.stadium.securityLevel! * 1200 + userClub.stadium.transportHubLevel! * 900 + userClub.stadium.carParkLevel! * 700 + userClub.stadium.pitchQuality * 700) * (userClub.stadium.underfloorHeating ? 1.18 : 1)) : 0;
  const repayment = Math.min(userClub.debt, Math.round(userClub.debt / 80));
  const net = gate + sponsor + commercialIncome - wages - repayment - groundsUpkeep;
  userClub.debt -= repayment;
  userClub.balance += net;
  userClub.transferBudget = Math.max(0, userClub.transferBudget + Math.round(net * 0.15));
  const worldDate = fixtures[0]?.date ?? "01 Jul 2026";
  next.finance.unshift({ date: dateLabel(userFixture?.date ?? worldDate), label: userFixture ? `${userHome ? "Gate, commercial & sponsor" : "Away matchday"} · wages · upkeep` : "World week · sponsorship · wages · upkeep", amount: net });
  if (userHome) {
    userClub.stadium.pitchCondition = Math.max(35, (userClub.stadium.pitchCondition ?? 82) - (userClub.stadium.underfloorHeating ? 1 : 2) + Math.floor(userClub.stadium.groundskeepingLevel! / 2));
    if (userClub.stadium.pitchCondition < 55) notes.push("The grounds team reports a tired pitch. Relaying or raising the maintenance level will help.");
  }
  const responsibilityEffects = getResponsibilityEffects(next);
  const userClubStandards = getClubProfessionalStandards(next, userClub.id);
  const userLocalPathways = getLocalFootballPathwayEffects(userClub, next.season);
  for (const player of next.players.filter((item) => item.clubId === next.clubId)) {
    if (userFixture) {
      const rolePractice = (userMatchParticipants.has(player.id) ? 1.15 : 0) + (player.trainingFocus === "Tactical" ? 0.6 : 0);
      if (rolePractice > 0) player.roleFamiliarity = Math.min(100, (player.roleFamiliarity ?? 55) + rolePractice);
      const instructionPlan = next.individualInstructions?.[player.id];
      if (instructionPlan && instructionPlan.instruction !== "Balanced" && rolePractice > 0) instructionPlan.familiarity = Math.min(100, instructionPlan.familiarity + rolePractice);
    }
    const retrainingPosition = positionTrainingTarget(player.trainingFocus);
    if (retrainingPosition && retrainingPosition !== player.position && player.age >= 14 && player.age < 36 && (player.injuryWeeksRemaining ?? 0) <= 0) {
      const trainingIntensity = player.positionTrainingIntensity ?? "Focused";
      const trainingEnvironment = userClubStandards.trainingMultiplier
        * (1 + Math.min(.4, (userClub.stadium.trainingCentreLevel ?? 0) * .025 + (userClub.stadium.trainingPitchesLevel ?? 0) * .02 + userClub.trainingLevel * .015))
        * (0.9 + (player.professionalism ?? professionalismForPlayer(player.id, player.personality)) / 500);
      const assessment = getPositionConversionAssessment(player, retrainingPosition, trainingIntensity, trainingEnvironment);
      const current = assessment.currentProficiency;
      const progress = (player.positionTrainingProgress?.[retrainingPosition] ?? 0) + assessment.progressPerMatchweek * positionConversionBuyIn(player, retrainingPosition, assessment);
      const gained = Math.floor(progress);
      if (gained > 0) {
        player.positionProficiency ??= {};
        player.positionProficiency[retrainingPosition] = Math.min(assessment.proficiencyCeiling, current + gained);
      }
      player.positionTrainingProgress ??= {};
      player.positionTrainingProgress[retrainingPosition] = getPlayerPositionProficiency(player, retrainingPosition) >= assessment.proficiencyCeiling ? 0 : progress - gained;
      reportPositionConversionMilestones(next, player, retrainingPosition, current, getPlayerPositionProficiency(player, retrainingPosition), assessment);
    }
    const technicalPlan = ["Technical", "Tactical", "Physical", "Finishing", "Goalkeeping", "Fundamentals"].includes(player.trainingFocus);
    const academyDirector = responsibilityAbility(next, "academyDevelopment");
    const youthCoaching = player.age < 21 ? Math.max(-0.025, Math.min(0.055, (academyDirector - 50) * 0.0015)) : 0;
    const trainingGroundBonus = Math.min(0.03, (userClub.stadium.trainingCentreLevel ?? 0) * 0.003 + (userClub.stadium.trainingPitchesLevel ?? 0) * 0.002 + userClub.trainingLevel * 0.002);
    const playerProfessionalism = player.professionalism ?? professionalismForPlayer(player.id, player.personality);
    const professionalismFactor = 0.9 + playerProfessionalism / 500;
    const trainingBoost = player.trainingFocus === "Rest" || retrainingPosition ? 0 : Math.max(0, (technicalPlan ? 0.035 : 0.012) + youthCoaching + trainingGroundBonus + responsibilityEffects.trainingBonus) * userClubStandards.trainingMultiplier * professionalismFactor;
    const trainingTargets = TRAINING_ATTRIBUTE_TARGETS[player.trainingFocus] ?? [];
    const ageTrainingFactor = player.age < 13 ? 0.65 : player.age < 18 ? 1.15 : player.age < 24 ? 1 : player.age < 29 ? 0.62 : 0;
    const facilityFactor = 1 + Math.min(0.4, (userClub.stadium.trainingCentreLevel ?? 0) * 0.025 + (userClub.stadium.trainingPitchesLevel ?? 0) * 0.02 + userClub.trainingLevel * 0.015);
    const coachingFactor = player.age < 21
      ? Math.max(0.82, Math.min(1.18, 1 + (academyDirector - 50) * 0.003))
      : Math.max(0.85, Math.min(1.18, 1 + responsibilityEffects.trainingBonus * 2));
    if (player.trainingFocus !== "Rest" && ageTrainingFactor > 0 && trainingTargets.length) {
      player.attributeGrowth ??= {};
      player.attributeTrainingProgress ??= {};
      const baseline = profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
      const localGrowth = player.age <= 15 ? userLocalPathways.earlyGrowthMultiplier : 1;
      const progressPerSession = (ATTRIBUTE_TRAINING_RATE[player.trainingFocus] ?? 0.012) * ageTrainingFactor * facilityFactor * coachingFactor * userClubStandards.trainingMultiplier * professionalismFactor * localGrowth;
      for (const key of trainingTargets) {
        if (baseline[key] >= 99) continue;
        const progress = (player.attributeTrainingProgress[key] ?? 0) + progressPerSession;
        const earned = Math.floor(progress);
        if (earned > 0) {
          const increase = Math.min(earned, 99 - baseline[key]);
          player.attributeGrowth[key] = (player.attributeGrowth[key] ?? 0) + increase;
          player.attributeTrainingProgress[key] = increase < earned ? 0 : progress - earned;
        } else player.attributeTrainingProgress[key] = progress;
      }
    }
    if (player.age < 29 && player.overall < player.potential && random() < trainingBoost) player.overall += 1;
    player.attributes = profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
    player.value = calculatePlayerMarketValue(player.overall, player.potential, player.age);
  }
  if (userFixture && !next.unemployed && !next.ownershipCareer) recordManagedPairTraining(next, userClub.id);
  if (userClub.stadium.project) {
    userClub.stadium.project.weeksLeft -= 1;
    if (userClub.stadium.project.weeksLeft <= 0) {
      const project = userClub.stadium.project;
      const updates = project.upgrades;
      Object.assign(userClub.stadium, updates);
      userClub.stadium.project = null;
      next.news.unshift({ id: `build-${Date.now()}`, date: dateLabel(userFixture?.date ?? worldDate), headline: `${project.name} complete at ${userClub.stadium.name}`, body: "Supporters get their first look around the finished ground.", type: "stadium" });
    }
  }
  if (userFixture && !next.ownershipCareer) {
    next.tacticalFamiliarity = Math.min(100, (next.tacticalFamiliarity ?? 55) + 1.4);
    const activeSystem = next.tacticalSystems?.find((system) => system.id === next.activeTacticalSystemId);
    if (activeSystem) activeSystem.tacticalFamiliarity = next.tacticalFamiliarity;
  }
  if (userFixture) next.matchPreparation = undefined;
  if (userFixture && !next.ownershipCareer) {
  const table = getTable(next, userClub.leagueId);
  const position = table.findIndex((row) => row.clubId === next.clubId) + 1;
  const expectationMultiplier = 0.86 + userClub.reputation / 250;
  const pressChange = outcome === "win" ? -8 : outcome === "draw" ? 4 : 12;
  next.pressPressure = Math.max(0, Math.min(100, (next.pressPressure ?? 12) + pressChange * expectationMultiplier));
  const signals = getBoardPressureSignals(next);
  const resultPressure = (outcome === "win" ? -7.5 : outcome === "draw" ? 2 : 8.5) * expectationMultiplier;
  const supportingPressure = signals.form + signals.press * 0.62 + signals.supporters * 0.65 + signals.players * 0.7 + signals.dressingRoom * 0.55 + signals.board * 0.55 + signals.expectations * 0.8;
  next.pressure = Math.max(0, Math.min(100, (next.pressure ?? 18) + resultPressure + supportingPressure));
  if (signals.players >= 3) notes.push("Senior players' rapport with the manager is low, reducing the team's belief and increasing board concern.");
  if (outcome !== "win" && (next.pressPressure ?? 0) >= 54) {
      next.news.unshift({ id: `press-${Date.now()}`, date: dateLabel(userFixture.date), headline: `Results bring sharper scrutiny at ${userClub.name}`, body: "Supporters and local reporters are asking whether the current plan can deliver the club's season target.", type: "press", urgent: (next.pressPressure ?? 0) >= 70 });
  }
  const opponent = getClub(next, userFixture.homeClubId === next.clubId ? userFixture.awayClubId : userFixture.homeClubId);
  const score = `${userGoals}–${opponentGoals}`;
  const headline = `${userClub.name} ${userGoals > opponentGoals ? "back among the winners" : userGoals === opponentGoals ? "share the points" : "suffer a setback"}`;
  next.lastReport = { fixtureId: userFixture.id, result: score, headline, notes };
  next.news.unshift({ id: `match-${Date.now()}`, date: dateLabel(userFixture.date), headline, body: `${userGoals > opponentGoals ? "Victory lifts" : userGoals === opponentGoals ? "The draw leaves" : "The defeat leaves"} the club ${position === 1 ? "top of the table" : `in ${position}${position === 2 ? "nd" : position === 3 ? "rd" : "th"} place`}.`, type: "match" });
  next.news = next.news.slice(0, 28);
  if ((next.pressure ?? 0) >= privateBoardTolerance(userClub)) {
    next.unemployed = true;
    endManagerCareerAppointment(next, "Dismissed", next.round);
    next.managerContract = null;
    next.news.unshift({ id: `sacked-${Date.now()}`, date: dateLabel(userFixture.date), headline: `${next.manager} leaves ${userClub.name}`, body: "After reviewing the club's results, media scrutiny, supporter confidence and dressing-room mood, the board has ended the manager's tenure.", type: "club", urgent: true });
  }
  } else if (userFixture && next.ownershipCareer) {
    const table = getTable(next, userClub.leagueId);
    const position = table.findIndex((row) => row.clubId === next.clubId) + 1;
    const opponent = getClub(next, userFixture.homeClubId === next.clubId ? userFixture.awayClubId : userFixture.homeClubId);
    const resultLabel = outcome === "win" ? "win" : outcome === "draw" ? "draw" : "defeat";
    const headline = `${userClub.name} ${outcome === "win" ? "claim a win" : outcome === "draw" ? "share the points" : "suffer a defeat"}`;
    const manager = userClub.staff?.find((person) => person.role === "First-Team Manager")?.name ?? "the caretaker staff";
    const reportNotes = [`${manager} led the first team against ${opponent.name}.`, `${userClub.name} are ${position === 1 ? "top of the table" : `${position}${position === 2 ? "nd" : position === 3 ? "rd" : "th"} in the league`}.`, ...notes];
    next.lastReport = { fixtureId: userFixture.id, result: `${userGoals}–${opponentGoals}`, headline, notes: reportNotes };
    next.news.unshift({ id: `owner-match-${next.season}-${next.round}-${userFixture.id}`, date: dateLabel(userFixture.date), headline, body: `${manager} managed the match. The club ${resultLabel === "defeat" ? "lost" : resultLabel === "draw" ? "drew" : "won"} ${userGoals}–${opponentGoals} and sit ${position === 1 ? "top" : `in ${position}${position === 2 ? "nd" : position === 3 ? "rd" : "th"} place`}.`, type: "match", source: "Club report", reliability: 100, relatedClubIds: [userClub.id, opponent.id] });
    next.news = next.news.slice(0, 28);
  } else {
    next.lastReport = null;
  }
  } else {
    const fixturesByClub = new Map<string, Fixture[]>();
    for (const fixture of fixtures) {
      for (const clubId of [fixture.homeClubId, fixture.awayClubId]) {
        const clubFixtures = fixturesByClub.get(clubId) ?? [];
        clubFixtures.push(fixture);
        fixturesByClub.set(clubId, clubFixtures);
      }
    }
    for (const [clubId, clubFixtures] of fixturesByClub) {
      const club = getClub(next, clubId);
      const homeFixture = clubFixtures.find((fixture) => fixture.homeClubId === clubId);
      const loans = getActivePlayerLoans(next, clubId);
      const loanPlayerIds = new Set(loans.filter((loan) => loan.loanClubId === clubId).map((loan) => loan.playerId));
      const playerWages = playersByClub.get(clubId)?.filter((player) => !loanPlayerIds.has(player.id)).reduce((sum, player) => sum + player.wage, 0) ?? 0;
      const loanWages = loans.reduce((sum, loan) => {
        const player = playersById.get(loan.playerId);
        if (!player) return sum;
        return sum + player.wage * (loan.loanClubId === clubId ? loan.wageContributionPercent : 100 - loan.wageContributionPercent) / 100;
      }, 0);
      const sponsorAnnual = (club.sponsorContracts ?? []).reduce((sum, contract) => sum + contract.annual, 0) || club.sponsorAnnual;
      const sponsorIncome = Math.round(sponsorAnnual / leagueDefinition(club.leagueId).rounds);
      const gateIncome = homeFixture ? estimateMatchdayGate(club).gate : 0;
      const commercialIncome = homeFixture ? estimateStadiumCommercialIncome(club.stadium, club.reputation) : 0;
      const groundsUpkeep = homeFixture ? Math.round(((club.stadium.groundskeepingLevel ?? 1) * 1600 + (club.stadium.securityLevel ?? 1) * 1200 + (club.stadium.transportHubLevel ?? 0) * 900 + (club.stadium.carParkLevel ?? 0) * 700 + club.stadium.pitchQuality * 700) * (club.stadium.underfloorHeating ? 1.18 : 1)) : 0;
      const repayment = Math.min(club.debt, Math.round(club.debt / 80));
      const net = gateIncome + sponsorIncome + commercialIncome - playerWages - loanWages - weeklyManagementPayroll(next, club) - repayment - groundsUpkeep;
      club.debt -= repayment;
      club.balance += net;
      club.transferBudget = Math.max(0, club.transferBudget + Math.round(net * 0.15));
      if (homeFixture) club.stadium.pitchCondition = Math.max(35, (club.stadium.pitchCondition ?? 82) - (club.stadium.underfloorHeating ? 1 : 2) + Math.floor((club.stadium.groundskeepingLevel ?? 1) / 2));
    }
    next.lastReport = null;
  }
  if (managedClubId) refreshClubBoardAgenda(next);
  for (const player of injuriesAtRoundStart) {
    if ((player.injuryWeeksRemaining ?? 0) <= 0) continue;
    player.injuryWeeksRemaining = Math.max(0, player.injuryWeeksRemaining! - 1);
    if (player.injuryWeeksRemaining === 0) player.injury = null;
  }
  const standardsByPlayedClub = new Map([...clubsThatPlayed].map((clubId) => [clubId, getClubProfessionalStandards(next, clubId, playersByClub)]));
  for (const player of matchdayPlayers) {
    const clubId = player.clubId;
    if (!clubId) continue;
    const standards = standardsByPlayedClub.get(clubId)!;
    const professionalRecovery = Math.round(((player.professionalism ?? professionalismForPlayer(player.id, player.personality)) - 60) / 25);
    const conversionLoad = positionTrainingTarget(player.trainingFocus)
      ? player.positionTrainingIntensity === "Intensive" ? -3 : player.positionTrainingIntensity === "Steady" ? 2 : 0
      : 0;
    const recovery = Math.max(5, (player.injuryWeeksRemaining ?? 0) > 0 ? 10 : player.trainingFocus === "Rest" ? 24 : 16) + standards.recoveryAdjustment + professionalRecovery + conversionLoad;
    player.condition = Math.min(100, (player.condition ?? 100) + recovery);
  }
  for (const player of suspensionsAtRoundStart) {
    const servedClubId = player.clubId;
    if (!servedClubId || !clubsThatPlayed.has(servedClubId) || (player.suspensionMatchesRemaining ?? 0) <= 0) continue;
    player.suspensionMatchesRemaining = Math.max(0, player.suspensionMatchesRemaining! - 1);
    if (player.suspensionMatchesRemaining === 0 && servedClubId === next.clubId) next.news.unshift({ id: `suspension-served-${next.season}-${next.round}-${player.id}`, date: dateLabel(fixtures.find((fixture) => fixture.homeClubId === servedClubId || fixture.awayClubId === servedClubId)?.date ?? getCalendarDate(next)), headline: `${player.name} returns from suspension`, body: `${player.name} has served the suspension and is available for selection again.`, type: "match" });
  }
  if (!cupMatchday && next.round === 23) simulateAIWinterTransferWindow(next);
  next.calendarDate = userFixture?.date ?? fixtures[0]?.date ?? next.calendarDate;
  maybeGenerateIncomingTransferBid(next, next.calendarDate, simulationSeed);
  if (domesticCupMatchday && cupRound !== undefined) {
    const playedCupFixtures = fixtures.filter((fixture) => fixture.played);
    if (playedCupFixtures.length && !next.news.some((item) => item.id === `cup-round-${next.season}-${cupRound}`)) {
      const shootouts = playedCupFixtures.filter((fixture) => fixture.homePenalties !== undefined).length;
      const notable = [...playedCupFixtures].sort((first, second) => Math.abs((second.homeGoals ?? 0) - (second.awayGoals ?? 0)) - Math.abs((first.homeGoals ?? 0) - (first.awayGoals ?? 0)))[0];
      next.news.unshift({
        id: `cup-round-${next.season}-${cupRound}`,
        date: dateLabel(fixtures[0]?.date ?? next.calendarDate ?? getCalendarDate(next)),
        headline: `${next.domesticCup?.name ?? "National cup"} round ${cupRound} is complete`,
        body: `${playedCupFixtures.length} ties are decided${shootouts ? `, including ${shootouts} penalty shoot-out${shootouts === 1 ? "" : "s"}` : ""}.${notable ? ` The widest margin was ${getClub(next, notable.homeGoals! > notable.awayGoals! ? notable.homeClubId : notable.awayClubId).name}'s ${Math.abs((notable.homeGoals ?? 0) - (notable.awayGoals ?? 0))}-goal win.` : ""}`,
        type: "match",
        source: next.domesticCup?.name,
        reliability: 100,
        relatedClubIds: notable ? [notable.homeClubId, notable.awayClubId] : undefined,
      });
    }
    advanceDomesticCupRound(next, cupRound);
  } else if (continentalCupMatchday && cupRound !== undefined) {
    const playedContinentalFixtures = fixtures.filter((fixture) => fixture.played);
    const competitionName = fixtures.find((fixture) => fixture.competition === "continental-cup")?.competitionName ?? "Continental cup";
    if (playedContinentalFixtures.length && !next.news.some((item) => item.id === `continental-round-${next.season}-${competitionName}-${cupRound}`)) {
      const shootouts = playedContinentalFixtures.filter((fixture) => fixture.homePenalties !== undefined).length;
      next.news.unshift({
        id: `continental-round-${next.season}-${competitionName}-${cupRound}`,
        date: dateLabel(fixtures[0]?.date ?? next.calendarDate ?? getCalendarDate(next)),
        headline: `${competitionName} · ${CONTINENTAL_STAGE_NAMES[Math.max(0, cupRound - 1)]} results`,
        body: `${playedContinentalFixtures.length} ties in the ${competitionName} were completed${shootouts ? `, with ${shootouts} decided by penalties` : ""}. Winners advance to the next stage.`,
        type: "match",
        source: competitionName,
        reliability: 100,
      });
    }
    advanceContinentalRound(next, cupRound);
  } else next.round += 1;
  settleDuePlayerLoans(next);
  next.activeMatch = null;
  addManagedParentLoanReports(next);
  return next;
}

export function finishManagedMatch(career: Career) {
  const live = career.activeMatch;
  if (!live || !isManagedMatchComplete(live)) return career;
  return playMatchday(career, live.seed, live.plan, live);
}

function playoffWinner(career: Career, leagueId: LeagueId, table: ReturnType<typeof getTable>, places: number[]) {
  const candidates = table.filter((_, index) => places.includes(index + 1));
  return candidates.sort((first, second) => {
    const rating = (clubId: string, row: (typeof candidates)[number]) => {
      const club = getClub(career, clubId);
      const goalDifference = row.goalsFor - row.goalsAgainst;
      const seasonTieBreak = stableSeed(`${career.season}:${leagueId}:${clubId}`) % 100 / 100;
      return row.points + club.reputation * 0.4 + goalDifference * 0.08 + seasonTieBreak * 3;
    };
    return rating(second.clubId, second) - rating(first.clubId, first);
  })[0]?.clubId;
}

function makeRegionalEntrant(career: Career, leagueId: "national-north" | "national-south", season: number, index: number, regionalPool = false): { club: Club; players: Player[] } {
  const north = leagueId === "national-north";
  const regionalLeagueId = north ? "regional-north" : "regional-south";
  const entrantIndex = index + (regionalPool ? 4 : 0);
  const bases = north
    ? ["Mossfield", "Caldershaw", "Ashbank", "Rookfell", "Brackenby", "Fellbridge", "Kirkstead", "Greyhaven", "Linton Cross", "Burnethorpe", "Hartsfell", "Staveley Reach", "Keldmouth", "Wrenborough", "Whitwell", "Alder Beck"]
    : ["Fernleigh", "Cranmere", "Averton", "Hazelwick", "Elmstead", "Southmere", "Bellport", "Gorsefield", "Duncombe", "Roselands", "Port Amber", "Willow Cross", "Marlin Quay", "Havenstow", "Mallow Down", "Briarby"];
  const baseCity = bases[(season * 3 + entrantIndex) % bases.length];
  const city = season > 1 ? `${baseCity} ${["Ridge", "Cross", "Quay", "Down", "Gate", "Reach"][((season - 2) * 5 + entrantIndex) % 6]}` : baseCity;
  const id = `${regionalPool ? "regional-pool" : "feeder"}-${north ? "n" : "s"}-${season}-${index + 1}`;
  const suffix = ["Athletic", "Town", "Rovers", "United", "City", "Albion", "Borough", "Wanderers", "County", "Harbour", "Rangers", "Vale", "Railway", "Phoenix"][((season + entrantIndex) * 3) % 14];
  const name = `${city} ${suffix}`;
  const template = career.clubs.find((club) => club.leagueId === leagueId)!;
  const colors = [["#486b52", "#e9e0c6"], ["#9b483b", "#e7cb75"], ["#365f83", "#efe9dd"], ["#6c5682", "#ddd19f"]][(season + index) % 4] as [string, string];
  const region = north ? ["North West", "Yorkshire", "North East", "North Midlands"][index % 4] : ["South East", "South Coast", "London", "South West"][index % 4];
  const sponsor = `${city} Community Trust`;
  const staffStart = BASE_CLUB_STAFF_COUNT + Math.max(0, season - 2) * 96 + (north ? 0 : 48) + entrantIndex * 12;
  const personnel = createClubPersonnel(id, name, staffStart);
  const club: Club = {
    ...structuredClone(template),
    id,
    shortName: readableClubShortName(name, city),
    name,
    city,
    leagueId: regionalPool ? regionalLeagueId : leagueId,
    region,
    country: "England",
    colors,
    reputation: 22 + (index % 3),
    targetPosition: 17,
    foundedYear: 1890 + ((season * 9 + index * 13) % 100),
    nickname: north ? "the Pitmen" : "the Orchardmen",
    bio: `${name} represent ${city} and the surrounding communities. Founded in ${1890 + ((season * 9 + entrantIndex * 13) % 100)}, the club ${regionalPool ? "enter the regional pyramid after years of volunteer-led football" : "earned promotion through the regional pyramid"}. Local partner ${sponsor} now helps them take the next step in ${region}.`,
    rivals: [],
    history: [{ year: 1890 + ((season * 9 + entrantIndex * 13) % 100), title: "Club founded", detail: `${name} are established to represent ${city}.` }, { year: 2026 + season, title: regionalPool ? "Regional league entry" : "A regional breakthrough", detail: regionalPool ? `${name} join the regional pyramid and begin their first full league campaign.` : `${name} win promotion from the regional leagues and join the National League pyramid.` }],
    balance: 490_000,
    transferBudget: 125_000,
    wageBudget: 32_000,
    debt: 0,
    boardTrust: 66,
    supporterConfidence: 66,
    sponsor,
    sponsorAnnual: 105_000,
    sponsorOffer: null,
    sponsorContracts: [{ id: `feeder-sponsor-${id}`, company: sponsor, slot: "shirt", annual: 105_000, yearsRemaining: 1, signedSeason: season }],
    sponsorOffers: [],
    academyLevel: 1,
    trainingLevel: 1,
    scoutLevel: 1,
    aiTactics: createAIClubTactics(id, 22),
    ownerWealth: 0,
    staff: personnel.staff,
    board: personnel.board,
    badge: createClubBadge(id, colors, 1890 + ((season * 9 + entrantIndex * 13) % 100)),
    stadium: {
      ...structuredClone(template.stadium), name: `${city} Park`, capacity: 5_100 + entrantIndex * 55, tiers: 1, standing: true, roof: "Open sky", corners: false, seats: false, boxes: 2, floodlights: 2, pitchQuality: 2, drainage: 45,
      standTiers: { north: 1, east: 1, south: 1, west: 1 }, cornerStands: { northWest: false, northEast: false, southWest: false, southEast: false }, siteSetting: getStadiumSiteSetting(id, city, "England"), acquiredLand: [], project: null,
    },
  };
  const positions: Position[] = ["GK", "GK", "DEF", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "MID", "FWD", "FWD", "FWD", "FWD", "FWD", "MID"];
  const random = randomFrom(stableSeed(id));
  const players = positions.map((position, playerIndex) => createPlayer(`${id}-${String(playerIndex + 1).padStart(2, "0")}`, id, position, 30, random, "England", 0.98));
  return { club, players };
}

function applyEnglishPromotionsAndRelegations(career: Career) {
  const formerLeagues = new Map(career.clubs.map((club) => [club.id, club.leagueId]));
  const tables = new Map<LeagueId, ReturnType<typeof getTable>>();
  for (const league of ENGLISH_LEAGUES) tables.set(league.id, getTable(career, league.id));
  const idsAt = (leagueId: LeagueId, places: number[]) => places.map((place) => tables.get(leagueId)?.[place - 1]?.clubId).filter((id): id is string => Boolean(id));
  const playOff = (leagueId: LeagueId, places: number[]) => {
    const winner = playoffWinner(career, leagueId, tables.get(leagueId) ?? [], places);
    return winner ? [winner] : [];
  };
  const promoted = new Map<LeagueId, string[]>([
    ["premier", [...idsAt("championship", [1, 2]), ...playOff("championship", [3, 4, 5, 6, 7, 8])]],
    ["championship", [...idsAt("league-one", [1, 2]), ...playOff("league-one", [3, 4, 5, 6])]],
    ["league-one", [...idsAt("league-two", [1, 2, 3]), ...playOff("league-two", [4, 5, 6, 7])]],
    ["league-two", [...idsAt("national", [1]), ...playOff("national", [2, 3, 4, 5, 6, 7])]],
    ["national", [...idsAt("national-north", [1]), ...playOff("national-north", [2, 3, 4, 5, 6, 7]), ...idsAt("national-south", [1]), ...playOff("national-south", [2, 3, 4, 5, 6, 7])]],
    ["national-north", []],
    ["national-south", []],
  ]);
  const relegated = new Map<LeagueId, string[]>([
    ["premier", idsAt("premier", [18, 19, 20])],
    ["championship", idsAt("championship", [22, 23, 24])],
    ["league-one", idsAt("league-one", [21, 22, 23, 24])],
    ["league-two", idsAt("league-two", [23, 24])],
    ["national", idsAt("national", [21, 22, 23, 24])],
    ["national-north", idsAt("national-north", [21, 22, 23, 24])],
    ["national-south", idsAt("national-south", [21, 22, 23, 24])],
  ]);

  for (const [leagueId, ids] of promoted) {
    for (const clubId of ids) getClub(career, clubId).leagueId = leagueId;
  }
  for (const [leagueIndex, league] of ENGLISH_LEAGUES.entries()) {
    if (leagueIndex < 4) {
      const down = relegated.get(league.id) ?? [];
      for (const clubId of down) getClub(career, clubId).leagueId = ENGLISH_LEAGUES[leagueIndex + 1].id;
    }
  }

  const nationalRelegated = relegated.get("national") ?? [];
  const geographicallyNorth = nationalRelegated.map((id) => getClub(career, id)).filter((club) => /north|york|midland/i.test(club.region)).map((club) => club.id);
  const northbound = [...geographicallyNorth.slice(0, 2), ...nationalRelegated.filter((id) => !geographicallyNorth.includes(id)).slice(0, Math.max(0, 2 - geographicallyNorth.length))];
  const southbound = nationalRelegated.filter((id) => !northbound.includes(id)).slice(0, 2);
  for (const clubId of northbound) getClub(career, clubId).leagueId = "national-north";
  for (const clubId of southbound) getClub(career, clubId).leagueId = "national-south";

  const replacementIds: string[] = [];
  const feederPromoted = new Map<LeagueId, string[]>();
  for (const leagueId of ["national-north", "national-south"] as const) {
    const regionalLeagueId = leagueId === "national-north" ? "regional-north" : "regional-south";
    for (const clubId of relegated.get(leagueId) ?? []) getClub(career, clubId).leagueId = regionalLeagueId;

    // Promote on the feeder table and replenish its 24-team regional field
    // after the four best clubs move up and the sixth-tier sides drop down.
    const regionalTablePosition = new Map(getTable(career, regionalLeagueId).map((row, index) => [row.clubId, index]));
    const regionalCandidates = career.clubs
      .filter((club) => formerLeagues.get(club.id) === regionalLeagueId && club.leagueId === regionalLeagueId)
      .map((club) => {
        const seniors = career.players.filter((player) => player.clubId === club.id && player.age >= 18 && !player.retired);
        const squadStrength = seniors.length ? seniors.reduce((total, player) => total + player.overall, 0) / seniors.length : 0;
        return { club, score: club.reputation * 2 + squadStrength, tablePosition: regionalTablePosition.get(club.id) ?? Number.MAX_SAFE_INTEGER };
      })
      .sort((first, second) => first.tablePosition - second.tablePosition || second.score - first.score || first.club.name.localeCompare(second.club.name) || first.club.id.localeCompare(second.club.id));
    const promotedFromRegion = regionalCandidates.slice(0, 4).map(({ club }) => club.id);
    for (const clubId of promotedFromRegion) getClub(career, clubId).leagueId = leagueId;

    const vacancies = Math.max(0, 4 - promotedFromRegion.length);
    const promotedOrReplaced = [...promotedFromRegion];
    for (let index = 0; index < vacancies; index += 1) {
      const entrant = makeRegionalEntrant(career, leagueId, career.season + 1, promotedFromRegion.length + index);
      career.clubs.push(entrant.club);
      career.players.push(...entrant.players);
      for (const person of [...(entrant.club.staff ?? []), ...(entrant.club.board ?? [])]) career.staffChanges![person.id] = entrant.club.id;
      replacementIds.push(entrant.club.name);
      promotedOrReplaced.push(entrant.club.id);
    }
    const currentFeederSize = career.clubs.filter((club) => club.leagueId === regionalLeagueId).length;
    const feederVacancies = Math.max(0, leagueDefinition(regionalLeagueId).clubs - currentFeederSize);
    for (let index = 0; index < feederVacancies; index += 1) {
      const entrant = makeRegionalEntrant(career, leagueId, career.season + 1, index, true);
      career.clubs.push(entrant.club);
      career.players.push(...entrant.players);
      for (const person of [...(entrant.club.staff ?? []), ...(entrant.club.board ?? [])]) career.staffChanges![person.id] = entrant.club.id;
      replacementIds.push(entrant.club.name);
    }
    feederPromoted.set(leagueId, promotedOrReplaced);
  }
  for (const club of career.clubs) {
    const oldLeagueId = formerLeagues.get(club.id);
    if (!oldLeagueId || oldLeagueId === club.leagueId) continue;
    const oldLeague = oldLeagueId.startsWith("regional-") ? "Regional Step 3" : leagueDefinition(oldLeagueId).name;
    const newLeague = club.leagueId.startsWith("regional-") ? "Regional Step 3" : leagueDefinition(club.leagueId).name;
    const oldTier = oldLeagueId.startsWith("regional-") ? 7 : leagueDefinition(oldLeagueId).tier;
    const newTier = club.leagueId.startsWith("regional-") ? 7 : leagueDefinition(club.leagueId).tier;
    const promotedUp = newTier < oldTier;
    const year = 2026 + career.season - 1;
    club.history ??= [];
    club.history.push({ year, title: promotedUp ? "Promotion won" : "Relegation confirmed", detail: `${club.name} move from the ${oldLeague} to the ${newLeague} for the ${year + 1}–${String(year + 2).slice(-2)} season.` });
  }
  return { promoted, relegated, replacementIds, feederPromoted };
}

function applyWorldPromotionsAndRelegations(career: Career) {
  const country = getClub(career).country;
  if (!country || country === "England") return null;
  const top = WORLD_LEAGUES.find((league) => league.country === country && league.tier === 1);
  const second = WORLD_LEAGUES.find((league) => league.country === country && league.tier === 2);
  if (!top || !second) return null;
  const topTeams = career.clubs.filter((club) => club.leagueId === top.id);
  const secondTeams = career.clubs.filter((club) => club.leagueId === second.id);
  if (topTeams.length !== top.clubs || secondTeams.length !== second.clubs) return null;

  const promotedIds = getTable(career, second.id).slice(0, second.promotionPlaces).map((row) => row.clubId);
  const relegatedIds = getTable(career, top.id).slice(-top.relegationPlaces).map((row) => row.clubId);
  for (const id of promotedIds) getClub(career, id).leagueId = top.id;
  for (const id of relegatedIds) getClub(career, id).leagueId = second.id;

  const year = 2026 + career.season - 1;
  for (const id of [...promotedIds, ...relegatedIds]) {
    const club = getClub(career, id);
    club.history ??= [];
    const promoted = promotedIds.includes(id);
    club.history.push({
      year,
      title: promoted ? "Promotion won" : "Relegation confirmed",
      detail: promoted
        ? `${club.name} finish in a promotion place in the ${second.name} and move to the ${top.name} for ${year + 1}–${String(year + 2).slice(-2)}.`
        : `${club.name} finish in a relegation place in the ${top.name} and move to the ${second.name} for ${year + 1}–${String(year + 2).slice(-2)}.`,
    });
  }
  return { country, promotedIds, relegatedIds };
}

const PREMIER_LEAGUE_ELITE_SPEND = 2_000_000_000;
const PREMIER_LEAGUE_ELITE_WEIGHTS = [1.16, 1.1, 1.05, 1, 0.94, 0.88];

function premierLeagueTopSix(career: Career) {
  return career.clubs.filter((club) => club.leagueId === "premier")
    .sort((first, second) => second.reputation - first.reputation || first.id.localeCompare(second.id))
    .slice(0, 6);
}

function fundPremierLeagueOwners(career: Career) {
  const topSix = premierLeagueTopSix(career);
  const weightTotal = PREMIER_LEAGUE_ELITE_WEIGHTS.reduce((sum, weight) => sum + weight, 0);
  const allocations = new Map<string, number>();
  topSix.forEach((club, index) => {
    const allocation = Math.round(PREMIER_LEAGUE_ELITE_SPEND * PREMIER_LEAGUE_ELITE_WEIGHTS[index] / weightTotal);
    allocations.set(club.id, allocation);
    club.ownerWealth = Math.max(club.ownerWealth ?? 0, [18, 15, 12, 9, 7, 5][index] * 1_000_000_000);
    club.balance += allocation;
    club.transferBudget += allocation;
    if (isManagedClub(career, club.id)) {
      career.finance.unshift({ date: "01 Jul", label: "Premier League ownership transfer fund", amount: allocation });
    }
  });
  for (const club of career.clubs.filter((item) => item.leagueId === "premier" && !allocations.has(item.id))) {
    const investment = 22_000_000 + Math.round(club.reputation * 240_000);
    club.ownerWealth = Math.max(club.ownerWealth ?? 0, 1_000_000_000);
    club.balance += investment;
    club.transferBudget += investment;
  }
  return allocations;
}

function weakestSeniorPosition(career: Career, club: Club) {
  const slots: Record<Position, number> = { GK: 1, DEF: 4, MID: 4, FWD: 2 };
  const senior = career.players.filter((player) => player.clubId === club.id && player.age >= 18 && (player.injuryWeeksRemaining ?? 0) === 0);
  return (Object.keys(slots) as Position[]).sort((first, second) => {
    const strength = (position: Position) => {
      const players = senior.filter((player) => player.position === position).sort((a, b) => b.overall - a.overall).slice(0, slots[position]);
      return players.reduce((sum, player) => sum + player.overall, 0) / slots[position];
    };
    return strength(first) - strength(second);
  })[0];
}

function eliteTransferFee(player: { value: number }, remainingBudget: number, slotsLeft: number) {
  const marketPrice = Math.round(player.value * 30 / 1_000_000) * 1_000_000;
  const reserveForLater = Math.max(0, slotsLeft - 1) * 42_000_000;
  return Math.min(marketPrice, Math.max(0, remainingBudget - reserveForLater));
}

function winterTransferFee(player: { value: number }, tier: number) {
  const multipliers = [12, 4.5, 2.5, 1.5, 0.75, 0.55, 0.4];
  return Math.round(player.value * (multipliers[Math.max(1, Math.min(7, tier)) - 1] ?? 0.4) / 1_000) * 1_000;
}

function findWorldRecruitmentTarget(
  career: Career,
  club: Club,
  random: () => number,
  usedPlayerIds: Set<string>,
  preferredPosition: Position,
  minimumOverall: number,
  maximumOverall: number,
  maximumFee: number,
  price: (player: NonNullable<ReturnType<typeof getWorldPlayerDetails>>) => number,
) {
  const existingIds = new Set(career.players.map((player) => player.id));
  const options: { player: NonNullable<ReturnType<typeof getWorldPlayerDetails>>; fee: number; score: number }[] = [];
  for (let attempt = 0; attempt < 220; attempt += 1) {
    const worldIndex = Math.floor(random() * WORLD_FIRST_TEAM_COUNT);
    const candidate = getWorldPlayerDetails(`world-${String(worldIndex + 1).padStart(5, "0")}`);
    if (!candidate || candidate.age < 18 || candidate.age > 31 || candidate.overall < minimumOverall || candidate.overall > maximumOverall) continue;
    if (!candidate.clubId || candidate.clubId === club.id || (isManagedClub(career, candidate.clubId) && candidate.clubId === career.clubId) || existingIds.has(candidate.id) || usedPlayerIds.has(candidate.id)) continue;
    const fee = price(candidate);
    if (fee <= 0 || fee > maximumFee) continue;
    const seller = career.clubs.find((item) => item.id === candidate.clubId);
    if (seller && isManagedClub(career, seller.id)) continue;
    const positionFit = candidate.position === preferredPosition ? 1 : 0;
    const targetOverall = minimumOverall + Math.min(5, Math.round((maximumOverall - minimumOverall) * 0.45));
    const ratingFit = Math.abs(candidate.overall - targetOverall);
    const score = positionFit * 18 - ratingFit * 2.3 - Math.max(0, candidate.age - 26) * 0.45 + random() * 1.2;
    options.push({ player: candidate, fee, score });
  }
  options.sort((first, second) => second.score - first.score || first.fee - second.fee || first.player.id.localeCompare(second.player.id));
  return options[0] ?? null;
}

function completeAITransfer(career: Career, club: Club, source: NonNullable<ReturnType<typeof getWorldPlayerDetails>>, fee: number, date: string) {
  const player = worldPlayerToPlayer(source);
  const seller = source.clubId ? career.clubs.find((item) => item.id === source.clubId) : null;
  const fromClubId = seller?.id ?? source.clubId;
  const fromClubName = seller?.name ?? source.clubName;
  if (seller) {
    seller.balance += fee;
    seller.transferBudget += Math.round(fee * 0.1);
  }
  club.balance -= fee;
  club.transferBudget = Math.max(0, club.transferBudget - fee);
  player.clubHistory ??= [];
  player.clubHistory.forEach((record) => { if (record.toSeason === null) record.toSeason = Math.max(1, career.season - 1); });
  player.clubId = club.id;
  player.contractYears = 4;
  player.contractRole = player.overall >= 78 ? "Star" : "Important";
  player.wage = Math.max(player.wage, Math.round((player.overall * 1_350 + (player.overall >= 78 ? 12_000 : 4_000)) / 1_000) * 1_000);
  player.value = fee;
  player.morale = Math.min(90, Math.max(70, player.morale));
  player.managerRapport = 70;
  player.squadLevel = "First team";
  player.clubHistory.push({ clubId: club.id, clubName: club.name, country: club.country, fromSeason: career.season, toSeason: null, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  career.players.push(player);
  const record: TransferRecord = { id: `ai-transfer-s${career.season}-${club.id}-${player.id}`, season: career.season, playerId: player.id, playerName: player.name, fromClubId, fromClubName, toClubId: club.id, toClubName: club.name, fee, date };
  career.transferHistory!.push(record);
  career.news.unshift({ id: record.id, date, headline: `${player.name} joins ${club.name}`, body: `${fromClubName} receive ${formatMoney(fee)} as ${club.name} add a ${player.overall}-rated ${player.position} to their first team.`, type: "transfer" });
  return record;
}

function releaseAIFringePlayer(career: Career, club: Club, preferredPosition: Position) {
  const loanedPlayerIds = new Set((career.playerLoans ?? []).filter((loan) => loan.status === "Active").map((loan) => loan.playerId));
  const candidates = career.players.filter((player) => player.clubId === club.id && player.age >= 18
    && player.id !== club.captainId && player.id !== club.viceCaptainId && !loanedPlayerIds.has(player.id));
  candidates.sort((first, second) => {
    const score = (player: Player) => player.overall - Math.max(0, player.age - 28) * 0.7 - player.wage / 10_000 + (player.position === preferredPosition ? -20 : 0);
    return score(first) - score(second) || first.id.localeCompare(second.id);
  });
  const player = candidates[0];
  if (!player) return null;
  player.clubHistory ??= [];
  player.clubHistory.forEach((record) => { if (record.clubId === club.id && record.toSeason === null) record.toSeason = Math.max(1, career.season - 1); });
  player.clubHistory.push({ clubId: null, clubName: "Free agent", country: player.country ?? club.country, fromSeason: career.season, toSeason: null, squadLevel: player.squadLevel ?? "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  player.clubId = null;
  player.contractYears = 0;
  player.wage = 0;
  player.contractRole = "Rotation";
  player.morale = Math.min(70, player.morale);
  player.managerRapport = 50;
  career.news.unshift({ id: `ai-release-s${career.season}-${club.id}-${player.id}`, date: "01 Jul", headline: `${player.name} leaves ${club.name}`, body: `${club.name} release the ${player.position.toLowerCase()} as the manager reshapes the senior squad for the new season.`, type: "transfer" });
  return player;
}

function trimAIEliteSquad(career: Career, club: Club, targetSize = 21) {
  let seniorCount = career.players.filter((player) => player.clubId === club.id && player.age >= 18).length;
  while (seniorCount > targetSize) {
    const released = releaseAIFringePlayer(career, club, weakestSeniorPosition(career, club));
    if (!released) break;
    seniorCount -= 1;
  }
}

/**
 * Runs the AI-to-AI domestic youth-loan market at the start of a season.
 * Under-18 and cross-border moves stay out until their competition-specific
 * registration and safeguarding rules are represented.
 */
export function simulateAIDomesticYouthLoans(career: Career) {
  career.playerLoans ??= [];
  const activeLoans = career.playerLoans.filter((loan) => loan.status === "Active");
  const activeLoanPlayerIds = new Set(activeLoans.map((loan) => loan.playerId));
  const activeLoanByPlayer = new Map(activeLoans.map((loan) => [loan.playerId, loan]));
  const loansFromClub = new Map<string, number>();
  const loansToClub = new Map<string, number>();
  for (const loan of activeLoans) {
    loansFromClub.set(loan.parentClubId, (loansFromClub.get(loan.parentClubId) ?? 0) + 1);
    loansToClub.set(loan.loanClubId, (loansToClub.get(loan.loanClubId) ?? 0) + 1);
  }

  const clubsById = new Map(career.clubs.map((club) => [club.id, club]));
  const playersById = new Map(career.players.map((player) => [player.id, player]));
  const rosters = new Map<string, Player[]>();
  const weeklyPayroll = new Map<string, number>();
  const positionCounts = new Map<string, Record<Position, number>>();
  const bestPositionOverall = new Map<string, number>();
  for (const player of career.players) {
    if (!player.clubId || player.age < 18) continue;
    const roster = rosters.get(player.clubId) ?? [];
    roster.push(player);
    rosters.set(player.clubId, roster);
    const counts = positionCounts.get(player.clubId) ?? { GK: 0, DEF: 0, MID: 0, FWD: 0 };
    counts[player.position] += 1;
    positionCounts.set(player.clubId, counts);
    const positionKey = player.clubId + ":" + player.position;
    bestPositionOverall.set(positionKey, Math.max(bestPositionOverall.get(positionKey) ?? 0, player.overall));
    const loan = activeLoanByPlayer.get(player.id);
    const share = loan?.loanClubId === player.clubId ? loan.wageContributionPercent / 100 : 1;
    weeklyPayroll.set(player.clubId, (weeklyPayroll.get(player.clubId) ?? 0) + player.wage * share);
  }
  for (const loan of activeLoans) {
    const player = playersById.get(loan.playerId);
    if (player && loan.parentClubId !== loan.loanClubId) {
      weeklyPayroll.set(loan.parentClubId, (weeklyPayroll.get(loan.parentClubId) ?? 0) + player.wage * (100 - loan.wageContributionPercent) / 100);
    }
  }

  const prospectsByNationAndPosition = new Map<string, Player[]>();
  for (const player of career.players) {
    if (player.retired || player.age < 18 || player.age > 20 || player.contractYears < 1 || !player.clubId
      || activeLoanPlayerIds.has(player.id) || (player.injuryWeeksRemaining ?? 0) > 0) continue;
    const parent = clubsById.get(player.clubId);
    if (!parent || isManagedClub(career, parent.id) || parent.captainId === player.id || parent.viceCaptainId === player.id
      || player.potential - player.overall < 8 || (player.squadLevel && player.squadLevel !== "Reserves")) continue;
    const key = parent.country + ":" + player.position;
    const pool = prospectsByNationAndPosition.get(key) ?? [];
    pool.push(player);
    prospectsByNationAndPosition.set(key, pool);
  }

  const rosterTargets: Record<Position, number> = { GK: 2, DEF: 5, MID: 6, FWD: 5 };
  const seasonEndRound = Math.max(46, ...career.clubs.map((club) => leagueDefinition(club.leagueId).rounds));
  let loansMade = 0;
  const borrowers = career.clubs
    .filter((club) => !isManagedClub(career, club.id))
    .sort((first, second) => leagueDefinition(second.leagueId).tier - leagueDefinition(first.leagueId).tier
      || first.reputation - second.reputation || first.id.localeCompare(second.id));

  for (const borrower of borrowers) {
    const borrowerTier = leagueDefinition(borrower.leagueId).tier;
    if (borrowerTier <= 1) continue;
    const remainingSlots = Math.min(2 - (loansToClub.get(borrower.id) ?? 0), 22 - (rosters.get(borrower.id)?.length ?? 0));
    if (remainingSlots <= 0) continue;

    for (let slot = 0; slot < remainingSlots; slot += 1) {
      const currentRoster = rosters.get(borrower.id) ?? [];
      const counts = positionCounts.get(borrower.id) ?? { GK: 0, DEF: 0, MID: 0, FWD: 0 };
      const needs = (Object.keys(rosterTargets) as Position[])
        .filter((position) => counts[position] < rosterTargets[position])
        .sort((first, second) => counts[first] / rosterTargets[first] - counts[second] / rosterTargets[second]);
      if (!needs.length) break;

      const wageShare = borrowerTier >= 4 ? 30 : borrowerTier >= 2 ? 35 : 40;
      const wageRoom = Math.max(0, borrower.wageBudget * 1.2 - (weeklyPayroll.get(borrower.id) ?? 0));
      let chosen: { player: Player; parent: Club } | null = null;
      for (const position of needs) {
        const candidates = (prospectsByNationAndPosition.get(borrower.country + ":" + position) ?? [])
          .filter((player) => {
            const parent = player.clubId ? clubsById.get(player.clubId) : null;
            if (!parent || parent.id === borrower.id || parent.country !== borrower.country || isManagedClub(career, parent.id)
              || (loansFromClub.get(parent.id) ?? 0) >= 3 || parent.reputation < borrower.reputation + 4
              || leagueDefinition(parent.leagueId).tier >= borrowerTier || player.overall > borrower.reputation + 16
              || player.wage * wageShare / 100 > wageRoom) return false;
            const parentPositionKey = parent.id + ":" + position;
            return (positionCounts.get(parent.id)?.[position] ?? 0) >= 2
              && player.overall < (bestPositionOverall.get(parentPositionKey) ?? 0) - 1;
          })
          .sort((first, second) => {
            const score = (player: Player) => (player.potential - player.overall) * 0.8 + player.overall * 0.2
              + (stableSeed(career.id + ":" + career.season + ":" + borrower.id + ":" + player.id) % 10_000) / 1_000_000;
            return score(second) - score(first) || first.id.localeCompare(second.id);
          });
        if (candidates[0]) {
          const parent = candidates[0].clubId ? clubsById.get(candidates[0].clubId) : null;
          if (parent) chosen = { player: candidates[0], parent };
          break;
        }
      }
      if (!chosen) break;

      const { player, parent } = chosen;
      const maximumFee = Math.max(0, Math.floor(Math.min(borrower.transferBudget * 0.04, borrower.balance * 0.01) / 1_000) * 1_000);
      const requestedFee = Math.round(player.value * 0.005 / 1_000) * 1_000;
      const loanFee = Math.min(requestedFee, maximumFee);
      closeClubRecord(player, parent.id, career.season);
      player.clubHistory ??= [];
      player.clubHistory.push({ clubId: borrower.id, clubName: borrower.name, country: borrower.country, fromSeason: career.season, toSeason: null, squadLevel: player.squadLevel ?? "Reserves", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
      player.clubId = borrower.id;

      const loanId = "ai-loan-s" + career.season + "-" + parent.id + "-" + borrower.id + "-" + player.id;
      const loan: PlayerLoan = {
        id: loanId, playerId: player.id, playerName: player.name,
        parentClubId: parent.id, parentClubName: parent.name, loanClubId: borrower.id, loanClubName: borrower.name,
        startSeason: career.season, startRound: career.round, endSeason: career.season, endRound: Math.max(career.round, seasonEndRound),
        loanFee, wageContributionPercent: wageShare, status: "Active",
        startAppearances: player.seasonStats?.appearances ?? 0, startGoals: player.seasonStats?.goals ?? 0,
        startOverall: player.overall,
      };
      career.playerLoans.push(loan);
      parent.balance += loanFee;
      parent.transferBudget += Math.round(loanFee * 0.1);
      borrower.balance -= loanFee;
      borrower.transferBudget = Math.max(0, borrower.transferBudget - loanFee);
      loansFromClub.set(parent.id, (loansFromClub.get(parent.id) ?? 0) + 1);
      loansToClub.set(borrower.id, (loansToClub.get(borrower.id) ?? 0) + 1);
      activeLoanPlayerIds.add(player.id);
      rosters.set(parent.id, (rosters.get(parent.id) ?? []).filter((item) => item.id !== player.id));
      const parentCounts = positionCounts.get(parent.id);
      if (parentCounts) parentCounts[player.position] = Math.max(0, parentCounts[player.position] - 1);
      const borrowerRoster = rosters.get(borrower.id) ?? [];
      borrowerRoster.push(player);
      rosters.set(borrower.id, borrowerRoster);
      const borrowerCounts = positionCounts.get(borrower.id) ?? { GK: 0, DEF: 0, MID: 0, FWD: 0 };
      borrowerCounts[player.position] += 1;
      positionCounts.set(borrower.id, borrowerCounts);
      const borrowerPositionKey = borrower.id + ":" + player.position;
      bestPositionOverall.set(borrowerPositionKey, Math.max(bestPositionOverall.get(borrowerPositionKey) ?? 0, player.overall));
      weeklyPayroll.set(borrower.id, (weeklyPayroll.get(borrower.id) ?? 0) + player.wage * wageShare / 100);
      weeklyPayroll.set(parent.id, (weeklyPayroll.get(parent.id) ?? 0) - player.wage * wageShare / 100);
      career.news.unshift({
        id: loanId, date: "01 Jul",
        headline: player.name + " joins " + borrower.name + " on loan",
        body: parent.name + " send the " + player.age + "-year-old " + player.position.toLowerCase() + " to " + borrower.name
          + " for a season of senior experience. The borrowing club covers " + wageShare + "% of wages"
          + (loanFee ? " and pays a " + formatMoney(loanFee) + " fee." : "."),
        type: "transfer", source: "Loan market", reliability: 100,
        relatedPlayerIds: [player.id], relatedClubIds: [parent.id, borrower.id],
      });
      loansMade += 1;
    }
  }

  if (loansMade) {
    career.news = career.news.slice(0, 28);
    refreshPlayerRelationships(career);
  }
  return loansMade;
}

function runSummerTransferWindow(career: Career) {
  career.transferHistory ??= [];
  const allocations = fundPremierLeagueOwners(career);
  const eliteIds = new Set(allocations.keys());
  const signedPlayers = new Set(career.players.map((player) => player.id));
  let totalSpend = 0;
  let topSixSignings = 0;
  for (const club of premierLeagueTopSix(career)) {
    if (isManagedClub(career, club.id)) continue;
    trimAIEliteSquad(career, club);
    let remaining = Math.min(allocations.get(club.id) ?? 0, club.transferBudget, club.balance);
    const random = randomFrom(stableSeed(`${career.id}:${career.season}:${club.id}:elite-summer-market`));
    for (let slot = 0; slot < 3 && remaining >= 42_000_000; slot += 1) {
      const position = weakestSeniorPosition(career, club);
      const target = findWorldRecruitmentTarget(career, club, random, signedPlayers, position, 72, 81, remaining, (player) => eliteTransferFee(player, remaining, 3 - slot));
      if (!target) break;
      const record = completeAITransfer(career, club, target.player, target.fee, "01 Jul");
      signedPlayers.add(target.player.id);
      remaining -= record.fee;
      totalSpend += record.fee;
      topSixSignings += 1;
    }
  }
  simulateAITransferWindow(career, eliteIds);
  if (!simulateAIDomesticYouthLoans(career)) refreshPlayerRelationships(career);
  if (topSixSignings) {
    career.news.unshift({ id: `elite-window-s${career.season}`, date: "01 Jul", headline: "Premier League's leading clubs reshape the market", body: `The leading six clubs have owner-backed funds totalling ${formatMoney(PREMIER_LEAGUE_ELITE_SPEND)}. Their AI recruitment has committed ${formatMoney(totalSpend)} across ${topSixSignings} summer signings; any remaining allocation stays available to the clubs.`, type: "transfer" });
  }
}

function simulateAIWinterTransferWindow(career: Career) {
  career.winterTransferSeasons ??= [];
  if (career.winterTransferSeasons.includes(career.season)) return;
  career.winterTransferSeasons.push(career.season);
  const rescueFunds = [42_000_000, 8_000_000, 3_200_000, 1_800_000, 800_000, 500_000, 500_000];
  const usedPlayers = new Set(career.players.map((player) => player.id));
  let signingCount = 0;
  let spend = 0;
  for (const league of ENGLISH_LEAGUES) {
    if (!league.relegationPlaces) continue;
    const table = getTable(career, league.id);
    const threatened = table.slice(-Math.min(league.relegationPlaces + 1, table.length));
    for (const row of threatened) {
      const club = career.clubs.find((item) => item.id === row.clubId);
      if (!club) continue;
      const tier = league.tier;
      const rescue = rescueFunds[tier - 1] ?? 250_000;
      club.balance += rescue;
      club.transferBudget += rescue;
      if (isManagedClub(career, club.id)) career.finance.unshift({ date: "01 Jan", label: "January survival transfer fund", amount: rescue });
      if (isManagedClub(career, club.id)) continue;
      const position = weakestSeniorPosition(career, club);
      const baseTarget = Math.max(40, Math.min(76, club.reputation + (tier <= 2 ? 1 : -2)));
      const random = randomFrom(stableSeed(`${career.id}:${career.season}:${club.id}:winter-rescue`));
      const target = findWorldRecruitmentTarget(career, club, random, usedPlayers, position, Math.max(38, baseTarget - 8), Math.min(81, baseTarget + 5), Math.min(rescue, club.balance, club.transferBudget), (player) => winterTransferFee(player, tier));
      if (!target) continue;
      const record = completeAITransfer(career, club, target.player, target.fee, "01 Jan");
      usedPlayers.add(target.player.id);
      signingCount += 1;
      spend += record.fee;
    }
  }
  if (signingCount) {
    career.news.unshift({ id: `winter-window-s${career.season}`, date: "01 Jan", headline: "Relegation-threatened clubs move early", body: `${signingCount} clubs in danger of dropping down add targeted reinforcements, spending ${formatMoney(spend)}. January remains far quieter than the summer window.`, type: "transfer" });
  }
}

function simulateAITransferWindow(career: Career, clubsWithSummerBusiness = new Set<string>()) {
  career.transferHistory ??= [];
  const tradedClubs = new Set<string>();
  const positionSlots: Record<Position, number> = { GK: 1, DEF: 4, MID: 4, FWD: 2 };
  const seniorPlayersByClub = new Map<string, Player[]>();
  for (const player of career.players) {
    if (player.age < 18 || !player.clubId) continue;
    const roster = seniorPlayersByClub.get(player.clubId) ?? [];
    roster.push(player);
    seniorPlayersByClub.set(player.clubId, roster);
  }
  const activeLoanPlayerIds = new Set((career.playerLoans ?? []).filter((loan) => loan.status === "Active").map((loan) => loan.playerId));
  const teamStrength = (club: Club, position: Position) => {
    const players = (seniorPlayersByClub.get(club.id) ?? []).filter((player) => player.position === position).sort((first, second) => second.overall - first.overall).slice(0, positionSlots[position]);
    return players.length ? players.reduce((sum, player) => sum + player.overall, 0) / positionSlots[position] : 0;
  };

  for (const club of career.clubs) {
    if (isManagedClub(career, club.id) || tradedClubs.has(club.id) || clubsWithSummerBusiness.has(club.id)) continue;
    const roster = seniorPlayersByClub.get(club.id) ?? [];
    const random = randomFrom(stableSeed(`${career.id}:${career.season}:${club.id}:recruitment`));
    if (roster.length >= 21 || (roster.length >= 14 && random() > 0.22)) continue;
    const weakestPosition = (Object.keys(positionSlots) as Position[]).sort((first, second) => teamStrength(club, first) - teamStrength(club, second))[0];
    const weeklyWages = roster.reduce((sum, player) => sum + player.wage, 0);
    const wageRoom = Math.max(0, club.wageBudget * 1.5 - weeklyWages);
    const sellers = new Set(career.clubs.filter((seller) => seller.id !== club.id && !isManagedClub(career, seller.id) && !tradedClubs.has(seller.id) && (seniorPlayersByClub.get(seller.id)?.length ?? 0) > 17).map((seller) => seller.id));
    const available = career.players.filter((player) => {
      if (player.retired || player.age < 18 || (player.clubId && isManagedClub(career, player.clubId)) || player.clubId === club.id || activeLoanPlayerIds.has(player.id)) return false;
      const seller = player.clubId && sellers.has(player.clubId);
      const freeAgent = player.clubId === null || player.contractYears === 0;
      if (!freeAgent && !seller) return false;
      const fee = seller && player.contractYears > 0 ? Math.round(player.value * 0.28) : 0;
      return player.wage <= wageRoom && fee <= club.transferBudget && player.overall <= club.reputation + 15;
    });
    const exactNeed = available.filter((player) => player.position === weakestPosition);
    const shortlist = (exactNeed.length ? exactNeed : available).sort((first, second) => second.overall + second.potential * 0.12 - (first.overall + first.potential * 0.12));
    const signing = shortlist[0];
    if (!signing) continue;

    const seller = signing.clubId ? career.clubs.find((entry) => entry.id === signing.clubId) ?? null : null;
    const fee = seller && signing.contractYears > 0 ? Math.round(signing.value * 0.28) : 0;
    const fromClubId = seller?.id ?? null;
    const fromClubName = seller?.name ?? "Free agent";
    if (seller && fee > 0) {
      seller.balance += fee;
      seller.transferBudget += Math.round(fee * 0.12);
      club.balance -= fee;
      club.transferBudget = Math.max(0, club.transferBudget - fee);
      tradedClubs.add(seller.id);
    }
    signing.clubHistory ??= [];
    signing.clubHistory.forEach((record) => { if (record.toSeason === null) record.toSeason = career.season - 1; });
    signing.clubId = club.id;
    signing.contractYears = 2 + Math.floor(random() * 3);
    signing.wage = Math.min(Math.max(signing.wage, Math.round(signing.overall * 30)), Math.max(500, wageRoom));
    signing.morale = Math.min(88, Math.max(signing.morale, 68));
    signing.clubHistory.push({ clubId: club.id, clubName: club.name, country: club.country, fromSeason: career.season, toSeason: null, squadLevel: signing.squadLevel ?? squadLevelForAge(signing.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
    const transfer: TransferRecord = { id: `ai-transfer-s${career.season}-${club.id}-${signing.id}`, season: career.season, playerId: signing.id, playerName: signing.name, fromClubId, fromClubName, toClubId: club.id, toClubName: club.name, fee, date: "01 Jul" };
    career.transferHistory.push(transfer);
    tradedClubs.add(club.id);
    career.news.unshift({ id: transfer.id, date: transfer.date, headline: `${signing.name} joins ${club.name}`, body: `${fromClubId ? `${fromClubName} agree a ${formatMoney(fee)} fee` : "The free agent signs"} as ${club.name} strengthen their ${weakestPosition.toLowerCase()} options.`, type: "transfer" });
  }

  // Keep AI squads viable after contracts, retirements and promotion movement.
  // Without an adequate free-agent class, every unattended club slowly empties
  // and the human player ends up winning by default after a few seasons.
  const rosterTargets: Record<Position, number> = { GK: 2, DEF: 5, MID: 6, FWD: 5 };
  let generatedSignings = 0;
  for (const club of career.clubs) {
    if (isManagedClub(career, club.id)) continue;
    const roster = career.players.filter((player) => player.clubId === club.id && player.age >= 18);
    const counts = Object.fromEntries((Object.keys(rosterTargets) as Position[]).map((position) => [position, roster.filter((player) => player.position === position).length])) as Record<Position, number>;
    const vacancies = Math.max(0, 18 - roster.length);
    if (!vacancies) continue;
    const random = randomFrom(stableSeed(`${career.id}:${career.season}:${club.id}:academy-free-agents`));
    const tier = leagueDefinition(club.leagueId).tier;
    const economy = leagueEconomy(tier);
    const base = playerRatingBase(club.reputation, tier);
    let weeklyPlayerWages = roster.reduce((sum, player) => sum + player.wage, 0);
    for (let slot = 0; slot < vacancies; slot += 1) {
      const position = (Object.keys(rosterTargets) as Position[]).sort((first, second) => (counts[first] - rosterTargets[first]) - (counts[second] - rosterTargets[second]))[0];
      const playerId = `regen-s${career.season}-${club.id}-${slot + 1}`;
      const player = createPlayer(playerId, club.id, position, base - 1, random, club.country, domesticNationalityShare(club.country, tier, club.reputation));
      player.age = 18 + Math.floor(random() * 13);
      player.contractYears = 2 + Math.floor(random() * 3);
      player.wage = Math.round(player.wage * economy.playerWageMultiplier / 50) * 50;
      const remainingWageRoom = Math.max(600, club.wageBudget * 0.96 - weeklyPlayerWages);
      player.wage = Math.min(player.wage, Math.max(600, Math.round(remainingWageRoom / Math.max(1, vacancies - slot) / 50) * 50));
      player.value = calculatePlayerMarketValue(player.overall, player.potential, player.age);
      player.clubHistory = [{ clubId: club.id, clubName: club.name, country: club.country, fromSeason: career.season, toSeason: null, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 }];
      player.morale = 64 + Math.floor(random() * 18);
      refreshPlayerProfile(player, career.season);
      career.players.push(player);
      counts[position] += 1;
      weeklyPlayerWages += player.wage;
      generatedSignings += 1;
      career.transferHistory.push({ id: `ai-free-agent-s${career.season}-${club.id}-${slot + 1}`, season: career.season, playerId: player.id, playerName: player.name, fromClubId: null, fromClubName: "Free agent", toClubId: club.id, toClubName: club.name, fee: 0, date: "01 Jul" });
    }
  }
  if (generatedSignings) career.news.unshift({ id: `ai-recruitment-s${career.season}`, date: "01 Jul", headline: "Clubs replenish their first-team squads", body: `${generatedSignings} free agents join clubs across the leagues as teams replace players who retired or left at the end of their contracts.`, type: "transfer" });
}

function seasonPerformanceScore(player: Player) {
  const stats = player.seasonStats ?? emptyPlayerStats();
  return stats.goals * 5 + stats.assists * 3 + stats.cleanSheets * 2 + stats.appearances + Math.round(player.overall * 0.15);
}

function retirementChance(age: number, careerInjuryWeeks: number) {
  const ageChance = age < 33 ? 0 : age === 33 ? 0.08 : age === 34 ? 0.22 : age === 35 ? 0.42 : age === 36 ? 0.68 : age === 37 ? 0.84 : age === 38 ? 0.93 : age === 39 ? 0.98 : 1;
  const injuryChance = age >= 25 && careerInjuryWeeks >= 65
    ? Math.min(age < 33 ? 0.18 : 0.2, (careerInjuryWeeks - 64) * 0.003)
    : 0;
  return Math.min(1, ageChance + injuryChance);
}

function moveExpiredVeteransDown(career: Career) {
  career.transferHistory ??= [];
  for (const player of career.players) {
    if (player.retired || player.age < 34 || player.contractYears > 0 || !player.clubId || isManagedClub(career, player.clubId)) continue;
    const previousClub = career.clubs.find((club) => club.id === player.clubId);
    if (!previousClub) continue;
    const previousTier = leagueDefinition(previousClub.leagueId).tier;
    const destination = career.clubs
      .filter((club) => club.id !== previousClub.id && leagueDefinition(club.leagueId).tier > previousTier)
      .filter((club) => career.players.filter((squadMember) => squadMember.clubId === club.id && squadMember.age >= 18).length < 24)
      .sort((first, second) => {
        const firstTier = leagueDefinition(first.leagueId).tier;
        const secondTier = leagueDefinition(second.leagueId).tier;
        const firstCountryPenalty = first.country === previousClub.country ? 0 : 10;
        const secondCountryPenalty = second.country === previousClub.country ? 0 : 10;
        return firstTier - secondTier || firstCountryPenalty - secondCountryPenalty || second.reputation - first.reputation || first.id.localeCompare(second.id);
      })[0];
    if (!destination) continue;
    player.clubHistory ??= [];
    player.clubHistory.forEach((record) => { if (record.clubId === previousClub.id && record.toSeason === null) record.toSeason = career.season - 1; });
    player.clubId = destination.id;
    player.contractYears = 1;
    delete player.contractTerms;
    player.contractRole = "Rotation";
    player.squadLevel = "First team";
    player.wage = Math.min(player.wage, Math.max(300, Math.round(player.overall * 22 / 50) * 50));
    player.morale = Math.min(76, Math.max(48, player.morale));
    player.managerRapport = 58;
    player.clubHistory.push({ clubId: destination.id, clubName: destination.name, country: destination.country, fromSeason: career.season, toSeason: null, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
    const record: TransferRecord = { id: `veteran-move-s${career.season}-${player.id}`, season: career.season, playerId: player.id, playerName: player.name, fromClubId: previousClub.id, fromClubName: previousClub.name, toClubId: destination.id, toClubName: destination.name, fee: 0, date: "01 Jul" };
    career.transferHistory.push(record);
    career.news.unshift({ id: record.id, date: record.date, headline: `${player.name} moves down a division`, body: `The ${player.age}-year-old leaves ${previousClub.name} for ${destination.name} on a one-year deal, keeping their playing career going at a lower level.`, type: "transfer", relatedPlayerIds: [player.id], relatedClubIds: [previousClub.id, destination.id] });
  }
}

export function calculateSeasonAwards(career: Career, season = career.season): SeasonAward[] {
  const clubById = new Map(career.clubs.map((club) => [club.id, club]));
  const eligible = career.players.filter((player) => player.age >= 16 && player.clubId && clubById.has(player.clubId) && (player.seasonStats?.appearances ?? 0) >= 10);
  const awards: SeasonAward[] = [];
  const addAward = (award: SeasonAwardName, leagueId: string, leagueName: string, player: Player) => {
    const club = clubById.get(player.clubId!)!;
    const stats = player.seasonStats ?? emptyPlayerStats();
    awards.push({
      id: `${season}-${leagueId}-${award.toLowerCase().replaceAll(" ", "-")}-${player.id}`,
      season,
      award,
      leagueId,
      leagueName,
      playerId: player.id,
      playerName: player.name,
      clubId: club.id,
      clubName: club.name,
      appearances: stats.appearances,
      goals: stats.goals,
      assists: stats.assists,
      cleanSheets: stats.cleanSheets,
      performanceScore: seasonPerformanceScore(player),
    });
  };
  const bestPerformance = (players: Player[]) => [...players].sort((first, second) => seasonPerformanceScore(second) - seasonPerformanceScore(first) || (second.seasonStats?.goals ?? 0) - (first.seasonStats?.goals ?? 0) || (second.seasonStats?.assists ?? 0) - (first.seasonStats?.assists ?? 0) || first.name.localeCompare(second.name) || first.id.localeCompare(second.id))[0];

  for (const leagueId of [...new Set(career.clubs.map((club) => club.leagueId))].sort()) {
    const leagueClubs = new Set(career.clubs.filter((club) => club.leagueId === leagueId).map((club) => club.id));
    const leaguePlayers = eligible.filter((player) => player.clubId && leagueClubs.has(player.clubId));
    if (!leaguePlayers.length) continue;
    const leagueName = leagueDefinition(leagueId).name;
    const playerOfTheSeason = bestPerformance(leaguePlayers);
    if (playerOfTheSeason) addAward("Player of the Season", leagueId, leagueName, playerOfTheSeason);
    const topScorer = [...leaguePlayers].filter((player) => (player.seasonStats?.goals ?? 0) > 0).sort((first, second) => (second.seasonStats?.goals ?? 0) - (first.seasonStats?.goals ?? 0) || (second.seasonStats?.assists ?? 0) - (first.seasonStats?.assists ?? 0) || (second.seasonStats?.appearances ?? 0) - (first.seasonStats?.appearances ?? 0) || first.name.localeCompare(second.name))[0];
    if (topScorer) addAward("Top Scorer", leagueId, leagueName, topScorer);
    const youngPlayer = bestPerformance(leaguePlayers.filter((player) => player.age <= 21));
    if (youngPlayer) addAward("Young Player of the Season", leagueId, leagueName, youngPlayer);
  }
  const worldWinner = bestPerformance(eligible);
  if (worldWinner) addAward("World Player of the Year", "career-world", "Active career leagues", worldWinner);
  return awards;
}

export function beginNextSeason(career: Career): Career {
  if (!isSeasonComplete(career)) return career;
  const next: Career = structuredClone(career);
  const managedClubId = next.unemployed ? null : next.clubId;
  const finishedSeason = next.season;
  const seasonAwards = calculateSeasonAwards(next, finishedSeason);
  next.awardHistory = [...(next.awardHistory ?? []), ...seasonAwards];
  const table = getTable(next, getClub(next).leagueId);
  const oldLeague = getCurrentLeague(next);
  const row = table.find((entry) => entry.clubId === next.clubId)!;
  const finalPosition = table.findIndex((entry) => entry.clubId === next.clubId) + 1;
  const finalTables = new Map([...new Set(next.clubs.map((club) => club.leagueId))].map((leagueId) => [leagueId, getTable(next, leagueId)]));
  for (const supporterClub of next.clubs) {
    const leagueTable = finalTables.get(supporterClub.leagueId) ?? [];
    const position = leagueTable.findIndex((entry) => entry.clubId === supporterClub.id) + 1;
    advanceSupporterGenerations(supporterClub, position > 0 && position <= supporterClub.targetPosition);
  }
  reviewOwnershipSeason(next, finishedSeason, finalTables);
  if (managedClubId) next.matchArchive = [...(next.matchArchive ?? []), ...next.fixtures.filter((fixture) => fixture.played && (fixture.homeClubId === managedClubId || fixture.awayClubId === managedClubId)), ...(next.domesticCupFixtures ?? []).filter((fixture) => fixture.played && (fixture.homeClubId === managedClubId || fixture.awayClubId === managedClubId)), ...(next.continentalFixtures ?? []).filter((fixture) => fixture.played && (fixture.homeClubId === managedClubId || fixture.awayClubId === managedClubId))];
  if (managedClubId) next.history.unshift({
    season: next.season,
    club: getClub(next).name,
    clubId: next.clubId,
    leagueId: oldLeague.id,
    leagueName: oldLeague.name,
    position: finalPosition,
    points: row.points,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    goalsFor: row.goalsFor,
    goalsAgainst: row.goalsAgainst,
  });
  const managerAppointment = activeManagerCareerAppointment(next);
  if (managerAppointment) managerAppointment.seasons.push({
    season: finishedSeason,
    leagueId: oldLeague.id,
    leagueName: oldLeague.name,
    position: finalPosition,
    clubCount: oldLeague.clubs,
    points: row.points,
    wins: row.wins,
    draws: row.draws,
    losses: row.losses,
    champion: finalPosition === 1,
    promoted: false,
    relegated: false,
    recordTracked: true,
  });
  const previousLeagueByClub = new Map(next.clubs.map((club) => [club.id, club.leagueId]));
  const previousLeagueTierByClub = new Map(next.clubs.map((club) => [club.id, leagueDefinition(club.leagueId).tier]));
  applyEnglishPromotionsAndRelegations(next);
  const worldMovement = applyWorldPromotionsAndRelegations(next);
  const activeWorldCountries = new Set(next.clubs
    .filter((club) => club.country !== "England" && WORLD_LEAGUES.some((league) => league.id === club.leagueId))
    .map((club) => club.country));
  const backgroundWorldSeason = simulateBackgroundWorldSeason(finishedSeason, activeWorldCountries, next.worldLeagueOverrides ?? {});
  next.worldLeagueOverrides = backgroundWorldSeason.overrides;
  next.worldLeagueHistory = [...(next.worldLeagueHistory ?? []).filter((summary) => !(summary.season === finishedSeason && !activeWorldCountries.has(WORLD_COUNTRIES[summary.countryIndex]?.country ?? ""))), ...backgroundWorldSeason.summaries];
  next.leagueHistory ??= [];
  const activeLeagueDefinitions = [...ENGLISH_LEAGUES, ...ENGLISH_REGIONAL_FEEDERS, ...WORLD_LEAGUES]
    .filter((league) => finalTables.has(league.id) && (finalTables.get(league.id)?.length ?? 0) > 0);
  for (const league of activeLeagueDefinitions) {
    const clubsInFinishedLeague = finalTables.get(league.id) ?? [];
    const promotedClubIds = clubsInFinishedLeague
      .filter((row) => previousLeagueByClub.get(row.clubId) === league.id && leagueDefinition(getClub(next, row.clubId).leagueId).tier < league.tier)
      .map((row) => row.clubId);
    const relegatedClubIds = clubsInFinishedLeague
      .filter((row) => previousLeagueByClub.get(row.clubId) === league.id && leagueDefinition(getClub(next, row.clubId).leagueId).tier > league.tier)
      .map((row) => row.clubId);
    const promoted = new Set(promotedClubIds);
    const relegated = new Set(relegatedClubIds);
    const archivedTable = (finalTables.get(league.id) ?? []).map((row, index): ClubArchiveSeason => ({
      season: finishedSeason,
      club: row.club,
      clubId: row.clubId,
      leagueId: league.id,
      leagueName: league.name,
      position: index + 1,
      points: row.points,
      wins: row.wins,
      draws: row.draws,
      losses: row.losses,
      played: row.played,
      goalsFor: row.goalsFor,
      goalsAgainst: row.goalsAgainst,
      promoted: promoted.has(row.clubId),
      relegated: relegated.has(row.clubId),
    }));
    const tableIndexByClubId = new Map(archivedTable.flatMap((row, index) => row.clubId ? [[row.clubId, index] as const] : []));
    const results = next.fixtures
      .filter((fixture) => fixture.leagueId === league.id && fixture.played && fixture.homeGoals !== null && fixture.awayGoals !== null)
      .flatMap((fixture): LeagueSeasonResult[] => {
        const homeClubIndex = tableIndexByClubId.get(fixture.homeClubId);
        const awayClubIndex = tableIndexByClubId.get(fixture.awayClubId);
        return homeClubIndex === undefined || awayClubIndex === undefined ? [] : [[fixture.round, homeClubIndex, awayClubIndex, fixture.homeGoals!, fixture.awayGoals!]];
      })
      .sort((first, second) => first[0] - second[0] || first[1] - second[1] || first[2] - second[2]);
    next.leagueHistory.push({ season: finishedSeason, leagueId: league.id, leagueName: league.name, country: league.country, table: archivedTable, results, records: deriveLeagueSeasonRecordBook(archivedTable, results), promotedClubIds: [...promotedClubIds], relegatedClubIds: [...relegatedClubIds] });
  }
  const retirementRandom = randomFrom(stableSeed(`${next.id}:${next.season + 1}:retirements`));
  next.internationalArchive = [...(next.internationalArchive ?? []), ...(next.internationalFixtures ?? []).filter((fixture) => fixture.played)];
  next.season += 1;
  next.round = 1;
  next.calendarDate = `${2026 + next.season - 1}-07-01`;
  for (const pathwayClub of next.clubs) {
    const annualPathwayCost = getLocalFootballPathwayEffects(pathwayClub).annualCost;
    if (annualPathwayCost <= 0) continue;
    if (pathwayClub.balance >= annualPathwayCost) {
      pathwayClub.balance -= annualPathwayCost;
      pathwayClub.localPathwaysFundedSeason = next.season;
      if (isManagedClub(next, pathwayClub.id)) next.finance.unshift({ date: "01 Jul", label: "Local football programme delivery", amount: -annualPathwayCost });
    } else {
      delete pathwayClub.localPathwaysFundedSeason;
      if (isManagedClub(next, pathwayClub.id)) next.news.unshift({ id: `pathways-paused-s${next.season}`, date: "01 Jul", headline: "Local youth programmes need renewed funding", body: `The club could not cover ${formatMoney(annualPathwayCost)} in annual delivery costs. School, affiliate and community pathways are paused for this season; fund a programme upgrade when finances allow to restart them.`, type: "club", urgent: true });
    }
  }
  advanceStaffMentorship(next);
  if (next.managerLeave?.status === "active") next.managerLeave = { ...next.managerLeave, status: "completed", message: "Your leave has ended as the new season begins." };
  settleDuePlayerLoans(next);
  const userContractDepartures: string[] = [];
  const retiredNames: string[] = [];
  const newlyRetired: Player[] = [];
  const aiPayroll = new Map<string, number>();
  const playersByClubForDevelopment = new Map<string, Player[]>();
  for (const player of next.players) {
    if (!player.clubId) continue;
    const roster = playersByClubForDevelopment.get(player.clubId) ?? [];
    roster.push(player);
    playersByClubForDevelopment.set(player.clubId, roster);
    if (player.age >= 18) aiPayroll.set(player.clubId, (aiPayroll.get(player.clubId) ?? 0) + player.wage);
  }
  const standardsByDevelopmentClub = new Map(next.clubs.map((club) => [club.id, getClubProfessionalStandards(next, club.id, playersByClubForDevelopment)]));
  const localPathwayEffectsByDevelopmentClub = new Map(next.clubs.map((club) => [club.id, getLocalFootballPathwayEffects(club, next.season)]));
  const trackedAttributePlayerIds = new Set(next.players
    .filter((player) => player.clubId === next.clubId || player.retiredFromClubId === next.clubId)
    .map((player) => player.id));
  for (const report of next.scoutingReports ?? []) {
    if (report.managerId === next.id || report.clubId === next.clubId) trackedAttributePlayerIds.add(report.playerId);
  }
  for (const player of next.players) {
    const trackAttributeHistory = trackedAttributePlayerIds.has(player.id);
    const seasonStartOverall = player.overall;
    const seasonStartAttributes = trackAttributeHistory
      ? { ...(player.attributes ?? profileAttributes(player.id, player.overall, player.position, player.attributeGrowth)) }
      : null;
    player.age += 1;
    player.leadership = leadershipForPlayer(player.id, player.age, player.personality);
    const ageLevel = squadLevelForAge(player.age);
    const pathwayOrder: SquadLevel[] = ["Foundation", "Academy", "U16", "U18", "Reserves", "First team"];
    if (!player.squadLevel || pathwayOrder.indexOf(ageLevel) > pathwayOrder.indexOf(player.squadLevel)) player.squadLevel = ageLevel;
    if (player.clubId && !isManagedClub(next, player.clubId) && player.age >= 18 && player.contractYears <= 1) {
      const club = next.clubs.find((item) => item.id === player.clubId);
      const payroll = aiPayroll.get(player.clubId) ?? 0;
      const rapport = player.managerRapport ?? 58;
      const ambitionGap = Math.max(0, player.overall - Math.round((club?.reputation ?? 0) * 0.6));
      const ageRisk = Math.max(0, player.age - 30) * 0.06;
      const renewalChance = Math.max(0.18, Math.min(0.95, 0.76
        + ((club?.boardTrust ?? 50) - 50) * 0.003
        + (player.morale - 60) * 0.002
        + (rapport - 55) * 0.002
        - ambitionGap * 0.0014
        - ageRisk
        - Math.max(0, payroll - (club?.wageBudget ?? 0)) * 0.000002));
      const renewalRandom = randomFrom(stableSeed(`${next.id}:${next.season}:renewal:${player.id}`));
      const veteranRenewalLimit = player.age >= 34 ? 0 : player.age >= 33 ? 0.48 : 1;
      if (renewalRandom() < Math.min(renewalChance, veteranRenewalLimit)) player.contractYears = 2 + Math.floor(renewalRandom() * 3);
    }
    const contractTerms = player.contractTerms;
    const contractClub = contractTerms ? next.clubs.find((club) => club.id === contractTerms.clubId) : null;
    if (contractTerms && contractClub && player.contractYears > 0) {
      if (player.contractYears > 1 && contractTerms.annualWageRisePercent > 0) {
        player.wage = Math.round(player.wage * (1 + contractTerms.annualWageRisePercent / 100) / 10) * 10;
      }
      const previousTier = previousLeagueTierByClub.get(contractClub.id);
      const newTier = leagueDefinition(contractClub.leagueId).tier;
      if (previousTier !== undefined && newTier > previousTier && contractTerms.relegationWageDropPercent > 0) {
        const previousWage = player.wage;
        player.wage = Math.round(player.wage * (1 - contractTerms.relegationWageDropPercent / 100) / 10) * 10;
        if (isManagedClub(next, contractClub.id) && player.wage < previousWage) next.news.unshift({ id: `contract-relegation-clause-${next.season}-${player.id}`, date: "01 Jul", headline: `${player.name}'s relegation clause takes effect`, body: `The player's weekly wage falls from ${formatMoney(previousWage, true)} to ${formatMoney(player.wage, true)} under the agreed ${contractTerms.relegationWageDropPercent}% reduction.`, type: "club" });
      }
      if (contractTerms.loyaltyBonus > 0 && contractTerms.loyaltyPaidThroughSeason < finishedSeason) {
        contractClub.balance -= contractTerms.loyaltyBonus;
        contractTerms.loyaltyPaidThroughSeason = finishedSeason;
        if (isManagedClub(next, contractClub.id)) next.finance.unshift({ date: "01 Jul", label: `Loyalty payment · ${player.name}`, amount: -contractTerms.loyaltyBonus });
      }
    }
    player.contractYears = Math.max(0, player.contractYears - 1);
    player.yellowCardsThisSeason = 0;
    player.seasonStats = emptyPlayerStats();
    const developmentRandom = randomFrom(stableSeed(`${next.id}:${next.season}:development:${player.id}`));
    const developmentClub = player.clubId ? next.clubs.find((club) => club.id === player.clubId) : null;
    const coaches = (developmentClub?.staff ?? []).filter((person) => ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Fitness Coach", "Goalkeeping Coach"].includes(person.role));
    const coachAbility = coaches.length ? coaches.reduce((sum, person) => sum + person.ability, 0) / coaches.length : 45;
    const ageGrowth = player.age <= 12 ? 0.78 : player.age <= 17 ? 0.72 : player.age <= 22 ? 0.56 : player.age <= 25 ? 0.34 : player.age <= 28 ? 0.14 : 0;
    const focusGrowth = player.trainingFocus === "Rest" ? -0.15 : ["Technical", "Tactical", "Physical", "Finishing", "Goalkeeping", "Fundamentals"].includes(player.trainingFocus) ? 0.1 : 0;
    const annualCulture = standardsByDevelopmentClub.get(developmentClub?.id ?? "");
    const annualProfessionalism = 0.9 + (player.professionalism ?? professionalismForPlayer(player.id, player.personality)) / 500;
    const localPathwayGrowth = player.age <= 15 ? (localPathwayEffectsByDevelopmentClub.get(developmentClub?.id ?? "")?.earlyGrowthMultiplier ?? 1) : 1;
    const annualDevelopmentChance = Math.max(0, Math.min(0.94, (ageGrowth + (coachAbility - 50) * 0.002 + ((developmentClub?.trainingLevel ?? 1) - 1) * 0.025 + focusGrowth) * (annualCulture?.trainingMultiplier ?? 1) * annualProfessionalism * localPathwayGrowth));
    if (player.age <= 28 && player.overall < player.potential && developmentRandom() < annualDevelopmentChance) player.overall += 1;
    if (player.age >= 29) player.overall = Math.max(35, player.overall - (player.age >= 35 ? 2 : 1));
    const retirementRisk = retirementChance(player.age, player.careerInjuryWeeks ?? 0);
    if (retirementRisk > 0 && retirementRandom() < retirementRisk) {
      const lastClubId = player.clubId ?? player.clubHistory?.filter((record) => record.clubId).at(-1)?.clubId ?? null;
      player.clubHistory?.forEach((record) => { if (record.clubId === player.clubId && record.toSeason === null) record.toSeason = next.season - 1; });
      if (lastClubId) player.retiredFromClubId = lastClubId;
      player.clubId = null;
      player.retired = true;
      delete player.contractTerms;
      retiredNames.push(player.name);
      newlyRetired.push(player);
      next.retiredPlayerIds ??= [];
      next.retiredPlayerIds.push(player.id);
    } else if (player.age >= 18 && player.clubId && player.contractYears === 0 && !(player.age >= 34 && !isManagedClub(next, player.clubId))) {
      const previousClubId = player.clubId;
      player.clubHistory?.forEach((record) => { if (record.clubId === player.clubId && record.toSeason === null) record.toSeason = next.season - 1; });
      player.clubId = null;
      delete player.contractTerms;
      if (isManagedClub(next, previousClubId)) userContractDepartures.push(player.name);
    }
    player.attributes = profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
    if (seasonStartAttributes) {
      const changes = Object.fromEntries((Object.keys(seasonStartAttributes) as PlayerAttributeKey[])
        .map((key) => [key, player.attributes![key] - seasonStartAttributes[key]])) as PlayerAttributeMap;
      player.seasonAttributeHistory = [...(player.seasonAttributeHistory ?? []), {
        season: finishedSeason,
        startOverall: seasonStartOverall,
        endOverall: player.overall,
        startAttributes: seasonStartAttributes,
        endAttributes: { ...player.attributes },
        changes,
      }].slice(-12);
    }
    if (player.age < 21) {
      const latest = player.academyHistory?.at(-1);
      if (latest && latest.squadLevel !== ageLevel) player.academyHistory!.push({ season: next.season, age: player.age, squadLevel: ageLevel, academyLevel: getClub(next, player.clubId ?? next.clubId).academyLevel });
    }
  }
  moveExpiredVeteransDown(next);
  for (const player of next.players) {
    if (player.retired || player.age < 34 || player.contractYears > 0 || !player.clubId || isManagedClub(next, player.clubId)) continue;
    const previousClubId = player.clubId;
    player.clubHistory?.forEach((record) => { if (record.clubId === previousClubId && record.toSeason === null) record.toSeason = next.season - 1; });
    player.clubId = null;
    player.wage = 0;
    delete player.contractTerms;
  }
  const formerPlayerAppointments: { playerId: string; name: string; clubId: string; role: StaffRole }[] = [];
  const coachesByRetiringClub = new Map<string, Player[]>();
  for (const player of newlyRetired) {
    const clubId = player.retiredFromClubId;
    if (!clubId || (player.careerStats?.appearances ?? 0) < 300 || (player.leadership ?? 0) < 70) continue;
    const candidates = coachesByRetiringClub.get(clubId) ?? [];
    candidates.push(player);
    coachesByRetiringClub.set(clubId, candidates);
  }
  for (const [clubId, candidates] of coachesByRetiringClub) {
    const retiringClub = next.clubs.find((item) => item.id === clubId);
    if (!retiringClub) continue;
    const candidate = candidates.sort((first, second) => second.overall - first.overall || (second.leadership ?? 0) - (first.leadership ?? 0))[0];
    const alreadyAppointed = (retiringClub.staff ?? []).some((member) => member.formerPlayerId === candidate.id);
    if (!candidate || alreadyAppointed) continue;
    const managerChance = stableSeed(`${candidate.id}:former-manager-route`) % 100;
    const becomesManager = !career.ownershipCareer && !isManagedClub(next, retiringClub.id)
      && candidate.age <= 42 && candidate.overall >= 80 && (candidate.leadership ?? 0) >= 85 && managerChance < 8;
    const assistantChance = stableSeed(`${candidate.id}:assistant-coach-route`) % 100;
    const role: StaffRole = becomesManager ? "First-Team Manager" : candidate.position === "GK" ? "Goalkeeping Coach" : assistantChance < 14 && (candidate.leadership ?? 0) >= 78 ? "Assistant Manager" : "First-Team Coach";
    if (role !== "First-Team Manager" && (retiringClub.staff ?? []).length >= 12) continue;
    const focus = role === "First-Team Manager" ? "First-team leadership and tactical preparation" : role === "Assistant Manager" ? "Player leadership and match preparation" : candidate.position === "GK" ? "Goalkeeper distribution and shot stopping"
      : candidate.position === "DEF" ? "Defensive organisation"
        : candidate.position === "MID" ? "Passing patterns and midfield play"
          : "Finishing and attacking movement";
    const ability = Math.max(45, Math.min(88, Math.round(38 + candidate.overall * 0.32 + (candidate.leadership ?? 50) * 0.2)));
    const mentor = role === "First-Team Manager" ? null : chooseStaffMentor(retiringClub.staff ?? [], role);
    const tacticalIdea = isManagedClub(next, retiringClub.id) ? safeFootballStyle(next.style) : retiringClub.aiTactics?.style ?? retiringClub.dna?.tacticalIdentity ?? "Possession";
    const appointee: StaffMember = {
      id: `former-player-staff-${candidate.id}`,
      formerPlayerId: candidate.id,
      ...(mentor ? { mentorStaffId: mentor.id, mentorshipStartedSeason: next.season, mentorshipProgress: 0, mentorshipIdea: tacticalIdea } : {}),
      name: candidate.name,
      role,
      age: candidate.age,
      nationality: candidate.nationality ?? retiringClub.country,
      region: retiringClub.region,
      experience: Math.max(3, candidate.age - 18),
      ability,
      wage: Math.round((250 + ability * 12 + retiringClub.reputation * 4) / 50) * 50,
      focus,
      clubId: retiringClub.id,
      clubName: retiringClub.name,
    };
    retiringClub.staff ??= [];
    if (role === "First-Team Manager") {
      const outgoing = retiringClub.staff.find((member) => member.role === "First-Team Manager");
      retiringClub.staff = retiringClub.staff.filter((member) => member.role !== "First-Team Manager");
      if (outgoing) {
        next.staffChanges ??= {};
        next.staffChanges[outgoing.id] = null;
      }
      retiringClub.staff.push(appointee);
      next.staffChanges ??= {};
      next.staffChanges[appointee.id] = retiringClub.id;
      const appointment: AIManagerChange = {
        id: `former-player-manager-${next.season}-${retiringClub.id}-${candidate.id}`,
        clubId: retiringClub.id,
        clubName: retiringClub.name,
        outgoingManagerId: outgoing?.id ?? "vacant-manager-post",
        outgoingManagerName: outgoing?.name ?? "Vacant post",
        incomingManagerId: appointee.id,
        incomingManagerName: appointee.name,
        season: next.season,
        round: next.round,
        reason: `the club appoints former player ${candidate.name} after retirement`,
      };
      next.managerHistory ??= [];
      next.managerHistory.unshift(appointment);
      retiringClub.aiTactics ??= createAIClubTactics(retiringClub.id, retiringClub.reputation);
      retiringClub.aiTactics.managerPressure = 20;
      retiringClub.aiTactics.winlessRun = 0;
      retiringClub.aiTactics.adaptationCooldown = 2;
      next.news.unshift({
        id: appointment.id,
        date: "01 Jul",
        headline: `${candidate.name} appointed at ${retiringClub.name}`,
        body: `The former ${retiringClub.name} player moves straight into management after retirement, bringing ${candidate.overall} playing ability, ${candidate.leadership}% leadership and a strong connection with the club.`,
        type: "club",
      });
      ensureClubResponsibilities(retiringClub);
    } else retiringClub.staff.push(appointee);
    formerPlayerAppointments.push({ playerId: candidate.id, name: candidate.name, clubId: retiringClub.id, role });
  }
  const managedClub = getClub(next);
  const userFormerPlayerAppointments = managedClubId ? formerPlayerAppointments.filter((appointment) => appointment.clubId === managedClub.id) : [];
  for (const appointment of userFormerPlayerAppointments) {
    const formerPlayer = newlyRetired.find((player) => player.id === appointment.playerId);
    next.news.unshift({
      id: `former-player-staff-${next.season}-${appointment.playerId}`,
      date: "01 Jul",
      headline: `${appointment.name} begins a coaching career at ${managedClub.name}`,
      body: `After retiring from playing, the former ${managedClub.name} player joins the football staff as ${appointment.role.toLowerCase()}, bringing ${Math.max(3, (formerPlayer?.age ?? 21) - 18)} years in the game.`,
      type: "club",
    });
  }
  const youthClub = getClub(next);
  const youthFamilyCache = createYouthFamilyCache(next);
  const academy = youthClub.academyLevel;
  const traditionPotentialBonus = youthClub.dna?.academyTradition === "Elite production" ? 4 : youthClub.dna?.academyTradition === "Technical pathway" ? 3 : 2;
  const pathwayPotentialBonus = youthClub.dna?.recruitmentPolicy === "Academy pathway" ? 2 : 0;
  const delegatedAcademyBonus = getResponsibilityEffects(next).academyPotentialBonus;
  const random = randomFrom(22643 + next.season * 90);
  const userPathwayEffects = getLocalFootballPathwayEffects(youthClub, next.season);
  const retirementsByClub = new Map<string, number>();
  for (const player of newlyRetired) {
    if (!player.retiredFromClubId) continue;
    retirementsByClub.set(player.retiredFromClubId, (retirementsByClub.get(player.retiredFromClubId) ?? 0) + 1);
  }
  const fiveYearOldIntake = (clubId: string) => 1 + Math.min(4, retirementsByClub.get(clubId) ?? 0);
  const youthCount = managedClubId ? 8 + academy + (youthClub.stadium.academyCampusLevel ?? 0) + (youthClub.stadium.youthStadiumLevel ?? 0) + userPathwayEffects.intakePlayers + Math.min(4, retirementsByClub.get(youthClub.id) ?? 0) : 0;
  const positions: Position[] = ["GK", "DEF", "MID", "FWD"];
  const userAcademyQuality = Math.max(-3, Math.min(5, (academy - 2) * 1.5 + (youthClub.stadium.academyCampusLevel ?? 0) * 0.5));
  for (let index = 0; index < youthCount; index += 1) {
    const youth = createPlayer(`y${next.season}-${index + 1}`, next.clubId, positions[index % positions.length], 43 + academy * 1.5, random, youthClub.country, 0.97);
    youth.age = index < fiveYearOldIntake(youthClub.id) ? 5 : 6 + Math.floor(random() * 12);
    youth.leadership = leadershipForPlayer(youth.id, youth.age, youth.personality);
    youth.overall = Math.max(18, Math.min(62, Math.round(12 + youth.age * 1.55 + random() * 7 + userAcademyQuality)));
    youth.potential = Math.min(91, youth.overall + 20 + Math.floor(random() * 18) + traditionPotentialBonus + pathwayPotentialBonus + delegatedAcademyBonus + Math.round(userPathwayEffects.potentialBonus));
    youth.wage = 0;
    youth.value = 0;
    youth.squadLevel = squadLevelForAge(youth.age);
    youth.managerRapport = 55;
    youth.contractYears = youth.age >= 16 ? 2 : 0;
    refreshPlayerProfile(youth, next.season);
    linkYouthFootballFamily(next, youthClub, youth, youthFamilyCache);
    next.players.push(youth);
  }
  let aiYouthIntakes = 0;
  for (const academyClub of next.clubs.filter((item) => item.id !== managedClubId)) {
    const intakeRandom = randomFrom(stableSeed(`${next.id}:${next.season}:youth-intake:${academyClub.id}`));
    const retirementReplacements = Math.min(4, retirementsByClub.get(academyClub.id) ?? 0);
    const intakeCount = 4 + Math.floor(academyClub.academyLevel / 2) + (academyClub.stadium.academyCampusLevel ?? 0) + retirementReplacements;
    const academyQuality = Math.max(-3, Math.min(5, (academyClub.academyLevel - 2) * 1.5 + (academyClub.stadium.academyCampusLevel ?? 0) * 0.5));
    const traditionBonus = academyClub.dna?.academyTradition === "Elite production" ? 4 : academyClub.dna?.academyTradition === "Technical pathway" ? 3 : 2;
    const pathwayBonus = academyClub.dna?.recruitmentPolicy === "Academy pathway" ? 2 : 0;
    for (let index = 0; index < intakeCount; index += 1) {
      const age = index < fiveYearOldIntake(academyClub.id) ? 5 : 6 + Math.floor(intakeRandom() * 12);
      const position = positions[Math.floor(intakeRandom() * positions.length)];
      const youth = createPlayer(`ai-y${next.season}-${academyClub.id}-${index + 1}`, academyClub.id, position, 34 + age * 0.7 + academyQuality, intakeRandom, academyClub.country, 0.97);
      youth.age = age;
      youth.leadership = leadershipForPlayer(youth.id, age, youth.personality);
      youth.overall = Math.max(18, Math.min(62, Math.round(12 + age * 1.55 + intakeRandom() * 7 + academyQuality)));
      youth.potential = Math.min(91, youth.overall + 20 + Math.floor(intakeRandom() * 18) + traditionBonus + pathwayBonus);
      youth.wage = 0;
      youth.value = 0;
      youth.contractYears = age >= 16 ? 2 : 0;
      youth.squadLevel = squadLevelForAge(age);
      youth.managerRapport = 55;
      refreshPlayerProfile(youth, next.season);
      linkYouthFootballFamily(next, academyClub, youth, youthFamilyCache);
      next.players.push(youth);
      aiYouthIntakes += 1;
    }
  }
  if (aiYouthIntakes) next.news.unshift({ id: `world-youth-intake-s${next.season}`, date: "01 Jul", headline: "A new generation enters the academies", body: `${aiYouthIntakes} young players join academy pathways across the active leagues. Youth quality reflects each club's development facilities.`, type: "club" });
  for (let index = 0; index < 16; index += 1) {
    const age = 5 + index;
    const prospect = createPlayer(`scout-${next.season}-${index + 1}`, `scout-${next.season}`, positions[(next.season + index) % positions.length], 35 + age * 0.65, random, youthClub.country, 0.94);
    prospect.age = age;
    prospect.leadership = leadershipForPlayer(prospect.id, prospect.age, prospect.personality);
    prospect.overall = Math.max(16, Math.round(15 + age * 1.7 + random() * 8));
    prospect.potential = Math.min(91, prospect.overall + 24 + Math.floor(random() * 20));
    prospect.wage = 0;
    prospect.value = 0;
    prospect.contractYears = 0;
    prospect.clubId = null;
    prospect.squadLevel = squadLevelForAge(age);
    refreshPlayerProfile(prospect, next.season);
    next.players.push(prospect);
  }
  const club = getClub(next);
  if (retiredNames.length) {
    next.news.unshift({ id: `retirements-s${next.season}-${next.clubId}`, date: "01 Jul", headline: `${retiredNames.length} player${retiredNames.length === 1 ? "" : "s"} retire from the game`, body: `${retiredNames.slice(0, 5).join(", ")}${retiredNames.length > 5 ? ` and ${retiredNames.length - 5} more` : ""} call time on their playing careers. Their records remain in the archive; they are no longer available to sign.`, type: "club", source: "Career records", reliability: 100 });
  }
  if (userContractDepartures.length) {
    const names = userContractDepartures.slice(0, 5).join(", ");
    next.news.unshift({ id: `contracts-expired-${next.season}-${club.id}`, date: "01 Jul", headline: `${userContractDepartures.length} player contract${userContractDepartures.length === 1 ? "" : "s"} expire at ${club.name}`, body: `${names}${userContractDepartures.length > 5 ? ` and ${userContractDepartures.length - 5} others` : ""} leave as free agents after their deals run out. Renewals need to be agreed before the season ends.`, type: "transfer" });
  }
  for (const contract of club.sponsorContracts ?? []) contract.yearsRemaining -= 1;
  club.sponsorContracts = (club.sponsorContracts ?? []).filter((contract) => contract.yearsRemaining > 0);
  const shirtContract = club.sponsorContracts.find((contract) => contract.slot === "shirt");
  if (shirtContract) { club.sponsor = shirtContract.company; club.sponsorAnnual = shirtContract.annual; }
  const spendingFactor = club.dna?.spendingPolicy === "Bold ambition" ? 1.14 : club.dna?.spendingPolicy === "Sustainable growth" ? 0.88 : 1;
  for (const leagueId of new Set(next.clubs.map((item) => item.leagueId))) {
    const league = leagueDefinition(leagueId);
    const tableForLeague = getTable(next, leagueId);
    for (const leagueClub of next.clubs.filter((item) => item.leagueId === leagueId)) {
      const place = Math.max(1, tableForLeague.findIndex((item) => item.clubId === leagueClub.id) + 1);
      const economy = leagueEconomy(league.tier);
      const reputationScale = Math.max(0.72, Math.min(1.38, 0.58 + leagueClub.reputation / 125));
      const meritShare = (league.clubs - place) / Math.max(1, league.clubs - 1);
      const distribution = Math.round((economy.annualBroadcast + economy.annualMerit * meritShare) * reputationScale);
      leagueClub.balance += distribution;
      leagueClub.transferBudget += Math.round((distribution * 0.14 + leagueClub.reputation * 18_000) * (isManagedClub(next, leagueClub.id) ? spendingFactor : 1));
      leagueClub.wageBudget = Math.round(economy.weeklyWageBudget * reputationScale / 10_000) * 10_000;
      if (isManagedClub(next, leagueClub.id)) {
        next.finance.unshift({ date: "01 Jul", label: `${league.name} broadcast & merit distribution · ${place}${place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th"}`, amount: distribution });
      }
    }
  }
  if (managedClubId) club.boardTrust = Math.min(100, Math.max(0, club.boardTrust + (finalPosition <= club.targetPosition ? 9 : -5)));
  const ticketPriceRatio = (club.ticketPrice ?? getStandardTicketPrice(club.reputation)) / getStandardTicketPrice(club.reputation);
  const affordabilityEffect = ticketPriceRatio > 1.3 ? -2 : ticketPriceRatio < 0.82 ? 1 : 0;
  if (managedClubId) {
    club.supporterConfidence = Math.min(100, Math.max(15, club.supporterConfidence + (finalPosition <= club.targetPosition ? 6 : -7) + affordabilityEffect));
    next.pressure = Math.max(10, (next.pressure ?? 18) - (finalPosition <= club.targetPosition ? 8 : -8));
    next.pressPressure = Math.max(0, (next.pressPressure ?? 12) - 18);
    next.winlessRun = 0;
    if (next.kitCollectionSeason !== next.season) next.kitDesignReady = false;
  }
  runSummerTransferWindow(next);
  refreshPlayerRelationships(next);
  if (managedClubId) settleSeasonPromises(next, finishedSeason, finalPosition);
  reviewClubProject(next, finalPosition, finishedSeason);
  next.fixtures = generateCareerFixtures(next.season, next.clubs);
  const domesticCup = createDomesticCupSeason(next.season, next.clubs, getClub(next).country);
  next.domesticCup = domesticCup.cup;
  next.domesticCupFixtures = domesticCup.fixtures;
  const continental = createContinentalCompetitions(next.season, next.clubs, next.leagueHistory);
  next.continentalCompetitions = continental.competitions;
  next.continentalFixtures = continental.fixtures;
  next.internationalFixtures = generateInternationalFixtures(next.season);
  if (managedClubId) next.lineup = createStartingXI(next.players, managedClubId, next.formation);
  next.lastReport = null;
  const newLeague = getCurrentLeague(next);
  if (managerAppointment) managerAppointment.leagueId = newLeague.id;
  const managerSeason = managerAppointment?.seasons.find((result) => result.season === finishedSeason);
  if (managerSeason) {
    managerSeason.promoted = newLeague.tier < oldLeague.tier;
    managerSeason.relegated = newLeague.tier > oldLeague.tier;
  }
  const managerContract = next.managerContract;
  if (managedClubId && managerContract?.clubId === managedClubId) {
    if (managerContract.endSeason <= finishedSeason) {
      const boardSatisfied = club.boardTrust >= 45 && (next.pressure ?? 18) < privateBoardTolerance(club) * 0.72;
      const targetAchieved = finalPosition <= managerContract.targetPosition;
      if (targetAchieved && boardSatisfied) {
        const renewedContract: ManagerContract = {
          ...managerContract,
          weeklyWage: Math.max(managerContract.weeklyWage + 250, Math.round(managerContract.weeklyWage * 1.08 / 250) * 250),
          startSeason: next.season,
          endSeason: next.season + 1,
          targetPosition: club.targetPosition,
        };
        next.managerContract = renewedContract;
        if (managerAppointment) managerAppointment.contract = { ...renewedContract };
        next.news.unshift({
          id: `manager-contract-renewed-${next.season}-${club.id}`,
          date: "01 Jul",
          headline: `${club.name} renew ${next.manager}’s contract`,
          body: `The board extend the manager’s deal through season ${renewedContract.endSeason} after the season target was achieved. Weekly pay rises to ${formatMoney(renewedContract.weeklyWage)} and the new objective is a top-${renewedContract.targetPosition} finish.`,
          type: "club",
        });
      } else {
        next.unemployed = true;
        next.managerContract = null;
        endManagerCareerAppointment(next, "Contract Expired", oldLeague.rounds, finishedSeason);
        next.news.unshift({
          id: `manager-contract-expired-${finishedSeason}-${club.id}`,
          date: "01 Jul",
          headline: `${club.name} do not renew ${next.manager}’s contract`,
          body: `The deal has ended after ${club.name} finished ${finalPosition} of ${oldLeague.clubs} clubs. The board decided that the season target, trust and overall pressure did not justify a new contract. You must apply for another role before advancing the calendar.`,
          type: "club",
          urgent: true,
        });
      }
    } else if (managerContract.endSeason === finishedSeason + 1) {
      next.news.unshift({
        id: `manager-contract-one-year-${next.season}-${club.id}`,
        date: "01 Jul",
        headline: `One season left on ${next.manager}’s ${club.name} contract`,
        body: `The current deal runs through season ${managerContract.endSeason}. Board confidence and the season target will shape renewal discussions.`,
        type: "club",
      });
    }
  }
  const clubMovement = newLeague.id === oldLeague.id ? "The club holds its place in the pyramid." : `${oldLeague.name} → ${newLeague.name} is confirmed.`;
  const worldMovementNote = worldMovement
    ? `${worldMovement.promotedIds.length} clubs earn promotion into ${WORLD_LEAGUES.find((league) => league.country === worldMovement.country && league.tier === 1)?.name}; ${worldMovement.relegatedIds.length} move down to ${WORLD_LEAGUES.find((league) => league.country === worldMovement.country && league.tier === 2)?.name}.`
    : "";
  const backgroundWorldNote = backgroundWorldSeason.summaries.length
    ? `${backgroundWorldSeason.summaries.length} other national leagues completed their seasons, resolving ${backgroundWorldSeason.matches.toLocaleString("en-GB")} fixtures and their promotion routes.`
    : "";
  next.news.unshift({ id: `season-${next.season}`, date: "01 Jul", headline: `Pre-season begins · ${2026 + next.season - 1}/${String(2027 + next.season - 1).slice(-2)}`, body: managedClubId ? `A new campaign begins. ${clubMovement} ${worldMovementNote} ${backgroundWorldNote} ${youthCount} new academy players join the pathway.` : `A new campaign begins across the football world. ${worldMovementNote} ${backgroundWorldNote} Clubs prepare their squads, academies and finances for the season ahead.`, type: "club" });
  for (const award of seasonAwards) {
    next.news.unshift({
      id: `season-award-${award.id}`,
      date: "01 Jul",
      headline: `${award.playerName} named ${award.award}`,
      body: award.leagueId === "career-world"
        ? `${award.playerName} of ${award.clubName} wins the ${award.award.toLowerCase()} after ${award.appearances} appearances, ${award.goals} goals and ${award.assists} assists. The award is judged across the active career leagues.`
        : `${award.playerName} of ${award.clubName} wins ${award.leagueName}'s ${award.award.toLowerCase()}, with ${award.appearances} appearances, ${award.goals} goals and ${award.assists} assists.`,
      type: "award",
      source: award.leagueId === "career-world" ? "World Football Review" : "The League Gazette",
      reliability: 98,
    });
  }
  if (managedClubId) refreshClubBoardAgenda(next);
  return normalizeCareer(next);
}

export function setPlayerSelection(career: Career, playerId: string) {
  const incoming = career.players.find((player) => player.id === playerId);
  if (incoming?.clubId !== career.clubId || incoming.age < 16) return career;
  const next = structuredClone(career);
  const selected = next.lineup.includes(playerId);
  if (selected) next.lineup = next.lineup.filter((id) => id !== playerId);
  else if ((next.players.find((player) => player.id === playerId)?.injuryWeeksRemaining ?? 0) > 0 || (next.players.find((player) => player.id === playerId)?.suspensionMatchesRemaining ?? 0) > 0) return career;
  else if (next.lineup.length < 11) next.lineup.push(playerId);
  else {
    const slots = getFormationSlots(next.formation);
    const samePositionSlot = next.lineup.findIndex((selectedId, index) => slots[index] === incoming.position && selectedId !== playerId);
    next.lineup[samePositionSlot >= 0 ? samePositionSlot : next.lineup.length - 1] = playerId;
  }
  next.activeTacticalSystemId = null;
  return next;
}

export function editPlayerAttribute(career: Career, playerId: string, attribute: PlayerAttributeKey, value: number) {
  const player = career.players.find((item) => item.id === playerId);
  if (!player || !Number.isFinite(value)) return career;
  const attributes = player.attributes ?? profileAttributes(player.id, player.overall, player.position);
  const rating = Math.max(0, Math.min(100, Math.round(value)));
  if (attributes[attribute] === rating) return career;
  const next = structuredClone(career);
  const editedPlayer = next.players.find((item) => item.id === playerId);
  if (!editedPlayer) return career;
  editedPlayer.attributes = { ...attributes, [attribute]: rating };
  return next;
}

export function setPlayerInLineupSlot(career: Career, slotIndex: number, playerId: string) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= 11) return career;
  const incoming = career.players.find((player) => player.id === playerId && player.clubId === career.clubId && player.age >= 16);
  if (!incoming || (incoming.injuryWeeksRemaining ?? 0) > 0 || (incoming.suspensionMatchesRemaining ?? 0) > 0) return career;
  const next = structuredClone(career);
  const currentIndex = next.lineup.indexOf(playerId);
  if (currentIndex === slotIndex) return career;
  const displaced = next.lineup[slotIndex];
  next.lineup[slotIndex] = playerId;
  if (currentIndex >= 0) next.lineup[currentIndex] = displaced;
  next.activeTacticalSystemId = null;
  return next;
}

export function buyPlayer(career: Career, playerId: string, offer: number, terms?: PlayerTransferOffer) {
  if (career.retiredPlayerIds?.includes(playerId) || career.players.some((item) => item.id === playerId && item.retired)) return career;
  const next: Career = structuredClone(career);
  let player = next.players.find((item) => item.id === playerId);
  const club = getClub(next);
  const report = getScoutingReport(career, playerId);
  const bonus = terms?.signingBonus ?? 0;
  const upfrontPercent = terms?.upfrontPercent ?? 100;
  const installments = terms?.installments ?? 0;
  const upfrontFee = Math.round(offer * upfrontPercent / 100);
  const deferredFee = offer - upfrontFee;
  if (!report || !Number.isFinite(offer) || offer < 0 || offer > club.transferBudget || !Number.isFinite(bonus) || bonus < 0 || upfrontFee + bonus > club.balance
    || !Number.isInteger(upfrontPercent) || upfrontPercent < 0 || upfrontPercent > 100 || !Number.isInteger(installments) || installments < 0 || installments > 12
    || (deferredFee > 0 && (installments < 1 || Math.floor(deferredFee / installments) < 1)) || (installments > 0 && deferredFee === 0)
    || (terms && (terms.fee !== offer || !Number.isFinite(terms.weeklyWage) || terms.weeklyWage < 100 || !Number.isInteger(terms.years) || terms.years < 1 || terms.years > 5 || !["Prospect", "Rotation", "First team", "Important", "Star"].includes(terms.squadRole)))) return career;
  if (!player) {
    const worldPlayer = getWorldPlayerDetails(playerId);
    if (!worldPlayer || worldPlayer.age < 18) return career;
    player = worldPlayerToPlayer(worldPlayer);
    next.players.push(player);
  }
  if (player.age < 18 || player.clubId === next.clubId || (next.playerLoans ?? []).some((loan) => loan.playerId === playerId && loan.status === "Active")) return career;
  if (player.clubId !== null && !terms && offer < player.value * 0.72) return career;
  const previousClub = player.clubId ? next.clubs.find((item) => item.id === player!.clubId) ?? null : null;
  if ((player.clubId !== null && !previousClub) || (player.clubId === null && offer !== 0)) return career;
  if (previousClub) {
    if (previousClub.captainId === player.id) {
      previousClub.captainId = previousClub.viceCaptainId && previousClub.viceCaptainId !== player.id ? previousClub.viceCaptainId : initialLeader(previousClub.id, next.players, player.id)?.id;
      previousClub.dressingRoomTension = Math.min(100, (previousClub.dressingRoomTension ?? 12) + 10);
      previousClub.viceCaptainId = initialLeader(previousClub.id, next.players, previousClub.captainId)?.id;
      next.news.unshift({ id: `captain-exit-${next.season}-${player.id}`, date: "Today", headline: `${previousClub.name} lose their captain`, body: `${player.name}'s departure leaves the club to settle a new leadership group.`, type: "transfer" });
    } else if (previousClub.viceCaptainId === player.id) {
      previousClub.viceCaptainId = initialLeader(previousClub.id, next.players, previousClub.captainId)?.id;
      previousClub.dressingRoomTension = Math.min(100, (previousClub.dressingRoomTension ?? 12) + 4);
    }
    previousClub.balance += upfrontFee;
    previousClub.transferBudget += upfrontFee * 0.1;
  }
  club.balance -= upfrontFee + bonus;
  club.transferBudget -= offer;
  player.clubId = club.id;
  delete player.contractTerms;
  refreshPlayerRelationships(next);
  player.contractYears = terms?.years ?? 3;
  player.wage = terms?.weeklyWage ?? Math.max(player.wage, Math.round(player.overall * 48));
  player.contractRole = terms?.squadRole ?? defaultContractSquadRole(player);
  player.morale = 82;
  player.managerRapport = Math.max(66, player.managerRapport ?? 58);
  player.clubHistory ??= [];
  player.clubHistory.forEach((record) => { if (record.toSeason === null) record.toSeason = next.season; });
  player.clubHistory.push({ clubId: club.id, clubName: club.name, country: club.country, fromSeason: next.season, toSeason: null, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  if (upfrontFee > 0) next.finance.unshift({ date: "Today", label: `Transfer fee · ${player.name}`, amount: -upfrontFee });
  if (bonus > 0) next.finance.unshift({ date: "Today", label: `Signing bonus · ${player.name}`, amount: -bonus });
  const transfer: TransferRecord = {
    id: `manager-transfer-s${next.season}-r${next.round}-${player.id}`,
    season: next.season,
    playerId: player.id,
    playerName: player.name,
    fromClubId: previousClub?.id ?? null,
    fromClubName: previousClub?.name ?? "Free agent",
    toClubId: club.id,
    toClubName: club.name,
    fee: offer,
    upfrontFee,
    deferredFee,
    installments: deferredFee > 0 ? installments : 0,
    date: "Today",
  };
  next.transferHistory ??= [];
  next.transferHistory.push(transfer);
  const completedTrial = getPlayerTrial(next, player.id);
  if (completedTrial?.status === "Complete") completedTrial.status = "Signed";
  if (previousClub && deferredFee > 0) {
    const regularInstallment = Math.floor(deferredFee / installments);
    next.transferInstallments ??= [];
    next.transferInstallments.push({
      id: transfer.id,
      playerId: player.id,
      playerName: player.name,
      buyerClubId: club.id,
      sellerClubId: previousClub.id,
      installmentAmount: regularInstallment,
      finalInstallmentAmount: deferredFee - regularInstallment * (installments - 1),
      installmentsRemaining: installments,
      nextDueDate: addCalendarDays(getCalendarDate(next), 30),
    });
  }
  const feeDetails = deferredFee > 0 ? `${formatMoney(upfrontFee)} upfront and ${installments} monthly instalments totalling ${formatMoney(deferredFee)}` : `a ${formatMoney(offer)} fee`;
  next.news.unshift({ id: transfer.id, date: "Today", headline: `${player.name} joins ${club.name}`, body: `${previousClub ? `${previousClub.name} agree ${feeDetails}` : "The free agent signs"}. The player agrees a ${player.contractYears}-year deal at ${formatMoney(player.wage, true)} per week as a ${player.contractRole.toLowerCase()}.`, type: "transfer" });
  next.news = next.news.slice(0, 28);
  return next;
}

export function getContractDemand(career: Career, playerId: string): PlayerContractDemand | null {
  const player = career.players.find((item) => item.id === playerId && item.clubId === career.clubId && item.age >= 16 && !(career.playerLoans ?? []).some((loan) => loan.playerId === item.id && loan.status === "Active"));
  if (!player) return null;
  const role = player.contractRole ?? defaultContractSquadRole(player);
  const growthPremium = Math.max(0, player.potential - player.overall) * (player.age < 24 ? 13 : 6);
  const personalityPremium = player.personality === "Ambitious" ? 1.12 : player.personality === "Natural leader" ? 1.07 : player.personality === "Team-first" ? 0.97 : 1;
  const contractPremium = player.contractYears <= 1 ? 1.1 : player.contractYears === 2 ? 1.04 : 1;
  const relationshipPremium = (player.managerRapport ?? 58) < 35 ? 1.07 : player.morale < 40 ? 1.04 : 1;
  const ageFactor = player.age > 32 ? 0.92 : player.age < 21 ? 1.05 : 1;
  const wageBase = Math.max(player.wage, player.overall * 44 + growthPremium);
  const weeklyWage = Math.max(player.wage, Math.round(wageBase * personalityPremium * contractPremium * relationshipPremium * ageFactor / 100) * 100);
  const years = player.age <= 20 ? 4 : player.age <= 25 ? (player.personality === "Ambitious" ? 4 : 3) : player.age <= 30 ? 2 : 1;
  const signingBonus = Math.round(weeklyWage * (player.personality === "Ambitious" ? 8 : player.personality === "Natural leader" ? 5 : 3) / 100) * 100;
  const agentFee = Math.round(weeklyWage * 2 / 100) * 100;
  const appearanceBonus = Math.round(weeklyWage * 0.14 / 100) * 100;
  const goalBonus = Math.round(weeklyWage * (player.position === "FWD" ? 0.42 : player.position === "MID" ? 0.3 : 0.2) / 100) * 100;
  const assistBonus = Math.round(weeklyWage * (player.position === "MID" ? 0.28 : 0.2) / 100) * 100;
  const cleanSheetBonus = player.position === "GK" || player.position === "DEF" ? Math.round(weeklyWage * 0.22 / 100) * 100 : 0;
  const loyaltyBonus = years > 1 ? Math.round(weeklyWage * 3) : 0;
  const annualWageRisePercent = years > 1 ? 3 : 0;
  const reason = player.personality === "Ambitious"
    ? "Ambition raises the wage and squad-status expectations."
    : player.personality === "Natural leader"
      ? "The player values leadership status and a secure role."
      : player.age <= 21
        ? "A young player values a longer development pathway."
        : player.age > 31
          ? "At this stage of their career, the player prefers a shorter commitment."
          : "Form, current wages and the promised squad role shape the request.";
  return { weeklyWage, years, squadRole: role, signingBonus, agentFee, appearanceBonus, goalBonus, assistBonus, cleanSheetBonus, loyaltyBonus, annualWageRisePercent, relegationWageDropPercent: 0, releaseClause: 0, reason };
}

export function getTransferPlayer(career: Career, playerId: string): Player | null {
  const careerPlayer = career.players.find((item) => item.id === playerId);
  if (careerPlayer) return careerPlayer;
  const worldPlayer = getWorldPlayerDetails(playerId);
  return worldPlayer ? worldPlayerToPlayer(worldPlayer) : null;
}

export function getActivePlayerLoans(career: Career, clubId = career.clubId) {
  return (career.playerLoans ?? []).filter((loan) => loan.status === "Active" && (loan.parentClubId === clubId || loan.loanClubId === clubId));
}

export type PlayerLoanMonitoringReport = {
  appearances: number;
  goals: number;
  expectedAppearances: number;
  elapsedRounds: number;
  remainingRounds: number;
  developmentChange: number | null;
  morale: number;
  injury: string | null;
  injuryWeeksRemaining: number;
  trainingFocus: string;
  trainingQuality: number;
  status: "early" | "on-track" | "review";
  recommendationTitle: string;
  recommendation: string;
};

/** Builds a current parent-club view from the live player record and agreed loan terms. */
export function getPlayerLoanMonitoringReport(career: Career, loan: PlayerLoan): PlayerLoanMonitoringReport | null {
  const player = career.players.find((item) => item.id === loan.playerId);
  const borrower = career.clubs.find((club) => club.id === loan.loanClubId);
  if (!player || !borrower) return null;

  const roundsPerSeason = Math.max(1, leagueDefinition(borrower.leagueId).rounds);
  const durationRounds = Math.max(1, (loan.endSeason - loan.startSeason) * roundsPerSeason + loan.endRound - loan.startRound);
  const elapsedRounds = Math.max(0, Math.min(durationRounds,
    (career.season - loan.startSeason) * roundsPerSeason + career.round - loan.startRound));
  const remainingRounds = Math.max(0, durationRounds - elapsedRounds);
  const expectedShare: Record<LoanPlayingTimeExpectation, number> = {
    "Development minutes": .35,
    Rotation: .55,
    "Regular starter": .78,
    "Key player": .92,
  };
  const expectedAppearances = Math.round(elapsedRounds * expectedShare[loan.expectedPlayingTime ?? "Rotation"] * 10) / 10;
  const appearances = loan.appearances ?? Math.max(0, (player.seasonStats?.appearances ?? 0) - (loan.startAppearances ?? 0));
  const goals = loan.goals ?? Math.max(0, (player.seasonStats?.goals ?? 0) - (loan.startGoals ?? 0));
  const developmentChange = Number.isFinite(loan.startOverall) ? player.overall - loan.startOverall! : null;
  const injuryWeeksRemaining = Math.max(0, player.injuryWeeksRemaining ?? 0);
  const standards = getClubProfessionalStandards(career, borrower.id);
  const facilityTraining = borrower.trainingLevel * 1.1
    + (borrower.stadium.trainingCentreLevel ?? 0) * .9
    + (borrower.stadium.trainingPitchesLevel ?? 0) * .7;
  const trainingQuality = Math.max(0, Math.min(100, Math.round(standards.coachingQuality * .58 + facilityTraining)));
  const minutesReviewDue = elapsedRounds >= Math.max(3, Math.ceil(durationRounds * .25));
  const belowAgreedMinutes = minutesReviewDue && expectedAppearances >= 2 && appearances < expectedAppearances * .6;
  let status: PlayerLoanMonitoringReport["status"] = elapsedRounds < 2 ? "early" : "on-track";
  let recommendationTitle = elapsedRounds < 2 ? "First report due after more match action" : "Progress is within the agreed plan";
  let recommendation = elapsedRounds < 2
    ? "The loan has just started. The next report will compare appearances with the player's agreed role."
    : "Review the player's minutes, wellbeing and training environment as the loan continues.";

  if (injuryWeeksRemaining > 0) {
    status = "review";
    recommendationTitle = "Medical follow-up needed";
    recommendation = `${player.injury ?? "An injury"} is expected to keep the player out for about ${injuryWeeksRemaining} week${injuryWeeksRemaining === 1 ? "" : "s"}. Check the borrower's recovery plan before discussing a recall.`;
  } else if (player.morale < 35) {
    status = "review";
    recommendationTitle = "Wellbeing has fallen";
    recommendation = "Morale is low. Ask the borrowing club how the player's role and support are being managed before the situation worsens.";
  } else if (belowAgreedMinutes) {
    status = "review";
    recommendationTitle = "Playing time is below the agreement";
    recommendation = `The player has made ${appearances} appearance${appearances === 1 ? "" : "s"} against an estimated ${Math.round(expectedAppearances)} expected by now. Contact the borrower about a clearer route into the team or consider a permitted recall.`;
  } else if (developmentChange !== null && developmentChange <= -2) {
    status = "review";
    recommendationTitle = "Development has dipped";
    recommendation = `Overall ability is down ${Math.abs(developmentChange)} points since the loan began. Review match exposure, training and wellbeing before the next report.`;
  }

  return {
    appearances,
    goals,
    expectedAppearances,
    elapsedRounds,
    remainingRounds,
    developmentChange,
    morale: player.morale,
    injury: player.injury ?? null,
    injuryWeeksRemaining,
    trainingFocus: player.trainingFocus,
    trainingQuality,
    status,
    recommendationTitle,
    recommendation,
  };
}

function addManagedParentLoanReports(career: Career) {
  const reports: { loan: PlayerLoan; report: PlayerLoanMonitoringReport }[] = [];
  for (const loan of career.playerLoans ?? []) {
    if (loan.status !== "Active" || loan.parentClubId !== career.clubId) continue;
    const report = getPlayerLoanMonitoringReport(career, loan);
    if (!report || report.elapsedRounds < 1 || report.elapsedRounds % 4 !== 0
      || loan.lastReportElapsedRounds === report.elapsedRounds) continue;
    loan.lastReportElapsedRounds = report.elapsedRounds;
    reports.push({ loan, report });
  }
  if (!reports.length) return;
  const seasonRound = `s${career.season}-r${career.round}`;
  career.news.unshift({
    id: `loan-monitoring-${career.clubId}-${seasonRound}`,
    date: dateLabel(getCalendarDate(career)),
    headline: reports.length === 1 ? `Loan check-in: ${reports[0].loan.playerName}` : `Loan development review · ${reports.length} players`,
    body: reports.map(({ loan, report }) => `${loan.playerName} at ${loan.loanClubName}: ${report.appearances} appearance${report.appearances === 1 ? "" : "s"} from an estimated ${Math.round(report.expectedAppearances)} expected, ${report.developmentChange === null ? "development baseline unavailable" : `${report.developmentChange >= 0 ? "+" : ""}${report.developmentChange} OVR`}, morale ${report.morale}/100, ${report.injuryWeeksRemaining ? `${report.injury ?? "Injured"} · ${report.injuryWeeksRemaining}w remaining` : "fit"}; ${report.trainingFocus} work plan in a ${report.trainingQuality}/100 training environment. ${report.recommendationTitle}.`).join(" "),
    type: "club",
    source: "Loan monitoring",
    inboxCategory: "Player welfare",
    inboxRoute: "squad",
    inboxPriority: "Update",
    relatedPlayerIds: reports.map(({ loan }) => loan.playerId),
    relatedClubIds: [...new Set(reports.map(({ loan }) => loan.loanClubId))],
  });
  career.news = career.news.slice(0, 28);
}

export function getLoanDestinationOptions(career: Career, playerId: string) {
  const player = career.players.find((item) => item.id === playerId);
  if (!player || player.clubId !== career.clubId || player.age < 16 || player.contractYears < 1 || career.lineup.includes(playerId)) return [];
  const parent = career.clubs.find((club) => club.id === player.clubId);
  if (!parent || parent.captainId === playerId || (career.playerLoans ?? []).some((loan) => loan.playerId === playerId && loan.status === "Active")) return [];
  return career.clubs.filter((club) => club.id !== parent.id && career.players.filter((item) => item.clubId === club.id && item.age >= 18).length < 38)
    .sort((a, b) => b.reputation - a.reputation || a.name.localeCompare(b.name))
    .map((club) => ({ id: club.id, name: club.name, league: leagueDefinition(club.leagueId).name, reputation: club.reputation, squadSize: career.players.filter((playerItem) => playerItem.clubId === club.id && playerItem.age >= 18).length }));
}

function closeClubRecord(player: Player, clubId: string, season: number) {
  player.clubHistory ??= [];
  player.clubHistory.forEach((record) => {
    if (record.clubId === clubId && record.toSeason === null) record.toSeason = Math.max(record.fromSeason, season);
  });
}

export function negotiatePlayerLoan(career: Career, playerId: string, offer: PlayerLoanOffer): PlayerLoanNegotiation {
  const player = career.players.find((item) => item.id === playerId);
  const parent = player?.clubId ? career.clubs.find((club) => club.id === player.clubId) : null;
  const borrower = career.clubs.find((club) => club.id === offer.loanClubId);
  const isLender = Boolean(parent && parent.id === career.clubId);
  const isBorrower = offer.loanClubId === career.clubId;
  const activeLoan = (career.playerLoans ?? []).some((loan) => loan.playerId === playerId && loan.status === "Active");
  if (!player || !parent || !borrower || (!isLender && !isBorrower) || parent.id === borrower.id || player.age < 16 || player.contractYears < 1 || activeLoan
    || !Number.isFinite(offer.loanFee) || offer.loanFee < 0 || !Number.isFinite(offer.wageContributionPercent) || offer.wageContributionPercent < 0 || offer.wageContributionPercent > 100
    || !Number.isInteger(offer.durationRounds) || offer.durationRounds < 1 || !Number.isInteger(offer.loanFee)
    || (offer.expectedPlayingTime !== undefined && !LOAN_PLAYING_TIME_EXPECTATIONS.includes(offer.expectedPlayingTime))
    || (offer.expectedPosition !== undefined && !["GK", "DEF", "MID", "FWD"].includes(offer.expectedPosition))
    || (offer.purchaseOptionFee !== undefined && (!Number.isSafeInteger(offer.purchaseOptionFee) || offer.purchaseOptionFee <= 0 || offer.purchaseOptionFee > 1_000_000_000))) {
    return { career, status: "rejected", message: "A loan needs an eligible contracted player, a valid club, wage share, fee and duration." };
  }
  if (player.age < 18 && parent.country !== borrower.country) {
    return { career, status: "rejected", message: "Players under 18 can only move on loan within their current country." };
  }
  if (isLender && (career.lineup.includes(playerId) || parent.captainId === playerId || player.age < 16)) {
    return { career, status: "rejected", message: "Remove this player from the starting XI and leadership group before offering them out; players under 16 cannot be loaned." };
  }
  if (isBorrower && !getScoutingReport(career, playerId)) {
    return { career, status: "rejected", message: "Commission a scouting report before discussing a loan for this player." };
  }
  if (isBorrower && player.clubId === career.clubId) {
    return { career, status: "rejected", message: "This player is already registered with your club." };
  }
  const league = leagueDefinition(getClub(career).leagueId);
  const remainingRounds = Math.max(1, league.rounds - career.round + 1);
  if (offer.durationRounds > remainingRounds || career.round > league.rounds) {
    return { career, status: "rejected", message: "The loan duration must end before this season's final league match." };
  }
  const requestedFee = Math.max(5_000, Math.round(player.value * 0.012 / 1_000) * 1_000);
  const requestedShare = player.age <= 21 ? 35 : 50;
  const minimumPurchaseOptionFee = Math.max(10_000, Math.round(player.value * 1.25 / 10_000) * 10_000);
  const counterOffer: PlayerLoanOffer = {
    loanClubId: offer.loanClubId,
    loanFee: requestedFee,
    wageContributionPercent: Math.max(requestedShare, offer.wageContributionPercent),
    durationRounds: Math.min(offer.durationRounds, remainingRounds),
    ...(offer.expectedPlayingTime ? { expectedPlayingTime: offer.expectedPlayingTime } : {}),
    ...(offer.expectedPosition ? { expectedPosition: offer.expectedPosition } : {}),
    ...(offer.purchaseOptionFee ? { purchaseOptionFee: Math.max(minimumPurchaseOptionFee, offer.purchaseOptionFee) } : {}),
  };
  const feeOkay = offer.loanFee >= requestedFee;
  const shareOkay = offer.wageContributionPercent >= requestedShare;
  const optionTooLow = Boolean(offer.purchaseOptionFee && offer.purchaseOptionFee < minimumPurchaseOptionFee);
  if (optionTooLow) {
    if (offer.purchaseOptionFee! >= minimumPurchaseOptionFee * 0.7) {
      return { career, status: "countered", counterOffer, message: `${parent.name} will only include a purchase option of at least ${formatMoney(minimumPurchaseOptionFee)}.` };
    }
    return { career, status: "rejected", message: `${parent.name} reject the purchase option. Their minimum is ${formatMoney(minimumPurchaseOptionFee)}.` };
  }
  if (!feeOkay || !shareOkay) {
    if (offer.loanFee >= requestedFee * 0.55 && offer.wageContributionPercent >= requestedShare * 0.55) {
      return { career, status: "countered", counterOffer, message: `${parent.name} want a ${formatMoney(requestedFee)} loan fee and at least ${requestedShare}% of the player's wages.` };
    }
    return { career, status: "rejected", message: `${parent.name} reject the loan terms. Their minimum is ${formatMoney(requestedFee)} with a ${requestedShare}% wage contribution.` };
  }
  const userClub = getClub(career);
  if (isBorrower && (offer.loanFee > userClub.transferBudget || offer.loanFee > userClub.balance)) {
    return { career, status: "rejected", message: "The loan fee is above the club's available transfer budget or cash balance." };
  }
  if (isLender && (offer.loanFee > borrower.transferBudget || offer.loanFee > borrower.balance)) {
    return { career, status: "rejected", message: `${borrower.name} cannot cover the loan fee from its current funds.` };
  }
  const next: Career = structuredClone(career);
  const loanPlayer = next.players.find((item) => item.id === playerId)!;
  const nextParent = next.clubs.find((club) => club.id === parent.id)!;
  const nextBorrower = next.clubs.find((club) => club.id === borrower.id)!;
  closeClubRecord(loanPlayer, nextParent.id, next.season);
  loanPlayer.clubId = nextBorrower.id;
  loanPlayer.clubHistory!.push({ clubId: nextBorrower.id, clubName: nextBorrower.name, country: nextBorrower.country, fromSeason: next.season, toSeason: null, squadLevel: loanPlayer.squadLevel ?? squadLevelForAge(loanPlayer.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  const loanId = `loan-${next.id}-s${next.season}-r${next.round}-${playerId}-${(next.playerLoans ?? []).length + 1}`;
  const loan: PlayerLoan = {
    id: loanId, playerId, playerName: loanPlayer.name,
    parentClubId: nextParent.id, parentClubName: nextParent.name, loanClubId: nextBorrower.id, loanClubName: nextBorrower.name,
    startSeason: next.season, startRound: next.round, endSeason: next.season, endRound: next.round + offer.durationRounds - 1,
    loanFee: offer.loanFee, wageContributionPercent: offer.wageContributionPercent, status: "Active",
    ...(offer.expectedPlayingTime ? { expectedPlayingTime: offer.expectedPlayingTime } : {}),
    ...(offer.expectedPosition ? { expectedPosition: offer.expectedPosition } : {}),
    ...(offer.purchaseOptionFee ? { purchaseOptionFee: offer.purchaseOptionFee } : {}),
    startAppearances: loanPlayer.seasonStats?.appearances ?? 0, startGoals: loanPlayer.seasonStats?.goals ?? 0,
    startOverall: loanPlayer.overall,
  };
  next.playerLoans ??= [];
  next.playerLoans.push(loan);
  nextParent.balance += offer.loanFee;
  nextParent.transferBudget += Math.round(offer.loanFee * 0.1);
  nextBorrower.balance -= offer.loanFee;
  nextBorrower.transferBudget = Math.max(0, nextBorrower.transferBudget - offer.loanFee);
  next.finance.unshift({ date: "Today", label: `Loan fee · ${loanPlayer.name}`, amount: isLender ? offer.loanFee : -offer.loanFee });
  refreshPlayerRelationships(next);
  next.news.unshift({ id: loanId, date: "Today", headline: `${loanPlayer.name} joins ${nextBorrower.name} on loan`, body: `${nextParent.name} agree a ${loan.endRound - loan.startRound + 1}-matchday loan with a ${offer.loanFee ? formatMoney(offer.loanFee) + " fee" : "no fee"}. ${nextBorrower.name} cover ${offer.wageContributionPercent}% of the player's wages.${loan.expectedPlayingTime ? ` The agreed role is ${loan.expectedPlayingTime.toLowerCase()}${loan.expectedPosition ? ` at ${loan.expectedPosition}` : ""}.` : ""}${loan.purchaseOptionFee ? ` A purchase option is set at ${formatMoney(loan.purchaseOptionFee)}.` : ""}`, type: "transfer" });
  next.news = next.news.slice(0, 28);
  return { career: next, status: "accepted", message: `${loanPlayer.name} joins ${nextBorrower.name} on loan until matchday ${loan.endRound}.` };
}

function closePlayerLoan(career: Career, loan: PlayerLoan, reason: "Completed" | "Recalled" | "Returned" | "Released") {
  const player = career.players.find((item) => item.id === loan.playerId);
  if (!player) return;
  const parent = career.clubs.find((club) => club.id === loan.parentClubId);
  const loanClub = career.clubs.find((club) => club.id === loan.loanClubId);
  const stats = player.seasonStats ?? emptyPlayerStats();
  loan.appearances = Math.max(0, stats.appearances - (loan.startAppearances ?? 0));
  loan.goals = Math.max(0, stats.goals - (loan.startGoals ?? 0));
  loan.status = reason;
  loan.returnSeason = career.season;
  loan.returnReason = reason === "Completed" ? "Agreed loan period ended" : reason === "Recalled" ? "Recalled by parent club" : reason === "Released" ? "Parent club contract ended" : "Returned early by borrowing club";
  closeClubRecord(player, loan.loanClubId, reason === "Completed" ? loan.endSeason : career.season);
  const borrower = career.clubs.find((club) => club.id === loan.loanClubId);
  if (borrower?.captainId === player.id) borrower.captainId = initialLeader(loanClub?.id ?? "", career.players, player.id)?.id;
  if (borrower?.viceCaptainId === player.id) borrower.viceCaptainId = initialLeader(loanClub?.id ?? "", career.players, borrower.captainId)?.id;
  player.clubId = reason === "Released" || !parent || player.contractYears <= 0 ? null : parent.id;
  if (player.clubId && parent) {
    player.clubHistory!.push({ clubId: parent.id, clubName: parent.name, country: parent.country, fromSeason: career.season, toSeason: null, squadLevel: player.squadLevel ?? squadLevelForAge(player.age), appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  }
  if (career.clubId === loan.loanClubId) career.lineup = createStartingXI(career.players, career.clubId, career.formation);
  career.news.unshift({ id: `${loan.id}-${reason.toLowerCase()}-s${career.season}-r${career.round}`, date: "Today", headline: reason === "Completed" ? `${player.name} returns from loan` : `${player.name}'s loan ends`, body: reason === "Released" ? `${player.name} becomes a free agent after their parent club contract expires.` : `${player.name} returns to ${parent?.name ?? "free agency"} after ${loan.appearances} appearances and ${loan.goals} goals for ${loanClub?.name ?? loan.loanClubName}.`, type: "transfer" });
  career.news = career.news.slice(0, 28);
}

export function endPlayerLoan(career: Career, loanId: string) {
  const next: Career = structuredClone(career);
  const loan = (next.playerLoans ?? []).find((item) => item.id === loanId && item.status === "Active");
  if (!loan || (loan.parentClubId !== next.clubId && loan.loanClubId !== next.clubId)) return career;
  closePlayerLoan(next, loan, loan.parentClubId === next.clubId ? "Recalled" : "Returned");
  refreshPlayerRelationships(next);
  return next;
}

/** Exercise a pre-agreed loan purchase option for the managed borrowing club. */
export function exercisePlayerLoanPurchaseOption(career: Career, loanId: string) {
  const loan = (career.playerLoans ?? []).find((item) => item.id === loanId && item.status === "Active" && item.loanClubId === career.clubId);
  const fee = loan?.purchaseOptionFee;
  if (!loan || fee === undefined || !Number.isSafeInteger(fee) || fee <= 0) return career;
  const player = career.players.find((item) => item.id === loan.playerId && item.clubId === loan.loanClubId);
  const parent = career.clubs.find((item) => item.id === loan.parentClubId);
  const borrower = career.clubs.find((item) => item.id === loan.loanClubId);
  if (!player || !parent || !borrower || player.age < 16 || (player.age < 18 && parent.country !== borrower.country)
    || borrower.balance < fee || borrower.transferBudget < fee) return career;

  const next: Career = structuredClone(career);
  const nextLoan = next.playerLoans!.find((item) => item.id === loanId)!;
  const nextPlayer = next.players.find((item) => item.id === loan.playerId)!;
  const nextParent = next.clubs.find((item) => item.id === loan.parentClubId)!;
  const nextBorrower = next.clubs.find((item) => item.id === loan.loanClubId)!;
  nextLoan.status = "Purchased";
  nextLoan.returnSeason = next.season;
  nextLoan.returnReason = "Purchase option exercised by borrowing club";
  nextParent.balance += fee;
  nextParent.transferBudget += Math.round(fee * 0.65);
  nextBorrower.balance -= fee;
  nextBorrower.transferBudget = Math.max(0, nextBorrower.transferBudget - fee);
  next.transferHistory ??= [];
  next.transferHistory.push({
    id: `loan-option-${nextLoan.id}`,
    season: next.season,
    playerId: nextPlayer.id,
    playerName: nextPlayer.name,
    fromClubId: nextParent.id,
    fromClubName: nextParent.name,
    toClubId: nextBorrower.id,
    toClubName: nextBorrower.name,
    fee,
    date: dateLabel(getCalendarDate(next)),
  });
  next.finance.unshift({ date: "Today", label: `Loan purchase · ${nextPlayer.name}`, amount: -fee });
  next.news.unshift({ id: `loan-option-${nextLoan.id}`, date: dateLabel(getCalendarDate(next)), headline: `${nextBorrower.name} exercise the purchase option for ${nextPlayer.name}`, body: `${nextBorrower.name} complete the permanent move from ${nextParent.name} for ${formatMoney(fee)}. The transfer is recorded once and the loan wage split ends.`, type: "transfer", relatedPlayerIds: [nextPlayer.id], relatedClubIds: [nextParent.id, nextBorrower.id] });
  next.news = next.news.slice(0, 28);
  refreshPlayerRelationships(next);
  return next;
}

function settleDuePlayerLoans(career: Career) {
  for (const loan of career.playerLoans ?? []) {
    if (loan.status !== "Active" || loan.endSeason > career.season || (loan.endSeason === career.season && career.round <= loan.endRound)) continue;
    const player = career.players.find((item) => item.id === loan.playerId);
    closePlayerLoan(career, loan, !player || player.age >= 36 || player.contractYears <= 0 ? "Released" : "Completed");
  }
  refreshPlayerRelationships(career);
}

export function getTransferDemand(career: Career, playerId: string): PlayerTransferDemand | null {
  if (!getScoutingReport(career, playerId) || (career.playerLoans ?? []).some((loan) => loan.playerId === playerId && loan.status === "Active")) return null;
  const player = getTransferPlayer(career, playerId);
  if (!player || player.age < 18 || player.clubId === career.clubId) return null;
  const seller = player.clubId ? career.clubs.find((club) => club.id === player.clubId) : null;
  if (player.clubId && !seller) return null;
  const expiringDiscount = player.contractYears <= 1 ? 0.72 : player.contractYears === 2 ? 0.84 : player.contractYears >= 4 ? 0.98 : 0.91;
  const veteranDiscount = player.age >= 31 ? 0.78 : 1;
  const financialPressure = seller && seller.balance < 350_000 ? 0.88 : 1;
  const starPremium = seller && player.overall >= seller.reputation + 18 ? 1.1 : 1;
  const fee = seller ? Math.max(10_000, Math.round(player.value * expiringDiscount * veteranDiscount * financialPressure * starPremium / 1_000) * 1_000) : 0;
  const growthPremium = Math.max(0, player.potential - player.overall) * (player.age < 24 ? 13 : 6);
  const personalityPremium = player.personality === "Ambitious" ? 1.12 : player.personality === "Natural leader" ? 1.07 : player.personality === "Team-first" ? 0.97 : 1;
  const weeklyWage = Math.max(player.wage, Math.round(Math.max(player.overall * 44 + growthPremium, player.wage) * personalityPremium / 100) * 100);
  const years = player.age <= 20 ? 4 : player.age <= 25 ? 3 : player.age <= 30 ? 2 : 1;
  const role = player.contractRole ?? defaultContractSquadRole(player);
  const signingBonus = Math.round(weeklyWage * (player.personality === "Ambitious" ? 8 : 5) / 100) * 100;
  const reason = seller
    ? seller.name + " value the player at " + formatMoney(fee) + (player.contractYears <= 1 ? " because the current deal is nearing expiry" : player.contractYears >= 4 ? " with several years left on the current deal" : "") + ". The player wants a " + years + "-year deal as " + role.toLowerCase() + "."
    : "The free agent is looking for a " + years + "-year deal as " + role.toLowerCase() + ", with a signing bonus to complete the move.";
  return { fee, weeklyWage, years, squadRole: role, signingBonus, sellerClubName: seller?.name ?? "Free agent", reason };
}

export function negotiateTransferOffer(career: Career, playerId: string, offer: PlayerTransferOffer): PlayerTransferNegotiation {
  const player = getTransferPlayer(career, playerId);
  const demand = getTransferDemand(career, playerId);
  if (!player || !demand || !["Prospect", "Rotation", "First team", "Important", "Star"].includes(offer.squadRole)
    || !Number.isFinite(offer.fee) || offer.fee < 0 || !Number.isFinite(offer.weeklyWage) || offer.weeklyWage < 100
    || !Number.isInteger(offer.years) || offer.years < 1 || offer.years > 5 || !Number.isFinite(offer.signingBonus) || offer.signingBonus < 0
    || (offer.upfrontPercent !== undefined && (!Number.isInteger(offer.upfrontPercent) || offer.upfrontPercent < 0 || offer.upfrontPercent > 100))
    || (offer.installments !== undefined && (!Number.isInteger(offer.installments) || offer.installments < 0 || offer.installments > 12))) {
    return { career, status: "rejected", message: "This bid needs a valid transfer fee, wage, one-to-five-year contract, squad role and signing bonus." };
  }
  const club = getClub(career);
  const upfrontFee = Math.round(offer.fee * (offer.upfrontPercent ?? 100) / 100);
  const deferredFee = offer.fee - upfrontFee;
  const installmentCount = offer.installments ?? 0;
  if ((deferredFee > 0 && (installmentCount < 1 || Math.floor(deferredFee / installmentCount) < 1)) || (installmentCount > 0 && deferredFee === 0)) {
    return { career, status: "rejected", message: "Set a valid monthly payment count for the deferred part of the fee." };
  }
  if (offer.fee > club.transferBudget) return { career, status: "rejected", message: "The transfer fee is above the club's remaining transfer budget." };
  if (upfrontFee + offer.signingBonus > club.balance) return { career, status: "rejected", message: "The club cannot cover the upfront fee and signing bonus from its current balance." };

  const seller = player.clubId ? career.clubs.find((item) => item.id === player.clubId) : null;
  if (!seller && offer.fee > 0) return { career, status: "rejected", message: "A free agent has no selling club, so the transfer fee must be zero." };
  if (seller && offer.fee < demand.fee) {
    if (offer.fee >= demand.fee * 0.62) {
      const counterOffer = { ...offer, fee: demand.fee };
      return { career, status: "countered", counterOffer, message: seller.name + " reject the opening bid and counter at " + formatMoney(demand.fee) + "." };
    }
    return { career, status: "rejected", message: seller.name + " turn down the bid. Their current valuation is " + formatMoney(demand.fee) + "." };
  }

  const effectivePay = offer.weeklyWage + offer.signingBonus / Math.max(52, offer.years * 52);
  const payRatio = effectivePay / Math.max(1, demand.weeklyWage);
  const roleGap = CONTRACT_ROLE_LEVEL[offer.squadRole] - CONTRACT_ROLE_LEVEL[demand.squadRole];
  const termGap = offer.years - demand.years;
  const payScore = Math.max(-55, Math.min(22, (payRatio - 1) * 90));
  const roleScore = roleGap >= 0 ? roleGap * 9 : roleGap * 14;
  const termScore = termGap >= 0 ? Math.min(8, termGap * 2) : termGap * 5;
  const personalityScore = player.personality === "Team-first" ? 4 : player.personality === "Professional" ? 3 : player.personality === "Natural leader" ? 2 : player.personality === "Ambitious" ? -5 : player.personality === "Fiery" ? -2 : 0;
  const willingness = Math.max(0, Math.min(100, Math.round(68 + payScore + roleScore + termScore + personalityScore)));
  if (payRatio < 0.8 || willingness < 60) {
    if (payRatio < 0.55 && roleGap < -1) return { career, status: "rejected", message: player.name + " and their representative reject the personal terms." };
    const counterOffer: PlayerTransferOffer = {
      ...offer,
      weeklyWage: Math.max(demand.weeklyWage, offer.weeklyWage),
      years: termGap < 0 ? demand.years : offer.years,
      squadRole: roleGap < 0 ? demand.squadRole : offer.squadRole,
      signingBonus: Math.max(demand.signingBonus, offer.signingBonus),
    };
    return { career, status: "countered", counterOffer, message: player.name + "'s representative counter with improved pay, contract length or squad status." };
  }

  const next = buyPlayer(career, playerId, offer.fee, offer);
  if (next === career) return { career, status: "rejected", message: "The transfer could not be completed with the club's available funds." };
  return { career: next, status: "accepted", message: player.name + " agrees the move to " + club.name + " on a " + offer.years + "-year deal." };
}

export function canOpenContractTalks(career: Career, playerId: string) {
  const player = career.players.find((item) => item.id === playerId && item.clubId === career.clubId);
  return Boolean(player && player.age >= 16 && !(player.lastContractTalkSeason === career.season && career.round - (player.lastContractTalkRound ?? career.round) < 3));
}

function makePlayerContractTerms(clubId: string, season: number, offer: PlayerContractOffer): PlayerContractTerms {
  return {
    clubId,
    signedSeason: season,
    loyaltyPaidThroughSeason: season - 1,
    agentFee: offer.agentFee ?? 0,
    appearanceBonus: offer.appearanceBonus ?? 0,
    goalBonus: offer.goalBonus ?? 0,
    assistBonus: offer.assistBonus ?? 0,
    cleanSheetBonus: offer.cleanSheetBonus ?? 0,
    loyaltyBonus: offer.loyaltyBonus ?? 0,
    annualWageRisePercent: offer.annualWageRisePercent ?? 0,
    relegationWageDropPercent: offer.relegationWageDropPercent ?? 0,
    releaseClause: offer.releaseClause ?? 0,
  };
}

export function negotiatePlayerContract(career: Career, playerId: string, offer: PlayerContractOffer): PlayerContractNegotiation {
  const player = career.players.find((item) => item.id === playerId && item.clubId === career.clubId && item.age >= 16);
  const demand = getContractDemand(career, playerId);
  const moneyTerms = [offer.agentFee ?? 0, offer.appearanceBonus ?? 0, offer.goalBonus ?? 0, offer.assistBonus ?? 0, offer.cleanSheetBonus ?? 0, offer.loyaltyBonus ?? 0, offer.releaseClause ?? 0];
  if (!player || !demand || !["Prospect", "Rotation", "First team", "Important", "Star"].includes(offer.squadRole)
    || !Number.isFinite(offer.weeklyWage) || offer.weeklyWage < 100 || !Number.isInteger(offer.years) || offer.years < 1 || offer.years > 5
    || !Number.isFinite(offer.signingBonus) || offer.signingBonus < 0 || moneyTerms.some((amount) => !Number.isSafeInteger(amount) || amount < 0 || amount > 100_000_000)
    || !Number.isInteger(offer.annualWageRisePercent ?? 0) || (offer.annualWageRisePercent ?? 0) < 0 || (offer.annualWageRisePercent ?? 0) > 15
    || !Number.isInteger(offer.relegationWageDropPercent ?? 0) || (offer.relegationWageDropPercent ?? 0) < 0 || (offer.relegationWageDropPercent ?? 0) > 50) {
    return { career, accepted: false, willingness: 0, message: "The offer needs valid wages, contract terms, bonuses and fee clauses." };
  }
  if (!canOpenContractTalks(career, playerId)) {
    return { career, accepted: false, willingness: 0, message: `${player.name} has asked for time after the last meeting. Return after three matchdays.` };
  }
  const club = getClub(career);
  const immediateFees = offer.signingBonus + (offer.agentFee ?? 0);
  if (immediateFees > club.balance) {
    return { career, accepted: false, willingness: 0, message: `The club cannot cover the ${formatMoney(immediateFees, true)} signing and agent fees from its current balance.` };
  }

  const effectiveWeeklyPay = offer.weeklyWage + offer.signingBonus / Math.max(52, offer.years * 52);
  const payRatio = effectiveWeeklyPay / Math.max(1, demand.weeklyWage);
  const roleGap = CONTRACT_ROLE_LEVEL[offer.squadRole] - CONTRACT_ROLE_LEVEL[demand.squadRole];
  const termGap = offer.years - demand.years;
  const payScore = Math.max(-55, Math.min(22, (payRatio - 1) * 90));
  const roleScore = roleGap >= 0 ? roleGap * 10 : roleGap * 15;
  const termScore = termGap >= 0 ? Math.min(8, termGap * (player.age > 31 ? -3 : 2)) : termGap * 5;
  const rapportScore = ((player.managerRapport ?? 58) - 55) * 0.18;
  const relationshipHistoryScore = (getPlayerRelationshipMemory(career, playerId).trust - 50) * 0.14;
  const personalityScore = player.personality === "Team-first" ? 4 : player.personality === "Professional" ? 3 : player.personality === "Natural leader" ? 2 : player.personality === "Ambitious" ? -5 : player.personality === "Fiery" ? -2 : 0;
  const agentScore = Math.max(-8, Math.min(8, ((offer.agentFee ?? 0) - demand.agentFee!) / Math.max(1, demand.agentFee!) * 8));
  const clauseScore = Math.max(-8, Math.min(8, (offer.annualWageRisePercent ?? 0) * 0.7 + (offer.releaseClause ? 3 : 0) - (offer.relegationWageDropPercent ?? 0) * 0.2));
  const willingness = Math.max(0, Math.min(100, Math.round(67 + payScore + roleScore + termScore + rapportScore + relationshipHistoryScore + personalityScore + agentScore + clauseScore)));
  const accepted = payRatio >= 0.8 && willingness >= 60;
  const next = structuredClone(career);
  const nextPlayer = next.players.find((item) => item.id === playerId)!;
  const nextClub = getClub(next);
  if (accepted) {
    nextPlayer.wage = Math.round(offer.weeklyWage / 10) * 10;
    nextPlayer.contractYears = offer.years;
    nextPlayer.contractRole = offer.squadRole;
    nextPlayer.contractTerms = makePlayerContractTerms(nextClub.id, next.season, offer);
    nextPlayer.morale = Math.min(100, nextPlayer.morale + 5);
    nextPlayer.managerRapport = Math.min(100, (nextPlayer.managerRapport ?? 58) + 6);
    delete nextPlayer.lastContractTalkSeason;
    delete nextPlayer.lastContractTalkRound;
    nextClub.balance -= immediateFees;
    if (offer.signingBonus > 0) next.finance.unshift({ date: "Today", label: `Contract signing bonus · ${nextPlayer.name}`, amount: -offer.signingBonus });
    if ((offer.agentFee ?? 0) > 0) next.finance.unshift({ date: "Today", label: `Agent fee · ${nextPlayer.name}`, amount: -(offer.agentFee ?? 0) });
    const terms = nextPlayer.contractTerms;
    const bonusText = [
      terms.appearanceBonus ? `${formatMoney(terms.appearanceBonus, true)} per appearance` : "",
      terms.goalBonus ? `${formatMoney(terms.goalBonus, true)} per goal` : "",
      terms.assistBonus ? `${formatMoney(terms.assistBonus, true)} per assist` : "",
      terms.cleanSheetBonus ? `${formatMoney(terms.cleanSheetBonus, true)} per clean sheet` : "",
    ].filter(Boolean).join(", ");
    next.news.unshift({ id: `player-contract-${playerId}-${next.season}-${next.round}`, date: "Today", headline: `${nextPlayer.name} commits to ${nextClub.name}`, body: `${nextPlayer.name} signs for ${offer.years} year${offer.years === 1 ? "" : "s"} on ${formatMoney(nextPlayer.wage, true)} per week as a ${offer.squadRole.toLowerCase()}. The signing bonus is ${formatMoney(offer.signingBonus, true)}; the agent receives ${formatMoney(offer.agentFee ?? 0, true)}. ${bonusText ? `Performance bonuses: ${bonusText}.` : "No performance bonuses are attached."} ${terms.annualWageRisePercent ? `Wages rise by ${terms.annualWageRisePercent}% each season.` : "There is no scheduled annual wage rise."} ${terms.releaseClause ? `The player has a ${formatMoney(terms.releaseClause, true)} release clause.` : "There is no release clause."}`, type: "club" });
    addRelationshipMemoryEvent(next, { subjectType: "Player", subjectId: nextPlayer.id, subjectName: nextPlayer.name, interaction: "Contract", outcome: "Accepted", trustDelta: 2, detail: `${nextPlayer.name} accepted a ${offer.years}-year ${offer.squadRole.toLowerCase()} contract after negotiations with ${next.manager}.` });
    next.news = next.news.slice(0, 28);
    return { career: next, accepted: true, willingness, message: `${player.name} accepts ${offer.years} year${offer.years === 1 ? "" : "s"} at ${formatMoney(nextPlayer.wage, true)} per week as a ${offer.squadRole.toLowerCase()}.` };
  }

  nextPlayer.morale = Math.max(15, nextPlayer.morale - (willingness < 40 ? 4 : 2));
  nextPlayer.managerRapport = Math.max(0, (nextPlayer.managerRapport ?? 58) - (willingness < 40 ? 5 : 3));
  nextPlayer.lastContractTalkSeason = next.season;
  nextPlayer.lastContractTalkRound = next.round;
  const reason = roleGap < 0
    ? `They want at least a ${demand.squadRole.toLowerCase()} squad role.`
    : offer.years < demand.years
      ? `They want a contract closer to ${demand.years} years.`
      : (offer.agentFee ?? 0) < demand.agentFee!
        ? `Their representative wants an agent fee of ${formatMoney(demand.agentFee!, true)}.`
      : `They are seeking at least ${formatMoney(demand.weeklyWage, true)} per week, with a ${formatMoney(demand.signingBonus, true)} signing bonus.`;
  next.news.unshift({ id: `contract-talks-${playerId}-${next.season}-${next.round}`, date: "Today", headline: `Contract talks stall with ${player.name}`, body: `${player.name} has turned down the current proposal. ${reason} The player wants time before another meeting.`, type: "press" });
  addRelationshipMemoryEvent(next, { subjectType: "Player", subjectId: nextPlayer.id, subjectName: nextPlayer.name, interaction: "Contract", outcome: "Rejected", trustDelta: -3, detail: `${nextPlayer.name} rejected a contract offer from ${next.manager}. ${reason}` });
  next.news = next.news.slice(0, 28);
  return { career: next, accepted: false, willingness, message: `${player.name} turns down the offer. ${reason} Wait three matchdays before reopening talks.` };
}

export function renewContract(career: Career, playerId: string) {
  const demand = getContractDemand(career, playerId);
  if (!demand) return career;
  return negotiatePlayerContract(career, playerId, demand).career;
}

export function sponsorProposal(career: Career) {
  const next = structuredClone(career);
  const club = getClub(next);
  const companies = ["Morrow Works", "Lumen Mobile", "Crownwell Insurance", "Northstar Energy", "Asteron Motors", "Bluehaven Bank", "Copperline Travel", "Evergreen Foods", "Foundry Cloud", "Granite Telecom", "Harbor & Heath", "Juniper Athletic", "Kestrel Sportswear", "Larkspur Hotels", "Meridian Mobility", "Redwood Brewing"];
  const slots: SponsorSlot[] = ["shirt", "stadium", "boards", "training", "academy"];
  const seed = next.season * 11 + next.round * 7 + next.news.length;
  const commercialUplift = getResponsibilityEffects(next).commercialUplift;
  club.sponsorOffers = Array.from({ length: 5 }, (_, index) => {
    const slot = slots[index];
    const company = companies[(seed + index * 3) % companies.length];
    const multiplier = slot === "shirt" ? 18000 : slot === "stadium" ? 14500 : slot === "boards" ? 8500 : 6500;
    const annual = Math.round((club.reputation * (multiplier + next.season * 180) * (0.82 + index * 0.08) * (1 + commercialUplift)) / 1000) * 1000;
    const years = 1 + ((seed + index) % 4);
    return { id: `offer-${next.season}-${seed}-${index}`, company, slot, annual, years, signingBonus: Math.round(annual * (0.12 + (index % 3) * 0.04)) };
  });
  const lead = club.sponsorOffers[0];
  club.sponsorOffer = { name: lead.company, annual: lead.annual };
  return next;
}

export function acceptSponsor(career: Career, offerId?: string) {
  const next = structuredClone(career);
  const club = getClub(next);
  const offer = club.sponsorOffers?.find((item) => item.id === offerId) ?? club.sponsorOffers?.[0];
  if (!offer && !club.sponsorOffer) return career;
  const accepted = offer ?? { id: `legacy-${Date.now()}`, company: club.sponsorOffer!.name, slot: "shirt" as SponsorSlot, annual: club.sponsorOffer!.annual, years: 2, signingBonus: 0 };
  club.sponsorContracts = (club.sponsorContracts ?? []).filter((contract) => contract.slot !== accepted.slot);
  club.sponsorContracts.push({ id: `contract-${accepted.id}`, company: accepted.company, slot: accepted.slot, annual: accepted.annual, yearsRemaining: accepted.years, signedSeason: next.season });
  if (accepted.slot === "shirt") {
    club.sponsor = accepted.company;
    club.sponsorAnnual = accepted.annual;
  }
  club.balance += accepted.signingBonus;
  next.finance.unshift({ date: "Today", label: `${accepted.slot} sponsorship signing bonus · ${accepted.company}`, amount: accepted.signingBonus });
  club.sponsorOffers = (club.sponsorOffers ?? []).filter((item) => item.id !== accepted.id);
  club.sponsorOffer = null;
  return next;
}

function isBoardRole(role: StaffRole) {
  return role === "Chairperson" || role === "Sporting Director" || role === "Finance Director" || role === "Supporter Director";
}

function responsibilityPeople(club: Club) {
  return [...(club.staff ?? []), ...(club.board ?? [])];
}

function defaultClubResponsibilities(staff: StaffMember[] = [], board: StaffMember[] = []): ClubResponsibilities {
  const people = [...staff, ...board];
  return Object.fromEntries(CLUB_RESPONSIBILITY_DEFINITIONS.map((definition) => {
    const best = people.filter((person) => definition.roles.includes(person.role)).sort((first, second) => second.ability - first.ability)[0];
    return [definition.id, best?.id ?? null];
  })) as ClubResponsibilities;
}

function ensureClubResponsibilities(club: Club) {
  const people = responsibilityPeople(club);
  if (!club.responsibilities || typeof club.responsibilities !== "object" || Array.isArray(club.responsibilities)) {
    club.responsibilities = defaultClubResponsibilities(club.staff, club.board);
  }
  for (const definition of CLUB_RESPONSIBILITY_DEFINITIONS) {
    if (!Object.prototype.hasOwnProperty.call(club.responsibilities, definition.id)) {
      const replacement = people.filter((person) => definition.roles.includes(person.role)).sort((first, second) => second.ability - first.ability)[0];
      club.responsibilities[definition.id] = replacement?.id ?? null;
      continue;
    }
    const currentId = club.responsibilities[definition.id];
    if (currentId === null) continue;
    const current = people.find((person) => person.id === currentId && definition.roles.includes(person.role));
    if (current) continue;
    const replacement = people.filter((person) => definition.roles.includes(person.role)).sort((first, second) => second.ability - first.ability)[0];
    club.responsibilities[definition.id] = replacement?.id ?? null;
  }
}

function responsibilityMember(club: Club, area: ResponsibilityArea) {
  const definition = CLUB_RESPONSIBILITY_DEFINITIONS.find((item) => item.id === area)!;
  return responsibilityPeople(club).find((person) => person.id === club.responsibilities?.[area] && definition.roles.includes(person.role)) ?? null;
}

function responsibilityAbility(career: Career, area: ResponsibilityArea) {
  const club = getClub(career);
  const person = responsibilityMember(club, area);
  if (!person) return 50;
  const workload = Object.values(club.responsibilities ?? {}).filter((personId) => personId === person.id).length;
  const relevantFocuses: Partial<Record<ResponsibilityArea, string[]>> = {
    matchPreparation: ["Match analysis", "Advanced coaching"],
    firstTeamTraining: ["Player development", "Advanced coaching", "Conditioning and recovery", "Set-piece design", "Goalkeeper distribution", "Attacking patterns", "Defensive organisation", "Injury prevention and rehabilitation"],
    academyDevelopment: ["Youth development", "Player development"],
    scouting: ["Data-led recruitment", "Match analysis"],
    supporters: ["Leadership and tactical preparation"],
  };
  const relevantQualifications = (person.professionalQualifications ?? []).filter((qualification) => relevantFocuses[area]?.includes(qualification.focus)).length;
  const qualificationBonus = Math.min(8, relevantQualifications * 4);
  return Math.max(20, Math.min(100, person.ability + qualificationBonus - Math.max(0, workload - 1) * 7));
}

export function getResponsibilityOptions(career: Career, area: ResponsibilityArea) {
  const definition = CLUB_RESPONSIBILITY_DEFINITIONS.find((item) => item.id === area)!;
  return responsibilityPeople(getClub(career)).filter((person) => definition.roles.includes(person.role)).sort((first, second) => second.ability - first.ability);
}

export function getClubResponsibilities(career: Career) {
  const club = getClub(career);
  const definitions = CLUB_RESPONSIBILITY_DEFINITIONS;
  return definitions.map((definition) => {
    const assigned = responsibilityMember(club, definition.id);
    const ability = responsibilityAbility(career, definition.id);
    const effect = definition.id === "matchPreparation" ? `Assistant insight ${ability}/100`
      : definition.id === "firstTeamTraining" ? `${getResponsibilityTrainingBonus(ability) >= 0 ? "+" : ""}${(getResponsibilityTrainingBonus(ability) * 100).toFixed(1)}% weekly development chance`
        : definition.id === "academyDevelopment" ? `+${Math.max(0, Math.round((ability - 50) * 0.08))} intake potential`
          : definition.id === "scouting" ? `${Math.round(Math.max(0, Math.min(0.2, (ability - 50) * 0.003)) * 100)}% report discount`
            : definition.id === "commercial" ? `${Math.round(Math.max(0, Math.min(0.12, (ability - 50) * 0.0025)) * 100)}% sponsor uplift`
              : `${Math.max(0, Math.min(2, Math.floor((ability - 50) / 20)))} confidence protected after a defeat`;
    return { ...definition, options: getResponsibilityOptions(career, definition.id), assigned, effectiveAbility: ability, effect };
  });
}

export function getResponsibilityEffects(career: Career) {
  const ability = (area: ResponsibilityArea) => responsibilityAbility(career, area);
  const managerDevelopment = getManagerQualificationEffects(career);
  return {
    matchInsight: ability("matchPreparation"),
    trainingBonus: getResponsibilityTrainingBonus(ability("firstTeamTraining")) + managerDevelopment.trainingBonus,
    academyPotentialBonus: Math.max(0, Math.min(5, Math.round((ability("academyDevelopment") - 50) * 0.08))),
    scoutingDiscount: Math.max(0, Math.min(0.2, (ability("scouting") - 50) * 0.003)),
    commercialUplift: Math.max(0, Math.min(0.12, (ability("commercial") - 50) * 0.0025)),
    supporterConfidenceShield: Math.max(0, Math.min(2, Math.floor((ability("supporters") - 50) / 20))),
  };
}

function getManagerQualificationEffects(career: Career) {
  const qualifications = career.managerQualifications ?? [];
  const matchRatingBonus = Math.min(0.65, qualifications.reduce((total, qualification) => {
    const course = STAFF_DEVELOPMENT_COURSE_LIST.find((item) => item.id === qualification.courseId);
    const tacticalFocus = ["Leadership and tactical preparation", "Match analysis", "Set-piece design", "Attacking patterns", "Defensive organisation"].includes(qualification.focus);
    return total + (tacticalFocus ? 0.12 + (course?.level ?? 1) * 0.04 : 0);
  }, 0));
  const trainingBonus = Math.min(0.004, qualifications.reduce((total, qualification) =>
    total + (qualification.focus === "Player development" || qualification.focus === "Conditioning and recovery" ? 0.001 : 0), 0));
  return { matchRatingBonus, trainingBonus };
}

function getResponsibilityTrainingBonus(ability: number) {
  return Math.max(-0.005, Math.min(0.012, (ability - 50) * 0.00025));
}

const PROJECT_ROLE_ALIGNMENT: Record<ClubProjectKind, Partial<Record<StaffRole, number>>> = {
  league: { Chairperson: 12, "Sporting Director": 18, "Finance Director": -8, "Supporter Director": 5 },
  academy: { Chairperson: 8, "Sporting Director": 12, "Finance Director": -2, "Supporter Director": 18 },
  stadium: { Chairperson: 12, "Sporting Director": 3, "Finance Director": 14, "Supporter Director": 12 },
  finances: { Chairperson: 8, "Sporting Director": -4, "Finance Director": 22, "Supporter Director": 0 },
};

type BoardAgendaBlueprint = {
  title: string;
  sponsorRole: StaffRole;
  choices: { id: BoardAgendaChoiceId; label: string; alignment: Partial<Record<StaffRole, number>> }[];
};

const BOARD_AGENDA_BLUEPRINTS: Record<BoardAgendaKind, BoardAgendaBlueprint> = {
  results: {
    title: "Results and the club's direction",
    sponsorRole: "Chairperson",
    choices: [
      { id: "public-backing", label: "Back the manager publicly", alignment: { Chairperson: 8, "Supporter Director": 4, "Finance Director": 1, "Sporting Director": 2 } },
      { id: "tactical-review", label: "Commission a tactical review", alignment: { "Sporting Director": 12, Chairperson: -2, "Finance Director": 3, "Supporter Director": 1 } },
    ],
  },
  finance: {
    title: "Cash flow and spending controls",
    sponsorRole: "Finance Director",
    choices: [
      { id: "cash-controls", label: "Move transfer funds into reserves", alignment: { "Finance Director": 14, Chairperson: 3, "Sporting Director": -3, "Supporter Director": 1 } },
      { id: "working-capital", label: "Take a short-term working-capital loan", alignment: { "Finance Director": -8, Chairperson: 7, "Sporting Director": 4, "Supporter Director": 1 } },
    ],
  },
  supporters: {
    title: "Supporter confidence and community contact",
    sponsorRole: "Supporter Director",
    choices: [
      { id: "supporter-forum", label: "Hold a supporter listening forum", alignment: { "Supporter Director": 12, Chairperson: 3, "Finance Director": 2, "Sporting Director": 1 } },
      { id: "community-day", label: "Fund a community open day", alignment: { "Supporter Director": 8, Chairperson: 4, "Finance Director": -5, "Sporting Director": 2 } },
    ],
  },
  "dressing-room": {
    title: "Dressing-room confidence",
    sponsorRole: "Sporting Director",
    choices: [
      { id: "captains-council", label: "Let the captain lead a squad council", alignment: { "Supporter Director": 8, "Sporting Director": 5, Chairperson: 1, "Finance Director": 0 } },
      { id: "manager-standards", label: "Set new standards with the manager", alignment: { "Sporting Director": 8, Chairperson: 4, "Finance Director": 1, "Supporter Director": -5 } },
    ],
  },
  academy: {
    title: "Youth development investment",
    sponsorRole: "Sporting Director",
    choices: [
      { id: "academy-expansion", label: "Expand academy provision", alignment: { "Sporting Director": 11, "Supporter Director": 4, Chairperson: 2, "Finance Director": -7 } },
      { id: "coach-investment", label: "Invest in first-team and youth coaching", alignment: { "Sporting Director": 8, Chairperson: 2, "Supporter Director": 4, "Finance Director": -3 } },
    ],
  },
};

const AGENDA_CHOICE_DETAILS: Record<BoardAgendaChoiceId, string> = {
  "cash-controls": "Reduce the transfer budget and move the same amount into the club balance. No new debt is created.",
  "working-capital": "Bring in short-term cash for operations, while recording the same amount as new debt.",
  "supporter-forum": "Listen to supporter concerns and rebuild confidence without a major event cost.",
  "community-day": "Pay for a club-hosted community event to make a stronger public commitment.",
  "captains-council": "Give senior players a direct role in repairing unity and their relationship with the manager.",
  "manager-standards": "The manager leads a staff-supported reset. Players below the club's professional standard receive targeted mentoring; rapport may dip while expectations change.",
  "public-backing": "Public support steadies the board, players and supporters while results are scrutinised.",
  "tactical-review": "Give the sporting department authority to review the system; tactical familiarity improves, but the public backing is cooler.",
  "academy-expansion": "Pay for one academy level now, improving future development and youth intake quality.",
  "coach-investment": "Pay for one training level now, improving player development across the club.",
};

function boardAgendaChoiceCost(career: Career, choiceId: BoardAgendaChoiceId) {
  const club = getClub(career);
  if (choiceId === "working-capital") {
    const weeklyWages = career.players.filter((player) => player.clubId === club.id).reduce((sum, player) => sum + player.wage, 0)
      + weeklyManagementPayroll(career, club);
    return Math.max(250_000, weeklyWages * 12);
  }
  if (choiceId === "community-day") return Math.max(12_000, Math.round(club.reputation * 650));
  if (choiceId === "academy-expansion") return getClubFacilityUpgradeCost(club.academyLevel, "academyLevel");
  if (choiceId === "coach-investment") return getClubFacilityUpgradeCost(club.trainingLevel, "trainingLevel");
  return 0;
}

function isBoardAgendaExpense(choiceId: BoardAgendaChoiceId) {
  return choiceId === "community-day" || choiceId === "academy-expansion" || choiceId === "coach-investment";
}

function boardAgendaVotes(career: Career, choiceId: BoardAgendaChoiceId): BoardProjectVote[] {
  const club = getClub(career);
  const blueprint = Object.values(BOARD_AGENDA_BLUEPRINTS).flatMap((item) => item.choices).find((choice) => choice.id === choiceId);
  if (!blueprint) return [];
  return (club.board ?? []).map((person) => {
    const roleAlignment = blueprint.alignment[person.role] ?? 0;
    const score = Math.max(0, Math.min(100, Math.round(48 + (club.boardTrust - 50) * 0.18 + (person.ability - 50) * 0.2 + roleAlignment)));
    return { memberId: person.id, name: person.name, role: person.role, score, vote: score >= 50 ? "For" : "Against" };
  });
}

function refreshClubBoardAgenda(career: Career) {
  if (career.unemployed) return;
  const club = getClub(career);
  club.boardAgenda ??= [];
  const currentSeasonItems = club.boardAgenda.filter((item) => item.season === career.season);
  if (currentSeasonItems.some((item) => item.status === "Open") || currentSeasonItems.length >= 2) return;

  const firstTeam = career.players.filter((player) => player.clubId === club.id && player.age >= 16);
  const averageRapport = firstTeam.length ? firstTeam.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / firstTeam.length : 58;
  const candidates: { kind: BoardAgendaKind; reason: string }[] = [];
  const debtAlert = Math.max(4_000_000, club.reputation * 100_000);
  if (club.balance < 0 || club.debt > debtAlert) candidates.push({ kind: "finance", reason: club.balance < 0 ? `The club balance is ${formatMoney(club.balance, true)} and operating costs need a response.` : `Club debt has reached ${formatMoney(club.debt, true)}; directors want a plan to protect cash flow.` });
  if ((club.dressingRoomTension ?? 0) >= 48 || averageRapport <= 40) candidates.push({ kind: "dressing-room", reason: (club.dressingRoomTension ?? 0) >= 48 ? `Dressing-room tension is ${Math.round(club.dressingRoomTension ?? 0)} out of 100.` : `First-team rapport with the manager has fallen to ${Math.round(averageRapport)} out of 100.` });
  if (club.supporterConfidence <= 45) candidates.push({ kind: "supporters", reason: `Supporter confidence has fallen to ${club.supporterConfidence} out of 100.` });
  if ((career.pressure ?? 0) >= 42 || (career.winlessRun ?? 0) >= 4 || (career.pressPressure ?? 0) >= 58) candidates.push({ kind: "results", reason: `Managerial pressure is ${(career.pressure ?? 0).toFixed(1)}; form, press scrutiny and the season target are on the agenda.` });
  if (club.academyLevel <= 2 && career.season >= 3 && career.season % 3 === 0) candidates.push({ kind: "academy", reason: `The academy is level ${club.academyLevel}; directors want to review the next step in the youth pathway.` });

  const candidate = candidates.find(({ kind }) => !currentSeasonItems.some((item) => item.kind === kind));
  if (!candidate) return;
  const blueprint = BOARD_AGENDA_BLUEPRINTS[candidate.kind];
  const sponsor = (club.board ?? []).find((person) => person.role === blueprint.sponsorRole) ?? (club.board ?? []).find((person) => person.role === "Chairperson");
  const choices: BoardAgendaChoice[] = blueprint.choices.map(({ id, label }) => {
    const cost = boardAgendaChoiceCost(career, id);
    const costText = cost ? id === "working-capital" ? ` Loan amount: ${formatMoney(cost, true)}.` : ` Cost: ${formatMoney(cost, true)}.` : "";
    return { id, label, detail: `${AGENDA_CHOICE_DETAILS[id]}${costText}`, cost, votes: boardAgendaVotes(career, id) };
  });
  const agenda: ClubBoardAgenda = {
    id: `${club.id}-agenda-${career.season}-${candidate.kind}`,
    clubId: club.id,
    season: career.season,
    round: career.round,
    kind: candidate.kind,
    title: blueprint.title,
    brief: "The board has put this issue to a decision. Choose a response and the recorded director votes will shape the trust adjustment.",
    reason: candidate.reason,
    sponsorName: sponsor?.name ?? "Board chair",
    sponsorRole: sponsor?.role ?? blueprint.sponsorRole,
    choices,
    status: "Open",
  };
  club.boardAgenda = [...club.boardAgenda, agenda].slice(-40);
  career.news.unshift({ id: agenda.id, date: "Board meeting", headline: `${agenda.sponsorName} calls a board meeting`, body: `${agenda.title}: ${agenda.reason}`, type: "club" });
  career.news = career.news.slice(0, 28);
}

export function getCurrentBoardAgenda(career: Career) {
  return (getClub(career).boardAgenda ?? []).filter((item) => item.season === career.season);
}

export function resolveBoardAgenda(career: Career, agendaId: string, choiceId: BoardAgendaChoiceId) {
  const club = getClub(career);
  const agenda = (club.boardAgenda ?? []).find((item) => item.id === agendaId && item.clubId === club.id && item.status === "Open");
  const choice = agenda?.choices.find((item) => item.id === choiceId);
  if (!agenda || !choice || !agenda.choices.some((item) => item.id === choiceId)) return career;
  if (isBoardAgendaExpense(choiceId) && choice.cost > club.balance) return career;

  const next = structuredClone(career);
  const nextClub = getClub(next);
  const nextAgenda = nextClub.boardAgenda!.find((item) => item.id === agendaId)!;
  const nextChoice = nextAgenda.choices.find((item) => item.id === choiceId)!;
  const firstTeam = next.players.filter((player) => player.clubId === nextClub.id && player.age >= 16);
  let resolution = "The board records the decision.";
  if (choiceId === "cash-controls") {
    const reserve = Math.min(nextClub.transferBudget, Math.max(50_000, Math.round(nextClub.transferBudget * 0.25)));
    nextClub.transferBudget -= reserve;
    nextClub.balance += reserve;
    next.finance.unshift({ date: "Board meeting", label: "Transfer reserve moved to cash", amount: reserve });
    resolution = `${formatMoney(reserve, true)} moved from the transfer budget into cash reserves.`;
  } else if (choiceId === "working-capital") {
    nextClub.balance += choice.cost;
    nextClub.debt += choice.cost;
    nextClub.transferBudget += Math.round(choice.cost * 0.35);
    nextClub.boardTrust = Math.max(0, nextClub.boardTrust - 3);
    next.finance.unshift({ date: "Board meeting", label: "Working-capital loan", amount: choice.cost });
    resolution = `${formatMoney(choice.cost, true)} received as working capital; the same amount is added to club debt.`;
  } else if (choiceId === "supporter-forum") {
    nextClub.supporterConfidence = Math.min(100, nextClub.supporterConfidence + 5);
    changeSupporterApproval(nextClub, "ownership", 2.5);
    nextClub.boardTrust = Math.min(100, nextClub.boardTrust + 1);
    resolution = "Supporter confidence rises after the board hears concerns directly.";
  } else if (choiceId === "community-day") {
    nextClub.balance -= choice.cost;
    nextClub.supporterConfidence = Math.min(100, nextClub.supporterConfidence + 9);
    changeSupporterApproval(nextClub, "ownership", 3, ["families", "under-25s"]);
    nextClub.boardTrust = Math.min(100, nextClub.boardTrust + 1);
    next.finance.unshift({ date: "Board meeting", label: "Community open day", amount: -choice.cost });
    resolution = `The club funds a community open day for ${formatMoney(choice.cost, true)}; supporter confidence rises.`;
  } else if (choiceId === "captains-council") {
    nextClub.dressingRoomTension = Math.max(0, (nextClub.dressingRoomTension ?? 12) - 14);
    for (const player of firstTeam) { player.morale = Math.min(100, player.morale + 3); player.managerRapport = Math.min(100, (player.managerRapport ?? 58) + 6); }
    const captain = next.players.find((player) => player.id === nextClub.captainId);
    if (captain) captain.managerRapport = Math.min(100, (captain.managerRapport ?? 58) + 3);
    resolution = "The captain's council lowers tension and restores trust across the first team.";
  } else if (choiceId === "manager-standards") {
    nextClub.dressingRoomTension = Math.max(0, (nextClub.dressingRoomTension ?? 12) - 5);
    next.tacticalFamiliarity = Math.min(100, (next.tacticalFamiliarity ?? 55) + 4);
    let mentoredPlayers = 0;
    for (const player of firstTeam) {
      const currentProfessionalism = player.professionalism ?? professionalismForPlayer(player.id, player.personality);
      const improvement = currentProfessionalism < 55 ? 3 : currentProfessionalism < 70 ? 1 : 0;
      if (improvement > 0) {
        player.professionalism = Math.min(99, currentProfessionalism + improvement);
        mentoredPlayers += 1;
      }
      player.managerRapport = Math.max(0, (player.managerRapport ?? 58) - 2);
    }
    resolution = `${mentoredPlayers} player${mentoredPlayers === 1 ? " receives" : "s receive"} targeted professional mentoring. Tactical familiarity improves; rapport dips while expectations reset.`;
  } else if (choiceId === "public-backing") {
    nextClub.boardTrust = Math.min(100, nextClub.boardTrust + 4);
    nextClub.supporterConfidence = Math.min(100, nextClub.supporterConfidence + 2);
    changeSupporterApproval(nextClub, "manager", 1.5);
    next.pressPressure = Math.max(0, (next.pressPressure ?? 12) - 5);
    next.pressure = Math.max(0, (next.pressure ?? 18) - 4);
    for (const player of firstTeam) { player.morale = Math.min(100, player.morale + 2); player.managerRapport = Math.min(100, (player.managerRapport ?? 58) + 3); }
    resolution = "The public statement steadies the manager, players and supporters.";
  } else if (choiceId === "tactical-review") {
    next.tacticalFamiliarity = Math.min(100, (next.tacticalFamiliarity ?? 55) + 7);
    next.pressure = Math.min(100, (next.pressure ?? 18) + 2);
    for (const player of firstTeam) player.morale = Math.max(0, player.morale - 2);
    resolution = "The sporting department starts a tactical review; familiarity improves as the squad accepts a short-term challenge.";
  } else if (choiceId === "academy-expansion") {
    if (nextClub.academyLevel >= 20) return career;
    nextClub.academyLevel += 1;
    nextClub.balance -= choice.cost;
    next.finance.unshift({ date: "Board meeting", label: "Board-approved academy expansion", amount: -choice.cost });
    resolution = `Academy provision rises to level ${nextClub.academyLevel}.`;
  } else if (choiceId === "coach-investment") {
    if (nextClub.trainingLevel >= 20) return career;
    nextClub.trainingLevel += 1;
    nextClub.balance -= choice.cost;
    next.finance.unshift({ date: "Board meeting", label: "Board-approved coaching investment", amount: -choice.cost });
    resolution = `Training and coaching provision rises to level ${nextClub.trainingLevel}.`;
  }

  const votesFor = nextChoice.votes.filter((vote) => vote.vote === "For").length;
  const votesAgainst = nextChoice.votes.length - votesFor;
  const boardBacked = votesFor > votesAgainst || (votesFor === votesAgainst && nextChoice.votes.find((vote) => vote.role === "Chairperson")?.vote === "For");
  nextClub.boardTrust = Math.max(0, Math.min(100, nextClub.boardTrust + (boardBacked ? 2 : -2)));
  nextAgenda.status = "Resolved";
  nextAgenda.selectedChoice = choiceId;
  nextAgenda.resolution = resolution;
  nextAgenda.resolvedRound = next.round;
  next.news.unshift({ id: `${agendaId}-resolved`, date: "Board meeting", headline: `${nextAgenda.title} · decision recorded`, body: `${nextChoice.label}: ${resolution} Director vote: ${votesFor} for, ${votesAgainst} against.`, type: "club" });
  next.news = next.news.slice(0, 28);
  return next;
}

export function getClubProjectProgress(project: ClubProject) {
  const span = project.target - project.baseline;
  if (span <= 0) return project.current >= project.target ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((project.current - project.baseline) / span) * 100)));
}

export function proposeClubProject(career: Career, kind: ClubProjectKind, duration: number) {
  if (![3, 4, 5].includes(duration)) return career;
  const blueprint = CLUB_PROJECT_BLUEPRINTS.find((item) => item.id === kind);
  const currentClub = getClub(career);
  if (!blueprint || currentClub.project?.status === "Active") return career;
  const weeklyWages = career.players.filter((player) => player.clubId === currentClub.id).reduce((total, player) => total + player.wage, 0)
    + weeklyManagementPayroll(career, currentClub);
  const baseline = kind === "league" ? 0
    : kind === "academy" ? currentClub.academyLevel
      : kind === "stadium" ? currentClub.stadium.capacity
        : currentClub.balance;
  const target = kind === "league" ? Math.max(1, Math.ceil(duration * 0.6))
    : kind === "academy" ? Math.min(20, baseline + Math.max(1, Math.ceil(duration / 3)))
      : kind === "stadium" ? baseline + Math.max(2_500, Math.round(baseline * 0.12))
        : baseline + Math.max(750_000, Math.round(weeklyWages * 52 * duration * 0.08));
  if (target <= baseline) return career;
  const metricLabel = kind === "league" ? `Meet the top ${currentClub.targetPosition} target`
    : kind === "academy" ? "Academy level"
      : kind === "stadium" ? "Stadium capacity"
        : "Club balance";
  const unit = kind === "league" ? "target finishes"
    : kind === "academy" ? "academy levels"
      : kind === "stadium" ? "additional seats"
        : "cash growth";
  const brief = kind === "league" ? `Finish in the top ${currentClub.targetPosition} in at least ${target} of the next ${duration} seasons.`
    : kind === "academy" ? `Raise the academy from level ${baseline} to level ${target} within ${duration} seasons.`
      : kind === "stadium" ? `Expand the stadium from ${baseline.toLocaleString("en-GB")} to ${target.toLocaleString("en-GB")} seats within ${duration} seasons.`
        : `Grow the club balance by ${formatMoney(target - baseline, true)} within ${duration} seasons.`;
  const votes: BoardProjectVote[] = (currentClub.board ?? []).map((person) => {
    const alignment = PROJECT_ROLE_ALIGNMENT[kind][person.role] ?? 0;
    const score = Math.max(0, Math.min(100, Math.round(45 + (currentClub.boardTrust - 50) * 0.42 + (person.ability - 50) * 0.2 + alignment)));
    return { memberId: person.id, name: person.name, role: person.role, score, vote: score >= 50 ? "For" : "Against" };
  });
  const forVotes = votes.filter((vote) => vote.vote === "For").length;
  const againstVotes = votes.length - forVotes;
  const chairVote = votes.find((vote) => vote.role === "Chairperson");
  const approved = forVotes > againstVotes || (forVotes === againstVotes && chairVote?.vote === "For");
  const next = structuredClone(career);
  const club = getClub(next);
  if (club.project) club.projectHistory = [club.project, ...(club.projectHistory ?? [])].slice(0, 20);
  const project: ClubProject = {
    id: `${club.id}-project-${career.season}-${career.round}-${(club.projectHistory ?? []).length + 1}`,
    kind,
    title: blueprint.title,
    brief,
    metricLabel,
    unit,
    startSeason: career.season,
    duration,
    seasonsReviewed: 0,
    seasonsRemaining: duration,
    baseline,
    target,
    current: baseline,
    ...(kind === "league" ? { targetPosition: club.targetPosition } : {}),
    status: approved ? "Active" : "Rejected",
    votes,
  };
  club.project = project;
  if (approved) club.boardTrust = Math.min(100, club.boardTrust + 2);
  next.news.unshift({
    id: `club-project-vote-${project.id}`,
    date: "Today",
    headline: approved ? `Board approves ${project.title.toLowerCase()}` : `Board rejects ${project.title.toLowerCase()}`,
    body: `${forVotes} for · ${againstVotes} against. ${project.brief}`,
    type: "club",
  });
  next.news = next.news.slice(0, 28);
  return next;
}

function reviewClubProject(career: Career, finalPosition: number, finishedSeason: number) {
  const club = getClub(career);
  const project = club.project;
  if (!project || project.status !== "Active") return;
  const current = project.kind === "league"
    ? project.current + (finalPosition <= (project.targetPosition ?? club.targetPosition) ? 1 : 0)
    : project.kind === "academy"
      ? club.academyLevel
      : project.kind === "stadium"
        ? club.stadium.capacity
        : club.balance;
  const seasonsReviewed = project.seasonsReviewed + 1;
  const seasonsRemaining = Math.max(0, project.duration - seasonsReviewed);
  const completed = current >= project.target;
  const missed = !completed && seasonsRemaining === 0;
  const status: ClubProjectStatus = completed ? "Completed" : missed ? "Missed" : "Active";
  club.project = { ...project, current, seasonsReviewed, seasonsRemaining, status };
  const progressLabel = project.kind === "league"
    ? `${current} of ${project.target} target finishes`
    : project.kind === "academy"
      ? `Academy level ${current} of ${project.target}`
      : project.kind === "stadium"
        ? `${current.toLocaleString("en-GB")} of ${project.target.toLocaleString("en-GB")} seats`
        : `${formatMoney(current, true)} of ${formatMoney(project.target, true)}`;
  if (completed) {
    club.boardTrust = Math.min(100, club.boardTrust + 6);
    career.pressure = Math.max(0, (career.pressure ?? 18) - 5);
  } else if (missed) {
    club.boardTrust = Math.max(0, club.boardTrust - 7);
    career.pressure = Math.min(100, (career.pressure ?? 18) + 6);
  }
  const headline = completed ? `${project.title} delivered at ${club.name}`
    : missed ? `${club.name} fall short of the ${project.title.toLowerCase()} plan`
      : `${project.title} reviewed · ${club.name}`;
  const outcome = completed ? "The board records the plan as achieved."
    : missed ? "The deadline has passed; the board records the plan as missed."
      : `${seasonsRemaining} season${seasonsRemaining === 1 ? "" : "s"} remain.`;
  career.news.unshift({ id: `club-project-review-${project.id}-${finishedSeason}`, date: "01 Jul", headline, body: `${progressLabel}. ${outcome}`, type: "club" });
  career.news = career.news.slice(0, 28);
}

export function setClubResponsibility(career: Career, area: ResponsibilityArea, staffId: string | null) {
  const definition = CLUB_RESPONSIBILITY_DEFINITIONS.find((item) => item.id === area);
  const club = getClub(career);
  const person = staffId ? responsibilityPeople(club).find((member) => member.id === staffId && definition?.roles.includes(member.role)) : null;
  if (!definition || (staffId && !person)) return career;
  const next = structuredClone(career);
  const nextClub = getClub(next);
  ensureClubResponsibilities(nextClub);
  nextClub.responsibilities![area] = person?.id ?? null;
  next.news.unshift({ id: `responsibility-${area}-${career.season}-${career.round}-${career.news.length}-${staffId ?? "manager"}`, date: "Today", headline: person ? `${person.name} takes responsibility for ${definition.title.toLowerCase()}` : `${definition.title} duties return to the manager`, body: person ? `${person.role} · ${person.ability} ability · ${definition.brief}.` : `The manager will handle ${definition.brief.toLowerCase()} directly.`, type: "club" });
  next.news = next.news.slice(0, 28);
  return next;
}

export function hireStaff(career: Career, staffId: string) {
  const candidate = getWorldStaffById(staffId);
  if (!candidate) return career;
  const assignment = Object.prototype.hasOwnProperty.call(career.staffChanges ?? {}, staffId) ? career.staffChanges?.[staffId] : candidate.clubId;
  if (assignment !== null) return career;
  const next = normalizeCareer(career);
  const club = getClub(next);
  const roster = isBoardRole(candidate.role) ? (club.board ??= []) : (club.staff ??= []);
  const predecessor = roster.find((person) => person.role === candidate.role);
  const signingFee = Math.max(2_000, candidate.wage * 8);
  if (club.balance < signingFee) return career;
  if (predecessor) {
    roster.splice(roster.indexOf(predecessor), 1);
    next.staffChanges![predecessor.id] = null;
  }
  const signed: StaffMember = { ...candidate, clubId: club.id, clubName: club.name };
  roster.push(signed);
  ensureClubResponsibilities(club);
  next.staffChanges![candidate.id] = club.id;
  club.balance -= signingFee;
  if (candidate.role === "Chairperson") club.boardTrust = Math.min(100, club.boardTrust + Math.round((candidate.ability - (predecessor?.ability ?? 50)) * 0.08));
  next.finance.unshift({ date: "Today", label: `Staff appointment · ${candidate.name} · ${candidate.role}`, amount: -signingFee });
  next.news.unshift({ id: `staff-hire-${candidate.id}-${next.season}-${next.round}`, date: "Today", headline: `${candidate.name} appointed ${candidate.role.toLowerCase()} at ${club.name}`, body: `${candidate.name} joins from ${candidate.region} with ${candidate.experience} years in football and a focus on ${candidate.focus.toLowerCase()}.`, type: "club" });
  next.news = next.news.slice(0, 28);
  return next;
}

export type StaffDevelopmentCourse = {
  id: string;
  title: string;
  qualification: string;
  focus: string;
  summary: string;
  fee: number;
  durationDays: number;
  level: 1 | 2 | 3;
  difficulty: number;
  abilityGain: number;
  prerequisites: string[];
  minExperience: number;
  roles: StaffRole[];
};

const COACHING_COURSE_ROLES: StaffRole[] = ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Goalkeeping Coach", "Fitness Coach", "Academy Director"];
const STAFF_DEVELOPMENT_COURSE_LIST: StaffDevelopmentCourse[] = [
  { id: "foundation-coaching", title: "Foundation Coaching Certificate", qualification: "Foundation Coach", focus: "Player development", summary: "Core session planning, safe practice and clear feedback for developing players.", fee: 4_500, durationDays: 14, level: 1, difficulty: 34, abilityGain: 2, prerequisites: [], minExperience: 0, roles: COACHING_COURSE_ROLES },
  { id: "national-a", title: "National A Coaching Badge", qualification: "National A Coach", focus: "Advanced coaching", summary: "Advanced unit design, tactical detail and individual development plans.", fee: 19_000, durationDays: 35, level: 2, difficulty: 53, abilityGain: 3, prerequisites: ["foundation-coaching"], minExperience: 2, roles: COACHING_COURSE_ROLES },
  { id: "continental-pro", title: "Continental Pro Licence", qualification: "Continental Pro Licence", focus: "Leadership and tactical preparation", summary: "Elite leadership, periodisation, opponent preparation and staff management.", fee: 82_000, durationDays: 70, level: 3, difficulty: 72, abilityGain: 4, prerequisites: ["national-a"], minExperience: 5, roles: ["First-Team Manager", "Assistant Manager", "First-Team Coach"] },
  { id: "match-analysis", title: "Match Analysis Diploma", qualification: "Performance Analyst Diploma", focus: "Match analysis", summary: "Video review, opponent patterns and translating evidence into training plans.", fee: 12_500, durationDays: 21, level: 1, difficulty: 45, abilityGain: 2, prerequisites: [], minExperience: 1, roles: ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Head Scout", "Sporting Director"] },
  { id: "youth-development", title: "Youth Development Award", qualification: "Youth Development Specialist", focus: "Youth development", summary: "Age-appropriate coaching, academy transitions and individual growth plans.", fee: 10_000, durationDays: 21, level: 1, difficulty: 43, abilityGain: 2, prerequisites: [], minExperience: 1, roles: ["Academy Director", "First-Team Manager", "Assistant Manager", "First-Team Coach"] },
  { id: "set-piece-design", title: "Set-Piece Design Course", qualification: "Set-Piece Specialist", focus: "Set-piece design", summary: "Build and rehearse attacking and defensive routines for dead-ball situations.", fee: 8_500, durationDays: 14, level: 1, difficulty: 40, abilityGain: 2, prerequisites: [], minExperience: 0, roles: ["First-Team Manager", "Assistant Manager", "First-Team Coach"] },
  { id: "attacking-patterns", title: "Attacking Patterns Course", qualification: "Attacking Play Specialist", focus: "Attacking patterns", summary: "Create repeatable combinations, rotations and final-third practices for the team's style.", fee: 9_500, durationDays: 18, level: 1, difficulty: 43, abilityGain: 2, prerequisites: [], minExperience: 0, roles: COACHING_COURSE_ROLES },
  { id: "defensive-organisation", title: "Defensive Organisation Course", qualification: "Defensive Systems Specialist", focus: "Defensive organisation", summary: "Coach pressing distances, cover shadows, rest defence and coordinated recovery runs.", fee: 10_500, durationDays: 20, level: 1, difficulty: 46, abilityGain: 2, prerequisites: [], minExperience: 1, roles: COACHING_COURSE_ROLES },
  { id: "leadership", title: "Football Leadership Programme", qualification: "Football Leadership Certificate", focus: "Leadership and tactical preparation", summary: "Lead staff, communicate a tactical identity and manage standards through a difficult season.", fee: 14_000, durationDays: 24, level: 1, difficulty: 47, abilityGain: 2, prerequisites: [], minExperience: 2, roles: ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Academy Director", "Sporting Director"] },
  { id: "man-management", title: "Player Care and Man-Management Course", qualification: "Player Management Specialist", focus: "Man management", summary: "Manage player conversations, confidence and squad relationships with consistent follow-up.", fee: 9_000, durationDays: 16, level: 1, difficulty: 42, abilityGain: 2, prerequisites: [], minExperience: 0, roles: ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Academy Director"] },
  { id: "performance-science", title: "Performance Science Certificate", qualification: "Performance Science Specialist", focus: "Conditioning and recovery", summary: "Workload planning, recovery practice and evidence-led injury risk reduction.", fee: 15_000, durationDays: 28, level: 1, difficulty: 48, abilityGain: 2, prerequisites: [], minExperience: 1, roles: ["Fitness Coach", "Head Physio"] },
  { id: "medical-cpd", title: "Advanced Medical CPD", qualification: "Rehabilitation and Injury Prevention CPD", focus: "Injury prevention and rehabilitation", summary: "Refine treatment plans, return-to-play assessment and recurrence prevention.", fee: 17_500, durationDays: 30, level: 1, difficulty: 50, abilityGain: 3, prerequisites: [], minExperience: 2, roles: ["Head Physio"] },
  { id: "goalkeeping-distribution", title: "Goalkeeping Distribution Diploma", qualification: "Goalkeeping Distribution Specialist", focus: "Goalkeeper distribution", summary: "Build goalkeeper decision-making and passing patterns into team play.", fee: 9_500, durationDays: 18, level: 1, difficulty: 42, abilityGain: 2, prerequisites: [], minExperience: 0, roles: ["Goalkeeping Coach"] },
  { id: "recruitment-data", title: "Recruitment Data Certificate", qualification: "Recruitment Analysis Specialist", focus: "Data-led recruitment", summary: "Combine live observation, role profiles and evidence to improve recruitment decisions.", fee: 13_500, durationDays: 24, level: 1, difficulty: 46, abilityGain: 2, prerequisites: [], minExperience: 1, roles: ["Head Scout", "Sporting Director"] },
];

export const STAFF_DEVELOPMENT_COURSES = STAFF_DEVELOPMENT_COURSE_LIST;

export type StaffDevelopmentCourseOption = StaffDevelopmentCourse & { eligible: boolean; reason: string; resit: boolean; feeDue: number };

export function getManagerProfessionalDevelopmentId(career: Career) {
  return `career-manager-${career.id}`;
}

function getStaffCourseParticipant(career: Career, staffId: string): StaffMember | undefined {
  const club = getClub(career);
  if (staffId === getManagerProfessionalDevelopmentId(career)) {
    return {
      id: staffId,
      name: career.manager,
      role: "First-Team Manager",
      age: 38,
      nationality: "English",
      region: "Manager career",
      experience: Math.max(1, (career.managerCareerHistory?.length ?? 1) + Math.max(0, career.season - 1)),
      ability: career.managerReputation,
      wage: 0,
      focus: "Management and tactical leadership",
      professionalQualifications: career.managerQualifications ?? [],
      clubId: career.clubId,
      clubName: club.name,
    };
  }
  return (club.staff ?? []).find((member) => member.id === staffId);
}

export function getStaffCourseOptions(career: Career, staffId: string): StaffDevelopmentCourseOption[] {
  const club = getClub(career);
  const person = getStaffCourseParticipant(career, staffId);
  if (!person) return [];
  const applications = (career.staffCourseApplications ?? []).filter((application) => application.staffId === staffId && application.clubId === club.id);
  const active = applications.find((application) => application.status === "Awaiting board" || application.status === "In progress");
  const pendingRequest = (career.staffCareerRequests ?? []).find((request) => request.clubId === club.id && request.staffId === staffId && request.kind === "Course request" && request.status === "Awaiting manager");
  return STAFF_DEVELOPMENT_COURSE_LIST.filter((course) => course.roles.includes(person.role)).map((course) => {
    const resit = applications.some((application) => application.courseId === course.id && application.status === "Failed");
    const qualified = (person.professionalQualifications ?? []).some((qualification) => qualification.courseId === course.id);
    const missingPrerequisite = course.prerequisites.find((prerequisite) => !(person.professionalQualifications ?? []).some((qualification) => qualification.courseId === prerequisite));
    const reason = qualified ? "Already qualified"
      : pendingRequest ? "Resolve the open staff request first"
        : active ? `Finish ${STAFF_DEVELOPMENT_COURSE_LIST.find((item) => item.id === active.courseId)?.title ?? "the current course"} first`
        : missingPrerequisite ? `Requires ${STAFF_DEVELOPMENT_COURSE_LIST.find((item) => item.id === missingPrerequisite)?.qualification ?? missingPrerequisite}`
          : person.experience < course.minExperience ? `Requires ${course.minExperience} years of football experience`
            : club.balance < Math.round(course.fee * (resit ? 0.7 : 1)) ? "The club cannot fund this course"
              : "Ready to submit to the board";
    return { ...course, eligible: reason === "Ready to submit to the board", reason, resit, feeDue: Math.round(course.fee * (resit ? 0.7 : 1)) };
  });
}

export function commissionStaffCourse(career: Career, staffId: string, courseId: string, staffConsent = false) {
  if (staffId !== getManagerProfessionalDevelopmentId(career) && !staffConsent) return career;
  const options = getStaffCourseOptions(career, staffId);
  const course = options.find((item) => item.id === courseId);
  if (!course?.eligible) return career;
  const next = normalizeCareer(career);
  const club = getClub(next);
  const staff = getStaffCourseParticipant(next, staffId);
  if (!staff) return career;
  const courseHistory = (next.staffCourseApplications ?? []).filter((application) => application.staffId === staffId && application.clubId === club.id && application.courseId === courseId);
  const priorAttempts = courseHistory.filter((application) => application.status === "Failed" || application.status === "Passed").length;
  const submittedDate = getCalendarDate(next);
  const application: StaffCourseApplication = {
    id: `staff-course-${next.id}-${staffId}-${courseId}-${courseHistory.length + 1}`,
    clubId: club.id,
    staffId,
    courseId,
    status: "Awaiting board",
    submittedDate,
    decisionDate: addCalendarDays(submittedDate, 3),
    attempt: priorAttempts + 1,
  };
  next.staffCourseApplications ??= [];
  next.staffCourseApplications.push(application);
  next.news.unshift({ id: `${application.id}-submitted`, date: dateLabel(submittedDate), headline: `${staff.name} applies for the ${course.title}`, body: `The ${formatGameCurrency(course.feeDue, true)} course request is with the board. A decision is expected in three game days; no fee will be charged unless it is approved.`, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
  return next;
}

/** Records a staff member's request for manager review before it is sent to the board. */
export function requestStaffCourse(career: Career, staffId: string, courseId: string) {
  const person = getStaffCourseParticipant(career, staffId);
  if (!person || staffId === getManagerProfessionalDevelopmentId(career)) return career;
  const course = getStaffCourseOptions(career, staffId).find((item) => item.id === courseId);
  if (!course?.eligible) return career;
  const priorRequest = (career.staffCareerRequests ?? []).filter((request) => request.clubId === career.clubId && request.staffId === staffId && request.kind === "Course request").sort((first, second) => second.date.localeCompare(first.date))[0];
  const date = getCalendarDate(career);
  if ((career.staffCareerRequests ?? []).some((request) => request.clubId === career.clubId && request.staffId === staffId && request.status === "Awaiting manager")) return career;
  if (priorRequest && addCalendarDays(priorRequest.date, priorRequest.status === "Declined" ? 60 : 90) > date) return career;
  const next = normalizeCareer(career);
  const request: StaffCareerRequest = {
    id: `staff-course-request-${next.id}-${staffId}-${courseId}-${date}`,
    clubId: next.clubId,
    staffId,
    kind: "Course request",
    courseId,
    status: "Awaiting manager",
    date,
    requestedWeeklyWage: 0,
    reason: `${person.name} has asked to study ${course.title}. The course costs ${formatMoney(course.feeDue, true)} and would take ${course.durationDays} game days; the manager can approve it for board funding review, defer it or decline it.`,
  };
  next.staffCareerRequests ??= [];
  next.staffCareerRequests.push(request);
  next.news.unshift({ id: request.id, date: dateLabel(date), headline: `${person.name} requests a professional development course`, body: request.reason, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
  return next;
}

function firstOfNextMonth(date: string) {
  const [year, month] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1));
  return next.toISOString().slice(0, 10);
}

/** AI clubs fund a small, financially responsible number of staff qualifications over time. */
function investInAIStaffDevelopment(career: Career, fromDate: string, throughDate: string) {
  let reviewDate = firstOfNextMonth(fromDate);
  while (reviewDate <= throughDate) {
    for (const club of career.clubs) {
      if (club.id === career.clubId || !club.staff?.length) continue;
      const policy = club.dna?.spendingPolicy ?? "Balanced investment";
      const investmentChance = policy === "Bold ambition" ? 3 : policy === "Sustainable growth" ? 1 : 2;
      if (stableSeed(`${career.id}:${club.id}:${reviewDate}:staff-course-review`) % 100 >= investmentChance) continue;
      const reserve = Math.max(35_000, club.wageBudget * 3);
      if (club.balance < reserve + 4_500) continue;

      const activeStaffIds = new Set((career.staffCourseApplications ?? [])
        .filter((application) => application.clubId === club.id && (application.status === "Awaiting board" || application.status === "In progress"))
        .map((application) => application.staffId));
      const eligibleCourses = club.staff.flatMap((person) => {
        if (activeStaffIds.has(person.id) || person.ability >= 98) return [];
        const completedCourses = new Set((person.professionalQualifications ?? []).map((qualification) => qualification.courseId));
        return STAFF_DEVELOPMENT_COURSE_LIST.filter((course) => course.roles.includes(person.role)
          && course.minExperience <= person.experience
          && !completedCourses.has(course.id)
          && course.prerequisites.every((prerequisite) => completedCourses.has(prerequisite))
          && course.fee <= club.balance - reserve)
          .map((course) => ({ person, course }));
      });
      if (!eligibleCourses.length) continue;

      eligibleCourses.sort((first, second) => {
        const roleFit = (person: StaffMember, course: StaffDevelopmentCourse) => course.focus.toLowerCase().includes(person.focus.toLowerCase())
          || person.focus.toLowerCase().includes(course.focus.toLowerCase()) ? 1 : 0;
        return roleFit(second.person, second.course) - roleFit(first.person, first.course)
          || first.course.level - second.course.level
          || first.course.fee - second.course.fee
          || first.person.id.localeCompare(second.person.id);
      });
      const choiceIndex = stableSeed(`${career.id}:${club.id}:${reviewDate}:staff-course-choice`) % Math.min(eligibleCourses.length, 3);
      const { person, course } = eligibleCourses[choiceIndex];
      const fee = course.fee;
      club.balance -= fee;
      career.staffCourseApplications ??= [];
      career.staffCourseApplications.push({
        id: `ai-staff-course-${club.id}-${person.id}-${course.id}-${reviewDate}`,
        clubId: club.id,
        staffId: person.id,
        courseId: course.id,
        status: "In progress",
        submittedDate: reviewDate,
        decisionDate: reviewDate,
        completionDate: addCalendarDays(reviewDate, course.durationDays),
        attempt: 1,
        boardScore: Math.round(club.boardTrust * 0.62 + 27 + 8 + (club.balance >= fee * 3 ? 5 : 0) - (course.level - 1) * 6),
        outcomeReason: "AI board-approved development investment within the club's available cash and wage reserve.",
      });
    }
    reviewDate = firstOfNextMonth(reviewDate);
  }
}

const STAFF_PAY_REVIEW_ROLES: StaffRole[] = ["Assistant Manager", "First-Team Coach", "Goalkeeping Coach", "Fitness Coach", "Head Physio", "Head Scout", "Academy Director", "Sporting Director"];

function expectedStaffMarketWage(staff: StaffMember, club: Club, role = staff.role) {
  const rolePremium = role === "Sporting Director" ? 220 : role === "Head Scout" || role === "Academy Director" ? 120 : role === "Assistant Manager" ? 160 : 0;
  const qualificationPremium = Math.min(360, (staff.professionalQualifications?.length ?? 0) * 90);
  return Math.round((250 + staff.ability * 8.2 + staff.experience * 2 + club.reputation * 1.7 + rolePremium + qualificationPremium) / 50) * 50;
}

/** Raises a pay discussion when a proven, materially underpaid staff member is likely to seek a review. */
function generateStaffPayReviews(career: Career, fromDate: string, throughDate: string) {
  const club = career.clubs.find((item) => item.id === career.clubId);
  if (!club) return;
  let reviewDate = firstOfNextMonth(fromDate);
  while (reviewDate <= throughDate) {
    const hasOpenRequest = (career.staffCareerRequests ?? []).some((request) => request.clubId === club.id && request.status === "Awaiting manager");
    if (!hasOpenRequest) {
      const eligible = (club.staff ?? []).flatMap((person) => {
        if (!STAFF_PAY_REVIEW_ROLES.includes(person.role) || person.ability < 72) return [];
        const expected = expectedStaffMarketWage(person, club);
        if (expected < person.wage * 1.2) return [];
        const prior = (career.staffCareerRequests ?? []).filter((request) => request.clubId === club.id && request.staffId === person.id).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (prior && addCalendarDays(prior.date, prior.status === "Deferred" ? 90 : 270) > reviewDate) return [];
        return [{ person, expected, gap: expected / Math.max(1, person.wage) }];
      }).sort((first, second) => second.gap - first.gap || first.person.id.localeCompare(second.person.id));
      const candidate = eligible[0];
      if (candidate && stableSeed(`${career.id}:${candidate.person.id}:${reviewDate}:staff-pay-review`) % 100 < 18) {
        const requestedWeeklyWage = Math.round(Math.min(candidate.expected * 0.94, candidate.person.wage * 1.18) / 50) * 50;
        const reason = candidate.person.professionalQualifications?.length
          ? `Recent qualifications and strong work have moved ${candidate.person.name}'s market rate above the current contract.`
          : `${candidate.person.name} points to their experience, ability and the current market rate for ${candidate.person.role.toLowerCase()} staff.`;
        const request: StaffCareerRequest = {
          id: `staff-pay-review-${club.id}-${candidate.person.id}-${reviewDate}`,
          clubId: club.id,
          staffId: candidate.person.id,
          kind: "Pay review",
          status: "Awaiting manager",
          date: reviewDate,
          requestedWeeklyWage,
          reason,
        };
        career.staffCareerRequests ??= [];
        career.staffCareerRequests.push(request);
        career.news.unshift({ id: request.id, date: dateLabel(reviewDate), headline: `${candidate.person.name} asks to review their contract`, body: `${candidate.person.role} ${candidate.person.name} has requested a pay review. Their current wage is ${formatMoney(candidate.person.wage, true)} per week and they are asking for ${formatMoney(requestedWeeklyWage, true)}. ${reason} You can approve, defer or decline the request in Staff & board.`, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
      }

      if (!(career.staffCareerRequests ?? []).some((request) => request.clubId === club.id && request.status === "Awaiting manager")) {
        const promotionCandidate = (club.staff ?? []).flatMap((person) => {
          if (person.role !== "First-Team Coach" || person.ability < 78 || person.experience < 5 || (person.morale ?? 65) < 45) return [];
          const qualification = (person.professionalQualifications ?? []).find((item) => item.courseId === "leadership" || item.courseId === "match-analysis");
          if (!qualification) return [];
          const prior = (career.staffCareerRequests ?? []).filter((request) => request.clubId === club.id && request.staffId === person.id).sort((a, b) => b.date.localeCompare(a.date))[0];
          if (prior && addCalendarDays(prior.date, prior.status === "Deferred" ? 90 : 270) > reviewDate) return [];
          const marketWage = expectedStaffMarketWage(person, club, "Assistant Manager");
          return marketWage > person.wage ? [{ person, qualification, marketWage }] : [];
        }).sort((first, second) => second.person.ability - first.person.ability || second.person.experience - first.person.experience || first.person.id.localeCompare(second.person.id));
        const promotion = promotionCandidate[0];
        if (promotion && stableSeed(`${career.id}:${promotion.person.id}:${reviewDate}:staff-promotion`) % 100 < 24) {
          const requestedWeeklyWage = Math.round(Math.min(promotion.marketWage * 0.96, promotion.person.wage * 1.2) / 50) * 50;
          const request: StaffCareerRequest = {
            id: `staff-promotion-${club.id}-${promotion.person.id}-${reviewDate}`,
            clubId: club.id,
            staffId: promotion.person.id,
            kind: "Promotion",
            status: "Awaiting manager",
            date: reviewDate,
            requestedWeeklyWage,
            currentRole: promotion.person.role,
            targetRole: "Assistant Manager",
            reason: `${promotion.person.name} has completed the ${promotion.qualification.title} and is asking to take on assistant-manager responsibilities. Their experience and coaching record support a step into first-team leadership.`,
          };
          career.staffCareerRequests ??= [];
          career.staffCareerRequests.push(request);
          career.news.unshift({ id: request.id, date: dateLabel(reviewDate), headline: `${promotion.person.name} asks to step up as assistant manager`, body: `${request.reason} The proposed wage is ${formatMoney(requestedWeeklyWage, true)} per week. Review the role, cost and staffing plan in Staff & board.`, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
        }
      }
    }
    reviewDate = firstOfNextMonth(reviewDate);
  }
}

export function resolveStaffCareerRequest(career: Career, requestId: string, decision: "Approve" | "Decline" | "Defer") {
  const existing = (career.staffCareerRequests ?? []).find((request) => request.id === requestId && request.status === "Awaiting manager");
  if (!existing) return career;
  const next = cloneCareerForCalendarUpdate(career);
  const request = next.staffCareerRequests?.find((item) => item.id === requestId);
  const club = next.clubs.find((item) => item.id === existing.clubId);
  const staff = club?.staff?.find((person) => person.id === existing.staffId);
  if (!request || !club || !staff) return career;
  const date = getCalendarDate(next);
  if (request.kind === "Course request" && decision === "Approve") {
    const course = STAFF_DEVELOPMENT_COURSE_LIST.find((item) => item.id === request.courseId);
    request.status = "Approved";
    const option = getStaffCourseOptions(next, staff.id).find((item) => item.id === request.courseId);
    if (!course || !option?.eligible) return career;
    const submitted = commissionStaffCourse(next, staff.id, course.id, true);
    if (submitted === next) return career;
    const submittedRequest = submitted.staffCareerRequests?.find((item) => item.id === requestId);
    if (!submittedRequest) return career;
    submittedRequest.status = "Approved";
    submittedRequest.response = `Manager approved ${course.title}; the application now awaits a board decision. No course fee has been charged.`;
    submitted.news.unshift({ id: `${request.id}-manager-approve`, date: dateLabel(date), headline: `${staff.name}'s course request goes to the board`, body: submittedRequest.response, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
    submitted.news = submitted.news.slice(0, 40);
    return submitted;
  }
  if (decision === "Approve") {
    const currentStaffPayroll = (club.staff ?? []).reduce((sum, person) => sum + person.wage, 0);
    const promotedRole = request.kind === "Promotion" && request.targetRole ? request.targetRole : staff.role;
    const requestedWage = Math.max(staff.wage, request.requestedWeeklyWage);
    const increase = requestedWage - staff.wage;
    const annualCommitment = increase * 52;
    if (club.balance < Math.max(35_000, annualCommitment) || currentStaffPayroll + increase > club.wageBudget * 0.32) return career;
    staff.role = promotedRole;
    staff.wage = requestedWage;
    staff.morale = Math.min(100, (staff.morale ?? 65) + 8);
    request.status = "Approved";
    request.response = request.kind === "Promotion"
      ? `Promoted from ${request.currentRole ?? "First-Team Coach"} to ${promotedRole} at ${formatMoney(staff.wage, true)} per week. The revised role and wage are saved.`
      : `Approved at ${formatMoney(staff.wage, true)} per week. The revised wage now counts against the staff budget.`;
  } else if (decision === "Decline") {
    staff.morale = Math.max(0, (staff.morale ?? 65) - (request.kind === "Course request" ? 3 : 8));
    request.status = "Declined";
    request.response = request.kind === "Course request"
      ? "The manager declined the study request and explained that timing or club priorities do not support it now. The conversation is recorded without forcing the staff member to leave."
      : "The club declined the increase and explained its current budget position. A single decision does not trigger an automatic departure.";
  } else {
    request.status = "Deferred";
    request.response = "The manager has deferred the discussion for 90 game days so the club can review its budget and staff structure.";
  }
  const decisionText = decision === "Approve" ? request.response ?? `The revised wage is ${formatMoney(staff.wage, true)} per week.` : request.response;
  const requestLabel = request.kind === "Promotion" ? "promotion request" : request.kind === "Course request" ? "course request" : "pay review";
  next.news.unshift({ id: `${request.id}-${decision.toLowerCase()}`, date: dateLabel(date), headline: `${staff.name}'s ${requestLabel} is ${decision === "Approve" ? "approved" : decision === "Decline" ? "declined" : "deferred"}`, body: decisionText ?? `The ${requestLabel} has been recorded.`, type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update" });
  next.news = next.news.slice(0, 40);
  return next;
}

function progressStaffCourses(career: Career, throughDate: string) {
  for (const application of career.staffCourseApplications ?? []) {
    const course = STAFF_DEVELOPMENT_COURSE_LIST.find((item) => item.id === application.courseId);
    const club = career.clubs.find((item) => item.id === application.clubId);
    const isManager = application.staffId === getManagerProfessionalDevelopmentId(career);
    const staff = isManager ? getStaffCourseParticipant(career, application.staffId) : club?.staff?.find((person) => person.id === application.staffId);
    if (!course || !club || (application.status !== "Awaiting board" && application.status !== "In progress")) continue;
    if (!staff) {
      application.status = "Withdrawn";
      application.outcomeReason = "The staff member left the club before completing their course.";
      continue;
    }
    if (application.status === "Awaiting board" && application.decisionDate <= throughDate) {
      const fitBonus = course.roles.includes(staff.role) ? 8 : 0;
      const affordabilityBonus = club.balance >= course.fee * 3 ? 5 : 0;
      const boardScore = Math.round(club.boardTrust * 0.62 + 27 + fitBonus + affordabilityBonus - (course.level - 1) * 6);
      application.boardScore = boardScore;
      if (club.balance < Math.round(course.fee * (application.attempt > 1 ? 0.7 : 1))) {
        application.status = "Declined";
        application.outcomeReason = "The club no longer has enough available cash to fund the course.";
      } else if (boardScore < 61) {
        application.status = "Declined";
        application.outcomeReason = `The board scored the request ${boardScore}/100 and declined the spend.`;
      } else {
        const fee = Math.round(course.fee * (application.attempt > 1 ? 0.7 : 1));
        club.balance -= fee;
        application.status = "In progress";
        application.completionDate = addCalendarDays(application.decisionDate, course.durationDays);
        career.finance.unshift({ date: dateLabel(application.decisionDate), label: `Staff development · ${staff.name} · ${course.title}`, amount: -fee });
        application.outcomeReason = `Approved by the board · ${boardScore}/100.`;
      }
      career.news.unshift({
        id: `${application.id}-board-decision`,
        date: dateLabel(application.decisionDate),
        headline: application.status === "In progress" ? `Board approves ${staff.name}'s ${course.title}` : `Board declines ${staff.name}'s course request`,
        body: application.status === "In progress" ? `${course.qualification} begins now and is due ${dateLabel(application.completionDate!)}. The course fee is recorded in the club ledger.` : application.outcomeReason ?? "The board has declined the course request.",
        type: "club", inboxCategory: "Boardroom", inboxRoute: "people", inboxPriority: "Update",
      });
    }
    if (application.status !== "In progress" || !application.completionDate || application.completionDate > throughDate) continue;
    const roll = stableSeed(`${application.id}:${application.attempt}:assessment`) % 100;
    const resitBonus = application.attempt > 1 ? 5 : 0;
    const passChance = Math.max(35, Math.min(96, Math.round(42 + staff.ability * 0.36 + staff.experience * 0.42 - course.difficulty * 0.22 + resitBonus)));
    if (roll < passChance) {
      const qualification = { courseId: course.id, title: course.qualification, focus: course.focus, completedDate: dateLabel(application.completionDate), attempt: application.attempt };
      if (isManager) {
        career.managerQualifications ??= [];
        career.managerQualifications.push(qualification);
        career.managerReputation = Math.min(100, career.managerReputation + Math.max(1, course.abilityGain - 1));
      } else {
        staff.professionalQualifications ??= [];
        staff.professionalQualifications.push(qualification);
        staff.ability = Math.min(100, staff.ability + course.abilityGain);
        staff.wage = Math.max(staff.wage, Math.round((250 + staff.ability * 12 + club.reputation * 4) / 50) * 50);
      }
      application.status = "Passed";
      application.outcomeReason = `Passed the assessment with ${passChance}% predicted pass probability.`;
    } else {
      application.status = "Failed";
      application.outcomeReason = `The assessment was not passed (${passChance}% predicted pass probability). A reduced-fee resit is available.`;
    }
    if (club.id === career.clubId || club.reputation >= 84) {
      career.news.unshift({
        id: `${application.id}-assessment`,
        date: dateLabel(application.completionDate),
        headline: application.status === "Passed" ? `${staff.name} earns ${course.qualification}` : `${staff.name} needs to resit the ${course.title}`,
        body: application.status === "Passed" ? isManager
          ? `${staff.name} passed the course assessment. The qualification has been added to the manager record and their reputation is now ${career.managerReputation}.`
          : `${staff.name} passed the course assessment. Their ability is now ${staff.ability}, which feeds into the club's coaching and development standards.`
          : application.outcomeReason ?? "The course assessment was not passed.",
        type: "club",
        ...(club.id === career.clubId ? { inboxCategory: "Training" as const, inboxRoute: "people" as const, inboxPriority: "Update" as const } : {}),
      });
    }
  }
  career.news = career.news.slice(0, 40);
}

export function releaseStaff(career: Career, staffId: string) {
  const next = normalizeCareer(career);
  const club = getClub(next);
  const collection = [club.staff ?? [], club.board ?? []].find((people) => people.some((person) => person.id === staffId));
  const member = collection?.find((person) => person.id === staffId);
  if (!collection || !member) return career;
  collection.splice(collection.indexOf(member), 1);
  ensureClubResponsibilities(club);
  next.staffChanges![staffId] = null;
  const severance = Math.round(member.wage * 4);
  club.balance -= severance;
  if (isBoardRole(member.role)) club.boardTrust = Math.max(0, club.boardTrust - (member.role === "Chairperson" ? 4 : 2));
  next.finance.unshift({ date: "Today", label: `Staff contract ended · ${member.name} · ${member.role}`, amount: -severance });
  next.news.unshift({ id: `staff-release-${member.id}-${next.season}-${next.round}`, date: "Today", headline: `${member.name} leaves ${club.name}`, body: "The club reviews delegated responsibilities and reassigns them to eligible staff where possible.", type: "club" });
  next.news = next.news.slice(0, 28);
  return next;
}

export function launchKitCollection(career: Career) {
  const next = normalizeCareer(career);
  const club = getClub(next);
  if (next.round <= getSeasonWeekCount(next) || next.kitCollectionSeason === next.season || !next.kitDesignReady) return career;
  const patternCount = Object.values(next.kitPatterns!).filter((pattern) => pattern !== "Solid").length;
  const kitVariants: KitVariant[] = ["home", "away", "third"];
  const details = next.kitDesignDetails!;
  const distinctOptions = (field: "collar" | "sleeves" | "shorts" | "socks") => new Set(kitVariants.map((variant) => field === "shorts" || field === "socks" ? details[variant][field].toLowerCase() : details[variant][field])).size;
  const designVariety = ["collar", "sleeves", "shorts", "socks"].reduce((score, field) => score + Math.max(0, distinctOptions(field as "collar" | "sleeves" | "shorts" | "socks") - 1), 0);
  const appeal = Math.min(1.24, 1 + designVariety * 0.03);
  const revenue = Math.round(club.reputation * (1450 + patternCount * 190) * (0.75 + club.supporterConfidence / 200) * appeal);
  club.balance += revenue;
  next.kitCollectionSeason = next.season;
  next.kitDesignReady = true;
  next.finance.unshift({ date: "End of season", label: "New kit collection sales", amount: revenue });
  next.news.unshift({ id: `kits-${next.season}`, date: "End of season", headline: `${club.name} launch next season's kit collection`, body: `The new home, away and third shirts generate ${formatMoney(revenue)} in launch sales.`, type: "club" });
  return next;
}

export function submitKitDesignsToBoard(career: Career) {
  const next = normalizeCareer(career);
  if (next.round <= getSeasonWeekCount(next) || next.kitCollectionSeason === next.season || next.kitDesignReady) return career;
  const club = getClub(next);
  if (club.boardTrust < 30) return career;
  next.kitDesignReady = true;
  const nextSeasonYear = 2026 + next.season;
  next.news.unshift({
    id: `kit-approved-${next.season}`,
    date: "End of season",
    headline: `${club.name} board approves the new kit collection`,
    body: `The board signs off the home, away and third kit designs for the ${nextSeasonYear}/${String(nextSeasonYear + 1).slice(-2)} season. The manager can now release them to the club superstore.`,
    type: "club",
  });
  return next;
}

export function getAcademyPlayers(career: Career) {
  return career.players.filter((player) => player.clubId === career.clubId && player.age < 21).sort((a, b) => a.age - b.age || b.potential - a.potential);
}

export function getYouthCandidates(career: Career) {
  return career.players.filter((player) => !player.retired && player.clubId === null && player.age < 18).sort((a, b) => a.age - b.age || b.potential - a.potential);
}

export type YouthRegistrationEligibility = { eligible: boolean; fee: number; reason: string };

/** Checks that academy registration follows scouting, age, association and budget rules. */
export function getYouthRegistrationEligibility(career: Career, playerId: string): YouthRegistrationEligibility {
  const club = getClub(career);
  if (!getScoutingReport(career, playerId)) return { eligible: false, fee: 0, reason: "A completed scouting report is required before registration." };
  if (career.retiredPlayerIds?.includes(playerId)) return { eligible: false, fee: 0, reason: "This player has retired from the game." };
  const prospect = career.players.find((player) => player.id === playerId) ?? getWorldPlayerDetails(playerId);
  if (!prospect || prospect.retired) return { eligible: false, fee: 0, reason: "This player is no longer available." };
  if (prospect.age >= 18) return { eligible: false, fee: 0, reason: "Academy registration is for players under 18." };
  if (prospect.clubId === club.id) return { eligible: false, fee: 0, reason: "This player is already registered with the club." };
  if (prospect.clubId !== null) return { eligible: false, fee: 0, reason: "This player is registered with another club." };
  if (prospect.country && prospect.country !== club.country) return { eligible: false, fee: 0, reason: "Under-18 players registered abroad cannot move without a permitted safeguarding exception." };
  const fee = 8_000 + prospect.age * 3_500 + club.academyLevel * 4_000;
  if (club.balance < fee) return { eligible: false, fee, reason: `The club needs ${formatMoney(fee)} available for the academy registration.` };
  return { eligible: true, fee, reason: "The completed report and registration checks are clear." };
}

export function developLocalFootballProgramme(career: Career, id: LocalFootballProgrammeId) {
  const next = normalizeCareer(career);
  const club = getClub(next);
  const programme = LOCAL_FOOTBALL_PROGRAMMES.find((entry) => entry.id === id);
  const level = getLocalFootballProgrammeLevel(club, id);
  if (!programme || level >= 3) return career;
  const totalCost = getLocalFootballProgrammeInvestmentCost(club, id, next.season);
  if (club.balance < totalCost) return career;
  club.localDevelopment ??= {};
  club.localDevelopment[id] = level + 1;
  club.localPathwaysFundedSeason = next.season;
  club.balance -= totalCost;
  club.boardTrust = Math.min(100, club.boardTrust + 1);
  club.supporterConfidence = Math.min(100, club.supporterConfidence + 1);
  next.finance.unshift({ date: "Today", label: `${programme.shortName} · level ${level + 1} and first-year delivery`, amount: -totalCost });
  next.news.unshift({ id: `local-pathway-${next.season}-${id}-${level + 1}`, date: "Today", headline: `${club.name} expand their local football pathway`, body: `${programme.shortName} reaches level ${level + 1}. The club invests in local development and funds the programme's first year of delivery.`, type: "club" });
  return next;
}

export function fundLocalFootballPathways(career: Career) {
  const next = normalizeCareer(career);
  const club = getClub(next);
  const annualCost = getLocalFootballPathwayEffects(club).annualCost;
  if (!annualCost || club.localPathwaysFundedSeason === next.season || club.balance < annualCost) return career;
  club.balance -= annualCost;
  club.localPathwaysFundedSeason = next.season;
  next.finance.unshift({ date: "Today", label: "Local football programme delivery", amount: -annualCost });
  next.news.unshift({ id: `pathways-refunded-${next.season}`, date: "Today", headline: "Community football programmes return", body: `${club.name} commits ${formatMoney(annualCost)} to restart local youth delivery for the rest of the season.`, type: "club" });
  return next;
}

function worldPlayerToPlayer(player: NonNullable<ReturnType<typeof getWorldPlayerDetails>>): Player {
  const personality = personalityForPlayer(player.id);
  return {
    id: player.id,
    name: player.name,
    nameLocaleVersion: 1,
    age: player.age,
    position: player.position,
    overall: player.overall,
    potential: player.potential,
    wage: player.wage,
    value: player.value,
    contractYears: player.contractYears,
    morale: player.morale,
    clubId: player.clubId,
    trainingFocus: player.trainingFocus,
    nationality: player.nationality,
    country: player.country,
    squadLevel: player.squadLevel,
    managerRapport: player.managerRapport,
    role: player.role,
    dateOfBirth: player.dateOfBirth,
    birthPlace: player.birthPlace,
    clubHistory: player.clubHistory,
    academyHistory: player.academyHistory,
    careerStats: player.careerStats,
    seasonStats: player.seasonStats,
    attributes: player.attributes,
    personality,
    professionalism: professionalismForPlayer(player.id, personality),
    leadership: leadershipForPlayer(player.id, player.age, personality),
  };
}

export function getScoutingAssignment(career: Career, playerId: string) {
  return (career.scoutingAssignments ?? []).find((assignment) => assignment.playerId === playerId && assignment.managerId === career.id && assignment.clubId === career.clubId) ?? null;
}

export function getScoutingDaysRemaining(career: Career, playerId: string) {
  const assignment = getScoutingAssignment(career, playerId);
  if (!assignment) return 0;
  const current = new Date(`${getCalendarDate(career)}T12:00:00.000Z`).getTime();
  const available = new Date(`${assignment.availableDate}T12:00:00.000Z`).getTime();
  return Math.max(0, Math.ceil((available - current) / 86_400_000));
}

export function getScoutingReport(career: Career, playerId: string) {
  const report = (career.scoutingReports ?? []).find((item) => item.playerId === playerId && (item.managerId === career.id || item.clubId === career.clubId)) ?? null;
  return report && (!report.availableDate || getCalendarDate(career) >= report.availableDate) ? report : null;
}

export function getPlayerTrial(career: Career, playerId: string) {
  return (career.playerTrials ?? []).find((trial) => trial.playerId === playerId && trial.managerId === career.id && trial.clubId === career.clubId) ?? null;
}

export function getPlayerTrialDaysRemaining(career: Career, trial: PlayerTrial) {
  if (trial.status !== "In progress") return 0;
  const current = new Date(`${getCalendarDate(career)}T12:00:00.000Z`).getTime();
  const available = new Date(`${trial.availableDate}T12:00:00.000Z`).getTime();
  return Math.max(0, Math.ceil((available - current) / 86_400_000));
}

export function startPlayerTrial(career: Career, playerId: string) {
  if (career.unemployed || career.ownershipCareer || getScoutingReport(career, playerId) || getPlayerTrial(career, playerId)?.status === "In progress") return career;
  const source = career.players.find((player) => player.id === playerId) ?? getWorldPlayerDetails(playerId);
  if (!source || source.retired || source.age < 5 || source.age > 20 || source.clubId !== null || career.retiredPlayerIds?.includes(playerId)) return career;
  const next = normalizeCareer(career);
  const club = getClub(next);
  if (source.age < 18 && source.country !== club.country) return career;
  const trialDays = source.age < 18 ? 7 : 10;
  const trialCost = source.age < 18 ? 750 : 2_000;
  if (club.balance < trialCost) return career;
  if (!next.players.some((player) => player.id === playerId)) next.players.push(worldPlayerToPlayer(getWorldPlayerDetails(playerId)!));
  next.playerTrials ??= [];
  const startDate = getCalendarDate(next);
  const availableDate = addCalendarDays(startDate, trialDays);
  const trial: PlayerTrial = {
    id: `trial-${next.id}-${playerId}-${startDate}`,
    playerId,
    playerName: source.name,
    age: source.age,
    managerId: next.id,
    clubId: club.id,
    startDate,
    availableDate,
    status: "In progress",
  };
  next.playerTrials.unshift(trial);
  next.playerTrials = next.playerTrials.slice(0, 80);
  club.balance -= trialCost;
  next.finance.unshift({ date: dateLabel(startDate), label: `Player trial · ${source.name}`, amount: -trialCost });
  next.news.unshift({
    id: trial.id,
    date: dateLabel(startDate),
    headline: `${source.name} arrives on trial`,
    body: `${source.age}-year-old ${source.nationality ?? "prospect"} joins ${club.name} for a ${trialDays}-day assessment. Coaches and scouts will file an ability, potential and valuation report on ${dateLabel(availableDate)}.`,
    type: "club",
    inboxCategory: "Scouting",
    inboxRoute: "transfers",
    relatedPlayerIds: [playerId],
    relatedClubIds: [club.id],
  });
  return next;
}

function completeDueScoutingAssignments(career: Career, throughDate: string) {
  const pending = career.scoutingAssignments ?? [];
  const completed: ScoutingAssignment[] = [];
  for (let index = pending.length - 1; index >= 0; index -= 1) {
    const assignment = pending[index];
    if (assignment.availableDate > throughDate) continue;
    const player = career.players.find((item) => item.id === assignment.playerId) ?? getWorldPlayerDetails(assignment.playerId);
    pending.splice(index, 1);
    if (!player || (career.scoutingReports ?? []).some((report) => report.playerId === assignment.playerId && report.managerId === assignment.managerId && report.clubId === assignment.clubId)) continue;
    career.scoutingReports ??= [];
    career.scoutingReports.push({
      id: assignment.id,
      playerId: player.id,
      managerId: assignment.managerId,
      clubId: assignment.clubId,
      currentAbility: player.overall,
      potential: player.potential,
      marketValue: player.value,
      season: assignment.season,
      round: assignment.round,
      availableDate: assignment.availableDate,
    });
    const completionNotice: NewsItem = {
      id: `scout-complete-${assignment.id}`,
      date: dateLabel(assignment.availableDate),
      headline: `${player.name} scouting assessment complete`,
      body: `The five-day assessment is filed in ${career.manager}'s manager file and ${getClub(career, assignment.clubId).name}'s club scouting file. Ability, potential and valuation are now available.`,
      type: "club",
      inboxCategory: "Scouting",
      inboxRoute: "transfers",
      relatedPlayerIds: [player.id],
      relatedClubIds: [assignment.clubId],
    };
    career.news.unshift(completionNotice);
    career.managerDailyBriefings = [...(career.managerDailyBriefings ?? []), completionNotice].slice(-180);
    completed.push(assignment);
  }
  for (const trial of career.playerTrials ?? []) {
    if (trial.status !== "In progress" || trial.availableDate > throughDate) continue;
    const player = career.players.find((item) => item.id === trial.playerId);
    if (!player || player.retired) continue;
    trial.status = "Complete";
    career.scoutingReports ??= [];
    if (!career.scoutingReports.some((report) => report.playerId === player.id && report.managerId === trial.managerId && report.clubId === trial.clubId)) {
      career.scoutingReports.push({
        id: trial.id,
        playerId: player.id,
        managerId: trial.managerId,
        clubId: trial.clubId,
        currentAbility: player.overall,
        potential: player.potential,
        marketValue: player.value,
        season: career.season,
        round: career.round,
        availableDate: trial.availableDate,
      });
    }
    const completionNotice: NewsItem = {
      id: `trial-complete-${trial.id}`,
      date: dateLabel(trial.availableDate),
      headline: `${player.name} trial report is ready`,
      body: `The ${trial.age}-year-old's trial assessment is filed in the club and manager scouting records. Coaches report ${player.overall} current ability, ${player.potential} potential and a ${formatMoney(player.value)} valuation. The club can now offer a youth registration or contract.`,
      type: "club",
      inboxCategory: "Scouting",
      inboxRoute: "transfers",
      relatedPlayerIds: [player.id],
      relatedClubIds: [trial.clubId],
    };
    career.news.unshift(completionNotice);
    career.managerDailyBriefings = [...(career.managerDailyBriefings ?? []), completionNotice].slice(-180);
  }
  for (const assignment of career.areaScoutingAssignments ?? []) {
    if (assignment.status !== "In progress" || assignment.availableDate > throughDate) continue;
    const league = assignment.scope === "league"
      ? [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((item) => item.id === assignment.targetId)
      : null;
    const regionParts = assignment.targetId.split("::");
    const criteria = assignment.scope === "academy"
      ? { clubId: assignment.targetId }
      : assignment.scope === "region"
        ? { country: regionParts[0], region: regionParts[1] }
        : assignment.scope === "continent"
          ? { continent: assignment.targetId as WorldContinent }
          : assignment.scope === "nation"
            ? { country: assignment.targetId }
            : { leagueName: league?.name ?? assignment.targetLabel };
    const group = assignment.scope === "academy" ? "Academy" : "All players";
    const ageRange = AREA_SCOUTING_AGE_BANDS[assignment.ageBand ?? "Any age"] ?? {};
    const minimumAge = Math.max(assignment.scope === "academy" ? 5 : 0, ageRange.minAge ?? 0) || undefined;
    const leadLimit = getAreaScoutingLeadLimit(career, assignment.scoutAbility ?? 50, assignment.scoutRegionalExpertise ?? 0);
    const roleBrief = assignment.tacticalRole && assignment.tacticalRole !== "Any"
      ? assignment.tacticalRole
      : assignment.playerPosition && assignment.playerPosition !== "Any" ? `${assignment.playerPosition} players` : "the wider player pool";
    const ageBrief = assignment.ageBand && assignment.ageBand !== "Any age" ? ` aged ${assignment.ageBand.split("·").at(-1)?.trim() ?? assignment.ageBand}` : "";
    const findings = searchWorldDatabase("", group, 0, leadLimit, {
      ...criteria,
      minAge: minimumAge,
      maxAge: ageRange.maxAge,
      position: assignment.playerPosition && assignment.playerPosition !== "Any" ? assignment.playerPosition : undefined,
      role: assignment.tacticalRole && assignment.tacticalRole !== "Any" ? assignment.tacticalRole : undefined,
    }).players;
    assignment.resultPlayerIds = findings.map((player) => player.id);
    assignment.status = "Complete";
    career.news.unshift({
      id: `area-scout-complete-${assignment.id}`,
      date: dateLabel(assignment.availableDate),
      headline: `${assignment.targetLabel} recruitment report complete`,
      body: `${assignment.scoutName ?? "The club scouting network"} has identified ${findings.length} ${roleBrief} leads${ageBrief} in this ${assignment.scope} assignment. Names, clubs, positions and ages are filed in the scouting desk; ability and potential remain hidden until each player receives an individual assessment or trial.`,
      type: "club",
      inboxCategory: "Scouting",
      inboxRoute: "transfers",
      relatedPlayerIds: findings.slice(0, 6).map((player) => player.id),
    });
  }
  return completed;
}

function completeDueOppositionScouting(career: Career, throughDate: string) {
  for (const assignment of career.oppositionScoutingAssignments ?? []) {
    if (assignment.status !== "In progress" || assignment.availableDate > throughDate) continue;
    assignment.status = "Complete";
    if ((career.oppositionScoutingReports ?? []).some((report) => report.fixtureId === assignment.fixtureId
      && report.managerId === assignment.managerId && report.clubId === assignment.clubId)) continue;
    const fixture = getCareerFixture(career, assignment.fixtureId);
    if (!fixture || fixture.played || fixture.date <= throughDate || fixture.homeClubId !== assignment.opponentClubId && fixture.awayClubId !== assignment.opponentClubId) continue;
    const findings = buildOppositionScoutingSnapshot(career, fixture, assignment.opponentClubId);
    const report: OppositionScoutingReport = {
      id: assignment.id,
      fixtureId: assignment.fixtureId,
      opponentClubId: assignment.opponentClubId,
      managerId: assignment.managerId,
      clubId: assignment.clubId,
      commissionedDate: assignment.commissionedDate,
      completedDate: assignment.availableDate,
      ...findings,
    };
    career.oppositionScoutingReports ??= [];
    career.oppositionScoutingReports.unshift(report);
    career.oppositionScoutingReports = career.oppositionScoutingReports.slice(0, 100);
    const opponent = getClub(career, assignment.opponentClubId);
    career.news.unshift({
      id: `opposition-scout-complete-${assignment.id}`,
      date: dateLabel(assignment.availableDate),
      headline: `Opposition report filed · ${opponent.name}`,
      body: `The analysis team has filed a ${findings.opponentConfidence}% confidence report. Their recent pattern: ${findings.opponentPattern} The report and suggested ${findings.recommendedPlan.toLowerCase()} rehearsal are saved in the manager and club files.`,
      type: "club",
      inboxCategory: "Scouting",
      inboxRoute: "tactics",
      relatedClubIds: [opponent.id],
    });
  }
}

function addScoutingCompletionNews(career: Career, _fromDate: string, throughDate: string) {
  completeDueScoutingAssignments(career, throughDate);
  completeDueOppositionScouting(career, throughDate);
  generateStaffPayReviews(career, _fromDate, throughDate);
  investInAIStaffDevelopment(career, _fromDate, throughDate);
  progressStaffCourses(career, throughDate);
}

export function getScoutingCost(career: Career, playerId: string) {
  if (getScoutingReport(career, playerId) || getScoutingAssignment(career, playerId)) return 0;
  const player = career.players.find((item) => item.id === playerId) ?? getWorldPlayerDetails(playerId);
  if (!player || player.retired || career.retiredPlayerIds?.includes(playerId) || player.clubId === career.clubId) return 0;
  const base = player.age < 18 ? 1_400 : player.clubId === null ? 1_800 : 2_800;
  const club = getClub(career);
  const levelDiscount = Math.min(0.2, Math.max(0, club.scoutLevel - 1) * 0.04);
  const discount = 1 - Math.min(0.36, levelDiscount + getResponsibilityEffects(career).scoutingDiscount);
  const dna = club.dna ?? createClubDNA(club.id, club.name, club.reputation);
  const playerCountry = "country" in player ? String(player.country ?? "") : "";
  const recruitmentDiscount = dna.recruitmentPolicy === "Academy pathway" && player.age < 18
    ? 0.18
    : dna.recruitmentPolicy === "Regional scouting" && playerCountry === club.country
      ? 0.18
      : dna.recruitmentPolicy === "Value market" && player.clubId === null
        ? 0.16
        : dna.recruitmentPolicy === "Proven talent" && player.age >= 25
          ? 0.12
          : 0;
  return Math.round((base * discount * (1 - recruitmentDiscount)) / 100) * 100;
}

export function scoutPlayer(career: Career, playerId: string) {
  const next = normalizeCareer(career);
  if (getScoutingReport(career, playerId) || getScoutingAssignment(career, playerId)) return career;
  const player = next.players.find((item) => item.id === playerId) ?? getWorldPlayerDetails(playerId);
  const club = getClub(next);
  if (!player || player.retired || next.retiredPlayerIds?.includes(playerId) || player.clubId === club.id) return career;
  const cost = getScoutingCost(career, playerId);
  if (!cost || club.balance < cost) return career;
  const commissionedDate = getCalendarDate(next);
  const availableDate = addCalendarDays(commissionedDate, 5);
  const assignment: ScoutingAssignment = {
    id: `scout-${career.id}-${playerId}`,
    playerId,
    managerId: career.id,
    clubId: club.id,
    commissionedDate,
    availableDate,
    season: career.season,
    round: career.round,
  };
  next.scoutingAssignments!.push(assignment);
  club.balance -= cost;
  next.finance.unshift({ date: dateLabel(commissionedDate), label: `Scouting assessment · ${player.name}`, amount: -cost });
  next.news.unshift({ id: assignment.id, date: dateLabel(commissionedDate), headline: `Scouts begin a five-day assessment of ${player.name}`, body: `A detailed ability, potential and valuation report is due ${dateLabel(availableDate)}. The commission is saved to ${career.manager}'s manager file and ${club.name}'s club file.`, type: "club" });
  return next;
}

export function toggleScoutingShortlist(career: Career, playerId: string) {
  const currentIds = career.scoutingShortlistPlayerIds ?? [];
  if (currentIds.includes(playerId)) return { ...career, scoutingShortlistPlayerIds: currentIds.filter((id) => id !== playerId) };
  const player = career.players.find((item) => item.id === playerId) ?? getWorldPlayerDetails(playerId);
  if (!player || player.retired || career.retiredPlayerIds?.includes(playerId) || currentIds.length >= 40) return career;
  return { ...career, scoutingShortlistPlayerIds: [...currentIds, playerId] };
}

export function getAreaScoutingDaysRemaining(career: Career, assignment: AreaScoutingAssignment) {
  if (assignment.status !== "In progress") return 0;
  const current = new Date(`${getCalendarDate(career)}T12:00:00.000Z`).getTime();
  const available = new Date(`${assignment.availableDate}T12:00:00.000Z`).getTime();
  return Math.max(0, Math.ceil((available - current) / 86_400_000));
}

export function getAreaScoutingCrew(career: Career) {
  const club = getClub(career);
  const scout = responsibilityMember(club, "scouting");
  return scout
    ? { id: scout.id, name: scout.name, ability: responsibilityAbility(career, "scouting") }
    : { id: null, name: career.manager, ability: 50 };
}

const SCOUT_NATIONALITY_COUNTRY: Record<string, string> = {
  English: "England", Scottish: "Scotland", Welsh: "Wales", Irish: "Ireland", French: "France", German: "Germany",
  Spanish: "Spain", Italian: "Italy", Dutch: "Netherlands", Portuguese: "Portugal", Danish: "Denmark", Swedish: "Sweden",
  Norwegian: "Norway", Nigerian: "Nigeria", Ghanaian: "Ghana", "South African": "South Africa", American: "United States",
  Japanese: "Japan", Australian: "Australia", Canadian: "Canada", Polish: "Poland", Croatian: "Croatia", Brazilian: "Brazil", Argentine: "Argentina",
};

function getScoutingTargetGeography(career: Career, scope: AreaScoutingScope, targetId: string) {
  const seedClubs = [...CLUB_SEEDS.map((seed) => ({ ...seed, country: "England" })), ...WORLD_CLUB_SEEDS];
  if (scope === "academy") {
    const club = career.clubs.find((item) => item.id === targetId) ?? seedClubs.find((item) => item.short === targetId);
    return club ? { country: club.country, region: club.region } : null;
  }
  if (scope === "region") {
    const [country, region] = targetId.split("::");
    return country && region ? { country, region } : null;
  }
  if (scope === "nation") return { country: targetId };
  if (scope === "continent") return { continent: targetId as WorldContinent };
  const league = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((item) => item.id === targetId);
  if (!league) return null;
  const seed = seedClubs.find((item) => item.leagueId === targetId);
  return { country: league.country ?? seed?.country, region: seed?.region };
}

export function getAreaScoutingRegionalExpertise(career: Career, scope: AreaScoutingScope, targetId: string) {
  const scout = responsibilityMember(getClub(career), "scouting");
  if (!scout) return 0;
  const target = getScoutingTargetGeography(career, scope, targetId);
  if (!target) return 0;
  const scoutCountry = SCOUT_NATIONALITY_COUNTRY[scout.nationality];
  const scoutContinent = WORLD_COUNTRIES.find((item) => item.country === scoutCountry)?.continent
    ?? (/(europe)/i.test(scout.region) ? "Europe" : /(asia)/i.test(scout.region) ? "Asia" : /(africa)/i.test(scout.region) ? "Africa" : /(north america)/i.test(scout.region) ? "North America" : /(south america)/i.test(scout.region) ? "South America" : /(oceania)/i.test(scout.region) ? "Oceania" : undefined);
  const targetCountry = "country" in target ? target.country : undefined;
  const targetContinent = "continent" in target ? target.continent : targetCountry ? WORLD_COUNTRIES.find((item) => item.country === targetCountry)?.continent : undefined;
  let expertise = 0;
  if ("region" in target && target.region && scout.region.toLocaleLowerCase() === target.region.toLocaleLowerCase()) expertise += 14;
  if (targetCountry && scoutCountry === targetCountry) expertise += 10;
  if (targetContinent && scoutContinent === targetContinent) expertise += 6;
  if ((scope === "nation" || scope === "continent" || scope === "league") && scout.focus.toLocaleLowerCase().includes("international")) expertise += 3;
  return Math.max(0, Math.min(24, expertise));
}

export function getAreaScoutingDuration(career: Career, scope: AreaScoutingScope, regionalExpertise = 0) {
  const baseDays = scope === "academy" ? 10 : scope === "region" ? 12 : scope === "continent" ? 15 : scope === "nation" ? 8 : 6;
  const scout = getAreaScoutingCrew(career);
  const abilityDays = Math.round(baseDays * (1.25 - Math.max(20, Math.min(100, scout.ability)) * 0.005));
  return Math.max(3, abilityDays - (regionalExpertise >= 12 ? 1 : 0));
}

export function getAreaScoutingLeadLimit(career: Career, ability = getAreaScoutingCrew(career).ability, regionalExpertise = 0) {
  const effectiveAbility = Math.max(20, Math.min(100, ability));
  return Math.max(8, Math.min(28, Math.round(8 + effectiveAbility * 0.16) + Math.round(Math.max(0, Math.min(24, regionalExpertise)) / 6)));
}

export function getAreaScoutingTravelCost(career: Career, scope: AreaScoutingScope, targetId?: string) {
  if (!targetId) return 0;
  const baseTravel = scope === "academy" ? 1_500 : scope === "region" ? 3_000 : scope === "league" ? 5_000 : scope === "nation" ? 8_000 : 28_000;
  const expertise = getAreaScoutingRegionalExpertise(career, scope, targetId);
  return Math.round(baseTravel * (1 - Math.min(0.5, expertise / 48)) / 1_000) * 1_000;
}

export function getAreaScoutingCost(career: Career, scope: AreaScoutingScope, targetId?: string) {
  const club = getClub(career);
  const baseCost = scope === "academy" ? 30_000 : scope === "region" ? 65_000 : scope === "continent" ? 100_000 : scope === "nation" ? 38_000 : 24_000;
  const scoutingTeamCost = Math.round(baseCost * Math.max(0.62, 1 - (club.scoutLevel - 1) * 0.045) / 1_000) * 1_000;
  return Math.max(4_000, scoutingTeamCost + getAreaScoutingTravelCost(career, scope, targetId));
}

export function startAreaScouting(career: Career, scope: AreaScoutingScope, targetId: string, brief: AreaScoutingBrief = {}) {
  if (career.unemployed || career.ownershipCareer) return career;
  const playerPosition = brief.position ?? "Any";
  const tacticalRole = brief.role ?? "Any";
  const ageBand = brief.ageBand ?? "Any age";
  if (playerPosition !== "Any" && !["GK", "DEF", "MID", "FWD"].includes(playerPosition)) return career;
  if (!Object.hasOwn(AREA_SCOUTING_AGE_BANDS, ageBand)) return career;
  if (tacticalRole !== "Any") {
    const roleFitsPosition = playerPosition === "Any"
      ? Object.values(POSITION_ROLE_OPTIONS).some((roles) => roles.includes(tacticalRole))
      : POSITION_ROLE_OPTIONS[playerPosition].includes(tacticalRole);
    if (!roleFitsPosition) return career;
  }
  const targetClub = scope === "academy" ? career.clubs.find((item) => item.id === targetId) : null;
  const league = scope === "league" ? [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((item) => item.id === targetId) : null;
  const country = scope === "nation" ? WORLD_COUNTRIES.find((item) => item.country === targetId) : null;
  const continent = scope === "continent" ? WORLD_COUNTRIES.find((item) => item.continent === targetId) : null;
  const [targetRegionCountry, targetRegionName] = scope === "region" ? targetId.split("::") : [];
  const regionExists = scope === "region" && [
    ...CLUB_SEEDS.map((item) => ({ ...item, country: "England" })),
    ...WORLD_CLUB_SEEDS,
  ].some((item) => item.country === targetRegionCountry && item.region === targetRegionName);
  if (scope === "academy" && !targetClub || scope === "league" && !league || scope === "nation" && !country || scope === "continent" && !continent || scope === "region" && !regionExists) return career;
  const club = getClub(career);
  const targetLabel = scope === "academy" ? `${targetClub!.name} Academy` : scope === "league" ? league!.name : scope === "nation" ? country!.country : scope === "continent" ? continent!.continent : scope === "region" ? `${targetRegionName} · ${targetRegionCountry}` : targetId;
  const duplicate = (career.areaScoutingAssignments ?? []).some((item) => item.status === "In progress"
    && item.scope === scope && item.targetId === targetId
    && (item.playerPosition ?? "Any") === playerPosition && (item.tacticalRole ?? "Any") === tacticalRole
    && (item.ageBand ?? "Any age") === ageBand);
  if (duplicate) return career;
  const assignmentCost = getAreaScoutingCost(career, scope, targetId);
  if (club.balance < assignmentCost) return career;
  const next = normalizeCareer(career);
  const scout = getAreaScoutingCrew(next);
  const regionalExpertise = getAreaScoutingRegionalExpertise(next, scope, targetId);
  const days = getAreaScoutingDuration(next, scope, regionalExpertise);
  const commissionedDate = getCalendarDate(next);
  const id = `${next.id}-${scope}-${stableSeed(`${next.season}:${targetId}:${playerPosition}:${tacticalRole}:${ageBand}:${commissionedDate}:${next.areaScoutingAssignments?.length ?? 0}`)}`;
  const assignment: AreaScoutingAssignment = { id, scope, targetId, targetLabel, commissionedDate, availableDate: addCalendarDays(commissionedDate, days), managerId: next.id, clubId: club.id, scoutId: scout.id, scoutName: scout.name, scoutAbility: scout.ability, scoutRegionalExpertise: regionalExpertise, playerPosition, tacticalRole, ageBand, status: "In progress", resultPlayerIds: [] };
  const assignments = next.areaScoutingAssignments ?? [];
  assignments.unshift(assignment);
  next.areaScoutingAssignments = assignments.slice(0, 40);
  getClub(next).balance -= assignmentCost;
  next.finance.unshift({ date: dateLabel(commissionedDate), label: `${scope[0].toUpperCase()}${scope.slice(1)} scouting · ${targetLabel}`, amount: -assignmentCost });
  next.news.unshift({ id: `area-scout-start-${id}`, date: dateLabel(commissionedDate), headline: `Scouts begin work in ${targetLabel}`, body: `The ${scope} assignment is expected to report in ${days} game days. Its findings will identify players for individual follow-up; ratings are not included until each player is assessed.`, type: "club", inboxCategory: "Scouting", inboxRoute: "transfers" });
  return next;
}

export function signYouthPlayer(career: Career, playerId: string) {
  const eligibility = getYouthRegistrationEligibility(career, playerId);
  if (!eligibility.eligible) return career;
  const next = normalizeCareer(career);
  let prospect = next.players.find((player) => player.id === playerId);
  if (!prospect) {
    const worldPlayer = getWorldPlayerDetails(playerId);
    if (worldPlayer) {
      prospect = worldPlayerToPlayer(worldPlayer);
      next.players.push(prospect);
    }
  }
  const club = getClub(next);
  if (!prospect || prospect.clubId !== null) return career;
  const fee = eligibility.fee;
  prospect.clubId = club.id;
  prospect.squadLevel = squadLevelForAge(prospect.age);
  prospect.contractYears = prospect.age >= 16 ? 2 : 0;
  prospect.wage = prospect.age >= 16 ? Math.round(prospect.overall * 6) : 0;
  prospect.morale = 78;
  prospect.managerRapport = 65;
  prospect.clubHistory ??= [];
  prospect.clubHistory.forEach((record) => { if (record.toSeason === null) record.toSeason = next.season; });
  prospect.clubHistory.push({ clubId: club.id, clubName: `${club.name} Academy`, country: club.country, fromSeason: next.season, toSeason: null, squadLevel: prospect.squadLevel, appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  prospect.academyHistory ??= [];
  prospect.academyHistory.push({ season: next.season, age: prospect.age, squadLevel: prospect.squadLevel, academyLevel: club.academyLevel });
  club.balance -= fee;
  const trial = getPlayerTrial(next, playerId);
  if (trial?.status === "Complete") trial.status = "Signed";
  next.finance.unshift({ date: "Today", label: `Academy registration · ${prospect.name}`, amount: -fee });
  next.news.unshift({ id: `youth-sign-${prospect.id}`, date: "Today", headline: `${prospect.name} joins the ${club.name} academy`, body: `The ${prospect.age}-year-old prospect signs a ${prospect.age >= 16 ? "scholarship agreement" : "youth development registration"}.`, type: "transfer" });
  return next;
}

export function setYouthTraining(career: Career, playerId: string, focus: string) {
  const playerIndex = career.players.findIndex((item) => item.id === playerId && item.clubId === career.clubId && item.age < 21);
  const currentPlayer = career.players[playerIndex];
  if (!currentPlayer || !getPlayerTrainingOptions(currentPlayer).includes(focus)) return career;
  const players = career.players.slice();
  players[playerIndex] = { ...currentPlayer, trainingFocus: focus, ...(positionTrainingTarget(focus) ? { positionTrainingIntensity: currentPlayer.positionTrainingIntensity ?? "Focused" } : {}) };
  return { ...career, players };
}

export function setPlayerTraining(career: Career, playerId: string, focus: string) {
  const playerIndex = career.players.findIndex((item) => item.id === playerId && item.clubId === career.clubId);
  const currentPlayer = career.players[playerIndex];
  if (!currentPlayer || !getPlayerTrainingOptions(currentPlayer).includes(focus)) return career;
  if (currentPlayer.trainingFocus === focus) return career;
  const players = career.players.slice();
  players[playerIndex] = { ...currentPlayer, trainingFocus: focus, ...(positionTrainingTarget(focus) ? { positionTrainingIntensity: currentPlayer.positionTrainingIntensity ?? "Focused" } : {}) };
  return { ...career, players };
}

export function setPlayerPositionTrainingIntensity(career: Career, playerId: string, intensity: PositionTrainingIntensity) {
  if (!["Steady", "Focused", "Intensive"].includes(intensity)) return career;
  const playerIndex = career.players.findIndex((item) => item.id === playerId && item.clubId === career.clubId);
  const currentPlayer = career.players[playerIndex];
  if (!currentPlayer || !positionTrainingTarget(currentPlayer.trainingFocus) || currentPlayer.positionTrainingIntensity === intensity) return career;
  const players = career.players.slice();
  players[playerIndex] = { ...currentPlayer, positionTrainingIntensity: intensity };
  return { ...career, players };
}

export function setPlayerPrimaryPosition(career: Career, playerId: string, target: Position) {
  const playerIndex = career.players.findIndex((item) => item.id === playerId && item.clubId === career.clubId);
  const current = career.players[playerIndex];
  if (!current || target === "GK" || target === current.position || current.age < 14 || current.age >= 36
    || (current.injuryWeeksRemaining ?? 0) > 0 || getPlayerPositionProficiency(current, target) < 70) return career;
  const positionProficiency = {
    ...(current.positionProficiency ?? {}),
    [current.position]: getPlayerPositionProficiency(current, current.position),
    [target]: getPlayerPositionProficiency(current, target),
  };
  const preferredPositions = [target, current.position, ...(current.preferredPositions ?? []).filter((position) => position !== target && position !== current.position)].slice(0, 4);
  const converted = { ...current, position: target, positionProficiency, preferredPositions, trainingFocus: current.trainingFocus === `Position: ${target}` ? "Balanced" : current.trainingFocus };
  const options = getPlayerRoleOptions(converted);
  const nextPlayer: Player = {
    ...converted,
    ...(converted.role && !options.includes(converted.role as TacticalRole) ? { role: options[0], roleFamiliarity: 45 } : {}),
  };
  const players = career.players.slice();
  players[playerIndex] = nextPlayer;
  return { ...career, players, activeTacticalSystemId: null };
}

export function setPlayerRole(career: Career, playerId: string, role: string) {
  const next = structuredClone(career);
  const player = next.players.find((item) => item.id === playerId && item.clubId === next.clubId);
  if (!player || !getPlayerRoleOptions(player).includes(role as TacticalRole) || player.role === role) return career;
  player.role = role;
  player.roleFamiliarity = Math.max(45, (player.roleFamiliarity ?? 55) - 8);
  next.activeTacticalSystemId = null;
  return next;
}

export function setPlayerIndividualInstruction(career: Career, playerId: string, instruction: string) {
  const player = career.players.find((item) => item.id === playerId && item.clubId === career.clubId && item.age >= 16);
  if (!player || !POSITION_INSTRUCTION_OPTIONS[player.position].includes(instruction as PlayerTacticalInstruction)) return career;
  if (getPlayerIndividualInstruction(career, playerId) === instruction) return career;
  const next = structuredClone(career);
  next.individualInstructions ??= {};
  next.individualInstructions[playerId] = { instruction: instruction as PlayerTacticalInstruction, familiarity: instruction === "Balanced" ? 55 : 42 };
  next.activeTacticalSystemId = null;
  return next;
}

/** Save the current match plan as a reusable named system. Eight presets are kept per career. */
export function saveTacticalSystem(career: Career, requestedName: string, replaceId?: string) {
  const name = requestedName.trim().replace(/\s+/g, " ").slice(0, 36);
  if (!name) return career;
  const systems = career.tacticalSystems ?? [];
  const existing = systems.find((system) => system.id === replaceId);
  if (!existing && systems.length >= 8) return career;
  if (systems.some((system) => system.id !== existing?.id && system.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return career;
  const managedPlayers = new Set(career.players.filter((player) => player.clubId === career.clubId && player.age >= 16).map((player) => player.id));
  const lineup = [...new Set(career.lineup.filter((playerId) => managedPlayers.has(playerId)))].slice(0, 11);
  let id = existing?.id ?? `${career.id}-tactic-${career.season}-${career.round}-${systems.length + 1}`;
  for (let suffix = 2; !existing && systems.some((system) => system.id === id); suffix += 1) id = `${career.id}-tactic-${career.season}-${career.round}-${systems.length + 1}-${suffix}`;
  const system: TacticalSystem = {
    id,
    name,
    savedSeason: career.season,
    savedRound: career.round,
    formation: Object.hasOwn(FORMATIONS, career.formation) ? career.formation : "4-3-3",
    mentality: ["Cautious", "Balanced", "Attacking"].includes(career.mentality) ? career.mentality as TacticalSystem["mentality"] : "Balanced",
    style: FOOTBALL_STYLES.includes(career.style as FootballStyle) ? career.style as FootballStyle : "Possession",
    pressingIntensity: Math.max(0, Math.min(100, Math.round(career.pressingIntensity ?? 55))),
    defensiveLine: Math.max(0, Math.min(100, Math.round(career.defensiveLine ?? 50))),
    passingTempo: Math.max(0, Math.min(100, Math.round(career.passingTempo ?? 50))),
    attackingWidth: Math.max(0, Math.min(100, Math.round(career.attackingWidth ?? 50))),
    defensiveCompactness: Math.max(0, Math.min(100, Math.round(career.defensiveCompactness ?? 55))),
    tacticalPhasePlan: normalizeTacticalPhasePlan(career.tacticalPhasePlan),
    tacticalFamiliarity: Math.max(0, Math.min(100, Math.round(career.tacticalFamiliarity ?? 55))),
    lineup,
    playerPositions: Object.fromEntries(Object.entries(career.playerPositions ?? {}).filter(([key, point]) => {
      const [phase, playerId] = key.split("|");
      return ["In possession", "In transition", "Out of possession"].includes(phase) && managedPlayers.has(playerId) && Number.isFinite(point?.x) && Number.isFinite(point?.y);
    }).map(([key, point]) => [key, { x: Math.round(point.x), y: Math.round(point.y) }])),
    playerRoles: Object.fromEntries(career.players.filter((player) => managedPlayers.has(player.id) && getPlayerRoleOptions(player).includes(player.role as TacticalRole)).map((player) => [player.id, player.role!])),
    playerRoleFamiliarity: Object.fromEntries(career.players.filter((player) => managedPlayers.has(player.id) && getPlayerRoleOptions(player).includes(player.role as TacticalRole)).map((player) => [player.id, Math.max(0, Math.min(100, Math.round(player.roleFamiliarity ?? 55)))])),
    individualInstructions: Object.fromEntries(Object.entries(career.individualInstructions ?? {}).filter(([playerId, plan]) => managedPlayers.has(playerId) && POSITION_INSTRUCTION_OPTIONS[career.players.find((player) => player.id === playerId)!.position].includes(plan.instruction)).map(([playerId, plan]) => [playerId, { ...plan }])),
    setPiecePlan: getSetPiecePlan({ ...career, lineup }),
  };
  const next = structuredClone(career);
  next.tacticalSystems = existing ? systems.map((item) => item.id === existing.id ? system : item) : [...systems, system];
  next.activeTacticalSystemId = system.id;
  return next;
}

/** Restore a tactical system and replace unavailable starters with fit, available squad players. */
export function loadTacticalSystem(career: Career, systemId: string) {
  const system = career.tacticalSystems?.find((item) => item.id === systemId);
  if (!system) return career;
  const available = career.players.filter((player) => player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) <= 0 && (player.suspensionMatchesRemaining ?? 0) <= 0);
  const slots = getFormationSlots(system.formation);
  const selected = new Set<string>();
  const lineup = slots.map((slotPosition, index) => {
    const preferred = available.find((player) => player.id === system.lineup[index] && !selected.has(player.id));
    const replacement = preferred ?? available.filter((player) => !selected.has(player.id)).sort((a, b) => Number(b.position === slotPosition) - Number(a.position === slotPosition) || b.overall - a.overall || a.name.localeCompare(b.name))[0];
    if (replacement) selected.add(replacement.id);
    return replacement?.id;
  }).filter((playerId): playerId is string => Boolean(playerId));
  const next = structuredClone(career);
  next.formation = system.formation;
  next.mentality = system.mentality;
  next.style = system.style;
  next.pressingIntensity = system.pressingIntensity;
  next.defensiveLine = system.defensiveLine;
  next.passingTempo = system.passingTempo;
  next.attackingWidth = system.attackingWidth;
  next.defensiveCompactness = system.defensiveCompactness;
  next.tacticalPhasePlan = normalizeTacticalPhasePlan(system.tacticalPhasePlan);
  next.tacticalFamiliarity = system.tacticalFamiliarity;
  next.lineup = lineup;
  next.playerPositions = Object.fromEntries(Object.entries(system.playerPositions).filter(([key]) => lineup.includes(key.split("|")[1])));
  const managedSeniorIds = new Set(next.players.filter((player) => player.clubId === next.clubId && player.age >= 16).map((player) => player.id));
  next.individualInstructions = Object.fromEntries(Object.entries(system.individualInstructions).filter(([playerId]) => managedSeniorIds.has(playerId)).map(([playerId, plan]) => [playerId, { ...plan }]));
  for (const [playerId, role] of Object.entries(system.playerRoles)) {
    const player = next.players.find((item) => item.id === playerId && managedSeniorIds.has(item.id));
    if (!player) continue;
    if (role && getPlayerRoleOptions(player).includes(role as TacticalRole)) {
      player.role = role as TacticalRole;
      player.roleFamiliarity = system.playerRoleFamiliarity[playerId] ?? player.roleFamiliarity ?? 55;
    }
  }
  next.setPiecePlan = getSetPiecePlan({ ...next, setPiecePlan: system.setPiecePlan });
  next.activeTacticalSystemId = system.id;
  return next;
}

export function deleteTacticalSystem(career: Career, systemId: string) {
  if (!career.tacticalSystems?.some((system) => system.id === systemId)) return career;
  const next = structuredClone(career);
  next.tacticalSystems = next.tacticalSystems!.filter((system) => system.id !== systemId);
  if (next.activeTacticalSystemId === systemId) next.activeTacticalSystemId = null;
  return next;
}

export function promoteYouth(career: Career, playerId: string) {
  const next = normalizeCareer(career);
  const player = next.players.find((item) => item.id === playerId && item.clubId === next.clubId && item.age >= 16 && item.age < 21);
  if (!player) return career;
  if (player.squadLevel === "First team") return career;
  if (player.squadLevel === "U18" && player.age >= 16) player.squadLevel = "Reserves";
  else if (player.squadLevel === "Reserves" && player.age >= 18) player.squadLevel = "First team";
  else return career;
  player.contractYears = Math.max(3, player.contractYears);
  player.wage = Math.max(player.wage, Math.round(player.overall * (player.squadLevel === "First team" ? 24 : 12)));
  const current = player.clubHistory?.find((record) => record.clubId === next.clubId && record.toSeason === null);
  if (current) current.squadLevel = player.squadLevel;
  if (player.academyHistory?.at(-1)?.squadLevel !== player.squadLevel) player.academyHistory?.push({ season: next.season, age: player.age, squadLevel: player.squadLevel, academyLevel: getClub(next).academyLevel });
  return next;
}

export function startStadiumProject(career: Career, name: string, cost: number, weeks: number, upgrades: Partial<Stadium>) {
  const next: Career = structuredClone(career);
  const club = getClub(next);
  if (club.stadium.project || club.boardTrust < 35 || club.balance < cost * 0.55) return career;
  club.balance -= cost;
  club.transferBudget = Math.max(0, club.transferBudget - Math.round(cost * 0.1));
  club.stadium.project = { name, weeksLeft: weeks, cost, upgrades };
  next.finance.unshift({ date: "Today", label: `Construction · ${name}`, amount: -cost });
  next.news.unshift({ id: `works-${Date.now()}`, date: "Today", headline: `Work starts on ${name}`, body: `The board approves a ${weeks}-week project for ${formatMoney(cost)}.`, type: "stadium" });
  return next;
}

export function upgradeClubFacility(career: Career, facility: "academyLevel" | "trainingLevel" | "scoutLevel") {
  const next: Career = structuredClone(career);
  const club = getClub(next);
  const level = club[facility];
  if (level >= 20) return career;
  const price = getClubFacilityUpgradeCost(level, facility);
  if (club.balance < price) return career;
  club[facility] += 1;
  club.balance -= price;
  next.finance.unshift({ date: "Today", label: `Facility investment · ${facility.replace("Level", "")}`, amount: -price });
  return next;
}

export function getClubFacilityUpgradeCost(currentLevel: number, facility: "academyLevel" | "trainingLevel" | "scoutLevel") {
  const base = facility === "scoutLevel" ? 160_000 : 225_000;
  const nextLevel = Math.max(1, Math.floor(currentLevel) + 1);
  const progression = nextLevel <= 15
    ? Math.pow(nextLevel, 1.35)
    : Math.pow(15, 1.35) * Math.pow(2.2, nextLevel - 15);
  return Math.round(base * progression / 1000) * 1000;
}

export type ManagerJobVacancy = {
  id: string;
  name: string;
  shortName: string;
  city: string;
  country: string;
  leagueId: string;
  leagueName: string;
  reputation: number;
  targetPosition: number;
  boardTrust: number;
  colors: [string, string];
  badge?: ClubBadge;
  foundedYear?: number;
};

export function getManagerJobVacancies(career: Career): ManagerJobVacancy[] {
  if (!career.unemployed || career.ownershipCareer) return [];
  const formerClub = career.clubs.find((club) => club.id === career.clubId);
  const refreshWindow = Math.floor(career.round / 5);
  const managerCeiling = career.managerReputation + 30;
  const savedClubs = new Map(career.clubs.map((club) => [club.id, club]));
  const market = CLUB_OPTIONS
    .map((directory) => {
      const club = savedClubs.get(directory.id);
      const profile = club ?? getClubDirectoryProfile(career, directory.id) ?? directory;
      const league = leagueDefinition(profile.leagueId);
      const reputation = club?.reputation ?? profile.reputation;
      const openingPressure = club?.aiTactics?.managerPressure ?? 25 + stableSeed(`${career.id}:job-pressure:${directory.id}`) % 45;
      const boardTrust = club?.boardTrust ?? 42 + stableSeed(`${career.id}:job-trust:${directory.id}`) % 31;
      const targetPosition = club?.targetPosition ?? Math.max(1, Math.min(league.clubs, Math.round(league.clubs * (reputation >= 70 ? 0.28 : reputation >= 50 ? 0.5 : 0.57))));
      const vacancy: ManagerJobVacancy = {
        id: directory.id,
        name: profile.name,
        shortName: profile.shortName,
        city: profile.city,
        country: profile.country,
        leagueId: profile.leagueId,
        leagueName: league.name,
        reputation,
        targetPosition,
        boardTrust,
        colors: profile.colors,
        badge: profile.badge,
        foundedYear: profile.foundedYear,
      };
      const randomScore = stableSeed(`${career.id}:jobs:${career.season}:${refreshWindow}:${directory.id}`) / 0xffffffff;
      // Saved club pressure opens local posts; inactive world clubs use a
      // stable seeded board profile so the international market feels alive
      // without requiring thousands of extra squads in every career file.
      const openingScore = randomScore - openingPressure / 700 - Math.max(0, 100 - boardTrust) / 1200;
      return { club: vacancy, openingScore };
    })
    .filter(({ club }) => club.id !== formerClub?.id && club.reputation <= managerCeiling)
    .sort((first, second) => first.openingScore - second.openingScore || second.club.reputation - first.club.reputation || first.club.name.localeCompare(second.club.name));

  const vacancies: ManagerJobVacancy[] = [];
  const leagues = new Set<string>();
  const countries = new Map<string, number>();
  // Only a small, changing sample of posts is open at once. Each league can
  // offer one post and no country can dominate the worldwide list.
  for (const cutoff of [0.18, 0.34, 0.5, 1]) {
    for (const candidate of market) {
      if (vacancies.length >= 18) break;
      if (candidate.openingScore > cutoff) continue;
      const { club } = candidate;
      if (leagues.has(club.leagueId) || (countries.get(club.country) ?? 0) >= 2) continue;
      vacancies.push(club);
      leagues.add(club.leagueId);
      countries.set(club.country, (countries.get(club.country) ?? 0) + 1);
    }
    if (vacancies.length >= 18) break;
  }
  return vacancies;
}

export function getJobInterviewQuestions(career: Career): JobInterviewQuestion[] {
  const previous = career.managerCareerHistory?.at(-1)?.clubName
    ?? career.clubs.find((club) => club.id === career.clubId)?.name
    ?? "your previous club";
  return [
    { prompt: `What did your time at ${previous} teach you?`, options: [{ label: "I can show how my work improved the club, even when resources were tight.", score: 10 }, { label: "I learned from the experience and will focus on the next challenge.", score: 7 }, { label: "The club made the wrong decisions; the results were not my responsibility.", score: 2 }] },
    { prompt: "Why are you applying for this role at this point in your career?", options: [{ label: "The club's level and objectives fit my record and next step.", score: 10 }, { label: "I want to get back into work and prove myself over time.", score: 7 }, { label: "I expect a bigger club to hire me immediately.", score: 1 }] },
    { prompt: "How would you approach your first month with the squad?", options: [{ label: "Assess the squad, listen to leaders, set clear standards and build one coherent plan.", score: 10 }, { label: "Start with a simple system and make measured changes after seeing the team play.", score: 8 }, { label: "Replace the existing approach immediately, regardless of the players.", score: 3 }] },
    { prompt: "What would you offer this club beyond matchday results?", options: [{ label: "A clear identity, player growth and honest alignment with the board.", score: 10 }, { label: "Hard work, organisation and a willingness to learn the club.", score: 8 }, { label: "A promise of promotion or a title in my first season.", score: 2 }] },
    { prompt: "How do you build trust with senior players and young prospects?", options: [{ label: "Set individual roles, communicate consistently and reward progress.", score: 10 }, { label: "Treat everyone fairly and let training performances guide selection.", score: 8 }, { label: "Use the same message and role for every player.", score: 3 }] },
    { prompt: "Your preferred system is being countered. What do you do?", options: [{ label: "Keep the team's principles but adapt the match plan to the opponent.", score: 10 }, { label: "Use a familiar alternative and review the data after the match.", score: 8 }, { label: "Make several drastic changes during the match without preparation.", score: 3 }] },
    { prompt: "Results turn against you. How do you respond?", options: [{ label: "Review the performances, own my decisions and target specific improvements.", score: 10 }, { label: "Stay calm, support the group and make one or two practical adjustments.", score: 8 }, { label: "Publicly blame players, officials and the board.", score: 1 }] },
    { prompt: "The club has a limited recruitment budget. What is your priority?", options: [{ label: "Strengthen the biggest weakness with affordable, role-specific recruitment.", score: 10 }, { label: "Use the academy and loans while protecting the wage structure.", score: 9 }, { label: "Spend beyond the budget on reputation alone.", score: 1 }] },
    { prompt: "How will you work with journalists after a difficult result?", options: [{ label: "Be direct, protect the players and explain the next steps without excuses.", score: 10 }, { label: "Keep comments measured and focus on the next fixture.", score: 8 }, { label: "Refuse all accountability and attack the press.", score: 2 }] },
    { prompt: "What should supporters expect from your first season?", options: [{ label: "Commitment and a recognisable plan; targets depend on squad and resources.", score: 10 }, { label: "Compete in every match and keep the club moving forward.", score: 8 }, { label: "Guaranteed promotion, regardless of the squad or finances.", score: 2 }] },
  ];
}

export function applyForManagerJob(career: Career, clubId: string) {
  const activeApplication = career.pendingJobInterview && ["shortlisted", "in-progress", "offered"].includes(career.pendingJobInterview.status);
  const club = getManagerJobVacancies(career).find((item) => item.id === clubId);
  if (!career.unemployed || activeApplication || !club) return career;
  const previousSeason = career.managerCareerHistory?.at(-1)?.seasons.at(-1);
  const achievement = previousSeason?.champion ? 12
    : previousSeason?.promoted ? 9
      : previousSeason && previousSeason.position <= Math.max(2, Math.ceil(previousSeason.clubCount * 0.25)) ? 5 : 0;
  const applicationRoll = stableSeed(`${career.id}:application:${clubId}:${career.jobApplicationSequence ?? 0}`) / 0xffffffff;
  const applicationScore = Math.max(0, Math.min(100, Math.round(50 + (career.managerReputation - club.reputation) * 0.28 + achievement + (applicationRoll - 0.5) * 30)));
  const next = structuredClone(career);
  next.jobApplicationSequence = (career.jobApplicationSequence ?? 0) + 1;
  next.pendingJobInterview = {
    clubId,
    questionIndex: 0,
    answers: [],
    applicationScore,
    status: applicationScore >= 55 ? "shortlisted" : "not-shortlisted",
  };
  return next;
}

export function startJobInterview(career: Career, clubId: string) {
  if (career.pendingJobInterview?.clubId !== clubId || career.pendingJobInterview.status !== "shortlisted") return career;
  if (!getManagerJobVacancies(career).some((club) => club.id === clubId)) return career;
  const next = structuredClone(career);
  next.pendingJobInterview = { ...next.pendingJobInterview!, questionIndex: 0, answers: [], status: "in-progress" };
  return next;
}

export function answerJobInterviewQuestion(career: Career, optionIndex: number) {
  const interview = career.pendingJobInterview;
  if (!interview || interview.status !== "in-progress") return career;
  const question = getJobInterviewQuestions(career)[interview.questionIndex];
  if (!question || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) return career;
  const next = structuredClone(career);
  const answers = [...interview.answers, optionIndex];
  const questionIndex = interview.questionIndex + 1;
  next.pendingJobInterview = questionIndex >= getJobInterviewQuestions(career).length
    ? { ...interview, questionIndex, answers, score: answers.reduce((sum, answer, index) => sum + getJobInterviewQuestions(career)[index].options[answer].score, 0), status: "unsuccessful" }
    : { ...interview, questionIndex, answers };
  if (next.pendingJobInterview.questionIndex >= getJobInterviewQuestions(career).length) {
    const score = next.pendingJobInterview.score ?? 0;
    next.pendingJobInterview.status = score >= 66 ? "offered" : "unsuccessful";
  }
  return next;
}

export function declineJobInterviewOffer(career: Career) {
  const interview = career.pendingJobInterview;
  if (!interview || interview.status !== "offered") return career;
  const next = structuredClone(career);
  next.pendingJobInterview = { ...interview, status: "declined" };
  return next;
}

function prepareCareerForInternationalAppointment(career: Career, clubId: string) {
  const seed = WORLD_CLUB_SEED_BY_SHORT.get(clubId);
  const country = seed?.country;
  if (!country || country === "England" || career.clubs.some((club) => club.id === clubId)) return career;

  // A worldwide job can point to a club whose league is not active in this
  // career yet. Build that country's normal club, squad and academy data once,
  // then merge it into the existing save so the appointment is fully playable.
  const countryCareer = createCareer(career.manager, clubId);
  const existingIds = new Set(career.clubs.map((club) => club.id));
  const addedClubs = countryCareer.clubs
    .filter((club) => club.country === country && !existingIds.has(club.id))
    .map((club) => ({
      ...club,
      leagueId: worldLeagueIdForClub(club.id, career.worldLeagueOverrides) ?? club.leagueId,
    }));
  if (!addedClubs.length) return career;

  const next: Career = structuredClone(career);
  const addedIds = new Set(addedClubs.map((club) => club.id));
  next.clubs.push(...addedClubs);
  next.players.push(...countryCareer.players.filter((player) => player.clubId && addedIds.has(player.clubId)));
  next.playerRelationships = [
    ...(next.playerRelationships ?? []),
    ...(countryCareer.playerRelationships ?? []).filter((link) => addedIds.has(link.playerId) && addedIds.has(link.linkedPlayerId)),
  ];

  const countryClubs = next.clubs.filter((club) => club.country === country);
  const today = getCalendarDate(next);
  const fixtures = generateCareerFixtures(next.season, countryClubs)
    .filter((fixture) => fixture.round >= next.round && fixture.date >= today);
  if (fixtures.length) {
    const firstFixtureDate = fixtures.reduce((earliest, fixture) => fixture.date < earliest ? fixture.date : earliest, fixtures[0].date);
    const current = new Date(`${today}T12:00:00.000Z`);
    const daysUntilSaturday = (6 - current.getUTCDay() + 7) % 7 || 7;
    const nextMatchDate = addCalendarDays(today, daysUntilSaturday);
    const firstCountryMatch = firstFixtureDate > nextMatchDate ? firstFixtureDate : nextMatchDate;
    const shiftDays = Math.round((new Date(`${firstCountryMatch}T12:00:00.000Z`).getTime() - new Date(`${firstFixtureDate}T12:00:00.000Z`).getTime()) / 86_400_000);
    next.fixtures.push(...fixtures.map((fixture) => ({ ...fixture, date: addCalendarDays(fixture.date, shiftDays) })));
  }

  // The new manager's national cup follows the country of the appointed club.
  // Scheduling from today avoids inserting cup ties into dates already played.
  const nationalCup = createDomesticCupSeason(next.season, countryClubs, country, today);
  next.domesticCup = nationalCup.cup;
  next.domesticCupFixtures = nationalCup.fixtures;
  return next;
}

function completeManagerAppointment(career: Career, clubId: string) {
  const next = normalizeCareer(prepareCareerForInternationalAppointment(career, clubId));
  next.clubId = clubId;
  next.unemployed = false;
  const appointedClub = getClub(next);
  appointedClub.boardTrust = Math.max(appointedClub.boardTrust, 45);
  appointedClub.supporterConfidence = Math.max(appointedClub.supporterConfidence, 40);
  const previousAppointment = activeManagerCareerAppointment(next);
  if (previousAppointment) endManagerCareerAppointment(next, "Moved", next.round);
  next.managerCareerHistory ??= [];
  next.managerContract = createManagerContract(appointedClub, next.managerReputation, next.season);
  next.managerCareerHistory.push(createManagerCareerAppointment(next.id, appointedClub, next.season, next.round, next.managerCareerHistory.length, next.managerContract));
  next.pressure = Math.max(8, Math.min(40, 20 + (appointedClub.reputation - next.managerReputation) * 0.25 + (62 - appointedClub.boardTrust) * 0.18));
  next.pressPressure = 12;
  next.winlessRun = 0;
  next.tacticalFamiliarity = 42;
  next.managerPromises = [];
  next.matchPreparation = undefined;
  next.managerLeave = null;
  for (const player of next.players.filter((item) => item.clubId === clubId && item.age >= 16)) {
    player.managerRapport = Math.max(38, Math.min(62, 50 + (next.managerReputation - 50) * 0.2));
  }
  next.lineup = createStartingXI(next.players, clubId, next.formation);
  next.pendingJobInterview = null;
  next.news.unshift({ id: `job-${next.id}-${clubId}-s${next.season}-r${next.round}`, date: dateLabel(getCalendarDate(next)), headline: `${next.manager} takes charge at ${getClub(next).name}`, body: `The board agree a contract through season ${next.managerContract.endSeason}, worth ${formatMoney(next.managerContract.weeklyWage)} per week, with a top-${next.managerContract.targetPosition} target.`, type: "club", relatedClubIds: [clubId] });
  return next;
}

export function applyForJob(career: Career, clubId: string) {
  const interview = career.pendingJobInterview;
  if (!career.unemployed || !interview || interview.clubId !== clubId || interview.status !== "offered" || !getManagerJobVacancies(career).some((club) => club.id === clubId)) return career;
  return completeManagerAppointment(career, clubId);
}

export function formatMoney(amount: number, compact = false) {
  return formatGameCurrency(amount, compact);
}

export function formatPlayerValue(amount: number) {
  return formatMoney(amount, true);
}

export function getFormationSlots(formation: string) {
  return FORMATIONS[formation] ?? FORMATIONS["4-3-3"];
}

export type LineupPositionAssessment = {
  playerId: string;
  playerName: string;
  naturalPosition: Position;
  assignedPosition: Position;
  fit: number;
  mismatchSeverity: number;
};

export function getLineupPositionReport(career: Career, players: (Player | null)[] = fixtureXI(career, career.clubId), formation = career.formation) {
  const slots = getFormationSlots(formation);
  const assessments: LineupPositionAssessment[] = players.flatMap((player, index) => {
    if (!player) return [];
    const assignedPosition = slots[index] ?? player.position;
    const naturalPosition = player.position;
    const positionalSuitability = getPlayerPositionProficiency(player, assignedPosition);
    const mismatchSeverity = naturalPosition === assignedPosition ? 0
      : assignedPosition === "GK" ? Math.max(3, (100 - positionalSuitability) / 8)
        : naturalPosition === "GK" ? 5
          : Math.max(0, (100 - positionalSuitability) / 12);
    return [{
      playerId: player.id,
      playerName: player.name,
      naturalPosition,
      assignedPosition,
      fit: positionalSuitability,
      mismatchSeverity,
    }];
  });
  const averageFit = assessments.length
    ? Math.round(assessments.reduce((sum, assessment) => sum + assessment.fit, 0) / assessments.length)
    : 0;
  const totalSeverity = assessments.reduce((sum, assessment) => sum + assessment.mismatchSeverity, 0);
  return {
    averageFit,
    outOfPosition: assessments.filter((assessment) => assessment.mismatchSeverity > 0).length,
    matchPenalty: Math.round(Math.min(18, totalSeverity * 0.7) * 10) / 10,
    players: assessments,
  };
}

const INTERNATIONAL_CAREER_OPTIONS = WORLD_CLUB_SEEDS.map((club) => ({ ...club, leagueName: leagueDefinition(club.leagueId).name }));
export const CLUB_OPTIONS = [...CLUB_SEEDS, ...INTERNATIONAL_CAREER_OPTIONS].map((club) => {
  const foundedYear = 1870 + stableSeed(club.short) % 88;
  const name = cleanClubDisplayName(club.name, club.short, club.city);
  return { id: club.short, name, shortName: readableClubShortName(name, club.city), city: club.city, country: club.country ?? "England", region: club.region, leagueId: club.leagueId, leagueName: leagueDefinition(club.leagueId).name, reputation: club.reputation, colors: club.colors, capacity: club.capacity, foundedYear, badge: createClubBadge(club.short, club.colors, foundedYear) };
});

const clubLookupKey = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, "").toUpperCase();
const CLUB_DIRECTORY_BY_ID = new Map(CLUB_OPTIONS.map((club) => [club.id, club]));
const CLUB_DIRECTORY_BY_LABEL = new Map(CLUB_OPTIONS.map((club) => [clubLookupKey(club.name), club]));

/** Resolve an old scoreboard/archive label back to a stable directory ID. */
export function resolveClubDirectoryId(reference: string | undefined | null) {
  const value = reference?.trim();
  if (!value) return undefined;
  const normalizedId = value.toUpperCase();
  if (CLUB_DIRECTORY_BY_ID.has(normalizedId)) return normalizedId;
  const byLabel = CLUB_DIRECTORY_BY_LABEL.get(clubLookupKey(value));
  if (byLabel) return byLabel.id;
  // Older exports sometimes used O in place of zero in the ID. Repair it only
  // when the result identifies one club, so legitimate names are untouched.
  if (!/^[A-Z0-9]{4,64}$/i.test(value) || !/\d/.test(value)) return undefined;
  const sources = new Set([normalizedId]);
  // One old export appended a check letter after the numeric club key. Strip
  // it only if a known directory ID confirms the repaired identity.
  const withoutCheckLetter = normalizedId.replace(/(?<=\d)[A-Z]$/, "");
  if (withoutCheckLetter !== normalizedId) sources.add(withoutCheckLetter);
  // Some imported career files accidentally used a fixture code plus a
  // generated row number as the club ID (for example WPR158). Strip the
  // numeric tail only when the remaining key is an exact known club ID.
  const generatedSuffix = normalizedId.match(/^([A-Z]{2,10})\d{2,8}[A-Z]{0,2}$/)?.[1];
  if (generatedSuffix && CLUB_DIRECTORY_BY_ID.has(generatedSuffix)) sources.add(generatedSuffix);
  const variants = new Set(sources);
  for (const source of sources) {
    for (let index = 0; index < source.length; index += 1) {
      const character = source[index];
      if (character !== "O" && character !== "0") continue;
      variants.add(`${source.slice(0, index)}${character === "O" ? "0" : "O"}${source.slice(index + 1)}`);
    }
    // A handful of old fixture exports transposed adjacent letters in a
    // compact club key (WLI115 for WIL115). Consider swaps only in the
    // alphabetic prefix, then require one exact directory match below.
    const firstDigit = source.search(/\d/);
    const prefixLength = firstDigit < 0 ? source.length : firstDigit;
    for (let index = 0; index < prefixLength - 1; index += 1) {
      const first = source[index];
      const second = source[index + 1];
      if (!/[A-Z]/i.test(first) || !/[A-Z]/i.test(second)) continue;
      variants.add(`${source.slice(0, index)}${second}${first}${source.slice(index + 2)}`);
    }
  }
  const candidates = new Set([...variants]
    .map((candidate) => CLUB_DIRECTORY_BY_ID.get(candidate)?.id)
    .filter((id): id is string => Boolean(id)));
  // Some archived articles joined a club's display name and stable ID without
  // a separator. Check only bounded suffixes against known IDs, then require a
  // single match before exposing it as a club profile link.
  for (const candidate of variants) {
    for (let length = Math.min(12, candidate.length); length >= 4; length -= 1) {
      const suffixMatch = CLUB_DIRECTORY_BY_ID.get(candidate.slice(-length));
      if (suffixMatch) candidates.add(suffixMatch.id);
    }
  }
  return candidates.size === 1 ? [...candidates][0] : undefined;
}

/** Turn a saved club label or old internal code into the club's public name. */
export function getClubDirectoryLabel(reference: string | undefined | null) {
  const value = reference?.trim();
  if (!value) return "Club";
  const resolvedId = resolveClubDirectoryId(value);
  if (resolvedId) return CLUB_DIRECTORY_BY_ID.get(resolvedId)?.name ?? "Club";
  const legacyName = LEGACY_DEFAULT_CLUB_NAMES[value.toUpperCase()];
  if (legacyName) return cleanClubDisplayName(legacyName, value, "") || "Club";
  const readable = cleanClubDisplayName(value, "", "");
  return readable && !isOpaqueClubDisplayName(readable, "") ? readable : "Independent Athletic Club";
}

/** Resolve a club reference against both the current directory and a saved career. */
export function resolveCareerClubId(career: Career, reference: string | undefined | null) {
  const value = reference?.trim();
  if (!value) return undefined;
  const savedById = career.clubs.find((club) => club.id === value)
    ?? career.clubs.find((club) => club.id.toUpperCase() === value.toUpperCase());
  if (savedById) return savedById.id;
  const key = clubLookupKey(value);
  const savedMatches = career.clubs.filter((club) =>
    clubLookupKey(club.name) === key || clubLookupKey(club.shortName) === key,
  );
  if (savedMatches.length === 1) return savedMatches[0].id;
  return resolveClubDirectoryId(value);
}

/** Render a readable identity when a legacy row only retained an ID/label. */
export function getReadableClubLabel(career: Career, reference?: string | null, fallbackLabel?: string | null) {
  const resolvedId = resolveCareerClubId(career, reference) ?? resolveCareerClubId(career, fallbackLabel);
  if (resolvedId) return career.clubs.find((club) => club.id === resolvedId)?.name ?? CLUB_DIRECTORY_BY_ID.get(resolvedId)?.name ?? "Club";
  const label = (fallbackLabel ?? reference ?? "").trim();
  if (!label) return "Club";
  const labelClubId = resolveClubDirectoryId(label);
  if (labelClubId) return career.clubs.find((club) => club.id === labelClubId)?.name ?? CLUB_DIRECTORY_BY_ID.get(labelClubId)?.name ?? "Club";
  const legacyName = LEGACY_DEFAULT_CLUB_NAMES[label.toUpperCase()];
  if (legacyName) return cleanClubDisplayName(legacyName, label, "") || "Club";
  const readable = cleanClubDisplayName(label, reference ?? "", "");
  return isOpaqueClubDisplayName(readable, reference ?? "") ? "Club" : readable;
}

/**
 * Directory seeds can evolve between game versions, while a career keeps its
 * original club identity. Prefer the saved club record whenever that club is
 * part of the career so legacy saves never combine one club's name with
 * another club's badge, city, colours or ground.
 */
export function getClubDirectoryProfile(career: Career, clubId: string) {
  const resolvedId = resolveClubDirectoryId(clubId) ?? clubId;
  const directory = CLUB_DIRECTORY_BY_ID.get(resolvedId);
  if (!directory) return undefined;
  const saved = career.clubs.find((club) => club.id === resolvedId);
  const leagueId = saved?.leagueId ?? worldLeagueIdForClub(resolvedId, career.worldLeagueOverrides) ?? directory.leagueId;
  if (!saved && leagueId === directory.leagueId) return directory;
  const name = cleanClubDisplayName(saved?.name ?? directory.name, resolvedId, saved?.city ?? directory.city);
  return {
    ...directory,
    name,
    shortName: readableClubShortName(name, saved?.city ?? directory.city),
    city: saved?.city ?? directory.city,
    country: saved?.country ?? directory.country,
    region: saved?.region ?? directory.region,
    leagueId,
    leagueName: leagueDefinition(leagueId).name,
    reputation: saved?.reputation ?? directory.reputation,
    colors: saved?.colors ?? directory.colors,
    capacity: saved?.stadium.capacity ?? directory.capacity,
    foundedYear: saved?.foundedYear ?? directory.foundedYear,
    badge: saved?.badge ?? directory.badge,
  };
}

export const FORMATION_OPTIONS = Object.keys(FORMATIONS);
export const TRAINING_OPTIONS = ["Balanced", "Fundamentals", "Technical", "Tactical", "Physical", "Finishing", "Goalkeeping", "Rest"];
export function getPlayerTrainingOptions(player: Player) {
  const focusedPositions = player.age >= 14 && player.age < 36 ? (["GK", "DEF", "MID", "FWD"] as Position[]).filter((position) => position !== player.position
    && position !== "GK" && player.position !== "GK" && getPlayerPositionProficiency(player, position) < 78) : [];
  return [...TRAINING_OPTIONS, ...focusedPositions.map((position) => `Position: ${position}`)];
}

function positionTrainingTarget(focus: string): Position | null {
  const target = focus.startsWith("Position: ") ? focus.slice("Position: ".length) : "";
  return ["GK", "DEF", "MID", "FWD"].includes(target) ? target as Position : null;
}

export function getPlayerRoleOptions(player: Player | Pick<Player, "position">) {
  if (!("id" in player)) return POSITION_ROLE_OPTIONS[player.position];
  const proficiencyByPosition = new Map<Position, number>((["GK", "DEF", "MID", "FWD"] as Position[]).map((position) => [position, getPlayerPositionProficiency(player, position)]));
  return ALL_TACTICAL_ROLES.filter((role) => ROLE_POSITIONS[role] === player.position || (proficiencyByPosition.get(ROLE_POSITIONS[role]) ?? 0) >= 56);
}

export function getPlayerRolePreferences(player: Player) {
  const savedOrder = player.preferredRoles?.filter((role, index, roles) => ALL_TACTICAL_ROLES.includes(role) && roles.indexOf(role) === index) ?? [];
  return getPlayerRoleOptions(player).map((role) => {
    const assessment = getPlayerRoleAssessment({ ...player, role });
    const preference = savedOrder.includes(role) ? 28 - savedOrder.indexOf(role) * 4 : 0;
    return { role, fit: assessment.fit, skillFit: assessment.skillFit, familiarity: assessment.familiarity, positionFit: assessment.positionFit, preference: Math.round(assessment.fit + preference), preferred: savedOrder.includes(role) || player.role === role };
  }).sort((first, second) => second.preference - first.preference || first.role.localeCompare(second.role)).slice(0, 3);
}

export function setPlayerRolePreference(career: Career, playerId: string, role: TacticalRole) {
  const playerIndex = career.players.findIndex((player) => player.id === playerId && player.clubId === career.clubId);
  const current = career.players[playerIndex];
  if (!current || !getPlayerRoleOptions(current).includes(role)) return career;
  const preferences = current.preferredRoles ?? [];
  const preferredRoles = preferences.includes(role)
    ? preferences.filter((item) => item !== role)
    : [role, ...preferences].slice(0, 3);
  if (preferredRoles.length === preferences.length && preferredRoles.every((item, index) => item === preferences[index])) return career;
  const players = career.players.slice();
  players[playerIndex] = { ...current, preferredRoles };
  return { ...career, players };
}

export function setPlayerPositionPreference(career: Career, playerId: string, position: Position) {
  const playerIndex = career.players.findIndex((player) => player.id === playerId && player.clubId === career.clubId);
  const current = career.players[playerIndex];
  if (!current || (position !== current.position && getPlayerPositionProficiency(current, position) < 48)) return career;
  const preferences = current.preferredPositions ?? [];
  let preferredPositions: Position[];
  if (position === current.position || preferences.includes(position)) {
    preferredPositions = [current.position, ...preferences.filter((item) => item !== current.position && item !== position)].slice(0, 3);
  } else {
    preferredPositions = [position, current.position, ...preferences.filter((item) => item !== position && item !== current.position)].slice(0, 3);
  }
  if (preferredPositions.length === preferences.length && preferredPositions.every((item, index) => item === preferences[index])) return career;
  const players = career.players.slice();
  players[playerIndex] = { ...current, preferredPositions };
  return { ...career, players };
}

export function getPlayerRoleAssessment(player: Player) {
  const role = getPlayerRoleOptions(player).includes(player.role as TacticalRole)
    ? player.role as TacticalRole
    : POSITION_ROLE_OPTIONS[player.position][0];
  const weights = ROLE_ATTRIBUTE_WEIGHTS[role];
  const attributes = player.attributes ?? profileAttributes(player.id, player.overall, player.position, player.attributeGrowth);
  const totalWeight = Object.values(weights).reduce((sum, weight) => sum + (weight ?? 0), 0);
  const skillFit = totalWeight
    ? Object.entries(weights).reduce((sum, [key, weight]) => sum + (attributes[key as PlayerAttributeKey] ?? player.overall) * (weight ?? 0), 0) / totalWeight
    : player.overall;
  const familiarity = Math.max(0, Math.min(100, player.roleFamiliarity ?? 55));
  const positionFit = getPlayerPositionProficiency(player, ROLE_POSITIONS[role]);
  const fit = Math.round(skillFit * 0.68 + familiarity * 0.08 + positionFit * 0.24);
  return {
    role,
    fit,
    skillFit: Math.round(skillFit),
    familiarity: Math.round(familiarity),
    positionFit,
    label: fit >= 82 ? "Natural" : fit >= 70 ? "Strong" : fit >= 55 ? "Developing" : "Learning",
  };
}

export function getPlayerIndividualInstruction(career: Career, playerId: string): PlayerTacticalInstruction {
  return career.individualInstructions?.[playerId]?.instruction ?? "Balanced";
}

export function getPlayerIndividualInstructionOptions(position: Position) {
  return POSITION_INSTRUCTION_OPTIONS[position];
}

export function getPlayerInstructionAssessment(career: Career, playerId: string, playersById?: ReadonlyMap<string, Player>) {
  const player = playersById?.get(playerId) ?? career.players.find((item) => item.id === playerId);
  const instruction = player ? getPlayerIndividualInstruction(career, player.id) : "Balanced";
  const familiarity = Math.max(0, Math.min(100, career.individualInstructions?.[playerId]?.familiarity ?? 55));
  const weights = instruction === "Balanced" ? undefined : INSTRUCTION_ATTRIBUTE_WEIGHTS[instruction];
  const attributes = player?.attributes ?? (player ? profileAttributes(player.id, player.overall, player.position, player.attributeGrowth) : null);
  const weightTotal = weights ? Object.values(weights).reduce((sum, weight) => sum + (weight ?? 0), 0) : 0;
  const skillFit = weights && attributes && weightTotal > 0
    ? Object.entries(weights).reduce((sum, [key, weight]) => sum + (attributes[key as PlayerAttributeKey] ?? player?.overall ?? 50) * (weight ?? 0), 0) / weightTotal
    : 55;
  const fit = Math.round(skillFit * 0.82 + familiarity * 0.18);
  return {
    instruction,
    familiarity: Math.round(familiarity),
    skillFit: Math.round(skillFit),
    fit,
    guidance: INSTRUCTION_GUIDANCE[instruction],
    label: fit >= 82 ? "Natural" : fit >= 70 ? "Strong" : fit >= 55 ? "Developing" : "Learning",
  };
}

/** A modest capped contribution keeps individual instructions from overpowering player quality. */
export function getPlayerInstructionMatchImpact(career: Career, playerId: string, playersById?: ReadonlyMap<string, Player>) {
  const assessment = getPlayerInstructionAssessment(career, playerId, playersById);
  if (assessment.instruction === "Balanced") return 0;
  const style = safeFootballStyle(career.style);
  const instruction = assessment.instruction;
  const styleFit = (style === "High press" && ["Press aggressively", "Press from front"].includes(instruction))
    || (style === "Possession" && ["Take more risks", "Switch play", "Come short"].includes(instruction))
    || (style === "Counter attack" && ["Run in behind", "Get forward", "Distribute quickly"].includes(instruction));
  const contextFit = (["Overlap", "Stay wider", "Roam wide"].includes(instruction) && (career.attackingWidth ?? 50) >= 62)
    || (instruction === "Press aggressively" && (career.pressingIntensity ?? 50) >= 62)
    || (instruction === "Hold position" && (career.defensiveLine ?? 50) <= 42);
  const raw = (assessment.skillFit - 60) * 0.009 + (assessment.familiarity - 50) * 0.004 + Number(styleFit) * 0.12 + Number(contextFit) * 0.08;
  return Math.round(Math.max(-0.42, Math.min(0.42, raw)) * 1000) / 1000;
}

export function getPlayerTrainingSummary(player: Player) {
  const targets = TRAINING_ATTRIBUTE_TARGETS[player.trainingFocus] ?? [];
  const progress = player.attributeTrainingProgress ?? {};
  const improvedAttributes = Object.entries(player.attributeGrowth ?? {})
    .filter((entry): entry is [PlayerAttributeKey, number] => Boolean(entry[1] && entry[1] > 0))
    .sort((first, second) => second[1] - first[1])
    .map(([key, value]) => ({ name: key[0].toUpperCase() + key.slice(1), value }));
  return {
    focus: player.trainingFocus,
    focusAttributes: targets.map((key) => key[0].toUpperCase() + key.slice(1)),
    progressPercent: targets.length ? Math.round(targets.reduce((sum, key) => sum + Math.min(1, progress[key] ?? 0), 0) / targets.length * 100) : 0,
    improvedAttributes,
    totalImprovements: improvedAttributes.reduce((sum, attribute) => sum + attribute.value, 0),
  };
}
export const ROOF_OPTIONS: Roof[] = ["Open sky", "Flat canopy", "Cantilever", "Continuous bowl"];

