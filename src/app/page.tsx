"use client";
import { ATTRIBUTE_GROUPS, positionAttributeReview } from "@/lib/position-attributes";
import PhaseTacticsBoard from "./phase-tactics-board";
import TacticalCommand from "./tactical-command";
import { COMMAND_SECTIONS, type CommandSection } from "@/lib/tactical-command";
import { pitchRoleAt } from "@/lib/phase-tactics";
import GameRecoveryBoundary from "./game-recovery-boundary";
import { alternateCoverage, editorialLength, relatedMediaStories, mediaTimestamp } from "@/lib/media-storylines";
import { MediaIdentity } from "./media-identity";
import PlayerTradingDesk from "./player-trading-desk";
import { scoutingReportAge } from "@/lib/scouting-report-age";
import { readGameTabCareerId, readGameTabSession, writeGameTabSession } from "@/lib/game-tab-session";
import { rankScoutingTarget } from "@/lib/scouting-target-ranking";
import { getSquadNeeds } from "@/lib/season-planning";
import { getScoutingCoverage } from "@/lib/scouting-coverage";
import { EMPTY_STATISTICS_FILTER, matchesRecruitmentStatistics, type RecruitmentStatisticsFilter } from "@/lib/recruitment-statistics";
import { ARTICLE_RESPONSES, type ArticleResponse } from "@/lib/article-responses";
import { respondToArticle } from "@/lib/game";
import { createRecruitmentList, updateRecruitmentList } from "@/lib/recruitment-lists";
import { TRANSFER_COLUMNS, transferColumns, type TransferColumnKey, type TransferColumnSetting } from "@/lib/transfer-columns";
import { scoutSpecialism } from "@/lib/scout-specialism";
import RecruitmentCompare from "./recruitment-compare";
import { developmentOpinion } from "@/lib/development-opinion";
import { getOwnerStaffShortlist } from "@/lib/ownership-shortlist";
import { setOwnerManagerWatchlist } from "@/lib/game";
import { describeClubTarget, leagueClubAmbitions } from "@/lib/club-ambition";
import { initialPlayerKnowledge, exactAgeRange, type KnowledgeProfile } from "@/lib/player-knowledge";
import { compareDirectoryValues, directoryFeeRange } from "@/lib/directory-sort";
import EuropeanCoefficients from "./european-coefficients";
import { EmbeddedCheckout, PurchaseAccess, usePurchaseAccess } from "./purchase-access";
import HelpDesk from "./help-desk";
import { getManagerMarketRumours } from "@/lib/game";
import { getLiveSubstitutionAllowance, getLiveNormalSubstitutionWindow, makeAdditionalMatchSubstitution } from "@/lib/game";
import IncomingTransferNegotiation from "./incoming-transfer-negotiation";
import AnalyticsCentre from "./analytics-centre";
import CareerIntelligence from "./career-intelligence";
import ClubOverviewHub from "./club-overview-hub";
import FixtureTravelBrief from "./fixture-travel-brief";
import PortfolioRiskComparison from "./portfolio-risk-comparison";
import ArchiveSeasonComparison from "./archive-season-comparison";
import TacticalStyleComparison from "./tactical-style-comparison";
import WorkspaceBriefing from "./workspace-briefing";
import { kitClash } from "@/lib/kit-contrast";
import SquadDepthReview from "./squad-depth-review";
import { SQUAD_VIEWS, type SquadView } from "@/lib/squad-views";
import { getLeagueForm } from "@/lib/league-form";
import { financeStressScenarios } from "@/lib/finance-stress";
import { transferCashSchedule } from "@/lib/transfer-cash-schedule";
import ManagementDesk from "./management-desk";
import ManagerStudio from "./manager-studio";
import MediaOffice from "./media-office";
import PlayerConversation from "./player-conversation";
import WrittenConversation from "./written-conversation";
import CareerAccountability from "./career-accountability";
import ManagerPressure from "./manager-pressure";
import PressInterview from "./press-interview";
import "./media-office.css";
import { delegatePressConference } from "@/lib/game";
import OwnerGovernance from "./owner-governance";
import OwnerBusinessOffice from "./owner-business-office";
import { getBusinessOwnedPercent, businessMetrics } from "@/lib/owner-business";
import { getOwnerLeadershipReview } from "@/lib/game";
import { recommendTactics, applyEvidenceTactics } from "@/lib/tactical-adviser";
import { SeasonDesk, CashForecast } from "./season-desk";
import { registrationContext } from "@/lib/season-planning";
import "./analytics-centre.css";
import { balanceNewsEdition, distinctHeadlines, getMarketNewsDesk, getRegionalNewsDesk, isUnplayedTableStory } from "@/lib/news-desk";
import { CompetitionTrophy } from "./competition-trophy";
import { competitionDisplayName, nationalTournamentName } from "@/lib/competition-names";
import { assessRecruitmentInterest, type RecruitmentInterest } from "@/lib/recruitment-interest";
import { DressingRoomNetwork } from "./dressing-room-network";
import MedicalDesk from "./medical-desk";
import { makeLiveTacticalSubstitution } from "@/lib/game";
import { AcademyAgeGroups, YouthDevelopmentCard } from "./academy-age-groups";
import { academyAgeGroup, academyDevelopmentAssessment } from "@/lib/youth-development";
import { resolveAgentProposal } from "@/lib/game";
import { estimateScoutedAttribute } from "@/lib/scouting-estimates";
import { getBackgroundPlayerProfile } from "@/lib/game";
import { getFormerPlayerPundits } from "@/lib/game";

import { ConditionalTacticsPanel } from "./conditional-tactics-panel";
import { OppositionInstructionsPanel } from "./opposition-instructions-panel";
import { SquadNumbers, ScoutingBudget, ScoutingQueue } from "./squad-planning-controls";
import ClubGroundArtwork from "./club-ground-artwork";

import { projectLiveMatchPassage, projectLivePlayerRatings, type PlaybackStart } from "@/lib/live-match-playback";
import { LIVE_MATCH_SEQUENCE_SECONDS, getLiveSimulationFrameDelta } from "@/lib/live-match-simulation";
import { MatchDeskCommentary, MatchDeskStats, MatchDeskRail, MatchDeskAnalystPreview, MatchDeskTouchlineReview, MatchDeskSnapshot, MatchDeskMiniHeat, MatchDeskBothRatings } from "./match-control-room";
import { LIVE_TACTICAL_PRESETS } from "@/lib/live-tactical-presets";
import { mergeLiveTacticalAdvice } from "@/lib/live-tactical-review";
import { registrationClosingMinute } from "@/lib/registration-calendar";
import { getSquadNumbers, getScoutingBudget } from "@/lib/game";
import { getEffectiveInboxDelegations } from "@/lib/game";
import { setManagerInboxCadence } from "@/lib/game";
import type { InboxCadence } from "@/lib/inbox-cadence";
import { swapTacticalPitchPlayers } from "@/lib/game";
import { appealFinancialSanction } from "@/lib/game";
import { financialAppealDeadline } from "@/lib/financial-appeals";
import { getOppositionTacticalAdvice, applyOppositionTacticalAdvice } from "@/lib/game";
import { WELFARE_RESPONSES } from "@/lib/player-welfare";
import { Fragment, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { CSSProperties, FormEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { createClubPersonnel, staffStartIndexForClub } from "@/lib/world-staff-database";
import { chemistryPitchLineWidth, getChemistryPitchPairKeys } from "@/lib/tactical-chemistry-links";
import { compareDetailedPositionOrder } from "@/lib/detailed-position-order";
import { buildMonthlyProfitAndLoss } from "@/lib/finance-report";
import { supporterTrend, type SupporterTrendPeriod } from "@/lib/supporter-history";
import { getFixtureAtmosphere } from "@/lib/game";
import { getLocalStandardTicketPrice } from "@/lib/game";
import { getSupporterExpectation } from "@/lib/game";
import { getPlayerPersonalityTraits } from "@/lib/game";
import { respondToSupporterEvent } from "@/lib/game";
import { SUPPORTER_EVENT_DETAILS } from "@/lib/supporter-events";
import {
  Activity,
  AlertTriangle,
  Archive,
  BadgeCheck,
  BarChart3,
  Banknote,
  Building2,
  Database,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Check,
  ChevronDown,
  Download,
  Clock3,
  Cloud,
  Coins,
  Crown,
  Dumbbell,
  Flag,
  GitFork,
  History,
  Home,
  Lightbulb,
  ListChecks,
  Mail,
  Megaphone,
  Menu,
  Palette,
  Newspaper,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Search,
  Shield,
  Shirt,
  Settings2,
  Sparkles,
  Star,
  Store,
  Trash2,
  Trophy,
  Users,
  Wallet,
  Wrench,
  X,
  BriefcaseBusiness,
  MapPin,
  GraduationCap,
  Handshake,
  Globe,
  type LucideIcon,
} from "lucide-react";
import { calculateSquadQuality } from "@/lib/squad-quality";
import {
  acceptSponsor,
  applyForManagerJob,
  answerJobInterviewQuestion,
  appointOwnerManager,
  applyForJob,
  negotiateManagerOffer,
  branchCareerTimeline,
  beginNextSeason,
  CLUB_BADGE_EMBLEMS,
  CLUB_BADGE_FIELDS,
  CLUB_BADGE_SHAPES,
  CLUB_TRAINING_CULTURE_OPTIONS,
  CLUB_OPTIONS,
  createCareerId,
  createCareer,
  createUnemployedCareer,
  createOwnershipCareer,
  openManagerTakeover,
  offerManagerTakeover,
  approveManagerTakeover,
  completeManagerTakeover,
  advanceOwnerManagerInterview,
  getOwnerManagerCompensation,
  getOwnerManagerContractDemand,
  getOwnerManagerSettlement,
  renewOwnerManagerContract,
  OWNER_MANAGER_INTERVIEW_TOPICS,
  OWNER_MANAGER_INTERVIEW_QUESTIONS,
  startOwnerManagerInterview,
  getOwnershipMarketCountries,
  loadOwnershipMarketCountry,
  withdrawOwnershipTakeover,
  getOwnershipCountryConflict,
  startOwnershipDueDiligence,
  submitOwnershipTakeoverOffer,
  reviewOwnershipTakeover,
  declineJobInterviewOffer,
  dismissOwnerManager,
  acquireOwnershipClub,
  getClubAcquisitionPrice,
  getClubFinancialForecast,
  getClubWeeklyPayroll,
  getFinancialComplianceReport,
  estimateMatchdayRevenue,
  getMatchdayProductPrice,
  getClubMarketValue,
  getOwnershipNetWorth,
  getOwnershipOutstandingDebt,
  getOwnershipBorrowingLimit,
  getOwnershipLoanTerms,
  getOwnershipTakeoverLoanTerms,
  getOwnershipTakeoverReadiness,
  investOwnerCapital,
  sellOwnershipClub,
  sellMinorityHolding,
  setOwnershipMandate,
  estimateMatchdayGate,
  fundSupporterInitiative,
  getSupporterInitiativeCost,
  getSupporterApproval,
  getStandardTicketPrice,
  setHomeTicketPrice,
  setMatchdayProductPrice,
  SUPPORTER_INITIATIVES,
  formatMoney,
  formatPlayerValue,
  getClub,
  getClubArchiveProfile,
  getClubDirectoryLabel,
  getReadableClubLabel,
  resolveCareerClubId,
  getClubDirectoryProfile,
  getCareerFixture,
  getClubBadgeDesign,
  getMatchFormationPoints,
  getMatchKickoffFormationPoints,
  assignMatchFormationSlots,
  getMatchShapeReadiness,
  getTeamTacticalExecution,
  getMatchShapeMetrics,
  getClubArchive,
  awardClubTribute,
  getClubHistoryHighlights,
  getContinentalCupPlayerHistory,
  getDomesticCupPlayerHistory,
  getLeagueSeasonHistory,
  getAreaScoutingCost,
  AREA_SCOUTING_AGE_BANDS,
  getAreaScoutingCrew,
  getAreaScoutingCrewOptions,
  getAreaScoutingDuration,
  getAreaScoutingLeadLimit,
  getAreaScoutingRegionalExpertise,
  getAreaScoutingDaysRemaining,
  getAreaScoutingTravelCost,
  getClubSeasonDocumentary,
  getClubDNAStatus,
  getClubProfessionalStandards,
  getNewsroomArchive,
  getLeadershipDynamics,
  getTacticalChemistry,
  normalizeTacticalPhasePlan,
  tacticalPhasePlanForStyle,
  getAcademyPlayers,
  fundLocalFootballPathways,
  getLocalFootballPathwayEffects,
  getLocalFootballProgrammeInvestmentCost,
  getLocalFootballProgrammeLevel,
  LOCAL_FOOTBALL_PROGRAMMES,
  getScoutingCost,
  getScoutingAssignment,
  getScoutingDaysRemaining,
  getScoutingReport,
  getYouthRegistrationEligibility,
  getPlayerTrial,
  getPlayerTrialDaysRemaining,
  getPlayerTrainingSummary,
  getPlayerTrainingOptions,
  getPlayerPositionPreferences,
  getPlayerPositionProficiency,
  getPlayerDetailedPositions,
  getPositionConversionAssessment,
  getCoachPositionConversionRecommendation,
  getPositionConversionPlayerFeedback,
  getPositionTrainingEnvironment,
  getPlayerFootProfile,
  getPlayerRoleAssessment,
  getPlayerRoleOptions,
  getPlayerRolePreferences,
  getPlayerIndividualInstruction,
  getPlayerIndividualInstructionOptions,
  getPlayerInstructionAssessment,
  isPlayerSuspendedForUpcomingFixture,
  setPlayerInLineupSlot,
  developLocalFootballProgramme,
  getYouthCandidates,
  getBoardPressureSignals,
  getActivePlayerLoans,
  getPlayerLoanMonitoringReport,
  endPlayerLoan,
  exercisePlayerLoanPurchaseOption,
  hireStaff,
  getCurrentLeague,
  addCalendarDays,
  getCalendarDate,
  getNextTransferDeadline,
  advanceTransferDeadline,
  getFormationSlots,
  getLineupPositionReport,
  getNextFixture,
  getInternationalCallups,
  getInternationalTables,
  advanceToNextCalendarEvent,
  advanceCareerCalendarDay,
  getPreSeasonPlanInfo,
  getPreSeasonFriendlyInvitations,
  schedulePreSeasonFriendly,
  getFriendlyFixtureEstimate,
  schedulePreSeasonInvitational,
  endManagerLeaveEarly,
  getSecondHalfDirectiveEffects,
  getMatchPreparation,
  getOppositionScoutingCost,
  getOppositionScoutingDaysRemaining,
  commissionOppositionScouting,
  getManagerBriefing,
  getManagerJobVacancies,
  getManagerInbox,
  getRequiredManagerInboxActions,
  MANAGER_INBOX_DELEGATION_OPTIONS,
  getClubResponsibilities,
  setManagerInboxDelegation,
  getJobInterviewQuestions,
  getUnreadManagerInboxCount,
  markAllManagerInboxRead,
  markManagerInboxRead,
  resolveContractReview,
  resolvePlayerWelfare,
  answerPressConferenceQuestion,
  resolveClubTransferBid,
  getTransferPlayer,
  MATCH_PREPARATION_PLANS,
  getSeasonWeekCount,
  isSeasonComplete,
  getTable,
  getTransferRumours,
  getUserPlayers,
  appointClubCaptain,
  appointViceCaptain,
  canOpenContractTalks,
  addManagedMatchSubstitution,
  replaceInjuredMatchPlayer,
  makeStoppageSubstitution,
  getRecruitmentInterest,
  applyLiveMatchShout,
  applyLiveMatchTactics,
  resumeConditionalMatchTactics,
  advanceManagedMatch,
  recordManagedMatchIncident,
  finishManagedMatch,
  getLiveMatchSubstitutionOptions,
  getManagedMatchPlayerRatings,
  getLiveWireEntries,
  getLiveFixtureScore,
  isLiveFixtureComplete,
  getMatchdayLiveWireEntries,
  getManagedMatchDuration,
  isManagedMatchComplete,
  formatMatchMinute,
  getSetPieceMatchEffects,
  getSetPiecePlan,
  getPlayerRelationshipMemory,
  setSetPieceDutyPlayer,
  makeManagerPromise,
  playMatchday,
  requestManagerLeave,
  setManagedMatchDirective,
  setManagedMatchTeamTalk,
  setManagedMatchPostTalk,
  setSetPieceSelection,
  saveTacticalSystem,
  loadTacticalSystem,
  deleteTacticalSystem,
  startManagedMatch,
  releaseStaff,
  promoteYouth,
  launchKitCollection,
  submitKitDesignsToBoard,
  setYouthTraining,
  setPlayerTraining,
  setPlayerRole,
  setPlayerMarketListing,
  setPlayerRolePreference,
  setPlayerPositionPreference,
  setPlayerPositionTrainingIntensity,
  setPlayerPrimaryPosition,
  setPlayerIndividualInstruction,
  setClubTrainingCulture,
  scoutPlayer,
  startPlayerTrial,
  startAreaScouting,
  toggleScoutingShortlist,
  startJobInterview,
  signYouthPlayer,
  ROOF_OPTIONS,
  getContinentalStageName,
  setPlayerSelection,
  setMatchPreparation,
  sponsorProposal,
  FORMATION_OPTIONS,
  normalizeCareer,
  CORNER_DELIVERIES,
  CORNER_ROUTINES,
  CORNER_DEFENCES,
  FREE_KICK_ROUTINES,
} from "@/lib/game";
import type { AreaScoutingAgeBand, AreaScoutingScope, Career, Club, ClubArchiveLeader, ClubBadge, ClubTrainingCulture, DetailedPosition, Fixture, FootballStyle, InternationalFixture, KitDesignCollection, KitDesignDetails, KitPattern, KitVariant, LiveMatchShout, LiveMatchTacticalChanges, ManagerBriefingRoute, ManagerCareerAppointment, ManagerInboxCategory, ManagerInboxMessage, ManagerPromise, ManagerPromiseKind, MatchEvent, MatchdayManagementPlan, MatchShapeSettings, NewsItem, Player, PlayerAttributes, PlayerStats, Position, PositionTrainingIntensity, SquadLevel, SponsorSlot, SetPieceDuty, TacticalPhasePlan, TacticalRole } from "@/lib/game";
import { ENGLISH_LEAGUES } from "@/lib/league-pyramid";
import { getPreCareerPlayerSeason, HISTORICAL_REGIONAL_LEAGUES } from "@/lib/historical-football";
import type { PreCareerPlayerSeason } from "@/lib/historical-football";
import type { LeagueId } from "@/lib/league-pyramid";
import { buildSocialFeedPosts } from "@/lib/social-feed";
import { getNewsStoryPlayerIds } from "@/lib/news-entities";
import type { SocialFeedTone } from "@/lib/social-feed";
import { WORLD_COUNTRIES, WORLD_LEAGUES, WORLD_CLUB_SEEDS } from "@/lib/world-leagues";
import { DEFAULT_GAME_SETTINGS, GAME_SETTINGS_KEY, formatGameDate, formatGameTime, readGameSettings, type GameSettings } from "@/lib/game-settings";
import { CloudCareerConflictError, getDeviceCloudRevision, selectCloudRevision, deleteOnlineCareer, isSupabaseConfigured, listOnlineCareerSaves, loadOnlineCareer, saveOnlineCareer, supabase } from "@/lib/supabase";
import type { OnlineCareerSave, OnlineCareerSummary } from "@/lib/supabase";
import { deleteLocalCareer, getActiveCareerId, LEGACY_CAREER_KEY, listLocalCareerSaves, loadLocalCareer, saveLocalCareer, setActiveCareerId, type CareerSaveSummary } from "@/lib/career-save-store";
import { loadPreviousLocalCareer, LocalCareerConflictError } from "@/lib/career-save-store";
import { parseCareerBackup } from "@/lib/career-backup";
import StadiumArchitect, { createStadiumDraft } from "./stadium-architect";

import StaffManagement from "./staff-management";
import { PlayerPortrait } from "./player-portrait";
import { getPortraitRegistrationOrder, registerPlayerPhotoPortraits } from "@/lib/player-faces";
import ContractNegotiation from "./contract-negotiation";
import TransferNegotiation from "./transfer-negotiation";
import PlayerLoanNegotiation from "./player-loan-negotiation";
import { FinanceSquadForecast } from "./succession-planner";
import SquadSuccessionPlanner from "./succession-targets";
import WorldwideJobs from "./worldwide-jobs";
import MatchdayManagementModal from "./matchday-management";
import TeamTalkOptions, { TeamTalkReaction } from "./team-talk-options";
import { YouthGuardianAction, YouthScoutingTimeline } from "./youth-scouting-controls";
import ScoutingDetailControls from "./scouting-detail-controls";
import { ClubMark, ClubWordmark } from "./brand";
import ClubNavigation from "./club-navigation";
import { DatabaseEditor, EditorStartPanel, SettingsPanel } from "./game-tools";
import { PreGameWorkspace } from "./pregame-workspace";
import { applyPreGamePatch, readPreGamePatch, preGameClubDirectory } from "@/lib/pregame-editor";
import { getWorldPlayerDetails, listWorldPlayersForClub, searchWorldDatabase, worldGroupCount, WORLD_PLAYER_COUNT, WORLD_PLAYER_COUNTRIES } from "@/lib/world-database";
import type { WorldMarketStatus } from "@/lib/world-database";
import type { WorldPlayerFilter, WorldPlayerListing } from "@/lib/world-database";
import { searchWorldStaff, getWorldStaffById } from "@/lib/world-staff-database";

const ALPHABETICAL_WORLD_PLAYER_COUNTRIES = [...WORLD_PLAYER_COUNTRIES].sort((first, second) => first.localeCompare(second, "en"));

const MatchStadiumScene = dynamic(() => import("./stadium-scene"), { ssr: false, loading: () => <div className="stadium-scene-loading">Preparing the matchday ground…</div> });

function getLeagueRegistrationCount(career: Career) {
  const registration = registrationContext(career);
  return registration.registered.length + registration.exempt.length;
}

type View = "overview" | "inbox" | "newsroom" | "archive" | "world" | "ownership" | "squad" | "tactics" | "training" | "medical" | "analytics" | "season-desk" | "succession" | "fixtures" | "international" | "calendar" | "table" | "transfers" | "scouting" | "people" | "staff" | "staff-database" | "board" | "stadium" | "finance" | "clubhouse" | "academy" | "commercial" | "editor" | "jobs" | "manager-career" | "intelligence" | "management-desk" | "manager-studio" | "settings" | "help";

const NAV_ITEMS: { id: View; label: string; icon: LucideIcon; section: string }[] = [
  { id: "overview", label: "Overview", icon: Home, section: "Club" },
  { id: "inbox", label: "Inbox", icon: Mail, section: "Club" },
  { id: "newsroom", label: "Newsroom", icon: Newspaper, section: "Club" },
  { id: "archive", label: "Club Archive", icon: Archive, section: "Club" },
  { id: "world", label: "Worldwide Clubs", icon: Globe, section: "Recruitment" },
  { id: "ownership", label: "Ownership Office", icon: Crown, section: "Club" },
  { id: "squad", label: "Squad", icon: Users, section: "Team" },
  { id: "tactics", label: "Tactics", icon: Activity, section: "Team" },
  { id: "training", label: "Training", icon: Dumbbell, section: "Team" },
  { id: "medical", label: "Medical", icon: Activity, section: "Team" },
  { id: "analytics", label: "Data Analytics Centre", icon: BarChart3, section: "Team" },
  { id: "season-desk", label: "Season Planner", icon: CalendarDays, section: "Competitions" },
  { id: "fixtures", label: "Fixtures", icon: CalendarDays, section: "Competitions" },
  { id: "international", label: "International Football", icon: Globe, section: "Competitions" },
  { id: "calendar", label: "Calendar & Leave", icon: CalendarDays, section: "Competitions" },
  { id: "table", label: "League Table", icon: Trophy, section: "Competitions" },
  { id: "transfers", label: "Transfers", icon: RefreshCw, section: "Recruitment" },
  { id: "scouting", label: "Scouting", icon: Search, section: "Recruitment" },
  { id: "staff-database", label: "Staff Database", icon: Search, section: "Recruitment" },
  { id: "staff", label: "Club Staff", icon: BriefcaseBusiness, section: "Club" },
  { id: "board", label: "Board", icon: Crown, section: "Club" },
  { id: "stadium", label: "Club Facilities", icon: Building2, section: "Club" },
  { id: "succession", label: "Squad Succession", icon: BarChart3, section: "Team" },
  { id: "finance", label: "Finances", icon: Wallet, section: "Club" },
  { id: "clubhouse", label: "Kit Designer", icon: Shirt, section: "Club" },
  { id: "academy", label: "Youth Academy", icon: GraduationCap, section: "Team" },
  { id: "editor", label: "In-Game Editor", icon: Database, section: "Game Tools" },
  { id: "jobs", label: "Worldwide Jobs", icon: BriefcaseBusiness, section: "Manager" },
  { id: "manager-career", label: "Manager Career", icon: BriefcaseBusiness, section: "Manager" },
  { id: "intelligence", label: "Career Intelligence", icon: BarChart3, section: "Manager" },
  { id: "management-desk", label: "Meetings & Reviews", icon: BarChart3, section: "Manager" },
  { id: "manager-studio", label: "Manager Workspace", icon: Activity, section: "Manager" },
  { id: "settings", label: "Settings", icon: Settings2, section: "Game Tools" },
  { id: "help", label: "Help", icon: Search, section: "Game Tools" },
];

const NAV_SECTIONS = ["Club", "Team", "Competitions", "Recruitment", "Manager", "Game Tools"] as const;
const MANAGER_WORKSPACE_VIEWS: View[] = ["manager-studio", "management-desk", "intelligence"];
const NAV_HIDDEN_VIEWS = new Set<View>(["management-desk", "intelligence"]);
const NAV_ORDER: Partial<Record<View, number>> = Object.fromEntries(
  ([
    ["overview", "inbox", "newsroom", "clubhouse", "stadium", "finance", "board", "staff", "archive", "ownership"],
    ["squad", "tactics", "training", "medical", "academy", "succession", "analytics"],
    ["season-desk", "calendar", "fixtures", "table", "international"],
    ["transfers", "scouting", "world", "staff-database"],
    ["manager-career", "jobs", "management-desk", "intelligence", "manager-studio"],
    ["editor", "settings", "help"],
  ] satisfies View[][]).flat().map((id, index) => [id, index])
);

const OWNER_VIEW_IDS = new Set<View>(["inbox", "newsroom", "archive", "world", "ownership", "fixtures", "international", "calendar", "table", "people", "staff", "staff-database", "board", "stadium", "finance", "clubhouse", "academy", "commercial", "editor", "settings", "help"]);

function managerKnowsPlayer(career: Career, player: KnowledgeProfile & { clubId?: string | null }) {
  if (player.clubId === career.clubId || Boolean(getScoutingReport(career, player.id))) return true;
  const clubReputation = player.clubReputation ?? career.clubs.find(club => club.id === player.clubId)?.reputation;
  return hasInitialPlayerKnowledge(getClub(career).country, { ...player, clubReputation });
}

const hasInitialPlayerKnowledge = initialPlayerKnowledge;

const TRANSFER_VALUE_BANDS = [
  { label: "Any value", min: 0, max: Number.POSITIVE_INFINITY },
  { label: "Under £250k", min: 0, max: 250_000 },
  { label: "£250k–£1m", min: 250_000, max: 1_000_000 },
  { label: "£1m–£5m", min: 1_000_000, max: 5_000_000 },
  { label: "£5m–£20m", min: 5_000_000, max: 20_000_000 },
  { label: "£20m+", min: 20_000_000, max: Number.POSITIVE_INFINITY },
];
const PLAYER_RATING_BANDS = [
  { label: "Any rating", min: 0, max: 101 },
  { label: "Below 40 · Developing", min: 0, max: 40 },
  { label: "40–69 · Average", min: 40, max: 70 },
  { label: "70–79 · Good", min: 70, max: 80 },
  { label: "80–85 · Quality", min: 80, max: 86 },
  { label: "86–90 · World Class", min: 86, max: 91 },
  { label: "91–95 · Elite", min: 91, max: 96 },
  { label: "96–99 · Rare", min: 96, max: 100 },

];

const MONEY = (amount: number) => formatMoney(amount, true);
const saveClubLabel = (club: string) => getClubDirectoryLabel(club);
const saveClubInitials = (club: string) => saveClubLabel(club).split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
const ordinalLabel = (value: number) => `${value}${value % 100 >= 11 && value % 100 <= 13 ? "th" : value % 10 === 1 ? "st" : value % 10 === 2 ? "nd" : value % 10 === 3 ? "rd" : "th"}`;
const KIT_PATTERNS: KitPattern[] = ["Stripes", "Hoops", "Sash", "Halves", "Quarters", "Chevron", "Pinstripes", "Fade", "Solid", "Engineered Grid", "Topographic", "Pixel Fade", "Diagonal Motion", "Contour Lines", "Split Panel", "Shadow Gradient", "Micro Dot", "Clean Block"];
const KIT_COLOUR_SWATCHES = [
  ["Cobalt", "#1258d7"], ["Sky", "#43a7e8"], ["Teal", "#12a389"],
  ["Mint", "#a7e8ce"], ["Ivory", "#f1f4ef"], ["Gold", "#e0b340"],
  ["Crimson", "#c84352"], ["Violet", "#753cbd"], ["Onyx", "#17202a"],
] as const;

function KitDesignIdeas({ club, sponsor, details, edition, selected, color, trim, disabled, onSelect }: { club: Club; sponsor: string; details: KitDesignDetails; edition: string; selected: KitPattern; color: string; trim: string; disabled: boolean; onSelect: (pattern: KitPattern) => void }) {
  return <section className="kit-design-ideas" aria-label="Kit pattern library">
    <div className="kit-design-ideas-heading"><div><p className="eyebrow">PATTERN LIBRARY</p><strong>Choose a pattern for the selected shirt</strong></div><span>{KIT_PATTERNS.length} STYLES</span></div>
    <div className="kit-design-ideas-grid">{KIT_PATTERNS.map((pattern, index) => <button type="button" key={pattern} className={`kit-design-idea ${selected === pattern ? "selected" : ""}`} aria-pressed={selected === pattern} disabled={disabled} onClick={() => onSelect(pattern)} title={`Apply ${pattern} to the selected shirt`}>
      <KitShirt club={club} color={color} trim={trim} pattern={pattern} sponsor={sponsor} edition={`${edition}-pattern-${index}`} details={details} showShorts={false} />
      <span>{pattern}</span>
    </button>)}</div>
  </section>;
}

function KitColourPalette({ label, value, disabled, onChange }: { label: string; value: string; disabled: boolean; onChange: (color: string) => void }) {
  return <div className="kit-colour-palette"><span>{label}</span><div>{KIT_COLOUR_SWATCHES.map(([name, color]) => <button type="button" key={name} aria-label={label + ": " + name} title={name} disabled={disabled} className={value.toLowerCase() === color.toLowerCase() ? "selected" : ""} style={{ backgroundColor: color }} onClick={() => onChange(color)} />)}<label className="kit-custom-colour" title="Choose a custom colour"><input aria-label={label + ": choose a custom colour"} type="color" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} /><span>+</span></label></div></div>;
}
const LEAGUE_SHORT_LABEL: Record<string, string> = { premier: "PREM", championship: "CHAMP", "league-one": "L1", "league-two": "L2", national: "NAT", "national-north": "NORTH", "national-south": "SOUTH" };

function leagueShortLabel(id: string) {
  return LEAGUE_SHORT_LABEL[id] ?? id.split("-").filter(Boolean).slice(0, 2).map((part) => part.slice(0, 4).toUpperCase()).join(" ");
}

function ClubBadgeEmblemArt({ emblem, metal, ink, accent }: { emblem: ClubBadge["emblem"]; metal: string; ink: string; accent: string }) {
  switch (emblem) {
    case "tower": return <g fill={ink} stroke={metal} strokeWidth="2"><path d="M51 30h26v43H51zM46 26h36v8H46zM55 20h18v8H55z"/><path d="M57 39h5v9h-5zm10 0h5v9h-5zM59 57h10v16H59z" fill={accent}/></g>;
    case "oak": return <g fill={metal} stroke={ink} strokeWidth="1.5"><path d="M63 76V43m0 13L45 46m18 17 19-18M62 69 43 62m19 8 20-8" strokeWidth="4" fill="none"/><circle cx="45" cy="40" r="9"/><circle cx="63" cy="33" r="10"/><circle cx="82" cy="40" r="9"/><circle cx="45" cy="58" r="7"/><circle cx="82" cy="57" r="7"/></g>;
    case "eagle": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m22 48 22-15 17 9 3-12 5 12 17-9 22 15-23 10 15 15-27-6-9-10-9 10-27 6 15-15z"/><path d="m50 48 14 11 14-11-5 20-9 7-9-7z" fill={accent}/></g>;
    case "anchor": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><circle cx="64" cy="35" r="9"/><path d="M64 44v35m-27-18q2 23 27 23t27-23M48 54 35 68m45-14 13 14M52 48h24"/><path d="M64 51v26" stroke={accent}/></g>;
    case "bridge": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinejoin="round"><path d="M31 72h66M37 66V43m54 23V43M32 43q32-31 64 0M51 43v23m26-23v23M43 76v7m42-7v7"/><path d="M39 46q25-19 50 0" stroke={accent} strokeWidth="2"/></g>;
    case "crown": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m35 42 9 30h40l9-30-18 13-11-25-11 25z"/><path d="M42 79h44v7H42z" fill={accent}/><circle cx="35" cy="40" r="4"/><circle cx="64" cy="27" r="4"/><circle cx="93" cy="40" r="4"/></g>;
    case "ship": return <g fill="none" stroke={metal} strokeWidth="3.5" strokeLinejoin="round"><path d="M29 67h70L86 81H43zM64 27v39m4-34 21 33H68zm-7 7L41 64h20z" fill={accent}/><path d="M34 88q10-8 20 0t20 0 20 0 20 0" strokeWidth="3"/></g>;
    case "lighthouse": return <g stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M51 76 56 40h16l5 36z" fill={metal}/><path d="M52 43h24V31H52zM49 29h30v-5H49zM58 46h5v8h-5zm9 0h5v8h-5z" fill={accent}/><path d="m53 35-18-9m40 9 18-9" stroke={metal} strokeWidth="3"/></g>;
    case "mountain": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m25 76 24-38 13 18 10-14 32 34z"/><path d="m43 55 7-11 7 10-7-3zm31-4 5-7 7 10-7-3z" fill={accent}/><path d="M29 82h71" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "rose": return <g fill={metal} stroke={ink} strokeWidth="2"><path d="M64 40c-13-18-29-3-14 9-19 5-11 25 5 18 3 18 24 18 18 1 19 6 25-13 8-19 16-13 0-29-13-13z"/><circle cx="64" cy="53" r="8" fill={accent}/><path d="M63 68v14m0-9-12-7m12 9 12-8" fill="none" stroke={metal} strokeWidth="3"/></g>;
    case "wheel": return <g fill="none" stroke={metal} strokeWidth="3.2"><circle cx="64" cy="54" r="25"/><circle cx="64" cy="54" r="8" fill={accent}/><path d="M64 29v17m0 16v17M39 54h17m16 0h17M46 36l12 12m12 12 12 12m0-36L70 48M58 60 46 72"/></g>;
    case "flame": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M65 23c5 18-10 20-4 32 5-8 12-9 13-20 16 15 22 34 9 48-11 13-34 10-43-4-10-16 1-33 14-45-1 13 1 17 6 20 8-11 5-19 5-31z"/><path d="M64 56c10 9 11 20 3 27-6 5-16 2-17-6-1-7 5-13 14-21z" fill={accent}/></g>;
    case "lion": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m64 25 12 9 15-2 1 15 9 11-9 11-2 15-15-2-11 9-12-9-15 2-1-15-10-11 10-11 1-15 15 2z"/><path d="m52 48 8 4 4-4 4 4 8-4-3 16q-9 12-18 0z" fill={accent}/><circle cx="57" cy="56" r="2" fill={ink}/><circle cx="71" cy="56" r="2" fill={ink}/></g>;
    case "stag": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M64 43v37m0-31L50 34l-9 6-9-6m32 15 14-15 9 6 9-6M50 34v-9m-9 15-8 7m31 2 15-15v-9m9 17 8 7M53 58l11 8 11-8"/><circle cx="55" cy="58" r="2" fill={accent}/><circle cx="73" cy="58" r="2" fill={accent}/></g>;
    case "compass": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><circle cx="64" cy="54" r="29" fill="none" stroke={metal} strokeWidth="3"/><path d="m64 25 8 29-8 29-8-29z"/><path d="m35 54 29-7 29 7-29 7z" fill={accent}/><circle cx="64" cy="54" r="5" fill={ink}/></g>;
    case "mill": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinejoin="round"><path d="M47 78V56h34v22M43 53h42L64 36z" fill={accent}/><circle cx="64" cy="35" r="5" fill={metal}/><path d="M64 35 41 22m23 13 23-13M64 35l-2-25m2 25 2 26"/><path d="M51 64h8v14m10-14h8v14" strokeWidth="2"/></g>;
    case "torch": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M64 25c12 12 14 21 0 29-14-8-12-17 0-29z" fill={accent}/><path d="M56 54h16l-3 24H59zM51 80h26v7H51z"/><path d="M64 59v16" stroke={accent} strokeWidth="3"/></g>;
    case "falcon": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M18 39 45 45 60 30l4 15 12-15 7 17 29-10-17 25-22 6-10 13-11-13-22-6z"/><path d="m71 48 15 2-11 10-9-2z" fill={accent}/><circle cx="70" cy="49" r="2.6" fill={ink}/></g>;
    case "horse": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m42 83 3-19-12-16 11-21 18 8 16-7 12 13-10 13-2 29-11 5-2-25-11 3-2 21z"/><path d="m38 31-8-14 19 6m29 5 8-15 3 20" fill={accent}/><circle cx="76" cy="43" r="2.5" fill={ink}/><path d="m82 61 12 5-12 4" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "fox": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m30 32 24 8 10-8 10 8 24-8-7 34-27 21-27-21z"/><path d="m34 36 16 7-10 12zm60 0-16 7 10 12z" fill={accent}/><path d="m53 62 11-6 11 6-11 12z" fill={ink}/><circle cx="51" cy="55" r="2.5" fill={ink}/><circle cx="77" cy="55" r="2.5" fill={ink}/></g>;
    case "boar": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M31 43 42 31l15 4 8-8 8 8 15-4 11 12-6 24-19 16H49L30 67z"/><path d="m32 44-12-10 4 25m72-15 12-10-4 25" fill={accent}/><path d="M49 59q15-9 30 0v15q-15 11-30 0z" fill={accent}/><circle cx="48" cy="49" r="2.4" fill={ink}/><circle cx="80" cy="49" r="2.4" fill={ink}/></g>;
    case "badger": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M28 47q10-18 36-18t36 18l-9 28q-10 12-27 12T37 75z"/><path d="M53 34h22l-5 31-6 13-7-13z" fill={accent}/><path d="M30 51 16 45l8 18m80-12 8-6-5 19" fill={metal}/><circle cx="47" cy="58" r="2.5" fill={ink}/><circle cx="81" cy="58" r="2.5" fill={ink}/><path d="M60 73h8" stroke={ink} strokeWidth="3"/></g>;
    case "ram": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M46 54q-22 1-19-17 4-18 20-7l9 14m26 10q22 1 19-17-4-18-20-7l-9 14"/><path d="M51 42q-10-16 4-23m22 23q10-16-4-23"/><path d="M48 52q0 27 16 34 16-7 16-34M55 62l9 7 9-7"/><circle cx="56" cy="56" r="2" fill={accent}/><circle cx="72" cy="56" r="2" fill={accent}/></g>;
    case "heron": return <g fill="none" stroke={metal} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M35 82h56M47 78q8-20 4-35-3-11 8-19 3 18 14 20 13 2 7 17l-7 17m-13-37q-9-7-15-16m15 16 13-11"/><path d="m70 49 25-5-20 12" fill={accent} stroke={accent}/><path d="m57 79-8 10m28-10 7 10"/></g>;
    case "cross": return <g fill={metal} stroke={ink} strokeWidth="2"><path d="M55 24h18v20h20v18H73v29H55V62H35V44h20z"/><path d="M64 28v57M39 53h50" stroke={accent} strokeWidth="2.5"/></g>;
    case "football": return <g fill={metal} stroke={ink} strokeWidth="2.5" strokeLinejoin="round"><circle cx="64" cy="55" r="31"/><path d="m64 38 13 9-5 15H56l-5-15zm0-14 12 4 3 11m16 1-8 9m-2 22-12-2m-27 1-2-16m-9-18 13 4m8 30 8-10m16-24-9 2" fill={accent}/><path d="m64 38 13 9-5 15H56l-5-15z" fill={ink}/></g>;
    case "castle": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M31 82V49h12V34h15v15h12V34h15v15h12v33z"/><path d="M24 84h80v7H24zM52 65h24v17H52z" fill={accent}/><path d="M37 57h7v9h-7zm46 0h7v9h-7z" fill={ink}/><path d="M60 27h8v8h-8z" fill={accent}/></g>;
    case "fern": return <g fill="none" stroke={metal} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M64 87V28m0 52q-18-5-28-19m28 10q17-6 27-21M64 61Q48 58 41 44m23 6q14-5 20-18M64 42q-10-5-13-15m13 8q10-5 14-13"/><path d="M64 87q-10-10-24-8m24 8q11-10 24-8" stroke={accent}/></g>;
    case "bell": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M39 70q8-10 8-29 2-18 17-18t17 18q0 19 8 29l8 7H31z"/><path d="M27 81h74v7H27z" fill={accent}/><circle cx="64" cy="90" r="5" fill={accent}/><path d="M59 22q5-8 10 0" fill="none" stroke={accent} strokeWidth="3"/></g>;
    case "key": return <g fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><circle cx="45" cy="52" r="17"/><path d="m59 64 35 26m-12-9 8-9m-17 2 8-9"/><circle cx="45" cy="52" r="6" fill={accent} stroke={accent}/></g>;
    case "crescent": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M78 22q-34 5-35 33 0 30 33 37-21 17-43 1-24-17-13-46 11-30 58-25z"/><circle cx="87" cy="39" r="4" fill={accent} stroke="none"/><circle cx="98" cy="59" r="2.8" fill={accent} stroke="none"/></g>;
    case "pine": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m64 18 16 24H70l18 24H74l19 22H35l19-22H40l18-24H48z"/><path d="M59 71h10v20H59z" fill={accent}/><path d="M64 25 54 43h10L51 63h13L46 82h18" fill="none" stroke={accent} strokeWidth="2.5"/></g>;
    case "knot": return <g fill="none" stroke={metal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M39 36h50v38H39zM39 55h50m-25-19v38"/><path d="M39 36q25 0 25 19t25 19M89 36Q64 36 64 55t-25 19" stroke={accent} strokeWidth="3"/><circle cx="64" cy="55" r="6" fill={metal} stroke={ink}/></g>;
    case "river": return <g fill="none" stroke={metal} strokeWidth="6" strokeLinecap="round"><path d="M32 38q16-12 32 0t32 0m-64 17q16-12 32 0t32 0m-64 17q16-12 32 0t32 0"/><path d="M64 23v57" stroke={accent} strokeWidth="3"/><path d="m54 69 10 13 10-13" stroke={accent} strokeWidth="3"/></g>;
    case "phoenix": return <g fill={metal} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M64 82q-21-15-7-37-1 15 8 18 11-12 7-35 27 25 15 50l14-6-17 24H44L27 72l15 8-13-26 25 16-8-24z"/><path d="M64 44q8 15 0 31-8-9-8-17" fill={accent}/><path d="M39 87h50" fill="none" stroke={accent} strokeWidth="3"/></g>;
    default: return <g fill={metal} stroke={ink} strokeWidth="1.5"><path d="m64 25 8 17 19 3-14 13 4 19-17-9-17 9 4-19-14-13 19-3z"/><circle cx="64" cy="54" r="5" fill={accent}/></g>;
  }
}

function clubBadgeMark(value: string) {
  const words = value.normalize("NFKD").replace(/\b[A-Z]{2,6}\d{1,5}\b/gi, " ").replace(/\b\d{3,}\b/g, " ")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/[\s-]+/)
    .filter((word) => word && !["the", "club", "football", "fc", "afc", "association", "of", "and", "de", "del", "la", "le", "el"].includes(word.toLowerCase()));
  if (!words.length) return "FC";
  return (words.length > 1 ? words.slice(0, 3).map((word) => [...word][0]).join("") : [...words[0]].slice(0, 3).join(""))
    .toUpperCase().slice(0, 3);
}

function ClubCrest({ club, size = "normal" }: { club: Pick<Club, "shortName" | "colors"> & Partial<Pick<Club, "id" | "foundedYear" | "badge" | "name">>; size?: "small" | "normal" | "large" }) {
  const crestId = useId().replace(/:/g, "");
  const readableName = getClubDirectoryLabel(club.name ?? club.shortName);
  const badge = club.badge ?? getClubBadgeDesign(club.id ?? club.shortName, club.colors, club.foundedYear);
  const badgeMark = clubBadgeMark(readableName);
  const primary = badge.colors[0];
  const secondary = badge.colors[1];
  const shape = badge.shape;
  const emblem = badge.emblem;
  const field = badge.field ?? "vertical";
  const accent = badge.accent ?? "#d5b76d";
  const shapePath = shape === "roundel" ? "M64 5a59 59 0 1 1 0 118a59 59 0 1 1 0-118" : shape === "diamond" ? "M64 3 119 41 105 101 64 130 23 101 9 41z" : shape === "crest" ? "M15 6h98v65q-2 37-49 58Q17 108 15 71z" : shape === "heater" ? "M14 7h100v54q0 47-50 70Q14 108 14 61z" : shape === "hexagon" ? "M64 4 113 31v65l-49 36-49-36V31z" : shape === "oval" ? "M64 4c35 0 55 24 55 62s-20 66-55 66S9 104 9 66 29 4 64 4z" : shape === "arch" ? "M15 128V57a49 49 0 0 1 98 0v71z" : shape === "banner" ? "M15 7h98v82l-11 8-13-5-12 7-13-6-13 6-13-7-12 5-11-8z" : shape === "lozenge" ? "M64 4 112 39 101 101 64 132 27 101 16 39z" : "M12 7h104v55q0 43-52 65Q12 105 12 62z";
  return <span className={`club-crest crest-${size}`} aria-label={`${readableName} club badge`}><svg viewBox="0 0 128 136" role="img" aria-hidden="true">
    <defs><linearGradient id={`crest-${crestId}-metal`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0b0" /><stop offset=".48" stopColor="#b69b51" /><stop offset="1" stopColor="#f3dea0" /></linearGradient><clipPath id={`crest-${crestId}-clip`}><path d={shapePath} /></clipPath><pattern id={`crest-${crestId}-weave`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v8" stroke={secondary} strokeOpacity=".2" strokeWidth="3" /></pattern></defs>
    <path d={shapePath} fill="#101713" stroke="#080d0a" strokeWidth="7" />
    <g clipPath={`url(#crest-${crestId}-clip)`}>
      <path d={shapePath} fill={primary} />
      {field === "vertical" && <path d="M0 0h27v136H0zm50 0h28v136H50zm51 0h27v136h-27z" fill={secondary} />}
      {field === "horizontal" && <path d="M0 12h128v19H0zm0 48h128v19H0zm0 48h128v19H0z" fill={secondary} />}
      {field === "diagonal" && <path d="m-12 96 42-42 19 19-42 42zm39 39 42-42 19 19-42 42zm38-92 42-42 19 19-42 42z" fill={secondary} />}
      {field === "quartered" && <path d="M0 0h64v68H0zm64 68h64v68H64z" fill={secondary} />}
      {field === "sash" && <path d="M-8 105 83 14l19 19-91 91z" fill={secondary} />}
      {field === "chevron" && <path d="M-6 21 64 58l70-37v25L64 84-6 46zm0 50 70 37 70-37v25l-70 37-70-37z" fill={secondary} />}
      {field === "hoops" && <path d="M0 19h128v15H0zm0 34h128v15H0zm0 34h128v15H0z" fill={secondary} />}
      {field === "saltire" && <path d="m-7 18 19-20 123 119-19 20zm123-20 19 20L12 137l-19-20z" fill={secondary} />}
      <path d="M0 0h128v136H0z" fill={`url(#crest-${crestId}-weave)`} />
      <path d="M18 18h92v66H18z" fill="#101713" fillOpacity=".3" stroke={accent} strokeOpacity=".82" strokeWidth="2" />
      <ClubBadgeEmblemArt emblem={emblem} metal={`url(#crest-${crestId}-metal)`} ink="#17201a" accent={accent} />
      <path d="M5 88h118l-9 12H14z" fill="#111a15" stroke={accent} strokeWidth="2" />
      <text x="64" y="97" textAnchor="middle" fill="#fff4d4" fontSize="12" fontFamily="Georgia,serif" fontWeight="700" letterSpacing="2">{badgeMark}</text>
      <path d="M34 111h60" stroke={`url(#crest-${crestId}-metal)`} strokeWidth="2" />
      <text x="64" y="122" textAnchor="middle" fill="#f4e9c2" fontSize="8" fontFamily="Georgia,serif" fontWeight="700" letterSpacing="2">{badge.foundingYear}</text>
    </g>
    <path d={shapePath} fill="none" stroke={accent} strokeWidth="4" />
    <path d={shapePath} fill="none" stroke="#fff5cf" strokeOpacity=".35" strokeWidth="1" transform="translate(3 3) scale(.953)" />
  </svg></span>;
}

const BADGE_PALETTE_OPTIONS: [string, string][] = [
  ["#163d2b", "#e8d78c"], ["#1d3658", "#edf1e6"], ["#7c2534", "#f0d9a6"], ["#e2762e", "#17211b"],
  ["#147766", "#e4f1dd"], ["#5b3d70", "#c7d5e4"], ["#2253a0", "#f0c84f"], ["#252a2a", "#ddef8a"],
  ["#9b402f", "#f4e8c9"], ["#314b3c", "#e7c0a9"], ["#25446c", "#df7469"], ["#6e5365", "#c6dfcf"],
];

function BadgeVariationPicker({ club, selected, onSelect }: { club: Club; selected: ClubBadge; onSelect: (badge: ClubBadge) => void }) {
  const [page, setPage] = useState(0);
  const designs = useMemo(() => {
    const palettes: [string, string][] = [[...club.colors], [...club.colors].reverse() as [string, string], ...BADGE_PALETTE_OPTIONS];
    return CLUB_BADGE_SHAPES.flatMap((shape, shapeIndex) => CLUB_BADGE_EMBLEMS.flatMap((emblem, emblemIndex) => CLUB_BADGE_FIELDS.map((field, fieldIndex) => {
      const colors = palettes[(shapeIndex * 3 + emblemIndex + fieldIndex) % palettes.length];
      return { shape, emblem, field, accent: BADGE_PALETTE_OPTIONS[(shapeIndex + emblemIndex * 2 + fieldIndex) % BADGE_PALETTE_OPTIONS.length][1], colors: [colors[0], colors[1]] as [string, string], foundingYear: selected.foundingYear };
    })));
  }, [club.colors, selected.foundingYear]);
  const perPage = 12;
  const pages = Math.ceil(designs.length / perPage);
  const options = designs.slice(page * perPage, page * perPage + perPage);
  return <div className="badge-gallery" aria-label="Club crest design gallery">
    <div className="badge-gallery-heading"><span><strong>{designs.length.toLocaleString("en-GB")} crest blueprints</strong><small>Silhouette, heraldic field and club symbol all change. Preview one, then present it to the board.</small></span><div><button type="button" aria-label="Previous badge designs" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><span>{page + 1} / {pages}</span><button type="button" aria-label="Next badge designs" disabled={page >= pages - 1} onClick={() => setPage((current) => Math.min(pages - 1, current + 1))}>Next</button></div></div>
    <div className="badge-gallery-options">{options.map((badge, index) => { const selectedOption = badge.shape === selected.shape && badge.emblem === selected.emblem && badge.field === selected.field && badge.colors[0] === selected.colors[0] && badge.colors[1] === selected.colors[1]; const absoluteIndex = page * perPage + index; return <button key={`${absoluteIndex}-${badge.shape}-${badge.emblem}-${badge.field}`} type="button" className={`badge-gallery-option ${selectedOption ? "selected" : ""}`} aria-pressed={selectedOption} aria-label={`Preview badge design ${absoluteIndex + 1}: ${badge.shape}, ${badge.field}, with ${badge.emblem}`} onClick={() => onSelect({ ...badge, foundingYear: selected.foundingYear })}><ClubCrest club={{ ...club, badge }} size="small" /><span>Design {String(absoluteIndex + 1).padStart(3, "0")}</span></button>; })}</div>
  </div>;
}

function pageDate(date: string) {
  return formatGameDate(date);
}

function getCurrentDate(career: Career) {
  return new Date(`${getCalendarDate(career)}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function getTopbarDate(career: Career) {
  return new Date(`${getCalendarDate(career)}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function CalendarRibbon({ career, onOpenCalendar }: { career: Career; onOpenCalendar: () => void }) {
  const today = getCalendarDate(career);
  const firstTeamFixtures = career.fixtures.filter((fixture) => !fixture.played && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId)).sort((a, b) => a.date.localeCompare(b.date));
  const nextFixture = getNextFixture(career) ?? firstTeamFixtures[0];
  const nextOpponent = nextFixture ? getClub(career, nextFixture.homeClubId === career.clubId ? nextFixture.awayClubId : nextFixture.homeClubId) : null;
  const nextOpponentName = nextOpponent ? getReadableClubLabel(career, nextOpponent.id, nextOpponent.name) : "";
  const requiredActions = getRequiredManagerInboxActions(career).length;
  const dates = Array.from({ length: 7 }, (_, index) => addCalendarDays(today, index - 2));
  return <div className="calendar-ribbon" aria-label="Career calendar">
    <div className="calendar-ribbon-days">{dates.map((date) => {
      const day = new Date(`${date}T12:00:00`);
      const match = nextFixture?.date === date ? nextFixture : firstTeamFixtures.find((fixture) => fixture.date === date);
      const opponent = match ? getClub(career, match.homeClubId === career.clubId ? match.awayClubId : match.homeClubId) : null;
      const opponentName = opponent ? getReadableClubLabel(career, opponent.id, opponent.name) : "FIRST TEAM";
      const scoutDue = (career.scoutingAssignments ?? []).some((assignment) => assignment.availableDate === date && assignment.managerId === career.id);
      return <div key={date} className={`calendar-ribbon-day ${date === today ? "is-today" : ""} ${match ? "is-matchday" : ""}`} aria-current={date === today ? "date" : undefined}>
        <small>{date === today ? "TODAY" : day.toLocaleDateString("en-GB", { weekday: "short" }).toUpperCase()}</small>
        <strong>{day.toLocaleDateString("en-GB", { day: "2-digit" })}</strong>
        <span>{date === today && requiredActions ? `ACTIONS · ${requiredActions}` : match ? `MATCH · ${opponentName}` : scoutDue ? "SCOUT REPORT" : day.toLocaleDateString("en-GB", { month: "short" }).toUpperCase()}</span>
      </div>;
    })}</div>
    <div className="calendar-ribbon-meta"><span>SEASON {2026 + career.season - 1}/{String(2027 + career.season - 1).slice(-2)}</span><strong>{nextFixture && nextOpponent ? `NEXT · ${nextFixture.date === today ? "TODAY" : pageDate(nextFixture.date)} · ${nextOpponentName}` : "SEASON COMPLETE"}</strong><button type="button" onClick={onOpenCalendar}><CalendarDays size={12} /> Full calendar</button></div>
  </div>;
}

function getPos(n: number) {
  return ordinalLabel(n);
}

function SectionHeading({ kicker, title, detail, action }: { kicker: string; title: string; detail?: string; action?: ReactNode }) {
  return <div className="section-heading"><div><p className="eyebrow">{kicker}</p><h1>{title}</h1>{detail && <p className="muted section-detail">{detail}</p>}</div>{action}</div>;
}

function Metric({ icon: Icon, label, value, foot, accent = false }: { icon: LucideIcon; label: string; value: string; foot?: string; accent?: boolean }) {
  return <article className={`metric-card ${accent ? "metric-accent" : ""}`}><div className="metric-top"><span>{label}</span><Icon size={17} strokeWidth={1.7} /></div><strong>{value}</strong>{foot && <small>{foot}</small>}</article>;
}

function downloadCareerBackup(career: Career) {
  const safeName = (career.saveName || career.manager).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "manager";
  const blob = new Blob([JSON.stringify(career)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}-${career.season}-the-club.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function TheClub() {
  return <GameRecoveryBoundary><ClubGame /></GameRecoveryBoundary>;
}

function ClubGame() {
  const [ready, setReady] = useState(false);
  const [career, setCareer] = useState<Career | null>(null);
  const [localSaves, setLocalSaves] = useState<CareerSaveSummary[]>([]);
  const [mode, setMode] = useState<"welcome" | "new" | "game" | "load" | "editor" | "pregame" | "settings" | "purchase">("welcome");
  const [ownerSetup, setOwnerSetup] = useState(false);
  const [unemployedSetup, setUnemployedSetup] = useState(false);
  const [view, setView] = useState<View>("overview");
  const [managerName, setManagerName] = useState("");
  const [selectedClub, setSelectedClub] = useState("WPR");
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>("league-one");
  const [selectedCountry, setSelectedCountry] = useState("England");
  const [preGamePatch, setPreGamePatch] = useState(() => readPreGamePatch());
  const setupClubs = useMemo(() => preGameClubDirectory(CLUB_OPTIONS, preGamePatch), [preGamePatch]);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [loadError, setLoadError] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const purchase = usePurchaseAccess(session);
  const [purchaseProduct, setPurchaseProduct] = useState<"editor" | "full">("full");
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudSaves, setCloudSaves] = useState<OnlineCareerSummary[]>([]);
  const [cloudConflict, setCloudConflict] = useState<{ id: string; deviceCareer: Career; cloudSave: OnlineCareerSave } | null>(null);
  const [cloudExcludedIds, setCloudExcludedIds] = useState<string[]>([]);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [syncLabel, setSyncLabel] = useState("Saved on this device");
  const [localConflictId, setLocalConflictId] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [navSearch, setNavSearch] = useState("");

  useEffect(() => {
    if (career?.ownershipCareer && !OWNER_VIEW_IDS.has(view)) setView("ownership");
  }, [career?.ownershipCareer, view]);

  useEffect(() => {
    let cancelled = false;
    const initialize = async () => {
      try {
        setSettings(readGameSettings());
        let legacyCareer: Career | null = null;
        try {
          const stored = localStorage.getItem(LEGACY_CAREER_KEY);
          if (stored) legacyCareer = normalizeCareer(JSON.parse(stored) as Career);
        } catch {
          // Keep the legacy key for recovery if it cannot be parsed.
        }

        try {
          let saveTimeout: ReturnType<typeof setTimeout> | undefined;
          let summaries: Awaited<ReturnType<typeof listLocalCareerSaves>>;
          try {
            summaries = await Promise.race([
              listLocalCareerSaves(),
              new Promise<never>((_, reject) => {
                saveTimeout = setTimeout(() => reject(new Error("Local career storage did not respond in time.")), 5000);
              }),
            ]);
          } finally {
            if (saveTimeout) clearTimeout(saveTimeout);
          }
          if (legacyCareer) {
            if (!summaries.some((save) => save.id === legacyCareer!.id)) await saveLocalCareer(legacyCareer);
            summaries = await listLocalCareerSaves();
            localStorage.removeItem(LEGACY_CAREER_KEY);
          }
          if (cancelled) return;

          let tabCareerId: string | null = null;
          try { tabCareerId = readGameTabCareerId(window.sessionStorage, NAV_ITEMS.map(item => item.id)); } catch { /* Session storage is optional. */ }
          const preferredId = tabCareerId ?? getActiveCareerId();
          const selected = summaries.find((save) => save.id === preferredId) ?? summaries[0];
          const storedCareer = selected ? await loadLocalCareer(selected.id) : null;
          if (cancelled) return;
          if (storedCareer) {
            const normalized = normalizeCareer(storedCareer);
            setCareer(normalized);
            setActiveCareerId(normalized.id);
            try {
              const resumeView = readGameTabSession(window.sessionStorage, normalized.id, NAV_ITEMS.map(item => item.id));
              if (resumeView) { setView(resumeView as View); setMode("game"); }
            } catch { /* Session storage may be blocked by the browser. */ }
          } else {
            setActiveCareerId(null);
          }
          setLocalSaves(summaries);
        } catch (error) {
          // Older or restricted browsers retain the original single-save path.
          if (legacyCareer) {
            setCareer(legacyCareer);
            setActiveCareerId(legacyCareer.id);
          }
          setSyncLabel(error instanceof Error ? `Local save library unavailable · ${error.message}` : "Local save library unavailable");
        }
      } catch {
        setSettings(DEFAULT_GAME_SETTINGS);
      } finally {
        if (!cancelled) setReady(true);
      }
    };
    void initialize();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { writeGameTabSession(window.sessionStorage, mode === "game" && career ? career.id : null, view); } catch { /* Storage is optional. */ }
  }, [ready, mode, career?.id, view]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(GAME_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Privacy modes can deny localStorage even while the in-memory career and
      // IndexedDB remain available. Keep the current session playable.
    }
  }, [ready, settings]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setCloudReady(false);
      setSession(nextSession);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!session?.user.id) {
      setCloudReady(false);
      setCloudSaves([]);
      setCloudConflict(null);
      setCloudExcludedIds([]);
      return;
    }
    let cancelled = false;
    setCloudReady(false);
    setCloudConflict(null);
    setSyncLabel("Checking cloud save…");
    listOnlineCareerSaves(session.user.id).then(async (remoteSaves) => {
      if (cancelled) return;
      setCloudSaves(remoteSaves);
      if (!career && remoteSaves[0]) {
        const loadedSave = await loadOnlineCareer(session.user.id, remoteSaves[0].summary.id);
        if (cancelled) return;
        if (!loadedSave) throw new Error("That cloud career is no longer available.");
        const remote = normalizeCareer(loadedSave.career);
        selectCloudRevision(session.user.id, loadedSave);
        setCareer(remote);
        setActiveCareerId(remote.id);
        await loadLocalCareer(remote.id);
        await saveLocalCareer(remote);
        setSyncLabel("Cloud career loaded");
      } else if (career) {
        const matchingSummary = remoteSaves.find((save) => save.summary.id === career.id);
        if (matchingSummary) {
          const matchingSave = await loadOnlineCareer(session.user.id, career.id);
          if (cancelled) return;
          if (!matchingSave) throw new Error("That cloud career is no longer available.");
          const localSummary = localSaves.find((save) => save.id === career.id);
          const deviceRevision = getDeviceCloudRevision(session.user.id, career.id);
          // A different tab can update the stored revision while this tab still
          // holds an older career. Compare the actual snapshots before authorizing writes.
          const sameSnapshot = JSON.stringify(career) === JSON.stringify(normalizeCareer(matchingSave.career));
          if (!localSummary || !deviceRevision || deviceRevision !== matchingSave.summary.updatedAt || !sameSnapshot) {
            setCloudConflict({ id: career.id, deviceCareer: career, cloudSave: matchingSave });
            setSyncLabel("Cloud conflict · choose a version");
          } else {
            selectCloudRevision(session.user.id, matchingSave);
            setSyncLabel("Cloud save connected");
          }
        } else if (remoteSaves.length === 0) {
          const created = await saveOnlineCareer(session.user.id, career);
          setCloudSaves([created]);
          setSyncLabel("Cloud save connected");
        } else {
          setSyncLabel("Cloud library ready · device career preserved");
        }
      } else {
        setSyncLabel("Cloud account ready");
      }
      setCloudReady(true);
    }).catch((error: unknown) => {
      if (!cancelled) {
        setSyncLabel(error instanceof Error ? error.message : "Cloud save unavailable");
        setCloudReady(false);
      }
    });
    return () => { cancelled = true; };
    // A user ID change starts a new cloud pull; local career edits are saved below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, session?.user.id]);

  useEffect(() => {
    if (!ready || !career) return;
    if (!settings.autosave) {
      setSyncLabel("Autosave off · save manually");
      return;
    }
    setSyncLabel("Save pending");
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setActiveCareerId(career.id);
      saveLocalCareer(career).then(async (summary) => {
        setLocalSaves((saves) => [summary, ...saves.filter((save) => save.id !== summary.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
        if (cancelled) return;
        if (!session?.user.id) {
          setSyncLabel("Saved on this device");
          return;
        }
        if (!cloudReady) {
          setSyncLabel("Saved on this device · cloud sync pending");
          return;
        }
        if (cloudConflict?.id === career.id) {
          setSyncLabel("Cloud conflict · choose a version");
          return;
        }
        if (cloudExcludedIds.includes(career.id)) {
          setSyncLabel("Saved on this device · cloud copy deleted");
          return;
        }
        try {
          const onlineSave = await saveOnlineCareer(session.user.id, career);
          setCloudSaves((saves) => [onlineSave, ...saves.filter((save) => save.summary.id !== onlineSave.summary.id)].sort((a, b) => b.summary.updatedAt.localeCompare(a.summary.updatedAt)));
          if (cancelled) return;
          setSyncLabel("Saved to your account");
        } catch (error) {
          if (cancelled) return;
          if (error instanceof CloudCareerConflictError) {
            const remote = await loadOnlineCareer(session.user.id, career.id).catch(() => null);
            if (remote) setCloudConflict({ id: career.id, deviceCareer: career, cloudSave: remote });
            setSyncLabel("Cloud conflict · choose a version");
          } else setSyncLabel(error instanceof Error ? `Cloud save error · ${error.message}` : "Cloud save error");
        }
      }).catch((error: unknown) => {
        if (cancelled) return;
        if (error instanceof LocalCareerConflictError) {
          setLocalConflictId(career.id);
          setSyncLabel("Device save conflict · choose a version");
          return;
        }
        try { localStorage.setItem(LEGACY_CAREER_KEY, JSON.stringify(career)); } catch { /* IndexedDB reports the durable save failure below. */ }
        setSyncLabel(error instanceof Error ? `Device save error · ${error.message}` : "Device save error");
      });
    }, 750);
    return () => { cancelled = true; window.clearTimeout(timeout); };
  }, [career, ready, session?.user.id, cloudReady, cloudConflict?.id, cloudExcludedIds, settings.autosave]);

  const startNewCareer = () => {
    if (!purchase.access || (purchase.access.enabled && !purchase.access.products.includes("full"))) {
      setPurchaseProduct("full");
      setMode("purchase");
      return;
    }
    const patch = preGamePatch ?? readPreGamePatch();
    const initialiseDatabase = (world: Career) => applyPreGamePatch(world, patch);
    const next = ownerSetup ? createOwnershipCareer(managerName, selectedClub, initialiseDatabase)
      : unemployedSetup ? createUnemployedCareer(managerName, selectedClub, initialiseDatabase) : createCareer(managerName, selectedClub, initialiseDatabase);
    setActiveCareerId(next.id);
    setCareer(next);
    void saveLocalCareer(next).then((summary) => setLocalSaves((saves) => [summary, ...saves.filter((save) => save.id !== summary.id)])).catch((error: unknown) => {
      setSyncLabel(error instanceof Error ? `Device save error · ${error.message}` : "Device save error");
    });
    setView(ownerSetup ? "ownership" : unemployedSetup ? "jobs" : "overview");
    setOwnerSetup(false);
    setUnemployedSetup(false);
    setMode("game");
  };

  const handleMagicLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !authEmail.includes("@")) {
      setAuthMessage("Enter a valid email address to receive your sign-in link.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: authEmail.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setAuthMessage(error ? error.message : "Sign-in link sent. Open it on this browser to turn on cloud saves.");
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
    setSession(null);
    setCloudReady(false);
    setSyncLabel("Saved on this device");
  };

  const openEditor = () => {
    setMode("editor");
  };

  const importCareer = async (file?: File) => {
    if (!file) return;
    try {
      let imported = normalizeCareer(parseCareerBackup(await file.text()));
      const existing = await listLocalCareerSaves();
      if (existing.some((save) => save.id === imported.id)) {
        imported = { ...imported, id: createCareerId() };
      }
      await saveLocalCareer(imported);
      setActiveCareerId(imported.id);
      setCareer(imported);
      setLocalSaves(await listLocalCareerSaves());
      setMode("game");
      setView("overview");
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? `Could not import career · ${error.message}` : "Could not import this career backup.");
    }
  };

  const hasSaveNameConflict = (name: string, exceptId: string) => {
    const normalized = name.trim().toLocaleLowerCase();
    const matches = (candidate: string, id: string) => id !== exceptId && candidate.trim().toLocaleLowerCase() === normalized;
    return localSaves.some((save) => matches(save.name ?? `${save.manager} · ${save.club}`, save.id))
      || cloudSaves.some((save) => matches(save.summary.name ?? `${save.summary.manager} · ${save.summary.club}`, save.summary.id));
  };

  const saveCareerManually = async () => {
    if (!career) return;
    let careerToSave = career;
    if (!careerToSave.saveName) {
      const suggested = `${careerToSave.manager} · ${getClub(careerToSave).name}`.slice(0, 48);
      const requestedName = window.prompt("Name this saved career", suggested);
      if (requestedName === null) return;
      const saveName = requestedName.trim().replace(/\s+/g, " ").slice(0, 48);
      if (!saveName) { setSyncLabel("Enter a name before saving this career."); return; }
      if (hasSaveNameConflict(saveName, careerToSave.id)) { setSyncLabel("That save name is already in use. Choose a different name."); return; }
      careerToSave = { ...careerToSave, saveName };
      setCareer(careerToSave);
    }
    try {
      const summary = await saveLocalCareer(careerToSave);
      setActiveCareerId(careerToSave.id);
      setLocalSaves((saves) => [summary, ...saves.filter((save) => save.id !== summary.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
    } catch (error) {
      if (error instanceof LocalCareerConflictError) {
        setLocalConflictId(careerToSave.id);
        setSyncLabel("Device save conflict · choose a version");
        return;
      }
      setSyncLabel(error instanceof Error ? `Device save error · ${error.message}` : "Device save error");
      return;
    }
    if (session?.user.id) {
      if (cloudConflict?.id === careerToSave.id) {
        setSyncLabel("Saved on this device · resolve the cloud conflict to sync");
        return true;
      }
      if (!cloudReady) {
        setSyncLabel("Saved on this device · cloud sync pending");
        return true;
      }
      setCloudExcludedIds((ids) => ids.filter((id) => id !== careerToSave.id));
      try {
        const onlineSave = await saveOnlineCareer(session.user.id, careerToSave);
        setCloudSaves((saves) => [onlineSave, ...saves.filter((save) => save.summary.id !== onlineSave.summary.id)].sort((a, b) => b.summary.updatedAt.localeCompare(a.summary.updatedAt)));
        setSyncLabel("Saved to your account");
      } catch (error) {
        if (error instanceof CloudCareerConflictError) {
          const remote = await loadOnlineCareer(session.user.id, careerToSave.id).catch(() => null);
          if (remote) setCloudConflict({ id: careerToSave.id, deviceCareer: careerToSave, cloudSave: remote });
          setSyncLabel("Cloud conflict · choose a version");
        } else setSyncLabel(error instanceof Error ? `Save failed · ${error.message}` : "Cloud save failed");
      }
    } else setSyncLabel("Saved on this device");
    return true;
  };

  const saveAndExitCareer = async () => {
    if (!window.confirm("Save this career and return to the main menu?")) return;
    if (await saveCareerManually()) {
      setMobileNav(false);
      setView("overview");
      setMode("welcome");
    }
  };

  const persistTimelineBranch = async (sourceCareer: Career, requestedName: string) => {
    const candidateName = requestedName.trim().replace(/\s+/g, " ").slice(0, 48);
    if (!candidateName) { setSyncLabel("Enter a name to create the alternate timeline."); return false; }
    if (hasSaveNameConflict(candidateName, sourceCareer.id)) { setSyncLabel("That save name is already in use. Choose a different name."); return false; }
    const branch = branchCareerTimeline(sourceCareer, candidateName);
    if (!branch) { setSyncLabel("Enter a name to create the alternate timeline."); return false; }
    try {
      if (career && career.id !== sourceCareer.id) {
        const currentSummary = await saveLocalCareer(career);
        setLocalSaves((saves) => [currentSummary, ...saves.filter((save) => save.id !== currentSummary.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      }
      const summary = await saveLocalCareer(branch);
      setActiveCareerId(branch.id);
      setCareer(branch);
      setMode("game");
      setView("overview");
      setLoadError("");
      setLocalSaves((saves) => [summary, ...saves.filter((save) => save.id !== summary.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      if (session?.user.id && cloudReady) {
        try {
          const onlineSave = await saveOnlineCareer(session.user.id, branch);
          setCloudSaves((saves) => [onlineSave, ...saves.filter((save) => save.summary.id !== onlineSave.summary.id)].sort((a, b) => b.summary.updatedAt.localeCompare(a.summary.updatedAt)));
          setSyncLabel("Alternate timeline saved to your account");
        } catch (error) {
          setSyncLabel(error instanceof Error ? `Timeline saved on this device · cloud sync failed · ${error.message}` : "Timeline saved on this device · cloud sync failed");
        }
      } else setSyncLabel(session ? "Alternate timeline saved on this device · cloud sync pending" : "Alternate timeline saved on this device");
      return true;
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Could not create timeline · ${error.message}` : "Could not create timeline");
      return false;
    }
  };

  const saveCareerAsTimeline = async () => {
    if (!career) return;
    const suggestedName = `Alt · ${getClub(career).name} · S${career.season} R${career.round}`.slice(0, 48);
    const requestedName = window.prompt("Name this alternate timeline. The current save will stay untouched.", suggestedName);
    if (requestedName === null) return;
    await persistTimelineBranch(career, requestedName);
  };

  const branchLocalSave = async (save: CareerSaveSummary) => {
    try {
      const source = await loadLocalCareer(save.id);
      if (!source) throw new Error("That career save is no longer available.");
      const suggestedName = `Alt · ${source.clubs.find((club) => club.id === source.clubId)?.name ?? save.club} · S${source.season} R${source.round}`.slice(0, 48);
      const requestedName = window.prompt("Create a new timeline from this save. The source save will stay untouched.", suggestedName);
      if (requestedName !== null) await persistTimelineBranch(normalizeCareer(source), requestedName);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not open this career save.");
    }
  };

  const branchCloudSave = async (save: OnlineCareerSummary) => {
    if (!session?.user.id) return;
    setCloudBusy(true);
    try {
      const source = await loadOnlineCareer(session.user.id, save.summary.id);
      if (!source) throw new Error("That cloud career is no longer available.");
      const suggestedName = `Alt · ${source.career.clubs.find((club) => club.id === source.career.clubId)?.name ?? save.summary.club} · S${source.career.season} R${source.career.round}`.slice(0, 48);
      const requestedName = window.prompt("Create a new timeline from this cloud save. The source save will stay untouched.", suggestedName);
      if (requestedName !== null) await persistTimelineBranch(normalizeCareer(source.career), requestedName);
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Could not branch cloud save · ${error.message}` : "Could not branch cloud save");
    } finally {
      setCloudBusy(false);
    }
  };

  const loadCloudSave = async (id: string) => {
    if (!session?.user.id) return;
    if (cloudConflict?.id === id) {
      setSyncLabel("Choose Keep device version or Use cloud version to resolve this save");
      return;
    }
    setCloudBusy(true);
    try {
      const cloudSave = await loadOnlineCareer(session.user.id, id);
      if (!cloudSave) throw new Error("That cloud career is no longer available.");
      if (career && career.id !== cloudSave.summary.id) await saveLocalCareer(career);
      const loaded = normalizeCareer(cloudSave.career);
      selectCloudRevision(session.user.id, cloudSave);
      await loadLocalCareer(loaded.id);
      await saveLocalCareer(loaded);
      setActiveCareerId(loaded.id);
      setCareer(loaded);
      setLocalSaves(await listLocalCareerSaves());
      setCloudSaves((saves) => [cloudSave, ...saves.filter((save) => save.summary.id !== cloudSave.summary.id)]);
      setCloudConflict((conflict) => conflict?.id === id ? null : conflict);
      setSyncLabel("Cloud career loaded · saved on this device");
      setView("overview");
      setMode("game");
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Cloud load failed · ${error.message}` : "Cloud load failed");
    } finally {
      setCloudBusy(false);
    }
  };

  const removeCloudSave = async (save: OnlineCareerSummary) => {
    if (!session?.user.id || !window.confirm(`Permanently delete ${save.summary.manager}'s ${save.summary.club} cloud career? This cannot be undone.`)) return;
    setCloudBusy(true);
    try {
      await deleteOnlineCareer(session.user.id, save.summary.id);
      setCloudSaves((saves) => saves.filter((item) => item.summary.id !== save.summary.id));
      setCloudConflict((conflict) => conflict?.id === save.summary.id ? null : conflict);
      setCloudExcludedIds((ids) => ids.includes(save.summary.id) ? ids : [...ids, save.summary.id]);
      setSyncLabel(career?.id === save.summary.id ? "Cloud career deleted · this device keeps its local save" : "Cloud career deleted");
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Cloud delete failed · ${error.message}` : "Cloud delete failed");
    } finally {
      setCloudBusy(false);
    }
  };

  const keepDeviceCareer = async () => {
    if (!session?.user.id || !cloudConflict) return;
    setCloudBusy(true);
    try {
      const deviceVersion = career?.id === cloudConflict.id ? career : cloudConflict.deviceCareer;
      await saveLocalCareer(deviceVersion);
      selectCloudRevision(session.user.id, cloudConflict.cloudSave);
      const saved = await saveOnlineCareer(session.user.id, deviceVersion);
      setCloudSaves((saves) => [saved, ...saves.filter((item) => item.summary.id !== saved.summary.id)].sort((a, b) => b.summary.updatedAt.localeCompare(a.summary.updatedAt)));
      setCloudConflict(null);
      setSyncLabel("Device version kept · cloud updated");
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Could not keep device version · ${error.message}` : "Could not keep device version");
    } finally {
      setCloudBusy(false);
    }
  };

  const useCloudCareer = async () => {
    if (!session?.user.id || !cloudConflict) return;
    setCloudBusy(true);
    try {
      const conflict = cloudConflict;
      const deviceVersion = career?.id === conflict.id ? career : conflict.deviceCareer;
      const preservedDeviceCopy = { ...deviceVersion, id: createCareerId() };
      await saveLocalCareer(preservedDeviceCopy);
      const preservedOnlineCopy = await saveOnlineCareer(session.user.id, preservedDeviceCopy);
      const latestCloud = await loadOnlineCareer(session.user.id, conflict.id);
      if (!latestCloud) throw new Error("The cloud version was deleted before it could be loaded.");
      const loaded = normalizeCareer(latestCloud.career);
      selectCloudRevision(session.user.id, latestCloud);
      await loadLocalCareer(loaded.id);
      await saveLocalCareer(loaded);
      setActiveCareerId(loaded.id);
      setCareer(loaded);
      setLocalSaves(await listLocalCareerSaves());
      setCloudSaves((saves) => [latestCloud, preservedOnlineCopy, ...saves.filter((item) => item.summary.id !== latestCloud.summary.id && item.summary.id !== preservedOnlineCopy.summary.id)].sort((a, b) => b.summary.updatedAt.localeCompare(a.summary.updatedAt)));
      setCloudConflict(null);
      setSyncLabel("Cloud version loaded · device version kept as a separate career");
      setView("overview");
      setMode("game");
    } catch (error) {
      setSyncLabel(error instanceof Error ? `Could not load cloud version · ${error.message}` : "Could not load cloud version");
    } finally {
      setCloudBusy(false);
    }
  };

  const resolveLocalConflict = async (keepCurrent: boolean) => {
    if (!career || localConflictId !== career.id) return;
    try {
      if (keepCurrent) {
        const copy = { ...career, id: createCareerId(), saveName: `${career.saveName ?? career.manager} · separate copy`.slice(0, 48) };
        await saveLocalCareer(copy);
        setActiveCareerId(copy.id);
        setCareer(copy);
      } else {
        const latest = await loadLocalCareer(career.id);
        if (!latest) throw new Error("The latest local save is no longer available.");
        setCareer(normalizeCareer(latest));
      }
      setLocalSaves(await listLocalCareerSaves());
      setLocalConflictId(null);
      setSyncLabel("Local save conflict resolved");
    } catch (error) {
      setSyncLabel(error instanceof Error ? error.message : "Could not resolve the local save conflict.");
    }
  };

  const loadLocalSave = async (id: string) => {
    try {
      if (career && career.id !== id && settings.autosave) {
        const currentSummary = await saveLocalCareer(career);
        setLocalSaves((saves) => [currentSummary, ...saves.filter((save) => save.id !== currentSummary.id)].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      }
      const saved = await loadLocalCareer(id);
      if (!saved) throw new Error("That career save is no longer available.");
      const normalized = normalizeCareer(saved);
      setActiveCareerId(id);
      setCareer(normalized);
      setView("overview");
      setMode("game");
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load this career save.");
    }
  };

  const exportLocalSave = async (id: string) => {
    try {
      // Export the live in-memory version when it is the selected career. The
      // autosave is intentionally debounced, so reading IndexedDB here could
      // otherwise produce a backup from just before the latest change.
      const saved = career?.id === id ? career : await loadLocalCareer(id);
      if (!saved) throw new Error("That career save is no longer available.");
      downloadCareerBackup(saved);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not export this career save.");
    }
  };

  const restorePreviousSave = async (id: string) => {
    try {
      const previous = await loadPreviousLocalCareer(id);
      if (!previous) throw new Error("No previous automatic backup is available for this career yet.");
      // Preserve the current version as a separate career before restoring.
      const stored = await loadLocalCareer(id);
      const current = career?.id === id ? career : stored;
      if (current) {
        const copy = { ...current, id: createCareerId(), saveName: `${current.saveName ?? current.manager} · before recovery`.slice(0, 48) };
        await saveLocalCareer(copy);
      }
      const restored = normalizeCareer({ ...previous, id });
      await saveLocalCareer(restored);
      setLocalSaves(await listLocalCareerSaves());
      setActiveCareerId(id); setCareer(restored); setView("overview"); setMode("game");
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not recover the previous save.");
    }
  };

  const removeLocalSave = async (save: CareerSaveSummary) => {
    if (!window.confirm(`Permanently delete ${save.manager}'s ${save.club} career from this browser? Export a backup first if you may want it later.`)) return;
    try {
      await deleteLocalCareer(save.id);
      const remaining = await listLocalCareerSaves();
      setLocalSaves(remaining);
      if (getActiveCareerId() === save.id) {
        const next = remaining[0] ? await loadLocalCareer(remaining[0].id) : null;
        setActiveCareerId(next?.id ?? null);
        setCareer(next ? normalizeCareer(next) : null);
      }
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not delete this career save.");
    }
  };

  const landingPage = mode === "welcome" && !career;
  if (!ready) return <div className="boot-screen"><ClubMark size={48} /><span>Setting the touchline…</span></div>;
  if (!purchase.access) return <div className="boot-screen"><ClubMark size={48} /><span>{purchase.error || "Checking game access…"}</span>
    {purchase.error && <button className="button button-secondary" onClick={() => window.location.reload()}>Retry</button>}</div>;
  if (mode === "purchase" || (mode === "game" && purchase.access?.enabled && !purchase.access.products.includes("full"))) {
    if (purchase.clientSecret) return <div className="start-screen compact-theme"><EmbeddedCheckout
      clientSecret={purchase.clientSecret} product={purchase.checkoutProduct} onClose={purchase.closeCheckout} /></div>;
    const requiredProduct = mode === "purchase" ? purchaseProduct : "full";
    return <div className="start-screen compact-theme"><PurchaseAccess product={requiredProduct}
      session={session} error={purchase.error} checkout={purchase.checkout} onSignIn={() => setAuthOpen(true)}
      owned={!purchase.access.enabled || purchase.access.products.includes(requiredProduct)}
      onContinue={() => { if (requiredProduct === "editor") { setMode(career ? "game" : "welcome"); if (career) setView("editor"); } else { setMode(career ? "game" : "new"); } }}
      onBack={() => { setMode("welcome"); }} />
      {authOpen && <CloudModal session={session} email={authEmail} setEmail={setAuthEmail} message={authMessage} setMessage={setAuthMessage} syncLabel={syncLabel} saves={cloudSaves} conflict={cloudConflict} busy={cloudBusy} onLoadCareer={loadCloudSave} onBranchCareer={branchCloudSave} onDeleteCareer={removeCloudSave} onKeepDevice={keepDeviceCareer} onUseCloud={useCloudCareer} onClose={() => setAuthOpen(false)} onSubmit={handleMagicLink} onSignOut={signOut} />}
    </div>;
  }
  if (mode !== "game" || !career) {
    return (
      <div className={`start-screen compact-theme ${landingPage ? "start-screen-landing" : ""}`}>
        <div className="start-top"><div className="wordmark"><ClubMark size={56} /><ClubWordmark /></div><button className="button button-quiet" onClick={() => setAuthOpen(true)}><Cloud size={16} /> {session ? session.user.email : "Cloud saves"}</button></div>

        <div id="home" className={`start-layout ${mode === "new" ? "start-layout-setup" : ""}`}>
          <div className="start-copy"><div className="live-pill"><span /> A CLUB IS BUILT EVERY DAY</div><h1>Football is a game.<br /><em>Building a club</em> is everything.</h1><p>Pick your ground. Build a squad. Put your name on a season that belongs to you.</p>{landingPage && <div className="landing-device-banner"><Cloud size={22} /><div><strong>Take your career anywhere</strong><span>Start on PC or laptop and continue the same career on mobile with cloud saves.</span></div><button type="button" onClick={() => setAuthOpen(true)}>{session ? "Manage saves" : "Set up cloud saves"}</button></div>}<div className="start-proof"><div><strong>{CLUB_OPTIONS.length.toLocaleString("en-GB")}</strong><span>clubs across the world</span></div><div><strong>{WORLD_PLAYER_COUNTRIES.length}</strong><span>countries · six continents</span></div><div><strong>∞</strong><span>seasons to build</span></div></div><div className="start-stadium-glow" /></div>
          {mode === "welcome" && career ? (
            <section className="welcome-card"><p className="eyebrow">YOUR CAREER IS READY</p><h2>Welcome back, {career.ownershipCareer?.ownerName ?? career.manager}</h2><div className="welcome-club"><ClubCrest club={getClub(career)} size="large" /><div><strong>{getClub(career).name}</strong><span>{career.ownershipCareer ? "Ownership career" : getCurrentLeague(career).name} · Season {career.season}</span></div></div><button className="button button-primary button-wide" onClick={() => setMode("game")}>Continue career</button><button className="button button-secondary button-wide" onClick={() => { setLoadError(""); setMode("load"); }}>Load career</button><button className="button button-secondary button-wide" onClick={() => { if (window.confirm("Start a new career? Your current save will remain available in this browser.")) { setOwnerSetup(false); setUnemployedSetup(false); setMode("new"); } }}>New manager career</button><button className="button button-secondary button-wide" onClick={() => { setUnemployedSetup(false); setOwnerSetup(true); setManagerName(""); setMode("new"); }}>New ownership career <Crown size={15} /></button><button className="button button-secondary button-wide" onClick={openEditor}>Editor</button><button className="button button-secondary button-wide" onClick={() => setMode("settings")}>Settings</button><div className="local-save-note"><Save size={14} /> {syncLabel}</div></section>
          ) : mode === "new" ? (
            <section className="setup-card new-career-setup-card" aria-label={ownerSetup ? "Start an ownership career" : "Start a new career"}>
              <div className="setup-heading"><span className="step-count">01</span><div><p className="eyebrow">{ownerSetup ? "NEW OWNER CAREER" : "NEW CAREER"}</p><h2>{ownerSetup ? "Buy your first club" : unemployedSetup ? "Start unemployed" : "Choose your club"}</h2></div></div>
              <p className="setup-intro">{ownerSetup ? "Acquire a controlling stake, build a club portfolio and set the ambitions your managers must deliver." : unemployedSetup ? "Enter the job market and apply for a role when you are ready." : "Choose a club, set your name and take charge of the first team."}</p>
              <div className="setup-field-grid">
              <div>
              <label className="field-label" htmlFor={ownerSetup ? "owner-name" : "manager-name"}>{ownerSetup ? "Owner name" : "Manager name"}</label>
              <input id={ownerSetup ? "owner-name" : "manager-name"} className="text-input" maxLength={28} placeholder={ownerSetup ? "e.g. Morgan Ellis" : "e.g. Jamie Taylor"} value={managerName} onChange={(event) => setManagerName(event.target.value)} />
              </div>
              {!unemployedSetup && <>
              <div>
              <label className="field-label" htmlFor="career-country">Country</label>
              <select id="career-country" className="field-select" value={selectedCountry} onChange={(event) => { const country = event.target.value; setSelectedCountry(country); const leagues = country === "England" ? ENGLISH_LEAGUES : WORLD_LEAGUES.filter((league) => league.country === country); const nextLeague = leagues[0]; if (nextLeague) { setSelectedLeague(nextLeague.id); const firstClub = setupClubs.find((club) => club.leagueId === nextLeague.id); if (firstClub) setSelectedClub(firstClub.id); } }}>{ALPHABETICAL_WORLD_PLAYER_COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select>
              </div><div><label className="field-label" htmlFor="career-league">League</label>
              <select id="career-league" className="field-select" value={selectedLeague} onChange={(event) => { const leagueId = event.target.value as LeagueId; setSelectedLeague(leagueId); const firstClub = setupClubs.find((club) => club.leagueId === leagueId); if (firstClub) setSelectedClub(firstClub.id); }}>{(selectedCountry === "England" ? ENGLISH_LEAGUES : WORLD_LEAGUES.filter((league) => league.country === selectedCountry)).map((league) => <option key={league.id} value={league.id}>{competitionDisplayName(league.name)} · {league.clubs} clubs</option>)}</select>
              </div></>}
              </div>
              {!unemployedSetup && <>
              <div className="club-picker-heading"><span>{competitionDisplayName((selectedCountry === "England" ? ENGLISH_LEAGUES : WORLD_LEAGUES.filter((league) => league.country === selectedCountry)).find((league) => league.id === selectedLeague)?.name ?? "")} · {selectedCountry}</span><span>{setupClubs.filter((club) => club.leagueId === selectedLeague).length} clubs</span></div>
              <div className="club-picker">{setupClubs.filter((club) => club.leagueId === selectedLeague).sort((a, b) => a.name.localeCompare(b.name, "en")).map((club) => <button key={club.id} type="button" onClick={() => setSelectedClub(club.id)} className={`club-choice ${selectedClub === club.id ? "selected" : ""}`}><ClubCrest club={{ shortName: club.shortName, name: club.name, colors: club.colors }} size="small" /><span><strong>{getClubDirectoryLabel(club.name)}</strong><small>{club.city} · {club.region} · {club.capacity.toLocaleString("en-GB")}</small></span>{selectedClub === club.id && <Check size={16} className="choice-check" />}</button>)}</div>
              {(() => { const club = setupClubs.find(item => item.id === selectedClub); const league = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find(item => item.id === selectedLeague); if (!club || !league) return null; const edit = preGamePatch?.clubs.find(item => item.id === club.id)?.fields; const mandate = leagueClubAmbitions(setupClubs.filter(item => item.leagueId === league.id), league).get(club.id); const title = edit?.targetPosition !== undefined ? describeClubTarget(edit.targetPosition, league.clubs) : mandate?.title ?? "Mid-Table"; return <div className="club-ambition-preview"><span className="eyebrow">CLUB AMBITION</span><strong>{title}</strong><small>{ownerSetup ? "Your initial mandate for the club." : "Board expectation based on the club’s standing within its division."}</small></div>; })()}
              </>}
              <button className="button button-primary button-wide start-career" onClick={startNewCareer}>{ownerSetup ? "Acquire this club" : unemployedSetup ? "Enter the Job Market" : "Begin your career"} {ownerSetup ? <Crown size={16} /> : <Sparkles size={16} />}</button>
              <button className="button button-quiet button-wide" onClick={() => { setOwnerSetup(false); setUnemployedSetup(false); setMode("welcome"); }}>Back</button>
            </section>
          ) : mode === "load" ? (
            <section className="setup-card save-library-card"><div className="setup-heading"><span className="step-count"><Save size={17} /></span><div><p className="eyebrow">CAREER LIBRARY</p><h2>Return to a save</h2></div></div><p className="setup-intro">Careers are stored separately on this device. Name a save or branch a new timeline without overwriting its parent.</p>{localSaves.length ? <div className="career-save-list" aria-label="Saved careers">{localSaves.map((save) => <article className={`career-save-row ${career?.id === save.id ? "career-save-active" : ""}`} key={save.id}><button className="career-save-open" onClick={() => { void loadLocalSave(save.id); }}><span className="career-save-crest">{saveClubInitials(save.club)}</span><span className="career-save-copy"><strong>{save.name ?? saveClubLabel(save.club)}</strong><small>{save.manager} · {save.country}</small>{save.lineage && <small>{save.lineage}</small>}<small>Season {save.season} · Round {save.round} · Saved {new Date(save.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</small></span><span className="career-save-load">{career?.id === save.id ? "ACTIVE" : "LOAD"}</span></button><div className="career-save-actions"><button type="button" aria-label="Restore previous automatic backup" title="Restore previous automatic backup" onClick={() => { if (window.confirm("Restore the previous automatic backup? The current version will be kept as a separate career.")) void restorePreviousSave(save.id); }}><History size={15} /></button><button type="button" aria-label={`Export ${save.name ?? save.manager}'s ${save.club} save`} title="Export backup" onClick={() => { void exportLocalSave(save.id); }}><Download size={15} /></button><button type="button" aria-label={`Branch from ${save.name ?? save.manager}'s ${save.club} save`} title="Create alternate timeline" onClick={() => { void branchLocalSave(save); }}><GitFork size={15} /></button><button type="button" className="career-save-delete" aria-label={`Delete ${save.name ?? save.manager}'s ${save.club} save`} title="Delete save" onClick={() => { void removeLocalSave(save); }}><Trash2 size={15} /></button></div></article>)}</div> : <p className="career-save-empty">No local career saves yet. Start a career or import a backup file.</p>}<label className="button button-secondary button-wide import-career-button">Import career file<input type="file" accept="application/json,.json" onChange={(event) => { void importCareer(event.target.files?.[0]); }} /></label>{loadError && <p className="form-error">{loadError}</p>}<button className="button button-quiet button-wide" onClick={() => setMode("welcome")}>Back</button></section>
          ) : mode === "editor" ? (
            <div className="landing-tool-panel"><EditorStartPanel onBack={() => { setMode("welcome"); }} onPreGame={() => setMode("pregame")} onInGame={() => {
              if (career && purchase.access && (!purchase.access.enabled || (purchase.access.products.includes("full") && purchase.access.products.includes("editor")))) { setView("editor"); setMode("game"); }
              else if (!purchase.access?.products.includes("full") && purchase.access?.enabled) { setPurchaseProduct("full"); setMode("purchase"); }
              else if (purchase.access?.enabled && !purchase.access.products.includes("editor")) { setPurchaseProduct("editor"); setMode("purchase"); }
              else { setLoadError(""); setMode("load"); }
            }} /></div>
          ) : mode === "pregame" ? (
            <div className="landing-tool-panel"><PreGameWorkspace onBack={() => { setPreGamePatch(readPreGamePatch()); setMode("welcome"); }} /></div>
          ) : mode === "settings" ? (
            <div className="landing-tool-panel"><SettingsPanel settings={settings} onChange={setSettings} onBack={() => setMode("welcome")} /></div>
          ) : (
            <section className="setup-card welcome-first"><div className="setup-heading"><span className="step-count"><Flag size={17} /></span><div><p className="eyebrow">A NEW CHAPTER</p><h2>Take the chair</h2></div></div><p className="setup-intro">The board has a plan. The supporters have hope. Choose to lead the team or take control of the club.</p><button className="button button-primary button-wide" onClick={() => { setOwnerSetup(false); setUnemployedSetup(false); setMode("new"); }}>New manager career <Plus size={16} /></button><button className="button button-secondary button-wide" onClick={() => { setOwnerSetup(false); setUnemployedSetup(true); setManagerName(""); setMode("new"); }}>Start unemployed</button><button className="button button-secondary button-wide" onClick={() => { setUnemployedSetup(false); setOwnerSetup(true); setManagerName(""); setMode("new"); }}>New ownership career <Crown size={15} /></button><button className="button button-secondary button-wide" onClick={() => { setLoadError(""); setMode("load"); }}>Load career <Save size={15} /></button><button className="button button-secondary button-wide" onClick={openEditor}>Editor <Database size={15} /></button><button className="button button-secondary button-wide" onClick={() => setMode("settings")}>Settings <Settings2 size={15} /></button><button className="button button-quiet button-wide" onClick={() => setAuthOpen(true)}><Cloud size={16} /> Set up cloud saves</button><p className="local-note">Careers save automatically in this browser.</p></section>
          )}
        </div>
        {landingPage && <section className="landing-showcase" id="features" aria-label="The Club features"><div className="landing-showcase-heading"><div><p className="eyebrow">FOOTBALL · BUILT TOGETHER</p><h2>Build a club that feels like yours</h2></div><span>Every season gives you another decision to make.</span></div><div className="landing-feature-grid"><article className="landing-feature-card landing-feature-stadium"><span className="landing-feature-kicker">01 · YOUR GROUND</span><Building2 size={23} /><h3>Make the stadium your own</h3><p>Shape the stands, seating, facilities and matchday atmosphere around your club.</p><button type="button" onClick={() => { setOwnerSetup(false); setUnemployedSetup(false); setMode("new"); }}>Build your club <span aria-hidden="true">↗</span></button></article><article className="landing-feature-card landing-feature-gameplay" id="gameplay"><span className="landing-feature-kicker">02 · EVERY MATCH</span><Activity size={23} /><h3>Bring your football to life</h3><p>Set your approach, prepare the squad and watch the team try to carry out your plan.</p><button type="button" onClick={() => { setOwnerSetup(false); setUnemployedSetup(false); setMode("new"); }}>Lead the team <span aria-hidden="true">↗</span></button></article><article className="landing-feature-card landing-feature-world"><span className="landing-feature-kicker">03 · A LIVING WORLD</span><Globe size={23} /><h3>Find your place in football</h3><p>Build a career across leagues, rivalries, player pathways and clubs around the world.</p><button type="button" onClick={() => { setOwnerSetup(false); setUnemployedSetup(false); setMode("new"); }}>Choose a club <span aria-hidden="true">↗</span></button></article><article className="landing-feature-card landing-feature-owner"><span className="landing-feature-kicker">04 · OWNERSHIP</span><Crown size={23} /><h3>Take charge of the future</h3><p>Set the direction, back your manager and make the big decisions off the pitch.</p><button type="button" onClick={() => { setUnemployedSetup(false); setOwnerSetup(true); setManagerName(""); setMode("new"); }}>Own a club <span aria-hidden="true">↗</span></button></article></div><div className="landing-showcase-footer"><span><Trophy size={17} /> Stadium development</span><span><Dumbbell size={17} /> Squad development</span><span><Users size={17} /> Club leadership</span></div></section>}
        {landingPage && <section className="landing-pricing" id="pricing" aria-labelledby="landing-pricing-title"><div className="landing-pricing-heading"><div><p className="eyebrow">CHOOSE YOUR ACCESS</p><h2 id="landing-pricing-title">A place to start. A world to build.</h2></div><span>Clear, simple pricing for The Club.</span></div><div className="landing-pricing-grid"><article className="landing-price-card"><div className="landing-price-top"><span className="landing-price-icon"><Database size={21} /></span><span className="landing-price-label">TOOLS & CUSTOMISATION</span></div><h3>In-Game Editor</h3><p>Edit clubs, players and finances during an active career. The Pre-Game Editor is free.</p><div className="landing-price"><strong>£4.99</strong><span>Editor access</span></div><button className="button button-secondary" onClick={() => { setPurchaseProduct("editor"); setMode("purchase"); }}>Get In-Game Editor</button></article><article className="landing-price-card landing-price-featured"><div className="landing-price-top"><span className="landing-price-icon"><Trophy size={21} /></span><span className="landing-price-label">THE COMPLETE CAREER</span></div><h3>The Club</h3><p>Full game access to build a career across the football world.</p><div className="landing-price"><strong>£9.99</strong><span>Full game access</span></div></article></div><p className="landing-pricing-note">Prices shown in GBP.</p></section>}
        <div className="start-footer"><span>EST. 2026</span><span>THE GAME BELONGS TO YOU</span><span>PLAY AT YOUR PACE</span></div>
        {authOpen && <CloudModal session={session} email={authEmail} setEmail={setAuthEmail} message={authMessage} setMessage={setAuthMessage} syncLabel={syncLabel} saves={cloudSaves} conflict={cloudConflict} busy={cloudBusy} onLoadCareer={loadCloudSave} onBranchCareer={branchCloudSave} onDeleteCareer={removeCloudSave} onKeepDevice={keepDeviceCareer} onUseCloud={useCloudCareer} onClose={() => setAuthOpen(false)} onSubmit={handleMagicLink} onSignOut={signOut} />}
      </div>
    );
  }

  return <>{localConflictId === career.id && <section className="panel local-conflict-notice" role="alert"><h2>Career saved in another tab</h2><p>Your changes are still open here. Keep them as a separate career or load the latest saved version.</p><button className="button button-primary" onClick={() => void resolveLocalConflict(true)}>Keep as separate career</button> <button className="button button-secondary" onClick={() => { if (window.confirm("Load the latest saved version and discard unsaved changes in this tab?")) void resolveLocalConflict(false); }}>Load latest save</button></section>}<CareerLayout purchaseAccessEnabled={purchase.access.enabled} purchaseProducts={purchase.access.products} onPurchaseEditor={() => { setPurchaseProduct("editor"); setMode("purchase"); }} career={career} setCareer={setCareer} view={view} setView={setView} session={session} syncLabel={syncLabel} settings={settings} onSettingsChange={setSettings} onManualSave={saveCareerManually} onExitGame={saveAndExitCareer} onSaveTimeline={saveCareerAsTimeline} onCloud={() => setAuthOpen(true)} authOpen={authOpen} setAuthOpen={setAuthOpen} authEmail={authEmail} setAuthEmail={setAuthEmail} authMessage={authMessage} setAuthMessage={setAuthMessage} onMagicLink={handleMagicLink} onSignOut={signOut} mobileNav={mobileNav} setMobileNav={setMobileNav} navSearch={navSearch} setNavSearch={setNavSearch} cloudSaves={cloudSaves} cloudConflict={cloudConflict} cloudBusy={cloudBusy} onLoadCloudCareer={loadCloudSave} onBranchCloudCareer={branchCloudSave} onDeleteCloudCareer={removeCloudSave} onKeepDevice={keepDeviceCareer} onUseCloud={useCloudCareer} /></>;
}

function CloudModal({ session, email, setEmail, message, setMessage, syncLabel, saves, conflict, busy, onLoadCareer, onBranchCareer, onDeleteCareer, onKeepDevice, onUseCloud, onClose, onSubmit, onSignOut }: {
  session: Session | null; email: string; setEmail: (value: string) => void; message: string; setMessage: (value: string) => void; syncLabel: string; saves: OnlineCareerSummary[]; conflict: { id: string; deviceCareer: Career; cloudSave: OnlineCareerSave } | null; busy: boolean; onLoadCareer: (id: string) => void; onBranchCareer: (save: OnlineCareerSummary) => void; onDeleteCareer: (save: OnlineCareerSummary) => void; onKeepDevice: () => void; onUseCloud: () => void; onClose: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void; onSignOut: () => void;
}) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card auth-modal"><button className="modal-close" aria-label="Close" onClick={onClose}><X size={18} /></button><div className="modal-icon"><Cloud size={20} /></div><p className="eyebrow">CAREER BACKUP</p><h2>{session ? "Your cloud careers" : "Take your career anywhere"}</h2>{session ? <><p>Private to {session.user.email}. Load a career here to bring it onto this device.</p><div className={`cloud-state ${conflict ? "cloud-state-conflict" : ""}`}><BadgeCheck size={16} /> {conflict ? "Two versions of this career need your choice" : syncLabel}</div>{conflict && <div className="cloud-conflict-card"><strong>Different versions found</strong><p>Keep the device version in the cloud, or load the cloud version. Loading it preserves the device version as a separate career first.</p><div className="cloud-conflict-actions"><button className="button button-secondary" disabled={busy} onClick={onKeepDevice}>Keep device version</button><button className="button button-primary" disabled={busy} onClick={onUseCloud}>Use cloud version</button></div></div>}<div className="cloud-library-heading"><strong>Saved careers</strong><span>{saves.length}</span></div>{saves.length ? <div className="cloud-career-list">{saves.map((save) => <article className={`cloud-career-row ${conflict?.id === save.summary.id ? "cloud-career-conflict" : ""}`} key={save.summary.id}><button className="cloud-career-load" disabled={busy} onClick={() => onLoadCareer(save.summary.id)}><span className="career-save-crest">{saveClubInitials(save.summary.club)}</span><span className="career-save-copy"><strong>{save.summary.name ?? saveClubLabel(save.summary.club)}</strong><small>{save.summary.manager} · {save.summary.country}</small>{save.summary.lineage && <small>{save.summary.lineage}</small>}<small>Season {save.summary.season} · Round {save.summary.round} · {new Date(save.summary.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</small></span><span className="career-save-load">{conflict?.id === save.summary.id ? "REVIEW" : "LOAD"}</span></button><button className="cloud-career-branch" aria-label={`Branch from ${save.summary.name ?? save.summary.manager}'s ${save.summary.club} cloud save`} title="Create alternate timeline" disabled={busy} onClick={() => onBranchCareer(save)}><GitFork size={15} /></button><button className="cloud-career-delete" aria-label={`Delete ${save.summary.manager}'s ${save.summary.club} cloud save`} title="Delete cloud save" disabled={busy} onClick={() => onDeleteCareer(save)}><Trash2 size={15} /></button></article>)}</div> : <p className="career-save-empty">No cloud careers yet. A career on this device will be added after it saves.</p>}<p className="cloud-sync-label">{syncLabel}</p><div className="modal-actions"><button className="button button-secondary" onClick={onSignOut}>Sign out</button><button className="button button-primary" onClick={onClose}>Done</button></div></> : isSupabaseConfigured ? <form onSubmit={onSubmit}><p>We’ll send a one-time sign-in link. Your career stays private to your account.</p><label className="field-label" htmlFor="cloud-email">Email address</label><input id="cloud-email" className="text-input" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setMessage(""); }} placeholder="you@example.com" required /><button className="button button-primary button-wide modal-submit" type="submit"><Mail size={15} /> Send sign-in link</button>{message && <p className="form-message">{message}</p>}</form> : <><p>Cloud saves need a Supabase project and its public connection keys. Until that is connected, your career is saved on this browser and can be continued here.</p><div className="setup-note"><span className="note-icon"><Lightbulb size={15} /></span><span>Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> after the project is connected.</span></div><p className="muted">Never add a Supabase secret key to the browser app.</p><button className="button button-primary button-wide" onClick={onClose}>Got it</button></>}</section></div>;
}

function CareerLayout({ career, setCareer, view, setView, session, syncLabel, settings, onSettingsChange, onManualSave, onExitGame, onSaveTimeline, onCloud, authOpen, setAuthOpen, authEmail, setAuthEmail, authMessage, setAuthMessage, onMagicLink, onSignOut, mobileNav, setMobileNav, navSearch, setNavSearch, cloudSaves, cloudConflict, cloudBusy, onLoadCloudCareer, onBranchCloudCareer, onDeleteCloudCareer, onKeepDevice, onUseCloud, purchaseAccessEnabled, purchaseProducts, onPurchaseEditor }: {
  purchaseAccessEnabled: boolean; purchaseProducts: string[]; onPurchaseEditor: () => void;
  career: Career; setCareer: (career: Career) => void; view: View; setView: (view: View) => void; session: Session | null; syncLabel: string; settings: GameSettings; onSettingsChange: (settings: GameSettings) => void; onManualSave: () => void; onExitGame: () => void; onSaveTimeline: () => void; onCloud: () => void; authOpen: boolean; setAuthOpen: (open: boolean) => void; authEmail: string; setAuthEmail: (email: string) => void; authMessage: string; setAuthMessage: (message: string) => void; onMagicLink: (event: FormEvent<HTMLFormElement>) => void; onSignOut: () => void; mobileNav: boolean; setMobileNav: (open: boolean) => void; navSearch: string; setNavSearch: (search: string) => void; cloudSaves: OnlineCareerSummary[]; cloudConflict: { id: string; deviceCareer: Career; cloudSave: OnlineCareerSave } | null; cloudBusy: boolean; onLoadCloudCareer: (id: string) => void; onBranchCloudCareer: (save: OnlineCareerSummary) => void; onDeleteCloudCareer: (save: OnlineCareerSummary) => void; onKeepDevice: () => void; onUseCloud: () => void;
}) {
  handleCareerNavigation(setView);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".content-area")?.scrollTo(0, 0);
  }, [view]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        window.dispatchEvent(new Event("the-club-search"));
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const club = getClub(career);
  const unreadInboxCount = getUnreadManagerInboxCount(career);
  const nextFixture = getNextFixture(career);
  const [profilePlayerId, setProfilePlayerId] = useState<string | null>(null);
  const [profileRestricted, setProfileRestricted] = useState(false);
  const [historicalPlayerProfile, setHistoricalPlayerProfile] = useState<PreCareerPlayerSeason | null>(null);
  const [jobLeagueId, setJobLeagueId] = useState<LeagueId | null>(null);
  const [directoryClubId, setDirectoryClubId] = useState<string | null>(null);
  const [archiveSelection, setArchiveSelection] = useState<{ careerId: string; managerClubId: string; clubId: string } | null>(null);
  // A directory archive selection belongs to the manager's current appointment.
  // If the manager changes club, fall back immediately to their new club instead
  // of briefly showing the previously selected directory club.
  const archiveClubId = archiveSelection?.careerId === career.id && archiveSelection.managerClubId === career.clubId
    ? archiveSelection.clubId
    : null;
  const openPlayerProfile = (playerId: string, restricted = false) => {
    const historical = playerId.startsWith("world-history-player-") ? getBackgroundPlayerProfile(career, playerId) : getPreCareerPlayerSeason(career.preCareerHistorySeed, playerId);
    if (historical) {
      setProfilePlayerId(null);
      setProfileRestricted(false);
      setHistoricalPlayerProfile(historical);
      return;
    }
    setHistoricalPlayerProfile(null);
    setProfileRestricted(restricted);
    setProfilePlayerId(playerId);
  };
  const [helpWorkspace, setHelpWorkspace] = useState<View>("overview");
  const [matchdayManagerOpen, setMatchdayManagerOpen] = useState(false);
  const [postMatchReport, setPostMatchReport] = useState<{ career: Career; fixtureId: string } | null>(null);
  const [calendarAlert, setCalendarAlert] = useState<NewsItem[] | null>(null);
  const [calendarNotice, setCalendarNotice] = useState("");
  const [contractTalkRequest, setContractTalkRequest] = useState<string | null>(null);
  const [inboxContractPlayerId, setInboxContractPlayerId] = useState<string | null>(null);
  const [inboxFocusId, setInboxFocusId] = useState<string | null>(null);
  useEffect(() => {
    if (view !== "inbox") setInboxFocusId(null);
  }, [view]);
  // Give catalogue faces first to the managed squad and other senior first
  // teams. Under-16 identities are not allocated faces before they age in.
  useMemo(() => {
    const portraits = getPortraitRegistrationOrder(career.players, career.clubId);
    registerPlayerPhotoPortraits(portraits.eligibleIds, portraits.priorityIds, `${career.id}:${career.clubId}`, portraits.managedIds);
  }, [career.players, career.id, career.clubId]);
  useEffect(() => {
    setArchiveSelection(null);
  }, [career.id, career.clubId]);
  useEffect(() => {
    if (view !== "archive") setArchiveSelection(null);
  }, [view]);
  useEffect(() => {
    if (career.unemployed && view !== "jobs" && view !== "manager-career" && view !== "help") setView("jobs");

  }, [career.unemployed, view, setView]);
  const profilePlayer = profilePlayerId ? career.players.find((player) => player.id === profilePlayerId) ?? getWorldPlayerDetails(profilePlayerId) : null;
  const profileReport = profilePlayerId ? getScoutingReport(career, profilePlayerId) : null;
  const navQuery = navSearch.trim().toLowerCase();
  const filteredNav = NAV_ITEMS.filter((item) => !NAV_HIDDEN_VIEWS.has(item.id) && (!navQuery || `${item.label} ${item.section} ${item.id === "manager-studio" ? "career intelligence meetings reviews" : ""}`.toLowerCase().includes(navQuery)) && (item.id !== "ownership" || Boolean(career.ownershipCareer)) && (item.id !== "manager-studio" || !career.unemployed) && (!career.ownershipCareer || OWNER_VIEW_IDS.has(item.id))).sort((a, b) => (NAV_ORDER[a.id] ?? 999) - (NAV_ORDER[b.id] ?? 999)).map(item => career.ownershipCareer ? { ...item, section: item.id === "ownership" ? "Ownership" : item.section === "Game Tools" ? "Game Tools" : "Club Intelligence" } : item);
  const activeTitle = NAV_ITEMS.find((item) => item.id === view)?.label ?? "Overview";
  const activeLeague = getCurrentLeague(career);
  const seasonEnd = isSeasonComplete(career);
  const worldWeek = career.round > activeLeague.rounds && !seasonEnd;
  const currentDate = getCalendarDate(career);
  const isMatchday = Boolean(nextFixture && !nextFixture.played && currentDate >= nextFixture.date);
  const requiredInboxActions = getRequiredManagerInboxActions(career);
  const blockForRequiredInboxActions = () => {
    if (!requiredInboxActions.length) return false;
    setCalendarNotice(`Resolve ${requiredInboxActions.length} required inbox decision${requiredInboxActions.length === 1 ? "" : "s"} before advancing or starting the match.`);
    setView("inbox");
    return true;
  };
  const openContractTalk = (playerId: string) => {
    setInboxContractPlayerId(playerId);
  };
  const syncText = (() => {
    if (cloudConflict?.id === career.id) return "Choose save version";
    if (/conflict|another tab/i.test(syncLabel)) return "Save conflict";
    if (/error|failed|unavailable/i.test(syncLabel)) return "Save issue";
    if (!settings.autosave) return "Manual saves";
    if (/save pending/i.test(syncLabel)) return "Saving…";
    if (!session) return "Auto-saved";
    if (/pending|checking/i.test(syncLabel)) return "Syncing";
    if (/device|deleted/i.test(syncLabel)) return "Device saved";
    return /saved|connected|loaded/i.test(syncLabel) ? "Cloud saved" : "Cloud ready";
  })();
  const nextAction = () => {
    if (blockForRequiredInboxActions()) return;
    if (isMatchday && nextFixture && (!nextFixture.competition || nextFixture.competition === "league") && !career.unemployed && !career.ownershipCareer && getLeagueRegistrationCount(career) < 11) {
      setCalendarNotice("Register at least 11 eligible players for the league before kick-off."); setView("season-desk"); return;
    }
    if (seasonEnd) { setCareer(beginNextSeason(career)); return; }
    if (career.ownershipCareer && isMatchday && nextFixture) {
      if (!(getClub(career).staff ?? []).some(person => person.role === "First-Team Manager")) {
        setCalendarNotice("Appoint a first-team manager before resolving this fixture.");
        setView("ownership");
        return;
      }
      const result = playMatchday({ ...career, calendarDate: nextFixture.date }, undefined, undefined, undefined, nextFixture.competition === "friendly" ? { competition: "friendly", date: nextFixture.date } : nextFixture.competition === "national-cup" || nextFixture.competition === "continental-cup" ? { competition: nextFixture.competition, competitionRound: nextFixture.competitionRound ?? 1, competitionName: nextFixture.competitionName } : undefined);
      setCareer(result);
      setCalendarNotice(`${getClub(career).name} played under the first-team manager. The result and board report are recorded.`);
      if (result.lastReport) setPostMatchReport({ career: result, fixtureId: result.lastReport.fixtureId });
      return;
    }
    const pendingBid = !career.unemployed && (career.incomingTransferOffers ?? []).some((offer) => offer.status === "Pending" && offer.expiresDate >= currentDate);
    if (pendingBid) { setCalendarNotice("A formal bid needs your decision. Resolve it in the inbox before advancing."); setView("inbox"); return; }
    const onLeave = !career.unemployed && career.managerLeave?.status === "active";
    if (isMatchday && !onLeave && !career.unemployed && !career.ownershipCareer) { setView("tactics"); return; }
    if (!onLeave) {
      const progression = advanceCareerCalendarDay(career);
      setCareer(progression.career);
      setCalendarNotice(progression.message);
      if (progression.event === "matchday") setView(career.ownershipCareer ? "ownership" : "tactics");
      if (progression.event === "international") setView("international");
      if (progression.event === "inbox") setView("inbox");
      if (progression.event === "preseason") setView("fixtures");
      return;
    }
    const progression = advanceToNextCalendarEvent(career);
    const result = progression.career;
    setCareer(result);
    setCalendarNotice(progression.message);
    if (progression.urgentNews.length) setCalendarAlert(progression.urgentNews);
    if (progression.event === "inbox") setView("inbox");
    if (progression.event === "international" && !onLeave) setView("international");
    if (result.lastReport) setPostMatchReport({ career: result, fixtureId: result.lastReport.fixtureId });
  };
  const playInstantResult = () => {
    if (!isMatchday || !nextFixture) return;
    if (blockForRequiredInboxActions()) return;
    if ((career.incomingTransferOffers ?? []).some((offer) => offer.status === "Pending" && offer.expiresDate >= currentDate)) { setCalendarNotice("Resolve the urgent transfer bid in the inbox before playing this fixture."); setView("inbox"); return; }
    const beforeIds = new Set(career.news.map((item) => item.id));
    const result = playMatchday({ ...career, calendarDate: nextFixture.date }, undefined, undefined, undefined, nextFixture.competition === "friendly" ? { competition: "friendly", date: nextFixture.date } : nextFixture.competition === "national-cup" || nextFixture.competition === "continental-cup" ? { competition: nextFixture.competition, competitionRound: nextFixture.competitionRound ?? 1, competitionName: nextFixture.competitionName } : undefined);
    setCareer(result);
    setCalendarNotice("Instant result recorded. Review the score, scorers and match report.");
    if (result.lastReport) setPostMatchReport({ career: result, fixtureId: result.lastReport.fixtureId });
    const urgent = result.news.filter((item) => item.urgent && !beforeIds.has(item.id));
    if (urgent.length) setCalendarAlert(urgent);
  };
  const confirmMatchdayPlan = (plan: MatchdayManagementPlan) => {
    if (blockForRequiredInboxActions()) { setMatchdayManagerOpen(false); return; }
    if ((career.incomingTransferOffers ?? []).some((offer) => offer.status === "Pending" && offer.expiresDate >= currentDate)) { setMatchdayManagerOpen(false); setCalendarNotice("Resolve the urgent transfer bid in the inbox before starting the match."); setView("inbox"); return; }
    const result = startManagedMatch(career, plan);
    setCareer(result);
    setMatchdayManagerOpen(false);
  };
  const finishLiveMatch = () => {
    const result = finishManagedMatch(career);
    if (result === career || !result.lastReport) return;
    setCareer(result);
    setPostMatchReport({ career: result, fixtureId: result.lastReport.fixtureId });
  };
  const postMatchFixture = postMatchReport ? getCareerFixture(postMatchReport.career, postMatchReport.fixtureId) : null;

  return <div className={`app-shell compact-theme club-shell ${view === "stadium" ? "app-shell-stadium" : ""}`} data-density={settings.density ?? "Compact"} data-reduced-motion={!!settings.reducedMotion} data-high-contrast={!!settings.highContrast}>
    <div className={`main-shell ${view === "stadium" ? "main-shell-stadium" : ""}`}>
      <ClubNavigation mobileOpen={mobileNav} onMobileOpenChange={setMobileNav} items={filteredNav.map(item => !career.ownershipCareer && (item.id === "tactics" || item.id === "fixtures" || item.id === "analytics") ? { ...item, section: "Matchday" } : item)} active={view} onNavigate={(id) => { setView(id); setMobileNav(false); }} />
      <header className="topbar" aria-label={activeTitle} title={seasonEnd ? "Season complete" : getTopbarDate(career) + " · " + (worldWeek ? "World week " + career.round : "Round " + career.round + " / " + activeLeague.rounds)}><div className="topbar-left"><button className="menu-toggle" aria-label="Open menu" onClick={() => setMobileNav(true)}><Menu size={20} /></button></div><CalendarRibbon career={career} onOpenCalendar={() => setView("calendar")} /><div className="topbar-right">{!["settings", "help", "editor"].includes(view) && <WorkspaceBriefing key={view} career={career} view={view} onNavigate={setView} onPlayer={id => openPlayerProfile(id, true)} onHelp={() => { setHelpWorkspace(view); setView("help"); }} />}<div className={`save-indicator ${cloudConflict?.id === career.id ? "save-indicator-conflict" : ""}`} title={syncLabel}><span className={session ? "save-dot online" : "save-dot"} /><span>{syncText}</span></div><button type="button" className="button button-secondary header-save-button" onClick={() => { void onManualSave(); }} title="Save this career now"><Save size={14} /> Save game</button><button type="button" className="button button-secondary header-exit-button" onClick={onExitGame}>Exit Game</button><button className="button button-primary advance-button" onClick={nextAction} disabled={!career.unemployed && isMatchday && view === "tactics"}>{career.unemployed ? "Advance world" : seasonEnd ? "Start pre-season" : career.managerLeave?.status === "active" ? "Continue holiday" : isMatchday ? career.ownershipCareer ? "Resolve matchday" : "Match Day" : "Advance one day"}{isMatchday && !career.unemployed ? <Flag size={15} /> : <Clock3 size={15} />}</button></div></header>
      {career.managerStudio?.shared && !career.ownershipCareer && <div className="studio-handoff-banner"><span>Local Control · {career.managerStudio.shared.operators[career.managerStudio.shared.active]}</span><button onClick={() => setView("manager-studio")}>Manage Handoff</button></div>}
      {calendarNotice && <div className={`calendar-status-message ${isMatchday ? "calendar-status-matchday" : ""}`} role="status"><span>{calendarNotice}</span><button type="button" aria-label="Dismiss calendar update" onClick={() => setCalendarNotice("")}><X size={13} /></button></div>}
      <main className={`content-area ${view === "stadium" ? "content-area-stadium" : ""}`}>
        {(["fixtures", "scouting"] as View[]).includes(view) && !career.ownershipCareer && <div className="analytics-context"><BarChart3 size={15} /><span>Performance data and reports</span><button onClick={() => setView("analytics")}>Open Data Analytics Centre <ChevronRight size={14} /></button></div>}
        {view === "jobs" && <><InterviewFlow career={career} setCareer={setCareer} onAppointed={() => setView("overview")} /><WorldwideJobs career={career} setCareer={setCareer} onClub={id => { setDirectoryClubId(id); setView("world"); }} onLeague={id => { setJobLeagueId(id as LeagueId); setView("table"); }} /></>}
        {!career.unemployed && view === "overview" && <Overview career={career} setCareer={setCareer} onAdvance={nextAction} seasonEnd={seasonEnd} onPlayerProfile={openPlayerProfile} onOpenMessage={id => { setInboxFocusId(id); setView("inbox"); }} />}
        {view === "manager-career" && <ManagerCareerPage career={career} setCareer={setCareer} setView={setView} />}
    {view === "inbox" && <ManagerInbox key={inboxFocusId ?? "inbox"} initialMessageId={inboxFocusId} career={career} setCareer={setCareer} setView={setView} onPlayerProfile={(id) => openPlayerProfile(id, true)} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} onContractTalk={openContractTalk} />}
        {view === "world" && <WorldDirectory career={career} setCareer={setCareer} selectedClubId={directoryClubId} onSelectClub={setDirectoryClubId} onOpenArchive={(id) => { setArchiveSelection({ careerId: career.id, managerClubId: career.clubId, clubId: id }); setView("archive"); }} onPlayerProfile={(id, restricted) => openPlayerProfile(id, restricted)} />}
        {view === "newsroom" && <Newsroom career={career} setCareer={setCareer} setView={setView} onPlayerProfile={(id, restricted) => openPlayerProfile(id, restricted)} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} />}
        {view === "archive" && <ClubArchivePage key={`${career.id}:${archiveClubId ?? career.clubId}`} career={career} setCareer={setCareer} clubId={archiveClubId ?? career.clubId} onPlayerProfile={openPlayerProfile} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} onBackToDirectory={archiveClubId ? () => setView("world") : undefined} />}
        {view === "ownership" && career.ownershipCareer && <OwnershipOffice career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} />}
        {(view === "squad" || view === "tactics") && <SquadTacticsArea career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} view={view} setView={setView} isMatchday={isMatchday} onInstantResult={playInstantResult} onLiveMatch={() => setMatchdayManagerOpen(true)} contractTalkRequest={contractTalkRequest} onContractTalkRequestConsumed={() => setContractTalkRequest(null)} />}
        {view === "training" && <TrainingPage career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} />}
        {view === "analytics" && <AnalyticsCentre career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} onNavigate={setView} />}
        {MANAGER_WORKSPACE_VIEWS.includes(view) && !career.unemployed && !career.ownershipCareer && <nav className="compact-workspace-tabs" aria-label="Manager Workspace">
          {([["manager-studio", "Dashboard"], ["management-desk", "Meetings & Reviews"], ["intelligence", "Career Intelligence"]] as const).map(([id, label]) => <button type="button" key={id} className={view === id ? "active" : ""} aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
        </nav>}
        {view === "intelligence" && !career.unemployed && !career.ownershipCareer && <CareerIntelligence career={career} setCareer={setCareer} onNavigate={setView} onPlayerProfile={openPlayerProfile} />}
        {view === "management-desk" && !career.unemployed && !career.ownershipCareer && <ManagementDesk career={career} setCareer={setCareer} onNavigate={setView} />}
    {view === "manager-studio" && !career.unemployed && !career.ownershipCareer && <ManagerStudio career={career} setCareer={setCareer} onNavigate={setView} onOpenDecision={(id) => { setInboxFocusId(id); setView("inbox"); }} />}
        {view === "season-desk" && <SeasonDesk career={career} setCareer={setCareer} onNavigate={setView} />}
        {view === "fixtures" && <Fixtures career={career} setCareer={setCareer} onAdvance={nextAction} seasonEnd={seasonEnd} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} />}
        {view === "international" && <InternationalFootball career={career} onPlayerProfile={(playerId, known) => openPlayerProfile(playerId, !known)} />}
        {view === "calendar" && <CareerCalendar career={career} setCareer={setCareer} onAdvance={nextAction} />}
        {view === "table" && <LeagueTable key={jobLeagueId ?? "current"} initialLeagueId={jobLeagueId ?? undefined} career={career} onPlayerProfile={openPlayerProfile} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} />}
        {(view === "transfers" || view === "scouting") && <Transfers key={view} initialWorkspace={view === "scouting" ? "scouting" : "directory"} career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} onClubProfile={(id) => { setDirectoryClubId(id); setView("world"); }} />}
        {(view === "staff" || view === "people") && <StaffManagement key="staff" mode="staff" career={career} setCareer={setCareer} />}
        {view === "staff-database" && <StaffManagement key="staff-database" mode="staff" startInDirectory career={career} setCareer={setCareer} />}
        {view === "board" && <StaffManagement key="board" mode="board" career={career} setCareer={setCareer} />}
        {view === "stadium" && <StadiumArchitect career={career} setCareer={setCareer} onBoardRequests={() => setView("board")} />}
        {view === "succession" && <SquadSuccessionPlanner career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} />}
        {view === "finance" && <FinanceArea career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} />}
        {view === "clubhouse" && <Clubhouse career={career} setCareer={setCareer} setView={setView} />}
        {view === "academy" && <Academy career={career} setCareer={setCareer} onPlayerProfile={openPlayerProfile} setView={setView} />}
        {view === "medical" && <MedicalDesk career={career} onPlayer={openPlayerProfile} setCareer={setCareer} />}
        {view === "commercial" && <FinanceArea initialWorkspace="commercial" career={career} setCareer={setCareer} />}
        {view === "editor" && (purchaseAccessEnabled && !purchaseProducts.includes("editor")
          ? <section className="panel"><h2>In-Game Editor</h2><p>Unlock editing in your active career for £4.99. The Pre-Game Editor is free from the main menu.</p><button className="button button-primary" onClick={onPurchaseEditor}>Get In-Game Editor</button></section>
          : <DatabaseEditor career={career} setCareer={setCareer} onBack={() => setView("overview")} />)}
        {view === "help" && <HelpDesk onSignIn={onCloud} career={career} workspace={helpWorkspace} />}
        {view === "settings" && <SettingsPanel settings={settings} onChange={onSettingsChange} inCareer onBack={() => setView("overview")} />}
      </main>
      {view !== "stadium" && <footer className="app-footer"><span><span className="footer-mark" /> THE CLUB · SEASON {career.season}</span><div className="footer-actions"><button className="footer-save" onClick={onManualSave}><Save size={14} /> Save career</button><button className="footer-save" aria-label="Export a backup of the current career" title="Download a backup of the current career" onClick={() => downloadCareerBackup(career)}><Download size={14} /> Export backup</button><button className="footer-save" aria-label="Create a named alternate timeline from this career" title="Create a named alternate timeline" onClick={onSaveTimeline}><GitFork size={14} /> Branch save</button><button className="footer-save" onClick={onCloud}><Cloud size={14} /> {session ? "Cloud account" : "Cloud saves"}</button></div></footer>}
    </div>
    {authOpen && <CloudModal session={session} email={authEmail} setEmail={setAuthEmail} message={authMessage} setMessage={setAuthMessage} syncLabel={syncLabel} saves={cloudSaves} conflict={cloudConflict} busy={cloudBusy} onLoadCareer={onLoadCloudCareer} onBranchCareer={onBranchCloudCareer} onDeleteCareer={onDeleteCloudCareer} onKeepDevice={onKeepDevice} onUseCloud={onUseCloud} onClose={() => setAuthOpen(false)} onSubmit={onMagicLink} onSignOut={onSignOut} />}
    {profilePlayer && <PlayerProfile career={career} setCareer={setCareer} setView={setView} player={profilePlayer} report={profileReport} known={(!profileRestricted && (!profilePlayerId?.startsWith("world-") || managerKnowsPlayer(career, profilePlayer))) || Boolean(profileReport)} onOpenPlayer={(id) => openPlayerProfile(id)} onClose={() => { setProfilePlayerId(null); setProfileRestricted(false); }} />}
    {inboxContractPlayerId && (() => { const player = career.players.find(item => item.id === inboxContractPlayerId && item.clubId === career.clubId); return player ? <ContractNegotiation key={player.id} career={career} player={player} setCareer={setCareer} onClose={() => setInboxContractPlayerId(null)} onAccepted={() => setInboxContractPlayerId(null)} /> : <div className="modal-backdrop"><section className="panel" role="alert"><p>This player is no longer registered with your club.</p><button type="button" className="button button-secondary" onClick={() => setInboxContractPlayerId(null)}>Close</button></section></div>; })()}
    {historicalPlayerProfile && <HistoricalPlayerProfile player={historicalPlayerProfile} onClose={() => setHistoricalPlayerProfile(null)} />}
    {matchdayManagerOpen && <MatchdayManagementModal career={career} setCareer={setCareer} onClose={() => setMatchdayManagerOpen(false)} onConfirm={confirmMatchdayPlan} />}
    {career.activeMatch && <LiveMatchCenter career={career} setCareer={setCareer} onFinish={finishLiveMatch} />}
    {postMatchFixture && postMatchReport && <MatchReportDialog career={postMatchReport.career} fixture={postMatchFixture} onClose={() => setPostMatchReport(null)} />}
    {calendarAlert && <div className="modal-backdrop calendar-alert-backdrop"><section className="modal-card calendar-alert-dialog" role="alertdialog" aria-modal="true" aria-labelledby="calendar-alert-title"><span className="calendar-alert-icon"><AlertTriangle size={22} /></span><p className="eyebrow">CALENDAR PAUSED · URGENT CLUB NEWS</p><h2 id="calendar-alert-title">{calendarAlert.length === 1 ? calendarAlert[0].headline : `${calendarAlert.length} urgent updates need your attention`}</h2>{calendarAlert.map((item) => <article key={item.id}><strong>{item.headline}</strong><p>{item.body}</p></article>)}<div className="calendar-alert-actions"><button type="button" className="button button-secondary" onClick={() => { setCalendarAlert(null); setPostMatchReport(null); setView("newsroom"); }}>Open newsroom</button><button type="button" className="button button-primary" onClick={() => setCalendarAlert(null)}>Acknowledge</button></div></section></div>}
  </div>;
}

function Overview({ career, setCareer, onAdvance, seasonEnd, onPlayerProfile, onOpenMessage }: { career: Career; setCareer: (career: Career) => void; onAdvance: () => void; seasonEnd: boolean; onPlayerProfile: (playerId: string, restricted?: boolean) => void; onOpenMessage: (id: string) => void }) {
  const [workspace, setWorkspace] = useState<"snapshot" | "opposition" | "pressure" | "promises" | "assistant" | "club" | "identity" | "history">("snapshot");
  const [scoutNotice, setScoutNotice] = useState("");
  const club = getClub(career);
  const league = getCurrentLeague(career);
  const preparation = getMatchPreparation(career);
  const table = getTable(career);
  const rank = table.findIndex((row) => row.clubId === career.clubId) + 1;
  const nextFixture = getNextFixture(career);
  const homeClub = nextFixture ? getClub(career, nextFixture.homeClubId) : null;
  const awayClub = nextFixture ? getClub(career, nextFixture.awayClubId) : null;
  const currentRow = table.find((row) => row.clubId === career.clubId)!;
  const pressureSignals = getBoardPressureSignals(career);
  const recentNews = career.news.slice(0, 4);
  const [reportDismissed, setReportDismissed] = useState(false);

  return <div className="overview-workspace">
    <SectionHeading kicker={getCurrentDate(career).toUpperCase()} title={`Good morning, ${career.manager.split(" ")[0]}`} detail={`${club.name} · ${league.name} · ${2026 + career.season - 1}/${String(2027 + career.season - 1).slice(-2)}`} action={<button className="button button-secondary" onClick={() => { document.dispatchEvent(new CustomEvent("the-club-view", { detail: "commercial" })); }}><Megaphone size={15} /> Commercial meeting</button>} />
    <nav className="overview-tabs" aria-label="Overview workspaces">
      {([["snapshot", "Snapshot"], ["opposition", "Next Opponent"], ["pressure", "Pressure"], ["promises", "Promises"], ["assistant", "Assistant"], ["club", "Club"], ["identity", "Identity"], ["history", "History"]] as const).map(([id, label]) => <button type="button" key={id} className={workspace === id ? "active" : ""} aria-pressed={workspace === id} onClick={() => setWorkspace(id)}>{label}</button>)}
    </nav>
    <div className={`overview-panel overview-panel-${workspace}`}>
      {workspace === "snapshot" && <>
        <ClubOverviewHub career={career} onAdvance={onAdvance} seasonEnd={seasonEnd} onOpenMessage={onOpenMessage} />
      </>}
      {workspace === "opposition" && preparation && <section className="panel overview-opposition-card"><div className="overview-opposition-heading"><div><p className="eyebrow">NEXT OPPONENT · SCOUT REPORT</p><h2>{preparation.opponent.name}</h2><span>{preparation.fixture.homeClubId === career.clubId ? "Away at " : "At home to "}{preparation.opponent.city} · {pageDate(preparation.fixture.date)}</span></div><ClubCrest club={preparation.opponent} size="large" /></div>{preparation.report ? <><div className="overview-opposition-summary"><div><small>EXPECTED SHAPE</small><strong>{preparation.opponentFormation ?? "Unknown shape"} · {preparation.opponentStyle ?? "Unverified style"}</strong></div><div><small>RECENT FORM</small><strong className="overview-opposition-form">{preparation.opponentForm.length ? preparation.opponentForm.map((result, index) => <i className={`form-${result.toLowerCase()}`} key={`${result}-${index}`}>{result}</i>) : "No results yet"}</strong></div><div><small>REPORT CONFIDENCE</small><strong>{preparation.opponentConfidence}%</strong></div></div><div className="overview-opposition-details"><article><small>THEIR STRENGTH</small><p>{preparation.opponentStrength}</p></article><article><small>AREA TO TARGET</small><p>{preparation.opponentWeakness}</p></article><article><small>SCOUT'S READ</small><p>{preparation.opponentPattern}</p></article></div>{preparation.report.opponentKeyPlayers?.length ? <div className="overview-opposition-players"><div className="overview-opposition-players-heading"><span>KEY PLAYERS IN RECENT REPORTS</span><small>Click a player to review their available profile</small></div><div>{preparation.report.opponentKeyPlayers.slice(0, 3).map((player) => <button type="button" key={player.playerId} onClick={() => onPlayerProfile(player.playerId, true)}><span><strong>{player.playerName}</strong><small>{player.position ?? "First-team player"}</small></span><b>{player.goals} G · {player.assists} A</b><ChevronRight size={13} /></button>)}</div></div> : null}<div className="overview-opposition-advice"><div><span><Lightbulb size={15} /> STAFF RECOMMENDATION</span><strong>{preparation.recommendedPlan} · {preparation.recommendedStyle}</strong>{(() => { const plan = getOppositionTacticalAdvice(career)?.counterplan; return plan ? <small>{plan.confidence} confidence · familiarity {plan.familiarity}/100. {plan.tradeOff} {plan.caution}</small> : null; })()}<small>Suggested shape: {preparation.opponentStyle === "Possession" ? "4-2-3-1" : preparation.opponentStyle === "High press" ? "4-3-3" : "4-1-4-1"} · Advice is based on {preparation.opponentSampleSize} recent match{preparation.opponentSampleSize === 1 ? "" : "es"}; it may not be right.</small></div><button type="button" className="button button-primary button-small" onClick={() => { setCareer(applyOppositionTacticalAdvice(career)); setScoutNotice("The recommendation is set. Review the team shape and instructions before kick-off."); }}><Sparkles size={14} /> Apply this plan</button></div></> : <div className="overview-opposition-unscouted"><div><strong>{preparation.assignment ? `Scouting report due in ${getOppositionScoutingDaysRemaining(career, preparation.assignment)} days` : "No report filed yet"}</strong><p>Commission analysis to reveal their system, form, key players and a tailored tactical suggestion. Better scouting data improves report confidence.</p></div>{!preparation.assignment && <button type="button" className="button button-secondary button-small" disabled={!preparation.canCommission} onClick={() => { const next = commissionOppositionScouting(career, preparation.fixture.id); if (next !== career) { setCareer(next); setScoutNotice(`Analysis of ${preparation.opponent.name} is underway.`); } }}>{`Commission report · ${formatMoney(preparation.scoutingCost)}`}</button>}</div>}{scoutNotice && <p className="overview-opposition-notice" role="status">{scoutNotice}</p>}</section>}
      {workspace === "pressure" && <section className={`pressure-panel ${career.pressure! >= 70 ? "pressure-high" : ""}`}><div className="pressure-copy"><div><p className="eyebrow">PRESSURE FACTORS</p><strong>Managerial pressure</strong><small>Results, press coverage, supporter confidence, player rapport, dressing-room tension and the club target all shape this measure.</small></div><b>{(career.pressure ?? 18).toFixed(1)}<span> / 100</span></b></div><div className="pressure-meter" role="meter" aria-label="Managerial pressure" aria-valuemin={0} aria-valuemax={100} aria-valuenow={career.pressure ?? 18}><i style={{ width: `${career.pressure ?? 18}%` }} /></div><div className="pressure-signals"><span>FORM <b>+{pressureSignals.form.toFixed(1)}</b></span><span>PRESS <b>+{(pressureSignals.press * 0.62).toFixed(1)}</b></span><span>SUPPORTERS <b>+{(pressureSignals.supporters * 0.65).toFixed(1)}</b></span><span>PLAYERS <b>+{(pressureSignals.players * 0.7).toFixed(1)}</b></span><span>DRESSING ROOM <b>+{(pressureSignals.dressingRoom * 0.55).toFixed(1)}</b></span><span>BOARD TARGET <b>+{(pressureSignals.expectations * 0.8).toFixed(1)}</b></span></div><div className="pressure-foot"><span>Current run without a win <strong>{career.winlessRun ?? 0} match{(career.winlessRun ?? 0) === 1 ? "" : "es"}</strong></span><span>{pressureSignals.averageRapport}% average rapport · supporters {club.supporterConfidence}%</span></div></section>}
      {workspace === "promises" && <ManagerPromiseDesk career={career} setCareer={setCareer} />}
      {workspace === "assistant" && <><ManagerBriefing career={career} /><section className="panel card-pad"><h2>Career Intelligence</h2><p>Explore match trends, development, recruitment and scenario planning.</p><button className="button button-secondary" onClick={() => document.dispatchEvent(new CustomEvent("the-club-view", { detail: "intelligence" }))}>Open Career Intelligence <ChevronRight size={15} /></button></section></>}
      {workspace === "club" && <div className="lower-grid"><section className="news-card"><div className="card-heading"><div><p className="eyebrow">AROUND THE GROUND</p><h2>Club news</h2></div><button className="text-button" onClick={() => document.dispatchEvent(new CustomEvent("the-club-view", { detail: "newsroom" }))}>Open newsroom</button></div><div className="news-list">{recentNews.map((news) => <article key={news.id} className={`news-item ${news.type === "transfer" || news.type === "match" ? "overview-news-condensed" : ""}`}><span className={`news-type type-${news.type}`}>{news.type === "match" ? <Flag size={15} /> : news.type === "stadium" ? <Building2 size={15} /> : news.type === "transfer" ? <RefreshCw size={15} /> : news.type === "award" ? <Trophy size={15} /> : <Megaphone size={15} />}</span><div><small>{news.date} · {news.type.toUpperCase()}</small><strong>{news.headline}</strong><p>{news.body}</p></div></article>)}</div></section><section className="club-focus-card"><div className="card-heading"><div><p className="eyebrow">A CLUB WORTH BUILDING</p><h2>On and off the pitch</h2></div><Sparkles size={17} /></div><div className="focus-row"><span className="focus-icon"><Building2 size={16} /></span><div><strong>{club.stadium.name}</strong><small>{club.stadium.capacity.toLocaleString("en-GB")} capacity · {club.stadium.tiers} tier{club.stadium.tiers === 1 ? "" : "s"}</small></div><button className="focus-open" onClick={() => document.dispatchEvent(new CustomEvent("the-club-view", { detail: "stadium" }))}>Design</button></div><div className="focus-row"><span className="focus-icon"><Store size={16} /></span><div><strong>{club.sponsor}</strong><small>{MONEY(club.sponsorAnnual)} annual sponsor</small></div><button className="focus-open" onClick={() => { document.dispatchEvent(new CustomEvent("the-club-view", { detail: "commercial" })); }}>Negotiate</button></div><div className="target-box"><span className="target-icon"><TargetIcon /></span><div><small>BOARD SEASON TARGET</small><strong>{club.ambition ?? describeClubTarget(club.targetPosition, getCurrentLeague(career).clubs)}</strong></div><span className={`target-status ${rank <= club.targetPosition ? "on-target" : "off-target"}`}>{rank <= club.targetPosition ? "ON COURSE" : "NEED A RUN"}</span></div></section></div>}
      {workspace === "identity" && <ClubDNACard career={career} />}
      {workspace === "history" && <ClubHeritageCard club={club} career={career} />}
    </div>
  </div>;
}

function ManagerBriefing({ career }: { career: Career }) {
  const items = getManagerBriefing(career);
  const icons: Record<ManagerBriefingRoute, LucideIcon> = {
    squad: Users,
    tactics: Flag,
    transfers: RefreshCw,
    finance: Banknote,
    academy: GraduationCap,
    clubhouse: Shield,
  };

  return <section className="manager-briefing" aria-labelledby="manager-briefing-title">
    <div className="manager-briefing-header"><div><p className="eyebrow"><Sparkles size={13} /> MANAGER’S OFFICE · LIVE READ</p><h2 id="manager-briefing-title">Assistant briefing</h2><span>Recommendations based on this career’s current squad, board and opposition data.</span></div><span className="briefing-count">{items.length} {items.length === 1 ? "priority" : "priorities"}</span></div>
    <div className="manager-briefing-list">{items.map((item) => {
      const Icon = icons[item.route];
      return <article className={`manager-briefing-item briefing-${item.priority.toLowerCase()}`} key={item.id}>
        <span className="manager-briefing-icon"><Icon size={16} /></span>
        <div className="manager-briefing-copy"><div className="manager-briefing-meta"><span>{item.priority}</span><small>{item.evidence}</small></div><h3>{item.headline}</h3><p>{item.detail}</p></div>
        <button type="button" className="manager-briefing-action" onClick={() => document.dispatchEvent(new CustomEvent("the-club-view", { detail: item.route }))}>{item.actionLabel}<ChevronDown size={13} /></button>
      </article>;
    })}</div>
  </section>;
}

const INBOX_FILTERS: (ManagerInboxCategory | "All")[] = ["All", "Club news", "Training", "Player welfare", "Match analysis", "Press conference", "Transfer offer", "Contracts", "Scouting", "Commercial", "Boardroom"];

function ManagerInbox({ career, setCareer, setView, onPlayerProfile, onClubProfile, onContractTalk, initialMessageId }: { career: Career; setCareer: (career: Career) => void; setView: (view: View) => void; onPlayerProfile: (id: string) => void; onClubProfile: (id: string) => void; onContractTalk: (playerId: string) => void; initialMessageId: string | null }) {
  const [filter, setFilter] = useState<ManagerInboxCategory | "All">("All");
  const [selectedId, setSelectedId] = useState<string | null>(initialMessageId);
  const [feedback, setFeedback] = useState("");
  const [delegationOpen, setDelegationOpen] = useState(false);
  const [interviewId, setInterviewId] = useState<string | null>(null);
  const [inboxSearch, setInboxSearch] = useState("");
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [showDecisionHistory, setShowDecisionHistory] = useState(false);
  const decisionHistory = (career.decisionOutcomes ?? []).filter(d => d.clubId === career.clubId).slice().reverse();
  const [mobileReading, setMobileReading] = useState(Boolean(initialMessageId));
  const messages = useMemo(() => getManagerInbox(career), [career]);
  useEffect(() => {
    if (!initialMessageId) return;
    const message = messages.find(item => item.id === initialMessageId);
    if (message && !message.read) setCareer(markManagerInboxRead(career, [message.id]));
  }, [initialMessageId, career, messages, setCareer]);
  const unread = messages.filter((message) => !message.read).length;
  const responsibilities = getClubResponsibilities(career);
  const effectiveDelegations = getEffectiveInboxDelegations(career);
  const delegatedCount = effectiveDelegations.length;
  const visibleMessages = messages.filter(message =>
    (filter === "All" || message.category === filter) &&
    (!attentionOnly || message.priority !== "Update") &&
    (!inboxSearch.trim() || [message.subject, message.body, message.category, ...message.references?.map(r => r.label) ?? []].join(" ").toLowerCase().includes(inboxSearch.trim().toLowerCase()))
  ).sort((a, b) => Number(b.priority === "Urgent") - Number(a.priority === "Urgent")
    || Number(b.priority === "Action needed") - Number(a.priority === "Action needed"));
  const selected = visibleMessages.find((message) => message.id === selectedId) ?? visibleMessages[0] ?? null;
  const selectMessage = (message: ManagerInboxMessage) => {
    setMobileReading(true);
    setSelectedId(message.id);
    setFeedback("");
    if (!message.read) setCareer(markManagerInboxRead(career, [message.id]));
  };
  const openRoute = (message: ManagerInboxMessage) => {
    if (!message.read) setCareer(markManagerInboxRead(career, [message.id]));
    setView(career.ownershipCareer && !OWNER_VIEW_IDS.has(message.route) ? "ownership" : message.route);
  };
  const respond = (choiceId: string) => {
    const fixtureId = selected?.id.replace("press-conference:", "");
    if (!selected || !fixtureId) return;
    const questionNumber = selected.pressConferenceProgress?.current ?? 1;
    const next = answerPressConferenceQuestion(career, fixtureId, choiceId);
    if (next === career) { setFeedback("That press briefing has already been answered or is no longer active."); return; }
    setCareer(next);
    setFeedback(questionNumber >= 7 ? "Interview complete. Your answers have been published in the Newsroom and have influenced the squad and club mood." : `Answer recorded. Question ${questionNumber + 1} will follow up on what you said.`);
  };
  const [negotiatingBid, setNegotiatingBid] = useState<string | null>(null);
  const decideBid = (decision: "Accept" | "Reject") => {
    const offerId = selected?.id.replace("transfer-bid:", "");
    if (!selected || !offerId) return;
    const next = resolveClubTransferBid(career, offerId, decision);
    if (next === career) { setFeedback(decision === "Accept" ? "The club cannot complete that sale right now. Check the bid, player status and replacement cover." : "This bid is no longer active."); return; }
    setCareer(next);
    setFeedback(decision === "Accept" ? "Bid accepted. The transfer and club accounts have been updated." : "Bid rejected. The player remains at the club.");
    setSelectedId(null);
  };
  const openContractTalk = () => {
    const playerId = selected?.references?.find((reference) => reference.kind === "player")?.id;
    if (playerId) onContractTalk(playerId);
  };
  const decideNoRenewal = () => {
    const playerId = selected?.references?.find((reference) => reference.kind === "player")?.id;
    if (!playerId) return;
    const next = resolveContractReview(career, playerId);
    if (next === career) { setFeedback("This contract review is already complete or no longer applies."); return; }
    setCareer(next);
    setFeedback("Decision recorded. The player will leave when their current contract expires.");
    setSelectedId(null);
  };
  const priorityLabel = (priority: ManagerInboxMessage["priority"]) => priority === "Urgent" ? "URGENT" : priority === "Action needed" ? "ACTION" : "UPDATE";
  const welfareEvent = career.playerWelfareEvents?.find(event => selected?.id === `news:${event.id}` && event.status === "Pending" && event.clubId === career.clubId);
  const title = selected ? selected.subject : "Your office is clear";

  return <>{negotiatingBid && <IncomingTransferNegotiation career={career} offerId={negotiatingBid} setCareer={setCareer} onClose={() => setNegotiatingBid(null)} />}<div className="manager-inbox-page">
    <SectionHeading kicker="THE MANAGER’S OFFICE" title="Inbox" />
    <section className="inbox-summary-strip" aria-label="Inbox summary"><div><Mail size={17} /><span><strong>{messages.length}</strong><small>MESSAGES</small></span></div><div><span className="inbox-unread-dot" /><span><strong>{unread}</strong><small>UNREAD</small></span></div><button type="button" className="button button-secondary button-small" aria-expanded={delegationOpen} onClick={() => setDelegationOpen((open) => !open)}><Users size={14} /> Delegate routine updates{delegatedCount ? ` · ${delegatedCount}` : ""}</button><button type="button" className="button button-secondary button-small" onClick={() => { setCareer(markAllManagerInboxRead(career)); setFeedback("All current messages marked as read."); }} disabled={unread === 0}><Check size={14} /> Mark all read</button></section>
    {delegationOpen && <section className="inbox-delegation-panel" aria-label="Delegate routine inbox updates"><div><strong>Let your staff handle routine briefings</strong><p>Delegated updates remain in the newsroom. Urgent messages and decisions stay in your inbox.</p></div><label>Routine briefing frequency <select value={career.inboxCadence ?? "Daily"} onChange={event => setCareer(setManagerInboxCadence(career, event.target.value as InboxCadence))}><option>Daily</option><option>Weekly</option><option>Decisions only</option></select></label><div className="inbox-delegation-options">{MANAGER_INBOX_DELEGATION_OPTIONS.map(({ category, area }) => { const responsibility = responsibilities.find((item) => item.id === area); const staff = responsibility?.assigned; const isDelegated = effectiveDelegations.includes(category); const canDelegate = Boolean(staff && staff.role !== "First-Team Manager"); return <label className={`inbox-delegation-option ${!canDelegate ? "is-unavailable" : ""}`} key={category}><input type="checkbox" checked={isDelegated} disabled={!canDelegate} onChange={(event) => setCareer(setManagerInboxDelegation(career, category, event.target.checked))} /><span><strong>{category}</strong><small>{staff ? `${staff.name} · ${staff.role}` : `Assign ${responsibility?.roles.join(" or ") ?? "staff"} in Staff & board`}</small></span></label>; })}</div></section>}
    <section className="inbox-decision-history"><button type="button" className="button button-secondary button-small" aria-expanded={showDecisionHistory} onClick={() => setShowDecisionHistory(!showDecisionHistory)}>Decision history · {decisionHistory.length}</button>
      {showDecisionHistory && <div className="panel card-pad"><h2>Recorded decisions</h2>{decisionHistory.length ? decisionHistory.map(d => <article className="network-row" key={d.id}><strong>{d.subject}</strong><span>{d.date} · {d.reviewed ? "Reviewed" : "Review due " + d.reviewDate}</span><p>{d.reviewed ?? d.immediate}</p></article>) : <p>No decisions have been recorded for this club yet.</p>}</div>}</section>
    <div className="inbox-search-tools"><label><Search size={16} /><input type="search" aria-label="Search inbox messages or people" placeholder="Search messages or people" value={inboxSearch} onChange={e => {setInboxSearch(e.target.value); setMobileReading(false);}} /></label><button type="button" className="button button-secondary" aria-pressed={attentionOnly} onClick={() => {setAttentionOnly(!attentionOnly); setMobileReading(false);}}>Needs Attention · {messages.filter(m => m.priority !== "Update").length}</button></div>
    <div className="inbox-filter-row" role="group" aria-label="Filter inbox messages">{INBOX_FILTERS.map((item) => <button type="button" key={item} className={filter === item ? "active" : ""} aria-pressed={filter === item} onClick={() => { setFilter(item); setSelectedId(null); setFeedback(""); setMobileReading(false); }}>{item}</button>)}</div>
    <section className={`inbox-workspace ${mobileReading ? "mobile-reading" : ""}`} aria-label="Manager inbox">
      <div className="inbox-message-list" aria-label="Messages" onKeyDown={event => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>(".inbox-message-row")];
        const index = buttons.indexOf(event.target as HTMLButtonElement);
        if (index < 0 || !buttons.length) return;
        event.preventDefault();
        const nextIndex = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : Math.max(0, Math.min(buttons.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)));
        const nextMessage = visibleMessages[nextIndex];
        if (nextMessage) { setSelectedId(nextMessage.id); setFeedback(""); if (!nextMessage.read) setCareer(markManagerInboxRead(career, [nextMessage.id])); buttons[nextIndex]?.focus(); }
      }}>
        <div className="inbox-list-heading"><span>{filter === "All" ? "ALL CORRESPONDENCE" : filter.toUpperCase()}</span><small>{visibleMessages.length} {visibleMessages.length === 1 ? "message" : "messages"}</small></div>
        {visibleMessages.map((message) => <button type="button" key={message.id} className={`inbox-message-row ${message.read ? "is-read" : "is-unread"} ${selected?.id === message.id ? "is-selected" : ""} inbox-priority-${message.priority.toLowerCase().replaceAll(" ", "-")}`} onClick={() => selectMessage(message)} aria-current={selected?.id === message.id ? "true" : undefined}>
          <span className="inbox-message-dot" aria-label={message.read ? "Read" : "Unread"} /><span className="inbox-message-copy"><span className="inbox-message-meta"><small>{message.category}</small><b>{priorityLabel(message.priority)}</b></span><strong>{message.subject}</strong><span>{message.body}</span><time>{message.date}</time></span>
        </button>)}
        {!visibleMessages.length && <div className="inbox-empty-list"><Mail size={21} /><strong>No messages in this folder</strong><span>{inboxSearch || attentionOnly || filter !== "All" ? "Try clearing your filters to see all correspondence." : "News and decisions will appear here as your career progresses."}</span>{(inboxSearch || attentionOnly || filter !== "All") && <button type="button" className="button button-secondary" onClick={() => { setInboxSearch(""); setAttentionOnly(false); setFilter("All"); setSelectedId(null); }}>Clear filters</button>}</div>}
      </div>
      <article className="inbox-reading-pane" aria-live="polite">
        <button type="button" className="inbox-mobile-back button button-secondary" onClick={() => setMobileReading(false)}>Back to Inbox</button>
        {selected ? <>
          <div className="inbox-reading-meta"><span className={`inbox-priority-pill inbox-pill-${selected.priority.toLowerCase().replaceAll(" ", "-")}`}>{priorityLabel(selected.priority)}</span><span>{selected.category}</span><time>{selected.date}</time></div>
          <h2>{title}</h2><p className="inbox-message-body">{selected.body}</p>
          {selected.id.startsWith("agent-proposal:") && <div className="inbox-action-block"><div><p className="eyebrow">AGENT DISCUSSION</p><strong>Respond to the representative</strong><span>Discuss the proposal to open the player desk, or decline the approach.</span></div><div className="inbox-choice-actions"><button type="button" className="button button-secondary" onClick={() => { setCareer(resolveAgentProposal(career, selected.id.replace("agent-proposal:", ""), "Declined")); setSelectedId(null); setFeedback("Agent approach declined."); }}>Decline</button><button type="button" className="button button-primary" onClick={() => { const playerId = selected.references?.find(reference => reference.kind === "player")?.id; setCareer(resolveAgentProposal(career, selected.id.replace("agent-proposal:", ""), "Discussed")); setSelectedId(null); setFeedback("Discussion recorded. Open the player profile to negotiate."); if (playerId) onPlayerProfile(playerId); }}>Discuss with agent</button></div></div>}
          {welfareEvent && <div className="inbox-action-block"><div><p className="eyebrow">PRIVATE PLAYER MEETING</p><strong>Choose your response</strong><span>Support can improve morale and trust. Leave makes the player temporarily unavailable.</span></div><div className="inbox-choice-actions">{WELFARE_RESPONSES.map(response => <button type="button" className="button button-secondary" key={response} onClick={() => { const next = resolvePlayerWelfare(career, welfareEvent.id, response); if (next !== career) { setCareer(next); setSelectedId(null); setFeedback("Private welfare decision recorded."); } }}>{response}</button>)}</div></div>}
          {selected.references && selected.references.length > 0 && <div className="inbox-reference-block"><span className="eyebrow">MENTIONED IN THIS STORY</span><div>{selected.references.map((reference) => <button type="button" key={`${reference.kind}-${reference.id}`} className="inbox-reference-link" onClick={() => reference.kind === "player" ? onPlayerProfile(reference.id) : onClubProfile(reference.id)}>{reference.kind === "player" ? <Users size={14} /> : <Globe size={14} />}<span>{reference.label}</span><ChevronRight size={13} /></button>)}</div></div>}
          {selected.category === "Press conference" && selected.choices && <div className="inbox-action-block"><strong>Journalist Interview</strong><p>{selected.pressConferenceQuestion}</p><button className="button button-secondary" onClick={() => setInterviewId(selected.id)}>Open Interview</button><button className="button button-secondary" onClick={() => { setCareer(delegatePressConference(career, selected.id.replace("press-conference:", ""))); setSelectedId(null); setFeedback("The assistant handled the briefing."); }}>Delegate to Assistant</button></div>}
          {selected.category === "Transfer offer" && <div className="inbox-action-block inbox-bid-action"><div><p className="eyebrow">A DECISION IS REQUIRED</p><strong>Respond to the formal approach</strong><span>Accepting moves the player immediately and updates the squad, transfer record and finances.</span></div><div className="inbox-choice-actions"><button type="button" className="button button-secondary" onClick={() => decideBid("Reject")}>Reject bid</button><button type="button" className="button button-secondary" onClick={() => setNegotiatingBid(selected.id.replace("transfer-bid:", ""))}>Negotiate</button><button type="button" className="button button-primary" onClick={() => decideBid("Accept")}>Accept bid</button></div></div>}
          {selected.category === "Contracts" && <div className="inbox-action-block inbox-bid-action"><div><p className="eyebrow">CONTRACT DECISION REQUIRED</p><strong>Decide what happens next</strong><span>Open negotiations to offer a new deal, or record that the club will not renew.</span></div><div className="inbox-choice-actions"><button type="button" className="button button-secondary" onClick={decideNoRenewal}>Do not renew</button><button type="button" className="button button-primary" onClick={openContractTalk}>Open contract talks</button></div></div>}
          {selected.category !== "Press conference" && selected.category !== "Transfer offer" && selected.category !== "Contracts" && <div className="inbox-route-card"><span><span className="eyebrow">RELATED CLUB DESK</span><strong>{NAV_ITEMS.find((item) => item.id === selected.route)?.label ?? "Club overview"}</strong></span><button type="button" className="button button-secondary" onClick={() => openRoute(selected)}>Open section <ChevronRight size={15} /></button></div>}
          {interviewId === selected.id && <PressInterview career={career} setCareer={setCareer} message={selected} onClose={() => setInterviewId(null)} />}
          {feedback && <p className="inbox-feedback" role="status"><Check size={14} /> {feedback}</p>}
        </> : <div className="inbox-empty-reading"><span><Mail size={24} /></span><p className="eyebrow">MANAGER’S OFFICE</p><h2>{feedback ? "Decision recorded" : title}</h2><p>{feedback || "As your season unfolds, important updates will arrive here: opposition analysis, press questions, contract alerts, scouting reports and offers from other clubs."}</p><button type="button" className="button button-secondary" onClick={() => setView("calendar")}>Review calendar <CalendarDays size={14} /></button></div>}
      </article>
    </section>
  </div></>;
}
function ManagerPromiseDesk({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const club = getClub(career);
  const players = getUserPlayers(career);
  const [playerId, setPlayerId] = useState(players[0]?.id ?? "");
  const promises = career.managerPromises ?? [];
  const activePromises = promises.filter((promise) => promise.status === "Active");
  const table = getTable(career);
  const position = table.findIndex((row) => row.clubId === career.clubId) + 1;
  const hasPromise = (kind: ManagerPromiseKind) => activePromises.some((promise) => promise.kind === kind);
  const atLimit = activePromises.length >= 3;
  const make = (kind: ManagerPromiseKind) => setCareer(makeManagerPromise(career, kind, playerId));
  const detail = (promise: ManagerPromise) => {
    if (promise.kind === "League target") return `Current position ${position} · finish top ${promise.target}`;
    if (promise.kind === "Regular starts") {
      const player = career.players.find((item) => item.id === promise.playerId);
      return `${player?.name ?? "Player"} · ${promise.progress} / ${promise.target} starts · by season end`;
    }
    return `${promise.progress} / ${promise.target} consecutive wins · due by round ${promise.deadlineRound}`;
  };

  return <section className="promise-desk" aria-labelledby="promise-desk-title"><div className="promise-desk-head"><div><p className="eyebrow">ACCOUNTABILITY · BOARD, PLAYERS & SUPPORTERS</p><h2 id="promise-desk-title">Promises to keep</h2><span>Commit to clear targets. The people around the club remember what you say.</span></div><b>{activePromises.length}<small> / 3 ACTIVE</small></b></div><div className="promise-actions"><button type="button" disabled={atLimit || hasPromise("League target") || !getNextFixture(career)} onClick={() => make("League target")}><Shield size={15} /><span><strong>Back the board target</strong><small>Promise {club.ambition ?? `a top ${club.targetPosition} finish`}</small></span></button><label className="promise-player-action"><span><Users size={15} /> Promise regular starts</span><select className="compact-select" aria-label="Player promised regular starts" value={playerId} onChange={(event) => setPlayerId(event.target.value)}>{players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select><button type="button" disabled={atLimit || hasPromise("Regular starts") || career.round > getCurrentLeague(career).rounds - 7 || !playerId} onClick={() => make("Regular starts")}>Promise 8 starts</button></label><button type="button" disabled={atLimit || hasPromise("Winning run") || !getNextFixture(career)} onClick={() => make("Winning run")}><Trophy size={15} /><span><strong>Promise a response</strong><small>Win twice in a row for the support</small></span></button></div>{promises.length ? <div className="promise-list">{promises.slice(0, 5).map((promise) => <article key={promise.id} className={`promise-row promise-${promise.status.toLowerCase()}`}><span className="promise-status">{promise.status === "Active" ? <Clock3 size={13} /> : promise.status === "Kept" ? <Check size={13} /> : <X size={13} />}{promise.status}</span><div><strong>{promise.kind === "League target" ? "League finish" : promise.kind === "Regular starts" ? "Regular starts" : "Winning run"}<small> TO {promise.audience.toUpperCase()}</small></strong><span>{detail(promise)}</span></div></article>)}</div> : <div className="promise-empty"><Handshake size={16} /> No active commitments. Make one when you’re ready to be held to it.</div>}</section>;
}

function ClubDNACard({ career }: { career: Career }) {
  const { dna, activeStyle, styleFit, supporterStyleFit, adapting } = getClubDNAStatus(career);
  const facts = [
    ["RECRUITMENT", dna.recruitmentPolicy],
    ["ACADEMY", dna.academyTradition],
    ["SUPPORTERS", dna.supporterIdentity],
    ["FINANCES", dna.spendingPolicy],
    ["BOARD'S IDEAL MANAGER", dna.preferredManager],
  ];
  return <section className="club-dna-panel" aria-labelledby="club-dna-title">
    <div className="club-dna-lead"><div className="club-dna-kicker"><Sparkles size={14} /> CLUB IDENTITY · {dna.identityStrength}% ROOTED</div><h2 id="club-dna-title">Football DNA</h2><p>Tradition shapes the club. Results can earn the room to evolve.</p><div className="club-dna-style"><span>TACTICAL IDENTITY</span><strong>{dna.tacticalIdentity}</strong></div><div className="club-dna-adaptation"><div><span>{adapting ? `${activeStyle} acceptance` : "Playing with the club's grain"}</span><strong>{styleFit}%</strong></div><div className="club-dna-track" role="progressbar" aria-label="Supporter and club acceptance of current tactical style" aria-valuemin={0} aria-valuemax={100} aria-valuenow={styleFit}><i style={{ width: `${styleFit}%` }} /></div><small>{adapting ? "Positive results build acceptance; setbacks slow the change." : "The squad and support recognise this approach."}</small><small>Supporter affinity for this approach · {supporterStyleFit}%</small></div></div>
    <div className="club-dna-facts">{facts.map(([label, value]) => <div className="club-dna-fact" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
  </section>;
}

type NewsroomCategory = "all" | "my-club" | "domestic" | "international" | "interviews" | "saved" | "rumours" | "social" | "local" | "national" | "world" | NewsItem["type"];
type NewsroomStory = NewsItem & { scope?: "local" | "national" | "world"; league?: string; route: View; score?: string; editorial?: "rumour"; social?: { author: string; handle: string; role: string; initials: string; tone: SocialFeedTone; verified: boolean; sourceId: string; sourceType: NewsroomCategory } };

const NEWSROOM_OUTLETS: Record<NewsItem["type"], string[]> = {
  match: ["Matchday Wire", "The Football Ledger", "Final Whistle"],
  club: ["The Club Journal", "Touchline Review", "The Ground Report"],
  transfer: ["Window Watch", "Touchline Wire", "The Transfer Ledger", "Continental Scout"],
  stadium: ["Ground & City", "The Football Ledger", "The Matchday Review"],
  press: ["The Press Box", "Terrace Voice", "Touchline Review"],
  award: ["World Football Review", "The League Gazette", "The Players' Journal"],
};

function newsroomOutlet(id: string, type: NewsItem["type"]) {
  const index = [...id].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, 7);
  return NEWSROOM_OUTLETS[type][index % NEWSROOM_OUTLETS[type].length];
}

function newsroomReliability(type: NewsItem["type"]) {
  return type === "award" || type === "match" || type === "transfer" || type === "stadium" ? 96 : type === "press" ? 78 : 91;
}

function Newsroom({ career, setCareer, setView, onPlayerProfile, onClubProfile }: { career: Career; setCareer: (career: Career) => void; setView: (view: View) => void; onPlayerProfile: (playerId: string, restricted?: boolean) => void; onClubProfile: (clubId: string) => void }) {
  const [newsWorkspace, setNewsWorkspace] = useState<"news" | "office" | "top">("news");
  const club = getClub(career);
  const [category, setCategory] = useState<NewsroomCategory>("all");
  const [query, setQuery] = useState("");
  const [expandedStory, setExpandedStory] = useState<string | null>(null);
  const [followed, setFollowed] = useState<string[]>([]);
  const [followingOnly, setFollowingOnly] = useState(false);
  const savedIds = new Set(career.savedNewsIds ?? []);
  const toggleSaved = (story: NewsroomStory) => {
    const removing = savedIds.has(story.id);
    setCareer({ ...career, savedNewsIds: removing ? [...savedIds].filter(id => id !== story.id) : [...savedIds, story.id],
      savedNewsItems: removing ? (career.savedNewsItems ?? []).filter(item => item.id !== story.id)
        : [...(career.savedNewsItems ?? []).filter(item => item.id !== story.id), story] });
  };
  useEffect(() => {
    try { setFollowed(JSON.parse(localStorage.getItem("club-news-following") ?? "[]")); } catch { /* Start with no follows. */ }
  }, []);
  const toggleFollow = (id: string) => {
    const next = followed.includes(id) ? followed.filter(x => x !== id) : [...followed, id];
    setFollowed(next);
    try { localStorage.setItem("club-news-following", JSON.stringify(next)); } catch { /* Storage may be unavailable. */ }
  };
  const leagueId = club.leagueId as LeagueId;
  const selectedLeague = getCurrentLeague(career);
  const playedInDivision = career.fixtures.filter((fixture) => fixture.leagueId === leagueId && fixture.played && fixture.homeGoals !== null && fixture.awayGoals !== null);
  const latestDivisionRound = playedInDivision.reduce((latest, fixture) => Math.max(latest, fixture.round), 0);
  const matchdayFixtures = (latestDivisionRound
    ? playedInDivision.filter((fixture) => fixture.round === latestDivisionRound)
    : career.fixtures.filter((fixture) => fixture.leagueId === leagueId && fixture.round === career.round))
    .sort((first, second) => first.date.localeCompare(second.date));
  const scoreStories: NewsroomStory[] = matchdayFixtures.filter((fixture) => fixture.homeGoals !== null && fixture.awayGoals !== null).slice(0, 8).map((fixture) => {
    const home = getClub(career, fixture.homeClubId);
    const away = getClub(career, fixture.awayClubId);
    const result = `${fixture.homeGoals}–${fixture.awayGoals}`;
    return { id: `world-${fixture.id}`, date: fixture.date, headline: `${home.name} ${result} ${away.name}`, body: `${selectedLeague.name} · Round ${fixture.round}. ${fixture.homeGoals === fixture.awayGoals ? `${home.name} and ${away.name} shared the points.` : `${(fixture.homeGoals ?? 0) > (fixture.awayGoals ?? 0) ? home.name : away.name} took all three points.`}`, type: "match", league: leagueShortLabel(leagueId), route: "fixtures", score: result, source: "Matchday Live", reliability: 100, relatedClubIds: [home.id, away.id] };
  });
  const personalStories: NewsroomStory[] = getNewsroomArchive(career).map((item) => {
    const transfer = career.transferHistory?.find((record) => record.id === item.id);
    return {
      ...item,
      relatedPlayerIds: [...new Set([...(item.relatedPlayerIds ?? []), ...(transfer ? [transfer.playerId] : [])])],
      relatedClubIds: [...new Set([...(item.relatedClubIds ?? []), ...(transfer ? [transfer.fromClubId, transfer.toClubId].filter((id): id is string => Boolean(id)) : [])])],
      source: item.source ?? newsroomOutlet(item.id, item.type),
      reliability: item.reliability ?? newsroomReliability(item.type),
      route: item.type === "match" ? "fixtures" : item.type === "transfer" ? "transfers" : item.type === "stadium" ? "stadium" : item.type === "press" ? "overview" : item.type === "award" ? "newsroom" : "clubhouse",
    };
  });
  const transferRumours: NewsroomStory[] = getTransferRumours(career, leagueId).map((rumour) => ({ ...rumour, league: selectedLeague.name, route: "transfers", editorial: "rumour", relatedPlayerIds: [rumour.playerId], relatedClubIds: [rumour.fromClubId, rumour.toClubId] }));
  const pundits = getFormerPlayerPundits(career);
  const punditStories: NewsroomStory[] = career.fixtures.some(f => f.played) ? pundits.map(pundit => ({
    id: pundit.id + "-s" + career.season, date: "Season " + career.season, type: "press", route: "archive",
    headline: `${pundit.name} joins the analysis desk`, source: pundit.name + " · Pundit",
    reliability: pundit.credibility, body: "The former player has moved into football analysis after retirement.",
  })) : [];
  const otherResults: NewsroomStory[] = career.fixtures
    .filter(f => f.leagueId !== leagueId && f.played && f.homeGoals !== null && f.awayGoals !== null)
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0, 24).map(f => {
      const home = getClub(career, f.homeClubId), away = getClub(career, f.awayClubId);
      const league = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find(item => item.id === f.leagueId)?.name ?? f.leagueId;
      return { id: "result:" + f.id, date: f.date, headline: home.name + " " + f.homeGoals + "–" + f.awayGoals + " " + away.name,
        body: home.name + " hosted " + away.name + " in " + league + ". The final score was " + f.homeGoals + "–" + f.awayGoals + ".",
        type: "match", route: "fixtures", league, source: "Matchday Live", reliability: 100, relatedClubIds: [home.id, away.id] };
    });
  const recentMoves: NewsroomStory[] = (career.transferHistory ?? []).slice(-40).reverse().map(move => ({
    id: "desk:" + move.id, date: move.date, headline: move.toClubName + " sign " + move.playerName,
    body: move.fee ? move.fromClubName + " and " + move.toClubName + " agreed a fee of " + MONEY(move.fee) + "." : move.playerName + " joins " + move.toClubName + " without a transfer fee.",
    type: "transfer", route: "transfers", source: "Transfer Ledger", reliability: 100,
    relatedPlayerIds: [move.playerId], relatedClubIds: [move.toClubId, ...(move.fromClubId ? [move.fromClubId] : [])]
  }));
  const allStories = [...recentMoves, ...otherResults, ...punditStories, ...personalStories, ...scoreStories.filter((story) => !matchdayFixtures.some((fixture) => (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId) && story.id === `world-${fixture.id}`)), ...transferRumours];
  const socialStories: NewsroomStory[] = buildSocialFeedPosts(allStories, club, career.players.filter((player) => player.clubId === club.id && player.age >= 18).map(({ id, name }) => ({ id, name }))).map((post) => {
    const sourceStory = allStories.find((story) => story.id === post.sourceId);
    const sourceType: NewsroomCategory = sourceStory?.editorial === "rumour" ? "rumours" : sourceStory?.type ?? "social";
    return {
      id: post.id,
      date: post.date,
      headline: post.text,
      body: `On the saved story: ${post.sourceHeadline}`,
      type: sourceStory?.type ?? "club",
      route: sourceStory?.route ?? "newsroom",
      source: `${post.handle} · ${post.role}`,
      ...(post.isRumour ? { editorial: "rumour" as const } : {}),
      relatedClubIds: post.relatedClubIds,
      relatedPlayerIds: post.relatedPlayerIds,
      social: { author: post.author, handle: post.handle, role: post.role, initials: post.initials, tone: post.tone, verified: post.verified, sourceId: post.sourceId, sourceType },
    };
  });

  const managerStories: NewsroomStory[] = useMemo(() => getManagerMarketRumours(career).map(story => ({ ...story, route: "jobs" })), [career]);
  const regionalStories: NewsroomStory[] = useMemo(() => getRegionalNewsDesk(career).map(story => ({ ...story, route: "fixtures" })), [career]);
  const marketStories: NewsroomStory[] = useMemo(() => getMarketNewsDesk(career, CLUB_OPTIONS).map(story => ({ ...story, route: "transfers" })), [career]);
  const hasLeagueResults = career.fixtures.some(fixture => fixture.played && fixture.homeGoals !== null && fixture.awayGoals !== null);
  const published = distinctHeadlines(balanceNewsEdition([...managerStories, ...regionalStories, ...marketStories, ...allStories].filter(story =>
    !isUnplayedTableStory(story) && !/owner-backed funds totalling|AI recruitment has committed/i.test(story.body)
    && (hasLeagueResults || !/\b(?:sit|sits|top|lead|leads|leader|leaders|bottom)\b.{0,35}\b(?:table|league|standings|division)\b|\b(?:table|league|standings|division)\b.{0,25}\b(?:leader|leaders|top|bottom)\b/i.test(story.headline + " " + story.body))
  )));
  const scopeOf = (story: NewsroomStory) => {
    if (story.scope) return story.scope;
    const related = (story.relatedClubIds ?? []).map(id => career.clubs.find(c => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
    if (related.some(c => c.id === club.id || c.region === club.region && c.country === club.country)) return "local";
    if (!related.length || related.some(c => c.country === club.country)) return "national";
    return "world";
  };
  const activeStories: NewsroomStory[] = category === "social" ? socialStories : category === "saved" ? [...new Map([...published, ...personalStories, ...(career.savedNewsItems ?? []).map(item => ({ ...item, route: (item.type === "transfer" ? "transfers" : item.type === "match" ? "fixtures" : "overview") as View }))].map(story => [story.id, story])).values()].filter(story => savedIds.has(story.id)) : published;

  const filteredStories = activeStories.filter((story) => (!followingOnly || [...story.relatedClubIds ?? [], ...story.relatedPlayerIds ?? [], ...(story.league ? [story.league] : [])].some(id => followed.includes(id))) && (category === "all" || category === "social" || category === "saved" || (["local", "national", "world"].includes(category) ? scopeOf(story) === category : category === "my-club" ? Boolean(story.relatedClubIds?.includes(club.id)) : category === "domestic" ? scopeOf(story) !== "world" : category === "international" ? scopeOf(story) === "world" : category === "interviews" ? story.id.startsWith("context-interview:") || /interview/i.test(story.headline) : category === "rumours" ? story.editorial === "rumour" : story.type === category)) && (!query.trim() || `${story.headline} ${story.body} ${story.league ?? ""} ${story.source ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())));
  const lead: NewsroomStory = published[0] ?? scoreStories[0] ?? personalStories[0] ?? { id: "season-start", date: "Pre-season", headline: "A new season is taking shape", body: `${club.name} begin the campaign with a full schedule ahead. Follow results, deals and the stories shaping the English pyramid.`, type: "club", route: "overview" };
  const breakingStories = published.filter((story) => story.id !== lead.id && ["match", "transfer", "press"].includes(story.type)).slice(0, 3);
  const topTenStories = [...new Map(published.map((story) => [story.id, story])).values()].slice(0, 10);

  if (newsWorkspace === "office" && !career.ownershipCareer && !career.unemployed) return <div className="newsroom-page">
    <header className="newsroom-heading"><h1>Newsroom</h1></header>
    <nav className="news-workspace-tabs" aria-label="Newsroom sections"><button onClick={() => setNewsWorkspace("news")}>News Feed</button><button aria-current="page" className="active">Media Office</button></nav>
    <MediaOffice career={career} setCareer={setCareer} />
  </div>;
  return <><div className="newsroom-page">
    <header className="newsroom-heading"><h1>Newsroom</h1></header>
    {!career.ownershipCareer && !career.unemployed && <nav className="news-workspace-tabs" aria-label="Newsroom sections"><button aria-current={newsWorkspace === "news" ? "page" : undefined} className={newsWorkspace === "news" ? "active" : ""} onClick={() => setNewsWorkspace("news")}>News Feed</button><button aria-current={newsWorkspace === "top" ? "page" : undefined} className={newsWorkspace === "top" ? "active" : ""} onClick={() => setNewsWorkspace("top")}>Top 10</button><button onClick={() => setNewsWorkspace("office")}>Media Office</button></nav>}
    {newsWorkspace === "top" && <section className="news-top-ten" aria-labelledby="news-top-ten-title"><header><div><p className="eyebrow">THE STORIES EVERYONE IS READING</p><h2 id="news-top-ten-title">Top 10</h2></div><span>WORLD DESK · {topTenStories.length} HEADLINES</span></header><div className="news-top-ten-grid">{topTenStories.map((story, index) => <article className={`news-top-ten-card news-tone-${story.type} rank-${index + 1}`} key={story.id}><NewsStoryPortrait story={story} career={career} /><b>{String(index + 1).padStart(2, "0")}</b><div><span>{story.type.toUpperCase()} · {story.date}</span><h3>{story.headline}</h3><p>{expandedStory === story.id ? story.body : story.body.length > 112 ? `${story.body.slice(0, 112).trimEnd()}…` : story.body}</p><button type="button" onClick={() => setExpandedStory(expandedStory === story.id ? null : story.id)}>{expandedStory === story.id ? "Close story" : "Read story"}</button></div></article>)}</div></section>}
    {newsWorkspace === "news" && <>
    <details className="news-follow-disclosure"><summary>Follow Clubs, Players And Leagues</summary><div className="news-follow-tools">
      <button className="button button-secondary" aria-pressed={followingOnly} onClick={() => setFollowingOnly(!followingOnly)}>Following · {followed.length}</button>
      {[...(lead.relatedClubIds ?? []).map(id => ({id, name: career.clubs.find(c => c.id === id)?.name ?? id})),
        ...(lead.relatedPlayerIds ?? []).map(id => ({id, name: career.players.find(p => p.id === id)?.name ?? getWorldPlayerDetails(id)?.name ?? id})),
        ...(lead.league ? [{id: lead.league, name: lead.league}] : [])].map(item =>
        <button key={item.id} className="button button-secondary" onClick={() => toggleFollow(item.id)}>{followed.includes(item.id) ? "Unfollow" : "Follow"} {item.name}</button>)}
    </div></details>

    <div className="newsroom-top-grid">
      <article className={`news-lead type-${lead.type}`}>
        <div className="news-lead-art" aria-hidden="true"><div className="news-art-lines" />{lead.relatedPlayerIds?.[0] ? <PlayerPortrait id={lead.relatedPlayerIds[0]} name={career.players.find(p => p.id === lead.relatedPlayerIds?.[0])?.name ?? getWorldPlayerDetails(lead.relatedPlayerIds[0])?.name ?? "Player"} size="large" /> : <span className="news-art-word">THE<br />CLUB</span>}<span className="news-art-orbit" /></div>
        <div className="news-lead-copy"><div className="news-lead-kicker"><span>{lead.type === "press" ? "PRESSURE WATCH" : lead.type === "match" ? "MATCHDAY LEAD" : lead.type === "transfer" ? "TRANSFER DESK" : lead.type === "award" ? "SEASON HONOURS" : "THE LEAD STORY"}</span><time>{lead.date}</time></div><h2>{lead.headline}</h2><p>{lead.body}</p><NewsStoryEntities story={lead} career={career} onPlayerProfile={onPlayerProfile} onClubProfile={onClubProfile} /><div className="news-lead-footer"><span>{lead.source ?? "The Club Newsroom"} · {lead.date}</span><button className="button button-primary" onClick={() => lead.type === "award" ? setCategory("award") : setView(lead.route)}>{lead.type === "match" ? "Open match centre" : lead.type === "transfer" ? "Open recruitment" : lead.type === "stadium" ? "Visit the ground" : lead.type === "award" ? "Explore honours" : "Open club desk"}</button></div></div>
      </article>
      <section className="news-breaking-card" aria-label="Breaking news">
        <div className="news-block-heading"><div><p className="eyebrow">LIVE UPDATES</p><h2>Breaking news</h2></div><span className="breaking-live-pill"><i /> Live</span></div>
        {breakingStories.length ? breakingStories.map((story) => <article className={`news-breaking-item news-tone-${story.type}`} key={story.id}><NewsStoryPortrait story={story} career={career} /><span>{story.editorial === "rumour" ? "RUMOUR" : story.type.toUpperCase()} · {story.date}</span><h3>{story.headline}</h3><p>{expandedStory === story.id ? story.body : story.body.length > 105 ? `${story.body.slice(0, 105).trimEnd()}…` : story.body}</p><button type="button" onClick={() => setExpandedStory(expandedStory === story.id ? null : story.id)}>{expandedStory === story.id ? "Show less" : "Read update"}</button></article>) : <article className="news-breaking-item news-tone-club"><span>THE SEASON · {getCurrentDate(career)}</span><h3>The opening stories are still unfolding</h3><p>Results and confirmed club news will appear here as your career progresses.</p></article>}
      </section>
    </div>



    <div className="newsroom-lower-grid">
      <section className="news-feed-panel"><div className="news-feed-heading"><div><p className="eyebrow">{category === "social" ? "THE CLUB · SOCIAL" : "ACROSS THE PYRAMID"}</p><h2>{category === "social" ? "Supporter & media feed" : "Latest stories"}</h2></div><span>{filteredStories.length} {category === "social" ? "posts" : "stories"}</span></div>{category === "social" && <p className="social-feed-note">Generated fictional accounts react to saved results and reports. Each post links back to its source story; transfer whispers remain unconfirmed.</p>}<div className="news-filters" role="group" aria-label="Filter news stories"><label className="news-category-select">Desk <select aria-label="Filter news stories" value={category} onChange={event => setCategory(event.target.value as NewsroomCategory)}>{([ ["all", "All"], ["my-club", "My Club"], ["domestic", "Domestic Football"], ["international", "International Football"], ["interviews", "Interviews"], ["saved", "Saved Articles"], ["local", "Local News"], ["national", "National News"], ["world", "World News"], ["match", "Results"], ["transfer", "Transfers"], ["rumours", "Rumours"], ["award", "Awards"], ["club", "Club"], ["press", "Pressure"], ["stadium", "Stadium"], ["social", "The Feed"] ] as const).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="news-search"><Search size={15} /><input aria-label="Search news" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search headlines" /></label></div><div className="news-story-list">{filteredStories.filter(story => category !== "all" || query.trim() || story.id !== lead.id).slice(0, 20).map((story) => <article className={`news-story-row ${story.editorial === "rumour" ? "is-rumour" : ""} ${story.social ? "is-social" : ""}`} key={story.id}><NewsStoryPortrait story={story} career={career} /><span className={`news-story-mark type-${story.editorial === "rumour" ? "rumour" : story.type}`}>{story.social ? <span className="social-story-avatar">{story.social.initials}</span> : story.editorial === "rumour" ? <Search size={16} /> : story.type === "match" ? <Flag size={16} /> : story.type === "transfer" ? <RefreshCw size={16} /> : story.type === "stadium" ? <Building2 size={16} /> : story.type === "press" ? <Megaphone size={16} /> : story.type === "award" ? <Trophy size={16} /> : <Newspaper size={16} />}</span><div className="news-story-content"><div className="news-story-meta"><span>{story.social ? `${story.social.handle} · ${story.social.role}` : `${story.source ?? newsroomOutlet(story.id, story.type)} · ${story.league ?? story.type.toUpperCase()}`}</span><time>{mediaTimestamp(story)}</time></div><div className="news-story-verification">{story.social ? <><b className={`social-tone tone-${story.social.tone}`}>{story.social.role.toUpperCase()}</b><span>{story.social.verified ? "OFFICIAL ACCOUNT" : story.editorial === "rumour" ? "UNCONFIRMED" : `${story.social.tone.toUpperCase()} REACTION`}</span></> : <><b className={story.editorial === "rumour" ? "unconfirmed" : story.type === "award" ? "honours" : "verified"}>{story.editorial === "rumour" ? "UNCONFIRMED" : story.type === "award" ? "SEASON HONOURS" : "REPORT"}</b><span>{story.reliability ?? newsroomReliability(story.type)}% source confidence</span></>}</div><h3>{story.headline}</h3><p>{expandedStory === story.id ? editorialLength(story) : story.body.length > 116 ? `${story.body.slice(0, 116).trimEnd()}…` : story.body}</p>{expandedStory === story.id && <><NewsStoryEntities story={story} career={career} onPlayerProfile={onPlayerProfile} onClubProfile={onClubProfile} /><MediaIdentity outlet={story.source ?? newsroomOutlet(story.id, story.type)}/>{alternateCoverage(story).map(related => <details key={related.id}><summary>{related.source} · {related.headline}</summary><p>{related.body}</p><small>Editorial perspective</small></details>)}{relatedMediaStories(story, career.news).map(related => <details key={related.id}><summary>Related: {related.headline}</summary><p>{related.body}</p><small>{related.source} · {related.date}</small></details>)}{!career.unemployed && !career.ownershipCareer && <ArticleResponseControl story={story} career={career} setCareer={setCareer} />}
        <button className="news-story-action" type="button" aria-pressed={savedIds.has(story.id)} onClick={() => toggleSaved(story)}>{savedIds.has(story.id) ? "Remove saved article" : "Save article"}</button><button className="news-story-action" onClick={() => story.social ? (setCategory(story.social.sourceType), setExpandedStory(story.social.sourceId)) : story.type === "award" ? setCategory("award") : setView(story.route)}>{story.social ? "Open original story" : story.type === "match" ? "View fixtures" : story.type === "transfer" ? "Open recruitment" : story.type === "stadium" ? "Open stadium architect" : story.type === "club" ? "Open club profile" : story.type === "award" ? "View season honours" : "Review club overview"}</button></>}</div><button className="news-read-button" type="button" aria-expanded={expandedStory === story.id} onClick={() => setExpandedStory(expandedStory === story.id ? null : story.id)}>{expandedStory === story.id ? "Close" : "Read story"}</button></article>)}{!filteredStories.length && <div className="news-empty"><Newspaper size={22} /><strong>No stories match this view</strong><span>Try another desk or clear your search.</span><button className="text-button" onClick={() => { setCategory("all"); setQuery(""); }}>Reset filters</button></div>}</div></section>
    </div>
    {!career.ownershipCareer && !career.unemployed && <details className="newsroom-media-disclosure"><summary>Career Commitments & Relationships</summary><CareerAccountability career={career} setCareer={setCareer} /></details>}
    {!career.ownershipCareer && !career.unemployed && <details className="newsroom-media-disclosure"><summary>Manager Pressure</summary><ManagerPressure career={career} /></details>}
    </>}
  </div></>;
}

function ArticleResponseControl({ story, career, setCareer }: { story: NewsroomStory; career: Career; setCareer: (career: Career) => void }) {
  const [response, setResponse] = useState<ArticleResponse>("No comment");
  const [notice, setNotice] = useState("");
  const already = career.mediaCareer?.events.some(e => e.id === "article-response:" + career.clubId + ":" + story.id);
  const ownPlayer = story.relatedPlayerIds?.some(id => career.players.some(p => p.id === id && p.clubId === career.clubId));
  return <div className="transfer-column-settings"><label>Respond to Article <select value={response} onChange={e => setResponse(e.target.value as ArticleResponse)}>
    {ARTICLE_RESPONSES.filter(r => (r !== "Deny rumour" || story.editorial === "rumour") && (!["Defend player", "Criticise player", "Discuss with player"].includes(r) || ownPlayer)).map(r => <option key={r}>{r}</option>)}
    </select></label><button disabled={already} onClick={() => { const next = respondToArticle(career, story.id, response, story); if (next !== career) { setCareer(next); setNotice("Response recorded."); } else setNotice("Response unavailable."); }}>Record Response</button><span role="status">{already ? " Response recorded" : notice}</span></div>;
}

function NewsStoryPortrait({ story, career }: { story: NewsroomStory; career: Career }) {
  const id = story.relatedPlayerIds?.[0];
  const name = id ? career.players.find(player => player.id === id)?.name ?? getWorldPlayerDetails(id)?.name : undefined;
  if (id && name) return <span className="news-story-portrait" aria-hidden="true"><PlayerPortrait id={id} name={name} size="small" /></span>;
  const clubId = story.relatedClubIds?.[0];
  const club = clubId ? getClub(career, clubId) : null;
  return club ? <span className="news-story-portrait" aria-hidden="true"><ClubCrest club={club} size="small" /></span> : null;
}

function NewsStoryEntities({ story, career, onPlayerProfile, onClubProfile }: { story: NewsroomStory; career: Career; onPlayerProfile: (playerId: string, restricted?: boolean) => void; onClubProfile: (clubId: string) => void }) {
  const players = getNewsStoryPlayerIds(story, career.players).map((id) => {
    const player = career.players.find((candidate) => candidate.id === id) ?? getWorldPlayerDetails(id);
    return player ? { id, name: player.name, restricted: id.startsWith("world-") && !getScoutingReport(career, id) } : null;
  }).filter((player): player is { id: string; name: string; restricted: boolean } => Boolean(player));
  const clubs = [...new Set(story.relatedClubIds ?? [])].map((id) => {
    const club = career.clubs.some((candidate) => candidate.id === id)
      ? getClub(career, id)
      : CLUB_OPTIONS.find((candidate) => candidate.id === id);
    return club ? { id, name: club.name } : null;
  }).filter((club): club is { id: string; name: string } => Boolean(club));
  if (!players.length && !clubs.length) return null;
  return <div className="news-story-entities" aria-label="People and clubs mentioned in this report">
    {players.map((player) => <button type="button" className="news-entity-link" key={`player-${player.id}`} onClick={() => onPlayerProfile(player.id, player.restricted)}><PlayerPortrait id={player.id} name={player.name} size="tiny" /><span><small>PLAYER</small><strong>{player.name}</strong></span><ChevronRight size={13} /></button>)}
    {clubs.map((club) => <button type="button" className="news-entity-link" key={`club-${club.id}`} onClick={() => onClubProfile(club.id)}><Building2 size={13} /><span><small>CLUB</small><strong>{club.name}</strong></span><ChevronRight size={13} /></button>)}
  </div>;
}

function matchFormationPoints(formation: string, attacksRight: boolean, settings?: MatchShapeSettings) {
  return getMatchFormationPoints(formation, attacksRight, settings);
}

function LiveMatchCenter({ career, setCareer, onFinish }: { career: Career; setCareer: (career: Career) => void; onFinish: () => void }) {
  const live = career.activeMatch!;
  const [breakStage, setBreakStage] = useState<"half-time-tactics" | "half-time-talk" | "post-match" | null>(() => live.minute === 45 && !live.halfTimeTalk ? "half-time-tactics" : isManagedMatchComplete(live) && !live.postMatchTalk ? "post-match" : null);
  const [halfTimeTalkDraft, setHalfTimeTalkDraft] = useState<NonNullable<Career["teamTalk"]>>(live.halfTimeTalk ?? career.teamTalk ?? "believe");
  const [talkSnapshot, setTalkSnapshot] = useState<Career | null>(null);
  const [postMatchTalkDraft, setPostMatchTalkDraft] = useState<NonNullable<Career["teamTalk"]>>("believe");
  const [playing, setPlaying] = useState(false);
  const [segmentPending, setSegmentPending] = useState(false);
  const queuedAdvice = useRef<LiveMatchTacticalChanges | null>(null);
  const applyQueuedAdvice = (current: Career) => {
    const next = queuedAdvice.current ? applyLiveMatchTactics(current, queuedAdvice.current) : current;
    queuedAdvice.current = null;
    return next;
  };
  const acknowledgedStoppages = useRef(new Set<string>(live.pendingIncident ? [live.pendingIncident.id] : []));
  const [stoppage, setStoppage] = useState<MatchEvent | null>(live.pendingIncident ?? null);
  const [replacementId, setReplacementId] = useState("");
  const [stoppageOffId, setStoppageOffId] = useState("");
  const [playbackProgress, setPlaybackProgress] = useState(1);
  const passageStart = useRef<PlaybackStart | null>(null);
  const displayed = useMemo(() => projectLiveMatchPassage(live, segmentPending ? passageStart.current : null, playbackProgress, getCareerFixture(career, live.fixtureId)?.homeClubId ?? ""), [live, segmentPending, playbackProgress, career]);
  const segmentPlayback = useRef({ minute: live.minute, elapsed: LIVE_MATCH_SEQUENCE_SECONDS });
  const completedBreaks = useRef(new Set<number>(live.halfTimeTalk ? [45] : []));
  const matchFinished = isManagedMatchComplete(live) && !segmentPending;
  const atHalfTime = live.minute === 45 && !segmentPending && !completedBreaks.current.has(45);
  const [deskTab, setDeskTab] = useState<"stats" | "selection" | "analysis" | "ratings" | "table">("stats");
  const [scorePage, setScorePage] = useState(0);
  const deskNavigation = useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = useState<1 | 2 | 4 | 8 | 16>(1);
  const [feedMode, setFeedMode] = useState<"Commentary" | "Highlights" | "Off">("Commentary");
  const [matchInfoPanel, setMatchInfoPanel] = useState<"ground" | "tactics" | "table" | "players" | "commentary" | "touchline">("tactics");
  const [matchInfoOpen, setMatchInfoOpen] = useState(false);
  const [tacticDraft, setTacticDraft] = useState<LiveMatchTacticalChanges>(() => ({
    formation: career.formation,
    attackingFocus: live.plan.attackingFocus ?? "Middle",
    mentality: career.mentality as LiveMatchTacticalChanges["mentality"],
    style: career.style as FootballStyle,
    pressingIntensity: career.pressingIntensity ?? 55,
    defensiveLine: career.defensiveLine ?? 50,
    passingTempo: career.passingTempo ?? 50,
    attackingWidth: career.attackingWidth ?? 50,
    defensiveCompactness: career.defensiveCompactness ?? 55,
    tacticalPhasePlan: career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style),
  }));
  const seenGoalIds = useRef(new Set(live.events.filter((event) => event.type === "goal").map((event) => event.id)));
  const [goalQueue, setGoalQueue] = useState<MatchEvent[]>([]);
  const options = getLiveMatchSubstitutionOptions(career);
  const [shoutTargetPlayerId, setShoutTargetPlayerId] = useState("team");
  const shoutTarget = options.starting.some((player) => player.id === shoutTargetPlayerId) ? shoutTargetPlayerId : "team";
  const [playerOffId, setPlayerOffId] = useState(options.starting[0]?.id ?? "");
  const [playerOnId, setPlayerOnId] = useState(options.bench[0]?.id ?? "");
  const fixture = getCareerFixture(career, live.fixtureId);
  const home = fixture ? getClub(career, fixture.homeClubId) : getClub(career);
  const away = fixture ? getClub(career, fixture.awayClubId) : getClub(career);
  const matchdayGate = estimateMatchdayGate(home, away);
  const matchAtmosphere = getFixtureAtmosphere(career, home, away, fixture?.competition);
  const plannedSubs = live.plan.substitutions;
  const substitutionWindow = getLiveNormalSubstitutionWindow(career);
  const halfTimeWindowAvailable = live.minute === 45 && !live.executedSubstitutions.some((item) => item.minute === 45) && !plannedSubs.some((item) => item.minute === 45);
  const nextSubstitutionMinute = live.minute < 45 ? 45 : halfTimeWindowAvailable ? 45 : live.minute < 60 ? 60 : live.minute < 75 ? 75 : null;
  const plannedOffIds = new Set(plannedSubs.map((substitution) => substitution.playerOffId));
  const plannedOnIds = new Set(plannedSubs.map((substitution) => substitution.playerOnId));
  const availableStarting = options.starting.filter((player) => !plannedOffIds.has(player.id));
  const selectedOff = availableStarting.some((player) => player.id === playerOffId) ? playerOffId : availableStarting[0]?.id ?? "";
  const selectedPosition = availableStarting.find((player) => player.id === selectedOff)?.position;
  const availableBench = options.bench.filter((player) => !plannedOnIds.has(player.id) && (!selectedPosition || (player.position === "GK") === (selectedPosition === "GK")));
  const selectedOn = availableBench.some((player) => player.id === playerOnId) ? playerOnId : availableBench[0]?.id ?? "";
  const selectedEvent = [...live.events].reverse().find((event) => ["goal", "save", "yellow-card", "red-card", "offside", "pass", "carry", "shot", "foul", "advantage", "corner", "throw-in", "free-kick", "goal-kick", "shout", "tactical-change"].includes(event.type)) ?? null;
  const goalAlertEntry = goalQueue[0] ? getLiveWireEntries({ ...live, events: displayed.events, minute: displayed.minute }, home.id, away.id, 12).find(({ event }) => event.id === goalQueue[0].id) : undefined;
  const userIsHome = fixture?.homeClubId === career.clubId;
  const homeName = getReadableClubLabel(career, home.id, home.name);
  const awayName = getReadableClubLabel(career, away.id, away.name);
  const homeFormation = userIsHome ? career.formation : home.aiTactics?.formation ?? "4-2-3-1";
  const awayFormation = userIsHome ? away.aiTactics?.formation ?? "4-2-3-1" : career.formation;
  const homeTactics = home.id === career.clubId ? career : home.aiTactics;
  const awayTactics = away.id === career.clubId ? career : away.aiTactics;
  const homeShapeReadiness = getMatchShapeReadiness(career, home.id, live.minute);
  const awayShapeReadiness = getMatchShapeReadiness(career, away.id, live.minute);
  const shapePhase: MatchShapeSettings["phase"] = "Out of possession";
  const secondHalf = live.minute > 45 || (live.minute === 45 && completedBreaks.current.has(45));
  const homeAttacksRight = !secondHalf;
  const awayAttacksRight = secondHalf;
  const kickoffClubId = live.minute === 0 ? home.id : atHalfTime ? away.id : null;
  const kickerSlotFor = (formation: string, clubId: string, attacksRight: boolean) => {
    if (kickoffClubId !== clubId) return -1;
    const starterIds = live.startingPlayerIdsByClub?.[clubId] ?? [];
    const starters = starterIds.map((id) => career.players.find((player) => player.id === id)).filter((player): player is NonNullable<typeof player> => Boolean(player));
    const striker = starters.find((player) => player.position === "FWD");
    return striker ? assignMatchFormationSlots(formation, starters, attacksRight).get(striker.id) ?? -1 : -1;
  };
  const buildSceneShape = (formation: string, attacksRight: boolean, clubId: string, tactics: typeof homeTactics) => kickoffClubId
    ? getMatchKickoffFormationPoints(formation, attacksRight, kickerSlotFor(formation, clubId, attacksRight))
    : matchFormationPoints(formation, attacksRight, { phase: shapePhase, style: tactics?.style, tacticalPhasePlan: tactics?.tacticalPhasePlan ? normalizeTacticalPhasePlan(tactics.tacticalPhasePlan) : undefined, defensiveLine: tactics?.defensiveLine, defensiveCompactness: tactics?.defensiveCompactness, attackingWidth: tactics?.attackingWidth, pressingIntensity: tactics?.pressingIntensity });
  const homeShape = buildSceneShape(homeFormation, homeAttacksRight, home.id, homeTactics);
  const awayShape = buildSceneShape(awayFormation, awayAttacksRight, away.id, awayTactics);
  const sceneHomeShape = homeShape;
  const sceneAwayShape = awayShape;
  const managerShape = userIsHome ? homeShape : awayShape;
  const matchSquadNumbers = getSquadNumbers(career);
  const displaySlotIds = [...(live.startingPlayerIdsByClub?.[career.clubId] ?? options.starting.map(player => player.id))];
  for (const change of [...live.executedSubstitutions].sort((a, b) => a.minute - b.minute)) {
    const slot = displaySlotIds.indexOf(change.playerOffId);
    if (slot >= 0) displaySlotIds[slot] = change.playerOnId;
  }
  const managerFormation = userIsHome ? homeFormation : awayFormation;
  const managerTactics = userIsHome ? homeTactics : awayTactics;
  const managerShapeReadiness = userIsHome ? homeShapeReadiness : awayShapeReadiness;
  const managerPhasePlan = managerTactics?.tacticalPhasePlan ? normalizeTacticalPhasePlan(managerTactics.tacticalPhasePlan) : tacticalPhasePlanForStyle(managerTactics?.style ?? "Possession");
  const managerShapeMetrics = getMatchShapeMetrics(managerFormation, userIsHome ? homeAttacksRight : awayAttacksRight, { phase: shapePhase, style: managerTactics?.style, tacticalPhasePlan: managerTactics?.tacticalPhasePlan ? normalizeTacticalPhasePlan(managerTactics.tacticalPhasePlan) : undefined, defensiveLine: managerTactics?.defensiveLine, defensiveCompactness: managerTactics?.defensiveCompactness, attackingWidth: managerTactics?.attackingWidth, pressingIntensity: managerTactics?.pressingIntensity, ...managerShapeReadiness });
  const teamName = (clubId: string | null) => clubId ? getReadableClubLabel(career, clubId, getClub(career, clubId).name) : "THE MATCH";
  const directiveEffect = getSecondHalfDirectiveEffects(career, live.plan.secondHalfDirective);
  const feedEvents = [...live.events].reverse().filter((event) => feedMode === "Commentary" || (feedMode === "Highlights" && ["goal", "shot", "save", "yellow-card", "red-card", "offside", "advantage", "corner", "throw-in", "free-kick", "goal-kick", "injury", "substitution", "shout", "full-time"].includes(event.type)));
  const liveRatings = useMemo(() => getManagedMatchPlayerRatings(career), [career]);
  const deskRatings = liveRatings && segmentPending ? { home: projectLivePlayerRatings(liveRatings.home, passageStart.current, playbackProgress, displayed.events), away: projectLivePlayerRatings(liveRatings.away, passageStart.current, playbackProgress, displayed.events) } : liveRatings;
  useEffect(() => {
    const newGoals = displayed.events.filter((event) => event.type === "goal" && !seenGoalIds.current.has(event.id));
    if (!newGoals.length) return;
    newGoals.forEach((event) => seenGoalIds.current.add(event.id));
    setGoalQueue((queue) => [...queue, ...newGoals]);
  }, [displayed.events]);
  const [kickoffRequired, setKickoffRequired] = useState(() => live.minute === 0 || live.minute === 45);
  useEffect(() => {
    if (live.minute === 45 && !playing && !segmentPending && !completedBreaks.current.has(45)) setKickoffRequired(true);
  }, [live.minute, playing, segmentPending]);
  const isCupMatch = fixture?.competition === "national-cup" || fixture?.competition === "continental-cup";
  const roundFixtures = fixture ? isCupMatch
    ? fixture.competition === "continental-cup"
      ? (career.continentalFixtures ?? []).filter((item) => item.competitionName === fixture.competitionName && item.competitionRound === fixture.competitionRound)
      : (career.domesticCupFixtures ?? []).filter((item) => item.competitionRound === fixture.competitionRound)
    : career.fixtures.filter((item) => item.round === fixture.round && item.leagueId === fixture.leagueId) : [];
  const matchdayLiveWireEntries = fixture ? getMatchdayLiveWireEntries({ ...live, events: displayed.events, minute: displayed.minute }, fixture, roundFixtures, 12, true) : [];
  const newestMatchdayLiveWireEntries = [...matchdayLiveWireEntries].reverse();
  const tickerMatchdayLiveWireEntries = newestMatchdayLiveWireEntries.filter(entry => ["goal", "red-card", "half-time", "full-time"].includes(entry.event.type)).slice(0, 8);
  const matchdayScoreRows = roundFixtures.map((roundFixture) => {
    const savedHome = getClub(career, roundFixture.homeClubId);
    const savedAway = getClub(career, roundFixture.awayClubId);
    // Score rails often display clubs from imported or older save records.
    // Resolve the saved ID first so internal fixture codes cannot leak into
    // compact match labels, crests or accessible score announcements.
    const roundHome = { ...savedHome, name: getReadableClubLabel(career, roundFixture.homeClubId, savedHome.name) };
    const roundAway = { ...savedAway, name: getReadableClubLabel(career, roundFixture.awayClubId, savedAway.name) };
    const otherResult = live.otherFixtureResults?.find((result) => result.fixtureId === roundFixture.id);
    const isCurrent = roundFixture.id === fixture?.id;
    const liveScore = otherResult ? getLiveFixtureScore(otherResult, roundFixture.homeClubId, roundFixture.awayClubId, displayed.minute) : null;
    const homeGoals = isCurrent ? displayed.homeGoals : liveScore?.homeGoals ?? roundFixture.homeGoals ?? 0;
    const awayGoals = isCurrent ? displayed.awayGoals : liveScore?.awayGoals ?? roundFixture.awayGoals ?? 0;
    const hasStarted = isCurrent || Boolean(roundFixture.played) || Boolean(otherResult && displayed.minute > 0);
    const hasScore = isCurrent || Boolean(roundFixture.played) || Boolean(otherResult && displayed.minute > 0);
    const finished = isCurrent ? matchFinished : Boolean(roundFixture.played) || Boolean(otherResult && isLiveFixtureComplete(otherResult, displayed.minute));
    const status = finished ? "FULL TIME" : displayed.minute === 45 ? "HALF TIME" : displayed.minute >= 90 ? "STOPPAGE TIME" : hasStarted && displayed.minute > 0 ? `LIVE · ${formatMatchMinute(displayed.minute)}` : "KICK-OFF";
    return { id: roundFixture.id, home: roundHome, away: roundAway, homeGoals, awayGoals, hasScore, status, isCurrent };
  });
  const liveFixtures = useMemo(() => fixture && !isCupMatch ? career.fixtures.map((item) => {
    if (item.id === fixture.id) return { ...item, played: displayed.minute > 0, homeGoals: displayed.homeGoals, awayGoals: displayed.awayGoals };
    const result = live.otherFixtureResults?.find((entry) => entry.fixtureId === item.id);
    if (!result) return item;
    const score = getLiveFixtureScore(result, item.homeClubId, item.awayClubId, displayed.minute);
    return { ...item, played: displayed.minute > 0, homeGoals: score.homeGoals, awayGoals: score.awayGoals };
  }) : career.fixtures, [career, fixture, isCupMatch, displayed.minute, displayed.homeGoals, displayed.awayGoals, live.otherFixtureResults]);
  const liveTable = useMemo(() => getTable({ ...career, fixtures: liveFixtures }, home.leagueId), [career, liveFixtures, home.leagueId]);
  const compactTable = liveTable;
  useEffect(() => {
    if (!playing || !career.activeMatch) return;
    let frame = 0;
    let previous = performance.now();
    let lastProgress = -1;
    const tick = (now: number) => {
      const clock = segmentPlayback.current;
      clock.elapsed += getLiveSimulationFrameDelta((now - previous) / 1000, speed, true);
      previous = now;
      const progress = Math.min(1, Math.floor(clock.elapsed * 4) / (LIVE_MATCH_SEQUENCE_SECONDS * 4));
      if (progress !== lastProgress) { lastProgress = progress; setPlaybackProgress(progress); }
      if (clock.elapsed >= LIVE_MATCH_SEQUENCE_SECONDS) {
        const boundaryIncident = live.events.find(event => event.clubId === career.clubId && event.minute === live.minute && !acknowledgedStoppages.current.has(event.id) && (event.type === "injury" || event.type === "red-card"));
        if (boundaryIncident) {
          acknowledgedStoppages.current.add(boundaryIncident.id);
          setStoppage(boundaryIncident);
          setCareer(recordManagedMatchIncident(applyQueuedAdvice(career), boundaryIncident));
          setSegmentPending(false);
          setPlaybackProgress(1);
          setPlaying(false);
          return;
        }
        if ((live.minute === 45 && !completedBreaks.current.has(45)) || isManagedMatchComplete(live)) {
          if (queuedAdvice.current) {
            const updated = applyLiveMatchTactics(career, queuedAdvice.current);
            queuedAdvice.current = null;
            if (updated !== career) setCareer(updated);
          }
          setSegmentPending(false);
          setPlaying(false);
          return;
        }
        const prepared = queuedAdvice.current ? applyLiveMatchTactics(career, queuedAdvice.current) : career;
        queuedAdvice.current = null;
        const next = advanceManagedMatch(prepared, 5);
        if (next === career || !next.activeMatch || next.activeMatch.minute === live.minute) {
          setSegmentPending(false);
          setPlaying(false);
          return;
        }
        passageStart.current = { minute: live.minute, homeGoals: live.homeGoals, awayGoals: live.awayGoals, stats: live.stats, events: live.events, playerRatings: live.playerRatings };
        setPlaybackProgress(0);
        segmentPlayback.current = { minute: next.activeMatch.minute, elapsed: 0 };
        setSegmentPending(true);
        setCareer(next);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [career, live, playing, speed, setCareer]);
  useEffect(() => {
    if (!playing || !segmentPending || !passageStart.current) return;
    const earlier = new Set(passageStart.current.events.map(event => event.id));
    const incident = displayed.events.find(event => !earlier.has(event.id) && !acknowledgedStoppages.current.has(event.id)
      && event.clubId === career.clubId && (event.type === "injury" || event.type === "red-card"));
    if (incident) {
      acknowledgedStoppages.current.add(incident.id);
      setStoppage(incident);
      setCareer(recordManagedMatchIncident(applyQueuedAdvice(career), incident));
      if (incident.minute >= live.minute) setSegmentPending(false);
      setPlaying(false);
    }
  }, [displayed.events, playing, segmentPending]);
  useEffect(() => {
    if (playing || segmentPending) return;
    if (live.minute === 45 && !completedBreaks.current.has(45)) setBreakStage("half-time-tactics");
    else if (isManagedMatchComplete(live) && !live.postMatchTalk) setBreakStage("post-match");
  }, [live.minute, live.postMatchTalk, playing, segmentPending]);
  const addSubstitution = () => {
    if (!nextSubstitutionMinute || !selectedOff || !selectedOn) return;
    setCareer(addManagedMatchSubstitution(career, nextSubstitutionMinute, selectedOff, selectedOn));
  };
  const giveShout = (shout: LiveMatchShout) => setCareer(applyLiveMatchShout(career, shout, shoutTarget === "team" ? undefined : shoutTarget));
  const currentTactics: LiveMatchTacticalChanges = {
    formation: career.formation,
    attackingFocus: live.plan.attackingFocus ?? "Middle",
    mentality: career.mentality as LiveMatchTacticalChanges["mentality"],
    style: career.style as FootballStyle,
    pressingIntensity: career.pressingIntensity ?? 55,
    defensiveLine: career.defensiveLine ?? 50,
    passingTempo: career.passingTempo ?? 50,
    attackingWidth: career.attackingWidth ?? 50,
    defensiveCompactness: career.defensiveCompactness ?? 55,
    tacticalPhasePlan: career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style),
  };
  const tacticDraftChanged = Object.keys(currentTactics).some((key) => key !== "tacticalPhasePlan" && tacticDraft[key as keyof LiveMatchTacticalChanges] !== currentTactics[key as keyof LiveMatchTacticalChanges])
    || (["onBall", "transition", "offBall"] as const).some((phase) => tacticDraft.tacticalPhasePlan?.[phase] !== currentTactics.tacticalPhasePlan?.[phase]);
  const chooseLiveStyle = (style: FootballStyle) => setTacticDraft((draft) => {
    const plan = normalizeTacticalPhasePlan(draft.tacticalPhasePlan);
    const previousStylePlan = tacticalPhasePlanForStyle(draft.style ?? career.style);
    const followsStyle = (["onBall", "transition", "offBall"] as const).every((phase) => plan[phase] === previousStylePlan[phase]);
    return { ...draft, style, tacticalPhasePlan: followsStyle ? tacticalPhasePlanForStyle(style) : plan };
  });

  const applyDeskInstructions = (changes: LiveMatchTacticalChanges) => {
    if (matchFinished || breakStage !== null || stoppage !== null) return;
    if (segmentPending) queuedAdvice.current = mergeLiveTacticalAdvice(queuedAdvice.current, changes,
      career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style));
    else { setPlaying(false); setCareer(applyLiveMatchTactics(career, changes)); }
    setTacticDraft(draft => ({ ...draft, ...changes }));
  };

  if (!fixture) return null;
  return <div className="modal-backdrop live-match-backdrop"><section className="live-match-dialog" role="dialog" aria-modal="true" aria-labelledby="live-match-title">
    <header className="live-match-header"><div><p className="eyebrow">{isCupMatch ? fixture.competitionName : "THE CLUB"} · LIVE MATCH CENTRE</p><h2 id="live-match-title">{isCupMatch ? `${fixture.competition === "continental-cup" ? getContinentalStageName(fixture.competitionName, fixture.competitionRound ?? 1) : "Cup Round " + fixture.competitionRound}` : `Game Week ${fixture.round}`}</h2></div><div className="live-match-phase"><span className={matchFinished ? "live-match-live-dot is-full-time" : "live-match-live-dot"} />{matchFinished ? "FULL TIME" : live.minute >= 90 ? "STOPPAGE TIME" : atHalfTime ? "HALF TIME" : "LIVE"}</div></header>
    <div className="commentary-broadcast-heading match-venue-heading"><span>{home.stadium.name} · Home Ground</span><span className="commentary-live-badge">{matchFinished ? "FULL TIME" : kickoffRequired ? "KICK-OFF READY" : `LIVE · ${formatMatchMinute(displayed.minute)}`}</span></div>
    <div className="live-match-score"><div className="live-match-team-card live-match-team-card-home" style={{ "--match-team-primary": home.colors[0], "--match-team-secondary": home.colors[1] } as CSSProperties}><ClubCrest club={home} size="large" /><strong>{homeName}</strong><small>HOME</small></div><div className="live-score-number"><span>{atHalfTime ? "HT" : formatMatchMinute(displayed.minute)}</span><strong>{displayed.homeGoals}<i>–</i>{displayed.awayGoals}</strong><small>{pageDate(fixture.date)}</small></div><div className="live-match-team-card live-match-team-card-away" style={{ "--match-team-primary": away.colors[0], "--match-team-secondary": away.colors[1] } as CSSProperties}><ClubCrest club={away} size="large" /><strong>{awayName}</strong><small>AWAY</small></div></div>
    <div className="live-match-progress" aria-label={`Match time ${live.minute} of ${getManagedMatchDuration(live)} minutes`}><span style={{ width: `${Math.min(100, live.minute / getManagedMatchDuration(live) * 100)}%` }} /></div>
    {goalQueue[0] && <div className="live-goal-alert" role="alert"><span className="live-goal-alert-flare"><Flag size={18} /></span><div><p className="eyebrow">GOAL · {teamName(goalQueue[0].clubId)}</p><strong>{goalQueue[0].playerName} scores</strong><span>{goalQueue[0].description}</span></div><b>{goalAlertEntry?.homeGoals ?? displayed.homeGoals} – {goalAlertEntry?.awayGoals ?? displayed.awayGoals}</b><button type="button" aria-label="Dismiss goal alert" onClick={() => setGoalQueue((queue) => queue.slice(1))}><X size={16} /></button></div>}



    <div className="live-match-content desk-layout single-broadcast-view">
      <div className="single-broadcast-left" ref={deskNavigation} tabIndex={-1}>
        <nav className="single-broadcast-tabs" aria-label="Match analysis panels">{([["stats","Match Stats"],["selection","Team Selection"],["analysis","Heat Map"],["ratings","Ratings"],["table","League Table"]] as const).map(([id,label]) => <button key={id} type="button" aria-pressed={deskTab === id} onClick={() => setDeskTab(id)}>{label}</button>)}</nav>
        {deskTab === "stats" && <MatchDeskStats atmosphere={matchAtmosphere.rating} stats={displayed.stats} stadium={home.stadium.name} attendance={matchdayGate.attendance} capacity={home.stadium.capacity} competition={isCupMatch ? fixture.competitionName ?? "Cup" : getCurrentLeague({ ...career, clubId: home.id }).name} events={displayed.events} homeName={homeName} awayName={awayName} />}
        {deskTab === "stats" && <MatchDeskMiniHeat events={displayed.events} clubId={home.id} isHome name={homeName} onOpen={() => setDeskTab("analysis")} />}
        {deskTab === "selection" && <section className="desk-card single-selection"><span className="desk-kicker">Team Sheet</span><h3>{managerFormation} · {career.mentality}</h3>
          <svg className="single-selection-pitch" viewBox="0 0 100 125" role="img" aria-label={`${managerFormation} team formation`}>
            <rect x="2" y="2" width="96" height="121" rx="3" fill="#18533e" stroke="#9acbb0" />
            <g fill="none" stroke="#9acbb0" strokeWidth=".65"><path d="M2 62.5H98 M27 2v19h46V2 M27 123v-19h46v19" /><circle cx="50" cy="62.5" r="12" /></g>
            {managerShape.map((point, index) => displaySlotIds[index] && options.starting.some(player => player.id === displaySlotIds[index]) ? <g key={displaySlotIds[index]}>
              <circle cx={Math.max(7, Math.min(93, point.y))} cy={Math.max(7, Math.min(118, (userIsHome ? 100 - point.x : point.x) * 1.25))} r="4.8" fill="#eac365" stroke="#17212b" strokeWidth=".7" />
              <text x={Math.max(7, Math.min(93, point.y))} y={Math.max(7, Math.min(118, (userIsHome ? 100 - point.x : point.x) * 1.25)) + 1.4} textAnchor="middle" fontSize="4.2" fill="#17212b">{matchSquadNumbers[displaySlotIds[index]] ?? index + 1}</text>
            </g> : null)}
          </svg>
          {options.starting.map(player => <div key={player.id}><small>{player.position}</small><strong>{player.name}</strong></div>)}
          <button type="button" className="button button-secondary" onClick={() => {
            setPlaying(false); setMatchInfoPanel("touchline"); setMatchInfoOpen(true);
            requestAnimationFrame(() => document.getElementById("live-match-tab-touchline")?.scrollIntoView({ behavior: "smooth", block: "center" }));
          }}>Manage Substitutions</button>
        </section>}
        {deskTab === "analysis" && <MatchDeskAnalystPreview events={displayed.events} homeId={home.id} awayId={away.id} homeName={homeName} awayName={awayName} minute={displayed.minute} />}
        {(deskTab === "ratings" || deskTab === "table") && <MatchDeskRail homeName={homeName} awayName={awayName} ratings={deskRatings} table={compactTable} clubName={(id) => getReadableClubLabel(career, id, getClub(career, id).name)} userClubId={career.clubId} isCup={isCupMatch} showTable={deskTab === "table"} showRatings={deskTab === "ratings"} />}
      </div>
      <section className="live-match-pitch-panel">
      {kickoffRequired && !matchFinished && <div className="desk-kickoff-ready" role="status">
        <div><small>{live.minute === 45 ? "SECOND HALF" : "FIRST HALF"}</small><strong>{live.minute === 45 ? "Ready to restart" : "Ready for kick-off"}</strong><span>{live.minute === 45 ? "Your half-time instructions are set. Start the second half when ready." : "Start the clock to begin live commentary and match analysis."}</span></div>
        <button type="button" className="button button-primary" disabled={breakStage !== null} onClick={() => { setKickoffRequired(false); setPlaying(true); }}><Play size={16} fill="currentColor" />{live.minute === 45 ? "Kick Off · Second Half" : "Kick Off · First Half"}</button>
      </div>}
      <div className="live-match-control-row">{!matchFinished ? <><div className="live-match-pace"><span>SPEED</span>{([1, 2, 4, 8, 16] as const).map((value) => <button type="button" key={value} aria-pressed={speed === value} className={speed === value ? "selected" : ""} disabled={false} onClick={() => setSpeed(value)}>{value}×</button>)}</div><div className="live-match-footer-actions"><button type="button" className={`button ${kickoffRequired ? "button-primary" : "button-secondary"}`} disabled={breakStage !== null} onClick={() => { if (kickoffRequired) { setKickoffRequired(false); setPlaying(true); } else setPlaying((current) => !current); }}><Play size={14} fill="currentColor" />{playing ? "Pause" : kickoffRequired ? (live.minute === 45 ? "Kick Off · Second Half" : "Kick Off · First Half") : "Resume"}</button><button type="button" className="button button-primary" disabled={playing || kickoffRequired || breakStage !== null} onClick={() => { setPlaying(false); setSegmentPending(false); if (segmentPending && (live.minute === 45 || isManagedMatchComplete(live))) { setCareer(applyQueuedAdvice(career)); return; } let next = career;
          const target = Math.min(getManagedMatchDuration(live), live.minute + 15);
          if (queuedAdvice.current) {
            next = applyLiveMatchTactics(next, queuedAdvice.current);
            queuedAdvice.current = null;
          }
          while (next.activeMatch && next.activeMatch.minute < target) {
            const previous = next.activeMatch.minute;
            next = advanceManagedMatch(next, Math.min(5, target - previous));
            if (!next.activeMatch || next.activeMatch.minute === previous) break;
            const incident = next.activeMatch.events.find(event => event.minute > previous && event.minute <= next.activeMatch!.minute && event.clubId === career.clubId && (event.type === "injury" || event.type === "red-card"));
            if (incident) { acknowledgedStoppages.current.add(incident.id); setStoppage(incident); next = recordManagedMatchIncident(next, incident); break; }
            if (next.activeMatch.minute === 45 || isManagedMatchComplete(next.activeMatch)) break;
          }
          segmentPlayback.current = { minute: next.activeMatch?.minute ?? live.minute, elapsed: LIVE_MATCH_SEQUENCE_SECONDS };
          setCareer(next); }}><Clock3 size={14} />{live.minute >= 90 ? `Play added time · to ${formatMatchMinute(Math.min(getManagedMatchDuration(live), live.minute + 15))}` : `Skip 15 min · to ${formatMatchMinute(Math.min(getManagedMatchDuration(live), live.minute + 15))}`}</button></div></> : <button className="button button-primary" type="button" onClick={onFinish}><Check size={16} />Finish match</button>}</div>
      <MatchDeskCommentary events={displayed.events} minute={displayed.minute} homeId={home.id} awayId={away.id} teamName={teamName} formatMinute={formatMatchMinute} />
      </section><div className="desk-right single-broadcast-right">
      <MatchDeskBothRatings homeName={homeName} awayName={awayName} ratings={deskRatings} />
      <MatchDeskTouchlineReview staffName={getClub(career).staff?.find(person => person.role === "Assistant Manager")?.name} analystName={getClub(career).staff?.find(person => person.role === "Data Analyst")?.name} events={displayed.events} clubId={career.clubId} opponentId={userIsHome ? away.id : home.id} isHome={userIsHome} minute={displayed.minute}
        substitutionCandidate={displayed.minute >= 55 && substitutionWindow.allowed && availableBench.length ? [...(deskRatings?.[userIsHome ? "home" : "away"] ?? [])].filter(p => p.position !== "GK" && availableStarting.some(s => s.id === p.id) && p.rating < 6.5).sort((a, b) => a.rating - b.rating)[0] : undefined}
        onReviewSubstitution={(id) => { setPlaying(false); setPlayerOffId(id); setMatchInfoPanel("touchline"); setMatchInfoOpen(true); requestAnimationFrame(() => document.getElementById("live-match-tab-touchline")?.scrollIntoView({ behavior: "smooth", block: "center" })); }}
        goalDifference={userIsHome ? displayed.homeGoals - displayed.awayGoals : displayed.awayGoals - displayed.homeGoals}
        plan={career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style)}
        pressing={career.pressingIntensity ?? 55} line={career.defensiveLine ?? 50} pending={segmentPending} disabled={matchFinished || breakStage !== null || stoppage !== null}
        onApply={(review) => applyDeskInstructions(review.changes)} />
      <section className="desk-card live-style-presets" aria-label="Change match tactics">
        <span className="desk-kicker">Touchline Controls</span><h3>Match Approach</h3>
        <p>Choose an approach to update your instructions for the next passage.</p>
        <div>{LIVE_TACTICAL_PRESETS.map(preset => <button type="button" key={preset.name}
          disabled={matchFinished || breakStage !== null || stoppage !== null}
          onClick={() => applyDeskInstructions(preset.changes)}><strong>{preset.name}</strong><small>{preset.description}</small></button>)}</div>
      </section>
      <MatchDeskSnapshot events={displayed.events} homeId={home.id} awayId={away.id} homeName={homeName} awayName={awayName} />
      <aside className={`live-match-sidebar ${matchInfoOpen ? "is-open" : ""}`} aria-label="More match information">
        <nav className="live-match-info-tabs" role="tablist" aria-label="Match information" onClick={() => setMatchInfoOpen(true)}>
          {([["tactics", "Tactics"], ["touchline", "Substitutions & Instructions"]] as const).map(([panel, label]) => <button type="button" role="tab" key={panel} id={`live-match-tab-${panel}`} aria-selected={matchInfoOpen && matchInfoPanel === panel} aria-controls={`live-match-panel-${panel}`} onClick={() => setMatchInfoPanel(panel)}>{label}</button>)}
        </nav>
        <button type="button" className="live-match-info-close" aria-label="Close match information" onClick={() => setMatchInfoOpen(false)}><X size={13} /></button>
        <div className="live-match-info-body">
          {matchInfoPanel === "ground" && <div id="live-match-panel-ground" role="tabpanel" aria-labelledby="live-match-tab-ground"><section className="live-match-venue-card"><div className="live-match-side-heading"><div><p className="eyebrow">GROUND &amp; CROWD</p><h3>Match overview</h3></div><Building2 size={15} /></div><div className="live-match-venue-details"><div><small>STADIUM</small><strong>{home.stadium.name}</strong></div><div><small>ATTENDANCE · EST.</small><strong>{matchdayGate.attendance.toLocaleString("en-GB")} <span>{Math.round(matchdayGate.attendance / Math.max(1, home.stadium.capacity) * 100)}%</span></strong></div><div><small>CAPACITY</small><strong>{home.stadium.capacity.toLocaleString("en-GB")}</strong></div><div><small>COMPETITION</small><strong>{isCupMatch ? fixture.competitionName : getCurrentLeague({ ...career, clubId: home.id }).name}</strong></div></div></section><div className="live-match-statstrip"><span><small>SHOTS</small><strong>{displayed.stats.home.shots} – {displayed.stats.away.shots}</strong></span><span><small>ON TARGET</small><strong>{displayed.stats.home.shotsOnTarget} – {displayed.stats.away.shotsOnTarget}</strong></span><span><small>POSSESSION</small><strong>{displayed.stats.home.possession}% – {displayed.stats.away.possession}%</strong></span><span><small>EXPECTED GOALS</small><strong>{displayed.stats.home.expectedGoals.toFixed(1)} – {displayed.stats.away.expectedGoals.toFixed(1)}</strong></span></div></div>}
          {matchInfoPanel === "tactics" && <div id="live-match-panel-tactics" role="tabpanel" aria-labelledby="live-match-tab-tactics"><section className="live-match-tactics"><div className="live-match-side-heading"><div><p className="eyebrow">TACTICS & INSTRUCTIONS</p><h3>{managerFormation} · {career.mentality}</h3></div><Activity size={15} /></div><div className="live-match-tactic-body"><div className="live-match-mini-pitch" aria-label={`${managerFormation} formation map`}>{managerShape.map((point, index) => <span key={`${point.x}-${point.y}-${index}`} style={{ left: `${point.x}%`, top: `${point.y}%`, backgroundColor: getClub(career).colors[0] }}>{index + 1}</span>)}</div><div className="live-match-tactic-summary">
  <strong className="live-match-style">{career.style} · {career.mentality}</strong>
  <span>Press {career.pressingIntensity ?? 50} · line {career.defensiveLine ?? 50}</span>
  <span>Tempo {career.passingTempo ?? 50} · width {career.attackingWidth ?? 50}</span>
  <span>With ball · {managerPhasePlan.onBall}</span>
  <span>Transition · {managerPhasePlan.transition}</span>
  <span>Without ball · {managerPhasePlan.offBall}</span>
  <details className="live-match-tactic-details">
    <summary>Shape &amp; readiness</summary>
    <div>
      <span>Team width {managerShapeMetrics.blockWidthMeters}m · Defence–midfield gap {managerShapeMetrics.defenceMidfieldGapMeters}m · Midfield–attack gap {managerShapeMetrics.midfieldForwardGapMeters}m</span>
      <span>Pressing line {managerShapeMetrics.pressingLineHeightMeters}m from own goal · tactical familiarity {managerShapeReadiness.tacticalFamiliarity}% · team fatigue {Math.round(managerShapeReadiness.teamFatigue)}%</span>
    </div>
  </details>
</div></div>
          <div className="live-match-live-instructions"><p className="eyebrow">ADJUST IN PLAY</p><div className="live-match-focus" role="group" aria-label="Attacking focus">{(["Left", "Middle", "Right"] as const).map((focus) => <button type="button" key={focus} aria-pressed={tacticDraft.attackingFocus === focus} disabled={matchFinished} onClick={() => setTacticDraft((draft) => ({ ...draft, attackingFocus: focus }))}>{focus}</button>)}</div>
            <div className="live-match-choice-grid"><label><span>Playing style</span><select aria-label="Live playing style" disabled={matchFinished} value={tacticDraft.style ?? "Possession"} onChange={(event) => chooseLiveStyle(event.target.value as FootballStyle)}><option>Possession</option><option>High press</option><option>Counter attack</option></select></label><label><span>Mentality</span><select aria-label="Live mentality" disabled={matchFinished} value={tacticDraft.mentality ?? "Balanced"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, mentality: event.target.value as LiveMatchTacticalChanges["mentality"] }))}><option>Attacking</option><option>Balanced</option><option>Cautious</option></select></label></div>
            <div className="live-match-phase-grid" aria-label="Live instructions by phase"><label><span>With ball</span><select aria-label="Live on-ball instruction" disabled={matchFinished} value={tacticDraft.tacticalPhasePlan?.onBall ?? "Patient build-up"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), onBall: event.target.value as TacticalPhasePlan["onBall"] } }))}><option>Patient build-up</option><option>Quick combinations</option><option>Direct play</option><option>Play through the press</option><option>Overload the flanks</option><option>Switch play early</option></select></label><label><span>In transition</span><select aria-label="Live transition instruction" disabled={matchFinished} value={tacticDraft.tacticalPhasePlan?.transition ?? "Regroup"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), transition: event.target.value as TacticalPhasePlan["transition"] } }))}><option>Counter-press</option><option>Counter-attack</option><option>Regroup</option><option>Hold shape</option><option>Release quickly</option><option>Secure possession</option></select></label><label><span>Without ball</span><select aria-label="Live off-ball instruction" disabled={matchFinished} value={tacticDraft.tacticalPhasePlan?.offBall ?? "Mid block"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), offBall: event.target.value as TacticalPhasePlan["offBall"] } }))}><option>High press</option><option>Mid block</option><option>Low block</option><option>Press on goal kicks</option><option>Force play wide</option><option>Protect the centre</option></select></label></div>
            <div className="live-match-live-sliders">{([ ["pressingIntensity", "Press"], ["defensiveLine", "Defensive line"], ["passingTempo", "Tempo"], ["attackingWidth", "Width"], ["defensiveCompactness", "Compactness"] ] as const).map(([field, label]) => <label key={field}><span>{label}<b>{tacticDraft[field] ?? (field === "defensiveCompactness" ? 55 : 50)}</b></span><input type="range" min="0" max="100" value={tacticDraft[field] ?? (field === "defensiveCompactness" ? 55 : 50)} disabled={matchFinished} onChange={(event) => setTacticDraft((draft) => ({ ...draft, [field]: Number(event.target.value) }))} /></label>)}</div><small className="live-match-control-hint">Compactness closes the gaps between lines. A higher line and press push the shape towards the ball; width controls your attacking spread.</small>
            <button type="button" className="button primary live-match-apply-tactics" disabled={matchFinished || !tacticDraftChanged} onClick={() => setCareer(applyLiveMatchTactics(career, tacticDraft))}>Apply touchline changes</button><small>{matchFinished ? "The match has finished." : false ? "Live instructions pause during a goal replay." : tacticDraftChanged ? "Changes are recorded now and shape the next passage." : "Choose an instruction to prepare your next change."}</small>
            {live.conditionalTacticState?.manualOverride && !matchFinished && <div className="live-match-control-card"><small>Manual phase instructions are overriding conditional rules.</small><button type="button" className="button button-secondary" onClick={() => { setPlaying(false); setCareer(resumeConditionalMatchTactics(career)); }}>Resume Conditional Tactics</button></div>}
          </div>

          <label className="live-match-control-card live-match-directive"><span>Second-half instruction</span><select aria-label="Second-half instruction" disabled={live.minute < 45 || matchFinished} value={live.plan.secondHalfDirective} onChange={(event) => setCareer(setManagedMatchDirective(career, event.target.value as MatchdayManagementPlan["secondHalfDirective"]))}><option>Balanced</option><option>Raise the press</option><option>Protect the lead</option><option>Overload the wings</option><option>Keep possession</option></select><small>{live.minute < 45 ? "Available at half-time. The pre-match plan remains in place." : matchFinished ? "The match has finished." : `Applied from ${formatMatchMinute(displayed.minute)}. Attacking edge ${directiveEffect.attack > 0 ? "+" : ""}${directiveEffect.attack.toFixed(1)} · defensive edge ${directiveEffect.defence > 0 ? "+" : ""}${directiveEffect.defence.toFixed(1)}.`}</small></label></section></div>}
          {matchInfoPanel === "table" && <div id="live-match-panel-table" role="tabpanel" aria-labelledby="live-match-tab-table"><section className="live-match-roundup"><div className="live-match-side-heading"><div><p className="eyebrow">{isCupMatch ? "AROUND THE CUP" : "GAME WEEK TABLE"}</p><h3>{isCupMatch ? `Cup Round ${fixture.competitionRound}` : `Game Week ${fixture.round}`}</h3></div><Activity size={15} /></div><div className="live-match-table-head"><strong>LIVE TABLE</strong><span>POS · PTS · GD</span></div><div className="live-match-mini-table">{compactTable.slice(0, 10).map((row, index) => <div className={row.clubId === career.clubId ? "is-user" : ""} key={row.clubId}><span>{index + 1}</span><strong>{getClub(career, row.clubId).name.replace(/ FC$| AFC$/i, "")}</strong><small>{row.points}</small><small>{row.goalsFor - row.goalsAgainst > 0 ? "+" : ""}{row.goalsFor - row.goalsAgainst}</small></div>)}</div><small className="live-match-table-note">{isCupMatch ? "League standings remain unchanged during the cup tie." : "Provisional standings include the live score."}</small></section><section className="live-match-other-fixtures" aria-label="Other fixtures in this match week" aria-live="polite"><div className="live-match-fixtures-heading"><strong>OTHER FIXTURES</strong><span>{matchdayScoreRows.filter((row) => !row.isCurrent).length} GAMES</span></div>{matchdayScoreRows.filter((row) => !row.isCurrent).length ? <ul>{matchdayScoreRows.filter((row) => !row.isCurrent).map((row) => <li key={row.id} data-status={row.status.startsWith("LIVE") ? "live" : row.status === "FULL TIME" ? "finished" : row.status === "HALF TIME" ? "interval" : "upcoming"}><span className="live-match-fixture-status">{row.status}</span><span className="live-match-fixture-team">{row.home.name.replace(/ FC$| AFC$/i, "")}</span><strong className="live-match-fixture-score">{row.hasScore ? `${row.homeGoals}–${row.awayGoals}` : "v"}</strong><span className="live-match-fixture-team is-away">{row.away.name.replace(/ FC$| AFC$/i, "")}</span></li>)}</ul> : <p className="live-match-fixtures-empty">No other fixtures are scheduled in this round.</p>}</section></div>}
          {matchInfoPanel === "players" && <div id="live-match-panel-players" role="tabpanel" aria-labelledby="live-match-tab-players"><section className="live-match-ratings"><div className="live-match-side-heading"><div><p className="eyebrow">PLAYER RATINGS</p><h3>On the pitch</h3></div><Star size={15} /></div><div className="live-match-rating-columns">{([{ club: home, players: liveRatings?.home ?? [] }, { club: away, players: liveRatings?.away ?? [] }] as const).map(({ club, players }) => <div key={club.id}><span>{club.name}</span>{[...players].sort((first, second) => second.rating - first.rating).slice(0, 4).map((player) => <div className="live-match-rating-row" key={player.id}><b>{player.rating.toFixed(1)}</b><span>{player.name}</span><small>{player.position}</small></div>)}</div>)}</div></section></div>}
          {matchInfoPanel === "commentary" && <div id="live-match-panel-commentary" role="tabpanel" aria-labelledby="live-match-tab-commentary"><section className="live-match-timeline"><div className="live-match-side-heading"><div><p className="eyebrow">MATCH EVENTS</p><h3>As it happens</h3></div><label className="live-feed-control"><span>FEED</span><select aria-label="Live match commentary display" value={feedMode} onChange={(event) => setFeedMode(event.target.value as typeof feedMode)}><option>Commentary</option><option>Highlights</option><option>Off</option></select></label></div>{feedMode !== "Off" && feedEvents.length ? <ol>{feedEvents.map((event) => {
          return <li key={event.id}><time>{formatMatchMinute(event.minute)}</time><span className={`live-event-mark event-${event.isPenalty ? "penalty" : event.type}`}>{event.isPenalty ? "PEN" : event.type === "goal" ? "G" : event.type === "save" ? "SV" : event.type === "yellow-card" ? "Y" : event.type === "red-card" ? "R" : event.type === "offside" ? "OS" : event.type === "advantage" ? "A" : event.type === "corner" ? "CK" : event.type === "throw-in" ? "TI" : event.type === "free-kick" ? "FK" : event.type === "goal-kick" ? "GK" : event.type === "foul" ? "F" : event.type === "substitution" ? "↔" : event.type === "injury" ? "!" : event.type === "half-time" ? "HT" : event.type === "full-time" ? "FT" : event.type === "pass" ? "P" : event.type === "carry" ? "C" : event.type === "shot" ? "S" : event.type === "shout" ? "!" : "T"}</span><div><strong>{event.description}</strong><small>{teamName(event.clubId)}</small></div></li>;
        })}</ol> : <div className="live-timeline-empty">{feedMode === "Off" ? "Commentary and highlights are hidden." : feedMode === "Highlights" ? "No match highlights yet." : "The opening whistle has gone. Match events will appear here."}</div>}</section></div>}
          {matchInfoPanel === "touchline" && <div role="tabpanel" aria-labelledby="live-match-tab-touchline"><div className="live-match-touchline" id="live-match-panel-touchline" role="tabpanel" aria-labelledby="live-match-tab-touchline"><div className="live-match-shouts"><span>TOUCHLINE SHOUTS</span><label className="live-match-shout-target"><span>SHOUT TO</span><select aria-label="Choose team or individual shout target" value={shoutTarget} onChange={(event) => setShoutTargetPlayerId(event.target.value)} disabled={matchFinished}><option value="team">Whole team</option>{options.starting.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position}</option>)}</select></label>{(["Encourage", "Praise", "Demand more", "Show frustration", "Anger", "Calm down"] as LiveMatchShout[]).map((shout) => <button type="button" key={shout} onClick={() => giveShout(shout)} disabled={matchFinished}>{shout}</button>)}</div><div className="live-match-lineup"><strong>On the pitch · {career.formation}</strong><svg viewBox="0 0 100 64" role="img" aria-label="Select an on-pitch player to substitute"><rect width="100" height="64" rx="3" fill="#205b42"/><g fill="none" stroke="#b6d4bc" strokeWidth=".55"><rect x="2" y="2" width="96" height="60"/><path d="M50 2v60 M2 15h15v34H2 M98 15H83v34h15"/><circle cx="50" cy="32" r="8"/></g>{matchFormationPoints(career.formation, true).slice(0, options.starting.length).map((point, i) => { const player = options.starting[i]; return <g key={player.id} onClick={() => { setPlaying(false); setPlayerOffId(player.id); }}><circle cx={point.x} cy={point.y * .64} r="3.2" fill={selectedOff === player.id ? "#efc65e" : "#152738"} stroke="#e5edf4" strokeWidth=".6"/><text x={point.x} y={point.y * .64 + 1} textAnchor="middle" fontSize="2.6" fill={selectedOff === player.id ? "#17212c" : "#e5edf4"}>{i + 1}</text></g>; })}</svg><div>{options.starting.map(player => <button type="button" key={player.id} aria-pressed={selectedOff === player.id} onClick={() => { setPlaying(false); setPlayerOffId(player.id); }}><small>{player.position}</small> {player.name}</button>)}</div></div><div className="live-match-sub-controls"><span>SUBSTITUTIONS · {plannedSubs.filter(s => !s.kind).length}/5 · {substitutionWindow.windowsRemaining} in-play windows left</span>{substitutionWindow.reason && <p role="status">{substitutionWindow.reason}</p>}<label>OFF<select aria-label="Player to substitute off" disabled={false} value={selectedOff} onChange={(event) => setPlayerOffId(event.target.value)}>{availableStarting.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position} · {player.overall} OVR</option>)}</select></label><label>ON<select aria-label="Player to bring on" disabled={false} value={selectedOn} onChange={(event) => setPlayerOnId(event.target.value)}>{availableBench.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position} · {player.overall} OVR</option>)}</select></label><button type="button" className="button button-secondary button-small" disabled={matchFinished || !substitutionWindow.allowed || !selectedOff || !selectedOn || !availableBench.length} onClick={() => { setPlaying(false); const next = makeLiveTacticalSubstitution(career, selectedOff, selectedOn); if (next !== career) setCareer(next); }}><RefreshCw size={13} /> Make substitution</button>{getLiveSubstitutionAllowance(career).protocol && getLiveSubstitutionAllowance(career).additionalAvailable && <button type="button" className="button button-secondary button-small" disabled={matchFinished || live.minute === 0 || !selectedOff || !selectedOn} onClick={() => { setPlaying(false); const next = makeAdditionalMatchSubstitution(career, selectedOff, selectedOn, "additional"); if (next !== career) setCareer(next); }}>Use Additional Substitute</button>}</div></div></div>}
        </div>
      </aside></div></div>
    <section className="live-match-below-scores" aria-label="Live scores for every game in this game week" aria-live="polite">
      <div className="matchday-score-strip-heading"><strong>THE CLUB · LIVE SCORES</strong><span>{isCupMatch ? fixture.competitionName : `GAME WEEK ${fixture.round}`} · {matchdayScoreRows.length} GAMES</span></div>
      {tickerMatchdayLiveWireEntries.length > 0 && <div className="single-score-wire" aria-label="Latest score updates">{tickerMatchdayLiveWireEntries.map(({ event, fixtureId, homeGoals, awayGoals }) => {
        const match = roundFixtures.find(item => item.id === fixtureId) ?? fixture;
        if (!match) return null;
        return <article key={`${fixtureId}-${event.id}`}><small>{formatMatchMinute(event.minute)} · {event.type.toUpperCase()}</small><strong>{getReadableClubLabel(career, match.homeClubId, getClub(career, match.homeClubId).name)} <b>{homeGoals}–{awayGoals}</b> {getReadableClubLabel(career, match.awayClubId, getClub(career, match.awayClubId).name)}</strong></article>;
      })}</div>}
      {matchdayScoreRows.length > 6 && <div className="score-page-controls"><button type="button" aria-label="Previous scores" disabled={scorePage === 0} onClick={() => setScorePage(p => Math.max(0, p - 1))}>‹</button><span>{scorePage + 1} / {Math.ceil(matchdayScoreRows.length / 6)}</span><button type="button" aria-label="Next scores" disabled={(scorePage + 1) * 6 >= matchdayScoreRows.length} onClick={() => setScorePage(p => p + 1)}>›</button></div>}
      <div className="matchday-score-strip">
        {[...matchdayScoreRows].sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent)).slice(scorePage * 6, scorePage * 6 + 6).map((row) => <div className={`matchday-score-card ${row.isCurrent ? "is-current" : ""}`} key={row.id} aria-label={`${row.status}: ${row.home.name} ${row.hasScore ? `${row.homeGoals} to ${row.awayGoals}` : "versus"} ${row.away.name}`}>
          <small>{row.status}</small>
          <div><span className="matchday-score-team" title={row.home.name}><ClubCrest club={row.home} size="small" /><span className="matchday-score-team-name">{row.home.name}</span></span><strong>{row.hasScore ? `${row.homeGoals}–${row.awayGoals}` : "v"}</strong><span className="matchday-score-team" title={row.away.name}><ClubCrest club={row.away} size="small" /><span className="matchday-score-team-name">{row.away.name}</span></span></div>
        </div>)}
      </div>
    </section>
    {stoppage && <div className="match-break-overlay" role="dialog" aria-modal="true" aria-labelledby="stoppage-title"><div className="match-break-card">
      <header className="match-break-heading"><div><p className="eyebrow">TOUCHLINE · TACTICS ROOM</p><h2 id="stoppage-title">{stoppage.type === "injury" ? "Injury · Adjust your team" : "Red card · Adjust your team"}</h2><p>{stoppage.description}</p></div></header>
      <section className="match-break-section"><h3>Adjust your tactics</h3><div className="match-break-form-grid">
        <label>Formation<select value={tacticDraft.formation ?? career.formation} onChange={e => setTacticDraft(d => ({ ...d, formation: e.target.value }))}>{FORMATION_OPTIONS.map(formation => <option key={formation}>{formation}</option>)}</select></label>
        <label>Mentality<select value={tacticDraft.mentality ?? career.mentality} onChange={e => setTacticDraft(d => ({...d, mentality:e.target.value as LiveMatchTacticalChanges["mentality"]}))}><option>Cautious</option><option>Balanced</option><option>Attacking</option></select></label>
        <label>Playing style<select value={tacticDraft.style ?? career.style} onChange={e => chooseLiveStyle(e.target.value as FootballStyle)}><option>Possession</option><option>High press</option><option>Counter attack</option></select></label>
        <label>Defensive line<input type="range" min="0" max="100" value={tacticDraft.defensiveLine ?? 50} onChange={e => setTacticDraft(d => ({...d, defensiveLine:Number(e.target.value)}))} /></label>
      </div></section>
      {!substitutionWindow.allowed && !getLiveSubstitutionAllowance(career).additionalAvailable && <p role="status">{substitutionWindow.reason} The team may need to continue with fewer players.</p>}
      {stoppage.type === "injury" && <section className="match-break-section"><h3>{stoppage.injuryKind === "head" ? "Suspected Concussion" : "Replace Injured Player"}</h3><label>Substitute<select value={replacementId} onChange={e => setReplacementId(e.target.value)}><option value="">Choose a substitute</option>{options.bench.filter(p => (p.position === "GK") === (options.starting.find(x => x.id === stoppage.playerId)?.position === "GK")).map(p => <option key={p.id} value={p.id}>{p.name} · {p.position}</option>)}</select></label>
        {stoppage.injuryKind === "head" && getLiveSubstitutionAllowance(career).protocol && <p>The permanent concussion replacement is available separately from normal substitutions.</p>}
      </section>}
      {getLiveSubstitutionAllowance(career).protocol && getLiveSubstitutionAllowance(career).additionalAvailable && <section className="match-break-section"><h3>Additional Substitution</h3><p>Your opponent used a concussion substitution. You may use one additional replacement.</p></section>}
      {stoppage.type === "red-card" && <section className="match-break-section"><h3>Optional tactical substitution</h3><div className="match-break-form-grid"><label>Player off<select value={stoppageOffId} onChange={e => { setStoppageOffId(e.target.value); setReplacementId(""); }}><option value="">Keep current players</option>{options.starting.map(p => <option key={p.id} value={p.id}>{p.name} · {p.position}</option>)}</select></label><label>Player on<select disabled={!stoppageOffId} value={replacementId} onChange={e => setReplacementId(e.target.value)}><option value="">Choose a substitute</option>{options.bench.filter(p => (p.position === "GK") === (options.starting.find(x => x.id === stoppageOffId)?.position === "GK")).map(p => <option key={p.id} value={p.id}>{p.name} · {p.position}</option>)}</select></label></div></section>}
      <footer className="match-break-actions"><span>{stoppage.type === "red-card" ? "Your team continues with ten players." : "Choose a replacement if the player cannot continue."}</span><button type="button" className="button button-primary" onClick={() => {
        let next = career;
        if (stoppage.type === "injury" && stoppage.playerId && replacementId) {
          next = stoppage.injuryKind === "head" && getLiveSubstitutionAllowance(next).protocol && getLiveSubstitutionAllowance(next).concussionAvailable
            ? makeAdditionalMatchSubstitution(next, stoppage.playerId, replacementId, "concussion")
            : getLiveSubstitutionAllowance(next).normalRemaining === 0 && getLiveSubstitutionAllowance(next).protocol && getLiveSubstitutionAllowance(next).additionalAvailable
              ? makeAdditionalMatchSubstitution(next, stoppage.playerId, replacementId, "additional")
              : replaceInjuredMatchPlayer(next, stoppage.playerId, replacementId);
          if (next === career) return;
        }
        if (stoppage.type === "red-card" && stoppageOffId && replacementId) {
          next = getLiveSubstitutionAllowance(next).normalRemaining === 0 && getLiveSubstitutionAllowance(next).additionalAvailable
            ? makeAdditionalMatchSubstitution(next, stoppageOffId, replacementId, "additional")
            : makeStoppageSubstitution(next, stoppageOffId, replacementId);
          if (next === career) return;
        }
        if (tacticDraftChanged) next = applyLiveMatchTactics(next, tacticDraft);
        setCareer(recordManagedMatchIncident(next, null)); setStoppage(null); setReplacementId(""); setStoppageOffId(""); setPlaying(true);
      }} disabled={stoppage.type === "injury" && !replacementId && options.bench.some(p => (p.position === "GK") === (options.starting.find(x => x.id === stoppage.playerId)?.position === "GK")) && (getLiveSubstitutionAllowance(career).normalRemaining > 0 || getLiveSubstitutionAllowance(career).protocol && (getLiveSubstitutionAllowance(career).additionalAvailable || stoppage.injuryKind === "head" && getLiveSubstitutionAllowance(career).concussionAvailable))}>Apply & resume</button></footer>
    </div></div>}
    {breakStage && <div className="match-break-overlay" role="dialog" aria-modal="true" aria-labelledby="match-break-title">
      {breakStage === "half-time-tactics" && <div className="match-break-card">
        <header className="match-break-heading"><div><p className="eyebrow">HALF-TIME · TACTICS ROOM</p><h2 id="match-break-title">Make your changes</h2><p>Review the shape, make substitutions and set the second-half plan.</p></div><div className="match-break-score"><span>HALF-TIME</span><strong>{displayed.homeGoals}–{displayed.awayGoals}</strong><small>{homeName} · {awayName}</small></div></header>
        <section className="match-break-tactics-grid">
          <article className="match-break-section"><div className="match-break-section-heading"><div><p className="eyebrow">TEAM APPROACH</p><h3>Shape and instructions</h3></div></div>
            <div className="match-break-form-grid"><label>Formation<select value={career.formation} onChange={(event) => setCareer({ ...career, formation: event.target.value, tacticalPositionAssignments: undefined })}>{FORMATION_OPTIONS.map((formation) => <option key={formation}>{formation}</option>)}</select></label><label>Playing style<select value={tacticDraft.style ?? "Possession"} onChange={(event) => chooseLiveStyle(event.target.value as FootballStyle)}><option>Possession</option><option>High press</option><option>Counter attack</option></select></label><label>Mentality<select value={tacticDraft.mentality ?? "Balanced"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, mentality: event.target.value as LiveMatchTacticalChanges["mentality"] }))}><option>Cautious</option><option>Balanced</option><option>Attacking</option></select></label><label>Second-half plan<select value={live.plan.secondHalfDirective} onChange={(event) => setCareer(setManagedMatchDirective(career, event.target.value as MatchdayManagementPlan["secondHalfDirective"]))}><option>Balanced</option><option>Raise the press</option><option>Protect the lead</option><option>Overload the wings</option><option>Keep possession</option></select></label></div>
            <div className="match-break-phase-grid"><label>With the ball<select value={tacticDraft.tacticalPhasePlan?.onBall ?? "Patient build-up"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), onBall: event.target.value as TacticalPhasePlan["onBall"] } }))}><option>Patient build-up</option><option>Quick combinations</option><option>Direct play</option><option>Play through the press</option><option>Overload the flanks</option><option>Switch play early</option></select></label><label>In transition<select value={tacticDraft.tacticalPhasePlan?.transition ?? "Regroup"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), transition: event.target.value as TacticalPhasePlan["transition"] } }))}><option>Counter-press</option><option>Counter-attack</option><option>Regroup</option><option>Hold shape</option><option>Release quickly</option><option>Secure possession</option></select></label><label>Without the ball<select value={tacticDraft.tacticalPhasePlan?.offBall ?? "Mid block"} onChange={(event) => setTacticDraft((draft) => ({ ...draft, tacticalPhasePlan: { ...normalizeTacticalPhasePlan(draft.tacticalPhasePlan), offBall: event.target.value as TacticalPhasePlan["offBall"] } }))}><option>High press</option><option>Mid block</option><option>Low block</option><option>Press on goal kicks</option><option>Force play wide</option><option>Protect the centre</option></select></label></div>
            <div className="match-break-sliders">{([ ["pressingIntensity", "Pressing intensity"], ["defensiveLine", "Defensive line"], ["passingTempo", "Passing tempo"], ["attackingWidth", "Attacking width"], ["defensiveCompactness", "Defensive compactness"] ] as const).map(([field, label]) => <label key={field}><span>{label}<b>{tacticDraft[field] ?? (field === "defensiveCompactness" ? 55 : 50)}</b></span><input type="range" min="0" max="100" value={tacticDraft[field] ?? (field === "defensiveCompactness" ? 55 : 50)} onChange={(event) => setTacticDraft((draft) => ({ ...draft, [field]: Number(event.target.value) }))} /></label>)}</div>
            {tacticDraftChanged && <button type="button" className="button button-secondary" onClick={() => setCareer(applyLiveMatchTactics(career, tacticDraft))}>Apply tactical changes</button>}
          </article>
          <article className="match-break-section"><div className="match-break-section-heading"><div><p className="eyebrow">SUBSTITUTIONS · {plannedSubs.filter(s => !s.kind).length}/5</p><h3>Change the team</h3></div><span>{nextSubstitutionMinute ? `${nextSubstitutionMinute}′ window` : "No window remains"}</span></div><p>Choose a like-for-like replacement. A half-time change takes effect before play restarts.</p><div className="match-break-sub-grid"><label>Player off<select value={selectedOff} onChange={(event) => setPlayerOffId(event.target.value)}>{availableStarting.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position} · {player.overall}</option>)}</select></label><label>Player on<select value={selectedOn} onChange={(event) => setPlayerOnId(event.target.value)}>{availableBench.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position} · {player.overall}</option>)}</select></label><button className="button button-secondary" type="button" onClick={addSubstitution} disabled={!nextSubstitutionMinute || !selectedOff || !selectedOn || plannedSubs.filter(s => !s.kind).length >= 5 || !availableBench.length}><RefreshCw size={14} /> Queue change</button></div></article>
        </section>
        <footer className="match-break-actions"><span>{tacticDraftChanged ? "Unapplied tactical changes will be applied before the second half." : "Your changes will shape the next passage of play."}</span><button type="button" className="button button-primary" onClick={() => { if (tacticDraftChanged) setCareer(applyLiveMatchTactics(career, tacticDraft)); setBreakStage("half-time-talk"); }}>Continue to team talk <ChevronRight size={16} /></button></footer>
      </div>}
      {breakStage === "half-time-talk" && <div className="match-break-card match-break-talk-card"><header className="match-break-heading"><div><p className="eyebrow">HALF-TIME · DRESSING ROOM</p><h2 id="match-break-title">Speak to the team</h2><p>Choose what the players need to hear before they return to the pitch.</p></div><div className="match-break-score"><span>SECOND HALF</span><strong>{displayed.homeGoals}–{displayed.awayGoals}</strong><small>{homeName} · {awayName}</small></div></header>{talkSnapshot ? <TeamTalkReaction career={talkSnapshot} phase="half-time" selected={halfTimeTalkDraft} score={{ for: userIsHome ? displayed.homeGoals : displayed.awayGoals, against: userIsHome ? displayed.awayGoals : displayed.homeGoals }} delivered /> : <TeamTalkOptions career={career} phase="half-time" score={{ for: userIsHome ? displayed.homeGoals : displayed.awayGoals, against: userIsHome ? displayed.awayGoals : displayed.homeGoals }} selected={halfTimeTalkDraft} onSelect={setHalfTimeTalkDraft} />}<footer className="match-break-actions"><span>The message affects morale and how the team responds to your instructions.</span><button type="button" className="button button-primary" onClick={() => { if (!talkSnapshot) { setTalkSnapshot(career); setCareer(setManagedMatchTeamTalk(career, halfTimeTalkDraft)); return; } completedBreaks.current.add(45); segmentPlayback.current = { minute: 45, elapsed: LIVE_MATCH_SEQUENCE_SECONDS }; setTalkSnapshot(null); setBreakStage(null); setKickoffRequired(true); setPlaying(false); }}>{talkSnapshot ? "Continue to second half" : "Deliver team talk"} <Play size={15} fill="currentColor" /></button></footer></div>}
      {breakStage === "post-match" && <div className="match-break-card match-break-talk-card"><header className="match-break-heading"><div><p className="eyebrow">FULL-TIME · DRESSING ROOM</p><h2 id="match-break-title">Your words after the match</h2><p>Address the squad while the result is still fresh.</p></div><div className="match-break-score"><span>FULL-TIME</span><strong>{displayed.homeGoals}–{displayed.awayGoals}</strong><small>{homeName} · {awayName}</small></div></header>{talkSnapshot ? <TeamTalkReaction career={talkSnapshot} phase="post-match" selected={postMatchTalkDraft} score={{ for: userIsHome ? displayed.homeGoals : displayed.awayGoals, against: userIsHome ? displayed.awayGoals : displayed.homeGoals }} delivered /> : <TeamTalkOptions career={career} phase="post-match" score={{ for: userIsHome ? displayed.homeGoals : displayed.awayGoals, against: userIsHome ? displayed.awayGoals : displayed.homeGoals }} selected={postMatchTalkDraft} onSelect={setPostMatchTalkDraft} />}<footer className="match-break-actions"><span>Your message will influence squad morale and your relationship with the players.</span><button type="button" className="button button-primary" onClick={() => { if (!talkSnapshot) { setTalkSnapshot(career); setCareer(setManagedMatchPostTalk(career, postMatchTalkDraft)); return; } setTalkSnapshot(null); setBreakStage(null); }}>{talkSnapshot ? "Continue" : "Give post-match talk"} <Check size={15} /></button></footer></div>}
    </div>}
  </section></div>;
}

function MatchReportDialog({ career, fixture, onClose }: { career: Career; fixture: Fixture; onClose: () => void }) {
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  const home = getClub(career, fixture.homeClubId);
  const away = getClub(career, fixture.awayClubId);
  const league = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((entry) => entry.id === fixture.leagueId);
  const stats = fixture.stats;
  const events = fixture.events ?? [];
  const selectedEvent = events.find((event) => event.id === selectedEventId) ?? events.find((event) => event.type === "goal") ?? events[0] ?? null;
  const homePositions = matchFormationPoints(career.formation, true);
  const awayPositions = matchFormationPoints("4-4-2", false);
  const homeScore = fixture.homeGoals ?? 0;
  const awayScore = fixture.awayGoals ?? 0;
  const statRows: { label: string; home: string; away: string; homeWidth: number; awayWidth: number }[] = stats ? [
    { label: "Expected goals", home: stats.home.expectedGoals.toFixed(1), away: stats.away.expectedGoals.toFixed(1), homeWidth: Math.min(100, stats.home.expectedGoals * 32), awayWidth: Math.min(100, stats.away.expectedGoals * 32) },
    { label: "Possession", home: `${stats.home.possession}%`, away: `${stats.away.possession}%`, homeWidth: stats.home.possession, awayWidth: stats.away.possession },
    { label: "Shots on target", home: String(stats.home.shotsOnTarget), away: String(stats.away.shotsOnTarget), homeWidth: stats.home.shots ? stats.home.shotsOnTarget / stats.home.shots * 100 : 0, awayWidth: stats.away.shots ? stats.away.shotsOnTarget / stats.away.shots * 100 : 0 },
    { label: "Total shots", home: String(stats.home.shots), away: String(stats.away.shots), homeWidth: Math.min(100, stats.home.shots * 6), awayWidth: Math.min(100, stats.away.shots * 6) },
    { label: "Corners", home: String(stats.home.corners), away: String(stats.away.corners), homeWidth: Math.min(100, stats.home.corners * 10), awayWidth: Math.min(100, stats.away.corners * 10) },
  ] : [];
  const eventClub = (event: MatchEvent) => event.clubId ? getClub(career, event.clubId) : null;

  return <div className="modal-backdrop match-report-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card match-report-dialog" role="dialog" aria-modal="true" aria-labelledby="match-report-title"><button className="modal-close" type="button" aria-label="Close match report" onClick={onClose}><X size={18} /></button>
    <div className="match-report-kicker"><span>THE CLUB · MATCH CENTRE</span><span>{fixture.competition === "continental-cup" ? `${fixture.competitionName} · ${getContinentalStageName(fixture.competitionName, fixture.competitionRound ?? 1)}` : fixture.competition === "national-cup" ? `${fixture.competitionName} · ROUND ${fixture.competitionRound}` : `${league?.name ?? "LEAGUE MATCH"} · ROUND ${fixture.round}`}</span></div>
    <div className="match-report-scoreboard"><div className="match-report-side"><ClubCrest club={home} size="large" /><strong>{home.name}</strong><small>HOME</small></div><div className="match-report-result"><span>{(fixture.competition === "national-cup" || fixture.competition === "continental-cup") && fixture.homePenalties !== undefined ? `FULL TIME · PENS ${fixture.homePenalties}–${fixture.awayPenalties}` : "FULL TIME"}</span><h2 id="match-report-title">{homeScore}<i>–</i>{awayScore}</h2><time>{pageDate(fixture.date)}</time></div><div className="match-report-side"><ClubCrest club={away} size="large" /><strong>{away.name}</strong><small>AWAY</small></div></div>
    <section className="match-report-pitch-panel" aria-label="Match event pitch map"><div className="match-report-section-head"><div><p className="eyebrow">TACTICAL VIEW · {career.formation}</p><h3>{selectedEvent ? `${formatMatchMinute(selectedEvent.minute)} · ${selectedEvent.type.replace("-", " ")}` : "Match map"}</h3></div><span>{selectedEvent ? selectedEvent.description : "No event selected"}</span></div><svg className="match-report-pitch" viewBox="0 0 100 64" role="img" aria-label={`Football pitch showing ${selectedEvent?.description ?? "the formations"}`}>
      <defs><pattern id="match-pitch-stripes" width="20" height="64" patternUnits="userSpaceOnUse"><rect width="10" height="64" fill="#8cae68" opacity=".28" /></pattern><filter id="match-event-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="1.3" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <rect x="0" y="0" width="100" height="64" rx="2" fill="#346b45" /><rect x="0" y="0" width="100" height="64" rx="2" fill="url(#match-pitch-stripes)" />
      <g className="match-pitch-lines" fill="none" stroke="#e4efdc" strokeOpacity=".83" strokeWidth=".48"><rect x="1.5" y="1.5" width="97" height="61" rx="1" /><path d="M50 1.5v61" /><circle cx="50" cy="32" r="8.7" /><circle cx="50" cy="32" r=".55" fill="#e4efdc" /><rect x="1.5" y="13" width="15.7" height="38" /><rect x="1.5" y="23.4" width="5.2" height="17.2" /><path d="M17.2 27.5a5 5 0 0 1 0 9" /><rect x="82.8" y="13" width="15.7" height="38" /><rect x="93.3" y="23.4" width="5.2" height="17.2" /><path d="M82.8 27.5a5 5 0 0 0 0 9" /><circle cx="11" cy="32" r=".55" fill="#e4efdc" /><circle cx="89" cy="32" r=".55" fill="#e4efdc" /></g>
      <g className="match-pitch-players" aria-hidden="true">{homePositions.map((point, index) => <circle key={`home-${index}`} cx={point.x} cy={point.y} r="1.25" className="match-pitch-player match-pitch-player-home" />)}{awayPositions.map((point, index) => <circle key={`away-${index}`} cx={point.x} cy={point.y} r="1.25" className="match-pitch-player match-pitch-player-away" />)}</g>
      {events.filter((event) => typeof event.x === "number" && typeof event.y === "number").map((event) => <circle key={event.id} cx={event.x} cy={(event.y ?? 50) * .64} r={event.id === selectedEvent?.id ? "1.8" : "1.05"} className={`match-pitch-event ${event.type === "goal" ? "match-pitch-event-goal" : event.type === "yellow-card" ? "match-pitch-event-card" : event.type === "red-card" ? "match-pitch-event-dismissal" : event.type === "injury" ? "match-pitch-event-injury" : "match-pitch-event-change"} ${event.id === selectedEvent?.id ? "is-selected" : ""}`} />)}
        {selectedEvent && <g className="match-pitch-active-event" filter="url(#match-event-glow)"><circle cx={selectedEvent.x ?? 50} cy={(selectedEvent.y ?? 50) * .64} r="3.1" /><text x={selectedEvent.x ?? 50} y={(selectedEvent.y ?? 50) * .64 + .8} textAnchor="middle">{selectedEvent.isPenalty ? "P" : selectedEvent.type === "goal" ? "G" : selectedEvent.type === "yellow-card" ? "Y" : selectedEvent.type === "red-card" ? "R" : selectedEvent.type === "offside" ? "OS" : selectedEvent.type === "advantage" ? "A" : selectedEvent.type === "corner" ? "CK" : selectedEvent.type === "throw-in" ? "TI" : selectedEvent.type === "free-kick" ? "FK" : selectedEvent.type === "goal-kick" ? "GK" : selectedEvent.type === "foul" ? "F" : selectedEvent.type === "substitution" ? "↔" : selectedEvent.type === "tactical-change" ? "T" : "•"}</text></g>}
    </svg><div className="match-pitch-legend"><span><i className="match-pitch-home-swatch" />{home.name}</span><span><i className="match-pitch-away-swatch" />{away.name}</span><span><i className="match-pitch-event-swatch" />Selected moment</span></div></section>
    <div className="match-report-columns"><section className="match-report-timeline"><div className="match-report-section-head"><div><p className="eyebrow">THE STORY OF THE GAME</p><h3>Key moments</h3></div><span>{events.filter((event) => event.type === "goal").length} goals</span></div>{events.length ? <ol>{events.map((event) => { const team = eventClub(event); return <li key={event.id} className={`match-event event-${event.isPenalty ? "penalty" : event.type}`}><button type="button" className="match-event-button" aria-pressed={selectedEvent?.id === event.id} onClick={() => setSelectedEventId(event.id)}><time>{formatMatchMinute(event.minute)}</time><span className="match-event-marker">{event.isPenalty ? "PEN" : event.type === "goal" ? "●" : event.type === "yellow-card" ? "▰" : event.type === "red-card" ? "R" : event.type === "advantage" ? "A" : event.type === "corner" ? "CK" : event.type === "throw-in" ? "TI" : event.type === "free-kick" ? "FK" : event.type === "goal-kick" ? "GK" : event.type === "foul" ? "F" : event.type === "substitution" ? "↔" : event.type === "tactical-change" ? "T" : event.type === "injury" ? "!" : event.type === "half-time" ? "Ⅱ" : "FT"}</span><span className="match-event-detail"><strong>{event.description}</strong>{team && <small><ClubCrest club={team} size="small" />{team.name}{event.assistPlayerName ? ` · Assist: ${event.assistPlayerName}` : ""}</small>}</span></button></li>; })}</ol> : <div className="match-report-legacy"><Newspaper size={18} /><span>Detailed match events were not stored for this older result. New results include a full timeline and match statistics.</span></div>}</section>
      <section className="match-report-statistics"><div className="match-report-section-head"><div><p className="eyebrow">MATCH DATA</p><h3>By the numbers</h3></div><BarChart3 size={17} /></div>{statRows.length ? <><div className="match-stat-team-head"><span>{home.name}</span><span>HOME</span><span>AWAY</span><span>{away.name}</span></div>{statRows.map((row) => <div className="match-stat-row" key={row.label}><strong>{row.home}</strong><div><span>{row.label}</span><div className="match-stat-bars"><i style={{ width: `${row.homeWidth}%` }} /><i style={{ width: `${row.awayWidth}%` }} /></div></div><strong>{row.away}</strong></div>)}<div className="match-report-key"><span><i /> {home.name}</span><span><i /> {away.name}</span></div></> : <div className="match-report-legacy">This save predates detailed match statistics.</div>}</section></div>
    <div className="match-report-footer"><span><ClubCrest club={home} size="small" /> {home.city} <i>·</i> {away.city}</span><button className="button button-secondary" type="button" onClick={onClose}>Back to match centre</button></div>
  </section></div>;
}

function ClubArchivePage({ career, setCareer, clubId, onPlayerProfile, onClubProfile, onBackToDirectory }: { career: Career; setCareer: (career: Career) => void; clubId: string; onPlayerProfile: (playerId: string) => void; onClubProfile: (clubId: string) => void; onBackToDirectory?: () => void }) {
  const archive = getClubArchive(career, clubId);
  const club = archive.club;
  const isCareerClub = career.clubs.some((item) => item.id === club.id);
  const [selectedSeason, setSelectedSeason] = useState(archive.seasons[0]?.season ?? career.season);
  const availableSeason = archive.seasons.some((record) => record.season === selectedSeason) ? selectedSeason : archive.seasons[0]?.season;
  const documentary = availableSeason === undefined ? null : getClubSeasonDocumentary(career, availableSeason, club.id);
  const recordSeasonLabel = (season: number) => `${2026 + season - 1}/${String(2027 + season - 1).slice(-2)}`;
  const seasonBest = [...archive.seasons].sort((first, second) => first.position - second.position || second.season - first.season)[0];
  const recentTransfers = archive.transfers.slice(0, 8);
  const decoratedPlayers = [...archive.honours.reduce((totals, honour) => {
    const current = totals.get(honour.playerId) ?? { playerId: honour.playerId, playerName: honour.playerName, awards: 0, goals: 0 };
    current.awards += 1;
    current.goals = Math.max(current.goals, honour.goals);
    totals.set(honour.playerId, current);
    return totals;
  }, new Map<string, { playerId: string; playerName: string; awards: number; goals: number }>()).values()]
    .sort((first, second) => second.awards - first.awards || second.goals - first.goals || first.playerName.localeCompare(second.playerName)).slice(0, 5);
  const clubLegends = archive.hallOfFame.filter(entry => entry.type === "Player").map(entry => ({
    playerId: entry.personId, playerName: entry.name,
    appearances: entry.appearances ?? 0,
  }));
  const academyLegends = archive.academyGraduates.filter(player => player.legend).slice(0, 8);
  const allTimeTopScorer = archive.goalLeaders[0];
  const [archiveView, setArchiveView] = useState<"story" | "season" | "records" | "honours" | "chronicle">("story");
  const [tributePlayer, setTributePlayer] = useState("");
  const [tributeOpponent, setTributeOpponent] = useState("");
  const [tributeStand, setTributeStand] = useState<"north" | "south" | "east" | "west">("north");
  const [tributeNotice, setTributeNotice] = useState("");
  const tributeCandidates = career.players.flatMap(player => {
    const spells = (player.clubHistory ?? []).filter(spell => spell.clubId === club.id && spell.squadLevel === "First team");
    const appearances = spells.reduce((sum, spell) => sum + spell.appearances, 0);
    const seasons = new Set(spells.filter(spell => spell.appearances > 0).flatMap(spell => Array.from({ length: Math.max(0, (spell.toSeason ?? career.season) - spell.fromSeason + 1) }, (_, i) => spell.fromSeason + i))).size;
    return appearances >= 100 || seasons >= 5 ? [{ player, appearances }] : [];
  }).sort((a, b) => b.appearances - a.appearances);
  const giveTribute = (kind: Parameters<typeof awardClubTribute>[2]) => {
    const next = awardClubTribute(career, tributePlayer, kind, tributeOpponent, tributeStand);
    if (next === career) { setTributeNotice("Unable to arrange this tribute. Check eligibility, budget and fixture availability."); return; }
    setCareer(next); setTributeNotice(`${kind} arranged and recorded in the club archive.`);
  };
  return <div className="club-archive-page" data-archive-view={archiveView}>
    <nav className="archive-workspace-tabs" aria-label="Club archive sections">{([ ["story", "Club story"], ["season", "Season film"], ["records", "Records"], ["honours", "Honours & transfers"], ["chronicle", "Chronicle"] ] as const).map(([id, label]) => <button key={id} type="button" className={archiveView === id ? "active" : ""} aria-pressed={archiveView === id} onClick={() => setArchiveView(id)}>{label}</button>)}</nav>
    <SectionHeading kicker="HISTORY · RECORDS · HONOURS" title={`${club.name} archive`} detail={`${club.city}, ${club.country} · founded ${club.foundedYear ?? "—"}. ${isCareerClub ? "A living record of seasons, players, honours and transfer business in this career." : "A read-only archive of this club's generated history, honours and player records."}`} action={onBackToDirectory ? <button type="button" className="button button-secondary button-small" onClick={onBackToDirectory}><Globe size={14} /> Back to world directory</button> : <span className="clubhouse-city"><Archive size={16} /> SAVED CAREER RECORDS</span>} />
    {archiveView === "honours" && <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">ACADEMY LEGACY</p><h2>Homegrown legends</h2></div><Trophy size={18} /></div>
      {academyLegends.length ? academyLegends.map(player => <div className="network-row" key={player.playerId}><button className="player-profile-link" onClick={() => onPlayerProfile(player.playerId)}>{player.playerName}</button><span>{player.appearances} apps · {player.goals} goals</span></div>) : <p className="archive-data-note">Academy graduates with a substantial first-team career will appear here.</p>}
    </section>}
    {archiveView === "honours" && <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">PERMANENT INDUCTIONS</p><h2>Club Hall of Fame</h2></div><Trophy size={18} /></div>
      {archive.hallOfFame.length ? archive.hallOfFame.map(entry => <article className="archive-record-list" key={`${entry.type}-${entry.personId}`}><div className="network-row"><strong>{entry.name}</strong><span>{entry.type} · inducted {recordSeasonLabel(entry.inductedSeason)}</span></div><ul>{entry.achievements.map((item, index) => <li key={index}>{item.kind} · {item.detail} · {recordSeasonLabel(item.season)}</li>)}</ul></article>) : <p className="archive-data-note">Players and managers earn induction through service, trophies, promotions and recorded derby contributions. Inductions are retained permanently.</p>}
    </section>}
    {archiveView === "honours" && <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">CLUB RECOGNITION</p><h2>Tributes & testimonials</h2></div><Trophy size={18} /></div>
      {club.id === career.clubId && !career.unemployed && !career.ownershipCareer && <div className="archive-tribute-controls">
        <label>Player<select value={tributePlayer} onChange={event => setTributePlayer(event.target.value)}><option value="">Select a player</option>{tributeCandidates.map(({ player, appearances }) => <option key={player.id} value={player.id}>{player.name} · {appearances} appearances{player.retired ? " · Retired" : ""}</option>)}</select></label>
        <label>Testimonial opponent<select value={tributeOpponent} onChange={event => setTributeOpponent(event.target.value)}><option value="">Select a club</option>{career.clubs.filter(item => item.id !== club.id && item.country === club.country).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Stand to rename<select value={tributeStand} onChange={event => setTributeStand(event.target.value as typeof tributeStand)}>{(["north", "south", "east", "west"] as const).map(side => <option key={side} value={side}>{side}</option>)}</select></label>
        <div className="inbox-choice-actions">{(["Retirement ceremony", "Commemorative shirt", "Supporter tribute", "Testimonial match", "Stand naming"] as const).map(kind => <button key={kind} type="button" className="button button-secondary" disabled={!tributePlayer} onClick={() => giveTribute(kind)}>{kind}</button>)}</div>
        {tributeNotice && <p role="status">{tributeNotice}</p>}
      </div>}
      {archive.tributes.map(item => <div className="network-row" key={item.id}><strong>{item.playerName}</strong><span>{item.kind} · {item.date}</span></div>)}
    </section>}
    {archiveView === "honours" && <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">LIFE AFTER PLAYING</p><h2>Former players</h2></div><Users size={18} /></div>
      {archive.formerPlayerCareers.length ? archive.formerPlayerCareers.map(record => <div className="network-row" key={record.playerId}><button className="player-profile-link" onClick={() => onPlayerProfile(record.playerId)}>{record.name}</button><span>{record.path} · {record.status} · season {record.retiredSeason}</span></div>) : <p className="archive-data-note">Retiring players' future careers will appear here.</p>}
    </section>}
    {archiveView === "story" && <section className="panel club-archive-identity"><ClubCrest club={club} size="large" /><div><p className="eyebrow">THE STORY SO FAR</p><h2>{club.name} <span>{club.nickname}</span></h2><p>{club.bio}</p></div><div className="archive-identity-tag"><small>CLUB COLOURS</small><span><i style={{ background: club.colors[0] }} /><i style={{ background: club.colors[1] }} /></span></div></section>}
    {archiveView === "story" && <section className="archive-highlights">
      <article><p className="eyebrow">TROPHY CABINET</p><h2>{archive.leagueTitlesLogged + archive.cupTitlesLogged} honours</h2><p>{archive.leagueTitlesLogged} league titles · {archive.cupTitlesLogged} cup wins</p><button className="button button-secondary" onClick={() => setArchiveView("honours")}>Explore honours</button></article>
      <article><p className="eyebrow">RECORD SCORER</p><h2>{allTimeTopScorer?.playerName ?? "No record yet"}</h2><p>{allTimeTopScorer ? allTimeTopScorer.goals + " goals for the club" : "Scoring records grow as players appear."}</p>{allTimeTopScorer && <button className="button button-secondary" onClick={() => onPlayerProfile(allTimeTopScorer.playerId)}>View player</button>}</article>
      <article><p className="eyebrow">BEST LEAGUE FINISH</p><h2>{seasonBest ? getPos(seasonBest.position) : "—"}</h2><p>{seasonBest ? recordSeasonLabel(seasonBest.season) + " season" : "No completed seasons"}</p><button className="button button-secondary" onClick={() => setArchiveView("season")}>Season history</button></article>
    </section>}
    {(archiveView === "story" || archiveView === "records") && <div className="archive-stat-grid"><Metric icon={CalendarDays} label="Seasons on record" value={String(archive.seasons.length)} foot="Includes 30 pre-career league seasons" /><Metric icon={Trophy} label="League titles logged" value={String(archive.leagueTitlesLogged)} foot="Historical and played first-place finishes" accent /><Metric icon={Users} label="Appearances on record" value={archive.trackedAppearances.toLocaleString("en-GB")} foot="Historical career totals and this save" /><Metric icon={Activity} label="Goals on record" value={archive.trackedGoals.toLocaleString("en-GB")} foot={seasonBest ? `Best finish · ${getPos(seasonBest.position)} in ${recordSeasonLabel(seasonBest.season)}` : "Scoring history grows as matches are played"} /></div>}
    {archiveView === "season" && <ArchiveSeasonComparison seasons={archive.seasons} selected={availableSeason} />}
    {archiveView === "season" && <section className="panel archive-documentary"><div className="archive-documentary-heading"><div><p className="eyebrow">THE SEASON FILM · {documentary?.yearLabel ?? "ARCHIVE"}</p><h2>{documentary?.headline ?? "Season documentary"}</h2></div>{archive.seasons.length > 0 && <label>SELECT SEASON<select aria-label="Select season documentary" className="compact-select" value={availableSeason ?? ""} onChange={(event) => setSelectedSeason(Number(event.target.value))}>{archive.seasons.map((record) => <option key={record.season} value={record.season}>{recordSeasonLabel(record.season)} · {record.leagueName ?? "League"}</option>)}</select></label>}</div>{documentary ? <><p className="archive-documentary-summary">{documentary.summary}</p><div className="archive-documentary-scoreline"><div><small>LEAGUE FINISH</small><strong>{getPos(documentary.position)}</strong><span>{documentary.points} points · {documentary.leagueName}</span></div><div><small>SEASON RECORD</small><strong>{documentary.record.wins ?? "—"}–{documentary.record.draws ?? "—"}–{documentary.record.losses ?? "—"}</strong><span>Won · drawn · lost</span></div><div><small>GOALS</small><strong>{documentary.record.goalsFor ?? "—"} <i>—</i> {documentary.record.goalsAgainst ?? "—"}</strong><span>For · against · GD {documentary.record.goalDifference === null ? "—" : documentary.record.goalDifference > 0 ? `+${documentary.record.goalDifference}` : documentary.record.goalDifference}</span></div></div><div className="archive-documentary-columns"><div><div className="archive-documentary-subhead"><p className="eyebrow">MOMENTS FROM THE RECORD</p><span>{documentary.matchesRecorded} {documentary.season <= 0 ? "results retained" : "match reports"}</span></div>{documentary.highlights.length ? <div className="archive-documentary-highlights">{documentary.highlights.map((highlight, index) => <article key={`${highlight.kind}-${highlight.headline}-${index}`}><span className={`archive-documentary-mark mark-${highlight.kind}`}>{highlight.kind === "result" ? <Flag size={14} /> : highlight.kind === "honour" ? <Trophy size={14} /> : highlight.kind === "transfer" ? <RefreshCw size={14} /> : <Star size={14} />}</span><div><strong>{highlight.headline}</strong><p>{highlight.detail}</p>{highlight.playerId && <button type="button" className="text-button" onClick={() => onPlayerProfile(highlight.playerId!)}>Open player dossier <ChevronRight size={12} /></button>}{highlight.clubId && <button type="button" className="text-button" onClick={() => onClubProfile(highlight.clubId!)}>Open club profile <ChevronRight size={12} /></button>}</div></article>)}</div> : <div className="archive-empty"><Archive size={17} /><span>No match moments or major events were retained for this season. The league finish above comes from the saved season ledger.</span></div>}</div><aside className="archive-documentary-scorers"><div className="archive-documentary-subhead"><p className="eyebrow">{documentary.season <= 0 ? "PRE-CAREER PLAYER DATA" : "SEASON PLAYER RECORDS"}</p><span>{documentary.leadingScorers.length} players</span></div>{documentary.leadingScorers.length ? documentary.leadingScorers.map((scorer) => <button type="button" key={scorer.playerId} onClick={() => onPlayerProfile(scorer.playerId)}><PlayerPortrait id={scorer.playerId} name={scorer.playerName} age={career.players.find((player) => player.id === scorer.playerId)?.age ?? 24} size="tiny" /><span><strong>{scorer.playerName}</strong><small>{documentary.season <= 0 ? `${scorer.position ?? "PLAYER"} · ${scorer.appearances ?? 0} apps · ${scorer.assists ?? 0} assists` : "Goals in saved reports"}</small></span><b>{scorer.goals}</b></button>) : <p>{documentary.season <= 0 ? "No player goals were retained for this season." : "Scorer totals appear as detailed match reports are retained."}</p>}</aside></div><small className="archive-documentary-source">{documentary.season <= 0 ? "Pre-career seasons are reconstructed from the deterministic historic league archive." : "Season facts come from the saved league ledger, match reports, awards and transfer archive."}</small></> : <div className="archive-empty"><CalendarDays size={18} /><span>A season documentary will appear after the first season is recorded.</span></div>}</section>}
    {archiveView === "records" && <div className="archive-content-grid">
      <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">THE RECORD BOOK</p><h2>Players who shaped the club</h2></div><span>CAREER TOTALS</span></div><div className="archive-record-grid">
        <ArchiveRecordList title="Appearances" metric="appearances" suffix="apps" leaders={archive.appearanceLeaders} onPlayerProfile={onPlayerProfile} />
        <ArchiveRecordList title="Goals" metric="goals" suffix="goals" leaders={archive.goalLeaders} onPlayerProfile={onPlayerProfile} />
        <ArchiveRecordList title="Assists" metric="assists" suffix="assists" leaders={archive.assistLeaders} onPlayerProfile={onPlayerProfile} />
        <ArchiveRecordList title="Clean sheets" metric="cleanSheets" suffix="clean sheets" leaders={archive.cleanSheetLeaders} onPlayerProfile={onPlayerProfile} />
      </div><p className="archive-data-note">Figures are summed from each player's recorded spell at {club.name}; older careers keep their data when a player leaves.</p></section>
      <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">SEASON BY SEASON</p><h2>League ledger</h2></div><span>{archive.seasons.length} RECORDS</span></div>{archive.seasons.length ? <div className="data-table-wrap"><table className="data-table archive-season-table"><thead><tr><th>Season</th><th>Division</th><th>Pos</th><th>W–D–L</th><th>Pts</th><th>GF–GA</th></tr></thead><tbody>{archive.seasons.map((record) => <tr key={`${record.clubId ?? record.club}-${record.season}`}><td>{recordSeasonLabel(record.season)}</td><td>{record.leagueName ?? "Earlier season"}</td><td><strong className={record.position === 1 ? "archive-champion" : ""}>{getPos(record.position)}</strong></td><td>{record.wins}–{record.draws ?? "—"}–{record.losses ?? "—"}</td><td><b>{record.points}</b>{Boolean(record.pointsDeducted) && <small> −{record.pointsDeducted} deduction</small>}</td><td>{record.goalsFor ?? "—"}–{record.goalsAgainst ?? "—"}</td></tr>)}</tbody></table></div> : <div className="archive-empty"><CalendarDays size={18} /><span>League finishes will be added here when a season ends.</span></div>}</section>
    </div>}
    {archiveView === "story" && <section className="panel archive-quick-links"><div><p className="eyebrow">EXPLORE THE ARCHIVE</p><h2>Club records and history</h2></div><div>
      {([["records", "Player Records"], ["season", "Season Film"], ["honours", "Honours & Transfers"], ["chronicle", "Chronicle"]] as const).map(([id, label]) => <button type="button" className="button button-secondary button-small" key={id} onClick={() => setArchiveView(id)}>{label} <ChevronRight size={13} /></button>)}
    </div></section>}
    {archiveView === "honours" && <div className="archive-content-grid archive-content-secondary">
      <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">THE TROPHY CABINET</p><h2>National & continental honours</h2></div><Trophy size={17} /></div><p className="archive-data-note">{archive.cupTitlesLogged} competition wins · {archive.cupTitlesLogged - archive.continentalTitlesLogged} national · {archive.continentalTitlesLogged} continental · {archive.cupHonours.filter((honour) => honour.result === "Runner-up").length} finals recorded across the archive.</p>{archive.cupHonours.length ? <div className="archive-award-list">{archive.cupHonours.slice(0, 8).map((honour) => <article key={`${honour.season}-${honour.result}-${honour.competition}`}><span>{recordSeasonLabel(honour.season)}</span><div><strong>{honour.competition} · {honour.result}</strong><small>vs {honour.opponentClubId ? <button type="button" className="text-button" onClick={() => onClubProfile(honour.opponentClubId!)}>{honour.opponent}</button> : honour.opponent}{honour.penalties ? ` · pens ${honour.penalties}` : ""}</small></div><b>{honour.score}</b></article>)}</div> : <div className="archive-empty"><Trophy size={18} /><span>Domestic and continental finals will appear here as the archive grows.</span></div>}<div className="archive-panel-heading archive-awards-subheading"><div><p className="eyebrow">INDIVIDUAL HONOURS</p><h3>Player awards</h3></div></div>{archive.honours.length ? <div className="archive-award-list">{archive.honours.slice(0, 8).map((award) => <article key={award.id}><span>{recordSeasonLabel(award.season)}</span><div><strong>{award.award}</strong><small><button type="button" className="text-button" onClick={() => onPlayerProfile(award.playerId)}>{award.playerName}</button> · {award.leagueName}</small></div><b>{award.goals}G · {award.assists}A</b></article>)}</div> : <div className="archive-empty"><Trophy size={18} /><span>Individual honours won by club players will be kept here.</span></div>}<div className="archive-panel-heading archive-awards-subheading"><div><p className="eyebrow">MANAGERIAL HONOURS</p><h3>Manager of the Season</h3></div></div>{archive.managerHonours.length ? <div className="archive-award-list">{archive.managerHonours.slice(0, 8).map((award) => <article key={award.id}><span>{recordSeasonLabel(award.season)}</span><div><strong>{award.award}</strong><small>{award.managerName} · {award.leagueName}</small></div><b>{getPos(award.position)} · {award.points} pts</b></article>)}</div> : <div className="archive-empty"><Trophy size={18} /><span>Managerial honours will be recorded as completed seasons are added.</span></div>}</section>
      <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">TRANSFER LEDGER</p><h2>Record business</h2></div><RefreshCw size={16} /></div><div className="archive-record-transfer-pair"><div><small>RECORD SIGNING</small>{archive.recordSigning ? <><strong>{archive.recordSigning.playerName}</strong><span>{getClubDirectoryLabel(archive.recordSigning.fromClubName)} · {recordSeasonLabel(archive.recordSigning.season)}</span><b>{MONEY(archive.recordSigning.fee)}</b></> : <span>No fee-paying signings recorded.</span>}</div><div><small>RECORD SALE</small>{archive.recordSale ? <><strong>{archive.recordSale.playerName}</strong><span>to {getClubDirectoryLabel(archive.recordSale.toClubName)} · {recordSeasonLabel(archive.recordSale.season)}</span><b>{MONEY(archive.recordSale.fee)}</b></> : <span>No fee-paying sales recorded.</span>}</div></div>{recentTransfers.length > 0 && <div className="archive-transfer-list">{recentTransfers.map((transfer) => <article key={transfer.id}><span>{recordSeasonLabel(transfer.season)}</span><div><strong>{transfer.playerName}</strong><small>{transfer.fromClubId && <button type="button" className="text-button" onClick={() => onClubProfile(transfer.fromClubId!)}>{getReadableClubLabel(career, transfer.fromClubId, transfer.fromClubName)}</button>} <i>→</i> <button type="button" className="text-button" onClick={() => onClubProfile(transfer.toClubId)}>{getReadableClubLabel(career, transfer.toClubId, transfer.toClubName)}</button></small></div><b>{transfer.fee ? MONEY(transfer.fee) : "Free"}</b></article>)}</div>}</section>
    </div>}
    {archiveView === "honours" && <div className="archive-content-grid archive-content-secondary archive-legacy-grid"><section className="panel archive-panel archive-honour-hall"><div className="archive-panel-heading"><div><p className="eyebrow">THE HONOUR ROLL</p><h2>Cabinet, legends & leading scorer</h2></div><Trophy size={18} /></div><div className="archive-cabinet-counts"><span><small>LEAGUE TITLES</small><strong>{archive.leagueTitlesLogged}</strong></span><span><small>CUP WINNINGS</small><strong>{archive.cupTitlesLogged}</strong></span><span><small>FINALS RECORDED</small><strong>{archive.cupHonours.length}</strong></span></div><div className="archive-trophy-shelf">{archive.cupHonours.filter((honour) => honour.result === "Winner").slice(0, 4).map((honour, index) => <article key={`${honour.season}-${honour.competition}-${index}`}><span className="archive-trophy-cup"><Trophy size={19} /></span><strong>{honour.competition}</strong><small>{recordSeasonLabel(honour.season)} · Champions</small></article>)}{!archive.cupHonours.some((honour) => honour.result === "Winner") && <div className="archive-cabinet-empty"><Trophy size={18} /><span>The first cup will take its place here.</span></div>}</div><div className="archive-hall-lists"><section><div><p className="eyebrow">ALL-TIME TOP SCORER</p><h3>{allTimeTopScorer?.playerName ?? "No scorer recorded"}</h3></div><strong>{allTimeTopScorer ? `${allTimeTopScorer.goals} goals` : "—"}{allTimeTopScorer && <button type="button" className="text-button" onClick={() => onPlayerProfile(allTimeTopScorer.playerId)}>Player profile <ChevronRight size={12} /></button>}</strong></section><section><div><p className="eyebrow">CLUB LEGENDS · APPEARANCES</p>{clubLegends.length ? clubLegends.map((legend, index) => <button type="button" key={legend.playerId} onClick={() => onPlayerProfile(legend.playerId)}><span>{String(index + 1).padStart(2, "0")}</span><strong>{legend.playerName}</strong><b>{legend.appearances} apps</b></button>) : <small>Player records will build as the archive grows.</small>}</div></section><section><div><p className="eyebrow">MOST DECORATED PLAYERS</p>{decoratedPlayers.length ? decoratedPlayers.map((player) => <button type="button" key={player.playerId} onClick={() => onPlayerProfile(player.playerId)}><Trophy size={13} /><strong>{player.playerName}</strong><b>{player.awards} award{player.awards === 1 ? "" : "s"}</b></button>) : <small>Player awards will be collected here when won.</small>}</div></section></div></section></div>}
    {archiveView === "chronicle" && <section className="panel archive-panel archive-milestones"><div className="archive-panel-heading"><div><p className="eyebrow">FROM THE CLUB CHRONICLE</p><h2>Milestones & turning points</h2></div><span>{archive.moments.length} ENTRIES</span></div>{archive.moments.length ? <div className="archive-timeline">{archive.moments.slice(-10).reverse().map((moment, index) => <article key={`${moment.year}-${moment.title}-${index}`}><strong>{moment.year}</strong><div><h3>{moment.title}</h3><p>{moment.detail}</p></div></article>)}</div> : <div className="archive-empty"><Archive size={18} /><span>Club milestones will be recorded as your story unfolds.</span></div>}{archive.moments.length > 10 && <details className="archive-older-moments"><summary>Earlier milestones · {archive.moments.length - 10} entries</summary><div className="archive-timeline">{archive.moments.slice(0, -10).reverse().map((moment, index) => <article key={`${moment.year}-${moment.title}-${index}`}><strong>{moment.year}</strong><div><h3>{moment.title}</h3><p>{moment.detail}</p></div></article>)}</div></details>}</section>}
  </div>;
}

function ArchiveRecordList({ title, metric, suffix, leaders, onPlayerProfile }: { title: string; metric: "appearances" | "goals" | "assists" | "cleanSheets"; suffix: string; leaders: ClubArchiveLeader[]; onPlayerProfile: (playerId: string) => void }) {
  return <section className="archive-record-list"><h3>{title}</h3>{leaders.length ? leaders.slice(0, 5).map((leader, index) => <div className="archive-record-row" key={leader.playerId}><span>{String(index + 1).padStart(2, "0")}</span><button type="button" onClick={() => onPlayerProfile(leader.playerId)} title={`Open ${leader.playerName}'s player profile`}>{leader.playerName}</button><strong>{leader[metric].toLocaleString("en-GB")}<small>{suffix}</small></strong></div>) : <p className="archive-record-empty">No figures recorded yet.</p>}</section>;
}

function ClubHeritageCard({ club, career }: { club: Club; career: Career }) {
  const rivals = (club.rivals ?? []).map((id) => career.clubs.find((candidate) => candidate.id === id)).filter((rival): rival is Club => Boolean(rival));
  const moments = club.history?.slice(-3).reverse() ?? [];
  return <section className="panel club-heritage-panel">
    <div className="heritage-heading"><div><p className="eyebrow">ROOTED IN {club.region.toUpperCase()}</p><h2>{club.name} <span>{club.nickname}</span></h2></div><div className="heritage-heading-actions"><button type="button" className="button button-secondary" onClick={() => document.dispatchEvent(new CustomEvent("the-club-view", { detail: "archive" }))}><Archive size={14} /> Open club archive</button><ClubCrest club={club} size="large" /></div></div>
    <div className="heritage-summary"><div className="heritage-foundation"><span>EST.</span><strong>{club.foundedYear}</strong><small>{club.city} · {club.country}</small></div><p>{club.bio}</p></div>
    <div className="heritage-columns"><div><small className="eyebrow">MILESTONES</small><div className="heritage-timeline">{moments.map((moment) => <article key={moment.year + moment.title}><span>{moment.year}</span><div><strong>{moment.title}</strong><p>{moment.detail}</p></div></article>)}</div></div><div className="heritage-links"><small className="eyebrow">LOCAL CONNECTIONS</small><strong>Nearby rivalry</strong>{rivals.length ? rivals.map((rival) => <span className="heritage-rival" key={rival.id}>{rival.name}<small>{rival.city} · {rival.region}</small></span>) : <span className="heritage-rival">The county derby circuit<small>{club.region} · England</small></span>}<strong>Current shirt partner</strong><span className="heritage-sponsor"><Handshake size={15} />{club.sponsor}<small>Based in {club.city} · {MONEY(club.sponsorAnnual)} / year</small></span></div></div>
  </section>;
}

function TargetIcon() { return <Flag size={16} />; }

function SquadTacticsArea({ career, setCareer, onPlayerProfile, view, setView, isMatchday, onInstantResult, onLiveMatch, contractTalkRequest, onContractTalkRequestConsumed }: {
  career: Career;
  setCareer: (career: Career) => void;
  onPlayerProfile: (playerId: string) => void;
  view: "squad" | "tactics";
  setView: (view: View) => void;
  isMatchday: boolean;
  onInstantResult: () => void;
  onLiveMatch: () => void;
  contractTalkRequest: string | null;
  onContractTalkRequestConsumed: () => void;
}) {
  const selectedCount = career.lineup.length;
  return <>
    {view === "tactics" && <SectionHeading kicker="MATCH PREPARATION" title="Tactics" action={<span className={`team-xi-status ${selectedCount === 11 ? "complete" : "incomplete"}`}><Users size={15} /> {selectedCount} / 11 selected</span>} />}
    {view === "tactics" && isMatchday && <MatchdayDecisionPanel career={career} onInstantResult={onInstantResult} onLiveMatch={onLiveMatch} onSquad={() => setView("squad")} />}
    {view === "tactics" && <div className="team-area-tabs" data-team-view={view} role="tablist" aria-label="First team workspace">
      <button type="button" role="tab" id="team-squad-tab" aria-selected={false} aria-controls="team-squad-panel" onClick={() => setView("squad")}><Users size={15} /><span>Squad</span></button>
      <button type="button" role="tab" id="team-tactics-tab" aria-selected={true} aria-controls="team-tactics-panel" className="active" onClick={() => setView("tactics")}><Activity size={15} /><span>Tactics</span><small>Shape & instructions</small></button>
    </div>}
    {view === "squad"
      ? <div className="team-tab-panel" id="team-squad-panel" role="tabpanel" aria-labelledby="team-squad-tab"><Squad career={career} setCareer={setCareer} onPlayerProfile={onPlayerProfile} contractTalkRequest={contractTalkRequest} onContractTalkRequestConsumed={onContractTalkRequestConsumed} /></div>
      : <div className="team-tab-panel" id="team-tactics-panel" role="tabpanel" aria-labelledby="team-tactics-tab"><Tactics career={career} setCareer={setCareer} isMatchday={isMatchday} onPlayerProfile={onPlayerProfile} /></div>}
  </>;
}

type TrainingViewTab = "programme" | "plans" | "readiness" | "coaches";

function TrainingPage({ career, setCareer, onPlayerProfile }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (playerId: string) => void }) {
  const [activeTab, setActiveTab] = useState<TrainingViewTab>("programme");
  const [positionFilter, setPositionFilter] = useState<"All" | Position>("All");
  const trainingPlayersByClub = useMemo(() => new Map([[career.clubId, career.players.filter(p => p.clubId === career.clubId)]]), [career.players, career.clubId]);
  const standards = getClubProfessionalStandards(career, career.clubId, trainingPlayersByClub);
  const players = getUserPlayers(career)
    .filter((player) => player.clubId === career.clubId && player.age >= 16 && !player.retired && !isAcademyPoolPlayer(player))
    .sort((a, b) => ["GK", "DEF", "MID", "FWD"].indexOf(a.position) - ["GK", "DEF", "MID", "FWD"].indexOf(b.position) || a.name.localeCompare(b.name));
  const filteredPlayers = players.filter((player) => positionFilter === "All" || player.position === positionFilter);
  const averageCondition = players.length ? Math.round(players.reduce((sum, player) => sum + (player.condition ?? 100), 0) / players.length) : 0;
  const activePlans = players.filter((player) => player.trainingFocus !== "Rest").length;
  const recovering = players.filter((player) => player.trainingFocus === "Rest" || (player.condition ?? 100) < 55 || (player.injuryWeeksRemaining ?? 0) > 0).length;
  const cultureCopy: Record<ClubTrainingCulture, { title: string; detail: string }> = {
    "Recovery-first": { title: "Protect freshness", detail: "More recovery between sessions, with lower injury risk and a slower development rate." },
    "Balanced week": { title: "Balance the workload", detail: "Keep development, recovery and match preparation at a steady level." },
    "High-performance": { title: "Push for improvement", detail: "Increase development and match sharpness, while players recover more slowly." },
  };
  const tabItems: { id: TrainingViewTab; label: string; count?: string }[] = [
    { id: "programme", label: "Programme" },
    { id: "plans", label: "Individual plans", count: String(players.length) },
    { id: "readiness", label: "Readiness & recovery", count: String(recovering) },
    { id: "coaches", label: "Coaching group" },
  ];
  const coachRoles = new Set(["First-Team Manager", "Assistant Manager", "First-Team Coach", "Fitness Coach", "Goalkeeping Coach", "Academy Director"]);
  const coaches = (getClub(career).staff ?? []).filter((member) => coachRoles.has(member.role));
  const readiness = (player: Player) => {
    const condition = player.condition ?? 100;
    if ((player.injuryWeeksRemaining ?? 0) > 0) return { label: `Injured · ${player.injuryWeeksRemaining}w`, state: "unavailable" };
    if (condition < 45) return { label: "Needs recovery", state: "low" };
    if (player.trainingFocus === "Rest" || condition < 70) return { label: "Recovery advised", state: "steady" };
    return { label: "Ready to train", state: "good" };
  };
  const playerRows = (mode: "plans" | "readiness") => <div className="training-roster-wrap"><table className="training-roster"><thead><tr><th>Player</th><th>Pos</th><th>Age</th>{mode === "plans" ? <><th>Development focus</th><th>Focus progress</th></> : <><th>Condition</th><th>Availability</th></>}</tr></thead><tbody>{filteredPlayers.map((player) => {
    const condition = Math.max(0, Math.min(100, Math.round(player.condition ?? 100)));
    const summary = getPlayerTrainingSummary(player);
    const status = readiness(player);
    return <tr key={player.id}>
      <td><button className="training-player-link" type="button" onClick={() => onPlayerProfile(player.id)}><PlayerPortrait id={player.id} name={player.name} age={player.age} size="tiny" /><span><strong>{player.name}</strong><small>{player.overall} OVR · {developmentOpinion(player.potential, 75)}</small></span></button></td>
      <td><span className={`squad-position-tag position-${player.position.toLowerCase()}`}>{player.position}</span></td>
      <td>{player.age}</td>
      {mode === "plans" ? <><td><select className="compact-select training-focus-select" aria-label={`Training focus for ${player.name}`} value={player.trainingFocus} onChange={(event) => setCareer(setPlayerTraining(career, player.id, event.target.value))}>{getPlayerTrainingOptions(player).map((option) => <option key={option}>{option}</option>)}</select></td><td><div className="training-progress-cell"><div className="training-progress-track" role="progressbar" aria-label={`${player.name} ${player.trainingFocus} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={summary.progressPercent}><i style={{ width: `${summary.progressPercent}%` }} /></div><span>{player.trainingFocus === "Rest" ? "Recovery" : `${summary.progressPercent}%`}</span></div></td></>
        : <><td><div className="training-condition-cell"><div className="training-progress-track" role="progressbar" aria-label={`${player.name} condition`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={condition}><i style={{ width: `${condition}%` }} /></div><span>{condition}%</span></div></td><td><span className={`training-readiness training-readiness-${status.state}`}><i />{status.label}</span></td></>}
    </tr>;
  })}</tbody></table>{filteredPlayers.length === 0 && <p className="training-empty">No players match this position.</p>}</div>;

  return <div className="training-page">
    <SectionHeading kicker="PLAYER DEVELOPMENT · FIRST TEAM" title="Training" detail="Set the club’s training approach, tailor individual development and check who is ready for the next session." />
    <div className="training-tabs" role="tablist" aria-label="Training sections">{tabItems.map((tab) => <button type="button" role="tab" aria-selected={activeTab === tab.id} key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}><span>{tab.label}</span>{tab.count && <small>{tab.count}</small>}</button>)}</div>

    {activeTab === "programme" && <div className="training-programme-grid">
      <section className="panel training-approach-panel" aria-labelledby="training-approach-title"><div className="training-panel-heading"><div><p className="eyebrow">TEAM TRAINING APPROACH</p><h2 id="training-approach-title">Choose the club’s weekly balance</h2><p>This setting changes development, match sharpness, recovery and injury risk as the career advances.</p></div><span className="training-culture-score"><strong>{standards.cultureScore}</strong><small>CLUB STANDARD</small></span></div><div className="training-culture-options">{CLUB_TRAINING_CULTURE_OPTIONS.map((choice) => <button type="button" key={choice} className={`training-culture-option ${standards.trainingCulture === choice ? "selected" : ""}`} aria-pressed={standards.trainingCulture === choice} onClick={() => setCareer(setClubTrainingCulture(career, choice))}><strong>{cultureCopy[choice].title}</strong><span>{choice}</span><small>{cultureCopy[choice].detail}</small>{(() => { const next = getClubProfessionalStandards({ ...career, clubs: career.clubs.map(c => c.id === career.clubId ? { ...c, trainingCulture: choice } : c) }, career.clubId, trainingPlayersByClub); return <small>Development {Math.round(next.trainingMultiplier * 100)}% · Injury risk {Math.round(next.injuryRiskModifier * 100)}% · Recovery {next.recoveryAdjustment > 0 ? "+" : ""}{next.recoveryAdjustment}</small>; })()}{standards.trainingCulture === choice && <Check size={16} />}</button>)}</div></section>
      <section className="training-snapshot-grid" aria-label="Training summary"><div className="training-snapshot"><span>FIRST-TEAM PLAYERS</span><strong>{players.length}</strong><small>Age 16 and over</small></div><div className="training-snapshot"><span>AVERAGE CONDITION</span><strong>{averageCondition}%</strong><small>Current squad condition</small></div><div className="training-snapshot"><span>ACTIVE DEVELOPMENT</span><strong>{activePlans}</strong><small>{players.length - activePlans} on recovery plans</small></div><div className="training-snapshot"><span>COACHING QUALITY</span><strong>{standards.coachingQuality}<small> / 100</small></strong><small>Staff contribution</small></div></section>
      <section className="panel training-week-focus"><div className="training-panel-heading"><div><p className="eyebrow">SQUAD FOCUS</p><h2>Individual development</h2><p>Player programmes are used by the development simulation. Select a focus to direct the next training cycles.</p></div><button type="button" className="button button-secondary button-small" onClick={() => setActiveTab("plans")}>Manage player plans <ChevronRight size={14} /></button></div><div className="training-focus-summary">{["Technical", "Tactical", "Physical", "Finishing", "Goalkeeping", "Rest"].map((focus) => { const count = players.filter((player) => player.trainingFocus === focus).length; return <div key={focus}><span>{focus}</span><strong>{count}</strong></div>; })}</div></section>
      <section className="training-effect-card"><div><Dumbbell size={18} /><span><strong>Development rate</strong><small>Combined club standards and approach</small></span><b>{Math.round(standards.trainingMultiplier * 100)}%</b></div><div><Activity size={18} /><span><strong>Match preparation</strong><small>Club training effect</small></span><b>{standards.matchBonus > 0 ? "+" : ""}{standards.matchBonus.toFixed(1)}</b></div><div><Shield size={18} /><span><strong>Injury risk</strong><small>Compared with standard training</small></span><b>{Math.round((standards.injuryRiskModifier - 1) * 100) > 0 ? "+" : ""}{Math.round((standards.injuryRiskModifier - 1) * 100)}%</b></div><div><RefreshCw size={18} /><span><strong>Recovery adjustment</strong><small>Club-wide recovery effect</small></span><b>{standards.recoveryAdjustment > 0 ? "+" : ""}{standards.recoveryAdjustment}</b></div></section>
    </div>}

    {activeTab === "plans" && <section className="panel training-player-panel" aria-labelledby="training-plans-title"><div className="training-panel-heading"><div><p className="eyebrow">INDIVIDUAL DEVELOPMENT</p><h2 id="training-plans-title">Player plans</h2><p>Select a player’s focus to target the attributes used in their development.</p></div><div className="training-position-filters" role="group" aria-label="Filter training plans by position">{(["All", "GK", "DEF", "MID", "FWD"] as const).map((position) => <button type="button" key={position} className={positionFilter === position ? "selected" : ""} aria-pressed={positionFilter === position} onClick={() => setPositionFilter(position)}>{position}</button>)}</div></div>{playerRows("plans")}</section>}

    {activeTab === "readiness" && <section className="panel training-player-panel" aria-labelledby="training-readiness-title"><div className="training-panel-heading"><div><p className="eyebrow">FITNESS · RECOVERY · AVAILABILITY</p><h2 id="training-readiness-title">Readiness and recovery</h2><p>Review condition and availability before assigning further work. Players on Rest remain available for selection when fit.</p></div><div className="training-position-filters" role="group" aria-label="Filter readiness by position">{(["All", "GK", "DEF", "MID", "FWD"] as const).map((position) => <button type="button" key={position} className={positionFilter === position ? "selected" : ""} aria-pressed={positionFilter === position} onClick={() => setPositionFilter(position)}>{position}</button>)}</div></div>{playerRows("readiness")}</section>}

    {activeTab === "coaches" && <section className="panel training-coaches-panel" aria-labelledby="training-coaches-title"><div className="training-panel-heading"><div><p className="eyebrow">COACHING GROUP</p><h2 id="training-coaches-title">Staff supporting development</h2><p>Coach quality contributes to player development. A stronger group improves the club’s training environment.</p></div><span className="training-coach-rating"><strong>{standards.coachingQuality}</strong><small>COACHING QUALITY</small></span></div>{coaches.length ? <div className="training-coach-list">{coaches.map((coach) => <article key={coach.id}><span className="training-coach-icon"><Dumbbell size={16} /></span><div><strong>{coach.name}</strong><small>{coach.role}</small></div><span className="training-coach-ability"><strong>{coach.ability}</strong><small>ABILITY</small></span></article>)}</div> : <div className="training-empty"><Users size={18} /> No first-team coaches are assigned. Hire coaches from Staff & board to improve the training environment.</div>}<div className="training-coaching-note"><Lightbulb size={15} /><span>The Assistant Manager, First-Team Coaches, Fitness Coach and Goalkeeping Coach each support different parts of the training environment. Academy staff appear here when their work includes the senior squad.</span></div></section>}
  </div>;
}

function MatchdayDecisionPanel({ career, onInstantResult, onLiveMatch, onSquad }: { career: Career; onInstantResult: () => void; onLiveMatch: () => void; onSquad: () => void }) {
  const fixture = getNextFixture(career);
  if (!fixture) return null;
  const home = getClub(career, fixture.homeClubId);
  const away = getClub(career, fixture.awayClubId);
  const opponent = fixture.homeClubId === career.clubId ? away : home;
  const healthySelected = career.lineup.map((id) => career.players.find((player) => player.id === id)).filter((player): player is Player => Boolean(player && player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) === 0 && !isPlayerSuspendedForUpcomingFixture(career, player)));
  const ready = healthySelected.length === 11;
  return <section className="matchday-decision-panel" aria-labelledby="matchday-decision-title">
    <div className="matchday-decision-match"><span className="matchday-decision-kicker"><Flag size={13} /> {fixture.competition === "continental-cup" ? `${fixture.competitionName} · ${getContinentalStageName(fixture.competitionName, fixture.competitionRound ?? 1)}` : fixture.competition === "national-cup" ? `${fixture.competitionName} · ROUND ${fixture.competitionRound}` : `MATCHDAY · ROUND ${fixture.round}`}</span><div className="matchday-decision-teams"><div><ClubCrest club={home} size="normal" /><strong>{home.name}</strong></div><b>v</b><div><ClubCrest club={away} size="normal" /><strong>{away.name}</strong></div></div><span className="matchday-decision-venue">{home.stadium.name} · {pageDate(fixture.date)} · {fixture.homeClubId === career.clubId ? "HOME" : "AWAY"}</span></div>
    <div className="matchday-decision-actions"><div><p className="eyebrow">YOUR CALL</p><h2 id="matchday-decision-title">Choose how to play</h2><p>{ready ? `Your selected XI is ready. Review the shape, roles and team talk, then choose a match experience.` : `${healthySelected.length} fit starters selected. Complete your XI before kick-off.`}</p></div><div className="matchday-decision-buttons"><button type="button" className="button button-secondary" disabled={!ready} onClick={onInstantResult}><Activity size={15} /> Instant Result</button><button type="button" className="button button-primary" disabled={!ready} onClick={onLiveMatch}><Play size={15} fill="currentColor" /> Live Match</button></div><button type="button" className="text-button matchday-return-squad" onClick={onSquad}>Review squad selection <ChevronRight size={14} /></button></div>
  </section>;
}

function isAcademyPoolPlayer(player: Player) {
  return player.id.startsWith("academy-") || player.id.startsWith("ai-y") || player.id.startsWith("scout-") || /^y\d+-/.test(player.id);
}

function Squad({ career, setCareer, onPlayerProfile, contractTalkRequest, onContractTalkRequestConsumed }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (playerId: string) => void; contractTalkRequest: string | null; onContractTalkRequestConsumed: () => void }) {
  const [squadGroup, setSquadGroup] = useState<"First team" | "Reserve team" | "U21s" | "U18s">("First team");
  const [filter, setFilter] = useState("All players");
  const [preferredFilter, setPreferredFilter] = useState("Any");
  const [competentFilter, setCompetentFilter] = useState("Any");
  const [panel, setPanel] = useState<"selection" | "squad" | "depth" | "dynamics" | "numbers" | "loans">("squad");
  const [page, setPage] = useState(0);
  const [availabilityFilter, setAvailabilityFilter] = useState("Any");
  const [contractFilter, setContractFilter] = useState("Any");
  const [rosterSearch, setRosterSearch] = useState("");
  const [nationFilter, setNationFilter] = useState("Any");
  const [xiFilter, setXiFilter] = useState("Any");
  const [roleFitFilter, setRoleFitFilter] = useState("Any");
  const [minimumFitness,setMinimumFitness] = useState("Any");
  const [minimumAbility,setMinimumAbility] = useState("Any");
  const [minimumGoals,setMinimumGoals] = useState("Any");
  const [rosterSort, setRosterSort] = useState<"name" | "position" | "competent" | "age" | "nationality" | "ability" | "potential" | "morale" | "contract" | "wage" | "value" | "fitness" | "goals" | "assists" | "roleFit">("ability");
  const [rosterSortDirection, setRosterSortDirection] = useState<"asc" | "desc">("desc");
  const [notice, setNotice] = useState("");
  const [contractPlayerId, setContractPlayerId] = useState<string | null>(null);
  const [loanPlayerId, setLoanPlayerId] = useState<string | null>(null);
  const selectionPool = getUserPlayers(career);
  const allPlayers = selectionPool.filter((player) => !isAcademyPoolPlayer(player));
  const squadGroups = {
    "First team": allPlayers.filter((player) => player.squadLevel === "First team" || (!player.squadLevel && player.age >= 21)),
    "Reserve team": allPlayers.filter((player) => player.squadLevel === "Reserves" || (player.age >= 18 && player.age <= 20 && player.squadLevel !== "First team")),
    U21s: allPlayers.filter((player) => player.age >= 16 && player.age <= 21),
    U18s: allPlayers.filter((player) => player.age >= 16 && player.age <= 17),
  };
  const groupPlayers = squadGroups[squadGroup];
  const squadQuality = calculateSquadQuality(allPlayers, career.lineup);
  const rosterPosition = (player: Player) => getPlayerDetailedPositions(player)[0]?.position
    ?? (player.position === "GK" ? "GK" : player.position === "DEF" ? "DC" : player.position === "MID" ? "CM" : "ST");
  const players = groupPlayers.filter((player) => { const positions = getPlayerDetailedPositions(player); return (!rosterSearch || player.name.toLowerCase().includes(rosterSearch.toLowerCase()))
    && (nationFilter === "Any" || player.nationality === nationFilter)
    && (availabilityFilter === "Any" || ((player.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career,player)) === (availabilityFilter === "Unavailable"))
    && (contractFilter === "Any" || (contractFilter === "One year or less" ? player.contractYears <= 1 : player.contractYears > 1))
    && (xiFilter === "Any" || career.lineup.includes(player.id) === (xiFilter === "Starting XI"))
    && (minimumFitness === "Any" || (player.condition ?? 100) >= Number(minimumFitness))
    && (minimumAbility === "Any" || player.overall >= Number(minimumAbility))
    && (minimumGoals === "Any" || (player.seasonStats?.goals ?? 0) >= Number(minimumGoals))
    && (roleFitFilter === "Any" || (player.roleFamiliarity ?? 55) >= 70) && (filter === "All players" || positions.some(({ position }) => position === filter)) && (preferredFilter === "Any" || positions[0]?.position === preferredFilter) && (competentFilter === "Any" || positions.slice(1).some(({ position }) => position === competentFilter)); }).sort((first, second) => {
    const values: Record<typeof rosterSort, (player: Player) => number | string> = {
      name: (player) => player.name.toLocaleLowerCase(),
      position: (player) => rosterPosition(player),
      competent: (player) => getPlayerDetailedPositions(player).slice(1).map(item => item.position).join(", "),
      age: (player) => player.age,
      nationality: (player) => player.nationality ?? "Unknown",
      ability: (player) => player.overall,
      potential: (player) => player.overall,
      morale: (player) => player.morale,
      contract: (player) => player.contractYears,
      wage: (player) => player.wage,
      value: (player) => player.value,
      fitness: (player) => player.condition ?? 100,
      goals: player=>player.seasonStats?.goals??0, assists:player=>player.seasonStats?.assists??0, roleFit:player=>player.roleFamiliarity??55,
    };
    const a = values[rosterSort](first);
    const b = values[rosterSort](second);
    const compared = rosterSort === "position"
      ? compareDetailedPositionOrder(String(a) as DetailedPosition, String(b) as DetailedPosition, rosterSortDirection)
      : typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b));
    return (rosterSort === "position" ? compared : rosterSortDirection === "asc" ? compared : -compared) || (rosterSortDirection === "asc" ? first.name.localeCompare(second.name) : second.name.localeCompare(first.name));
  });
  const pageSize = 40;
  const squadNumberByPlayer = new Map(Object.entries(getSquadNumbers(career)));
  const pageCount = Math.max(1, Math.ceil(players.length / pageSize));
  const visiblePlayers = players.slice(Math.min(page, pageCount - 1) * pageSize, Math.min(page + 1, pageCount) * pageSize);
  const squadSection = (player: Player) => {
    const position = rosterPosition(player);
    if (["GK", "SGK"].includes(position)) return "Goalkeepers";
    if (["DC", "WCB"].includes(position)) return "Central Defenders";
    if (["DL", "DR"].includes(position)) return "Wing/Full Backs";
    if (["LW", "RW", "LF", "RF"].includes(position)) return "Wingers";
    if (["ST", "DST", "Po", "F9"].includes(position)) return "Strikers";
    return "Midfielders";
  };
  const sectionOrder = ["Goalkeepers", "Central Defenders", "Wing/Full Backs", "Midfielders", "Wingers", "Strikers"];
  if (rosterSort === "position" && rosterSortDirection === "desc") sectionOrder.reverse();
  const visiblePlayerGroups = rosterSort !== "position" ? [{key:"Squad",label:"Squad",players:visiblePlayers}] : sectionOrder.map(label => ({
    key: label, label, players: visiblePlayers.filter(player => squadSection(player) === label)
  })).filter(group => group.players.length);
  const contractPlayer = contractPlayerId ? allPlayers.find((player) => player.id === contractPlayerId) ?? null : null;
  useEffect(() => {
    if (!contractTalkRequest) return;
    const playerIndex = allPlayers.findIndex((player) => player.id === contractTalkRequest);
    if (playerIndex < 0) return;
    setPanel("squad");
    setSquadGroup("First team");
    setFilter("All players");
    setPage(Math.floor(playerIndex / pageSize));
    setContractPlayerId(contractTalkRequest);
    onContractTalkRequestConsumed();
  }, [contractTalkRequest, allPlayers, pageSize, onContractTalkRequestConsumed]);
  const activeLoans = getActivePlayerLoans(career);
  const leadership = getLeadershipDynamics(career);

  const selectedPlayers = career.lineup.map((id) => selectionPool.find((player) => player.id === id)).filter((player): player is Player => Boolean(player && (player.injuryWeeksRemaining ?? 0) === 0 && !isPlayerSuspendedForUpcomingFixture(career, player)));
  const starters = selectedPlayers.length;
  const autoSelectXI = () => {
    const remaining = [...allPlayers].filter((player) => (player.injuryWeeksRemaining ?? 0) === 0 && !isPlayerSuspendedForUpcomingFixture(career, player)).sort((a, b) => b.overall + ((b.condition ?? 100) - 100) * 0.045 - a.overall - ((a.condition ?? 100) - 100) * 0.045);
    const chosen: Player[] = [];
    for (const position of getFormationSlots(career.formation)) {
      const index = remaining.findIndex((player) => player.position === position);
      const player = remaining.splice(index >= 0 ? index : 0, 1)[0];
      if (player) chosen.push(player);
    }
    for (const player of remaining) if (chosen.length < 11) chosen.push(player);
    setCareer({ ...structuredClone(career), lineup: chosen.slice(0, 11).map((player) => player.id) });
  };
  const setTraining = (playerId: string, trainingFocus: string) => {
    setCareer(setPlayerTraining(career, playerId, trainingFocus));
  };
  const setRole = (playerId: string, role: string) => {
    setCareer(setPlayerRole(career, playerId, role));
  };
  const sortRosterBy = (key: typeof rosterSort) => {
    const sameColumn = rosterSort === key;
    setRosterSort(key);
    setRosterSortDirection(sameColumn
      ? rosterSortDirection === "asc" ? "desc" : "asc"
      : key === "name" || key === "position" ? "asc" : "desc");
    setPage(0);
  };
  const [squadView, setSquadView] = useState<SquadView>("Overview");
  useEffect(() => { try { const saved = localStorage.getItem("club-squad-view"); if (saved && Object.hasOwn(SQUAD_VIEWS, saved)) setSquadView(saved as SquadView); } catch {} }, []);
  const changeSquadView = (view: SquadView) => { setSquadView(view); try { localStorage.setItem("club-squad-view", view); } catch {} };
  const [columnWidths, setColumnWidths] = useState([48, 180, 100, 136, 72, 112, 68, 68, 84, 92, 96, 104, 84, 54]);
  const rosterColumnIndex: Record<typeof rosterSort, number> = { name: 1, position: 2, competent: 3, age: 4, nationality: 5, ability: 6, potential: 7, morale: 8, contract: 9, wage: 10, value: 11, fitness: 12, goals:16, assists:17, roleFit:18 };
  const resizeColumn = (key: typeof rosterSort, delta: number) => setColumnWidths(previous => previous.map((width, index) => index === rosterColumnIndex[key] ? Math.max(58, Math.min(360, width + delta)) : width));
  const sortableRosterHeading = (key: typeof rosterSort, label: string) => {
    const active = rosterSort === key;
    const directionLabel = rosterSortDirection === "asc" ? "ascending" : "descending";
    const visibleLabel = key === "position" && active ? `Positions · ${rosterSortDirection === "asc" ? "GK → ST" : "ST → GK"}` : label;
    const spokenDirection = key === "position" && active ? rosterSortDirection === "asc" ? "GK through ST" : "ST through GK" : directionLabel;
    return <th scope="col" aria-sort={active ? directionLabel : "none"} key={key}><button type="button" className={`squad-sort-heading ${active ? "is-active" : ""}`} onClick={() => sortRosterBy(key)} aria-label={`Sort by ${label}${active ? `, currently ${spokenDirection}` : ""}`}><span>{visibleLabel}</span><span className="squad-sort-indicator" aria-hidden="true">{active ? rosterSortDirection === "asc" ? "↑" : "↓" : "↕"}</span></button><span className="squad-column-resizer" role="separator" aria-orientation="vertical" aria-label={"Resize " + label + " column"} tabIndex={0}
      onKeyDown={event => { if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return; event.preventDefault(); resizeColumn(key, event.key === "ArrowRight" ? 12 : -12); }}
      onPointerDown={event => { event.preventDefault(); const start = event.clientX; const index = rosterColumnIndex[key]; const initial = columnWidths[index]; event.currentTarget.setPointerCapture(event.pointerId); const target = event.currentTarget;
        const move = (e: PointerEvent) => setColumnWidths(previous => previous.map((width, i) => i === index ? Math.max(58, Math.min(360, initial + e.clientX - start)) : width));
        const end = () => { target.removeEventListener("pointermove", move); target.removeEventListener("pointerup", end); target.removeEventListener("pointercancel", end); };
        target.addEventListener("pointermove", move); target.addEventListener("pointerup", end); target.addEventListener("pointercancel", end);
      }} /></th>;
  };

  return <div className="squad-workspace" data-squad-panel={panel}>
    <header className="squad-command-bar"><h1>Squad</h1>
      <div className="squad-workspace-tabs" role="tablist" aria-label="Squad workspace">
        {([["selection", "Matchday XI"], ["squad", "Squad List"], ["depth", "Position Depth"], ["dynamics", "Dressing Room"], ["numbers", "Squad Numbers"], ["loans", "Active Loans"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={panel === id} className={panel === id ? "active" : ""} onClick={() => setPanel(id)}>{label}</button>)}
      </div>
      <div className="squad-group-tabs" role="tablist" aria-label="Team squad group">{(["First team", "Reserve team", "U21s", "U18s"] as const).map(group => <button key={group} type="button" role="tab" aria-selected={panel === "squad" && squadGroup === group} className={panel === "squad" && squadGroup === group ? "active" : ""} onClick={() => { setSquadGroup(group); setPanel("squad"); setPage(0); setFilter("All players"); }}>{group}</button>)}</div>
    </header>
    {panel === "depth" && <SquadDepthReview players={selectionPool} lineup={career.lineup} positionsFor={getPlayerDetailedPositions} unavailable={player => (player.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career, player)} onPlayerProfile={onPlayerProfile} />}
    {panel === "selection" && <SquadInjurySummary players={allPlayers} />}
    {(panel === "selection" || panel === "dynamics") && <div className="squad-summary"><div><span className="rating-chip" title="72% starting XI · 18% seven-player depth · 10% availability">{squadQuality.rating}</span><span><strong>Squad quality</strong><small>XI {squadQuality.startingXI} · depth {squadQuality.depth} · fit {squadQuality.availablePlayers}/{squadQuality.assessedPlayers}</small></span></div><div><span className="summary-stat">{MONEY(allPlayers.reduce((sum, player) => sum + player.wage, 0))}</span><span><strong>Weekly wages</strong><small>{MONEY(getClub(career).wageBudget)} budget</small></span></div><div><span className="summary-stat">{allPlayers.filter((player) => player.contractYears <= 1).length}</span><span><strong>Contract watch</strong><small>Players need a decision</small></span></div></div>}
    {panel === "squad" && <details className="squad-overview-disclosure"><summary>Squad Overview · Quality {squadQuality.rating}</summary><div className="squad-summary"><div><strong>XI {squadQuality.startingXI} · Depth {squadQuality.depth} · Fit {squadQuality.availablePlayers}/{squadQuality.assessedPlayers}</strong></div><div><strong>{MONEY(allPlayers.reduce((sum, player) => sum + player.wage, 0))} weekly wages</strong></div><div><strong>{allPlayers.filter(player => player.contractYears <= 1).length} contract reviews</strong></div></div></details>}
    {panel === "dynamics" && <DressingRoomNetwork career={career} />}{panel === "dynamics" && <section className="dressing-room-panel squad-workspace-panel" aria-labelledby="dressing-room-title"><div className="dressing-room-heading"><div><p className="eyebrow">SQUAD DYNAMICS</p><h2 id="dressing-room-title">Dressing room</h2><span>Leadership and player connections shape how this XI performs together.</span></div><div className="unity-meter"><strong>{Math.max(0, Math.min(100, 100 - leadership.tension))}</strong><span>UNITY</span><i><b style={{ width: `${Math.max(0, Math.min(100, 100 - leadership.tension))}%` }} /></i></div></div><div className="leadership-controls"><label><span><Crown size={14} /> Captain</span><select className="compact-select" aria-label="Choose team captain" value={leadership.captain?.id ?? ""} onChange={(event) => setCareer(appointClubCaptain(career, event.target.value))}>{allPlayers.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.leadership ?? 50} leadership</option>)}</select><small>{leadership.captain?.personality ?? "No captain"} · {leadership.captain?.managerRapport ?? 0} rapport</small></label><label><span><Shield size={14} /> Vice-captain</span><select className="compact-select" aria-label="Choose vice-captain" value={leadership.viceCaptain?.id ?? ""} onChange={(event) => setCareer(appointViceCaptain(career, event.target.value))}>{allPlayers.filter((player) => player.id !== leadership.captain?.id).map((player) => <option key={player.id} value={player.id}>{player.name} · {player.leadership ?? 50} leadership</option>)}</select><small>{leadership.viceCaptain?.personality ?? "Leadership group"} · support the captain on matchday</small></label></div><div className="dressing-room-footer"><span><Users size={14} /> {leadership.connections.length} active XI connection{leadership.connections.length === 1 ? "" : "s"}</span><span className={leadership.tension >= 45 ? "tension-high" : ""}>Dressing-room tension · {leadership.tension}%</span><span>Match influence · {leadership.matchImpact >= 0 ? "+" : ""}{leadership.matchImpact.toFixed(1)}</span></div>{leadership.connections.length > 0 && <div className="connection-list">{leadership.connections.map((connection) => { const first = allPlayers.find((player) => player.id === connection.playerId); const second = allPlayers.find((player) => player.id === connection.linkedPlayerId); return <span key={`${connection.playerId}-${connection.linkedPlayerId}`}><b>{connection.type}</b> · {first?.name} ↔ {second?.name}</span>; })}</div>}</section>}
    {panel === "selection" && <section className="matchday-selection-panel squad-workspace-panel"><div className="matchday-selection-head"><div><p className="eyebrow">MATCHDAY SELECTION</p><h2>Choose your XI · {career.formation}</h2><span>Each shirt has a clear position selector. Swapping an occupied shirt moves the outgoing player to the shirt you picked.</span></div><div className="matchday-shape-preview"><FormationMini formation={career.formation} /><strong>{selectedPlayers.length} / 11</strong><small>FIT STARTERS</small><button className="button button-secondary button-small" onClick={autoSelectXI}><Sparkles size={14} /> Auto select</button></div></div><div className="matchday-xi-layout"><MatchdaySelectionPitch career={career} /><StartingXISelector career={career} setCareer={setCareer} /></div><div className="matchday-selection-footer"><span><Users size={14} /> {Math.max(0, allPlayers.filter((player) => player.age >= 16).length - selectedPlayers.length)} other senior players available</span><span>Selection is saved with this career</span></div></section>}

    {panel === "squad" && <section className="panel squad-roster-card-section squad-roster-table-section" aria-label={`${squadGroup} squad list`}><div className="squad-roster-card-heading"><div><p className="eyebrow">REGISTERED {squadGroup.toUpperCase()}</p><h2>{players.length} {filter === "All players" ? "players" : filter + " players"}</h2></div><details className="squad-filter-disclosure"><summary>Filters &amp; Sort</summary><div className="squad-roster-filters" role="group" aria-label={`Filter ${squadGroup.toLowerCase()} players`}>{["All players","GK","SGK","DL","DC","WCB","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"].map((tab) => <button type="button" key={tab} aria-pressed={filter === tab} className={filter === tab ? "selected" : ""} onClick={() => { setFilter(tab); setPage(0); }}>{tab}</button>)}</div><div className="squad-sort-tools squad-extra-filters"><label>Player name<input type="search" placeholder="Search squad" value={rosterSearch} onChange={e=>{setRosterSearch(e.target.value);setPage(0);}}/></label><label>Nationality<select value={nationFilter} onChange={e=>{setNationFilter(e.target.value);setPage(0);}}><option>Any</option>{[...new Set(groupPlayers.map(p=>p.nationality).filter((n): n is string=>Boolean(n)))].sort().map(n=><option key={n}>{n}</option>)}</select></label>{([["Availability",availabilityFilter,setAvailabilityFilter,["Any","Available","Unavailable"]],["Contract",contractFilter,setContractFilter,["Any","One year or less","More than one year"]],["Selection",xiFilter,setXiFilter,["Any","Starting XI","Outside XI"]],["Role familiarity",roleFitFilter,setRoleFitFilter,["Any","70% or above"]]] as const).map(([label,value,set,options])=><label key={label}>{label}<select value={value} onChange={e=>{set(e.target.value);setPage(0);}}>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}{([["Fitness at least",minimumFitness,setMinimumFitness,["Any","70","80","90"]],["Ability at least",minimumAbility,setMinimumAbility,["Any","50","60","70","80"]],["Season goals at least",minimumGoals,setMinimumGoals,["Any","1","5","10","20"]]] as const).map(([label,value,set,options])=><label key={label}>{label}<select value={value} onChange={e=>{set(e.target.value);setPage(0);}}>{options.map(o=><option key={o}>{o}</option>)}</select></label>)}<button type="button" onClick={()=>{setMinimumFitness("Any");setMinimumAbility("Any");setMinimumGoals("Any");setRosterSearch("");setNationFilter("Any");setAvailabilityFilter("Any");setContractFilter("Any");setXiFilter("Any");setRoleFitFilter("Any");setFilter("All players");setPreferredFilter("Any");setCompetentFilter("Any");setPage(0);}}>Clear filters</button></div><div className="squad-sort-tools">{[["Pref. pos.", preferredFilter, setPreferredFilter], ["Other pos.", competentFilter, setCompetentFilter]].map(([label, value, setter]) => <label key={String(label)}>{String(label)}<select aria-label={String(label) === "Pref. pos." ? "Preferred position" : "Competent positions"} value={String(value)} onChange={event => { (setter as (v: string) => void)(event.target.value); setPage(0); }}><option value="Any">Any position</option>{(["GK","SGK","DL","DC","WCB","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"] as const).map(position => <option key={position}>{position}</option>)}</select></label>)}<label>Sort squad<select aria-label="Sort squad players" value={rosterSort} onChange={(event) => { const next = event.target.value as typeof rosterSort; setRosterSort(next); setRosterSortDirection(next === "name" || next === "position" || next === "nationality" ? "asc" : "desc"); }}>{[["ability", "Current ability"], ["value", "Transfer value"], ["age", "Age"], ["position", "Preferred position"], ["competent", "Competent positions"], ["nationality", "Nationality"], ["morale", "Morale"], ["contract", "Contract length"], ["wage", "Weekly wage"], ["fitness", "Fitness"], ["goals","Season goals"], ["assists","Season assists"], ["roleFit","Role familiarity"], ["name", "Name"]].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{rosterSort === "position" ? <label>Position order<select aria-label="Position sort direction" value={rosterSortDirection} onChange={(event) => setRosterSortDirection(event.target.value as "asc" | "desc")}><option value="asc">GK → ST</option><option value="desc">ST → GK</option></select></label> : <button type="button" className="button button-secondary button-small" aria-label="Reverse squad sort order" onClick={() => setRosterSortDirection((direction) => direction === "asc" ? "desc" : "asc")}>{rosterSort === "name" || rosterSort === "nationality" ? rosterSortDirection === "asc" ? "A–Z" : "Z–A" : rosterSortDirection === "asc" ? "Low → high" : "High → low"}</button>}</div></details><label className="squad-view-select">View <select aria-label="Squad table view" value={squadView} onChange={event => changeSquadView(event.target.value as SquadView)}>{Object.keys(SQUAD_VIEWS).map(view => <option key={view}>{view}</option>)}</select></label><span className="squad-selected-count">{career.lineup.length} / 11 selected</span></div><p className="squad-roster-scroll-hint" role="note">Choose a view for focused columns · Drag column edges to resize <span aria-hidden="true">↔</span></p><div className="squad-roster-table-wrap"><table className="squad-roster-table resizable-squad-table" data-focus-view={squadView} style={{ width: SQUAD_VIEWS[squadView].reduce<number>((sum, index) => sum + (columnWidths[index] ?? 105), 0), tableLayout: "fixed" }}><colgroup>{SQUAD_VIEWS[squadView].map(index => <col key={index} style={{ width: columnWidths[index] ?? 105 }} />)}</colgroup><thead><tr>{SQUAD_VIEWS[squadView].map(index=>{const labels=["No.","Player","Pref. Pos.","Comp. Pos.","Age","Nation","CA","PA","Morale","Contract","Weekly wage","Value","Fitness","Actions","Role","Apps","Goals","Assists","Role fit","Foot","Availability"];const keys:Partial<Record<number,typeof rosterSort>>={1:"name",2:"position",3:"competent",4:"age",5:"nationality",6:"ability",7:"potential",8:"morale",9:"contract",10:"wage",11:"value",12:"fitness"};return keys[index] ? sortableRosterHeading(keys[index]!,labels[index]) : <th scope="col" key={index}>{labels[index]}</th>;})}</tr></thead><tbody>{visiblePlayerGroups.map(group=><Fragment key={group.key}>{rosterSort === "position" && <tr className="squad-position-group"><th scope="rowgroup" colSpan={SQUAD_VIEWS[squadView].length}><span>{group.label}</span><b>{group.players.length}</b></th></tr>}{group.players.map(player=>{const selected=career.lineup.includes(player.id);const unavailable=(player.injuryWeeksRemaining??0)>0 || isPlayerSuspendedForUpcomingFixture(career,player);const outgoing=!selected && career.lineup.length>=11 ? allPlayers.find(item=>career.lineup.includes(item.id) && item.position===player.position) ?? allPlayers.find(item=>career.lineup.includes(item.id)) : undefined;const moraleBand=player.morale>=70?"good":player.morale>=48?"steady":"low";const roleOptions=getPlayerRoleOptions(player);const cells:ReactNode[]=[<span className="squad-roster-number">{squadNumberByPlayer.get(player.id)??"—"}</span>,<button type="button" className="squad-roster-table-player" onClick={()=>onPlayerProfile(player.id)}>{player.name}</button>,<span className={"squad-position-tag position-"+player.position.toLowerCase()}>{rosterPosition(player)}</span>,getPlayerDetailedPositions(player).slice(1).map(p=>p.position).join(" · ")||"—",player.age,player.nationality??"Unknown",<strong className="squad-ability-value">{player.overall}</strong>,<span className="squad-potential-value">{player.potential}</span>,<span className={"squad-morale-value morale-"+moraleBand}><i/>{player.morale}</span>,player.contractYears>0?player.contractYears+" yrs":"Expires",MONEY(player.wage),formatPlayerValue(player.value),(player.condition??100)+"%",null,player.role??roleOptions[0],player.seasonStats?.appearances??0,player.seasonStats?.goals??0,player.seasonStats?.assists??0,(player.roleFamiliarity??55)+"%",player.preferredFoot??"Unknown",unavailable?"Unavailable":"Available"];return <tr key={player.id} className={selected?"in-starting-xi":""}>{SQUAD_VIEWS[squadView].map(index=>index===13 ? <Fragment key={index}><td className="squad-row-action-cell"><details className="squad-row-actions"><summary aria-label={`Manage ${player.name}`}>•••</summary><div className="squad-row-action-menu"><button type="button" className="button button-small button-secondary" disabled={!selected && (unavailable || player.age < 16)} title={unavailable ? "Unavailable while injured or suspended" : player.age < 16 ? "Players may enter the senior XI from age 16" : selected ? "Remove from the starting XI" : "Add to the starting XI"} onClick={() => { setCareer(setPlayerSelection(career, player.id)); setNotice(selected ? player.name + " removed from the starting XI." : outgoing ? player.name + " replaces " + outgoing.name + " in the starting XI." : player.name + " added to the starting XI."); }}>{selected ? "Remove from XI" : unavailable ? "Unavailable" : career.lineup.length >= 11 ? "Replace starter" : "Add to XI"}</button><label>Playing role<select className="compact-select" value={player.role ?? roleOptions[0]} onChange={(event) => setRole(player.id, event.target.value)}>{roleOptions.map((option) => <option key={option}>{option}</option>)}</select></label><label>Training focus<select className="compact-select" value={player.trainingFocus} onChange={(event) => setTraining(player.id, event.target.value)}>{getPlayerTrainingOptions(player).map((option) => <option key={option}>{option}</option>)}</select></label><button type="button" className="button button-small button-secondary" onClick={() => setContractPlayerId(player.id)} disabled={player.age < 16 || !canOpenContractTalks(career, player.id)}>{player.contractYears <= 1 ? "Renew contract" : "Contract"}</button></div></details></td></Fragment> : <td key={index}>{cells[index]}</td>)}</tr>;})}</Fragment>)}</tbody></table>{visiblePlayers.length === 0 && <p className="squad-roster-empty">No players match this position filter.</p>}</div><div className="squad-roster-pagination"><span>Showing {visiblePlayers.length} of {players.length} players · Select a name to open the full player profile.</span><button type="button" className="button button-small button-secondary" disabled={page === 0} aria-label="Previous squad page" onClick={() => setPage((value) => Math.max(0, value - 1))}><ChevronLeft size={14} /> Previous</button><span>{page + 1} / {pageCount}</span><button type="button" className="button button-small button-secondary" disabled={page >= pageCount - 1} aria-label="Next squad page" onClick={() => setPage((value) => Math.min(pageCount - 1, value + 1))}>Next <ChevronRight size={14} /></button></div></section>}{panel === "numbers" && <SquadNumbers career={career} setCareer={setCareer} />}{panel === "loans" && <ActiveLoans career={career} setCareer={setCareer} onMessage={(message) => setNotice(message)} />}{contractPlayer && <ContractNegotiation career={career} player={contractPlayer} setCareer={setCareer} onClose={() => setContractPlayerId(null)} onAccepted={(message) => setNotice(message)} />}{loanPlayerId && <PlayerLoanNegotiation career={career} playerId={loanPlayerId} direction="send" setCareer={setCareer} onClose={() => setLoanPlayerId(null)} onAccepted={(message) => setNotice(message)} />}</div>;
}

function PlayerReplacementPicker({ players, slot, lineup, bench, unavailable, onSelect, label }: {
  players: Player[]; slot: DetailedPosition | Position; lineup: string[]; bench: string[];
  unavailable: (player: Player) => boolean; onSelect: (id: string) => void; label: string;
}) {
  const [query, setQuery] = useState("");
  const candidates = players.map(player => ({
    player,
    positions: getPlayerDetailedPositions(player),
    unavailable: unavailable(player),
  })).map(item => ({
    ...item,
    fit: item.positions.find(position => position.position === slot)?.proficiency
      ?? (slot === item.player.position ? 90 : 0),
  })).filter(({ player, positions }) => (player.name + " " + positions.map(p => p.position).join(" ")).toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(a.unavailable) - Number(b.unavailable) || b.fit - a.fit || b.player.overall - a.player.overall);
  return <div className="selection-replacement-list" aria-label={label}>
    <label className="replacement-search">Find a player<input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Name or position" /></label>
    <small>{candidates.length} players · best positional fit first</small>
    <div className="replacement-results">{candidates.map(({ player, positions, fit, unavailable: blocked }) => <button type="button" key={player.id} disabled={blocked} onClick={() => onSelect(player.id)}>
      <span>{player.name}<small>{positions.map(item => item.position).join(" / ")}{blocked ? " · Unavailable" : ""}</small></span>
      <b>{lineup.includes(player.id) ? "XI" : bench.includes(player.id) ? "BENCH" : fit ? fit + "% fit" : player.overall + " OVR"}</b>
    </button>)}</div>
    {!candidates.length && <small>No matching players.</small>}
  </div>;
}

function MatchdaySelectionPitch({ career }: { career: Career }) {
  const squad = getUserPlayers(career);
  const slots = getFormationSlots(career.formation);
  const rows = [...formationLines(career.formation)].reverse();
  let slotIndex = 0;
  const indexedRows = rows.map(row => row.map(() => slotIndex++));
  return <div className="matchday-selection-pitch">
    <svg viewBox="0 0 300 420" role="img" aria-label={`Selected ${career.formation} starting eleven`}>
      <defs><pattern id="matchday-grass" width="300" height="60" patternUnits="userSpaceOnUse"><rect width="300" height="60" fill="#21563d"/><rect width="300" height="30" fill="#285f43"/></pattern></defs>
      <rect x="2" y="2" width="296" height="416" rx="8" fill="url(#matchday-grass)" stroke="#8eb99d" />
      <g fill="none" stroke="#b9d4b8" strokeOpacity=".65" strokeWidth="1.4"><path d="M2 210H298M87 2v54h126V2M120 2v22h60V2M87 418v-54h126v54M120 418v-22h60v22"/><circle cx="150" cy="210" r="32"/></g>
      {indexedRows.flatMap((row, r) => row.map((index, col) => {
        const x = 150 + (col - (row.length - 1) / 2) * Math.min(65, 260 / Math.max(1, row.length));
        const y = 380 - r * (350 / Math.max(1, rows.length - 1));
        const player = squad.find(p => p.id === career.lineup[index]);
        const surname = player?.name.split(" ").at(-1) ?? "Empty";
        return <g key={index}><circle cx={x} cy={y} r="12" fill="#26364b" stroke="#e4c568" strokeWidth="2"/><text x={x} y={y+4} textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">{player?.overall ?? slots[index]}</text><rect x={x-30} y={y+14} width="60" height="15" rx="3" fill="#10202d"/><text x={x} y={y+25} textAnchor="middle" fill="#fff" fontSize="9">{surname.length > 10 ? surname.slice(0,9) + "…" : surname}</text></g>;
      }))}
    </svg>
    <small>Starting XI · {career.formation}</small>
  </div>;
}

function StartingXISelector({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const squad = getUserPlayers(career).filter((player) => player.age >= 16);
  const slots = getFormationSlots(career.formation);
  const positionalReport = getLineupPositionReport(career, slots.map((_, index) => squad.find((player) => player.id === career.lineup[index]) ?? null));
  return <div className="starting-xi-slots" aria-label={`Starting eleven selection for ${career.formation}`}>
    {slots.map((position, index) => {
      const playerId = career.lineup[index] ?? "";
      const player = squad.find((item) => item.id === playerId);
      const positionalAssessment = positionalReport.players.find((assessment) => assessment.playerId === player?.id);
      const number = slots.slice(0, index + 1).filter((slot) => slot === position).length;
      const label = `${position}${slots.filter((slot) => slot === position).length > 1 ? ` ${number}` : ""}`;
      return <div className="starting-xi-slot" key={`${position}-${index}`}>
        <span className={`player-position position-${position.toLowerCase()}`}>{position}</span>
        <span className="starting-xi-slot-detail"><strong>{label}</strong><small>{player ? `${player.overall} OVR · ${player.role ?? position}` : "Select a player"}</small>{player && <span className={`starting-xi-fit ${positionalAssessment?.mismatchSeverity ? "is-mismatch" : ""}`} title="Positional suitability affects team performance, not the player's OVR">{positionalAssessment?.detailedPosition ? `${positionalAssessment.detailedPosition} · ${positionalAssessment.fit}% fit` : positionalAssessment?.mismatchSeverity ? `Natural ${player.position} · fit ${positionalAssessment.fit}%` : "Natural position · fit 100%"}</span>}</span>
        <select aria-label={`${label} starting player`} value={playerId} onChange={(event) => { if (event.target.value) setCareer(setPlayerInLineupSlot(career, index, event.target.value)); }}>
          <option value="">Choose player…</option>
          {squad.map((option) => {
            const unavailable = (option.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career, option);
            const reason = isPlayerSuspendedForUpcomingFixture(career, option) ? " · suspended" : (option.injuryWeeksRemaining ?? 0) > 0 ? " · injured" : "";
            return <option key={option.id} value={option.id} disabled={unavailable}>{option.name} · {option.position} · {option.overall}{reason}</option>;
          })}
        </select>
        {player && <select aria-label={`Tactical role for ${player.name}`} value={player.role ?? getPlayerRoleOptions(player)[0]} onChange={event => setCareer(setPlayerRole(career, player.id, event.target.value))}>{getPlayerRoleOptions(player).map(role => <option key={role}>{role}</option>)}</select>}
        {player && <details className="starting-role-detail"><summary>Role Instructions</summary>
          <small>{tacticalRoleGuidance(player.role ?? getPlayerRoleOptions(player)[0])}</small>
          <span>Individual instruction</span><select aria-label={`Individual instruction for ${player.name}`} value={getPlayerIndividualInstruction(career, player.id)} onChange={event => setCareer(setPlayerIndividualInstruction(career, player.id, event.target.value))}>{getPlayerIndividualInstructionOptions(player.position).map(option => <option key={option}>{option}</option>)}</select>
          <small>{getPlayerInstructionAssessment(career, player.id).guidance}</small>
        </details>}
      </div>;
    })}
  </div>;
}

function playerAbilityBand(overall: number) {
  if (overall >= 90) return "Best in world";
  if (overall >= 80) return "World class";
  if (overall >= 70) return "Quality";
  if (overall >= 60) return "Good";
  return "Developing";
}

function tacticalRoleGuidance(role: string) {
  const guidance: Record<string, string> = {
    Goalkeeper: "Stays connected to the goal line, claims crosses and keeps distribution safe.",
    "Sweeper keeper": "Comes beyond the box and starts attacks with distribution.",
    Defender: "Protects the space in front of goal and clears danger before joining play.",
    "Centre-back": "Protects the central lane and wins aerial and ground duels.",
    "Ball-playing defender": "Steps into midfield and looks for progressive passes.",
    "Full-back": "Defends the flank and supports the wide player in possession.",
    "Wing-back": "Provides high, wide runs and recovers quickly after turnovers.",
    Midfielder: "Connects the lines, offers a passing angle and supports both phases.",
    "Holding midfielder": "Screens the defence and keeps the first pass simple.",
    "Box-to-box": "Carries between both boxes and presses second balls.",
    Playmaker: "Finds pockets of space to create chances and switch play.",
    "Wide midfielder": "Holds width, tracks the opposing flank and delivers crosses.",
    Forward: "Stretches the back line, attacks the box and leads the first press.",
    "Pressing forward": "Leads the press and closes defenders before they can build.",
    "Target forward": "Holds the ball up and brings runners into attacks.",
    "Inside forward": "Starts wide and attacks the space beside the centre-backs.",
  };
  return guidance[role] ?? "Fulfils the core duties of this position.";
}

function SquadInjurySummary({ players }: { players: Player[] }) {
  const unavailable = players.filter((player) => (player.injuryWeeksRemaining ?? 0) > 0 || (player.suspensionMatchesRemaining ?? 0) > 0)
    .sort((a, b) => (b.suspensionMatchesRemaining ?? 0) - (a.suspensionMatchesRemaining ?? 0) || (b.injuryWeeksRemaining ?? 0) - (a.injuryWeeksRemaining ?? 0));
  if (!unavailable.length) return null;
  return <section className="squad-injury-summary" aria-label="Unavailable players"><strong>Medical &amp; discipline · {unavailable.length}</strong><div>{unavailable.map((player) => <span key={player.id}><b>{player.name}</b> · {(player.suspensionMatchesRemaining ?? 0) > 0 ? `Suspended · ${player.suspensionMatchesRemaining} match${player.suspensionMatchesRemaining === 1 ? "" : "es"} remaining` : `${player.injury ?? "Injury assessment"} · ${player.injuryWeeksRemaining} week${player.injuryWeeksRemaining === 1 ? "" : "s"}`}</span>)}</div></section>;
}

function ActiveLoans({ career, setCareer, onMessage }: { career: Career; setCareer: (career: Career) => void; onMessage: (message: string) => void }) {
  const loans = getActivePlayerLoans(career);
  if (!loans.length) return null;
  return <section className="panel active-loans-panel"><div className="transfer-window-heading"><div><p className="eyebrow">TEMPORARY SQUAD MOVES</p><h2>Active loans</h2><span>Parent clubs keep the contract; the borrowing club pays the agreed wage share.</span></div><strong>{loans.length}<small>ACTIVE</small></strong></div><div className="active-loans-list">{loans.map((loan) => {
    const player = career.players.find((item) => item.id === loan.playerId);
    const incoming = loan.loanClubId === career.clubId;
    const otherClub = incoming ? loan.parentClubName : loan.loanClubName;
    const report = getPlayerLoanMonitoringReport(career, loan);
    const appearances = report?.appearances ?? loan.appearances ?? 0;
    const goals = report?.goals ?? loan.goals ?? 0;
    const optionAffordable = Boolean(loan.purchaseOptionFee && getClub(career).balance >= loan.purchaseOptionFee && getClub(career).transferBudget >= loan.purchaseOptionFee);
    const developmentLabel = report?.developmentChange === null || !report ? "Baseline pending" : `${report.developmentChange > 0 ? "+" : ""}${report.developmentChange} OVR`;
    const healthLabel = report?.injuryWeeksRemaining ? `${report.injury ?? "Injury"} · ${report.injuryWeeksRemaining}w` : "Fit";
    const statusLabel = report?.status === "review" ? "Review needed" : report?.status === "early" ? "Early loan" : "On track";
    return <article className="active-loan-card" key={loan.id}><PlayerPortrait id={loan.playerId} name={loan.playerName} age={player?.age ?? 24} /><div className="active-loan-summary"><small>{incoming ? "LOANED IN FROM" : "LOANED OUT TO"} · {otherClub}</small><strong>{loan.playerName}</strong><span>{appearances} apps · {goals} goals · {loan.wageContributionPercent}% wages · returns after MD {loan.endRound}{loan.expectedPlayingTime ? ` · ${loan.expectedPlayingTime}${loan.expectedPosition ? ` at ${loan.expectedPosition}` : ""}` : ""}{loan.purchaseOptionFee ? ` · option ${formatPlayerValue(loan.purchaseOptionFee ?? 0)}` : ""}</span>{report && <details className="loan-monitoring-details"><summary><span>Loan progress report</span><b className={`loan-monitoring-status ${report.status}`}>{statusLabel}</b></summary><div className="loan-monitoring-report"><div className="loan-monitoring-metrics"><span>Appearances<strong>{report.appearances} / ~{Math.round(report.expectedAppearances)}</strong><small>expected by now</small></span><span>Development<strong>{developmentLabel}</strong><small>since the move</small></span><span>Morale<strong>{report.morale}/100</strong><small>current wellbeing</small></span><span>Fitness<strong>{healthLabel}</strong><small>medical status</small></span></div><p><b>Training</b> · {report.trainingFocus} plan · borrower environment {report.trainingQuality}/100</p><div className={`loan-monitoring-advice ${report.status}`}><strong>{report.recommendationTitle}</strong><span>{report.recommendation}</span></div></div></details>}</div><div className="active-loan-actions">{incoming && loan.purchaseOptionFee && <button type="button" className="button button-small button-primary" disabled={!optionAffordable} title={optionAffordable ? "Exercise the agreed permanent transfer option" : "The club needs enough cash and transfer budget to exercise this option"} onClick={() => { const next = exercisePlayerLoanPurchaseOption(career, loan.id); if (next !== career) { setCareer(next); onMessage(`${loan.playerName} joined permanently for ${formatPlayerValue(loan.purchaseOptionFee ?? 0)}.`); } }}>{optionAffordable ? "Make permanent" : "Option · funds needed"}</button>}<button type="button" className="button button-small button-secondary" onClick={() => { const next = endPlayerLoan(career, loan.id); if (next !== career) { setCareer(next); onMessage(incoming ? `${loan.playerName} returned to ${loan.parentClubName}.` : `${loan.playerName} was recalled from ${loan.loanClubName}.`); } }}>{incoming ? "Return early" : "Recall player"}</button></div></article>;
  })}</div></section>;
}
function HistoricalPlayerProfile({ player, onClose }: { player: PreCareerPlayerSeason; onClose: () => void }) {
  const careerSeasons = [...player.careerHistory].reverse();
  return <div className="modal-backdrop player-profile-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card player-profile-modal historical-player-modal" role="dialog" aria-modal="true" aria-labelledby="player-profile-title"><button className="modal-close" aria-label="Close player profile" onClick={onClose}><X size={18} /></button>
    <div className="player-profile-hero"><div className="profile-player-avatar"><PlayerPortrait id={player.id} name={player.name} age={player.age} size="large" /></div><div className="profile-identity"><p className="eyebrow">HISTORIC PLAYER DOSSIER · {player.country.toUpperCase()}</p><h2 id="player-profile-title">{player.name}</h2><p>{getClubDirectoryLabel(player.clubName)} · Age {player.age} · {player.position}</p><div className="profile-bio-facts"><span><small>SEASON</small><b>{player.yearLabel}</b></span><span><small>COMPETITION</small><b>{player.leagueName}</b></span><span><small>SHIRT</small><b>No. {player.shirtNumber}</b></span></div></div><div className="profile-ovr"><small>SEASON</small><strong>{player.performanceScore}</strong><span>PERFORMANCE</span></div></div>
    <div className="profile-section-heading"><div><p className="eyebrow">ARCHIVED SEASON STATISTICS</p><h3>{getClubDirectoryLabel(player.clubName)} · {player.yearLabel}</h3></div><span>RESULT-LEDGER LINKED</span></div>
    <div className="profile-stat-grid historic-player-stat-grid">{[["Appearances", player.appearances], ["Goals", player.goals], ["Assists", player.assists], ["Clean sheets", player.cleanSheets]].map(([label, value]) => <div key={String(label)}><strong>{value}</strong><span>{label}</span></div>)}</div>
    <div className="profile-section-heading historical-career-heading"><div><p className="eyebrow">HISTORICAL CAREER TO DATE</p><h3>{player.careerSeasons} archived seasons · age {player.age}</h3></div><span>IDENTITY TRACKED</span></div>
    <div className="profile-stat-grid historic-player-stat-grid">{[["Career apps", player.careerAppearances], ["Career goals", player.careerGoals], ["Career assists", player.careerAssists], ["Career clean sheets", player.careerCleanSheets], ["Seasons", player.careerSeasons]].map(([label, value]) => <div key={String(label)}><strong>{Number(value).toLocaleString("en-GB")}</strong><span>{label}</span></div>)}</div>
    <div className="profile-section-heading historical-career-heading"><div><p className="eyebrow">CLUB JOURNEY</p><h3>{careerSeasons.length} season records</h3></div><span>{new Set(careerSeasons.map((season) => season.clubId)).size} clubs</span></div>
    <div className="profile-history-list historical-player-journey">{careerSeasons.map((season, index) => {
      const previous = careerSeasons[index + 1];
      const changedClub = Boolean(previous && previous.clubId !== season.clubId);
      return <article className="profile-history-row" key={`${season.season}-${season.clubId}`}><i /><div><strong>{getClubDirectoryLabel(season.clubName)}{changedClub ? <em className="historical-transfer-tag">NEW CLUB</em> : null}</strong><small>{season.country} · {season.leagueName} · Age {season.age} · {season.yearLabel}{changedClub && previous ? ` · Joined from ${getClubDirectoryLabel(previous.clubName)}` : ""}</small></div><span>{season.appearances} apps<br />{season.goals} goals · {season.assists} assists</span></article>;
    })}</div>
    {player.cupHistory.length > 0 && <><div className="profile-section-heading historical-career-heading"><div><p className="eyebrow">NATIONAL CUP RECORD</p><h3>{player.cupHistory.reduce((sum, season) => sum + season.appearances, 0)} appearances · {player.cupHistory.reduce((sum, season) => sum + season.goals, 0)} goals</h3></div><span>{player.cupHistory.length} SEASONS</span></div><div className="profile-history-list historical-player-journey">{player.cupHistory.map((season) => <article className="profile-history-row" key={`${season.season}-${season.competition}`}><i /><div><strong>{season.competition}</strong><small>{getClubDirectoryLabel(season.clubName)} · {season.country} · {season.leagueName} · {season.yearLabel}</small></div><span>{season.appearances} apps<br />{season.goals} goals · {season.assists} assists</span></article>)}</div></>}
    <p className="profile-empty-note historical-player-source-note">Season goals and assists are attached to archived match scorelines. Players keep their identity when retained or transferred between clubs in the same country; the season-by-season record follows that journey.</p>
    <div className="profile-footer"><span>POSITION <strong>{player.position}</strong></span><button className="button button-secondary button-small" onClick={onClose}>Close profile</button></div>
  </section></div>;
}

function PlayerProfile({ career, setCareer, setView, player, report, known, onOpenPlayer, onClose }: { career: Career; setCareer: (career: Career) => void; setView: (view: View) => void; player: Player; report: ReturnType<typeof getScoutingReport>; known: boolean; onOpenPlayer: (playerId: string) => void; onClose: () => void }) {
  const attributes = player.attributes;
  const positionPreferences = known ? getPlayerPositionPreferences(player) : [];
  const activePositionTraining = player.trainingFocus.startsWith("Position: ") ? player.trainingFocus.slice("Position: ".length) as Position : "";
  const positionTrainingOptions = [...new Set([...getPlayerTrainingOptions(player).filter((option) => option.startsWith("Position: ")), ...(activePositionTraining ? [`Position: ${activePositionTraining}`] : [])])]
    .map((option) => option.slice("Position: ".length) as Position);
  const positionTrainingIntensity: PositionTrainingIntensity = player.positionTrainingIntensity ?? "Focused";
  const positionTrainingEnvironment = player.clubId === career.clubId ? getPositionTrainingEnvironment(career, player) : 1;
  const positionConversion = activePositionTraining ? getPositionConversionAssessment(player, activePositionTraining, positionTrainingIntensity, positionTrainingEnvironment) : null;
  const coachConversionRecommendation = getCoachPositionConversionRecommendation(player, positionTrainingEnvironment);
  const conversionPlayerFeedback = positionConversion ? getPositionConversionPlayerFeedback(player, positionConversion.target, positionConversion) : null;
  const rolePreferences = known ? getPlayerRolePreferences(player) : [];
  const footProfile = getPlayerFootProfile(player);
  const trainingSummary = getPlayerTrainingSummary(player);
  const relationshipMemory = getPlayerRelationshipMemory(career, player.id);
  const careerStats: PlayerStats = player.careerStats ?? { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, minutes: 0 };
  const seasonStats: PlayerStats = player.seasonStats ?? { appearances: 0, goals: 0, assists: 0, cleanSheets: 0, minutes: 0 };
  const cupHistory = getDomesticCupPlayerHistory(career, player.id);
  const continentalCupHistory = getContinentalCupPlayerHistory(career, player.id);
  const rating = (key: keyof PlayerAttributes) => { const value = attributes?.[key] ?? 0; return report && player.clubId !== career.clubId && report.attributeOffset !== undefined && report.estimatedAttributes ? estimateScoutedAttribute(player.id, key, value, { attributeOffset: report.attributeOffset, confidence: report.confidence ?? 60, estimatedAttributes: report.estimatedAttributes }) : value; };
  const [attributePosition,setAttributePosition] = useState<DetailedPosition | "Natural">("Natural");
  const attributeReview = positionAttributeReview(player, key=>known && attributes?.[key] !== undefined ? rating(key) : undefined, attributePosition === "Natural" ? getPlayerDetailedPositions(player)[0]?.position : attributePosition);
  const groups = ATTRIBUTE_GROUPS;
  const dateOfBirth = player.dateOfBirth ? new Date(`${player.dateOfBirth}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "Unknown";
  const history = player.clubHistory ?? [];
  const academyHistory = player.academyHistory ?? [];
  const attributeSeasonHistory = player.seasonAttributeHistory ?? [];
  const [selectedDevelopmentSeason, setSelectedDevelopmentSeason] = useState<number | null>(null);
  const [showTransferNegotiation, setShowTransferNegotiation] = useState(false);
  const [contractOnly, setContractOnly] = useState(false);
  const [showLoanApproach, setShowLoanApproach] = useState(false);
  const [profileActionNotice, setProfileActionNotice] = useState("");
  const [showScoutingOptions, setShowScoutingOptions] = useState(false);
  const selectedDevelopmentRecord = attributeSeasonHistory.find((entry) => entry.season === selectedDevelopmentSeason) ?? attributeSeasonHistory.at(-1);
  const familyParent = player.parentPlayerId ? career.players.find((candidate) => candidate.id === player.parentPlayerId) : null;
  const familyChildren = (player.childrenPlayerIds ?? []).map((id) => career.players.find((candidate) => candidate.id === id)).filter((candidate): candidate is Player => Boolean(candidate));
  const activeHistory = history.find((record) => record.toSeason === null);
  const currentClub = player.retired ? "Retired" : activeHistory?.clubId
    ? getClub(career, activeHistory.clubId).name
    : player.clubId ? getClub(career, player.clubId).name : activeHistory?.clubName ?? "Unattached";
  const reportedOverall = report?.currentAbility ?? player.overall;

  const ownsProfessionalism = player.clubId === career.clubId || player.retiredFromClubId === career.clubId;
  const professionalism = player.professionalism ?? 55;
  const professionalismLabel = professionalism >= 85 ? "Exceptional habits" : professionalism >= 70 ? "Professional" : professionalism < 50 ? "Needs structure" : "Developing standards";
  const scoutingAssignment = getScoutingAssignment(career, player.id);
  const scoutingDays = scoutingAssignment ? getScoutingDaysRemaining(career, player.id) : 0;
  const playerTrial = getPlayerTrial(career, player.id);
  const trialDays = playerTrial ? getPlayerTrialDaysRemaining(career, playerTrial) : 0;
  const shortlisted = (career.scoutingShortlistPlayerIds ?? []).includes(player.id);
  const canScoutPlayer = !scoutingAssignment && !player.retired && player.clubId !== career.clubId && !career.unemployed && !career.ownershipCareer;
  const canTrialPlayer = !known && player.clubId === null && !player.retired && player.age >= 5 && player.age <= 20 && !career.unemployed && !career.ownershipCareer;
  const jumpToProfileSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const startProfileTrial = () => {
    const next = startPlayerTrial(career, player.id);
    if (next !== career) setCareer(next);
  };
  const toggleProfileShortlist = () => setCareer(toggleScoutingShortlist(career, player.id));
  if (player.age < 16) {
    const assessment = academyDevelopmentAssessment(player.id, player.age, player.overall);
    return <div className="modal-backdrop player-profile-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card player-profile-modal" role="dialog" aria-modal="true" aria-label={`${player.name} development profile`}>
        <button className="modal-close" aria-label="Close player profile" onClick={onClose}><X size={18} /></button>
        <div className="player-profile-hero"><div className="profile-player-avatar"><PlayerPortrait id={player.id} name={player.name} age={player.age} size="large" /></div>
          <div className="profile-identity"><p className="eyebrow">YOUTH DEVELOPMENT</p><h2>{player.name}</h2><p>{currentClub} · Age {player.age} · {academyAgeGroup(player.age)}</p><p>{player.nationality ?? "Nationality unknown"}</p></div></div>
        <section className="profile-data-panel"><h3>Development assessment</h3><p>{known ? `${assessment.phase} · ${player.trainingFocus} programme` : "A scouting assessment is required to view development details."}</p>
          {known && <div className="profile-attribute-group">{([["Ball skills", assessment.ballSkills], ["Movement", assessment.movement], ["Decisions", assessment.decisions], ["Teamwork", assessment.teamwork]] as const).map(([label, value]) =>
            <div className="profile-attribute-row" key={label}><span>{label}</span><i><b style={{ width: `${value}%` }} /></i><strong>{value}</strong></div>)}</div>}
        </section>{player.clubId === career.clubId && !career.ownershipCareer && <section className="profile-listing-control"><label>Recruitment Status <select value={player.transferListed ? "Transfer listed" : player.loanListed ? "Loan listed" : "Available"} onChange={e => setCareer(setPlayerMarketListing(career,player.id,e.target.value as "Available" | "Transfer listed" | "Loan listed"))}><option>Available</option><option>Transfer listed</option><option>Loan listed</option></select></label></section>}<YouthGuardianAction career={career} playerId={player.id} setCareer={setCareer} />
        <section className="profile-data-panel"><h3>Development history</h3>{academyHistory.length ? academyHistory.map((entry, index) => <p key={index}>{entry.season <= 0 ? `${2025 + entry.season}/${String(2026 + entry.season).slice(-2)}` : `Season ${entry.season}`} · Age {entry.age} · {entry.squadLevel}</p>) : <p>No previous registrations recorded.</p>}</section>
      </section></div>;
  }
  return <div className="modal-backdrop player-profile-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal-card player-profile-modal" role="dialog" aria-modal="true" aria-labelledby="player-profile-title"><button className="modal-close" aria-label="Close player profile" onClick={onClose}><X size={18} /></button>
    {player.clubId === career.clubId && !career.ownershipCareer && !player.retired && <PlayerConversation career={career} playerId={player.id} name={player.name} setCareer={setCareer} />}
    {player.clubId === career.clubId && !career.ownershipCareer && <div className="analytics-context"><BarChart3 size={15} /><button onClick={() => { onClose(); setView("analytics"); }}>Open Data Analytics Centre <ChevronRight size={14} /></button></div>}
    <div className="player-profile-hero"><div className="profile-player-avatar"><PlayerPortrait id={player.id} name={player.name} age={player.age} size="large" /></div><div className="profile-identity"><p className="eyebrow">{player.retired ? "CAREER RECORD · RETIRED" : `PLAYER DOSSIER · ${player.nationality ?? "English"}`}</p><h2 id="player-profile-title">{player.name}</h2><p>{currentClub} · {getPlayerDetailedPositions(player).map(({ position }) => position).join(" / ")} · Age {player.age} · {player.squadLevel ?? "First team"}</p><div className="profile-bio-facts"><span><small>DATE OF BIRTH</small><b>{dateOfBirth}</b></span><span><small>BIRTHPLACE</small><b>{player.birthPlace ?? "Unknown"}</b></span><span><small>CONTRACT</small><b>{player.retired ? "Career ended" : player.clubId ? (player.contractYears > 0 ? `${player.contractYears} years` : "Contract expired") : player.age < 18 ? "Unattached youth" : "Free agent"}</b></span></div></div><div className="profile-ovr"><small>OVR</small><strong>{known ? reportedOverall : "—"}</strong><span>{player.clubId === career.clubId ? developmentOpinion(player.potential, 75) : developmentOpinion(report?.potential, report?.confidence ?? 0)}</span></div></div>
    {known && player.clubId === career.clubId && !player.retired && <div className="player-overall-progress" aria-label="Current ability progress"><span>{reportedOverall >= player.potential || player.age >= 29 ? "Ability ceiling reached" : `Progress to ${reportedOverall + 1}`}</span><div className="player-overall-meter" role="progressbar" aria-label="Progress towards next ability point" aria-valuenow={reportedOverall >= player.potential || player.age >= 29 ? 100 : Math.round(player.overallProgress ?? 0)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${reportedOverall >= player.potential || player.age >= 29 ? 100 : Math.round(player.overallProgress ?? 0)}%` }} /></div><strong>{reportedOverall >= player.potential || player.age >= 29 ? "At current ceiling" : `${Math.round(player.overallProgress ?? 0)}%`}</strong></div>}    <nav className="player-profile-section-nav" aria-label="Player profile sections"><button type="button" onClick={() => jumpToProfileSection("player-profile-actions")}>Actions</button><button type="button" onClick={() => jumpToProfileSection("player-profile-attributes")}>Attributes</button><button type="button" onClick={() => jumpToProfileSection("player-profile-history")}>History &amp; stats</button></nav>
    {(familyParent || familyChildren.length > 0) && <section className="profile-family-lineage"><div><p className="eyebrow">FOOTBALL FAMILY</p><strong>{player.familyName ?? familyParent?.familyName ?? player.name.split(" ").at(-1)} legacy</strong><span>Academy and senior careers remain linked in this save.</span></div><div className="profile-family-links">{familyParent && <button type="button" onClick={() => onOpenPlayer(familyParent.id)}><small>PARENT</small><b>{familyParent.name}</b><span>{familyParent.retired ? "Career ended" : "Senior player"} · view dossier <ChevronRight size={12} /></span></button>}{familyChildren.map((child) => <button type="button" key={child.id} onClick={() => onOpenPlayer(child.id)}><small>ACADEMY FAMILY</small><b>{child.name}</b><span>{child.squadLevel ?? "Youth pathway"} · age {child.age} · view dossier <ChevronRight size={12} /></span></button>)}</div></section>}
    <YouthGuardianAction career={career} playerId={player.id} setCareer={setCareer} /><section className="profile-action-desk" id="player-profile-actions" aria-label="Player actions"><div><p className="eyebrow">RECRUITMENT DESK</p><h3>Player actions</h3><span>{player.retired ? "This player's playing career has ended." : `Status: ${player.clubId ? getClub(career, player.clubId).name : "Free agent"} · ${player.contractYears ? `${player.contractYears} years remaining` : "no senior contract"}`}</span></div><div className="profile-action-buttons"><button type="button" className="button button-secondary button-small" onClick={() => setShowScoutingOptions(value => !value)} aria-expanded={showScoutingOptions} disabled={Boolean(scoutingAssignment) || (!canScoutPlayer && !(report && player.clubId !== career.clubId && !career.unemployed && !career.ownershipCareer))} title={scoutingAssignment ? `Report arrives in ${scoutingDays} days` : "Commission a scouting assessment"}><Search size={14} />{scoutingAssignment ? `Scouting · ${scoutingDays}d` : report ? "Scout again" : "Scout player"}</button><button type="button" className="button button-secondary button-small" onClick={toggleProfileShortlist} disabled={player.retired} aria-pressed={shortlisted}><Star size={14} />{shortlisted ? "On watchlist" : "Add to watchlist"}</button><button type="button" className="button button-secondary button-small" onClick={() => { setProfileActionNotice("The approach desk is open. A formal proposal is needed before the club or representative can respond."); setShowTransferNegotiation(true); }} disabled={player.retired || player.clubId === career.clubId || career.unemployed || Boolean(career.ownershipCareer)}><Handshake size={14} />Ask agent / approach</button><button type="button" className="button button-primary button-small" onClick={() => { setProfileActionNotice(""); setShowTransferNegotiation(true); }} disabled={player.retired || player.clubId === career.clubId || career.unemployed || Boolean(career.ownershipCareer)}><Coins size={14} />{player.clubId && player.contractYears > 0 ? "Make transfer bid" : "Offer contract"}</button>{!player.retired && !career.unemployed && !career.ownershipCareer && player.clubId !== career.clubId && (!player.clubId || player.contractYears <= 1) && <button type="button" className="button button-secondary button-small" onClick={() => { setContractOnly(true); setShowTransferNegotiation(true); }}>Send contract offer</button>}<button type="button" className="button button-secondary button-small" onClick={() => setShowLoanApproach(true)} disabled={!known || player.retired || !player.clubId || player.clubId === career.clubId || career.unemployed || Boolean(career.ownershipCareer)}><BriefcaseBusiness size={14} />Loan approach</button><button type="button" className="button button-secondary button-small" onClick={startProfileTrial} disabled={!canTrialPlayer || Boolean(playerTrial)} title={playerTrial ? `Trial in ${trialDays} days remaining` : "Offer a trial to an unattached player aged 5–20"}><Check size={14} />{playerTrial ? `Trial · ${trialDays}d` : "Offer trial"}</button></div>{showScoutingOptions && !scoutingAssignment && <ScoutingDetailControls career={career} playerId={player.id} repeat={Boolean(report)} setCareer={(next) => { setCareer(next); setShowScoutingOptions(false); }} />}{profileActionNotice && <p className="profile-action-notice" role="status">{profileActionNotice}</p>}</section>
    {report?.confidence !== undefined && player.clubId !== career.clubId && <section className="profile-data-panel scouting-observation"><div className="profile-section-heading"><div><p className="eyebrow">SCOUTING ASSESSMENT</p><h3>Scout’s report</h3></div><span>{report.confidence}% CONFIDENCE</span></div><div className="scouting-observation-grid"><div><strong>Strengths</strong><p>{report.strengths?.join(", ") || "Further observation required"}</p></div><div><strong>Weaknesses</strong><p>{report.weaknesses?.join(", ") || "Further observation required"}</p></div><div><strong>Personality</strong><p>{report.personalityObservation}</p></div><div><strong>Tactical fit</strong><p>{report.tacticalSuitability}</p></div><div><strong>Injury outlook</strong><p>{report.injuryConcerns}</p></div><div><strong>Development</strong><p>{report.developmentAdvice}</p></div><div><strong>Character assessment</strong><p>{report.characterAssessment ?? "Further observation required"}</p></div><div><strong>Recruitment recommendation</strong><p>{report.recommendation ?? "Monitor"}</p></div><div><strong>Estimated financial demand</strong><p>{MONEY(report.financialDemand ?? 0)}</p></div></div>
      <details><summary>Previous Scout Assessments</summary>{(career.scoutingReports ?? []).filter(r => r.playerId === player.id && r.clubId === career.clubId && (!r.availableDate || r.availableDate <= (career.calendarDate ?? "9999-12-31"))).slice().reverse().map(r => {
        const assignment = career.scoutingAssignments?.find(a => a.playerId === r.playerId && a.availableDate === r.availableDate && a.clubId === r.clubId);
        return <p key={r.id}><strong>{assignment?.scoutName ?? "Club scout"}</strong> · {r.availableDate ?? r.season} · Ability {r.currentAbility} · {r.confidence ?? "—"}% confidence · {r.recommendation ?? "Monitor"}</p>;
      })}</details><small>Ratings and value are estimates. A further assessment can improve confidence.</small></section>}
    {!known ? <div id="player-profile-attributes" className="profile-scout-lock"><Shield size={18} /><div><strong>Scouting report required</strong><span>Biography and club history are available. Ratings, attributes and potential stay hidden until your club commissions a report.</span></div></div> : <>
      <div className="profile-primary-ratings">{([["PAC", "pace"], ["SHO", "shooting"], ["PAS", "passing"], ["DRI", "dribbling"], ["DEF", "defending"], ["PHY", "physical"]] as [string, keyof PlayerAttributes][]).map(([label, key]) => <div key={key}><strong>{rating(key)}</strong><span>{label}</span></div>)}</div>
      <section className="profile-versatility-panel" aria-label="Position and role profile"><div className="profile-versatility-heading"><div><p className="eyebrow">POSITION &amp; ROLE PROFILE</p><h3>Where this player fits</h3></div><span>{footProfile.preferredFoot}-footed · {footProfile.preferredFlank} side</span></div><div className="profile-position-fit-list">{positionPreferences.map(({ position, proficiency, preferred }) => <div className={`profile-position-fit ${position === player.position ? "natural" : "secondary"}`} key={position}><span>{position}{preferred && position !== player.position ? " · preferred" : position === player.position ? " · natural" : ""}</span><i><b style={{ width: `${proficiency}%` }} /></i><strong>{proficiency}</strong><button type="button" className="profile-preference-toggle" disabled={player.clubId !== career.clubId} aria-pressed={player.preferredPositions?.includes(position) ?? position === player.position} onClick={() => setCareer(setPlayerPositionPreference(career, player.id, position))}>{player.preferredPositions?.includes(position) ? "Saved" : "Prefer"}</button></div>)}</div><div className="profile-role-fit-list"><span>BEST-FIT JOBS</span>{rolePreferences.map(({ role, fit, familiarity }) => <span className="profile-role-fit" key={role}><b>{role}</b><i>{fit} fit · {familiarity}% learned</i><button type="button" className="profile-preference-toggle" disabled={player.clubId !== career.clubId} aria-pressed={player.preferredRoles?.includes(role) ?? false} onClick={() => setCareer(setPlayerRolePreference(career, player.id, role))}>{player.preferredRoles?.includes(role) ? "Saved" : "Prefer"}</button></span>)}</div></section>
      {player.clubId === career.clubId && !player.retired && player.position !== "GK" && player.age >= 14 && player.age < 36 && <section className="profile-position-development" aria-label="Position conversion plan"><div className="profile-position-development-heading"><div><p className="eyebrow">INDIVIDUAL DEVELOPMENT</p><h3>Position conversion</h3><p>Suitability grows through focused matchweek training; attributes set a realistic ceiling.</p></div><span>{positionConversion ? `${positionConversion.currentProficiency} / 70` : "PLAYER PLAN"}</span></div><div className="profile-position-development-controls"><label>Train toward<select className="compact-select" aria-label={`Position conversion plan for ${player.name}`} value={activePositionTraining} onChange={(event) => setCareer(setPlayerTraining(career, player.id, event.target.value ? `Position: ${event.target.value}` : "Balanced"))}><option value="">No conversion plan</option>{positionTrainingOptions.map((position) => <option key={position} value={position}>{position}</option>)}</select></label><label>Workload<select className="compact-select" aria-label={`Position training workload for ${player.name}`} value={positionTrainingIntensity} disabled={!activePositionTraining} onChange={(event) => setCareer(setPlayerPositionTrainingIntensity(career, player.id, event.target.value as PositionTrainingIntensity))}><option value="Steady">Steady · better recovery</option><option value="Focused">Focused · balanced pace</option><option value="Intensive">Intensive · quicker learning, slower recovery</option></select></label></div>{positionConversion ? <><div className="profile-position-development-meter"><div role="progressbar" aria-label={`${activePositionTraining} conversion suitability`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={positionConversion.progressPercent}><i style={{ width: `${positionConversion.progressPercent}%` }} /></div><span>{positionConversion.attributeFit} attribute fit · ceiling {positionConversion.proficiencyCeiling}</span></div><div className="profile-position-development-summary"><strong data-fit={positionConversion.fitBand.toLowerCase()}>{positionConversion.fitBand} fit</strong><span>{positionConversion.sessionsToTarget === null ? "70 fit may not be reachable on current attributes" : positionConversion.sessionsToTarget === 0 ? "Ready to make this the primary position" : `About ${positionConversion.sessionsToTarget} competitive matchweeks to 70`}</span></div><p className="profile-position-development-note">{positionConversion.recommendation} Training facilities and workload change the pace; player trust and interest also influence development.</p>{conversionPlayerFeedback && <p className={`profile-position-development-feedback feedback-${conversionPlayerFeedback.stance}`}><strong>PLAYER RESPONSE</strong>{conversionPlayerFeedback.message}</p>}{positionConversion.readyToConvert && <button type="button" className="button button-secondary button-small" onClick={() => setCareer(setPlayerPrimaryPosition(career, player.id, positionConversion.target))}>Make {activePositionTraining} primary</button>}</> : <div className="profile-position-development-coach"><p className="profile-position-development-note">{coachConversionRecommendation ? `Coach's pick: ${coachConversionRecommendation.target} · ${coachConversionRecommendation.assessment.attributeFit} attribute fit. ${getPositionConversionPlayerFeedback(player, coachConversionRecommendation.target, coachConversionRecommendation.assessment).message}` : "Choose an outfield position to see the coach's attribute assessment and estimated training time."}</p>{coachConversionRecommendation && <button type="button" className="button button-secondary button-small" onClick={() => setCareer(setPlayerTraining(career, player.id, `Position: ${coachConversionRecommendation.target}`))}>Start coach's pick · {coachConversionRecommendation.target}</button>}</div>}</section>}
      <div id="player-profile-attributes" className="profile-section-heading"><div><p className="eyebrow">ATTRIBUTE BREAKDOWN</p><h3>Player ratings</h3></div><span>ALL RATINGS OUT OF 100</span></div>
      {known && seasonStats.minutes > 0 && <div className="profile-output-strip"><div><small>SEASON MINUTES</small><strong>{seasonStats.minutes.toLocaleString("en-GB")}</strong></div><div><small>GOALS / 90</small><strong>{(seasonStats.goals*90/seasonStats.minutes).toFixed(2)}</strong></div><div><small>ASSISTS / 90</small><strong>{(seasonStats.assists*90/seasonStats.minutes).toFixed(2)}</strong></div><div><small>MINUTES / APP</small><strong>{seasonStats.appearances ? Math.round(seasonStats.minutes/seasonStats.appearances) : "—"}</strong></div></div>}
      {known && <div className="profile-position-review"><div><small>POSITION REQUIREMENTS</small><strong>{attributeReview.position} · {attributeReview.score ?? "—"}/100</strong></div><div><small>STRENGTH</small><strong>{attributeReview.strength ? ATTRIBUTE_GROUPS.flatMap(g=>g.items).find(([k])=>k===attributeReview.strength)?.[1] : "Unknown"}</strong></div><div><small>DEVELOPMENT FOCUS</small><strong>{attributeReview.focus ? ATTRIBUTE_GROUPS.flatMap(g=>g.items).find(([k])=>k===attributeReview.focus)?.[1] : "Unknown"}</strong></div><label>Compare position <select aria-label="Compare position attributes" value={attributePosition} onChange={e=>setAttributePosition(e.target.value as DetailedPosition | "Natural")}><option value="Natural">Natural position</option>{(["GK","SGK","DC","WCB","DL","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"] as const).map(p=><option key={p}>{p}</option>)}</select></label><p>Highlighted attributes are key to the selected position.</p></div>}
      {known ? <div className="profile-attribute-groups">{groups.filter(group=>group.title!=="Goalkeeping" || player.position==="GK" || attributeReview.position==="GK" || attributeReview.position==="SGK").map((group) => <section className="profile-attribute-group" key={group.title}><h4>{group.title}</h4>{group.items.map(([key, label]) => <div className={"profile-attribute-row " + (attributeReview.keys.includes(key) ? "position-key-attribute" : "")} key={key}><span title={label}>{label}</span><i><b style={{ width: `${rating(key)}%` }} /></i><strong>{rating(key)}</strong></div>)}</section>)}</div> : <p className="profile-data-panel">Scout this player to reveal attribute assessments.</p>}
      {selectedDevelopmentRecord && <details className="profile-season-development"><summary><span>Season development</span><strong>Season {selectedDevelopmentRecord.season} · OVR {selectedDevelopmentRecord.startOverall} → {selectedDevelopmentRecord.endOverall} ({selectedDevelopmentRecord.endOverall - selectedDevelopmentRecord.startOverall >= 0 ? "+" : ""}{selectedDevelopmentRecord.endOverall - selectedDevelopmentRecord.startOverall})</strong></summary><div className="profile-season-development-body"><label>Season review<select aria-label="Choose a season attribute review" value={selectedDevelopmentRecord.season} onChange={(event) => setSelectedDevelopmentSeason(Number(event.target.value))}>{[...attributeSeasonHistory].reverse().map((entry) => <option key={entry.season} value={entry.season}>Season {entry.season}</option>)}</select></label><div className="profile-season-attribute-grid">{Object.entries(selectedDevelopmentRecord.endAttributes).map(([key, value]) => { const attributeKey = key as keyof PlayerAttributes; const change = selectedDevelopmentRecord.changes[attributeKey] ?? 0; return <div key={key}><span>{key[0].toUpperCase() + key.slice(1)}</span><strong>{selectedDevelopmentRecord.startAttributes[attributeKey]} → {value}</strong><em data-change={change > 0 ? "up" : change < 0 ? "down" : "steady"}>{change > 0 ? "+" : ""}{change}</em></div>; })}</div></div></details>}
      <section className="profile-training-summary"><div className="profile-training-heading"><div><p className="eyebrow">INDIVIDUAL DEVELOPMENT</p><strong>{trainingSummary.focus} programme</strong></div><span>{trainingSummary.progressPercent}%</span></div><div className="profile-training-track" role="progressbar" aria-label="Progress toward the next trained attribute increase" aria-valuemin={0} aria-valuemax={100} aria-valuenow={trainingSummary.progressPercent}><i style={{ width: `${trainingSummary.progressPercent}%` }} /></div><p>{trainingSummary.focusAttributes.length ? `Progress toward a ${trainingSummary.focus.toLowerCase()} attribute increase.` : "Rest programme selected; no attribute training is scheduled."}</p><div className="profile-training-gains">{trainingSummary.improvedAttributes.length ? trainingSummary.improvedAttributes.slice(0, 6).map((attribute) => <span key={attribute.name}>{attribute.name} <b>+{attribute.value}</b></span>) : <span className="profile-training-empty">No permanent attribute gains recorded yet.</span>}</div></section>
      {ownsProfessionalism && <section className="profile-professionalism-panel"><div className="profile-training-heading"><div><p className="eyebrow">PERSONALITY &amp; STANDARDS</p><strong>{player.personality ?? "Player profile"} · {professionalismLabel}</strong></div><span>{professionalism}<small> / 100</small></span></div><div className="profile-training-track" role="meter" aria-label="Player professionalism" aria-valuemin={0} aria-valuemax={100} aria-valuenow={professionalism}><i style={{ width: `${professionalism}%` }} /></div><p>Professional habits affect how this player responds to training, pressure and contract decisions.</p><div className="personality-traits">{Object.entries(getPlayerPersonalityTraits(player)).map(([trait, value]) => <div key={trait}><span>{trait.replace(/([A-Z])/g, " $1").replace(/^./, letter => letter.toUpperCase())}</span><b>{value}</b><i><em style={{ width: `${value}%` }} /></i></div>)}</div></section>}
      {player.clubId === career.clubId || history.some((record) => record.clubId === career.clubId) ? <section className="profile-relationship-memory"><div className="profile-section-heading"><div><p className="eyebrow">MANAGER RELATIONSHIP · {relationshipMemory.interactionCount} RECORDED INTERACTIONS</p><h3>Promises, contracts &amp; welfare</h3></div><span>TRUST {relationshipMemory.trust} / 100</span></div>{relationshipMemory.events.length ? <div className="profile-relationship-list">{relationshipMemory.events.map((event) => <article className={`profile-relationship-event profile-relationship-${event.outcome.toLowerCase()}`} key={event.id}><span className="profile-relationship-date">{event.date}<small>S{event.season} · R{event.round}</small></span><div><strong>{event.interaction} · {event.outcome}</strong><p>{event.detail}</p><small>Manager: {event.manager}</small></div><b>{event.trustDelta > 0 ? "+" : ""}{event.trustDelta}</b></article>)}</div> : <p className="profile-empty-note">No recorded personal meetings with this manager yet.</p>}</section> : null}
    </>}
    <div id="player-profile-history" className="profile-lower-grid"><section className="profile-data-panel"><div className="profile-section-heading"><div><p className="eyebrow">MATCH RECORD</p><h3>Career statistics</h3></div><span>SEASON {seasonStats.appearances} APPS</span></div><div className="profile-stat-grid">{[["Apps", careerStats.appearances], ["Goals", careerStats.goals], ["Assists", careerStats.assists], ["Clean sheets", careerStats.cleanSheets], ["Minutes", careerStats.minutes.toLocaleString("en-GB")], ["This season", `${seasonStats.goals}G · ${seasonStats.assists}A`], ["International caps", player.internationalCaps ?? 0], ["International goals", player.internationalGoals ?? 0]].map(([label, value]) => <div key={String(label)}><strong>{value}</strong><span>{label}</span></div>)}</div><div className="profile-subheading"><strong>Club history</strong><span>{history.length} club{history.length === 1 ? "" : "s"}</span></div>{history.length ? <div className="profile-history-list">{[...history].reverse().map((record, index) => <div className="profile-history-row" key={`${record.clubId}-${record.fromSeason}-${index}`}><i /><div><strong>{getClub(career, record.clubId ?? undefined).name}</strong><small>{record.country} · {record.squadLevel} · S{record.fromSeason}{record.toSeason ? `–S${record.toSeason}` : "–Present"}</small></div><span>{record.appearances} apps<br />{record.goals} G · {record.assists} A</span></div>)}</div> : <p className="profile-empty-note">No senior club appearances recorded yet.</p>}</section>
      <section className="profile-data-panel academy-profile-panel"><div className="profile-section-heading"><div><p className="eyebrow">DEVELOPMENT PATHWAY</p><h3>Academy record</h3></div><GraduationCap size={17} /></div>{academyHistory.length ? <div className="academy-timeline">{academyHistory.map((entry, index) => <div className="academy-timeline-row" key={`${entry.season}-${entry.squadLevel}-${index}`}><span className="academy-timeline-dot">{index + 1}</span><div><strong>{entry.squadLevel}</strong><small>Age {entry.age} · Season {entry.season} · Academy level {entry.academyLevel}</small></div></div>)}</div> : <p className="profile-empty-note">No academy registration recorded.</p>}{player.squadLevel && <div className="profile-current-stage"><span>CURRENT DEVELOPMENT STAGE</span><strong>{player.squadLevel}</strong><small>{player.trainingFocus} programme · {player.managerRapport ?? 58}% manager rapport</small></div>}</section></div>
    {cupHistory.length > 0 && <section className="profile-data-panel profile-cup-record-panel"><div className="profile-section-heading"><div><p className="eyebrow">NATIONAL CUP RECORD</p><h3>{cupHistory.reduce((sum, season) => sum + season.appearances, 0)} appearances · {cupHistory.reduce((sum, season) => sum + season.goals, 0)} goals</h3></div><span>{cupHistory.length} SEASONS</span></div><div className="profile-history-list">{cupHistory.map((season) => <article className="profile-history-row" key={`${season.season}-${season.competition}-${season.clubId}`}><i /><div><strong>{season.competition}</strong><small>{getClubDirectoryLabel(season.clubName)} · {season.country} · Season {season.season}</small></div><span>{season.appearances} apps<br />{season.goals} goals · {season.assists} assists · {season.cleanSheets} CS</span></article>)}</div></section>}
    {continentalCupHistory.length > 0 && <section className="profile-data-panel profile-cup-record-panel"><div className="profile-section-heading"><div><p className="eyebrow">DOMESTIC & CONTINENTAL CUP RECORD</p><h3>{continentalCupHistory.reduce((sum, season) => sum + season.appearances, 0)} appearances · {continentalCupHistory.reduce((sum, season) => sum + season.goals, 0)} goals</h3></div><span>{continentalCupHistory.length} SEASONS</span></div><div className="profile-history-list">{continentalCupHistory.map((season) => <article className="profile-history-row" key={`${season.season}-${season.competition}-${season.clubId}`}><i /><div><strong>{season.competition}</strong><small>{getClubDirectoryLabel(season.clubName)} · {season.country} · Season {season.season}</small></div><span>{season.appearances} apps<br />{season.goals} goals · {season.assists} assists · {season.cleanSheets} CS</span></article>)}</div></section>}
    <YouthScoutingTimeline career={career} playerId={player.id} /><div className="profile-footer"><span>PLAYER VALUE <strong>{known ? MONEY(player.value) : "Scout to assess"}</strong></span><button className="button button-secondary button-small" onClick={onClose}>Close profile</button></div>
    {showTransferNegotiation && <TransferNegotiation career={career} playerId={player.id} initialMode={contractOnly || !player.clubId || player.contractYears <= 0 ? "pre-contract" : "transfer"} initialFee={contractOnly || !player.clubId || player.contractYears <= 0 ? 0 : report?.marketValue ?? (known ? player.value : 0)} scouted={known} setCareer={setCareer} onClose={() => { setShowTransferNegotiation(false); setContractOnly(false); }} onAccepted={(message) => { setProfileActionNotice(message); setShowTransferNegotiation(false); setContractOnly(false); }} />}
    {showLoanApproach && <PlayerLoanNegotiation career={career} playerId={player.id} direction="receive" setCareer={setCareer} onClose={() => setShowLoanApproach(false)} onAccepted={(message) => { setProfileActionNotice(message); setShowLoanApproach(false); }} />}

  </section></div>;
}

const TACTIC_FORMATION_LINES: Record<string, Position[][]> = {
  "4-4-2": [["FWD", "FWD"], ["MID", "MID", "MID", "MID"], ["DEF", "DEF", "DEF", "DEF"], ["GK"]],
  "4-3-3": [["FWD", "FWD", "FWD"], ["MID", "MID", "MID"], ["DEF", "DEF", "DEF", "DEF"], ["GK"]],
  "4-2-3-1": [["FWD"], ["MID", "MID", "MID"], ["MID", "MID"], ["DEF", "DEF", "DEF", "DEF"], ["GK"]],
  "3-5-2": [["FWD", "FWD"], ["MID", "MID", "MID", "MID", "MID"], ["DEF", "DEF", "DEF"], ["GK"]],
  "4-1-4-1": [["FWD"], ["MID", "MID", "MID", "MID"], ["MID"], ["DEF", "DEF", "DEF", "DEF"], ["GK"]],
  "3-4-3": [["FWD", "FWD", "FWD"], ["MID", "MID", "MID", "MID"], ["DEF", "DEF", "DEF"], ["GK"]],
  "5-3-2": [["FWD", "FWD"], ["MID", "MID", "MID"], ["DEF", "DEF", "DEF", "DEF", "DEF"], ["GK"]],
  "4-5-1": [["FWD"], ["MID", "MID", "MID", "MID", "MID"], ["DEF", "DEF", "DEF", "DEF"], ["GK"]],
};

function formationLines(formation: string) {
  const lines = TACTIC_FORMATION_LINES[formation] ?? TACTIC_FORMATION_LINES["4-3-3"];
  return lines;
}

function FormationMini({ formation }: { formation: string }) {
  const rows = formationLines(formation);
  const lineY = (index: number) => 7 + ((index + 1) * 94) / (rows.length + 1);
  return <svg className="formation-mini" viewBox="0 0 72 108" role="img" aria-label={formation + " formation on a football pitch"}>
    <rect x="2" y="2" width="68" height="104" rx="5" fill="#143326" stroke="#9ac49b" strokeOpacity=".72" strokeWidth="1.2" />
    <path d="M2 54H70M18 2v14h36V2M18 106V92h36v14" fill="none" stroke="#c9d8ae" strokeOpacity=".56" strokeWidth="1" />
    <circle cx="36" cy="54" r="9" fill="none" stroke="#c9d8ae" strokeOpacity=".56" strokeWidth="1" /><circle cx="36" cy="54" r="1.5" fill="#c9d8ae" />
    {rows.flatMap((line, lineIndex) => line.map((position, playerIndex) => {
      const x = 5 + (playerIndex + 1) * (62 / (line.length + 1));
      const y = lineY(lineIndex);
      const fill = position === "GK" ? "#d9dfba" : position === "FWD" ? "#d1ed85" : "#76cfaa";
      return <g key={`${lineIndex}-${playerIndex}`}><circle cx={x} cy={y} r="3.7" fill="#071710" opacity=".72" /><circle cx={x} cy={y - .7} r="2.8" fill={fill} stroke="#e3efcf" strokeWidth=".7" /></g>;
    }))}
  </svg>;
}

function Tactics({ career, setCareer, isMatchday, onPlayerProfile }: { career: Career; setCareer: (career: Career) => void; isMatchday: boolean; onPlayerProfile: (playerId: string) => void }) {
  const [mobileTacticsView, setMobileTacticsView] = useState<"shape" | "selection" | "instructions">("shape");
  const [comparePlan, setComparePlan] = useState("");
  const [tacticsTab, setTacticsTab] = useState<"prep" | "philosophy" | "overview" | "combined" | "on-ball" | "off-ball" | "opposition" | "rules" | "transition" | "player-roles" | "partnerships" | "set-pieces" | "match-plans" | "analysis" | "scout-report">("combined");
  const [setPieceTab, setSetPieceTab] = useState<"corners" | "free-kicks" | "penalties">("corners");
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [selectionUndo, setSelectionUndo] = useState<Pick<Career, "lineup" | "matchBench" | "playerPositions" | "tacticalPositionAssignments" | "formation" | "style" | "pressingIntensity" | "defensiveLine" | "passingTempo" | "attackingWidth" | "tacticalPhasePlan" | "tacticalFamiliarity" | "activeTacticalSystemId" | "matchPreparation">[]>([]);
  const [openSelectionSlot, setOpenSelectionSlot] = useState<number | null>(null);
  const [openBenchSlot, setOpenBenchSlot] = useState<number | null>(null);
  const touchSelectionRef = useRef<string | null>(null);
  const touchHandle = (id: string) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.pointerType === "mouse") return;
      event.preventDefault(); touchSelectionRef.current = id;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      const element = document.elementFromPoint(event.clientX, event.clientY);
      const target = element?.closest<HTMLElement>("[data-lineup-slot], [data-bench-slot]");
      if (touchSelectionRef.current && target?.dataset.lineupSlot !== undefined) selectForSlot(Number(target.dataset.lineupSlot), touchSelectionRef.current);
      else if (touchSelectionRef.current && target?.dataset.benchSlot !== undefined) replaceBench(Number(target.dataset.benchSlot), touchSelectionRef.current);
      touchSelectionRef.current = null;
    },
    onPointerCancel: () => { touchSelectionRef.current = null; },
  });
  const [rolePage, setRolePage] = useState(0);
  const selected = career.lineup.map((id) => career.players.find((player) => player.id === id)).filter((player): player is Player => Boolean(player));
  const rolePageSize = 5;
  const rolePageCount = Math.max(1, Math.ceil(selected.length / rolePageSize));
  const visibleRolePlayers = selected.slice(rolePage * rolePageSize, (rolePage + 1) * rolePageSize);
  const setPiecePlan = getSetPiecePlan(career);
  const setPieceEffects = getSetPieceMatchEffects(career);
  const eligibleSelectedPlayers = selected.filter((player) => player.age >= 16 && (player.injuryWeeksRemaining ?? 0) <= 0 && !isPlayerSuspendedForUpcomingFixture(career, player));
  const tacticsRoster = getUserPlayers(career).filter((player) => player.age >= 16 && !isAcademyPoolPlayer(player));
  const defaultBench = [...tacticsRoster].filter(p => !career.lineup.includes(p.id) && !(p.injuryWeeksRemaining ?? 0) && !isPlayerSuspendedForUpcomingFixture(career, p))
    .sort((a, b) => Number(b.position === "GK") - Number(a.position === "GK") || b.overall - a.overall);
  const bench = (career.matchBench ?? defaultBench.slice(0, 7).map(p => p.id)).filter((id) => !career.lineup.includes(id) && tacticsRoster.some((player) => player.id === id)).slice(0, 7);
  const rememberSelection = () => setSelectionUndo(history => [...history.slice(-19), {
    lineup: [...career.lineup], matchBench: [...bench],
    playerPositions: { ...career.playerPositions }, tacticalPositionAssignments: { ...career.tacticalPositionAssignments },
    formation: career.formation, style: career.style, pressingIntensity: career.pressingIntensity,
    defensiveLine: career.defensiveLine, passingTempo: career.passingTempo, attackingWidth: career.attackingWidth,
    tacticalPhasePlan: career.tacticalPhasePlan, tacticalFamiliarity: career.tacticalFamiliarity,
    activeTacticalSystemId: career.activeTacticalSystemId, matchPreparation: career.matchPreparation,
  }]);
  const selectForSlot = (slot: number, id: string) => {
    const next = setPlayerInLineupSlot(career, slot, id);
    if (next === career) return;
    rememberSelection();
    const displaced = career.lineup[slot];
    const nextBench = bench.includes(id) ? bench.map(item => item === id ? displaced : item).filter(Boolean) : bench.filter(item => item !== id);
    setCareer({ ...next, matchBench: nextBench });
    setOpenSelectionSlot(null);
  };
  const toggleBench = (id: string) => {
    if (career.lineup.includes(id) || (!bench.includes(id) && bench.length >= 7)) return;
    rememberSelection();
    setCareer({ ...career, matchBench: bench.includes(id) ? bench.filter((item) => item !== id) : [...bench, id] });
  };
  const replaceBench = (slot: number, id: string) => {
    const current = bench[slot];
    const candidate = tacticsRoster.find(player => player.id === id);
    if (!current || !candidate || current === id || career.lineup.includes(id)
      || (candidate.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career, candidate)) return;
    rememberSelection();
    const nextBench = [...bench];
    const otherSlot = nextBench.indexOf(id);
    if (otherSlot >= 0) nextBench[otherSlot] = current;
    nextBench[slot] = id;
    setCareer({ ...career, matchBench: nextBench, activeTacticalSystemId: null });
    setOpenBenchSlot(null);
  };
  const assignedDutyPlayerIds = Object.values(setPiecePlan.duties).flatMap((assignment) => [assignment.primaryId, ...assignment.fallbackIds]);
  const setPiecePlayers = [...new Map([...eligibleSelectedPlayers, ...career.players.filter((player) => assignedDutyPlayerIds.includes(player.id) && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) <= 0 && !isPlayerSuspendedForUpcomingFixture(career, player))].map((player) => [player.id, player])).values()];
  const setPieceDutyCards: { duty: SetPieceDuty; label: string; attribute: keyof PlayerAttributes; detail: string }[] = [
    { duty: "leftCorner", label: "Left corner", attribute: "crossing", detail: "Delivery from the left flag" },
    { duty: "rightCorner", label: "Right corner", attribute: "crossing", detail: "Delivery from the right flag" },
    { duty: "freeKick", label: "Free kicks", attribute: "shooting", detail: "Direct shots and wide deliveries" },
    { duty: "penalty", label: "Penalties", attribute: "finishing", detail: "First choice from the spot" },
    { duty: "throwIn", label: "Long throw-ins", attribute: "strength", detail: "Physical quality for attacking throws" },
  ];
  const setDutyPlayer = (duty: SetPieceDuty, slot: "primary" | "backup-1" | "backup-2", playerId: string) => setCareer(setSetPieceDutyPlayer(career, duty, slot, playerId));
  const lines = formationLines(career.formation);
  const preparation = getMatchPreparation(career);
  const oppositionReport = preparation?.report ?? null;
  const tacticalAdvice = getOppositionTacticalAdvice(career);
  const oppositionAssignment = preparation?.assignment ?? null;
  const oppositionCost = preparation?.scoutingCost ?? getOppositionScoutingCost(career);
  const oppositionDaysRemaining = oppositionAssignment ? getOppositionScoutingDaysRemaining(career, oppositionAssignment) : 0;
  const [phaseFocus, setPhaseFocus] = useState<{ phase: "In possession" | "In transition" | "Out of possession"; id: string } | null>(null);
  const [phase, setPhase] = useState<"In possession" | "In transition" | "Out of possession">("In possession");
  const [showMovement, setShowMovement] = useState(true);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragPoint, setDragPoint] = useState<{ x: number; y: number } | null>(null);
  const [pitchZoneNotice, setPitchZoneNotice] = useState("");
  const [tacticalName, setTacticalName] = useState("");
  const [tacticalMessage, setTacticalMessage] = useState("");
  const [oppositionScoutNotice, setOppositionScoutNotice] = useState("");
  const pitchRef = useRef<SVGSVGElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  // The pitch is drawn attacking upwards. Lineup slots start with the keeper.
  const pitchSlots = [...career.lineup];
  const lineOffsets = lines.map((_, index) => lines.slice(index + 1).reduce((total, line) => total + line.length, 0));
  const playersById = new Map(selected.map(player => [player.id, player]));
  const assignments = lines.flatMap((line, lineIndex) => line.map((position, index) => ({
    position, player: playersById.get(pitchSlots[lineOffsets[lineIndex] + index]), lineIndex, lineSize: line.length
  })));
  const chemistry = getTacticalChemistry(career, career.lineup);
  const grouped = ["GK", "DEF", "MID", "FWD"].map((position) => selected.filter((player) => player.position === position));
  const update = (field: "formation" | "mentality" | "style", value: string) => {
    const next = { ...career, [field]: value };
    if (field === "formation") { next.playerPositions = {}; next.tacticalPositionAssignments = {}; next.phasePlayerPlans = {}; }
    if (field === "style") {
      const currentPlan = career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style);
      const currentStylePlan = tacticalPhasePlanForStyle(career.style);
      if ((["onBall", "transition", "offBall"] as const).every((phase) => currentPlan[phase] === currentStylePlan[phase])) {
        next.tacticalPhasePlan = tacticalPhasePlanForStyle(value as FootballStyle);
      }
    }
    next.tacticalFamiliarity = Math.max(0, (career.tacticalFamiliarity ?? 55) - (field === "formation" ? 9 : 5));
    next.activeTacticalSystemId = null;
    setCareer(next);
  };
  const adjust = (field: "pressingIntensity" | "defensiveLine" | "passingTempo" | "attackingWidth" | "defensiveCompactness", value: number) => setCareer({ ...career, [field]: value, tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - 2), activeTacticalSystemId: null });
  const phasePlan = career.tacticalPhasePlan ? normalizeTacticalPhasePlan(career.tacticalPhasePlan) : tacticalPhasePlanForStyle(career.style);
  const shapeReadiness = getMatchShapeReadiness(career, career.clubId, 0);
  const tacticalExecution = useMemo(() => getTeamTacticalExecution(career), [career]);
  const selectionAlerts = selected.flatMap((player) => {
    const slot = getFormationSlots(career.formation)[career.lineup.indexOf(player.id)] ?? player.position;
    const fit = getPlayerPositionProficiency(player, slot);
    const condition = player.condition ?? 100;
    const reasons = [
      ...((player.injuryWeeksRemaining ?? 0) > 0 ? [`Injured · ${player.injuryWeeksRemaining}w`] : []),
      ...(isPlayerSuspendedForUpcomingFixture(career, player) ? ["Suspended"] : []),
      ...(condition < 75 ? [`Condition ${condition}%`] : []),
      ...(fit < 70 ? [`${slot} fit ${fit}%`] : []),
    ];
    return reasons.length ? [{ player, reasons }] : [];
  });
  const updatePhasePlan = <K extends keyof TacticalPhasePlan>(key: K, value: TacticalPhasePlan[K]) => setCareer({ ...career, tacticalPhasePlan: { ...phasePlan, [key]: value }, tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - 1), activeTacticalSystemId: null });
  const tacticalZoneAt = (x: number, y: number, naturalPosition: Position) => {
    if (naturalPosition === "GK") return "GK" as const;
    if (y >= 425) return x < 145 ? "DL" as const : x > 295 ? "DR" as const : "DC" as const;
    if (y >= 300) return x < 110 ? "LW" as const : x > 330 ? "RW" as const : y >= 375 ? "CDM" as const : y < 335 ? "CAM" as const : "CM" as const;
    if (y < 205) return x < 145 ? "LW" as const : x > 295 ? "RW" as const : "ST" as const;
    return x < 135 ? "LW" as const : x > 305 ? "RW" as const : y < 270 ? "ST" as const : "CAM" as const;
  };
  const boundedPitchPoint = (x: number, y: number) => ({ x: Math.round(Math.min(408, Math.max(32, x))), y: Math.round(Math.min(648, Math.max(32, y))) });
  const movePlayer = (playerId: string, x: number, y: number) => {
    rememberSelection();
    const point = boundedPitchPoint(x, y);
    const key = phase + "|" + playerId;
    const player = career.players.find((item) => item.id === playerId);
    const zone = tacticalZoneAt(point.x, point.y, player?.position ?? "MID");
    const previousPlan = career.phasePlayerPlans?.[key];
    setCareer({ ...career, playerPositions: { ...(career.playerPositions ?? {}), [key]: point }, phasePlayerPlans: { ...career.phasePlayerPlans, [key]: { role: pitchRoleAt(point.x, point.y, player?.position === "GK"), instruction: previousPlan?.instruction ?? "Balanced", additionalInstructions: previousPlan?.additionalInstructions, familiarity: previousPlan?.familiarity ?? player?.roleFamiliarity ?? 55 } }, tacticalPositionAssignments: { ...(career.tacticalPositionAssignments ?? {}), [playerId]: zone }, activeTacticalSystemId: null });
    setPitchZoneNotice(player ? `${player.name} · ${zone} · ${getPlayerDetailedPositions(player).find((item) => item.position === zone)?.proficiency ?? 18}% positional fit` : `${zone} zone selected`);
  };
  const finishPlayerDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    const draggedId = dragging;
    const draggedPlayer = career.players.find((player) => player.id === draggedId);
    const rawRelease = pitchPoint(event) ?? dragPoint ?? dragOriginRef.current ?? { x: 220, y: 310 };
    const release = boundedPitchPoint(rawRelease.x, rawRelease.y);
    const origin = dragOriginRef.current ?? release;
    const target = assignments.map((slot) => ({ slot, point: defaultPoint(slot) }))
      .filter(({ slot, point }) => slot.player && slot.player.id !== draggedId && Math.hypot(point.x - release.x, point.y - release.y) < 39)
      .sort((first, second) => Math.hypot(first.point.x - release.x, first.point.y - release.y) - Math.hypot(second.point.x - release.x, second.point.y - release.y))[0];
    if (target?.slot.player) {
      const targetId = target.slot.player.id;
      const targetSlotIndex = career.lineup.indexOf(targetId);
      const formationSlots = getFormationSlots(career.formation);
      const draggedSlotIndex = career.lineup.indexOf(draggedId);
      const goalkeeperInvolved = formationSlots[draggedSlotIndex] === "GK" || formationSlots[targetSlotIndex] === "GK";
      if (goalkeeperInvolved) {
        setPitchZoneNotice("The goalkeeper stays in the goalkeeper role. Choose an outfield player to swap.");
      } else {
        const targetPlayer = career.players.find((player) => player.id === targetId);
        const draggedZone = tacticalZoneAt(target.point.x, target.point.y, draggedPlayer?.position ?? "MID");
        const targetZone = tacticalZoneAt(origin.x, origin.y, targetPlayer?.position ?? "MID");
        const swapped = swapTacticalPitchPlayers(career, draggedId, targetId, phase, origin, target.point, targetZone, draggedZone);
        if (swapped !== career) {
          rememberSelection();
          setCareer(swapped);
          const fit = draggedPlayer ? getPlayerDetailedPositions(draggedPlayer).find((item) => item.position === draggedZone)?.proficiency ?? 18 : 18;
          setPitchZoneNotice(`${draggedPlayer?.name ?? "Player"} swapped into ${draggedZone} · ${fit}% fit`);
        } else setPitchZoneNotice("This swap is unavailable. Check player availability.");
      }
    } else {
      movePlayer(draggedId, release.x, release.y);
    }
    setDragging(null);
    setDragPoint(null);
    dragOriginRef.current = null;
  };
  const saveSystem = (replaceId?: string, requestedName = tacticalName) => {
    const name = requestedName.trim();
    if (!name) { setTacticalMessage("Give this system a name before saving."); return; }
    const next = saveTacticalSystem(career, name, replaceId);
    if (next === career) {
      setTacticalMessage((career.tacticalSystems?.length ?? 0) >= 8 && !replaceId ? "Your career already has eight saved systems. Update or delete one to make room." : "That name is already in use, or the system could not be saved.");
      return;
    }
    setCareer(next);
    setTacticalName("");
    setTacticalMessage(`“${name}” saved with its formation, XI, roles, instructions and set pieces.`);
  };
  const loadSystem = (systemId: string) => {
    const system = career.tacticalSystems?.find((item) => item.id === systemId);
    if (!system) return;
    const availableIds = new Set(career.players.filter((player) => player.clubId === career.clubId && player.age >= 16 && (player.injuryWeeksRemaining ?? 0) <= 0 && !isPlayerSuspendedForUpcomingFixture(career, player)).map((player) => player.id));
    const unavailable = system.lineup.filter((playerId) => !availableIds.has(playerId)).length;
    const next = loadTacticalSystem(career, systemId);
    setCareer(next);
    setTacticalMessage(unavailable ? `“${system.name}” loaded. ${unavailable} unavailable starter${unavailable === 1 ? " was" : "s were"} replaced from the squad.` : `“${system.name}” loaded for ${system.formation}.`);
  };
  const removeSystem = (systemId: string, systemName: string) => {
    if (!window.confirm(`Delete the saved system “${systemName}”?`)) return;
    setCareer(deleteTacticalSystem(career, systemId));
    setTacticalMessage(`“${systemName}” deleted.`);
  };
  const commissionOppositionReport = () => {
    if (!preparation) return;
    const next = commissionOppositionScouting(career, preparation.fixture.id);
    if (next === career) {
      setOppositionScoutNotice("The club cannot commission this report right now. Check the balance, fixture date and current responsibilities.");
      return;
    }
    setCareer(next);
    setOppositionScoutNotice(`Scouting commissioned for ${preparation.opponent.name}. The report will arrive in ${getOppositionScoutingDaysRemaining(next)} game days.`);
  };
  const defaultPoint = (slot: { position: Position; player: Player | undefined; lineIndex: number; lineSize: number }) => {
    const slotIndex = assignments.filter((item) => item.lineIndex === slot.lineIndex).findIndex((item) => item.player?.id === slot.player?.id);
    const spread = phase === "Out of possession" ? 258 : phase === "In transition" ? 350 : 322;
    const compactness = career.defensiveCompactness ?? 55;
    const coordinationLoss = (100 - shapeReadiness.tacticalFamiliarity) * 0.00055 + shapeReadiness.teamFatigue * 0.0014;
    const widthScale = (phase === "Out of possession" ? 1.24 - compactness * 0.0048 : 0.68 + (career.attackingWidth ?? 50) * 0.0064)
      + coordinationLoss * (phase === "Out of possession" ? 0.55 : 0.25);
    const x = 220 + (slotIndex - (slot.lineSize - 1) / 2) * (spread * widthScale / Math.max(slot.lineSize, 1));
    const yRows = lines.length === 5 ? [110, 220, 330, 455, 590] : [135, 310, 470, 590];
    const phaseShift = phase === "Out of possession" ? (lines.length - 1 - slot.lineIndex) * 19 : phase === "In transition" ? (slot.lineIndex - (lines.length - 1) / 2) * 12 : 0;
    const baseY = yRows[slot.lineIndex] ?? (slot.position === "GK" ? 590 : slot.position === "DEF" ? 470 : slot.position === "MID" ? 310 : 135);
    const lineScale = (phase === "Out of possession" ? 1.22 - compactness * 0.0044 : phase === "In transition" ? 1.08 - compactness * 0.0016 : 1) + coordinationLoss;
    const compressedY = 310 + (baseY - 310) * lineScale - (phase === "Out of possession" ? ((career.defensiveLine ?? 50) - 50) * 0.45 : 0);
    const key = phase + "|" + (slot.player?.id ?? "");
    return career.playerPositions?.[key] ?? { x, y: Math.max(42, Math.min(630, compressedY + phaseShift)) };
  };
  const chemistryPairKeys = getChemistryPitchPairKeys(assignments.flatMap((slot) => {
    if (!slot.player) return [];
    const point = defaultPoint(slot);
    const line = assignments.filter((candidate) => candidate.lineIndex === slot.lineIndex).sort((first, second) => defaultPoint(first).x - defaultPoint(second).x);
    const lane = line.findIndex((candidate) => candidate.player?.id === slot.player?.id);
    const preferred = getPlayerDetailedPositions(slot.player).map(({ position }) => position);
    let detailedPosition: DetailedPosition = slot.position === "GK" ? "GK" : slot.position === "DEF" ? "DC" : slot.position === "FWD" ? "ST" : "CM";
    // The displayed formation slot is the player's tactical job. Natural
    // versatility can inform a central midfield role, but must never move a
    // selected fullback's chemistry links to the wrong side of the pitch.
    if (slot.position === "DEF" && line.length >= 4) detailedPosition = lane === 0 ? "DL" : lane === line.length - 1 ? "DR" : "DC";
    if (slot.position === "MID") {
      const defensiveLineIndex = lines.findIndex((candidate) => candidate.includes("DEF"));
      const isAdvancedMidfieldLine = defensiveLineIndex > slot.lineIndex + 1;
      if (line.length >= 4 && lane === 0) detailedPosition = "LW";
      else if (line.length >= 4 && lane === line.length - 1) detailedPosition = "RW";
      else if (isAdvancedMidfieldLine && lane === Math.floor((line.length - 1) / 2) && preferred.includes("CAM")) detailedPosition = "CAM";
      else if (lane === Math.floor((line.length - 1) / 2) && preferred.includes("CDM")) detailedPosition = "CDM";
      else detailedPosition = "CM";
    }
    if (slot.position === "FWD" && line.length >= 3) detailedPosition = lane === 0 ? "LW" : lane === line.length - 1 ? "RW" : "ST";
    return [{ playerId: slot.player.id, position: slot.position, detailedPosition, lineIndex: slot.lineIndex, ...point }];
  }));
  const chemistryLineLinks = chemistry.links.filter((link) => chemistryPairKeys.has([link.playerId, link.linkedPlayerId].sort().join("\u0000")));
  const shapeMetrics = (() => {
    const points = assignments.filter((slot) => slot.player && slot.position !== "GK").map(defaultPoint);
    const width = points.length > 1 ? Math.round((Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x))) * 68 / 424) : 0;
    const rows = [...new Set(assignments.filter((slot) => slot.position !== "GK").map((slot) => slot.lineIndex))]
      .map((lineIndex) => assignments.filter((slot) => slot.lineIndex === lineIndex && slot.player && slot.position !== "GK").map(defaultPoint))
      .filter((row) => row.length)
      .map((row) => row.reduce((sum, point) => sum + point.y, 0) / row.length)
      .sort((a, b) => a - b);
    const gaps = rows.slice(1).map((value, index) => Math.abs(value - rows[index]) * 105 / 664);
    const averageRow = (position: Position) => {
      const points = assignments.filter((slot) => slot.position === position && slot.player).map(defaultPoint);
      return points.length ? points.reduce((sum, point) => sum + point.y, 0) / points.length : null;
    };
    const defenceRow = averageRow("DEF");
    const midfieldRow = averageRow("MID");
    const forwardRow = averageRow("FWD");
    const metres = (distance: number) => Math.round(distance * 105 / 664);
    return {
      blockWidth: width,
      lineGap: gaps.length ? Math.round(gaps.reduce((sum, value) => sum + value, 0) / gaps.length) : 0,
      defenceMidfieldGap: defenceRow !== null && midfieldRow !== null ? metres(Math.abs(defenceRow - midfieldRow)) : 0,
      midfieldForwardGap: midfieldRow !== null && forwardRow !== null ? metres(Math.abs(midfieldRow - forwardRow)) : 0,
      pressingLineHeight: forwardRow !== null ? metres(664 - forwardRow) : 0,
    };
  })();
  const pitchPoint = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = pitchRef.current;
    if (!svg) return null;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const screenMatrix = svg.getScreenCTM();
    if (!screenMatrix) return null;
    const local = point.matrixTransform(screenMatrix.inverse());
    return { x: local.x, y: local.y };
  };
  return <div className={`tactics-screen tactics-tab-${tacticsTab}`}>
    <TacticalCommand career={career} setCareer={setCareer} section={tacticsTab as CommandSection} navigate={section => { if (COMMAND_SECTIONS.includes(section)) { setPhaseFocus(null); setTacticsTab(section); } }} onRole={(id, phase) => { setPhaseFocus({ id, phase }); setTacticsTab(phase === "In possession" ? "on-ball" : phase === "In transition" ? "transition" : "off-ball"); }} />

    {(tacticsTab === "analysis" || tacticsTab === "match-plans") && <TacticalStyleComparison career={career} />}
    {tacticsTab === "analysis" && <section className="panel card-pad"><p className="eyebrow">TACTICAL ADVISER</p><h2>Evidence-Based Approach</h2><p>{recommendTactics(career).rationale}</p><button type="button" className="button button-secondary" disabled={!!career.activeMatch} onClick={() => setCareer(applyEvidenceTactics(career))}>Apply Suggested Approach</button><small> Review the settings in the tactics board after applying.</small></section>}
    <header className="tactics-toolbar"><div className="tactics-toolbar-title"><Activity size={17} /><strong>Match plan</strong><span>{isMatchday ? "Pre-match setup" : "Season setup"}</span><div className="tactical-execution-summary" title="Role fit, fitness and familiarity"><span>Plan Execution</span><strong>{tacticalExecution.average}/100</strong></div></div><div className="tactics-navigation"><label className="tactics-mobile-section">Section <select aria-label="Tactics section" value={tacticsTab} onChange={event => { const next = event.target.value as typeof tacticsTab; setTacticsTab(next); if (next === "on-ball") setPhase("In possession"); if (next === "off-ball") setPhase("Out of possession"); if (next === "transition") setPhase("In transition"); }}>{([["overview", "Overview"], ["on-ball", "With the Ball"], ["transition", "Transition"], ["off-ball", "Without the Ball"], ["combined", "Combined"], ["opposition", "Opposition"], ["set-pieces", "Set Pieces"], ["partnerships", "Team Chemistry"], ["scout-report", "Scout Report"], ["player-roles", "Player Roles"], ["match-plans", "Saved Plans"], ["analysis", "Match Analysis"], ["rules", "Conditional Instructions"]] as const).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label><div className="tactics-tab-buttons" role="tablist" aria-label="Tactics sections">{([["overview", "Overview"], ["on-ball", "With the Ball"], ["transition", "Transition"], ["off-ball", "Without the Ball"], ["combined", "Combined"], ["opposition", "Opposition"], ["set-pieces", "Set Pieces"], ["partnerships", "Team Chemistry"], ["scout-report", "Scout Report"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tacticsTab === id} className={tacticsTab === id ? "active" : ""} onClick={() => { setTacticsTab(id); if (id === "on-ball") setPhase("In possession"); if (id === "off-ball") setPhase("Out of possession"); if (id === "transition") setPhase("In transition"); }}>{label}</button>)}</div><label className="tactics-utility-picker"><span>More tools</span><select className="compact-select" aria-label="More tactics tools" value={tacticsTab === "player-roles" || tacticsTab === "match-plans" || tacticsTab === "analysis" || tacticsTab === "rules" ? tacticsTab : ""} onChange={(event) => event.target.value && setTacticsTab(event.target.value as typeof tacticsTab)}><option value="">Choose a tool</option><option value="player-roles">Player roles</option><option value="match-plans">Saved plans</option><option value="analysis">Match analysis</option><option value="rules">Conditional instructions</option></select></label></div><label className="tactics-formation-picker"><span>Formation</span><select className="compact-select" value={career.formation} onChange={(event) => update("formation", event.target.value)}>{FORMATION_OPTIONS.map((formation) => <option key={formation}>{formation}</option>)}</select></label><details className="tactics-save-menu"><summary>Saved Plans</summary><div className="tactics-save-actions"><input className="compact-input" maxLength={36} value={tacticalName} aria-label="Name this tactic" placeholder="Name this tactic…" onChange={(event) => setTacticalName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") saveSystem(); }} /><button type="button" className="button button-secondary button-small" disabled={!tacticalName.trim() || (career.tacticalSystems?.length ?? 0) >= 8 || Boolean(career.activeMatch)} onClick={() => saveSystem()} title="Save the current tactic"><Save size={13} /> Save</button><select className="compact-select" aria-label="Load a saved tactic" value={career.activeTacticalSystemId ?? ""} onChange={(event) => event.target.value && loadSystem(event.target.value)}><option value="">Load a saved plan</option>{(career.tacticalSystems ?? []).map((system) => <option key={system.id} value={system.id}>{system.name} · {system.formation}</option>)}</select></div></details></header>
    {tacticsTab === "match-plans" && <section className="panel card-pad"><h2>Compare Tactical Plans</h2><label>Saved Plan <select value={comparePlan} onChange={e => setComparePlan(e.target.value)}><option value="">Choose a plan</option>{(career.tacticalSystems ?? []).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>{(career.tacticalSystems ?? []).filter(p => p.id === comparePlan).map(p => <table className="tactical-compare" key={p.id}><thead><tr><th>Instruction</th><th>Current</th><th>{p.name}</th></tr></thead><tbody>{(["formation", "style", "pressingIntensity", "defensiveLine", "passingTempo", "attackingWidth", "defensiveCompactness"] as const).map(k => <tr key={k}><th>{k.replace(/([A-Z])/g, " $1")}</th><td>{career[k]}</td><td>{p[k]}</td></tr>)}</tbody></table>)}</section>}<section className="panel card-pad saved-tactics-panel" aria-label="Saved tactical systems" hidden={tacticsTab !== "match-plans"}><div className="card-heading"><div><p className="eyebrow">SAVED PLANS · {career.tacticalSystems?.length ?? 0} / 8</p><h2>Your saved plans</h2></div><Save size={17} /></div><p className="saved-tactics-intro">Save a separate setup for each opponent. A plan stores your formation, starting XI, player roles, instructions and set-piece choices.</p>{tacticalMessage && <p className="saved-tactics-message" role="status">{tacticalMessage}</p>}{career.tacticalSystems?.length ? <div className="saved-tactics-list">{career.tacticalSystems.map((system) => <article className={`saved-tactic-card ${career.activeTacticalSystemId === system.id ? "saved-tactic-active" : ""}`} key={system.id}><div className="saved-tactic-summary"><span className="saved-tactic-formation">{system.formation}</span><div><strong>{system.name}</strong><small>{system.style} · {system.mentality} · {system.lineup.length} starters · saved S{system.savedSeason} R{system.savedRound}</small></div><span className="saved-tactic-status">{career.activeTacticalSystemId === system.id ? "IN USE" : "SAVED"}</span></div><div className="saved-tactic-actions"><button type="button" className="button button-secondary button-small" disabled={career.activeMatch?.fixtureId !== undefined} onClick={() => loadSystem(system.id)}>{career.activeTacticalSystemId === system.id ? "Reload system" : "Load system"}</button><button type="button" className="button button-quiet button-small" disabled={Boolean(career.activeMatch)} onClick={() => saveSystem(system.id, system.name)} title="Replace this preset with the current tactics">Update</button><button type="button" className="button button-quiet button-small saved-tactic-delete" disabled={Boolean(career.activeMatch)} onClick={() => removeSystem(system.id, system.name)} aria-label={`Delete ${system.name}`}><Trash2 size={14} /></button></div></article>)}</div> : <p className="saved-tactics-empty">No systems saved yet. Save the current setup to build your tactical library.</p>}</section>
    {(tacticsTab === "on-ball" || tacticsTab === "transition" || tacticsTab === "off-ball" || tacticsTab === "combined") && <PhaseTacticsBoard key={tacticsTab + (phaseFocus?.id ?? "")} initialSelection={phaseFocus} career={career} setCareer={setCareer} combined={tacticsTab === "combined"} phase={tacticsTab === "transition" ? "In transition" : tacticsTab === "off-ball" ? "Out of possession" : "In possession"} />}
    <nav className="tactics-mobile-tabs" aria-label="Tactics workspace">{([["shape", "Team Shape"], ["selection", "Squad"], ["instructions", "Instructions"]] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={mobileTacticsView === id} onClick={() => setMobileTacticsView(id)}>{label}</button>)}</nav>
    <div className="tactics-layout" data-mobile-view={mobileTacticsView}>
      <section className="tactics-squad-rail">
        <div className="tactics-rail-heading"><div><p className="eyebrow">SQUAD SELECTION</p><h2>Starting XI</h2></div><strong>{selected.length} / 11</strong></div>
        <button type="button" className="selection-undo" disabled={!selectionUndo.length} onClick={() => { const previous = selectionUndo.at(-1); if (!previous) return; setCareer({ ...career, ...previous }); setSelectionUndo(history => history.slice(0, -1)); }}>↶ Undo selection</button>
        <div className="selection-slots">{getFormationSlots(career.formation).map((position, index) => {
          const player = career.players.find((item) => item.id === career.lineup[index]);
          return <div className="selection-slot" data-lineup-slot={index} key={index} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectForSlot(index, event.dataTransfer.getData("text/plain")); }}>
            <button type="button" draggable={Boolean(player)} onDragStart={(event) => player && event.dataTransfer.setData("text/plain", player.id)} aria-expanded={openSelectionSlot === index} onClick={() => { setSelectedSlotIndex(index); setOpenSelectionSlot(openSelectionSlot === index ? null : index); }}>
              <b>{position}</b><span>{player?.name ?? "Empty slot"}</span><ChevronDown size={15} />
            </button>
            {player && <button type="button" className="selection-touch-handle" aria-label={"Drag " + player.name} {...touchHandle(player.id)}>⠿</button>}
            {openSelectionSlot === index && <PlayerReplacementPicker key={index} label={`Replace ${player?.name ?? position}`}
              players={tacticsRoster.filter(candidate => candidate.id !== player?.id)}
              slot={position} lineup={career.lineup} bench={bench}
              unavailable={candidate => (candidate.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career, candidate)}
              onSelect={id => selectForSlot(index, id)} />}
          </div>;
        })}</div>
        {bench.length > 0 && <details className="selection-bench-summary"><summary>Substitutes · {bench.length}/7</summary>{bench.map(id => {
          const player = tacticsRoster.find(p => p.id === id);
          const slot = bench.indexOf(id);
          return player && <div className="selection-bench-slot" data-bench-slot={slot} key={id}>
            <div className="selection-pool-row" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); replaceBench(slot, e.dataTransfer.getData("text/plain")); }}><button type="button" draggable onDragStart={e => e.dataTransfer.setData("text/plain", id)} aria-expanded={openBenchSlot === slot} onClick={() => setOpenBenchSlot(openBenchSlot === slot ? null : slot)}>{player.name} · {player.position}<ChevronDown size={15} /></button><button type="button" className="selection-touch-handle" aria-label={"Drag " + player.name} {...touchHandle(id)}>⠿</button></div>
            {openBenchSlot === slot && <PlayerReplacementPicker key={id} label="Replace substitute"
              players={tacticsRoster.filter(candidate => candidate.id !== id && !career.lineup.includes(candidate.id))}
              slot={player.position} lineup={career.lineup} bench={bench}
              unavailable={candidate => (candidate.injuryWeeksRemaining ?? 0) > 0 || isPlayerSuspendedForUpcomingFixture(career, candidate)}
              onSelect={candidate => replaceBench(slot, candidate)} />}
          </div>;
        })}</details>}
        <details className="selection-pool"><summary>All available players</summary>{tacticsRoster.map((player) => <div className="selection-pool-row" key={player.id}><button type="button" draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", player.id)} onClick={() => onPlayerProfile(player.id)}>{player.name} <small>{player.position}</small></button><button type="button" className="selection-touch-handle" aria-label={"Drag " + player.name} {...touchHandle(player.id)}>⠿</button><button type="button" disabled={career.lineup.includes(player.id) || (!bench.includes(player.id) && bench.length >= 7)} onClick={() => toggleBench(player.id)}>{bench.includes(player.id) ? "Remove bench" : "Bench"}</button></div>)}</details>
        <details className="selection-readiness"><summary>Selection checks · {selectionAlerts.length ? selectionAlerts.length + " to review" : "All clear"}</summary>
          {selectionAlerts.length ? selectionAlerts.map(({ player, reasons }) => <button type="button" key={player.id} onClick={() => { setSelectedSlotIndex(career.lineup.indexOf(player.id)); setOpenSelectionSlot(career.lineup.indexOf(player.id)); }}><strong>{player.name}</strong><small>{reasons.join(" · ")}</small></button>) : <small>No injury, suspension, low-condition or position-fit flags in the selected XI.</small>}
        </details>
        <small className="tactics-roster-help">Drag a player onto a slot or use its arrow to swap.</small>
      </section>
      <section className="pitch-panel">
        <div className="pitch-title"><span>TEAM SHAPE · DRAG PLAYERS TO POSITION</span><label className="pitch-movement-toggle"><input type="checkbox" checked={showMovement} onChange={event => setShowMovement(event.target.checked)} /> Movement</label><strong>{career.formation}</strong></div>
        <div className="tactics-phase-tabs" role="tablist" aria-label="Tactical shape by phase"><button type="button" role="tab" aria-selected={phase === "In possession"} className={phase === "In possession" ? "selected" : ""} onClick={() => setPhase("In possession")}>IN POSSESSION</button><button type="button" role="tab" aria-selected={phase === "In transition"} className={phase === "In transition" ? "selected" : ""} onClick={() => setPhase("In transition")}>TRANSITION</button><button type="button" role="tab" aria-selected={phase === "Out of possession"} className={phase === "Out of possession" ? "selected" : ""} onClick={() => setPhase("Out of possession")}>OUT OF POSSESSION</button></div>
        <svg ref={pitchRef} className="tactics-pitch draggable-pitch" viewBox="0 0 440 680" role="img" aria-label={phase + " shape: " + career.formation + ", showing draggable starting players"} onDragOver={event => event.preventDefault()} onDrop={event => {
          event.preventDefault();
          const id = event.dataTransfer.getData("text/plain");
          const svg = pitchRef.current;
          const matrix = svg?.getScreenCTM();
          if (!svg || !matrix || !id) return;
          const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
          const nearest = assignments.filter(slot => slot.player).map(slot => ({ slot, point: defaultPoint(slot) }))
            .sort((a, b) => Math.hypot(a.point.x - point.x, a.point.y - point.y) - Math.hypot(b.point.x - point.x, b.point.y - point.y))[0];
          const index = nearest?.slot.player ? career.lineup.indexOf(nearest.slot.player.id) : -1;
          if (index >= 0) selectForSlot(index, id);
        }} onPointerMove={(event) => { if (!dragging) return; const point = pitchPoint(event); if (point) setDragPoint(boundedPitchPoint(point.x, point.y)); }} onPointerUp={finishPlayerDrag} onPointerCancel={() => { setDragging(null); setDragPoint(null); dragOriginRef.current = null; }}>
          <defs><linearGradient id="pitchGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#194f3f" /><stop offset="1" stopColor="#0f382d" /></linearGradient><pattern id="pitchStripes" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0 0h40v80H0z" fill="#a8d27d" opacity=".06" /></pattern><marker id="tacticsMovementArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="#a8ebc8" /></marker></defs>
          <rect x="8" y="8" width="424" height="664" rx="10" fill="url(#pitchGradient)" stroke="#8ebd72" strokeOpacity=".55" strokeWidth="1.5" /><rect x="8" y="8" width="424" height="664" rx="10" fill="url(#pitchStripes)" />
          <path d="M8 340H432M130 8V138H310V8M130 672V542H310V672" fill="none" stroke="#d0ddb0" strokeOpacity=".55" strokeWidth="2" /><circle cx="220" cy="340" r="56" fill="none" stroke="#d0ddb0" strokeOpacity=".55" strokeWidth="2" /><circle cx="220" cy="340" r="4" fill="#d0ddb0" />
          <rect x="180" y="8" width="80" height="32" fill="none" stroke="#d0ddb0" strokeOpacity=".6" strokeWidth="2" /><rect x="180" y="640" width="80" height="32" fill="none" stroke="#d0ddb0" strokeOpacity=".6" strokeWidth="2" /><circle cx="220" cy="78" r="4" fill="#d0ddb0" /><circle cx="220" cy="602" r="4" fill="#d0ddb0" />
          {showMovement && tacticsTab !== "partnerships" && <g className="pitch-movement-layer" aria-hidden="true" pointerEvents="none">
            {assignments.filter(slot => slot.player && slot.position !== "GK").map(slot => {
              const point = defaultPoint(slot);
              const inward = point.x < 175 ? 1 : point.x > 265 ? -1 : 0;
              const dx = phase === "Out of possession" ? inward * 25 : phase === "In transition" ? -inward * 22 : inward * -13;
              const dy = phase === "Out of possession" ? 42 : phase === "In transition" ? -43 : -48;
              const length = Math.hypot(dx, dy);
              const endX = Math.max(18, Math.min(422, point.x + dx));
              const endY = Math.max(19, Math.min(660, point.y + dy));
              if (Math.hypot(endX - point.x, endY - point.y) < 28) return null;
              return <line key={slot.player!.id} x1={point.x + dx / length * 23} y1={point.y + dy / length * 23} x2={endX} y2={endY} stroke="#a8ebc8" strokeWidth="3" strokeOpacity=".8" strokeLinecap="round" strokeDasharray={phase === "In transition" ? "6 5" : undefined} markerEnd="url(#tacticsMovementArrow)" />;
            })}
          </g>}
          {tacticsTab === "partnerships" && chemistryLineLinks.map((link) => {
            const firstSlot = assignments.find((slot) => slot.player?.id === link.playerId);
            const secondSlot = assignments.find((slot) => slot.player?.id === link.linkedPlayerId);
            if (!firstSlot?.player || !secondSlot?.player) return null;
            const firstPoint = defaultPoint(firstSlot);
            const secondPoint = defaultPoint(secondSlot);
            const colour = link.rating >= 75 ? "#39df88" : link.rating >= 56 ? "#ffd34f" : "#ff625f";
            // Shared match minutes should be visible at a glance: new pairings
            // stay fine, while established partnerships gain a stronger stroke.
            const lineWidth = chemistryPitchLineWidth(link.sharedMinutes);
            const noSharedExperience = link.sharedMinutes === 0 && link.sharedTrainingSessions === 0;
            return <g key={`${link.playerId}-${link.linkedPlayerId}`} className="chemistry-pitch-link" pointerEvents="none"><title>{firstSlot.player.name} and {secondSlot.player.name}: {link.rating >= 75 ? "excellent understanding" : link.rating >= 56 ? "average understanding" : "little understanding"} · {link.rating}% · {Math.round(link.sharedMinutes / 90)} shared match-equivalents</title><line className="chemistry-pitch-link-halo" x1={firstPoint.x} y1={firstPoint.y} x2={secondPoint.x} y2={secondPoint.y} stroke="#07111a" strokeOpacity=".96" strokeLinecap="round" /><line className="chemistry-pitch-link-line" x1={firstPoint.x} y1={firstPoint.y} x2={secondPoint.x} y2={secondPoint.y} stroke={colour} strokeLinecap="round" style={{ strokeWidth: lineWidth }} strokeDasharray={noSharedExperience ? "7 5" : undefined} /></g>;
          })}
          {assignments.map((slot) => {
            const player = slot.player;
            if (!player) return null;
            const point = dragging === player.id && dragPoint ? dragPoint : defaultPoint(slot);
            const shortName = (player.name.split(" ").at(-1) ?? player.name).slice(0, 12);
            const draggingThisPlayer = dragging === player.id && dragPoint;
            const role = draggingThisPlayer ? tacticalZoneAt(point.x, point.y, player.position) : career.tacticalPositionAssignments?.[player.id] ?? slot.position;
            const positionalFit = draggingThisPlayer
              ? getPlayerDetailedPositions(player).find((item) => item.position === role)?.proficiency ?? 18
              : undefined;
            return <g key={player.id} className={"pitch-player" + (dragging === player.id ? " pitch-player-dragging" : "")} transform={"translate(" + point.x + " " + point.y + ")"} tabIndex={0} role="button" aria-label={player.name + ", " + role + ". Drag to reposition and change zone."} onPointerDown={(event) => { event.stopPropagation(); dragOriginRef.current = defaultPoint(slot); setDragPoint(defaultPoint(slot)); setDragging(player.id); pitchRef.current?.setPointerCapture(event.pointerId); }} onKeyDown={(event) => { const shift = event.shiftKey ? 20 : 8; if (event.key === "ArrowLeft") { event.preventDefault(); movePlayer(player.id, point.x - shift, point.y); } else if (event.key === "ArrowRight") { event.preventDefault(); movePlayer(player.id, point.x + shift, point.y); } else if (event.key === "ArrowUp") { event.preventDefault(); movePlayer(player.id, point.x, point.y - shift); } else if (event.key === "ArrowDown") { event.preventDefault(); movePlayer(player.id, point.x, point.y + shift); } }}>
              <circle r="21" fill="#07111a" opacity=".82" cy="3" /><circle r="19" fill={career.kit.home} stroke="#f8f8ee" strokeWidth="2.5" /><circle r="15" fill="none" stroke="#08151a" strokeOpacity=".85" strokeWidth="1.5" /><text y="4" textAnchor="middle" fill="#fffdf4" stroke="#07111a" strokeWidth=".6" paintOrder="stroke" fontSize="11" fontWeight="900">{player.overall}</text><rect x="-36" y="24" width="72" height="18" rx="5" fill="#07131c" stroke="#d6e4e8" strokeWidth=".8" /><text y="36" textAnchor="middle" fill="#fffdf4" fontSize="9" fontWeight="800">{shortName}</text><rect x={draggingThisPlayer ? "-43" : "-29"} y="44" width={draggingThisPlayer ? "86" : "58"} height="13" rx="4" fill={draggingThisPlayer ? (positionalFit! >= 72 ? "#bfe779" : positionalFit! >= 56 ? "#f3c94d" : "#e77d73") : "#102329"} stroke="#101820" strokeWidth=".8" /><text y="53" textAnchor="middle" fill={draggingThisPlayer ? "#101820" : "#d9f2e8"} fontSize={draggingThisPlayer ? "6.4" : "7"} fontWeight="800" letterSpacing=".2">{draggingThisPlayer ? `${role} · ${positionalFit}% FIT` : role}</text>
            </g>;
          })}
        </svg>
        <div className="pitch-legend"><span>{tacticsTab === "partnerships" ? <><span className="chemistry-legend-item"><i className="chemistry-key-excellent" />Excellent</span><span className="chemistry-legend-item"><i className="chemistry-key-average" />Average</span><span className="chemistry-legend-item"><i className="chemistry-key-low" />Limited</span></> : <><i className="legend-dot" /> Drag to reposition · drop on a teammate to swap · arrow keys also work</>}</span><span>{dragging && dragPoint ? "Release to assign this zone and check the player's fit" : pitchZoneNotice || `WIDTH ${shapeMetrics.blockWidth}m · PRESS LINE ${shapeMetrics.pressingLineHeight}m`}</span><span>{selected.length} / 11 selected</span></div>
        <details className="bench-panel"><summary>Substitute Management · {bench.length} / 7</summary>
          {bench.length < 7 && <label className="bench-add-picker">Add substitute<select value="" onChange={event => { if (event.target.value) toggleBench(event.target.value); }}><option value="">Choose an available player</option>{tacticsRoster.filter(player => !career.lineup.includes(player.id) && !bench.includes(player.id) && !(player.injuryWeeksRemaining ?? 0) && !isPlayerSuspendedForUpcomingFixture(career, player)).map(player => <option key={player.id} value={player.id}>{player.name} · {player.position}</option>)}</select></label>}
          <div className="bench-slot-list">{bench.map(id => {
            const player = tacticsRoster.find(item => item.id === id);
            const index = bench.indexOf(id);
            if (!player) return null;
            return <div className="bench-slot" key={id} data-bench-slot={index} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); replaceBench(index, event.dataTransfer.getData("text/plain")); }}>
              <button type="button" draggable onDragStart={event => event.dataTransfer.setData("text/plain", id)} aria-expanded={openBenchSlot === index} onClick={() => setOpenBenchSlot(openBenchSlot === index ? null : index)}><b>{player.position}</b><span>{player.name}</span><ChevronDown size={15} /></button>
              <button type="button" className="selection-touch-handle" aria-label={"Drag " + player.name} {...touchHandle(id)}>⠿</button>
              <button type="button" className="bench-remove" aria-label={"Remove " + player.name + " from substitutes"} onClick={() => toggleBench(id)}>×</button>
              {openBenchSlot === index && <div className="selection-replacement-list"><small>Replace substitute</small>{tacticsRoster.filter(candidate => candidate.id !== id && !career.lineup.includes(candidate.id)).map(candidate => <button key={candidate.id} type="button" disabled={Boolean(candidate.injuryWeeksRemaining) || isPlayerSuspendedForUpcomingFixture(career, candidate)} onClick={() => replaceBench(index, candidate.id)}><span>{candidate.name} · {candidate.position}</span><b>{bench.includes(candidate.id) ? "BENCH" : candidate.overall}</b></button>)}</div>}
            </div>;
          })}</div>
        </details>
      </section>
      <section className="tactic-controls">
        {tacticsTab === "rules" && <ConditionalTacticsPanel career={career} setCareer={setCareer} />}
        {tacticsTab === "opposition" && <OppositionInstructionsPanel career={career} setCareer={setCareer} />}
        <section hidden={tacticsTab !== "partnerships"} className="panel card-pad tactical-chemistry-panel" aria-labelledby="tactical-chemistry-title"><div className="card-heading"><div><p className="eyebrow">XI CONNECTIONS</p><h2 id="tactical-chemistry-title">Player partnerships</h2></div><Users size={17} /></div><div className="chemistry-system-readout"><span><strong>{chemistry.tacticalFamiliarity}%</strong><small>TEAM SHAPE</small></span><span><strong>{chemistry.averageRating}%</strong><small>PAIR AVERAGE</small></span><span><strong>{chemistry.matchImpact >= 0 ? "+" : ""}{chemistry.matchImpact.toFixed(2)}</strong><small>PAIR EFFECT</small></span><p>Every line joins players in linked positions: goalkeeper to defenders, defenders across the line and into midfield, then midfield into attack. Green means 75%+, amber 56–74%, red below 56%.</p></div><div className="chemistry-link-list">{chemistryLineLinks.length ? chemistryLineLinks.map((link) => { const first = career.players.find((player) => player.id === link.playerId); const second = career.players.find((player) => player.id === link.linkedPlayerId); if (!first || !second) return null; return <article className={`chemistry-link-card chemistry-fit-${link.tacticalFitBand}`} key={`${link.playerId}-${link.linkedPlayerId}`}><div className="chemistry-link-heading"><span><button type="button" onClick={() => onPlayerProfile(first.id)}>{first.name}</button><b>↔</b><button type="button" onClick={() => onPlayerProfile(second.id)}>{second.name}</button></span><strong>{link.rating}<small>% connection</small></strong><span className="chemistry-fit-score" title={link.tacticalExplanation}>TACTICAL FIT {link.tacticalFit}% · {link.tacticalFitBand}</span></div><div className="chemistry-link-meter"><i style={{ width: `${link.rating}%` }} /></div><div className="chemistry-link-detail"><b>{link.label}</b><span>{link.sharedMinutes ? `${Math.round(link.sharedMinutes / 90)} shared match-equivalents` : link.sharedTrainingSessions ? `${Math.floor(link.sharedTrainingSessions)} shared tactical sessions` : `${link.roleCompatibility}/10 role connection`}</span></div></article>; }) : <div className="chemistry-empty-state"><strong>Partnerships are just starting</strong><span>Connections strengthen as these players share competitive minutes and training in a settled formation.</span></div>}</div><div className="chemistry-method-note">Pair understanding grows with time played together and shared tactical training. It is recalculated for the current formation, so the lines follow each player's on-pitch neighbours.</div></section>
        <div hidden={tacticsTab !== "overview"} className="panel card-pad"><div className="card-heading"><div><p className="eyebrow">TEAM SHAPE</p><h2>Formation</h2></div><Activity size={17} /></div><div className="formation-grid">{FORMATION_OPTIONS.map((formation) => <button type="button" key={formation} className={"formation-card" + (career.formation === formation ? " selected" : "")} aria-pressed={career.formation === formation} onClick={() => update("formation", formation)}><FormationMini formation={formation} /><strong>{formation}</strong><small>{formation === "4-1-4-1" ? "Compact block" : formation === "3-4-3" ? "Wide attack" : formation === "5-3-2" ? "Low block" : formation === "4-5-1" ? "Midfield control" : formation === "4-4-2" ? "Balanced" : formation === "4-3-3" ? "Forward press" : formation === "4-2-3-1" ? "Two holding · three advanced" : "Midfield overload"}</small></button>)}</div><div className="familiarity-row"><span>Shape understanding</span><strong>{career.tacticalFamiliarity ?? 55}%</strong><div className="progress-track"><span style={{ width: (career.tacticalFamiliarity ?? 55) + "%" }} /></div><small>Training and match continuity build familiarity. A formation change resets manual positions so the new shape fits the pitch.</small></div></div>
        <div hidden={tacticsTab !== "overview"} className="panel card-pad"><div className="card-heading"><div><p className="eyebrow">APPROACH</p><h2>Match mentality</h2></div><Flag size={17} /></div><div className="choice-row">{["Cautious", "Balanced", "Attacking"].map((option) => <button type="button" key={option} aria-pressed={career.mentality === option} className={career.mentality === option ? "selected" : ""} onClick={() => update("mentality", option)}>{option}</button>)}</div></div>
        <div hidden={tacticsTab !== "overview" && tacticsTab !== "on-ball" && tacticsTab !== "off-ball" && tacticsTab !== "transition"} className="panel card-pad"><div className="card-heading"><div><p className="eyebrow">{tacticsTab === "off-ball" ? "WITHOUT THE BALL" : tacticsTab === "transition" ? "WHEN POSSESSION CHANGES" : "WITH THE BALL"}</p><h2>{tacticsTab === "off-ball" ? "Defensive approach" : tacticsTab === "transition" ? "Transition approach" : "On-ball approach"}</h2></div><Sparkles size={17} /></div><div hidden={tacticsTab !== "overview" && tacticsTab !== "on-ball"} className="choice-row">{["Possession", "High press", "Counter attack"].map((option) => <button type="button" key={option} aria-pressed={career.style === option} className={career.style === option ? "selected" : ""} onClick={() => update("style", option)}>{option}</button>)}</div><div className="tactical-phase-controls" aria-label="Team instructions by phase"><label hidden={tacticsTab !== "on-ball"}><span>ON THE BALL · BUILD-UP</span><select className="compact-select" value={phasePlan.onBall} onChange={(event) => updatePhasePlan("onBall", event.target.value as TacticalPhasePlan["onBall"])}><option>Patient build-up</option><option>Quick combinations</option><option>Direct play</option><option>Play through the press</option><option>Overload the flanks</option><option>Switch play early</option></select><small>Choose patient circulation, third-man combinations, early balls, press-breaking passes, wide overloads or quick switches.</small></label><label hidden={tacticsTab !== "transition"}><span>IN TRANSITION</span><select className="compact-select" value={phasePlan.transition} onChange={(event) => updatePhasePlan("transition", event.target.value as TacticalPhasePlan["transition"])}><option>Counter-press</option><option>Counter-attack</option><option>Regroup</option><option>Hold shape</option><option>Release quickly</option><option>Secure possession</option></select><small>Choose counter-pressure, an immediate break, a recovery shape, a compact reset, fast release or controlled possession.</small></label><label hidden={tacticsTab !== "off-ball"}><span>OFF THE BALL · DEFENCE</span><select className="compact-select" value={phasePlan.offBall} onChange={(event) => updatePhasePlan("offBall", event.target.value as TacticalPhasePlan["offBall"])}><option>High press</option><option>Mid block</option><option>Low block</option><option>Press on goal kicks</option><option>Force play wide</option><option>Protect the centre</option></select><small>Set the block height, trigger pressure on restarts, steer attacks wide or guard the central lane.</small></label></div><div className="tactic-slider-list">{([["pressingIntensity", "Pressing intensity"], ["defensiveLine", "Defensive line"], ["passingTempo", "Passing tempo"], ["attackingWidth", "Attacking width"], ["defensiveCompactness", "Defensive compactness"]] as const).map(([field, label]) => <label className="tactic-slider" key={field} hidden={tacticsTab !== "overview" && !(tacticsTab === "on-ball" ? field === "passingTempo" || field === "attackingWidth" : tacticsTab === "off-ball" ? field === "pressingIntensity" || field === "defensiveLine" || field === "defensiveCompactness" : field === "passingTempo" || field === "pressingIntensity")}><span><strong>{label}</strong><b>{career[field] ?? (field === "defensiveCompactness" ? 55 : 50)}</b></span><input type="range" min="0" max="100" value={career[field] ?? (field === "defensiveCompactness" ? 55 : 50)} onChange={(event) => adjust(field, Number(event.target.value))} /><small>{field === "pressingIntensity" ? "Lower conserves energy · higher applies pressure" : field === "defensiveLine" ? "Deep block · high line" : field === "passingTempo" ? "Patient circulation · quick transitions" : field === "attackingWidth" ? "Narrow combinations · stretch the pitch" : "Narrow the lines · protect the space between them"}</small></label>)}</div></div>
        {preparation && <section hidden={tacticsTab !== "scout-report" && tacticsTab !== "match-plans" && tacticsTab !== "analysis"} className="panel card-pad tactical-lab-panel"><div className="card-heading"><div><p className="eyebrow">OPPOSITION PREPARATION · ROUND {preparation.fixture.round}</p><h2>Scout Report</h2></div><Activity size={17} /></div><div className="prep-opponent"><ClubCrest club={preparation.opponent} size="small" /><div><strong>{preparation.opponent.name}</strong><small>{oppositionReport ? `${oppositionReport.opponentStyle} · ${oppositionReport.opponentFormation} · ${oppositionReport.opponentMentality} · ${preparation.opponent.city}` : `Next opponent · ${preparation.opponent.city}`}</small></div></div>
          {oppositionReport ? <>
            <div className="opposition-scout-report" aria-label={`Opposition report for ${preparation.opponent.name}`}>
              <div className="opposition-report-confidence"><span>SCOUTING CONFIDENCE</span><strong>{oppositionReport.opponentConfidence}%</strong><i><b style={{ width: `${oppositionReport.opponentConfidence}%` }} /></i><small>{oppositionReport.opponentSampleSize ? `${oppositionReport.opponentSampleSize} recent competitive match${oppositionReport.opponentSampleSize === 1 ? "" : "es"} reviewed` : "Limited competitive footage available"}</small></div>
              <div className="opposition-report-form"><span>RECENT FORM · MOST RECENT FIRST</span>{oppositionReport.opponentForm.length ? <div aria-label={`Form ${oppositionReport.opponentForm.join(", ")}`}>{oppositionReport.opponentForm.map((result, index) => <b className={`form-${result.toLowerCase()}`} key={`${result}-${index}`}>{result}</b>)}</div> : <small>No league results recorded yet</small>}</div>
              <div className="opposition-report-detail"><span>REPEATED PATTERN</span><p>{oppositionReport.opponentPattern}</p></div>
              <div className="opposition-report-detail"><span>THREAT</span><p>{oppositionReport.opponentStrength}</p></div>
              <div className="opposition-report-detail"><span>SPACE TO TARGET</span><p>{oppositionReport.opponentWeakness}</p></div>
              <div className="opposition-report-threats"><span>RECENT GOAL CONTRIBUTIONS</span>{oppositionReport.opponentKeyPlayers?.length ? oppositionReport.opponentKeyPlayers.map((player) => <button type="button" key={player.playerId} onClick={() => onPlayerProfile(player.playerId)}><span><strong>{player.playerName}</strong><small>{player.position ?? "First-team player"} · observed in the last {oppositionReport.opponentSampleSize} match reports</small></span><b>{player.goals}G · {player.assists}A</b></button>) : <small>No goal contributions were recorded in the reviewed match reports.</small>}</div>
              {oppositionReport.evidence && <section className="opposition-evidence" aria-label="Opposition match evidence">
                <span>ANALYST EVIDENCE</span>
                <div className="opposition-evidence-metrics">
                  <div><small>Setup consistency</small><strong>{oppositionReport.evidence.tacticalMatches ? oppositionReport.evidence.consistency + "%" : "—"}</strong></div>
                  <div><small>xG per match</small><strong>{oppositionReport.evidence.xG?.toFixed(2) ?? "—"}</strong></div>
                  <div><small>xGA per match</small><strong>{oppositionReport.evidence.xGA?.toFixed(2) ?? "—"}</strong></div>
                </div>
                <div className="opposition-evidence-splits">{([["Home", oppositionReport.evidence.home], ["Away", oppositionReport.evidence.away]] as const).map(([label, split]) => <div key={label}><strong>{label}</strong><small>{split.matches} matches · {split.possession === null ? "No possession data" : split.possession + "% possession"} · {split.xG === null ? "No xG data" : split.xG.toFixed(2) + " xG"}</small></div>)}</div>
                <small>{oppositionReport.evidence.statsMatches} matches with statistics · {oppositionReport.evidence.tacticalMatches} with tactical records. {oppositionReport.evidence.caveats.join(" · ")}</small>
              </section>}
              <div className="opposition-report-lineup"><span>MOST OBSERVED STARTERS</span><small>{oppositionReport.opponentLineupSampleSize ?? 0} of {oppositionReport.opponentSampleSize} reports include a saved starting XI</small>{oppositionReport.opponentObservedPlayers?.length ? <div>{oppositionReport.opponentObservedPlayers.map((player) => <button type="button" key={player.playerId} aria-label={`${player.playerName}, ${player.position}, started in ${player.starts} observed matches`} onClick={() => onPlayerProfile(player.playerId)}><strong>{player.playerName}</strong><small>{player.position} · started {player.starts}/{oppositionReport.opponentLineupSampleSize} observed</small>{player.currentClubId !== preparation.opponent.id && <em>Moved since report</em>}</button>)}</div> : <p>No saved starting XIs were available for these matches.</p>}</div>
<div className="opposition-report-counter"><span>RECOMMENDED PLAN</span><strong>{oppositionReport.recommendedPlan}</strong><p>{tacticalAdvice?.style} · {tacticalAdvice?.formation}</p>{tacticalAdvice && <div className="advice-settings"><span>Press <b>{tacticalAdvice.pressingIntensity}</b></span><span>Defensive line <b>{tacticalAdvice.defensiveLine}</b></span><span>Tempo <b>{tacticalAdvice.passingTempo}</b></span><span>Width <b>{tacticalAdvice.attackingWidth}</b></span></div>}<small>Applies the reported plan and reshapes your current XI. You can adjust every setting afterwards.</small><button type="button" className="button button-primary" onClick={() => { rememberSelection(); setCareer(applyOppositionTacticalAdvice(career)); setOppositionScoutNotice("Recommended tactics applied. Review your starting XI before kick-off."); }}>Apply to next match</button></div>
            </div>
            <div className="prep-choices" role="group" aria-label="Choose a match preparation rehearsal">{MATCH_PREPARATION_PLANS.map((plan) => <button type="button" key={plan} aria-pressed={preparation.plan === plan} className={preparation.plan === plan ? "selected" : ""} onClick={() => setCareer(setMatchPreparation(career, plan))}>{plan}</button>)}</div>
          </> : <div className="opposition-scout-locked"><div><span className="eyebrow">{oppositionAssignment?.status === "In progress" ? "SCOUTING UNDERWAY" : "REPORT NOT COMMISSIONED"}</span><strong>{oppositionAssignment?.status === "In progress" ? `Report due in ${oppositionDaysRemaining} game day${oppositionDaysRemaining === 1 ? "" : "s"}` : "Send the analysis team"}</strong><p>{oppositionAssignment?.status === "In progress" ? "The shape, recent form and tactical tendencies stay confidential until the scouts file their report." : "Commission a pre-match report to reveal their shape, recent form, threats and a tailored rehearsal."}</p>{!oppositionAssignment && <button type="button" className="button button-primary button-small" disabled={!preparation.canCommission} onClick={commissionOppositionReport}>Commission report · {formatMoney(oppositionCost)}</button>}{!oppositionAssignment && !preparation.canCommission && <small>{preparation.daysUntilFixture < 2 ? "There is not enough time before kickoff to complete the report." : getClub(career).balance < oppositionCost ? "The club does not have the funds for this assignment." : "This report cannot be commissioned right now."}</small>}</div><Shield size={19} /></div>}
          {oppositionScoutNotice && <p className="saved-tactics-message" role="status">{oppositionScoutNotice}</p>}
          <div className="prep-feedback"><Lightbulb size={16} /><div><strong>ASSISTANT COACH · INSIGHT {preparation.coachInsight}</strong><p>{preparation.feedback}</p>{oppositionReport && <small>Style read: {preparation.recommendedStyle} counters their {oppositionReport.opponentStyle.toLowerCase()} approach. Current system: {preparation.styleAdvantage > 0 ? "favourable matchup" : preparation.styleAdvantage < 0 ? "opposition has the style edge" : "even matchup"}. {preparation.plan ? `Rehearsal effect: ${preparation.matchRatingAdjustment > 0 ? "+" : ""}${preparation.matchRatingAdjustment.toFixed(2)} team rating for this match.` : "Choose a rehearsal and decide whether your current system can exploit the matchup."}</small>}</div></div></section>}
        <div hidden={tacticsTab !== "overview"} className="lineup-panel"><div className="card-heading"><div><p className="eyebrow">MATCHDAY SELECTION</p><h2>Starting XI</h2></div><span>{selected.length} / 11</span></div><StartingXISelector career={career} setCareer={setCareer} />{["GK", "DEF", "MID", "FWD"].map((position, index) => <div className="lineup-row" key={position}><span className="lineup-position">{position}</span><div>{grouped[index].map((player) => <span className="lineup-player" key={player.id}>{player.name} · {player.role ?? position}</span>)}</div></div>)}{selected.length < 11 && <p className="lineup-warning"><Lightbulb size={14} /> Choose {11 - selected.length} more player{selected.length === 10 ? "" : "s"} from your squad.</p>}</div>
        <section hidden={tacticsTab !== "set-pieces"} className="panel card-pad set-piece-panel"><div className="card-heading"><div><p className="eyebrow">DEAD-BALL PREPARATION</p><h2>Dead-ball playbook</h2></div><Flag size={17} /></div><p className="set-piece-intro">Build a first-choice taker and a two-player fallback order for each dead-ball duty. If a player is unavailable on matchday, the next fit starter takes over automatically.</p>
          <div className="set-piece-subtabs" role="tablist" aria-label="Set-piece categories">{([["corners", "Corners"], ["free-kicks", "Free Kicks & Throws"], ["penalties", "Penalties"]] as const).map(([id, label]) => <button type="button" key={id} role="tab" aria-selected={setPieceTab === id} className={setPieceTab === id ? "active" : ""} onClick={() => setSetPieceTab(id)}>{label}</button>)}</div><p className="set-piece-category-note">{setPieceTab === "corners" ? "Choose the delivery, attacking movement, target and defensive setup for both corner sides." : setPieceTab === "free-kicks" ? "Choose your free-kick routine and assign reliable takers for direct and wide deliveries." : "Choose a first-choice penalty taker and two fit backups."}</p><div className="set-piece-grid set-piece-options-grid">
            <label hidden={setPieceTab !== "corners"}>Corners · delivery<select className="field-select" value={setPiecePlan.cornerDelivery} onChange={(event) => setCareer(setSetPieceSelection(career, "cornerDelivery", event.target.value))}>{CORNER_DELIVERIES.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label hidden={setPieceTab !== "corners"}>Corners · movement pattern<select className="field-select" value={setPiecePlan.cornerRoutine} onChange={(event) => setCareer(setSetPieceSelection(career, "cornerRoutine", event.target.value))}>{CORNER_ROUTINES.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label hidden={setPieceTab !== "corners"}>Primary target<select className="field-select" value={setPiecePlan.cornerTargetId} onChange={(event) => setCareer(setSetPieceSelection(career, "cornerTargetId", event.target.value))}>{setPiecePlayers.filter((player) => player.position !== "GK").map((player) => <option key={player.id} value={player.id}>{player.name} · {player.position} · {player.attributes?.strength ?? 50} strength</option>)}</select></label>
            <label hidden={setPieceTab !== "free-kicks"}>Free-kick routine<select className="field-select" value={setPiecePlan.freeKickRoutine} onChange={(event) => setCareer(setSetPieceSelection(career, "freeKickRoutine", event.target.value))}>{FREE_KICK_ROUTINES.map((option) => <option key={option}>{option}</option>)}</select></label>
            <label hidden={setPieceTab !== "corners"}>Defend corners<select className="field-select" value={setPiecePlan.cornerDefence} onChange={(event) => setCareer(setSetPieceSelection(career, "cornerDefence", event.target.value))}>{CORNER_DEFENCES.map((option) => <option key={option}>{option}</option>)}</select></label>
          </div>
          <div className="set-piece-duty-grid" role="group" aria-label="Set-piece takers and fallback order">{setPieceDutyCards.filter(({ duty }) => setPieceTab === "corners" ? duty === "leftCorner" || duty === "rightCorner" : setPieceTab === "free-kicks" ? duty === "freeKick" || duty === "throwIn" : duty === "penalty").map(({ duty, label, attribute, detail }) => {
            const assignment = setPiecePlan.duties[duty];
            const slots = [{ key: "primary" as const, title: "First choice", value: assignment.primaryId }, { key: "backup-1" as const, title: "Backup 1", value: assignment.fallbackIds[0] ?? "" }, { key: "backup-2" as const, title: "Backup 2", value: assignment.fallbackIds[1] ?? "" }];
            return <article className="set-piece-duty-card" key={duty}><div className="set-piece-duty-heading"><div><strong>{label}</strong><small>{detail}</small></div><span>{setPiecePlayers.find((player) => player.id === assignment.primaryId)?.attributes?.[attribute] ?? 50}<small>skill</small></span></div>{slots.map(({ key, title, value }) => {
              const otherAssigned = slots.filter((slot) => slot.key !== key).map((slot) => slot.value);
              const options = key === "primary" ? setPiecePlayers : setPiecePlayers.filter((player) => player.id === value || !otherAssigned.includes(player.id));
              return <label className="set-piece-duty-slot" key={key}><span>{title}</span><select className="field-select" aria-label={`${title} for ${label}`} value={value} disabled={!setPiecePlayers.length} onChange={(event) => setDutyPlayer(duty, key, event.target.value)}>{options.map((player) => <option key={player.id} value={player.id}>{player.name} · {player.attributes?.[attribute] ?? 50}</option>)}</select></label>;
            })}</article>;
          })}</div>
          <div className="set-piece-impact"><span><small>ATTACKING ROUTINES</small><strong>+{setPieceEffects.attackingXg.toFixed(3)} xG / match</strong></span><span><small>CORNER DEFENCE</small><strong>−{setPieceEffects.defendingXg.toFixed(3)} xG allowed / match</strong></span><small>Estimated from the starters’ current technical and physical attributes.</small></div></section>
      </section>
      <section hidden={tacticsTab !== "player-roles"} className="panel card-pad role-learning-panel"><div className="card-heading"><div><p className="eyebrow">PLAYER INSTRUCTIONS</p><h2>Tactical role map</h2></div><Activity size={17} /></div><p>Give each starter a distinct job and one individual instruction. Attribute fit and practice affect how effectively they carry it out; the selected instruction also changes match strength and live movement.</p><div className="tactical-role-list">{visibleRolePlayers.map((player) => { const assessment = getPlayerRoleAssessment(player); const instruction = getPlayerInstructionAssessment(career, player.id); const assignedPosition = getFormationSlots(career.formation)[career.lineup.indexOf(player.id)] ?? player.position; const slotFit = getPlayerPositionProficiency(player, assignedPosition); return <article className="tactical-role-row" key={player.id}><div className="tactical-role-player"><button type="button" onClick={() => onPlayerProfile(player.id)}>{player.name}</button><span>Natural {player.position} · {assignedPosition} slot fit {slotFit}%</span></div><select className="compact-select" aria-label={`Tactical role for ${player.name}`} value={assessment.role} onChange={(event) => setCareer(setPlayerRole(career, player.id, event.target.value))}>{getPlayerRoleOptions(player).map((role) => <option key={role}>{role}</option>)}</select><small className="tactical-role-guidance">{tacticalRoleGuidance(assessment.role)}</small><label className="tactical-instruction-control"><span>INDIVIDUAL INSTRUCTION</span><select className="compact-select" aria-label={`Individual instruction for ${player.name}`} value={getPlayerIndividualInstruction(career, player.id)} onChange={(event) => setCareer(setPlayerIndividualInstruction(career, player.id, event.target.value))}>{getPlayerIndividualInstructionOptions(player.position).map((option) => <option key={option}>{option}</option>)}</select><small>{instruction.guidance}</small></label><div className="tactical-role-readiness"><span><b>{assessment.fit}</b> role fit · <b>{instruction.fit}</b> instruction fit</span><i><b style={{ width: `${assessment.fit}%` }} /></i><small>{assessment.familiarity}% role understanding · {instruction.familiarity}% instruction familiarity · {instruction.skillFit}% attribute match</small></div></article>; })}{!selected.length && <div className="tactical-role-empty">Select your starting players to assign tactical roles.</div>}</div><div className="tactical-role-pagination"><span>{selected.length ? `${rolePage + 1} / ${rolePageCount} · ${selected.length} starters` : "No starters selected"}</span><button type="button" className="button button-secondary button-small" aria-label="Previous player roles" disabled={rolePage === 0} onClick={() => setRolePage((value) => Math.max(0, value - 1))}><ChevronLeft size={14} /></button><button type="button" className="button button-secondary button-small" aria-label="Next player roles" disabled={rolePage >= rolePageCount - 1} onClick={() => setRolePage((value) => Math.min(rolePageCount - 1, value + 1))}><ChevronRight size={14} /></button></div></section>
    </div>
  </div>;
}

function Fixtures({ career, setCareer, onAdvance, seasonEnd, onClubProfile }: { career: Career; setCareer: (career: Career) => void; onAdvance: () => void; seasonEnd: boolean; onClubProfile: (clubId: string) => void }) {
  const [openedMatchId, setOpenedMatchId] = useState<string | null>(null);
  const [friendlyOpponentId, setFriendlyOpponentId] = useState("");
  const [tournamentOpponentIds, setTournamentOpponentIds] = useState<[string, string, string]>(["", "", ""]);
  const [preSeasonNotice, setPreSeasonNotice] = useState("");
  const clubContinent = WORLD_COUNTRIES.find((country) => country.country === getClub(career).country)?.continent ?? "Europe";
  const [selectedContinent, setSelectedContinent] = useState<string>(clubContinent);
  const [selectedCompetitionName, setSelectedCompetitionName] = useState("");
  useEffect(() => { setSelectedContinent(clubContinent); setSelectedCompetitionName(""); }, [career.id, career.clubId, clubContinent]);
  const league = getCurrentLeague(career);
  const fixtures = career.fixtures.filter((fixture) => fixture.leagueId === league.id && fixture.round >= Math.max(1, career.round - 2) && fixture.round <= Math.min(league.rounds, career.round + 5));
  const open = career.fixtures.filter((fixture) => fixture.leagueId === league.id && fixture.round === career.round);
  const openedMatch = openedMatchId ? getCareerFixture(career, openedMatchId) : null;
  const currentFixture = getNextFixture(career);
  const matchday = Boolean(currentFixture && getCalendarDate(career) >= currentFixture.date);
  const preSeason = getPreSeasonPlanInfo(career);
  const preSeasonInvitations = getPreSeasonFriendlyInvitations(career);
  const scheduledFriendlyOpponents = new Set(preSeason.scheduled.map((fixture) => fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId));
  const friendlyClubOptions = career.clubs
    .filter((club) => club.id !== career.clubId && !scheduledFriendlyOpponents.has(club.id) && club.country === getClub(career).country)
    .sort((first, second) => Math.abs(first.reputation - getClub(career).reputation) - Math.abs(second.reputation - getClub(career).reputation) || first.name.localeCompare(second.name))
    .slice(0, 60);
  useEffect(() => {
    setFriendlyOpponentId("");
    setTournamentOpponentIds(["", "", ""]);
    setPreSeasonNotice("");
  }, [career.id, career.season, career.clubId]);
  const cup = career.domesticCup;
  const cupFixtures = (career.domesticCupFixtures ?? []).filter((fixture) => fixture.competitionRound === cup?.round).sort((first, second) => first.id.localeCompare(second.id));
  const continentalCompetitions = career.continentalCompetitions ?? [];
  const selectedContinental = continentalCompetitions.find((competition) => competition.continent === selectedContinent && (!selectedCompetitionName || competition.name === selectedCompetitionName))
    ?? continentalCompetitions.find((competition) => competition.continent === selectedContinent)
    ?? continentalCompetitions[0];
  const continentalFixtures = selectedContinental ? (career.continentalFixtures ?? []).filter((fixture) => fixture.competitionName === selectedContinental.name && fixture.competitionRound === selectedContinental.round).sort((first, second) => first.id.localeCompare(second.id)) : [];
  const continentalQualificationSlots = selectedContinental ? [...new Set(selectedContinental.entrants.map((entrant) => entrant.qualificationSlot))].sort((first, second) => first - second) : [];
  const continentalHistory = [...(career.continentalHistory ?? [])].sort((first, second) => second.season - first.season || first.continent.localeCompare(second.continent) || first.name.localeCompare(second.name));
  const scheduleFriendly = (opponentId: string) => {
    if (!opponentId) return;
    const next = schedulePreSeasonFriendly(career, opponentId);
    if (next === career) { setPreSeasonNotice("That club is unavailable or the friendly calendar is full."); return; }
    setCareer(next);
    setFriendlyOpponentId("");
    setPreSeasonNotice("Friendly arranged. It has been added to your calendar.");
  };
  const scheduleInvitational = () => {
    if (tournamentOpponentIds.some((id) => !id)) return;
    const next = schedulePreSeasonInvitational(career, tournamentOpponentIds);
    if (next === career) { setPreSeasonNotice("Choose three different clubs and leave room for all three tournament matches."); return; }
    setCareer(next);
    setTournamentOpponentIds(["", "", ""]);
    setPreSeasonNotice("The four-club invitational is scheduled across three match dates.");
  };
  const renderFixture = (fixture: Fixture, cupTie = false) => {
    const isUser = fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId;
    const isCurrent = currentFixture?.id === fixture.id && !fixture.played;
    const home = getClub(career, fixture.homeClubId);
    const away = getClub(career, fixture.awayClubId);
    const homeName = getReadableClubLabel(career, fixture.homeClubId, home.name);
    const awayName = getReadableClubLabel(career, fixture.awayClubId, away.name);
    const score = fixture.played
      ? `${fixture.homeGoals} – ${fixture.awayGoals}${fixture.homePenalties !== undefined ? ` · pens ${fixture.homePenalties}–${fixture.awayPenalties}` : ""}`
      : <span>{formatGameTime(15)}</span>;
    const roundLabel = fixture.competition === "continental-cup" ? getContinentalStageName(fixture.competitionName, fixture.competitionRound ?? 1) : cupTie ? `CUP ROUND ${fixture.competitionRound}` : `MATCHDAY ${fixture.round}`;
    return <div key={fixture.id} className={`fixture-row ${isCurrent ? "fixture-current" : ""} ${isUser ? "fixture-user" : ""}`}><div className="fixture-round"><small>{roundLabel}</small><strong>{String(cupTie ? fixture.competitionRound : fixture.round).padStart(2, "0")}</strong></div><div className="fixture-date">{pageDate(fixture.date)}</div><div className="fixture-home"><strong>{homeName}</strong><ClubCrest club={home} size="small" /></div><div className="fixture-score">{score}</div><div className="fixture-away"><ClubCrest club={away} size="small" /><strong>{awayName}</strong></div><div className="fixture-status">{fixture.played ? <button type="button" className="fixture-report-button" onClick={() => setOpenedMatchId(fixture.id)}>MATCH REPORT</button> : isCurrent ? <span className="up-next-label">UP NEXT</span> : <span className="scheduled-label">SCHEDULED</span>}</div></div>;
  };
  return <><SectionHeading kicker={league.name.toUpperCase() + " · " + (2026 + career.season - 1) + "/" + String(2027 + career.season - 1).slice(-2)} title="Fixtures & results" detail="League fixtures, domestic cups and continental competitions share the season calendar." action={<button className="button button-primary" onClick={onAdvance}>{career.unemployed ? "Advance world" : seasonEnd ? "Begin next season" : matchday ? currentFixture?.competition === "national-cup" ? "National Cup Match" : currentFixture?.competition === "continental-cup" ? `${currentFixture.competitionName ?? "Cup"} Match` : "Match Day" : "Advance one day"}{matchday && !career.unemployed ? <Flag size={15} /> : <Clock3 size={15} />}</button>} />
    <EuropeanCoefficients career={career} />
    {(preSeason.open || preSeason.count > 0) && <section className="panel preseason-planner" aria-labelledby="preseason-title">
      <div className="preseason-planner-heading"><div><p className="eyebrow">PRE-SEASON · MATCH PREPARATION</p><h2 id="preseason-title">Friendly fixtures</h2><p>{preSeason.open ? `Arrange two to five warm-up matches before the league opener on ${preSeason.openerDate ? pageDate(preSeason.openerDate) : "the scheduled date"}. Friendly results do not count in the league.` : "Your pre-season fixtures and results are kept here for the season record."}</p></div><div className="preseason-count"><strong>{preSeason.count}<small> / {preSeason.maximum}</small></strong><span>{preSeason.count < preSeason.minimum ? `${preSeason.minimum - preSeason.count} more needed` : "matches arranged"}</span></div></div>
      {preSeason.open && <>
        {preSeason.daysToOpener !== null && <div className={`preseason-deadline ${preSeason.daysToOpener <= 14 && preSeason.count < preSeason.minimum ? "is-urgent" : ""}`}><CalendarDays size={15} /><span>{preSeason.daysToOpener} days until the league opener</span><strong>{preSeason.count >= preSeason.minimum ? "READY TO ADVANCE" : `MINIMUM ${preSeason.minimum} MATCHES`}</strong></div>}
        {preSeasonInvitations.length > 0 && <div className="preseason-invitations"><div className="preseason-subheading"><strong>Club invitations</strong><span>Accept a showcase or regional warm-up</span></div><div className="preseason-invitation-grid">{preSeasonInvitations.map((invitation) => <article key={invitation.club.id}><span>{invitation.type.toUpperCase()}</span><strong>{getReadableClubLabel(career, invitation.club.id, invitation.club.name)}</strong><small>{invitation.club.leagueId === getClub(career).leagueId ? "Same division" : "Different level"} · {invitation.club.country}</small><button type="button" className="button button-secondary button-small" disabled={preSeason.count >= preSeason.maximum} onClick={() => scheduleFriendly(invitation.club.id)}>Accept invitation</button></article>)}</div></div>}
        <div className="preseason-arrange-grid"><div className="preseason-arrange-card"><div><strong>Arrange a friendly</strong><small>Choose a club for a single warm-up fixture.</small></div><div className="preseason-form-row"><select className="field-select" aria-label="Choose friendly opponent" value={friendlyOpponentId} onChange={(event) => setFriendlyOpponentId(event.target.value)}><option value="">Choose a club…</option>{friendlyClubOptions.map((club) => <option value={club.id} key={club.id}>{getReadableClubLabel(career, club.id, club.name)} · {club.leagueId}</option>)}</select><button type="button" className="button button-primary button-small" disabled={!friendlyOpponentId || preSeason.count >= preSeason.maximum} onClick={() => scheduleFriendly(friendlyOpponentId)}>Arrange</button></div></div>
          <div className="preseason-arrange-card"><div><strong>Stage a four-club invitational</strong><small>Three matches for your club across three dates.</small></div><div className="preseason-tournament-selects">{tournamentOpponentIds.map((selectedId, index) => { const available = friendlyClubOptions.filter((club) => !tournamentOpponentIds.some((otherId, otherIndex) => otherIndex !== index && otherId === club.id)); return <select className="field-select" aria-label={`Choose invitational club ${index + 1}`} value={selectedId} key={index} onChange={(event) => setTournamentOpponentIds((current) => current.map((id, itemIndex) => itemIndex === index ? event.target.value : id) as [string, string, string])}><option value="">Club {index + 1}…</option>{available.map((club) => <option value={club.id} key={club.id}>{getReadableClubLabel(career, club.id, club.name)}</option>)}</select>; })}</div><button type="button" className="button button-secondary button-small" disabled={tournamentOpponentIds.some((id) => !id) || preSeason.count + 3 > preSeason.maximum} onClick={scheduleInvitational}>Schedule invitational</button></div>
        </div>
      </>}
      {preSeasonNotice && <p className="preseason-notice" role="status">{preSeasonNotice}</p>}
      {preSeason.scheduled.length > 0 ? <div className="preseason-scheduled-list"><div className="preseason-subheading"><strong>Scheduled matches</strong><span>{preSeason.scheduled.filter((fixture) => fixture.played).length} played</span></div>{preSeason.scheduled.map((fixture) => { const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId; const opponent = getClub(career, opponentId); const score = fixture.played ? fixture.homeClubId === career.clubId ? `${fixture.homeGoals}–${fixture.awayGoals}` : `${fixture.awayGoals}–${fixture.homeGoals}` : "v"; return <div className="preseason-match-row" key={fixture.id}><CalendarDays size={15} /><span className="preseason-match-date">{pageDate(fixture.date)}</span><span className="preseason-match-opponent"><strong>{getReadableClubLabel(career, opponentId, opponent.name)}</strong><small>{fixture.competitionName ?? "Pre-season friendly"}</small><small>{getFriendlyFixtureEstimate(career, fixture).venue} · {getFriendlyFixtureEstimate(career, fixture).kickoff}</small><small>Est. income {formatMoney(getFriendlyFixtureEstimate(career, fixture).income)} · Costs {formatMoney(getFriendlyFixtureEstimate(career, fixture).costs)}</small></span><b className={fixture.played ? "is-played" : ""}>{score}</b><span className="preseason-match-status">{fixture.played ? "FULL TIME" : "UPCOMING"}</span></div>; })}</div> : <div className="preseason-empty">No fixtures arranged yet. Accept an invitation, choose a club or build a small pre-season tournament.</div>}
    </section>}
    {cup && <section className="panel domestic-cup-panel"><div className="domestic-cup-heading"><CompetitionTrophy name={cup.name} /><div><p className="eyebrow">NATIONAL KNOCKOUT · {cup.country.toUpperCase()}</p><h2>{competitionDisplayName(cup.name)}</h2><span>{cup.cancelled ? "The season was already underway when this save was upgraded. The cup returns next season." : cup.complete ? `${cup.winnerClubId ? getClub(career, cup.winnerClubId).name : "No eligible club"} ${cup.winnerClubId ? "are the cup holders." : "entered the season without a cup opponent."}` : `Round ${cup.round} of ${cup.totalRounds} · ${cupFixtures.length} ties scheduled · ${cup.byeClubIds.length} clubs received a bye.`}</span></div><div className="domestic-cup-mark"><CompetitionTrophy name={competitionDisplayName(cup.name)} /><strong>{cup.cancelled ? "NEXT SEASON" : cup.complete ? "CHAMPIONS" : `${cup.round}/${cup.totalRounds}`}</strong></div></div><div className="fixture-list domestic-cup-fixture-list">{cupFixtures.map((fixture) => renderFixture(fixture, true))}</div></section>}
    {selectedContinental && <section className="panel domestic-cup-panel continental-cup-panel"><div className="domestic-cup-heading"><CompetitionTrophy name={selectedContinental.name} /><div><p className="eyebrow">{selectedContinental.scope === "league-cup" ? "THE CLUB LEAGUE CUP · PREMIER DIVISION & NATIONAL CHAMPIONSHIP" : selectedContinental.scope === "lower-league-cup" ? "THE CLUB COUNTIES SHIELD · REGIONAL DIVISION ONE TO NON-LEAGUE" : "SIX CONFEDERATIONS · CONTINENTAL CLUB FOOTBALL"}</p><h2>{competitionDisplayName(selectedContinental.name)}</h2><span>{selectedContinental.complete ? `${selectedContinental.winnerClubId ? getClub(career, selectedContinental.winnerClubId).name : "Competition"} are champions.` : `${getContinentalStageName(selectedContinental.name, selectedContinental.round)} · ${selectedContinental.entrants.length} qualified clubs · results feed the permanent record book.`}</span></div><label className="continental-confederation-picker"><span>TOURNAMENT</span><select className="compact-select" aria-label="Choose a cup competition" value={`${selectedContinental.continent}|${selectedContinental.name}`} onChange={(event) => { const [continent, name] = event.target.value.split("|"); setSelectedContinent(continent); setSelectedCompetitionName(name); }}>{continentalCompetitions.map((competition) => <option key={`${competition.continent}|${competition.name}`} value={`${competition.continent}|${competition.name}`}>{competition.country ?? competition.continent} · {competitionDisplayName(competition.name)}</option>)}</select></label><div className="domestic-cup-mark"><CompetitionTrophy name={competitionDisplayName(selectedContinental.name)} /><strong>{selectedContinental.complete ? "CHAMPIONS" : `${selectedContinental.round}/${selectedContinental.totalRounds}`}</strong></div></div><div className="fixture-list domestic-cup-fixture-list">{continentalFixtures.map((fixture) => renderFixture(fixture, true))}</div>{selectedContinental.entrants.some((entrant) => entrant.clubId === career.clubId) && <p className="continental-qualified-note">{getClub(career).name} qualified for this season’s {selectedContinental.name}.</p>}<details className="continental-qualification"><summary><span>QUALIFIED CLUB FIELD</span><small>{selectedContinental.entrants.length} clubs · select a club to open its profile</small></summary><div className="continental-qualification-slots">{continentalQualificationSlots.map((slot) => { const entrants = selectedContinental.entrants.filter((entrant) => entrant.qualificationSlot === slot).sort((first, second) => first.seed - second.seed); return <section key={slot}><div className="continental-qualification-slot-heading"><strong>{slot === 1 ? "Champions & first coefficient places" : `Domestic place ${slot}`}</strong><span>{entrants.length} CLUBS</span></div>{entrants.map((entrant) => { const club = getClub(career, entrant.clubId); return <button type="button" key={entrant.clubId} onClick={() => onClubProfile(entrant.clubId)}><span className="continental-qualification-seed">{String(entrant.seed).padStart(2, "0")}</span><ClubCrest club={club} size="small" /><span className="continental-qualification-club"><strong>{getReadableClubLabel(career, entrant.clubId, entrant.clubName)}</strong><small>{entrant.country} · {entrant.qualificationRoute}{entrant.leaguePosition ? ` · ${ordinalLabel(entrant.leaguePosition)}` : ""}</small></span><ChevronRight size={14} /></button>; })}</section>; })}</div></details></section>}
    {continentalHistory.length > 0 && <section className="panel domestic-cup-history-panel"><div className="domestic-cup-heading"><div><p className="eyebrow">PERMANENT RECORD</p><h2>Cup champions</h2><span>Every final remains linked to its match report and its qualified-club field.</span></div><Trophy size={20} /></div><div className="domestic-cup-history-grid">{continentalHistory.slice(0, 12).map((record) => { const final = record.final; const finalFixture = final && record.matches?.find((fixture) => fixture.homeClubId === final.homeClubId && fixture.awayClubId === final.awayClubId && fixture.date === final.date); return <article className="domestic-cup-history-card" key={`${record.continent}-${record.name}-${record.season}`}><span>SEASON {record.season} · {(record.country ?? record.continent).toUpperCase()}</span><strong>{record.winnerClubId ? getClub(career, record.winnerClubId).name : "Final recorded"}</strong><small>{final ? `${getClub(career, final.homeClubId).name} ${final.homeGoals}–${final.awayGoals} ${getClub(career, final.awayClubId).name}${final.homePenalties === undefined ? "" : ` · pens ${final.homePenalties}–${final.awayPenalties}`}` : record.name}</small><button type="button" className="fixture-report-button" disabled={!finalFixture} onClick={() => finalFixture && setOpenedMatchId(finalFixture.id)}>FINAL REPORT</button></article>; })}</div></section>}
    {(career.domesticCupHistory ?? []).some((record) => record.final && record.winnerClubId && record.runnerUpClubId) && <section className="panel domestic-cup-history-panel"><div className="domestic-cup-heading"><div><p className="eyebrow">PERMANENT RECORD</p><h2>National cup archive</h2><span>Past winners and every saved tie remain available across seasons.</span></div><Trophy size={20} /></div><div className="domestic-cup-history-grid">{(career.domesticCupHistory ?? []).filter((record) => record.final && record.winnerClubId && record.runnerUpClubId).slice(0, 6).map((record) => { const final = record.final!; const finalFixture = record.matches?.find((fixture) => fixture.homeClubId === final.homeClubId && fixture.awayClubId === final.awayClubId && fixture.date === final.date); const winner = getClub(career, record.winnerClubId!).name; const runnerUp = getClub(career, record.runnerUpClubId!).name; const score = `${final.homeGoals}–${final.awayGoals}${final.homePenalties === undefined ? "" : ` · pens ${final.homePenalties}–${final.awayPenalties}`}`; return <article className="domestic-cup-history-card" key={`${record.country}-${record.season}`}><span>SEASON {record.season} · {record.name}</span><strong>{winner}</strong><small>{score} · runners-up {runnerUp}</small><button type="button" className="fixture-report-button" disabled={!finalFixture} onClick={() => finalFixture && setOpenedMatchId(finalFixture.id)}>FINAL REPORT</button></article>; })}</div></section>}
    <FixtureTravelBrief career={career} /><div className="fixtures-toolbar"><div className="fixtures-key"><span><i className="fixture-current-dot" /> Current matchday</span><span><i className="fixture-played-dot" /> Played</span></div><span>{league.rounds} MATCHDAYS · {league.clubs} CLUBS</span></div><div className="fixture-list">{fixtures.map((fixture) => renderFixture(fixture))}</div><div className="season-fixture-foot"><span>{open.length ? `${open.length} fixtures scheduled for this matchday` : "All fixtures completed"}</span><span>Open a played result for its timeline and match data.</span></div>{openedMatch && <MatchReportDialog career={career} fixture={openedMatch} onClose={() => setOpenedMatchId(null)} />}</>;
}

const INTERNATIONAL_NATIONAL_AGE_RANGES = { Senior: [21, 40, 23], U21: [18, 20, 20], U18: [16, 17, 18], U17: [15, 16, 18], U16: [14, 15, 18], U15: [13, 14, 18] } as const;

function InternationalFootball({ career, onPlayerProfile }: { career: Career; onPlayerProfile: (playerId: string, known: boolean) => void }) {
  const clubCountry = getClub(career).country;
  const defaultConfederation = WORLD_COUNTRIES.find((entry) => entry.country === clubCountry)?.continent ?? "Europe";
  const confederations = [...new Set(WORLD_COUNTRIES.map((entry) => entry.continent))];
  const [selectedConfederation, setSelectedConfederation] = useState<string>(defaultConfederation);
  const [nationalSquadCountry, setNationalSquadCountry] = useState<string>(clubCountry);
  const [nationalSquadGroup, setNationalSquadGroup] = useState<"Senior" | "U21" | "U18" | "U17" | "U16" | "U15">("Senior");
  useEffect(() => setSelectedConfederation(defaultConfederation), [career.id, career.clubId, defaultConfederation]);
  useEffect(() => setNationalSquadCountry(clubCountry), [career.id, career.clubId, clubCountry]);
  const currentFixtures = career.internationalFixtures ?? [];
  const archivedFixtures = career.internationalArchive ?? [];
  const allFixtures = [...archivedFixtures, ...currentFixtures];
  const upcomingFixtures = currentFixtures.filter((fixture) => !fixture.played).sort((first, second) => first.date.localeCompare(second.date));
  const nextDate = upcomingFixtures[0]?.date;
  const previousDate = allFixtures.filter((fixture) => fixture.played).map((fixture) => fixture.date).sort().at(-1);
  const focusDate = nextDate ?? previousDate;
  const focusFixtures = focusDate ? currentFixtures.filter((fixture) => fixture.date === focusDate).sort((first, second) => first.homeCountry.localeCompare(second.homeCountry)) : [];
  const representedCountries = new Set(career.players.map((player) => player.nationality).filter((country): country is string => Boolean(country)));
  const spotlightFixtures = focusFixtures.filter((fixture) => representedCountries.has(fixture.homeCountry) || representedCountries.has(fixture.awayCountry));
  const displayFixtures = (spotlightFixtures.length ? spotlightFixtures : focusFixtures).slice(0, 12);
  const callups = nextDate ? getInternationalCallups(career, nextDate) : [];
  const caps = career.players.reduce((sum, player) => sum + (player.internationalCaps ?? 0), 0);
  const clubCaps = career.players.filter((player) => player.clubId === career.clubId && (player.internationalCaps ?? 0) > 0).sort((first, second) => (second.internationalCaps ?? 0) - (first.internationalCaps ?? 0)).slice(0, 5);
  const windows = [...new Map(currentFixtures.map((fixture) => [fixture.window, fixture])).values()];
  const groupTables = getInternationalTables(career).filter((group) => group.confederation === selectedConfederation);
  const nationalAgeRanges = INTERNATIONAL_NATIONAL_AGE_RANGES;
  const nationalRange = nationalAgeRanges[nationalSquadGroup];
  const nationalSquad = useMemo(() => {
    const generated = searchWorldDatabase("", "All players", 0, 20_000, { country: nationalSquadCountry, minAge: nationalRange[0], maxAge: nationalRange[1] }).players;
    const liveById = new Map(career.players.filter((player) => player.nationality === nationalSquadCountry && !player.retired).map((player) => [player.id, player]));
    return generated.map((listing) => {
      const live = liveById.get(listing.id);
      const player = live ?? getWorldPlayerDetails(listing.id);
      const clubName = player?.clubId ? getClub(career, player.clubId).name : "Unattached";
      return player ? { player, clubName, selectionScore: (player.overall ?? 0) * 0.72 + (player.morale ?? 55) * 0.12 + (live?.condition ?? 78) * 0.1 + (player.seasonStats?.appearances ? 3 : 0) } : null;
    }).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .sort((first, second) => second.selectionScore - first.selectionScore || second.player.overall - first.player.overall)
      .slice(0, nationalRange[2]);
  }, [career.clubs, career.players, nationalSquadCountry, nationalRange]);
  const confederationFinals = currentFixtures.filter((fixture) => fixture.confederation === selectedConfederation && fixture.competitionStage && fixture.competitionStage !== "Group").sort((first, second) => first.date.localeCompare(second.date) || (first.competitionStage ?? "").localeCompare(second.competitionStage ?? ""));
  const worldCupFixtures = currentFixtures.filter(fixture => fixture.competition === "The Club World Nations Cup");
  const worldCupWinner = worldCupFixtures.find(fixture => fixture.competitionStage === "Final" && fixture.played)?.winnerCountry;
  const focWindow = focusFixtures[0]?.window;
  const dateLabel = focusDate ? pageDate(focusDate) : "To be scheduled";
  const scorerNames = (fixture: InternationalFixture, side: "home" | "away") => (side === "home" ? fixture.homeScorerIds : fixture.awayScorerIds)
    ?.map((id) => career.players.find((player) => player.id === id)?.name)
    .filter((name): name is string => Boolean(name)) ?? [];

  return <div className="international-page">
    <SectionHeading kicker={`THE WORLD GAME · ${2026 + career.season - 1}/${String(2027 + career.season - 1).slice(-2)}`} title="International football" detail="National-team windows, player call-ups and results from across the game's six confederations." action={<span className="international-next-chip"><Globe size={15} /> {nextDate ? `NEXT WINDOW · ${dateLabel}` : "SEASON WINDOWS COMPLETE"}</span>} />
    <section className="international-hero">
      <div className="international-hero-copy"><p className="eyebrow">NATIONAL TEAM CENTRE</p><h2>{focWindow ? `${focWindow} internationals` : "A world between matchdays"}</h2><p>{nextDate ? `The next window falls on ${dateLabel}. Career players are selected from their eligible national squads, then results and appearances are recorded as the calendar reaches the date.` : "International activity returns with the next season's calendar."}</p><div className="international-hero-meta"><span><b>{focusFixtures.length}</b> fixtures in this window</span><span><b>{callups.reduce((sum, group) => sum + group.players.length, 0)}</b> of your players in call-up range</span></div></div>
      <div className="international-orbit" aria-hidden="true"><Globe size={56} strokeWidth={1.1} /><span>WORLD<br />FOOTBALL</span></div>
    </section>
    <section className="international-stat-grid" aria-label="International football overview">
      <article><span>ASSOCIATIONS</span><strong>{WORLD_COUNTRIES.length}</strong><small>Across six confederations</small></article>
      <article><span>WINDOWS</span><strong>{windows.length}</strong><small>Four dates each season</small></article>
      <article><span>SEASON FIXTURES</span><strong>{currentFixtures.length}</strong><small>{currentFixtures.filter((fixture) => fixture.played).length} results recorded</small></article>
      <article><span>CAREER CAPS</span><strong>{caps.toLocaleString("en-GB")}</strong><small>Across players in this save</small></article>
    </section>
    <section className="panel international-squad-panel" aria-labelledby="national-squad-title">
      <div className="international-squad-heading"><div><p className="eyebrow">NATIONAL TEAM SELECTION</p><h2 id="national-squad-title">Explore a national squad</h2></div><span>{nationalSquad.length} selected · {nationalSquadGroup === "Senior" ? "senior" : `${nationalSquadGroup} age group`}</span></div>
      <div className="international-squad-controls"><label>COUNTRY<select className="compact-select" aria-label="Select national team" value={nationalSquadCountry} onChange={(event) => setNationalSquadCountry(event.target.value)}>{WORLD_COUNTRIES.map((entry) => <option value={entry.country} key={entry.country}>{entry.country}</option>)}</select></label><div className="international-age-tabs" role="group" aria-label="Select national team age group">{(Object.keys(nationalAgeRanges) as (keyof typeof nationalAgeRanges)[]).map((group) => <button type="button" key={group} aria-pressed={nationalSquadGroup === group} onClick={() => setNationalSquadGroup(group)}>{group === "Senior" ? "First team" : group}</button>)}</div></div>
      {nationalSquad.length ? <div className="international-squad-roster">{nationalSquad.map(({ player, clubName }) => { const known = managerKnowsPlayer(career, player); return <button type="button" className="international-squad-player" key={player.id} onClick={() => onPlayerProfile(player.id, known)} aria-label={`Open ${player.name}, ${player.position}, age ${player.age}${known ? `, ability ${player.overall}` : ", rating unknown"}`}><PlayerPortrait id={player.id} name={player.name} age={player.age} size="tiny" /><span><strong>{player.name}</strong><small>{player.position} · Age {player.age} · {clubName}</small></span><b>{known ? player.overall : "Unknown"}</b></button>; })}</div> : <div className="international-squad-empty">No eligible players are available for this nation and age group.</div>}
      <p className="international-squad-note">Squad selection reflects simulated ability, form and match involvement. Your starting file knows 20% of world players, more players from your club’s country, and your own players; the rest need scouting before their ratings appear.</p>
    </section>
    <div className="international-window-grid">
      {windows.map((window) => {
        const matches = currentFixtures.filter((fixture) => fixture.window === window.window);
        const date = matches[0]?.date;
        const completed = matches.length > 0 && matches.every((fixture) => fixture.played);
        return <article className={`international-window-card ${completed ? "is-complete" : "is-upcoming"}`} key={window.window}><div className="international-window-icon"><CalendarDays size={16} /></div><div><span>{completed ? "WINDOW COMPLETE" : "UPCOMING WINDOW"}</span><strong>{window.window}</strong><small>{date ? pageDate(date) : "Date pending"} · {matches.length} international fixtures</small></div><b>{completed ? "DONE" : "SCHEDULED"}</b></article>;
      })}
    </div>
    <section className="panel international-tables-panel">
      <div className="international-finals-heading"><div className="competition-trophy-strip"><CompetitionTrophy name="The Club World Nations Cup" /><div><strong>The Club World Nations Cup</strong><div>{worldCupWinner ? `Champions · ${worldCupWinner}` : "Global knockout tournament · every four seasons"}</div></div></div></div>
      {worldCupFixtures.length > 0 && <div className="international-finals-grid">{worldCupFixtures.map(fixture => <article className="international-final-card" key={fixture.id}><div><span>{fixture.competitionStage}</span><small>{pageDate(fixture.date)}</small></div><strong><span>{fixture.homeCountry}</span><b>{fixture.played ? `${fixture.homeGoals}–${fixture.awayGoals}` : "v"}</b><span>{fixture.awayCountry}</span></strong>{fixture.winnerCountry && <em>ADVANCES · {fixture.winnerCountry}</em>}</article>)}</div>}
      <div className="competition-trophy-strip"><CompetitionTrophy name={nationalTournamentName(selectedConfederation)} /><div><strong>{nationalTournamentName(selectedConfederation)}</strong><div>Continental national football · every four seasons</div></div></div>
      <div className="international-finals-grid">{currentFixtures.filter(fixture => fixture.competition === "The Club Continental Nations Cup" && fixture.confederation === selectedConfederation).map(fixture => <article className="international-final-card" key={fixture.id}><div><span>{fixture.competitionStage}</span><small>{pageDate(fixture.date)}</small></div><strong><span>{fixture.homeCountry}</span><b>{fixture.played ? `${fixture.homeGoals}–${fixture.awayGoals}` : "v"}</b><span>{fixture.awayCountry}</span></strong>{fixture.winnerCountry && <em>ADVANCES · {fixture.winnerCountry}</em>}</article>)}</div>
      <div className="international-panel-heading">
        <div><p className="eyebrow">CONTINENTAL COMPETITION</p><h2>The Club Nations League</h2><span>Three group rounds lead into a four-nation finals bracket. March friendlies are reserved for countries outside the finals.</span></div>
        <label className="international-confederation-select"><span>CONFEDERATION</span><select value={selectedConfederation} onChange={(event) => setSelectedConfederation(event.target.value)}>{confederations.map((confederation) => <option value={confederation} key={confederation}>{confederation}</option>)}</select></label>
      </div>
      <div className="international-group-grid">
        {groupTables.map((group) => {
          const fixtures = currentFixtures.filter((fixture) => fixture.competitionGroup === group.group);
          const played = fixtures.filter((fixture) => fixture.played).length;
          const label = group.group.split(" · ").at(-1) ?? group.group;
          return <article className="international-group-card" key={group.group}>
            <header><div><span>{group.confederation.toUpperCase()}</span><h3>{label}</h3></div><b>{played}/{fixtures.length} PLAYED</b></header>
            <div className="international-table-scroll"><table><thead><tr><th>#</th><th>Nation</th><th>P</th><th>W-D-L</th><th>GD</th><th>PTS</th></tr></thead><tbody>{group.standings.map((row, index) => <tr key={row.country} className={index === 0 && row.played > 0 ? "is-group-leader" : ""}><td>{String(index + 1).padStart(2, "0")}</td><th scope="row">{row.country}</th><td>{row.played}</td><td>{row.wins}-{row.draws}-{row.losses}</td><td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td><td><strong>{row.points}</strong></td></tr>)}</tbody></table></div>
          </article>;
        })}
      </div>
      {!groupTables.length && <div className="international-empty"><Globe size={18} /><span>Group tables will appear when the current season’s Nations League fixtures are available.</span></div>}
      <div className="international-finals-block">
        <div className="international-finals-heading"><div><p className="eyebrow">THE ROAD TO THE TITLE</p><h3>{selectedConfederation} finals</h3></div><span>{confederationFinals.length ? `${confederationFinals.filter((fixture) => fixture.played).length}/${confederationFinals.length} PLAYED` : "TOP FOUR QUALIFY"}</span></div>
        {confederationFinals.length ? <div className="international-finals-grid">{confederationFinals.map((fixture) => {
          const stage = fixture.competitionStage ?? "Semi-final";
          const score = fixture.played ? `${fixture.homeGoals} – ${fixture.awayGoals}${fixture.homePenalties !== undefined && fixture.awayPenalties !== undefined ? ` · pens ${fixture.homePenalties}–${fixture.awayPenalties}` : ""}` : "v";
          return <article className="international-final-card" key={fixture.id}><div><span>{stage.toUpperCase()}</span><small>{pageDate(fixture.date)}</small></div><strong><span>{fixture.homeCountry}</span><b>{score}</b><span>{fixture.awayCountry}</span></strong>{fixture.winnerCountry && <em>ADVANCES · {fixture.winnerCountry}</em>}</article>;
        })}</div> : <div className="international-empty"><Trophy size={18} /><span>Complete the November group round to reveal the four qualifiers, semi-finals and title match.</span></div>}
      </div>
    </section>
    <div className="international-content-grid">
      <section className="panel international-panel">
        <div className="international-panel-heading"><div><p className="eyebrow">YOUR CLUB · NATIONAL DUTY</p><h2>Call-up watch</h2><span>{nextDate ? `Selection is based on eligible players ahead of ${dateLabel}.` : "Players with recorded international appearances."}</span></div><span className="international-panel-count">{nextDate ? callups.reduce((sum, item) => sum + item.players.length, 0) : clubCaps.length} PLAYERS</span></div>
        {nextDate && callups.length ? <div className="international-callup-list">{callups.map((group) => <article className="international-callup-group" key={group.country}><div className="international-country-heading"><span>{group.country.slice(0, 3).toUpperCase()}</span><strong>{group.country}<small>{group.players.length} selected from your squad</small></strong><Globe size={14} /></div><div className="international-player-list">{group.players.map((player) => <button className="international-player-row" type="button" key={player.id} onClick={() => onPlayerProfile(player.id, true)}><span className="international-player-position">{player.position}</span><span className="international-player-copy"><strong>{player.name}</strong><small>Age {player.age} · {player.overall} OVR · {player.internationalCaps ?? 0} caps</small></span><ChevronRight size={14} /></button>)}</div></article>)}</div> : clubCaps.length ? <div className="international-player-list">{clubCaps.map((player) => <button className="international-player-row" type="button" key={player.id} onClick={() => onPlayerProfile(player.id, true)}><span className="international-player-position">{player.position}</span><span className="international-player-copy"><strong>{player.name}</strong><small>{player.nationality} · {player.internationalCaps} caps · {player.internationalGoals ?? 0} goals</small></span><ChevronRight size={14} /></button>)}</div> : <div className="international-empty"><Users size={19} /><span>No players from your club are in the next senior call-up group yet. Strong form and development can change that.</span></div>}
      </section>
      <section className="panel international-panel">
        <div className="international-panel-heading"><div><p className="eyebrow">{nextDate ? "NEXT INTERNATIONAL DATE" : "LATEST RESULTS"}</p><h2>{nextDate ? "Fixtures around the world" : "International record"}</h2><span>{focusDate ? `${dateLabel} · ${spotlightFixtures.length || focusFixtures.length} nations represented in this view` : "Results will appear when the calendar reaches a window."}</span></div><Flag size={18} /></div>
        {displayFixtures.length ? <div className="international-results">{displayFixtures.map((fixture) => {
          const homeScorers = scorerNames(fixture, "home");
          const awayScorers = scorerNames(fixture, "away");
          const label = fixture.competitionStage && fixture.competitionStage !== "Group" ? fixture.competitionStage : fixture.competitionGroup ? `${fixture.competition} · group round ${fixture.competitionRound ?? ""}` : fixture.competition;
          const score = fixture.played ? `${fixture.homeGoals} – ${fixture.awayGoals}${fixture.homePenalties !== undefined && fixture.awayPenalties !== undefined ? ` · pens ${fixture.homePenalties}–${fixture.awayPenalties}` : ""}` : "v";
          return <article className="international-result-row" key={fixture.id}><div className="international-result-meta"><span>{fixture.confederation}</span><small>{fixture.played ? "FULL TIME" : label.toUpperCase()}</small></div><div className="international-scoreline"><strong>{fixture.homeCountry}</strong><b>{score}</b><strong>{fixture.awayCountry}</strong></div><div className="international-scorers">{fixture.winnerCountry ? `Through to the next round: ${fixture.winnerCountry}` : homeScorers.length || awayScorers.length ? `${homeScorers.join(", ")}${homeScorers.length && awayScorers.length ? " · " : ""}${awayScorers.join(", ")}` : fixture.played ? "No career player recorded as a scorer" : `${label} · senior teams`}</div></article>;
        })}</div> : <div className="international-empty"><Globe size={19} /><span>Fixtures will be generated for the next international window.</span></div>}
      </section>
    </div>
    <section className="international-club-record panel"><div><p className="eyebrow">THE CLUB'S INTERNATIONAL RECORD</p><h2>Players have a national career too</h2><p>Caps and goals stay on the player dossier across seasons. International appearances also add a small workload, which is reflected in player condition after the window.</p></div><div className="international-record-leaders">{clubCaps.length ? clubCaps.map((player) => <button type="button" key={player.id} onClick={() => onPlayerProfile(player.id, true)}><span>{player.name}</span><strong>{player.internationalCaps} <small>CAPS</small></strong><b>{player.internationalGoals ?? 0} <small>GOALS</small></b></button>) : <span className="muted">No senior caps recorded for this club yet.</span>}</div></section>
  </div>;
}

function CareerCalendar({ career, setCareer, onAdvance }: { career: Career; setCareer: (career: Career) => void; onAdvance: () => void }) {
  const today = getCalendarDate(career);
  const [selectedDate, setSelectedDate] = useState(today);
  const [visibleMonth, setVisibleMonth] = useState(`${today.slice(0, 7)}-01`);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    setSelectedDate(today);
    setVisibleMonth(`${today.slice(0, 7)}-01`);
  }, [today]);
  const year = Number(visibleMonth.slice(0, 4));
  const month = Number(visibleMonth.slice(5, 7)) - 1;
  const firstDay = new Date(Date.UTC(year, month, 1, 12));
  const offset = (firstDay.getUTCDay() + 6) % 7;
  const monthLength = new Date(Date.UTC(year, month + 1, 0, 12)).getUTCDate();
  const calendarDays = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(Date.UTC(year, month, index - offset + 1, 12));
    return date.toISOString().slice(0, 10);
  });
  const clubFixtures = career.fixtures.filter((fixture) => fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId);
  const fixtureDates = new Set(clubFixtures.map((fixture) => fixture.date));
  const internationalDates = new Set((career.internationalFixtures ?? []).map((fixture) => fixture.date));
  const selectedFixture = clubFixtures.find((fixture) => fixture.date === selectedDate);
  const selectedInternational = (career.internationalFixtures ?? []).filter((fixture) => fixture.date === selectedDate);
  const selectedOpponent = selectedFixture ? getClub(career, selectedFixture.homeClubId === career.clubId ? selectedFixture.awayClubId : selectedFixture.homeClubId) : null;
  const selectedLongDate = new Date(`${selectedDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const monthLabel = new Date(`${visibleMonth}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const pendingCalendarActions = getRequiredManagerInboxActions(career);
  const upcomingCalendarFixture = getNextFixture(career);
  const leave = career.managerLeave;
  const leaveActive = leave?.status === "active";
  const leaveDaysLeft = leaveActive ? Math.max(0, Math.round((new Date(`${leave.endDate}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86_400_000)) : 0;
  const moveMonth = (delta: number) => {
    const nextMonth = new Date(Date.UTC(year, month + delta, 1, 12)).toISOString().slice(0, 10);
    setVisibleMonth(nextMonth);
    setSelectedDate(nextMonth);
  };
  const askForLeave = (days: number) => {
    const result = requestManagerLeave(career, days);
    setCareer(result.career);
    setNotice(result.message);
  };
  return <>
    <SectionHeading kicker="THE CLUB SEASON · YEAR PLANNER" title="Calendar & leave" detail="Follow the football year, see every first-team date and ask the board for time away." action={<button type="button" className="button button-primary" disabled={isSeasonComplete(career)} onClick={onAdvance}>{career.unemployed ? "Advance world" : leaveActive ? "Continue holiday" : "Advance one day"}<Clock3 size={15} /></button>} />
    {notice && <div className={`inline-notice ${leaveActive ? "calendar-success-notice" : ""}`}><Shield size={15} />{notice}<button type="button" aria-label="Dismiss leave update" onClick={() => setNotice("")}><X size={13} /></button></div>}
    <section className="panel calendar-next-stop" aria-label="Calendar advance preview"><div><p className="eyebrow">ADVANCE PREVIEW</p><strong>{career.activeMatch && !isManagedMatchComplete(career.activeMatch) ? "Finish the live match first" : pendingCalendarActions.length ? "Required inbox decisions" : upcomingCalendarFixture ? "Next scheduled fixture" : "No club fixture scheduled"}</strong><span>{pendingCalendarActions.length ? pendingCalendarActions.length + " decisions need attention before advancing." : upcomingCalendarFixture ? pageDate(upcomingCalendarFixture.date) + " · " + getClub(career, upcomingCalendarFixture.homeClubId === career.clubId ? upcomingCalendarFixture.awayClubId : upcomingCalendarFixture.homeClubId).name : "Other scheduled events may still be processed."}</span></div>{leaveActive && <small>Leave ends {pageDate(leave.endDate)}</small>}<small>Scouting reports or urgent news may interrupt advancement.</small></section>
    <div className="calendar-layout">
      <section className="panel season-calendar" aria-label="Season calendar">
        <div className="season-calendar-head"><div><p className="eyebrow">SEASON {2026 + career.season - 1}/{String(2027 + career.season - 1).slice(-2)}</p><h2>{monthLabel}</h2></div><div className="calendar-month-actions"><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button><button type="button" onClick={() => { setVisibleMonth(`${today.slice(0, 7)}-01`); setSelectedDate(today); }}>Today</button><button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={17} /></button></div></div>
        <div className="calendar-weekdays">{["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid">{calendarDays.map((date) => {
          const inMonth = Number(date.slice(8, 10)) <= monthLength && date.slice(0, 7) === visibleMonth.slice(0, 7);
          const fixture = fixtureDates.has(date);
          const international = internationalDates.has(date);
          const match = clubFixtures.find((item) => item.date === date);
          const opponent = match ? getClub(career, match.homeClubId === career.clubId ? match.awayClubId : match.homeClubId) : null;
          return <button type="button" key={date} className={`calendar-day ${inMonth ? "" : "calendar-day-muted"} ${selectedDate === date ? "calendar-day-selected" : ""} ${today === date ? "calendar-day-today" : ""} ${fixture ? "calendar-day-match" : ""}`} onClick={() => setSelectedDate(date)} aria-label={`${new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${opponent ? `, ${match?.played ? "match result against" : "match against"} ${opponent.name}` : ""}${international ? ", international window" : ""}`} aria-pressed={selectedDate === date}><span>{Number(date.slice(8, 10))}</span>{fixture && <i title={opponent?.name} />}{leaveActive && date >= leave.startDate && date <= leave.endDate && <b title="Manager on approved leave" />}{international && <em title="International window" />}</button>;
        })}</div>
        <div className="calendar-legend"><span><i className="calendar-legend-match" />First-team match</span><span><i className="calendar-legend-international" />International window</span><span><i className="calendar-legend-leave" />Manager leave</span><span><i className="calendar-legend-today" />Today</span></div>
      </section>
      <aside className="calendar-side-panel">
        <section className="panel calendar-day-detail"><p className="eyebrow">SELECTED DATE</p><h2>{selectedLongDate}</h2>{selectedFixture && selectedOpponent ? <div className="calendar-fixture-card"><span>{selectedFixture.played ? "FULL TIME" : selectedFixture.round === career.round ? "UP NEXT" : "SCHEDULED"} · ROUND {selectedFixture.round}</span><strong>{selectedFixture.homeClubId === career.clubId ? getClub(career, career.clubId).name : selectedOpponent.name}<b>{selectedFixture.played ? `${selectedFixture.homeGoals}–${selectedFixture.awayGoals}` : "v"}</b>{selectedFixture.homeClubId === career.clubId ? selectedOpponent.name : getClub(career, career.clubId).name}</strong><small>{selectedFixture.homeClubId === career.clubId ? "HOME" : "AWAY"} · {selectedOpponent.name}</small></div> : selectedInternational.length ? <div className="calendar-fixture-card calendar-international-card"><span>{selectedInternational[0].window.toUpperCase()} INTERNATIONAL WINDOW · {selectedInternational.length} FIXTURES</span><strong>{selectedInternational[0].confederation}<b>{selectedInternational.every((fixture) => fixture.played) ? "RESULTS" : "NATIONS"}</b>National teams</strong><small>International results are recorded as the calendar reaches this date.</small></div> : <div className="calendar-no-event"><CalendarDays size={17} /><span>No first-team fixture is scheduled for this day.</span></div>}</section>
        <section className={`panel manager-leave-card ${leaveActive ? "manager-leave-active" : ""}`}><div className="manager-leave-heading"><div><p className="eyebrow">BOARD APPROVAL · MANAGER’S OFFICE</p><h2>{leaveActive ? "You are on leave" : "Request a holiday"}</h2></div><Shield size={18} /></div>{leaveActive ? <><p>The assistant manager is selecting the team and handling matches. A serious injury, major press crisis or board decision will call you back.</p><div className="leave-date-range"><span>RETURN BY</span><strong>{pageDate(leave.endDate)}</strong><small>{leaveDaysLeft} day{leaveDaysLeft === 1 ? "" : "s"} remaining</small></div><button type="button" className="button button-secondary button-wide" onClick={() => { setCareer(endManagerLeaveEarly(career)); setNotice("You have returned from leave and resumed matchday responsibilities."); }}>Return to the club early</button></> : <><p>The board weighs the club’s results, pressure and confidence before deciding. Your assistant takes over selection while you are away.</p><div className="leave-options">{[3, 7, 14].map((days) => <button type="button" key={days} disabled={career.unemployed || isSeasonComplete(career)} onClick={() => askForLeave(days)}><strong>{days}<small> DAYS</small></strong><span>{days === 3 ? "Short break" : days === 7 ? "One week" : "Two weeks"}</span><ChevronRight size={15} /></button>)}</div>{leave && leave.status !== "active" && <div className={`leave-outcome leave-${leave.status}`}><strong>{leave.status === "interrupted" ? "Leave interrupted" : "Previous leave"}</strong><span>{leave.message}</span></div>}</>}</section>
      </aside>
    </div>
  </>;
}

function LeagueTable({ career, onClubProfile, onPlayerProfile, initialLeagueId }: { initialLeagueId?: LeagueId; career: Career; onClubProfile: (clubId: string) => void; onPlayerProfile: (playerId: string) => void }) {
  const [leagueId, setLeagueId] = useState<LeagueId>(initialLeagueId ?? getCurrentLeague(career).id);
  const [selectedSeason, setSelectedSeason] = useState<number | "current">("current");
  const [resultsClubId, setResultsClubId] = useState(career.clubId);
  const archivedRegionalLeagues = HISTORICAL_REGIONAL_LEAGUES.filter((entry) => getLeagueSeasonHistory(career, entry.id).length > 0);
  const availableLeagues = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES, ...archivedRegionalLeagues];
  const league = availableLeagues.find((entry) => entry.id === leagueId) ?? getCurrentLeague(career);
  const leagueIsActive = career.clubs.some((club) => club.leagueId === league.id);
  const leagueHistory = getLeagueSeasonHistory(career, league.id);
  const selectedArchive = selectedSeason === "current" ? undefined : leagueHistory.find((record) => record.season === selectedSeason);
  const currentTable = getTable(career, league.id);
  const leagueForm = getLeagueForm(career, league.id);
  const playedLeagueRounds = career.fixtures.filter(f => f.leagueId === league.id && f.played && (!f.competition || f.competition === "league")).map(f => f.round);
  const latestLeagueRound = playedLeagueRounds.length ? Math.max(...playedLeagueRounds) : null;
  const priorPositions = new Map(latestLeagueRound === null ? [] : getTable({ ...career, fixtures: career.fixtures.filter(f => f.leagueId !== league.id || f.round < latestLeagueRound || (f.competition && f.competition !== "league")) }, league.id).map((row, index) => [row.clubId, index + 1]));
  const table = selectedArchive
    ? selectedArchive.table.map((row, index) => {
      const reference = row.clubId ?? career.clubs.find((club) => club.name === row.club)?.id ?? row.club;
      const clubId = resolveCareerClubId(career, reference) ?? reference;
      return {
        clubId,
        // Resolve the name from the club identity so legacy archive rows cannot
        // leak database codes into the table or its match-history controls.
        club: getReadableClubLabel(career, clubId, row.club),
        played: row.played ?? ((row.wins ?? 0) + (row.draws ?? 0) + (row.losses ?? 0)),
        wins: row.wins ?? 0,
        draws: row.draws ?? 0,
        losses: row.losses ?? 0,
        goalsFor: row.goalsFor ?? 0,
        goalsAgainst: row.goalsAgainst ?? 0,
        points: row.points,
        position: row.position ?? index + 1,
      };
    })
    : currentTable.map((row, index) => ({ ...row, position: index + 1 }));
  const displaySeason = selectedArchive?.season ?? career.season;
  const seasonLabel = (2026 + displaySeason - 1) + "/" + String(2027 + displaySeason - 1).slice(-2);
  const archivedClubOptions = selectedArchive?.table.flatMap((row) => {
    const id = resolveCareerClubId(career, row.clubId ?? row.club);
    return id ? [{ id, name: getReadableClubLabel(career, id, row.club) }] : [];
  }) ?? [];
  const selectedResultsClubId = archivedClubOptions.some((club) => club.id === resultsClubId) ? resultsClubId : archivedClubOptions[0]?.id ?? "";
  const selectedClubResults = selectedArchive?.results?.flatMap(([round, homeClubIndex, awayClubIndex, homeGoals, awayGoals, attendance]) => {
    const home = selectedArchive.table[homeClubIndex];
    const away = selectedArchive.table[awayClubIndex];
    if (!home || !away) return [];
    const homeId = resolveCareerClubId(career, home.clubId ?? home.club);
    const awayId = resolveCareerClubId(career, away.clubId ?? away.club);
    if (homeId !== selectedResultsClubId && awayId !== selectedResultsClubId) return [];
    return [{ round, home: getReadableClubLabel(career, homeId ?? home.club, home.club), away: getReadableClubLabel(career, awayId ?? away.club, away.club), homeGoals, awayGoals, attendance, isHome: homeId === selectedResultsClubId }];
  }) ?? [];
  const archiveClubLabel = (name?: string) => name ? getReadableClubLabel(career, undefined, name) : "—";
  const zoneFor = (index: number) => {
    const place = index + 1;
    if (place <= league.automaticPromotion) return "top-rank";
    if (place <= league.automaticPromotion + league.playoffPlaces) return "playoff-rank";
    if (place > league.clubs - league.relegationPlaces) return "bottom-rank";
    return "";
  };
  return <>
    <SectionHeading kicker={league.name.toUpperCase() + " · " + seasonLabel} title="League table" detail={`${league.clubs} clubs · ${league.rounds} league matches · ${league.country}`} action={<div className="league-table-selectors"><label>DIVISION<select className="compact-select" aria-label="Choose a league table" value={league.id} onChange={(event) => { const nextLeagueId = event.target.value as LeagueId; setLeagueId(nextLeagueId); setSelectedSeason(career.clubs.some((club) => club.leagueId === nextLeagueId) ? "current" : 0); setResultsClubId(career.clubs.find((club) => club.leagueId === nextLeagueId)?.id ?? ""); }}>{availableLeagues.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.country}</option>)}</select></label><label>SEASON<select className="compact-select" aria-label="Choose a table season" value={selectedArchive?.season ?? (leagueIsActive ? "current" : "0")} onChange={(event) => setSelectedSeason(event.target.value === "current" ? "current" : Number(event.target.value))}>{leagueIsActive && <option value="current">Current</option>}{leagueHistory.map((record) => <option value={record.season} key={record.season}>{2026 + record.season - 1}/{String(2027 + record.season - 1).slice(-2)}</option>)}</select></label></div>} />
    <section className="panel league-panel">
      <div className="league-table-caption"><span>{competitionDisplayName(league.name).toUpperCase()}</span><span>{selectedArchive ? `FINAL TABLE · SEASON ${seasonLabel}` : `AFTER ROUND ${Math.min(league.rounds, Math.max(0, career.round - 1))} OF ${league.rounds}`}</span></div>
      <div className="data-table-wrap"><table className="data-table league-table"><thead><tr><th>Pos</th><th>Club</th><th>Pld</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th>{!selectedArchive && <th>Form</th>}</tr></thead><tbody>{table.map((row, index) => { const rowClub = getClub(career, row.clubId); const clubName = getReadableClubLabel(career, row.clubId, row.club); return <tr key={row.clubId} className={row.clubId === career.clubId ? "current-row" : ""}><td><span className={"league-rank " + zoneFor(index)}>{String(row.position).padStart(2, "0")}</span>{!selectedArchive && priorPositions.has(row.clubId) && <small className="league-position-change" title="Change since before the latest played league round">{(priorPositions.get(row.clubId) ?? row.position) - row.position > 0 ? "↑" + ((priorPositions.get(row.clubId) ?? row.position) - row.position) : (priorPositions.get(row.clubId) ?? row.position) - row.position < 0 ? "↓" + (row.position - (priorPositions.get(row.clubId) ?? row.position)) : "–"}</small>}</td><td><div className="league-club"><button type="button" className="league-club-profile-link" onClick={() => onClubProfile(row.clubId)} aria-label={`Open ${clubName} club profile`}><ClubCrest club={rowClub} size="small" /><strong>{clubName}</strong></button>{row.clubId === career.clubId && <span className="you-tag">YOU</span>}</div></td><td>{row.played}</td><td>{row.wins}</td><td>{row.draws}</td><td>{row.losses}</td><td>{row.goalsFor}</td><td>{row.goalsAgainst}</td><td><span className={row.goalsFor - row.goalsAgainst < 0 ? "negative" : "positive"}>{row.goalsFor - row.goalsAgainst > 0 ? "+" : ""}{row.goalsFor - row.goalsAgainst}</span></td><td><strong className="points-cell">{row.points}</strong></td>{!selectedArchive && <td><span className="league-form-results">{(leagueForm.get(row.clubId) ?? []).map((r,i) => <i key={i} data-result={r}>{r}</i>)}{!leagueForm.get(row.clubId)?.length && "—"}</span></td>}</tr>; })}</tbody></table></div>
      {selectedArchive?.records && <div className="league-history-records" aria-label={`${seasonLabel} league records`}>
        <article><small>CHAMPIONS</small><strong>{archiveClubLabel(selectedArchive.records.champion?.clubName)}</strong><span>{selectedArchive.records.champion ? `${selectedArchive.records.champion.points} points` : "Title record unavailable"}</span></article>
        <article><small>RUNNERS-UP</small><strong>{archiveClubLabel(selectedArchive.records.runnerUp?.clubName)}</strong><span>{selectedArchive.records.runnerUp ? `${selectedArchive.records.runnerUp.points} points` : "Second place unavailable"}</span></article>
        <article><small>FEWEST POINTS</small><strong>{archiveClubLabel(selectedArchive.records.lowestPoints?.clubName)}</strong><span>{selectedArchive.records.lowestPoints ? `${selectedArchive.records.lowestPoints.points} points` : "Points record unavailable"}</span></article>
        <article><small>TOP SCORING TEAM</small><strong>{archiveClubLabel(selectedArchive.records.mostGoals?.clubName)}</strong><span>{selectedArchive.records.mostGoals ? `${selectedArchive.records.mostGoals.goals} goals` : "Scoring record unavailable"}</span></article>
        <article><small>LONGEST WINNING RUN</small><strong>{archiveClubLabel(selectedArchive.records.longestWinRun?.clubName)}</strong><span>{selectedArchive.records.longestWinRun ? `${selectedArchive.records.longestWinRun.matches} consecutive wins` : "No winning run recorded"}</span></article>
        <article><small>LONGEST UNBEATEN RUN</small><strong>{archiveClubLabel(selectedArchive.records.longestUnbeatenRun?.clubName)}</strong><span>{selectedArchive.records.longestUnbeatenRun ? `${selectedArchive.records.longestUnbeatenRun.matches} matches unbeaten` : "No unbeaten run recorded"}</span></article>
        {selectedArchive.records.longestLosingRun && <article><small>LONGEST LOSING RUN</small><strong>{archiveClubLabel(selectedArchive.records.longestLosingRun.clubName)}</strong><span>{selectedArchive.records.longestLosingRun.matches} consecutive defeats</span></article>}
        {(selectedArchive.records.pointsDeductions ?? []).map(record => <article key={record.clubId}><small>POINTS DEDUCTION</small><strong>{archiveClubLabel(record.clubName)}</strong><span>{record.points} points deducted</span></article>)}
        {selectedArchive.records.averageAttendance !== undefined && <article><small>AVERAGE ATTENDANCE</small><strong>{selectedArchive.records.averageAttendance.toLocaleString("en-GB")}</strong><span>Home gates across recorded league matches</span></article>}
        {selectedArchive.records.highestAttendance && <article className="league-history-record-wide"><small>HIGHEST ATTENDANCE</small><strong>{selectedArchive.records.highestAttendance.attendance.toLocaleString("en-GB")} · {archiveClubLabel(selectedArchive.records.highestAttendance.homeClubName)} v {archiveClubLabel(selectedArchive.records.highestAttendance.awayClubName)}</strong><span>Round {selectedArchive.records.highestAttendance.round}</span></article>}
        {selectedArchive.records.lowestAttendance && <article><small>LOWEST ATTENDANCE</small><strong>{selectedArchive.records.lowestAttendance.attendance.toLocaleString("en-GB")}</strong><span>{archiveClubLabel(selectedArchive.records.lowestAttendance.homeClubName)} v {archiveClubLabel(selectedArchive.records.lowestAttendance.awayClubName)} · Round {selectedArchive.records.lowestAttendance.round}</span></article>}
        {selectedArchive.records.biggestVictory && <article className="league-history-record-wide"><small>BIGGEST WIN</small><strong>{archiveClubLabel(selectedArchive.records.biggestVictory.homeClubName)} {selectedArchive.records.biggestVictory.homeGoals}–{selectedArchive.records.biggestVictory.awayGoals} {archiveClubLabel(selectedArchive.records.biggestVictory.awayClubName)}</strong><span>Round {selectedArchive.records.biggestVictory.round}</span></article>}
        {selectedArchive.playerAwards?.map((award) => <article key={award.id}><small>{award.award.toUpperCase()}</small><button type="button" className="text-button" onClick={() => onPlayerProfile(award.playerId)}>{award.playerName}</button><span>{archiveClubLabel(award.clubName)} · {award.goals}G · {award.assists}A · {award.performanceScore}/100</span></article>)}
        {selectedArchive.teamOfSeason?.length === 11 && <div className="league-history-team-of-season">
          <header><strong>TEAM OF THE SEASON</strong><span>4–3–3 · selected from season performances</span></header>
          {(["GK", "DEF", "MID", "FWD"] as const).map((position) => <div className="league-history-team-line" key={position} aria-label={position === "GK" ? "Goalkeeper" : position === "DEF" ? "Defenders" : position === "MID" ? "Midfielders" : "Forwards"}>
            {selectedArchive.teamOfSeason!.filter((player) => player.position === position).map((player) => <article key={player.playerId}>
              <small>{player.position}{player.shirtNumber ? " · #" + player.shirtNumber : ""}</small>
              <strong>{player.playerName}</strong>
              <span>{archiveClubLabel(player.clubName)} · {player.goals}G · {player.assists}A</span>
            </article>)}
          </div>)}
        </div>}
      </div>}
      <div className="competition-trophy-strip"><CompetitionTrophy name={league.name} /><div><strong>{competitionDisplayName(league.name)}</strong><div>League championship trophy · {league.country}</div></div></div>
      <div className="league-legend">
        <span title="Current standings can change as fixtures are played. Clubs level on points are ordered by goal difference, goals scored, then club name.">{selectedArchive ? "Final standings" : "Provisional standings"} · Points, GD, GF</span>
        {league.automaticPromotion > 0 && <span><i className="legend-promotion" />Automatic promotion · top {league.automaticPromotion}</span>}
        {league.playoffPlaces > 0 && <span><i className="legend-playoff" />{league.playoffLabel}</span>}
        {league.relegationPlaces > 0 && <span><i className="legend-relegation" />Relegation · bottom {league.relegationPlaces}</span>}
        <span><i className="legend-current" />Your club</span>
      </div>
      {selectedArchive?.playoffResults?.length ? <details className="league-history-results"><summary><span>PROMOTION PLAY-OFFS</span><small>{selectedArchive.playoffResults.length} matches</small></summary><div className="competition-trophy-strip"><CompetitionTrophy name={league.name + " Play-offs"} /><div><strong>{competitionDisplayName(league.name)} Play-offs</strong><div>Promotion knockout record</div></div></div><div className="league-history-result-list">{selectedArchive.playoffResults.map((match, index) => { const name = (id: string) => selectedArchive.table.find((row) => row.clubId === id)?.club ?? id; return <div className="league-history-result" key={index}><span>{match.stage}</span><strong><span>{name(match.homeClubId)}</span><b>{match.homeGoals}–{match.awayGoals}</b><span>{name(match.awayClubId)}</span></strong><small>{match.stage === "Final" ? "PROMOTED" : "WINNER"} · {name(match.winnerClubId)}</small></div>; })}</div></details> : null}
      {selectedArchive && <details className="league-history-results"><summary><span>SEASON RESULTS</span><small>{selectedArchive.results?.length ?? 0} archived matches</small></summary>{selectedArchive.results?.length ? <><label>CLUB<select className="compact-select" aria-label="Choose a club's archived results" value={selectedResultsClubId} onChange={(event) => setResultsClubId(event.target.value)}>{archivedClubOptions.map((club) => <option value={club.id} key={club.id}>{club.name}</option>)}</select></label><div className="league-history-result-list">{selectedClubResults.map((result, index) => <div className="league-history-result" key={`${selectedArchive.season}-${result.round}-${index}`}><span>R{String(result.round).padStart(2, "0")}</span><strong><span>{result.home}</span><b>{result.homeGoals}–{result.awayGoals}</b><span>{result.away}</span></strong><small>{result.isHome ? "HOME" : "AWAY"}{result.attendance !== undefined ? ` · ${result.attendance.toLocaleString("en-GB")} in ground` : ""}</small></div>)}</div></> : <p>Match results were not included in this saved table.</p>}</details>}
    </section>
    <div className="table-note"><Lightbulb size={15} /><span>{leagueIsActive ? "Every club plays each opponent home and away. End-of-season promotions include the listed playoff route; all division sizes are preserved." : "This country's competition is outside the active career simulation. Its historical tables and recorded scorelines are generated when opened."}</span></div>
  </>;
}

function WorldStadiumArtwork({ seed, colors, capacity }: { seed: number; colors: readonly string[]; capacity: number }) {
  const primary = colors[0] ?? "#2f8e70";
  const secondary = colors[1] ?? "#d4bd55";
  const label = capacity >= 18_000 ? "TOWN ARENA" : capacity >= 7_000 ? "COMMUNITY GROUND" : "LOCAL FOOTBALL GROUND";
  const variation = (n: number) => ((Math.imul(seed ^ Math.imul(n + 1, 2654435761), 1597334677) >>> 0) % 1000) / 1000;
  const roof = ["#657583", "#8c969c", "#75685f", "#485968"][seed % 4];
  const tier = capacity >= 35000 ? 3 : capacity >= 14000 ? 2 : 1;
  const depth = 5 + tier * 4;
  return <div className="world-stadium-artwork world-stadium-illustration" role="img" aria-label={label + ", capacity " + capacity.toLocaleString("en-GB")}>
    <svg viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="ground-sky" x2="0" y2="1"><stop stopColor="#8ebed4" /><stop offset="1" stopColor="#d6ded1" /></linearGradient></defs>
      <path fill="url(#ground-sky)" d="M0 0h640v320H0z" /><path fill="#71866a" d="M0 129l155-28 135 13 170-21 180 38v189H0z" />
      {Array.from({ length: 24 }, (_, i) => { const x = i * 29 - 12; const y = 112 + variation(i) * 20; const h = 8 + variation(i + 40) * (capacity > 18000 ? 30 : 14); return <g key={i}><path d={`M${x} ${y}v-${h}l11 -5 12 5v${h}z`} fill={["#917b69","#a69b87","#82766d"][i % 3]} /><path d={`M${x-2} ${y-h}l13 -8 14 7-13 4z`} fill="#5e615e" /></g>; })}
      <path d="M0 253L292 116l348 80v31L296 143 0 283z" fill="#a5a9a5" />
      <path d="M57 206L287 104 589 172 361 294z" fill="#43504f" />
      <path d={`M57 206v${depth}l304 88 228-122v-${depth}L360 276z`} fill="#736c63" />
      <path d="M79 202L288 113 567 175 359 278z" fill="#263b38" />
      <path d="M106 200L291 123 538 179 356 262z" fill={primary} />
      {Array.from({ length: tier * 4 }, (_, i) => <path key={i} d={`M${80+i*5} ${200-i*2}L${288+i*2} ${113+i*3}L${565-i*5} ${175+i*1} M${80+i*5} ${200-i*2}L${359-i*2} ${276-i*3}`} fill="none" stroke={i % 3 === 0 ? secondary : "#233b39"} strokeWidth="1.5" opacity=".9" />)}
      <path d="M138 201l153-65 215 47-151 70z" fill="#508345" stroke="#c5d5ad" strokeWidth="1.4" />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${148+i*39} ${199-i*16}l20 -8 215 47-20 10z`} fill="#66964e" opacity=".65" />)}
      <path d="M244 158l214 47M168 202l31-14 48 11-31 16M454 172l-31 13 48 11 31-14" stroke="#d4dfbd" strokeWidth="1.4" fill="none" />
      <ellipse cx="323" cy="194" rx="24" ry="11" transform="rotate(10 323 194)" fill="none" stroke="#d4dfbd" strokeWidth="1.4" />
      <path d={`M65 184l223-96 16 ${7+variation(90)*5}-226 100z M288 88l293 66-12 15-282-64z`} fill={roof} stroke="#b1b9b8" strokeWidth="1.5" />
      {Array.from({length: 10}, (_, i) => <path key={i} d={`M${74+i*23} ${185-i*10}l5 18 M${296+i*29} ${95+i*6.5}l-5 15`} stroke="#374850" strokeWidth="1.5" />)}
      {Array.from({length: 13}, (_, i) => { const x=75+i*21; const y=218+i*6; return <path key={i} d={`M${x} ${y}l12 3v${5+depth*.4}l-12-3z`} fill="#a9bbc0" opacity=".75" />; })}
      {[0,1,2,3,4,5,6].map(i => <g key={i}><circle cx={16+i*19} cy={271+variation(i+70)*25} r={4+variation(i+80)*4} fill="#476744" /></g>)}
    </svg>
    <span className="world-stadium-caption">{capacity.toLocaleString("en-GB")} seats · {label}</span>
  </div>;
}

function WorldDirectory({ career, setCareer, selectedClubId, onSelectClub, onOpenArchive, onPlayerProfile }: { career: Career; setCareer: (career: Career) => void; selectedClubId: string | null; onSelectClub: (id: string) => void; onOpenArchive: (id: string) => void; onPlayerProfile: (id: string, restricted?: boolean) => void }) {
  const [, setReadyGroundId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase());
  const [country, setCountry] = useState("All countries");
  const [league, setLeague] = useState("All leagues");
  const [clubSort, setClubSort] = useState<"country-league" | "league-country" | "club">("country-league");
  const [rosterGroup, setRosterGroup] = useState<"First team" | "Reserve team" | "U21" | "U18" | "Academy">("First team");
  const [worldAction, setWorldAction] = useState<{ id: string; action: "bid" | "loan" | "scout" | "agent" } | null>(null);
  const [worldNotice, setWorldNotice] = useState("");

  const [clubPage, setClubPage] = useState(0);
  useEffect(() => { setClubPage(0); }, [deferredQuery, country, league, clubSort]);
  const [clubProfileTab, setClubProfileTab] = useState<"overview" | "history" | "stadium" | "players" | "academy" | "staff">("overview");
  const [page, setPage] = useState(0);
  const [rosterQuery, setRosterQuery] = useState("");
  const retiredPlayerIds = useMemo(() => new Set(career.retiredPlayerIds ?? []), [career.retiredPlayerIds]);
  const directoryProfiles = useMemo(() => CLUB_OPTIONS.map((clubItem) => getClubDirectoryProfile(career, clubItem.id) ?? clubItem), [career.clubs, career.worldLeagueOverrides]);
  const countries = useMemo(() => [...new Set(directoryProfiles.map((clubItem) => clubItem.country))].sort((a, b) => a.localeCompare(b)), [directoryProfiles]);
  const leagues = useMemo(() => [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].filter((item, index, all) => all.findIndex((candidate) => candidate.id === item.id) === index), []);
  const countryLeagues = useMemo(() => country === "All countries" ? leagues : leagues.filter((item) => item.country === country), [leagues, country]);
  const clubs = useMemo(() => {
    const filtered = directoryProfiles.filter((clubItem) =>
      (country === "All countries" || clubItem.country === country)
      && (league === "All leagues" || clubItem.leagueId === league)
      && (!deferredQuery || `${clubItem.name} ${clubItem.city} ${clubItem.country} ${clubItem.leagueName} ${clubItem.region}`.toLocaleLowerCase().includes(deferredQuery)),
    );
    const compare = (first: string, second: string) => first.localeCompare(second, undefined, { sensitivity: "base" });
    return filtered.sort((first, second) => {
      if (clubSort === "country-league") return compare(first.country, second.country) || compare(first.leagueName, second.leagueName) || compare(first.name, second.name);
      if (clubSort === "league-country") return compare(first.leagueName, second.leagueName) || compare(first.country, second.country) || compare(first.name, second.name);
      return compare(first.name, second.name);
    });
  }, [directoryProfiles, country, league, deferredQuery, clubSort]);
  const hasActiveClubFilters = country !== "All countries" || league !== "All leagues" || Boolean(deferredQuery);
  const selected = clubs.find((item) => item.id === selectedClubId)
    ?? clubs[0]
    ?? (!hasActiveClubFilters ? directoryProfiles.find((item) => item.id === career.clubId) ?? directoryProfiles[0] : undefined);
  const clubPageSize = 120;
  const safeClubPage = Math.min(clubPage, Math.max(0, Math.ceil(clubs.length / clubPageSize) - 1));
  const clubRows = clubs.slice(safeClubPage * clubPageSize, (safeClubPage + 1) * clubPageSize);
  const careerClub = useMemo(() => selected ? getClubArchiveProfile(career, selected.id) : undefined, [career.clubs, career.worldLeagueOverrides, selected?.id]);
  const seed = selected ? [...selected.id].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 7) : 0;
  const groundNames = ["Riverside Ground", "Athletic Park", "Municipal Oval", "Foundry Lane", "North End Arena", "Union Field", "Harbour Park", "The Civic Ground", "Railway Stadium", "Old Town Park", "Valley Bowl", "The Meadow"];
  const identityStyles = ["a close-knit neighbourhood club with deep local roots", "a city institution built around generations of matchday support", "a proud regional side shaped by its home district", "a modern football identity with a strong academy tradition", "a community club with a distinctive local following", "a historic sporting institution with ambitions beyond its postcode"];
  const stadiumName = careerClub?.stadium.name ?? `${selected?.city ?? "City"} ${groundNames[seed % groundNames.length]}`;
  const stadiumCapacity = careerClub?.stadium.capacity ?? selected?.capacity ?? 0;
  const worldStadiumDraft = useMemo(() => careerClub ? createStadiumDraft(careerClub.stadium, careerClub.colors[0], careerClub.id) : null, [careerClub]);
  const clubMilestones = useMemo(() => selected ? getClubHistoryHighlights(career, selected.id).slice(-6).reverse() : [], [career.clubs, career.preCareerHistorySeed, career.worldLeagueHistory, selected?.id]);
  const clubManager = careerClub?.staff?.find((person) => person.role === "First-Team Manager");
  const worldPersonnel = useMemo(() => {
    if (!selected) return { staff: [], board: [] };
    const seeded = createClubPersonnel(selected.id, selected.name, staffStartIndexForClub(selected.id), selected.reputation);
    return { staff: careerClub?.staff?.length ? careerClub.staff : seeded.staff, board: careerClub?.board?.length ? careerClub.board : seeded.board };
  }, [selected?.id, careerClub?.staff, careerClub?.board]);
  const clubStory = selected ? `${selected.name} is a fictional club rooted in ${selected.city}, ${selected.country} — ${identityStyles[(seed >>> 5) % identityStyles.length]}. Its naming, colours and scale take cues from the place and its football culture while keeping the club and its people original.` : "Choose a club to explore its story.";
  const rosterPage = useMemo(() => {
    if (!selected) return { players: [] as WorldPlayerListing[], hasMore: false, total: 0 };
    const roster = career.players.filter((player) => !player.retired && player.clubId === selected.id && (rosterGroup === "U21"
      ? player.squadLevel === "Reserves" && player.age <= 21
      : rosterGroup === "U18" ? player.squadLevel === "U18"
      : rosterGroup === "Academy"
      ? player.age < 18 && player.squadLevel !== "First team"
      : rosterGroup === "Reserve team" ? player.squadLevel === "Reserves" : player.squadLevel === "First team" || (!player.squadLevel && player.age >= 21)));
    if (roster.length) {
      const filtered = roster.filter((player) => !rosterQuery || `${player.name} ${player.position} ${player.nationality ?? ""}`.toLocaleLowerCase().includes(rosterQuery.trim().toLocaleLowerCase()));
      const pageSize = 18;
      const worldCountry = WORLD_COUNTRIES.find((item) => item.country === selected.country);
      return { players: filtered.slice(page * pageSize, (page + 1) * pageSize).map((player) => ({ id: player.id, name: player.name, age: player.age, position: player.position, nationality: player.nationality ?? selected.country, clubId: selected.id, clubName: selected.name, country: selected.country, continent: worldCountry?.continent ?? "Europe", leagueName: selected.leagueName, group: rosterGroup })), hasMore: (page + 1) * pageSize < filtered.length, total: filtered.length };
    }
    if (rosterGroup === "U21" || rosterGroup === "U18") {
      const source = listWorldPlayersForClub(selected.id, rosterGroup === "U21" ? "Reserve team" : "Academy", rosterQuery, 0, 200, retiredPlayerIds).players;
      const filtered = source.filter(player => rosterGroup === "U21" ? player.age <= 21 : player.age >= 15 && player.age <= 18);
      return { players: filtered.slice(page * 18, (page + 1) * 18), hasMore: (page + 1) * 18 < filtered.length, total: filtered.length };
    }
    return listWorldPlayersForClub(selected.id, rosterGroup, rosterQuery, page, 18, retiredPlayerIds);
  }, [career.players, selected?.id, rosterGroup, rosterQuery, page, retiredPlayerIds]);
  const [compareClub, setCompareClub] = useState(false);
  const selectClub = (id: string) => { setCompareClub(false); onSelectClub(id); setPage(0); setRosterQuery(""); setClubProfileTab("overview"); };
  const selectClubTab = (tab: typeof clubProfileTab) => {
    setClubProfileTab(tab);
    if (tab === "players") setRosterGroup("First team");
    setPage(0);
  };
  return <>
    <SectionHeading kicker="THE FOOTBALL WORLD" title="Worldwide Clubs" detail={`${CLUB_OPTIONS.length.toLocaleString("en-GB")} fictional clubs across ${countries.length} countries. Explore each club, its ground and its first-team or academy players.`} action={<span className="clubhouse-city"><Globe size={15} /> CLUB & GROUND INDEX</span>} />
    <section className="world-directory-tools panel"><div className="world-directory-search"><Search size={16} /><input aria-label="Search clubs worldwide" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search clubs, cities, countries or leagues" /></div><label>COUNTRY<select aria-label="Filter clubs by country" value={country} onChange={(event) => { setCountry(event.target.value); setLeague("All leagues"); setPage(0); }}><option>All countries</option>{countries.map((item) => <option key={item}>{item}</option>)}</select></label><label>LEAGUE<select aria-label="Filter clubs by league" value={league} onChange={(event) => { setLeague(event.target.value); setPage(0); }}><option>All leagues{country !== "All countries" ? ` in ${country}` : ""}</option>{countryLeagues.map((item) => <option value={item.id} key={`${item.id}-${item.country}`}>{item.name}</option>)}</select></label><label>SORT CLUBS<select aria-label="Sort clubs by country or league" value={clubSort} onChange={(event) => { setClubSort(event.target.value as typeof clubSort); setPage(0); }}><option value="country-league">Country, then league</option><option value="league-country">League, then country</option><option value="club">Club name</option></select></label><span className="world-directory-count">{clubs.length.toLocaleString("en-GB")} CLUBS</span></section>
    <div className="world-directory-layout"><section className="panel world-club-list"><div className="world-directory-list-head"><span>CLUBS & CITIES</span><small>SELECT A PROFILE</small></div>{clubRows.map((item) => <button type="button" className={`world-club-row ${selected?.id === item.id ? "selected" : ""}`} key={item.id} onClick={() => selectClub(item.id)}><ClubCrest club={{ shortName: item.shortName, name: item.name, colors: item.colors }} size="small" /><span><strong>{getReadableClubLabel(career, item.id, item.name)}</strong><small>{item.city} · {item.country}</small></span><ChevronRight size={14} /></button>)}{clubs.length > clubPageSize && <div className="world-roster-pagination"><span>Page {safeClubPage + 1} of {Math.ceil(clubs.length / clubPageSize)}</span><div><button type="button" className="button button-secondary button-small" disabled={safeClubPage === 0} onClick={() => setClubPage(safeClubPage - 1)}>Previous</button><button type="button" className="button button-secondary button-small" disabled={(safeClubPage + 1) * clubPageSize >= clubs.length} onClick={() => setClubPage(safeClubPage + 1)}>Next</button></div></div>}{clubs.length === 0 && <p className="world-club-list-note">No clubs match those filters. Try a broader country, league or search.</p>}</section>
      {selected && <section className="panel world-club-profile" data-detail-tab={clubProfileTab}>
        <div className="world-club-profile-head"><ClubCrest club={{ shortName: selected.shortName, name: selected.name, colors: selected.colors }} size="large" /><div><p className="eyebrow">{selected.country.toUpperCase()} · {selected.leagueName.toUpperCase()}</p><h2>{getReadableClubLabel(career, selected.id, selected.name)}</h2><span>{selected.city} · {selected.region}</span></div><span className="world-club-reputation">REP <b>{careerClub?.reputation ?? selected.reputation}</b></span></div>
        <div className="world-compare"><button type="button" className="button button-secondary button-small" aria-pressed={compareClub} onClick={() => setCompareClub(v => !v)}>{compareClub ? "Close comparison" : "Compare with managed club"}</button>{compareClub && careerClub && <table><thead><tr><th>Measure</th><th>{getClub(career).name}</th><th>{selected.name}</th></tr></thead><tbody>{[["Ground", getClub(career).stadium.name, careerClub.stadium.name], ["Capacity", getClub(career).stadium.capacity.toLocaleString("en-GB"), careerClub.stadium.capacity.toLocaleString("en-GB")], ["Academy level", getClub(career).academyLevel + "/20", careerClub.academyLevel + "/20"], ["Reputation", getClub(career).reputation + "/100", careerClub.reputation + "/100"]].map(([label, a, b]) => <tr key={label}><th scope="row">{label}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table>}</div>
        <nav className="world-club-profile-tabs" aria-label={`${selected.name} club profile sections`}>{([ ["overview", "Overview"], ["history", "History"], ["stadium", "Stadium"], ["players", "Players"], ["staff", "Club staff"] ] as const).map(([id, label]) => <button type="button" key={id} className={clubProfileTab === id ? "active" : ""} aria-pressed={clubProfileTab === id} onClick={() => selectClubTab(id)}>{label}</button>)}</nav>
        <p className="world-club-story">{careerClub?.bio ?? clubStory}</p>
        <div className="world-club-facts"><article><small>HOME GROUND</small><strong>{stadiumName}</strong></article><article><small>CAPACITY</small><strong>{stadiumCapacity.toLocaleString("en-GB")}</strong></article><article><small>GROUND CHARACTER</small><strong>{stadiumCapacity >= 45_000 ? "Major city arena" : stadiumCapacity >= 18_000 ? "Established all-seater" : stadiumCapacity >= 7_000 ? "Compact town ground" : "Community football ground"}</strong></article></div>
        <div className="world-club-detail-grid">
          <article className="world-club-detail-card"><p className="eyebrow">CLUB STADIUM · GROUND VIEWS</p><h3>{stadiumName} · {careerClub?.stadium.siteSetting ?? selected.region}</h3>
            <div className="world-club-stadium-preview">
              {careerClub && worldStadiumDraft && <div className="world-ground-live" ><MatchStadiumScene key={`world-club-ground-${careerClub.id}`} club={careerClub} draft={worldStadiumDraft} selectedStand={null} onSelectStand={() => undefined} placementFacility={null} onPlaceFacility={() => undefined} crowdFill={careerClub.reputation / 100} onSceneReady={ready => setReadyGroundId(previous => ready ? careerClub.id : previous === careerClub.id ? null : previous)} /></div>}
            </div>
            {careerClub ? <><div className="world-ground-detail-grid"><span><small>ROOF</small><b>{careerClub.stadium.roof}</b></span><span><small>STAND TIERS · N / E / S / W</small><b>{careerClub.stadium.standTiers ? `${careerClub.stadium.standTiers.north} · ${careerClub.stadium.standTiers.east} · ${careerClub.stadium.standTiers.south} · ${careerClub.stadium.standTiers.west}` : `${careerClub.stadium.tiers} · ${careerClub.stadium.tiers} · ${careerClub.stadium.tiers} · ${careerClub.stadium.tiers}`}</b></span><span><small>EXECUTIVE SUITES</small><b>{careerClub.stadium.boxes.toLocaleString("en-GB")}</b></span><span><small>PITCH</small><b>{careerClub.stadium.pitchSurface ?? "Natural grass"} · {careerClub.stadium.pitchQuality}%</b></span></div><div className="world-ground-seat-swatches" aria-label="Stand seat colours">{(["north", "east", "south", "west"] as const).map((side) => <span key={side} title={`${side} stand seating`} style={{ background: careerClub.stadium.standSeatColors?.[side] ?? selected.colors[0] }} />)}</div></> : <><WorldStadiumArtwork seed={seed} colors={selected.colors} capacity={stadiumCapacity} /><p className="muted">{stadiumCapacity.toLocaleString("en-GB")} seats · {stadiumCapacity >= 18_000 ? "fully roofed professional ground" : stadiumCapacity >= 7_000 ? "compact town venue" : "small local ground"} · {stadiumCapacity < 3_000 ? "traditional local ground" : "all-seater stadium"}.</p></>}
          </article>
          <article className="world-club-detail-card"><p className="eyebrow">CLUB HISTORY</p><h3>{careerClub?.foundedYear ? `Founded ${careerClub.foundedYear}` : `Founded ${selected.foundedYear ?? "in the local era"}`}</h3>{clubMilestones.length ? <div className="world-club-history-list">{clubMilestones.map((moment) => <div key={`${moment.year}-${moment.title}`}><b>{moment.year}</b><span><strong>{moment.title}</strong><small>{moment.detail}</small></span></div>)}</div> : <p className="muted">The club's archive is being established.</p>}</article>
          <article className="world-club-detail-card world-club-staff-card"><p className="eyebrow">CLUB STAFF</p><h3>Football department</h3><div className="world-club-staff-list">{worldPersonnel.staff.map((person) => <div key={person.id}><span><strong>{person.name}</strong><small>{person.focus}</small></span><b>{person.role} · {person.ability}</b></div>)}</div><p className="world-club-board-note">Board: {worldPersonnel.board.slice(0, 3).map((person) => `${person.name} · ${person.role}`).join(" / ")}</p><div className="world-club-board-list">{worldPersonnel.board.map((person) => <span key={person.id}><strong>{person.name}</strong><small>{person.role} · capability {Math.max(1, Math.round(person.ability / 5))}/20</small></span>)}</div></article>
          <article className="world-club-detail-card"><p className="eyebrow">PEOPLE & PARTNERS</p><h3>{clubManager?.name ?? worldPersonnel.staff.find((person) => person.role === "First-Team Manager")?.name ?? "First-team manager"}</h3><span>{clubManager ? `${clubManager.experience} years · ${clubManager.focus}` : "Club staff profile"}</span><div className="world-club-partner"><small>LEAD PARTNER</small><strong>{careerClub?.sponsor || "Independent club"}</strong><span>{careerClub?.sponsorAnnual ? `${MONEY(careerClub.sponsorAnnual)} annual club income` : "No lead sponsorship recorded"}</span></div></article>
        </div>
        <div className="world-club-design-note"><span className="eyebrow">CLUB IDENTITY</span><span>The city and country are real; club identities remain original. This profile uses the club's own saved identity and history.</span></div>
        <div className="world-club-archive-action"><span>Explore this club’s records, honours and season history.</span><button type="button" className="button button-secondary button-small" onClick={() => onOpenArchive(selected.id)}><Archive size={14} /> Open {getReadableClubLabel(career, selected.id, selected.name)} archive</button></div>
        <div className="world-roster-toolbar"><div><p className="eyebrow">SQUAD FILE</p><h3>{rosterGroup === "Academy" ? "Academy players" : rosterGroup}</h3></div><label>Squad <select value={rosterGroup} onChange={e => { setRosterGroup(e.target.value as typeof rosterGroup); setPage(0); }}>{(["First team", "Reserve team", "U21", "U18", "Academy"] as const).map(group => <option key={group}>{group}</option>)}</select></label></div>
        <div className="world-roster-search"><Search size={14} /><input aria-label="Search players at this club" value={rosterQuery} onChange={(event) => { setRosterQuery(event.target.value); setPage(0); }} placeholder="Find a player by name or position" /></div>
        <div className="world-roster-caption"><span>{rosterPage.total.toLocaleString("en-GB")} players in this club file</span><span>Ratings shown when known</span></div>
        <div className="world-roster-list">{rosterPage.players.map((player) => <article className="world-roster-player" key={player.id}><button type="button" className="player-profile-link" onClick={() => onPlayerProfile(player.id, player.clubId !== career.clubId)}>{player.name}</button><span>{getPlayerDetailedPositions(player).map(({ position }) => position).join(" / ")} · {player.age}</span><span>{player.nationality} · CA {(() => { const detail = career.players.find(p => p.id === player.id) ?? getWorldPlayerDetails(player.id); if (!detail) return "—"; return getScoutingReport(career, player.id)?.currentAbility ?? (managerKnowsPlayer(career, detail) ? detail.overall : "Unknown"); })()}</span><select aria-label={`Recruitment actions for ${player.name}`} defaultValue="" onChange={event => { const action = event.target.value as "bid" | "loan" | "scout" | "agent"; event.target.value = ""; if (action === "scout") { const next = scoutPlayer(career, player.id); if (next === career) setWorldNotice("Scouting could not be commissioned. Check the scouting budget or existing report."); else { setCareer(next); setWorldNotice("Scouting report commissioned."); } } else if (action === "agent") { const interest = getRecruitmentInterest(career, player.id); setWorldNotice(interest ? `Agent enquiry · Transfer: ${interest.transfer} · Loan: ${interest.loan}` : "Agent unavailable."); } else { if (action === "loan") { const detail = getTransferPlayer(career, player.id); if (!detail) return; if (!career.players.some(p => p.id === player.id)) setCareer({ ...career, players: [...career.players, detail] }); } setWorldAction({ id: player.id, action }); } }}><option value="">Actions ▾</option><option value="scout">Scout</option><option value="agent">Ask Agent</option>{player.clubId && player.clubId !== career.clubId && <><option value="bid">Transfer Bid</option><option value="loan">Loan Offer</option></>}</select><button type="button" className="world-player-open" title={`Open ${player.name}'s profile`} aria-label={`Open ${player.name}'s profile`} onClick={() => onPlayerProfile(player.id, player.clubId !== career.clubId)}><ChevronRight size={14} /></button></article>)}</div>
        {!rosterPage.players.length && <div className="world-roster-empty">No players match this search.</div>}
        {worldNotice && <p role="status">{worldNotice} <button type="button" onClick={() => setWorldNotice("")}>Dismiss</button></p>}
        <div className="world-roster-pagination"><span>Page {page + 1} · {rosterPage.total.toLocaleString("en-GB")} players</span><div><button type="button" className="button button-secondary button-small" onClick={() => setPage((value) => Math.max(0, value - 1))} disabled={page === 0}>Previous</button><button type="button" className="button button-secondary button-small" onClick={() => setPage((value) => value + 1)} disabled={!rosterPage.hasMore}>Next</button></div></div>
      </section>}
    </div>
    {worldAction?.action === "bid" && <TransferNegotiation career={career} playerId={worldAction.id} scouted={managerKnowsPlayer(career, getWorldPlayerDetails(worldAction.id) ?? { id: worldAction.id })} setCareer={setCareer} onClose={() => setWorldAction(null)} onAccepted={message => { setWorldAction(null); setWorldNotice(message); }} />}
    {worldAction?.action === "loan" && <PlayerLoanNegotiation career={career} playerId={worldAction.id} direction="receive" setCareer={setCareer} onClose={() => setWorldAction(null)} onAccepted={message => { setWorldAction(null); setWorldNotice(message); }} />}
  </>;
}

type TransferSortKey = "name" | "age" | "club" | "clubReputation" | "position" | "competent" | "ability" | "potential" | "reputation" | "value";

function Transfers({ career, setCareer, onPlayerProfile, onClubProfile, initialWorkspace = "directory" }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (playerId: string, restricted?: boolean) => void; onClubProfile: (clubId: string) => void; initialWorkspace?: "directory" | "scouting" }) {
  const [scoutingTab, setScoutingTab] = useState<"players" | "recommended" | "coverage" | "assignments">("players");
  const scoutingNeeds = useMemo(() => new Map(getSquadNeeds(career).map(n => [n.position, n])), [career]);
  const [coverageScope, setCoverageScope] = useState<"continent" | "nation" | "region">("continent");
  const coverage = useMemo(() => getScoutingCoverage(career).filter(area => area.scope === coverageScope).sort((a,b) => b.awareness - a.awareness || a.name.localeCompare(b.name)), [career, coverageScope]);
  const [workspace, setWorkspace] = useState<"directory" | "scouting" | "activity" | "deadline">(initialWorkspace);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<TransferSortKey>("value");
  const [sortRequested, setSortRequested] = useState(true);
  const [statisticsFilter, setStatisticsFilter] = useState<RecruitmentStatisticsFilter>(EMPTY_STATISTICS_FILTER);
  const [searchAlerts, setSearchAlerts] = useState(false);
  const [searchName, setSearchName] = useState("");
  const columns = transferColumns(career.transferTableColumns);
  const setColumns = (value: TransferColumnSetting[]) => setCareer({ ...career, transferTableColumns: transferColumns(value) });
  const [layoutName, setLayoutName] = useState("");
  const [secondarySort, setSecondarySort] = useState<TransferSortKey | "">("");
  const [secondaryDirection, setSecondaryDirection] = useState<1 | -1>(1);
  const [listName, setListName] = useState("");
  const [activeList, setActiveList] = useState("");
  const [comparisonIds, setComparisonIds] = useState<string[]>([]);
  const [previewPlayerId, setPreviewPlayerId] = useState<string | null>(null);
  const [playerMenu, setPlayerMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const toggleComparison = (id: string) => setComparisonIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : ids.length < 4 ? [...ids, id] : ids);
  const [sortDirection, setSortDirection] = useState<1 | -1>(-1);
  const deferredQuery = useDeferredValue(query);
  const [notice, setNotice] = useState("");
  const [areaNotice, setAreaNotice] = useState("");
  const [offers, setOffers] = useState<Record<string, string>>({});
  const [transferPlayerId, setTransferPlayerId] = useState<string | null>(null);
  const [transferMode, setTransferMode] = useState<"transfer" | "pre-contract">("transfer");
  const [agentDialog, setAgentDialog] = useState<{ name: string; text: string } | null>(null);
  const [loanPlayerId, setLoanPlayerId] = useState<string | null>(null);
  const [filter, setFilter] = useState<WorldPlayerFilter | "Career clubs">("All players");
  const [positionFilter, setPositionFilter] = useState<DetailedPosition | "Any">("Any");
  const [competentFilter, setCompetentFilter] = useState<DetailedPosition | "Any">("Any");
  const [includeSecondaryPositions, setIncludeSecondaryPositions] = useState(false);
  const [ageFilter, setAgeFilter] = useState("Any age");
  const [exactAge, setExactAge] = useState("");
  const [countryFilter, setCountryFilter] = useState("All countries");
  const [continentFilter, setContinentFilter] = useState("All continents");
  const [regionFilter, setRegionFilter] = useState("All regions");
  const [leagueFilter, setLeagueFilter] = useState("All leagues");
  const [valueFilter, setValueFilter] = useState("Any value");
  const [abilityFilter, setAbilityFilter] = useState("Any rating");
  const [potentialFilter, setPotentialFilter] = useState("Any rating");
  const [statusFilter, setStatusFilter] = useState<WorldMarketStatus | "Any status">("Any status");
  const [interestFilter, setInterestFilter] = useState<RecruitmentInterest | "Any interest" | "Not interested">("Interested");
  const [nationalityFilter, setNationalityFilter] = useState("All nationalities");
  const [clubNameFilter, setClubNameFilter] = useState("");
  const [areaScoutId, setAreaScoutId] = useState("");
  const [areaScope, setAreaScope] = useState<AreaScoutingScope>("region");
  const [areaTargetId, setAreaTargetId] = useState("");
  const [areaPosition, setAreaPosition] = useState<Position | "Any">("Any");
  const [areaDetailedPosition, setAreaDetailedPosition] = useState<DetailedPosition | "Any">("Any");
  const [areaRole, setAreaRole] = useState<TacticalRole | "Any">("Any");
  const [areaAgeBand, setAreaAgeBand] = useState<AreaScoutingAgeBand>("Any age");
  const [areaExactAge, setAreaExactAge] = useState("");
  const [areaPriority, setAreaPriority] = useState<"Balanced" | "Current ability" | "Development potential">("Balanced");
  const [areaObservationDays, setAreaObservationDays] = useState(0);
  const [deadlineLeague, setDeadlineLeague] = useState("All leagues");
  const [deadlineClub, setDeadlineClub] = useState("All clubs");
  const [page, setPage] = useState(0);
  const club = getClub(career);
  const retiredPlayerIds = useMemo(() => new Set([...(career.retiredPlayerIds ?? []), ...career.players.map(p => p.id)]), [career.retiredPlayerIds, career.players]);
  const ageRange: { minAge?: number; maxAge?: number } = exactAgeRange(exactAge) ?? (ageFilter === "Under 18" ? { minAge: 5, maxAge: 17 } : ageFilter === "18–21" ? { minAge: 18, maxAge: 21 } : ageFilter === "22–26" ? { minAge: 22, maxAge: 26 } : ageFilter === "27+" ? { minAge: 27, maxAge: 99 } : {});
  const reportValues = useMemo(() => (career.scoutingReports ?? []).filter((report) => report.managerId === career.id || report.clubId === career.clubId), [career.scoutingReports, career.id, career.clubId]);
  const scoutingRank = useMemo(() => { const players = new Map(career.players.map(p => [p.id, p])); return new Map(reportValues.map(r => [r.playerId, rankScoutingTarget(r, (players.get(r.playerId) ?? getWorldPlayerDetails(r.playerId))?.position, [...scoutingNeeds.values()], career.calendarDate ?? "2026-07-01")])); }, [career.players, career.calendarDate, reportValues, scoutingNeeds]);
  const transferLeagueOptions = useMemo(() => [...new Map([
    ...ENGLISH_LEAGUES.map((item) => [`England::${item.name}`, { value: `England::${item.name}`, country: "England", name: item.name, id: item.id } as const] as const),
    ...WORLD_LEAGUES.map((item) => [`${item.country}::${item.name}`, { value: `${item.country}::${item.name}`, country: item.country, name: item.name, id: item.id } as const] as const),
  ]).values()].filter((item) => countryFilter === "All countries" || item.country === countryFilter).sort((first, second) => first.country.localeCompare(second.country) || first.name.localeCompare(second.name)), [countryFilter]);
  const selectedTransferLeague = leagueFilter === "All leagues" ? null : transferLeagueOptions.find((item) => item.value === leagueFilter) ?? null;
  const transferCountryScope = selectedTransferLeague?.country ?? countryFilter;
  const valueBounds = TRANSFER_VALUE_BANDS.find((band) => band.label === valueFilter);
  const abilityBounds = PLAYER_RATING_BANDS.find((band) => band.label === abilityFilter);
  const potentialBounds = PLAYER_RATING_BANDS.find((band) => band.label === potentialFilter);

  const matchesValue = (amount: number) => !valueBounds || (amount >= valueBounds.min && amount < valueBounds.max);
  const hasScoutedRatingFilter = valueFilter !== "Any value" || abilityFilter !== "Any rating" || potentialFilter !== "Any rating";
  const knownFilterIds = useMemo(() => new Set(reportValues.filter((report) =>
    (valueFilter === "Any value" || report.marketValue >= (valueBounds?.min ?? 0) && report.marketValue < (valueBounds?.max ?? Number.POSITIVE_INFINITY))
    && (abilityFilter === "Any rating" || report.currentAbility >= (abilityBounds?.min ?? 0) && report.currentAbility < (abilityBounds?.max ?? 101))

  ).map((report) => report.playerId)), [reportValues, valueFilter, abilityFilter, potentialFilter, valueBounds?.min, valueBounds?.max, abilityBounds?.min, abilityBounds?.max]);
  const areaTargets = areaScope === "academy"
    ? career.clubs.map((item) => ({ id: item.id, label: `${item.name} Academy · ${item.country}` })).sort((first, second) => first.label.localeCompare(second.label))
    : areaScope === "region" || areaScope === "programme"
      ? [...new Map(career.clubs.map((item) => [`${item.country}::${item.region}`, { id: `${item.country}::${item.region}`, label: `${item.region} · ${item.country}` }])).values()].sort((first, second) => first.label.localeCompare(second.label))
      : areaScope === "continent"
        ? [...new Set(WORLD_COUNTRIES.map((item) => item.continent))].map((continent) => ({ id: continent, label: continent }))
        : areaScope === "nation"
          ? WORLD_COUNTRIES.map((item) => ({ id: item.country, label: item.country }))
          : [...ENGLISH_LEAGUES.map((item) => ({ id: item.id, label: `${item.name} · England` })), ...WORLD_LEAGUES.map((item) => ({ id: item.id, label: `${item.name} · ${item.country}` }))];
  const activeAreaTarget = areaTargets.find((item) => item.id === areaTargetId) ?? areaTargets[0];
  const areaScouts = getAreaScoutingCrewOptions(career);
  const areaScout = getAreaScoutingCrew(career, areaScoutId || undefined);
  const activeAreaExpertise = activeAreaTarget ? getAreaScoutingRegionalExpertise(career, areaScope, activeAreaTarget.id, areaScout.id) : 0;
  const areaRoleOptions = areaPosition === "Any"
    ? [...new Set(([
      ...getPlayerRoleOptions({ position: "GK" }),
      ...getPlayerRoleOptions({ position: "DEF" }),
      ...getPlayerRoleOptions({ position: "MID" }),
      ...getPlayerRoleOptions({ position: "FWD" }),
    ]))]
    : getPlayerRoleOptions({ position: areaPosition });
  const areaAssignments = career.areaScoutingAssignments ?? [];
  const shortlistedPlayers = (career.scoutingShortlistPlayerIds ?? []).map((id) => career.players.find((player) => player.id === id) ?? getWorldPlayerDetails(id)).filter((player): player is NonNullable<typeof player> => Boolean(player));
  const shortlistedIds = new Set(career.scoutingShortlistPlayerIds ?? []);
  const knownRatings = useMemo(() => new Map(reportValues.map(report => [report.playerId, report])), [reportValues]);
  const managedCountry = getClub(career).country;
  const destination = useMemo(() => getClub(career), [career.clubId, career.clubs]);
  const interestForPlayer = useMemo(() => {
    const clubs = new Map([...CLUB_OPTIONS, ...WORLD_CLUB_SEEDS.map(c=>({...c,id:c.short})), ...career.clubs].map(c => [c.id, c]));
    const tiers = new Map([...ENGLISH_LEAGUES, ...WORLD_LEAGUES].map(l => [l.id, l.tier]));
    const leagueTiers = new Map([...ENGLISH_LEAGUES, ...WORLD_LEAGUES].map(l => [l.name, l.tier]));
    const destinationTier = tiers.get(destination.leagueId) ?? 4;
    return (player: Pick<Player,"overall"|"age"|"morale"|"clubId"|"loanListed"|"transferListed"> & {clubReputation?:number; leagueName?:string; marketStatus?:WorldMarketStatus; contractYears?:number}) => {
      const source = player.clubId ? clubs.get(player.clubId) : undefined;
      const free = !player.clubId || player.marketStatus === "Expired contract" || player.contractYears === 0;
      return assessRecruitmentInterest({ability:player.overall, age:player.age, morale:player.morale,
        sourceReputation:free ? destination.reputation : source?.reputation ?? player.clubReputation ?? Math.max(45,player.overall),
        destinationReputation:destination.reputation, sourceTier:free ? destinationTier : source ? tiers.get(source.leagueId) ?? 4 : leagueTiers.get(player.leagueName ?? "") ?? 4,
        destinationTier, loanListed:player.loanListed || player.marketStatus === "Loan listed", transferListed:player.transferListed || player.marketStatus === "Transfer listed"}).transfer;
    };
  }, [career.clubs, destination]);
  const interestMatches = useMemo(() => interestFilter === "Any interest" ? undefined : (player: Parameters<typeof interestForPlayer>[0]) => {
    const interest = interestForPlayer(player);
    return interestFilter === "Not interested" ? interest !== "Interested" : interest === interestFilter;
  }, [interestFilter, interestForPlayer]);
  const competitionBenchmarks = useMemo(() => {
    const groups = new Map<string, { goals: number; minutes: number; count: number }>();
    const clubs = new Map(career.clubs.map(c => [c.id, c.leagueId]));
    for (const p of career.players) {
      const league = p.clubId ? clubs.get(p.clubId) : undefined;
      if (!league || !p.seasonStats || p.seasonStats.minutes < 450) continue;
      const key = league + ":" + p.position;
      const group = groups.get(key) ?? { goals: 0, minutes: 0, count: 0 };
      group.goals += p.seasonStats.goals; group.minutes += p.seasonStats.minutes; group.count++;
      groups.set(key, group);
    }
    return { groups, clubs };
  }, [career.clubs, career.players]);
  const statisticalMatches = useMemo(() => {
    if (!Object.values(statisticsFilter).some(v => Boolean(v?.trim()))) return undefined;
    return (player: import("@/lib/world-database").WorldPlayerDetail | Player) => {
      const report = knownRatings.get(player.id);
      const known = Boolean(report) || hasInitialPlayerKnowledge(managedCountry, player) || player.clubId === career.clubId;
      const league = player.clubId ? competitionBenchmarks.clubs.get(player.clubId) : undefined;
      const group = league ? competitionBenchmarks.groups.get(league + ":" + player.position) : undefined;
      const benchmark = { ability: report?.currentAbility ?? (known ? player.overall : undefined),
        goalsPer90: group && group.count >= 5 ? group.goals * 90 / group.minutes : undefined };
      return (!interestMatches || interestMatches(player)) && matchesRecruitmentStatistics(player, statisticsFilter, known, report?.estimatedWeeklyWage ?? (known ? player.wage : undefined), report?.marketValue ?? (known ? player.value : undefined), benchmark);
    };
  }, [statisticsFilter, interestMatches, knownRatings, managedCountry, career.clubId, competitionBenchmarks]);
  const criteria = { sort: sortRequested ? sortKey : undefined, direction: sortDirection, secondarySort: secondarySort || undefined, secondaryDirection, detailedPosition: positionFilter === "Any" ? undefined : positionFilter, competentPosition: competentFilter === "Any" ? undefined : competentFilter, includeSecondaryPositions, country: transferCountryScope, nationality: nationalityFilter === "All nationalities" ? undefined : nationalityFilter, continent: continentFilter === "All continents" ? undefined : continentFilter as import("@/lib/world-database").WorldPlayerCriteria["continent"], region: regionFilter === "All regions" ? undefined : regionFilter, leagueName: selectedTransferLeague?.name, clubNameQuery: clubNameFilter, nameQuery: deferredQuery, marketStatus: statusFilter, ...ageRange, excludePlayerIds: retiredPlayerIds,
    initialKnowledge: (player: WorldPlayerListing) => hasInitialPlayerKnowledge(managedCountry, player),
    knownRatings, excludeClubId:career.clubId, marketInterest: interestMatches, abilityRange: abilityFilter === "Any rating" ? undefined : abilityBounds, potentialRange: potentialFilter === "Any rating" ? undefined : potentialBounds,
    includePlayerIds: valueFilter !== "Any value" ? knownFilterIds : undefined, matches: statisticalMatches };
  const knownReports = reportValues.length;
  const careerClubById = useMemo(() => new Map(career.clubs.map(item => [item.id, item])), [career.clubs]);
  const localPlayers = career.players.filter((player) => {
    if (player.retired || player.clubId === career.clubId || (player.age < 16 && filter !== "Academy" && filter !== "All players")) return false;
    if (filter === "All players" && !deferredQuery && !clubNameFilter && transferCountryScope === "All countries"
      && continentFilter === "All continents" && regionFilter === "All regions" && !selectedTransferLeague
      && nationalityFilter === "All nationalities" && positionFilter === "Any" && competentFilter === "Any" && ageFilter === "Any age" && !exactAge
      && statusFilter === "Any status" && !hasScoutedRatingFilter && !interestMatches && !statisticalMatches) return true;
    if (filter !== "Career clubs" && filter !== "All players") {
      const group = !player.clubId ? "Free agent" : player.squadLevel === "Academy" || player.age < 18 ? "Academy"
        : player.squadLevel === "Reserves" ? "Reserve team" : "First team";
      if (group !== filter) return false;
    }
    if (interestMatches && !interestMatches(player)) return false;
    if (statisticalMatches && !statisticalMatches(player)) return false;
    if (competentFilter !== "Any" && !getPlayerDetailedPositions(player).slice(1).some(item => item.position === competentFilter && item.proficiency >= 58)) return false;
    if (positionFilter !== "Any") {
      const positions = getPlayerDetailedPositions(player);
      const primaryPosition = positions[0]?.position;
      if (primaryPosition !== positionFilter && (!includeSecondaryPositions || (player.detailedPositionProficiency?.[positionFilter] ?? positions.find(({ position }) => position === positionFilter)?.proficiency ?? 0) < 58)) return false;
    }
    if (ageRange.minAge !== undefined && player.age < ageRange.minAge) return false;
    if (ageRange.maxAge !== undefined && player.age > ageRange.maxAge) return false;
    const playerClub = player.clubId ? careerClubById.get(player.clubId) : null;
    const historicalClub = player.clubId ? player.clubHistory?.find((record) => record.clubId === player.clubId) : null;
    const playerCountry = playerClub?.country ?? historicalClub?.country ?? player.nationality ?? "Unknown country";
    const playerClubName = playerClub?.name ?? historicalClub?.clubName ?? (player.clubId ? "Unlisted club" : "Free agent");
    if (transferCountryScope !== "All countries" && playerCountry !== transferCountryScope) return false;
    if (nationalityFilter !== "All nationalities" && player.nationality !== nationalityFilter) return false;
    const playerContinent = WORLD_COUNTRIES.find(c => c.country === playerCountry)?.continent;
    if (continentFilter !== "All continents" && playerContinent !== continentFilter) return false;
    if (regionFilter !== "All regions" && playerClub?.region !== regionFilter) return false;
    if (selectedTransferLeague) {
      const playerLeague = playerClub ? [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((item) => item.id === playerClub.leagueId) : null;
      if (playerLeague?.name !== selectedTransferLeague.name) return false;
    }
    if (clubNameFilter && !playerClubName.toLowerCase().includes(clubNameFilter.toLowerCase())) return false;
    const status: WorldMarketStatus = !player.clubId ? "Free agent" : player.contractYears <= 0 ? "Expired contract" : player.contractYears === 1 ? "Expiring contract" : player.transferListed ? "Transfer listed" : player.loanListed ? "Loan listed" : "Available";
    if (statusFilter !== "Any status" && status !== statusFilter) return false;
    if (hasScoutedRatingFilter) {
      const report = getScoutingReport(career, player.id);
      const known = managerKnowsPlayer(career, player);
      if (!known || (valueFilter !== "Any value" && (!report || !matchesValue(report.marketValue)))) return false;
      const ability = report?.currentAbility ?? player.overall;

      if (abilityBounds && !(ability >= abilityBounds.min && ability < abilityBounds.max)) return false;
      if (potentialBounds && (report?.potential === undefined || report.potential < potentialBounds.min || report.potential >= potentialBounds.max)) return false;

    }
    return !deferredQuery || player.name.toLowerCase().includes(deferredQuery.toLowerCase());
  }).sort((a, b) => sortKey === "value" ? (a.value-b.value)*sortDirection || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
  const localPageSize = 120;
  const loadedPlayerCount = localPageSize * (page + 1);
  const worldPage = useMemo(() => filter === "Career clubs" ? null : searchWorldDatabase("", filter, 0, loadedPlayerCount, criteria), [continentFilter, regionFilter, nationalityFilter, deferredQuery, clubNameFilter, filter, loadedPlayerCount, positionFilter, competentFilter, includeSecondaryPositions, ageFilter, exactAge, countryFilter, leagueFilter, valueFilter, abilityFilter, potentialFilter, statusFilter, hasScoutedRatingFilter, knownFilterIds, knownRatings, managedCountry, retiredPlayerIds, career.clubId, interestMatches, statisticalMatches, sortRequested, sortKey, sortDirection, secondarySort, secondaryDirection]);
  const generatedMatches = filter !== "Career clubs" ? localPlayers : [];
  const localPage = localPlayers.slice(0, loadedPlayerCount);
  const localListings: WorldPlayerListing[] = localPage.map((player) => {
      const playerClub = player.clubId ? getClub(career, player.clubId) : null;
      const historicalClub = player.clubId ? player.clubHistory?.find((record) => record.clubId === player.clubId) : null;
      const country = playerClub?.country ?? historicalClub?.country ?? player.nationality ?? "Unknown country";
      const geography = WORLD_COUNTRIES.find((entry) => entry.country === country);
      const league = playerClub ? [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((entry) => entry.id === playerClub.leagueId) : null;
      return { id: player.id, name: player.name, gender: "male", age: player.age, position: player.position, positionProficiency: Object.fromEntries((["GK", "DEF", "MID", "FWD"] as Position[]).map((position) => [position, getPlayerPositionProficiency(player, position)])), detailedPositionProficiency: Object.fromEntries(getPlayerDetailedPositions(player).map(({ position, proficiency }) => [position, proficiency])), role: (player.role ?? getPlayerRoleOptions(player)[0]) as TacticalRole, nationality: player.nationality ?? country, clubId: playerClub?.id ?? null, clubName: playerClub?.name ?? historicalClub?.clubName ?? (player.clubId ? "Unlisted club" : "Free agent"), clubReputation: playerClub?.reputation, country, continent: geography?.continent ?? "Europe", region: playerClub?.region ?? country, leagueName: league?.name ?? "Unlisted league", group: !player.clubId ? "Free agent" : player.squadLevel === "Academy" || player.age < 18 ? "Academy" : player.squadLevel === "Reserves" ? "Reserve team" : "First team", marketStatus: player.transferListed ? "Transfer listed" : player.loanListed ? "Loan listed" : !player.clubId ? "Free agent" : player.contractYears <= 0 ? "Expired contract" : player.contractYears === 1 ? "Expiring contract" : "Available" };
      });
  const listings: WorldPlayerListing[] = filter === "Career clubs" ? localListings
    : [...(worldPage?.players ?? []), ...localListings];
  const reportByPlayerId = useMemo(() => new Map(reportValues.map((report) => [report.playerId, report])), [reportValues]);
  const activeNegotiationPlayer = transferPlayerId ? career.players.find((player) => player.id === transferPlayerId) ?? getWorldPlayerDetails(transferPlayerId) : undefined;
  const activeNegotiationReport = transferPlayerId ? getScoutingReport(career, transferPlayerId) : undefined;
  const activeNegotiationScouted = Boolean(activeNegotiationReport);
  const activeNegotiationKnown = Boolean(activeNegotiationPlayer && managerKnowsPlayer(career, activeNegotiationPlayer));
  const sortedListings = useMemo(() => [...listings].sort((first, second) => {
    const reportA = reportByPlayerId.get(first.id);
    const reportB = reportByPlayerId.get(second.id);
    const valueOf = (listing: WorldPlayerListing, report: (typeof reportValues)[number] | undefined, key: TransferSortKey) => {
      if (key === "name") return listing.name;
      if (key === "age") return listing.age;
      if (key === "club") return listing.clubName;
      if (key === "clubReputation") return listing.clubReputation ?? career.clubs.find((club) => club.id === listing.clubId)?.reputation ?? 36;
      if (key === "position") return getPlayerDetailedPositions(listing)[0]?.position ?? listing.position;
      if (key === "competent") return getPlayerDetailedPositions(listing).slice(1).map(item => item.position).join(", ");
      if (key === "ability") return report?.currentAbility ?? (hasInitialPlayerKnowledge(managedCountry, listing) ? getWorldPlayerDetails(listing.id)?.overall ?? career.players.find(player => player.id === listing.id)?.overall ?? null : null);
      if (key === "potential") return null;
      if (key === "reputation") {
        const player = career.players.find((entry) => entry.id === listing.id) ?? getWorldPlayerDetails(listing.id);
        if (!report && !hasInitialPlayerKnowledge(managedCountry, listing)) return null;
        const clubReputation = listing.clubReputation ?? career.clubs.find((club) => club.id === listing.clubId)?.reputation ?? 36;
        return Math.round((player?.overall ?? 45) * 0.72 + clubReputation * 0.28);
      }
      if (report) return report.marketValue;
      const player = career.players.find(item => item.id === listing.id) ?? getWorldPlayerDetails(listing.id);
      return player ? directoryFeeRange(player.value).low : null;
    };
    const a = valueOf(first, reportA, sortKey);
    const b = valueOf(second, reportB, sortKey);
    return compareDirectoryValues(a, b, sortDirection) || (secondarySort ? compareDirectoryValues(valueOf(first, reportA, secondarySort), valueOf(second, reportB, secondarySort), secondaryDirection) : 0);
  }), [listings, reportByPlayerId, reportValues, sortKey, sortDirection, secondarySort, secondaryDirection, managedCountry, career.players]);
  const sortTransferColumn = (key: TransferSortKey) => {
    setSortRequested(true);
    if (sortKey === key) setSortDirection((direction) => direction === 1 ? -1 : 1);
    else { setSortKey(key); setSortDirection(1); }
  };
  const hasMore = loadedPlayerCount < (filter === "Career clubs" ? localPlayers.length : (worldPage?.total ?? 0) + generatedMatches.length);
  const resultCount = filter === "Career clubs" ? localPlayers.length : (worldPage?.total ?? worldGroupCount(filter)) + generatedMatches.length;
  const worldTransfers = (career.transferHistory ?? []).slice(-6).reverse();
  const today = getCalendarDate(career);
  const nextDeadline = getNextTransferDeadline(career);
  const deadlineSession = career.deadlineDay?.date === today ? career.deadlineDay : null;
  const deadlineDate = deadlineSession ? { ...nextDeadline, date: today } : nextDeadline;
  const deadlineToday = deadlineDate.date === today;
  const deadlineMinute = deadlineSession?.minute ?? 9 * 60;
  const closingMinute = registrationClosingMinute(club.country);
  const closingClock = String(Math.floor(closingMinute / 60)).padStart(2, "0") + ":" + String(closingMinute % 60).padStart(2, "0");
  const deadlineRemaining = Math.max(0, closingMinute - deadlineMinute);
  const deadlineClock = `${String(Math.floor(deadlineMinute / 60)).padStart(2, "0")}:${String(deadlineMinute % 60).padStart(2, "0")}`;
  const deadlineLeagues = [...new Set((deadlineSession?.events ?? []).map((event) => event.leagueId).filter((id): id is string => Boolean(id)))];
  const deadlineClubs = [...new Set((deadlineSession?.events ?? []).map((event) => event.clubId).filter((id): id is string => Boolean(id)))];
  const deadlineLiveOffers = (career.incomingTransferOffers ?? []).filter((offer) => offer.status === "Pending" && offer.expiresDate >= today);
  const deadlineLiveOfferIds = new Set(deadlineLiveOffers.map((offer) => offer.id));
  const deadlineActivity = [
    ...(deadlineSession?.events ?? []).filter((event) => ![...deadlineLiveOfferIds].some((id) => event.id === `deadline-incoming:${id}`)),
    ...deadlineLiveOffers.map((offer) => {
      const player = career.players.find((entry) => entry.id === offer.playerId);
      const bidder = career.clubs.find((entry) => entry.id === offer.bidderClubId);
      return { id: `deadline-live-bid:${offer.id}`, offerId: offer.id, minute: deadlineMinute, status: "Offer" as const, headline: `Bid received for ${player?.name ?? "a first-team player"}`, body: `${bidder?.name ?? "An interested club"} offer ${MONEY(offer.fee)}. Decide here or open the linked message in your inbox.`, leagueId: bidder?.leagueId, clubId: bidder?.id, playerId: offer.playerId, fee: offer.fee };
    }),
  ].filter((event) => (deadlineLeague === "All leagues" || event.leagueId === deadlineLeague) && (deadlineClub === "All clubs" || event.clubId === deadlineClub))
    .sort((first, second) => second.minute - first.minute || second.id.localeCompare(first.id));
  const deadlineShortlist = (career.scoutingShortlistPlayerIds ?? []).slice(0, 6).map((id) => career.players.find((player) => player.id === id) ?? getWorldPlayerDetails(id)).filter((player): player is NonNullable<typeof player> => Boolean(player));
  const seniorRegistrationCount = useMemo(() => career.players.reduce((count, player) => count + Number(player.clubId === club.id && player.age >= 18 && !player.retired), 0), [career.players, club.id]);
  const leagueLabel = (leagueId: string) => [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((league) => league.id === leagueId)?.name ?? leagueId;
  const advanceDeadline = (minutes: number, delegated = false) => setCareer(advanceTransferDeadline(career, minutes, delegated));
  const [negotiatingDeadlineBid, setNegotiatingDeadlineBid] = useState<string | null>(null);
  const decideDeadlineBid = (offerId: string, decision: "Accept" | "Reject") => {
    const next = resolveClubTransferBid(career, offerId, decision);
    if (next === career) { setNotice("The club cannot complete that decision now. Check the player, squad cover and bidder's funds."); return; }
    const status = next.incomingTransferOffers?.find((offer) => offer.id === offerId)?.status;
    setCareer(next);
    setNotice(status === "Accepted" ? "The sale is complete. The player record, transfer history and club accounts have been updated." : status === "Rejected" ? "The bid has been rejected. The player remains at the club." : "The bid has expired and is no longer active.");
  };
  const makeOffer = (playerId: string, mode: "transfer" | "pre-contract" = "transfer") => { setTransferMode(mode); setTransferPlayerId(playerId); };
  const [interestNotice, setInterestNotice] = useState("");
  const askAgent = (playerId: string) => {
    const interest = getRecruitmentInterest(career, playerId);
    setAgentDialog({ name: (career.players.find(p => p.id === playerId) ?? getWorldPlayerDetails(playerId))?.name ?? "Player", text: interest ? `Transfer interest: ${interest.transfer}. Loan interest: ${interest.loan}. The representative can reconsider when formal terms are proposed.` : "The representative is unavailable for this approach." });
  };
  const commissionReport = (playerId: string) => {
    const next = scoutPlayer(career, playerId, Boolean(getScoutingReport(career, playerId)));
    if (next === career) setAgentDialog({ name: "Scouting request", text: "The club needs more available funds, or an assessment is already underway." });
    else { setCareer(next); setAgentDialog({ name: "Scouting commissioned", text: "Your scout will report when the assessment is complete. You can advance the calendar to receive the report." }); }
  };
  const commissionAreaReport = () => {
    if (!activeAreaTarget) { setAreaNotice("Choose an academy, region, continent, nation or league to assign your scouts."); return; }
    const cost = getAreaScoutingCost(career, areaScope, activeAreaTarget.id, areaScout.id, areaObservationDays);
    if (club.balance < cost || getScoutingBudget(career) < cost) { setAreaNotice(`This assignment needs ${MONEY(cost)} in both available cash and scouting budget.`); return; }
    const next = startAreaScouting(career, areaScope, activeAreaTarget.id, { scoutId: areaScout.id, position: areaPosition, detailedPosition: areaDetailedPosition === "Any" ? undefined : areaDetailedPosition, role: areaRole, ageBand: areaExactAge ? "Any age" : areaAgeBand, age: areaExactAge ? Number(areaExactAge) : undefined, priority: areaPriority, observationDays: areaObservationDays });
    if (next === career) { setAreaNotice("This area is already being assessed or the scouting brief is no longer valid."); return; }
    setCareer(next);
    setAreaNotice(`${activeAreaTarget.label} added to the scouting schedule. The results will arrive after the assignment period.`);
  };
  const toggleShortlist = (playerId: string) => {
    const next = toggleScoutingShortlist(career, playerId);
    if (next === career) { setAreaNotice("The scouting shortlist is full or this player is no longer available."); return; }
    const isSaved = (career.scoutingShortlistPlayerIds ?? []).includes(playerId);
    setCareer(next);
    setAreaNotice(isSaved ? "Player removed from your scouting shortlist." : "Player saved to your manager scouting shortlist.");
  };
  const signAcademyPlayer = (playerId: string) => {
    const next = signYouthPlayer(career, playerId);
    if (next === career) setNotice(getYouthRegistrationEligibility(career, playerId).reason);
    else { setCareer(next); setNotice("The scouted prospect has joined the academy pathway."); }
  };
  const invitePlayerToTrial = (playerId: string) => {
    const next = startPlayerTrial(career, playerId);
    if (next === career) setAgentDialog({ name: "Trial request", text: "The player or club declined the trial, or the club cannot cover the cost." });
    else { setCareer(next); setAgentDialog({ name: "Trial arranged", text: "The coaching and scouting staff will file a report when the assessment ends." }); }
  };
  return <>
    <SectionHeading kicker="RECRUITMENT" title={initialWorkspace === "scouting" ? "Scouting" : "Transfers"} detail={initialWorkspace === "scouting" ? "Assign scouts to regions, leagues and academies, then review their leads here." : "Search, shortlist and negotiate with players worldwide."} action={initialWorkspace === "scouting" ? undefined : <div className="budget-pill"><Wallet size={15} /><span>TRANSFER BUDGET</span><strong>{MONEY(club.transferBudget)}</strong></div>} />
    <div className="transfer-workspace">
    <nav className="transfer-workspace-tabs" aria-label="Transfer workspaces">{([["directory", "Player directory"], ["activity", "Transfers & loans"], ["deadline", "Deadline day"]] as const).map(([id, label]) => <button type="button" key={id} className={workspace === id ? "active" : ""} aria-pressed={workspace === id} onClick={() => setWorkspace(id)}>{label}</button>)}</nav>
    <div className="transfer-workspace-panel">
    {workspace === "scouting" && <>
    <nav className="scouting-desk-tabs" aria-label="Scouting sections">{([["players", "Scouted Players"], ["recommended", "Recommended Targets"], ["coverage", "Area Coverage"], ["assignments", "Assignments"]] as const).map(([id,label]) => <button type="button" key={id} className={scoutingTab === id ? "active" : ""} aria-pressed={scoutingTab === id} onClick={() => setScoutingTab(id)}>{label}</button>)}</nav>
    {scoutingTab === "coverage" && <section className="panel scouting-coverage"><header><div><p className="eyebrow">NETWORK KNOWLEDGE</p><h2>Scouting Coverage</h2><small>Completed surveys build awareness. Coverage falls by 25% per year as new players emerge.</small></div><select aria-label="Coverage level" value={coverageScope} onChange={e => setCoverageScope(e.target.value as typeof coverageScope)}><option value="continent">Continents</option><option value="nation">Countries</option><option value="region">Regions</option></select></header><div className="scouting-coverage-list"><table><thead><tr><th>Area</th><th>Awareness</th><th>Last Survey</th></tr></thead><tbody>{coverage.map(area => <tr key={area.id}><td>{area.name}</td><td><span className="coverage-meter"><i style={{width: area.awareness + "%"}} /></span> {area.awareness}%</td><td>{area.lastSurvey ?? "Not surveyed"}</td></tr>)}</tbody></table></div></section>}
    {(scoutingTab === "players" || scoutingTab === "recommended") && <section className="panel scouting-coverage"><header><div><p className="eyebrow">RECRUITMENT FILE</p><h2>{scoutingTab === "players" ? "Scouted Players" : "Recommended Targets"}</h2><small>{scoutingTab === "players" ? "Completed assessments for this club and manager." : "Ranked by assessed ability, potential, squad needs and report age."}</small></div></header>
      <div className="scouting-coverage-list"><table><thead><tr><th>Player</th><th>Ability</th><th>Potential</th><th>Value</th><th>Report</th></tr></thead><tbody>{[...new Map(reportValues.filter(r => !r.availableDate || r.availableDate <= (career.calendarDate ?? "2026-07-01")).map(r => [r.playerId, r])).values()].sort((a,b) => scoutingTab === "recommended" ? (scoutingRank.get(b.playerId) ?? 0) - (scoutingRank.get(a.playerId) ?? 0) : b.season - a.season || b.round - a.round).map(report => { const player = career.players.find(p => p.id === report.playerId) ?? getWorldPlayerDetails(report.playerId); return <tr key={report.playerId}><td><button className="text-button" onClick={() => onPlayerProfile(report.playerId)}>{player?.name ?? report.playerId}</button></td><td>{report.currentAbility}</td><td>{report.potential}</td><td>{MONEY(report.marketValue)}</td><td>{scoutingReportAge(report.availableDate, career.calendarDate ?? "2026-07-01").label}</td></tr>; })}</tbody></table>{!reportValues.length && <p>No completed player reports yet. Commission an assignment to build your file.</p>}</div>
    </section>}
    {scoutingTab === "assignments" && <>
    <ScoutingBudget career={career} setCareer={setCareer} />
    <ScoutingQueue career={career} />
    <section className="panel area-scouting-desk">
      <div className="area-scouting-heading"><div><p className="eyebrow">RECRUITMENT NETWORK</p><h2>Scout an area</h2><span>Choose where to scout and what tactical profile to find. Scout ability and regional knowledge change the report time and reach; player ratings still require an individual assessment.</span></div><Globe size={20} /></div>
      <div className="area-scouting-crew"><span>LEAD SCOUT · {activeAreaTarget?.label ?? "CHOOSE A TARGET"}</span><strong>{areaScout.name}</strong><small>{areaScout.ability} ability · {activeAreaExpertise}/24 regional fit · up to {getAreaScoutingLeadLimit(career, areaScout.ability, activeAreaExpertise)} player leads · {areaScout.id ? "Staff & Board assignment" : "manager-led network"}</small></div>
      {areaScout.id && (() => {
        const key = club.id + ":" + areaScout.id;
        const speciality = career.scoutGeographicSpecialisms?.[key] ?? {};
        const update = (value: { country?: string; leagueId?: string }) => setCareer({ ...career, scoutGeographicSpecialisms: { ...career.scoutGeographicSpecialisms, [key]: value } });
        const leagues = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].filter(league => league.country === speciality.country || (speciality.country === "England" && ENGLISH_LEAGUES.some(item => item.id === league.id)));
        return <div className="area-scouting-controls" aria-label="Scout geographic specialism">
          <label>SPECIALIST COUNTRY<select className="field-select" value={speciality.country ?? ""} onChange={event => update({ country: event.target.value || undefined })}><option value="">General network</option>{WORLD_COUNTRIES.map(item => <option key={item.country} value={item.country}>{item.country}</option>)}</select></label>
          <label>SPECIALIST LEAGUE<select className="field-select" disabled={!speciality.country} value={speciality.leagueId ?? ""} onChange={event => update({ ...speciality, leagueId: event.target.value || undefined })}><option value="">All leagues in country</option>{leagues.map(league => <option key={league.id} value={league.id}>{league.name}</option>)}</select></label>
          <small>Specialists improve the reach and speed of assignments in their chosen area.</small>
        </div>;
      })()}
      <div className="area-scouting-controls">
        <label>ASSIGNED SCOUT<select className="field-select" aria-label="Choose the scout for this assignment" value={areaScout.id ?? ""} onChange={event => setAreaScoutId(event.target.value)}>{areaScouts.length ? areaScouts.map(scout => <option key={scout.id} value={scout.id ?? ""}>{scout.name} · {scout.ability} ability · {scout.id ? scoutSpecialism(scout.id) : "General"}</option>) : <option value="">Manager-led network</option>}</select></label>
        <label>ASSIGNMENT<select className="field-select" aria-label="Choose a scouting assignment type" value={areaScope} onChange={(event) => { setAreaScope(event.target.value as AreaScoutingScope); setAreaTargetId(""); setAreaExactAge(""); }}><option value="academy">Club academy · {getAreaScoutingDuration(career, "academy", areaScope === "academy" ? activeAreaExpertise : 0)} days</option><option value="programme">Regional development programme · {getAreaScoutingDuration(career, "programme", areaScope === "programme" ? activeAreaExpertise : 0)} days</option><option value="region">Region · {getAreaScoutingDuration(career, "region", areaScope === "region" ? activeAreaExpertise : 0)} days</option><option value="continent">Continent · {getAreaScoutingDuration(career, "continent", areaScope === "continent" ? activeAreaExpertise : 0)} days</option><option value="nation">Nation · {getAreaScoutingDuration(career, "nation", areaScope === "nation" ? activeAreaExpertise : 0)} days</option><option value="league">League · {getAreaScoutingDuration(career, "league", areaScope === "league" ? activeAreaExpertise : 0)} days</option></select></label>
        <label>TARGET<select className="field-select" aria-label="Choose a scouting target" value={activeAreaTarget?.id ?? ""} onChange={(event) => setAreaTargetId(event.target.value)}>{areaTargets.map((item) => <option key={item.id} value={item.id}>{areaScope === "programme" ? item.label + " · Regional programme" : item.label}</option>)}</select></label>
        <label>AGE BAND<select className="field-select" aria-label="Choose a scouting age band" value={areaAgeBand} onChange={(event) => { setAreaAgeBand(event.target.value as AreaScoutingAgeBand); setAreaExactAge(""); }}>{(Object.keys(AREA_SCOUTING_AGE_BANDS) as AreaScoutingAgeBand[]).map((band) => <option key={band} value={band}>{band}</option>)}</select></label>
        <label>EXACT AGE<select className="field-select" value={areaExactAge} onChange={event => setAreaExactAge(event.target.value)}><option value="">Use age band</option>{Array.from({ length: (areaScope === "academy" ? 21 : 36) - 5 }, (_, index) => <option key={index} value={index + 5}>Age {index + 5}</option>)}</select></label>
        <label>SCOUTING PRIORITY<select className="field-select" value={areaPriority} onChange={event => setAreaPriority(event.target.value as typeof areaPriority)}>{(["Balanced", "Current ability", "Development potential"] as const).map(priority => <option key={priority}>{priority}</option>)}</select></label>
        <label>EXTRA OBSERVATION<select className="field-select" value={areaObservationDays} onChange={event => setAreaObservationDays(Number(event.target.value))}>{[0, 7, 14, 28].map(days => <option key={days} value={days}>{days ? days + " extra days" : "Standard assignment"}</option>)}</select></label>
        <label>POSITION<select className="field-select" aria-label="Choose a scouting position brief" value={areaPosition} onChange={(event) => { setAreaPosition(event.target.value as Position | "Any"); setAreaDetailedPosition("Any"); setAreaRole("Any"); }}><option value="Any">Any position</option>{(["GK", "DEF", "MID", "FWD"] as const).map((position) => <option key={position} value={position}>{position}</option>)}</select></label>
        <label>SPECIFIC POSITION<select className="field-select" value={areaDetailedPosition} onChange={event => setAreaDetailedPosition(event.target.value as DetailedPosition | "Any")}><option value="Any">Any position in group</option>{(["GK","SGK","DL","DC","WCB","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"] as DetailedPosition[]).filter(position => areaPosition === "Any" || (position === "GK" ? "GK" : ["DL", "DC", "DR"].includes(position) ? "DEF" : ["CDM", "CM", "CAM"].includes(position) ? "MID" : "FWD") === areaPosition).map(position => <option key={position}>{position}</option>)}</select></label>
        <label>TACTICAL ROLE<select className="field-select" aria-label="Choose a tactical role for the scouting brief" value={areaRole} onChange={(event) => setAreaRole(event.target.value as TacticalRole | "Any")}><option value="Any">Any role</option>{areaRoleOptions.map((role) => <option key={role} value={role}>{role}</option>)}</select></label>
        <div className="area-scouting-price"><small>SCOUTING · {MONEY(getAreaScoutingTravelCost(career, areaScope, activeAreaTarget?.id, areaScout.id))} TRAVEL</small><strong>{MONEY(getAreaScoutingCost(career, areaScope, activeAreaTarget?.id, areaScout.id, areaObservationDays))}</strong></div>
        <button type="button" className="button button-primary" onClick={commissionAreaReport} disabled={!activeAreaTarget}>Assign scouts <ChevronRight size={14} /></button>
      </div>
      {areaNotice && <div className="inline-notice"><Check size={15} />{areaNotice}<button onClick={() => setAreaNotice("")}><X size={13} /></button></div>}
      <div className="area-scouting-list">{areaAssignments.slice(0, 6).map((assignment) => {
        const days = getAreaScoutingDaysRemaining(career, assignment);
        const resultPlayers = assignment.status === "Complete" ? assignment.resultPlayerIds.slice(0, 6).map((id) => getWorldPlayerDetails(id)).filter((player): player is NonNullable<typeof player> => Boolean(player)) : [];
        const brief = assignment.tacticalRole && assignment.tacticalRole !== "Any" ? assignment.tacticalRole : assignment.detailedPosition ? `${assignment.detailedPosition} players` : assignment.playerPosition && assignment.playerPosition !== "Any" ? `${assignment.playerPosition} players` : "Any profile";
        const ageBrief = assignment.age ? ` · age ${assignment.age}` : assignment.ageBand && assignment.ageBand !== "Any age" ? ` · ${assignment.ageBand}` : "";
        return <article className="area-scouting-row" key={assignment.id}><span className={`area-scouting-status ${assignment.status === "Complete" ? "complete" : ""}`}>{assignment.status === "Complete" ? <Check size={14} /> : <Clock3 size={14} />}</span><div><strong>{assignment.targetLabel}</strong><small>{assignment.scope} · {brief}{ageBrief} · {assignment.scoutName ?? "Club scouting network"} ({assignment.scoutAbility ?? 50}) · regional fit {assignment.scoutRegionalExpertise ?? 0}/24 · {assignment.status === "Complete" ? `${assignment.resultPlayerIds.length} player leads ready` : `${days} game days remaining · due ${pageDate(assignment.availableDate)}`}</small>{resultPlayers.length > 0 && <div className="area-scouting-player-links">{resultPlayers.map((player) => <span className="area-scouting-lead" key={player.id}><button type="button" onClick={() => onPlayerProfile(player.id)}>{player.name} · {player.position} · {player.role} · {player.age}</button><button type="button" className="area-scouting-shortlist" aria-label={`${shortlistedIds.has(player.id) ? "Remove" : "Add"} ${player.name} ${shortlistedIds.has(player.id) ? "from" : "to"} shortlist`} aria-pressed={shortlistedIds.has(player.id)} onClick={() => toggleShortlist(player.id)}><Star size={12} />{shortlistedIds.has(player.id) ? "Saved" : "Shortlist"}</button></span>)}</div>}</div><span>{assignment.status}</span></article>;
      })}{!areaAssignments.length && <p className="area-scouting-empty">No area assignments yet. Choose a target above to build your recruitment map.</p>}</div>
    </section>
    {shortlistedPlayers.length > 0 && <section className="panel scouting-shortlist-panel"><div className="card-heading"><div><p className="eyebrow">RECRUITMENT FILE · {shortlistedPlayers.length} / 40</p><h2>Scouting shortlist</h2></div><Star size={16} /></div><p>Players you have flagged from area reports stay here across calendar advances and save/load.</p><div className="scouting-shortlist-list">{shortlistedPlayers.map((player) => <article key={player.id}><button type="button" className="scouting-shortlist-player" onClick={() => onPlayerProfile(player.id)}><strong>{player.name}</strong><span>{player.position} · {player.role ?? "Role to assess"} · age {player.age}</span></button><button type="button" className="scouting-shortlist-remove" aria-label={`Remove ${player.name} from shortlist`} onClick={() => toggleShortlist(player.id)}><X size={14} /></button></article>)}</div></section>}
    </>}
    </>}
    {workspace === "activity" && <>
    {!!career.scheduledTransfers?.some(deal => deal.toClubId === career.clubId) && <section className="panel transfer-window-panel">
      <h2>Agreed Future Transfers</h2>
      {career.scheduledTransfers.filter(deal => deal.toClubId === career.clubId).map(deal => <article className="transfer-window-heading" key={deal.id}>
        <div><strong>{deal.playerName}</strong><p>{deal.status === "Agreed" ? `Registration due ${pageDate(deal.dueDate)}` : deal.status} · {formatMoney(deal.terms.fee)}</p></div>
        <button className="button button-secondary" onClick={() => onPlayerProfile(deal.playerId)}>View player</button>
      </article>)}
    </section>}
    <section className="panel transfer-window-panel"><div className="transfer-window-heading"><div><p className="eyebrow">AROUND THE WORLD · SEASON {career.season}</p><h2>Transfers & contract renewals</h2><span>Clubs recruit after the season, free agents find new homes and completed deals stay in the archive.</span></div><strong>{worldTransfers.length}<small>RECENT MOVES</small></strong></div>{worldTransfers.length ? <div className="transfer-window-list">{worldTransfers.map((transfer) => <article key={transfer.id}><span className="transfer-window-avatar">{transfer.playerName.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><div><small>{transfer.fromClubId && <button type="button" className="text-button" onClick={() => onClubProfile(transfer.fromClubId!)}>{getReadableClubLabel(career, transfer.fromClubId, transfer.fromClubName)}</button>} <i>→</i> <button type="button" className="text-button" onClick={() => onClubProfile(transfer.toClubId)}>{getReadableClubLabel(career, transfer.toClubId, transfer.toClubName)}</button></small><strong>{transfer.playerName}</strong><span>Season {transfer.season} · {transfer.fee ? MONEY(transfer.fee) : "Free transfer"}</span></div><RefreshCw size={15} /></article>)}</div> : <div className="transfer-window-empty"><RefreshCw size={16} />The first AI window opens at the end of this season. Every club has its own budget, squad needs and contract list.</div>}</section>
    <ActiveLoans career={career} setCareer={setCareer} onMessage={(message) => setNotice(message)} />
    {notice && <div className="inline-notice"><Check size={15} />{notice}<button onClick={() => setNotice("")}><X size={13} /></button></div>}
    </>}
    {workspace === "deadline" && <div className="deadline-day-workspace">
      <section className="panel deadline-day-hero">
        <div className="deadline-day-title"><p className="eyebrow">TRANSFER ROOM · {deadlineDate.window.toUpperCase()} WINDOW · {club.country.toUpperCase()}</p><h2>{deadlineToday ? "Deadline day" : "Next registration deadline"}</h2><span>{deadlineToday ? `${pageDate(deadlineDate.date)} · ${club.name} league window` : `${Math.max(0, Math.ceil((new Date(`${deadlineDate.date}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 86_400_000))} days to go · ${pageDate(deadlineDate.date)}`}</span><small>{deadlineDate.confirmed ? "Published registration dates" : "Estimated game calendar dates"}</small></div>
        <div className={`deadline-clock ${deadlineSession?.closed ? "closed" : deadlineToday ? "live" : "waiting"}`}><span>{deadlineSession?.closed ? "WINDOW CLOSED" : deadlineToday ? "REGISTRATION CLOSES " + closingClock : "LOCAL LEAGUE COUNTDOWN"}</span><strong>{deadlineToday ? deadlineClock : deadlineDate.window}</strong><small>{deadlineToday ? `${Math.floor(deadlineRemaining / 60)}h ${deadlineRemaining % 60}m remaining` : club.country}</small></div>
        <div className="deadline-day-actions">
          {deadlineToday && !deadlineSession?.closed ? <><button type="button" className="button button-primary" onClick={() => advanceDeadline(deadlineMinute >= 21 * 60 ? 15 : 60)}><Clock3 size={15} />{deadlineSession ? `Advance ${deadlineMinute >= 21 * 60 ? "15 minutes" : "one hour"}` : "Open desk · 09:00"}</button><button type="button" className="button button-secondary" onClick={() => advanceDeadline(deadlineRemaining, true)}><Play size={14} />Delegate to close</button></> : <span className="deadline-open-state"><Clock3 size={15} />{deadlineSession?.closed ? "Deal records saved" : "The desk opens when the calendar reaches this date"}</span>}
        </div>
      </section>
      <div className="deadline-day-metrics">
        <article><span>AVAILABLE TRANSFER BUDGET</span><strong>{MONEY(club.transferBudget)}</strong><small>Cash balance {MONEY(club.balance)}</small></article>
        <article><span>SENIOR REGISTRATION</span><strong>{seniorRegistrationCount} <i>/ 25</i></strong><small>{seniorRegistrationCount <= 25 ? `${25 - seniorRegistrationCount} planning places free` : `${seniorRegistrationCount - 25} above the usual planning cap`}</small></article>
        <article><span>FORMAL BIDS TO ANSWER</span><strong>{(career.incomingTransferOffers ?? []).filter((offer) => offer.status === "Pending" && offer.expiresDate >= today).length}</strong><small>Decisions remain linked to the manager inbox</small></article>
        <article><span>DEADLINE ACTIVITY</span><strong>{deadlineSession?.events.filter((event) => event.status === "Completed").length ?? 0} <i>completed</i></strong><small>{deadlineSession?.events.filter((event) => event.status === "Failed").length ?? 0} failed · {deadlineSession?.events.filter((event) => event.status === "Rumour").length ?? 0} rumours</small></article>
      </div>
      <div className="deadline-day-columns">
        <section className="panel deadline-feed-panel"><div className="deadline-feed-heading"><div><p className="eyebrow">LIVE MARKET WIRE</p><h3>Moves, bids & late developments</h3></div><Radio size={18} /></div>
          <div className="deadline-feed-filters"><label>LEAGUE<select value={deadlineLeague} onChange={(event) => { setDeadlineLeague(event.target.value); setDeadlineClub("All clubs"); }}><option>All leagues</option>{deadlineLeagues.map((id) => <option key={id} value={id}>{leagueLabel(id)}</option>)}</select></label><label>CLUB<select value={deadlineClub} onChange={(event) => setDeadlineClub(event.target.value)}><option>All clubs</option>{deadlineClubs.filter((id) => deadlineLeague === "All leagues" || deadlineSession?.events.some((event) => event.clubId === id && event.leagueId === deadlineLeague)).map((id) => { const item = career.clubs.find((entry) => entry.id === id); return <option key={id} value={id}>{item?.name ?? id}</option>; })}</select></label><span>{deadlineActivity.length} update{deadlineActivity.length === 1 ? "" : "s"}</span></div>
          <div className="deadline-feed-list">{deadlineActivity.length ? deadlineActivity.slice(0, 12).map((event) => {
            const eventPlayer = event.playerId ? career.players.find((player) => player.id === event.playerId) ?? getWorldPlayerDetails(event.playerId) : null;
            const eventClub = event.clubId ? career.clubs.find((item) => item.id === event.clubId) : null;
            const liveOfferId = "offerId" in event && typeof event.offerId === "string" ? event.offerId : null;
            return <article className="deadline-feed-row" key={event.id}><time>{String(Math.floor(event.minute / 60)).padStart(2, "0")}:{String(event.minute % 60).padStart(2, "0")}</time><span className={`deadline-feed-status status-${event.status.toLowerCase()}`}>{event.status}</span><div><strong>{event.headline}</strong><p>{event.body}</p><div className="deadline-feed-links">{eventPlayer && <button type="button" className="text-button" onClick={() => onPlayerProfile(eventPlayer.id)}>{eventPlayer.name}</button>}{eventClub && <button type="button" className="text-button" onClick={() => onClubProfile(eventClub.id)}>{eventClub.name}</button>}{event.fee !== undefined && <b>{MONEY(event.fee)}</b>}</div>{liveOfferId && <div className="deadline-feed-actions"><button type="button" className="button button-secondary button-small" onClick={() => setNegotiatingDeadlineBid(liveOfferId)}>Negotiate</button><button type="button" className="button button-primary button-small" onClick={() => decideDeadlineBid(liveOfferId, "Accept")}>Accept bid</button><button type="button" className="button button-secondary button-small" onClick={() => decideDeadlineBid(liveOfferId, "Reject")}>Reject offer</button></div>}</div></article>;
          }) : <div className="deadline-feed-empty"><Radio size={20} /><strong>{deadlineToday ? "The market is warming up" : "No live deals yet"}</strong><span>{deadlineToday ? "Advance the desk to process competing interest and seeded AI market activity." : "The feed will fill with registered deals, formal bids, agent enquiries and labelled rumours on deadline day."}</span></div>}</div>
        </section>
        <aside className="panel deadline-side-panel"><div className="deadline-feed-heading"><div><p className="eyebrow">YOUR RECRUITMENT FILE</p><h3>Shortlist & representatives</h3></div><Star size={17} /></div><p className="deadline-side-copy">Scouted players are ready to review while representatives make late approaches. Agent enquiries are non-binding until you submit an offer.</p>
          {deadlineShortlist.length ? <div className="deadline-shortlist">{deadlineShortlist.map((player) => <article key={player.id}><PlayerPortrait id={player.id} name={player.name} age={player.age} /><div><button type="button" className="player-profile-link" onClick={() => onPlayerProfile(player.id)}>{player.name}</button><span>{player.position} · {player.age} years · {player.nationality ?? "Nationality on file"}</span></div><button type="button" className="deadline-open-player" onClick={() => onPlayerProfile(player.id)}>Review</button></article>)}</div> : <div className="deadline-shortlist-empty"><Star size={16} />Your area scouting shortlist will appear here.</div>}
          <div className="deadline-registration-note"><Shield size={16} /><span><strong>Registration check</strong> League registration limits apply to the senior list. Review your selections in Season Planner.</span></div>
        </aside>
      </div>
      {notice && <div className="inline-notice"><Check size={15} />{notice}<button onClick={() => setNotice("")}><X size={13} /></button></div>}
    </div>}
    {workspace === "directory" && <section className="panel market-panel world-market-panel">
      <div className="panel-toolbar world-market-toolbar"><div className="market-heading"><div><p className="eyebrow">PLAYER DIRECTORY</p><h2>{filter === "Career clubs" ? "Career clubs" : filter}</h2></div><span>{resultCount.toLocaleString("en-GB")} matching players</span></div><label className="market-quick-interest" title="Not interested includes possible, doubtful and no interest. Interest is an estimate until terms are offered.">Interest <select aria-label="Quick player interest" value={interestFilter} onChange={e=>{setInterestFilter(e.target.value as typeof interestFilter);setPage(0);}}><option>Interested</option><option>Not interested</option><option>Any interest</option><option>Possible</option><option>Doubtful</option><option>No interest</option></select></label></div>
      <details className="transfer-filter-drawer"><summary>Filters &amp; Search</summary><div className="transfer-tool-bar"><details className="transfer-main-filters" open><summary>Player Filters</summary><div className="transfer-column-filters" aria-label="Filter transfer table columns"><label>Player group<select aria-label="Filter player group" value={filter} onChange={e => { setFilter(e.target.value as typeof filter); setPage(0); }}>{(["All players", "First team", "Academy", "Free agent", "Career clubs"] as const).map(group => <option key={group}>{group}</option>)}</select></label>
      <div className="transfer-column-setting"><label><input type="checkbox" checked={statisticsFilter.valueOpportunity === "on"} onChange={e => {setStatisticsFilter(f => ({...f, valueOpportunity: e.target.checked ? "on" : ""})); setPage(0);}}/> Value Opportunities</label><label><input type="checkbox" checked={statisticsFilter.aboveAverage === "on"} onChange={e => {setStatisticsFilter(f => ({...f, aboveAverage: e.target.checked ? "on" : ""})); setPage(0);}}/> Above League Goals per 90</label></div><details className="transfer-saved-searches"><summary>Saved Searches</summary><div className="jobs-filters"><label><input type="checkbox" checked={searchAlerts} onChange={e => setSearchAlerts(e.target.checked)} /> Notify when a scouted player matches</label><label>Search Name<input value={searchName} maxLength={60} onChange={e => setSearchName(e.target.value)} /></label><button className="button button-secondary" disabled={!searchName.trim()} onClick={() => { const filters = { query, ageFilter, exactAge, nationalityFilter, countryFilter, continentFilter, regionFilter, leagueFilter, positionFilter, competentFilter, abilityFilter, potentialFilter, valueFilter, statusFilter, interestFilter, clubNameFilter, sortKey, sortDirection: String(sortDirection), statistics: JSON.stringify(statisticsFilter), alerts: searchAlerts ? "on" : "off" }; setCareer({ ...career, savedPlayerSearches: [...(career.savedPlayerSearches ?? []).filter(s => s.name !== searchName.trim()), { name: searchName.trim(), filters }] }); setSearchName(""); }}>Save Search</button>
      {(career.savedPlayerSearches ?? []).map(saved => <div key={saved.name}><button className="button button-secondary" onClick={() => { const f = saved.filters; try { setStatisticsFilter({...EMPTY_STATISTICS_FILTER, ...JSON.parse(f.statistics || "{}")}); } catch { setStatisticsFilter(EMPTY_STATISTICS_FILTER); } setSearchAlerts(f.alerts === "on"); setQuery(f.query ?? ""); setAgeFilter(f.ageFilter ?? "Any age"); setExactAge(f.exactAge ?? ""); setNationalityFilter(f.nationalityFilter ?? "All nationalities"); setCountryFilter(f.countryFilter ?? "All countries"); setContinentFilter(f.continentFilter ?? "All continents"); setRegionFilter(f.regionFilter ?? "All regions"); setLeagueFilter(f.leagueFilter ?? "All leagues"); setPositionFilter((f.positionFilter ?? "Any") as typeof positionFilter); setCompetentFilter((f.competentFilter ?? "Any") as typeof competentFilter); setAbilityFilter(f.abilityFilter ?? "Any rating"); setPotentialFilter(f.potentialFilter ?? "Any rating");  setValueFilter(f.valueFilter ?? "Any value"); setStatusFilter((f.statusFilter ?? "Any status") as typeof statusFilter); setInterestFilter((f.interestFilter ?? "Any interest") as typeof interestFilter); setClubNameFilter(f.clubNameFilter ?? ""); setSortKey((f.sortKey === "potential" ? "name" : f.sortKey ?? "name") as TransferSortKey); setSortDirection(f.sortDirection === "-1" ? -1 : 1); setPage(0); }}>Load {saved.name}</button><button className="button button-secondary" onClick={() => setCareer({ ...career, savedPlayerSearches: career.savedPlayerSearches?.filter(s => s.name !== saved.name) })}>Remove</button></div>)}</div></details>
        <label>Player interest<select aria-label="Filter by player interest" value={interestFilter} onChange={event => { setInterestFilter(event.target.value as typeof interestFilter); setPage(0); }}><option>Any interest</option>{(["Interested", "Not interested", "Possible", "Doubtful", "No interest"] as const).map(value => <option key={value}>{value}</option>)}</select></label>
        <label>Name<input type="search" aria-label="Filter by player name" placeholder="Any name" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} /></label>
        <label>Age<select aria-label="Filter by age" value={ageFilter} onChange={(event) => { setAgeFilter(event.target.value); setExactAge(""); setPage(0); }}><option>Any age</option><option>Under 18</option><option>18–21</option><option>22–26</option><option>27+</option></select></label>
        <label>Exact Age<input type="number" min={5} max={60} step={1} placeholder="e.g. 23" aria-label="Search for an exact age" value={exactAge} onChange={event => { setExactAge(event.target.value); setAgeFilter("Any age"); setPage(0); }} /></label>
        <label>Club<input type="search" aria-label="Filter by club name" placeholder="Any club" value={clubNameFilter} onChange={(event) => { setClubNameFilter(event.target.value); setPage(0); }} /></label>
        <label>Preferred Position<select aria-label="Filter by preferred position" value={positionFilter} onChange={(event) => { setPositionFilter(event.target.value as DetailedPosition | "Any"); setPage(0); }}><option value="Any">Any position</option>{(["GK","SGK","DL","DC","WCB","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"] as const).map((position) => <option key={position}>{position}</option>)}</select></label>
        <label>Competent Positions<select aria-label="Filter by competent positions" value={competentFilter} onChange={(event) => { setCompetentFilter(event.target.value as DetailedPosition | "Any"); setPage(0); }}><option value="Any">Any secondary position</option>{(["GK","SGK","DL","DC","WCB","DR","CDM","CM","CAM","CAP","LW","LF","RW","RF","ST","DST","Po","F9"] as const).map((position) => <option key={position}>{position}</option>)}</select></label>
        <label>Ability<select aria-label="Filter by scouted current ability" value={abilityFilter} onChange={(event) => { setAbilityFilter(event.target.value); setPage(0); }}><option>Any rating</option>{PLAYER_RATING_BANDS.slice(1).map((band) => <option key={band.label}>{band.label}</option>)}</select></label>
        <label>Potential<select aria-label="Filter by scouted potential" value={potentialFilter} onChange={e => { setPotentialFilter(e.target.value); setPage(0); }}><option>Any rating</option>{PLAYER_RATING_BANDS.slice(1).map(band => <option key={band.label}>{band.label}</option>)}</select></label>
        <label>Transfer Value<select aria-label="Filter by scouted transfer value" value={valueFilter} onChange={(event) => { setValueFilter(event.target.value); setPage(0); }}><option>Any value</option>{TRANSFER_VALUE_BANDS.slice(1).map((band) => <option key={band.label}>{band.label}</option>)}</select></label>
      </div>
      <div className="player-directory-filters" aria-label="Additional recruitment filters"><label>CONTINENT<select value={continentFilter} onChange={e => {setContinentFilter(e.target.value); setCountryFilter("All countries"); setLeagueFilter("All leagues"); setRegionFilter("All regions"); setPage(0);}}><option>All continents</option>{[...new Set(WORLD_COUNTRIES.map(c => c.continent))].sort().map(c => <option key={c}>{c}</option>)}</select></label><label>REGION<select value={regionFilter} onChange={e => {setRegionFilter(e.target.value); setPage(0);}}><option>All regions</option>{[...new Set([...career.clubs,...CLUB_OPTIONS,...WORLD_CLUB_SEEDS].filter(c => (countryFilter === "All countries" || c.country === countryFilter) && (continentFilter === "All continents" || WORLD_COUNTRIES.find(w => w.country === c.country)?.continent === continentFilter)).map(c => c.region))].sort().map(r => <option key={r}>{r}</option>)}</select></label><label>NATIONALITY<select aria-label="Filter player nationality" value={nationalityFilter} onChange={e=>{setNationalityFilter(e.target.value);setPage(0);}}><option>All nationalities</option>{ALPHABETICAL_WORLD_PLAYER_COUNTRIES.map(c=><option key={c}>{c}</option>)}</select></label><label>COUNTRY OF CLUB<select aria-label="Filter players by country" value={countryFilter} onChange={(event) => { setCountryFilter(event.target.value); setRegionFilter("All regions"); setLeagueFilter("All leagues"); setPage(0); }}><option>All countries</option>{ALPHABETICAL_WORLD_PLAYER_COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></label><label>LEAGUE<select aria-label="Filter players by league" value={leagueFilter} onChange={(event) => { setLeagueFilter(event.target.value); setPage(0); }}><option>All leagues</option>{transferLeagueOptions.map((item) => <option key={item.value} value={item.value}>{item.name} · {item.country}</option>)}</select></label><label>TRANSFER STATUS<select aria-label="Filter players by transfer status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value as WorldMarketStatus | "Any status"); setPage(0); }}><option value="Any status">Any status</option>{(["Transfer listed", "Loan listed", "Expiring contract", "Expired contract", "Free agent", "Available"] as WorldMarketStatus[]).map((status) => <option key={status}>{status}</option>)}</select></label><label className="secondary-position-filter"><input type="checkbox" checked={includeSecondaryPositions} onChange={(event) => { setIncludeSecondaryPositions(event.target.checked); setPage(0); }} />Include suitable secondary positions</label></div>
      <details className="transfer-performance-filters"><summary>Performance &amp; Contract Filters</summary>
        <div className="transfer-column-setting">{([["goals","Minimum Season Goals"],["minutes","Minimum Season Minutes"],["maxMinutes","Maximum Season Minutes"],["minAssists","Minimum Assists"],["goalsPer90","Minimum Goals per 90"],["contract","Maximum Contract Years"],["wage","Maximum Weekly Wage"],["minValue","Minimum Value (£)"],["maxValue","Maximum Value (£)"]] as const).map(([key,label]) => <label key={key}>{label}<input type="number" min="0" step={key === "goalsPer90" ? "0.05" : "1"} value={statisticsFilter[key] ?? ""} onChange={e => { setStatisticsFilter(f => ({...f, [key]: e.target.value})); setPage(0); }} /></label>)}
        <button onClick={() => { setStatisticsFilter(EMPTY_STATISTICS_FILTER); setPage(0); }}>Clear Performance Filters</button></div>
      </details>
      </details><details className="transfer-column-settings"><summary>Recruitment Shortlists</summary>
        <div className="transfer-column-setting"><label>New List <input value={listName} maxLength={60} onChange={e => setListName(e.target.value)} /></label>
        <button disabled={!listName.trim()} onClick={() => { const lists = createRecruitmentList(career.recruitmentLists, listName); setCareer({ ...career, recruitmentLists: lists }); const created = lists.find(l => l.name.toLowerCase() === listName.trim().toLowerCase()); if (created) setActiveList(created.id); setListName(""); }}>Create List</button></div>
        <label>View List <select value={activeList} onChange={e => setActiveList(e.target.value)}><option value="">Choose a list</option>{(career.recruitmentLists ?? []).map(l => <option key={l.id} value={l.id}>{l.name} ({l.playerIds.length})</option>)}</select></label>
        {(career.recruitmentLists ?? []).find(l => l.id === activeList)?.playerIds.map(id => <div key={id}><button onClick={() => onPlayerProfile(id, true)}>{(career.players.find(p => p.id === id) ?? getWorldPlayerDetails(id))?.name ?? id}</button><button onClick={() => setCareer({ ...career, recruitmentLists: updateRecruitmentList(career.recruitmentLists, activeList, id, false) })}>Remove</button></div>)}
        {activeList && <button onClick={() => { setCareer({ ...career, recruitmentLists: career.recruitmentLists?.filter(l => l.id !== activeList) }); setActiveList(""); }}>Delete List</button>}
      </details><details className="transfer-column-settings"><summary>Table Layout &amp; Sorting</summary>
        <p>Choose visible columns, adjust widths and move columns. Name and recruitment stay visible.</p>
        {columns.map((column, index) => <div className="transfer-column-setting" key={column.key}>
          <label><input type="checkbox" checked={column.visible} disabled={column.key === "name" || column.key === "actions"} onChange={e => setColumns(columns.map(c => c.key === column.key ? { ...c, visible: e.target.checked } : c))} />{TRANSFER_COLUMNS.find(c => c.key === column.key)?.label}</label>
          <label>Width <input type="range" min="65" max="400" value={column.width} onChange={e => setColumns(columns.map(c => c.key === column.key ? { ...c, width: Number(e.target.value) } : c))} /></label>
          <button disabled={index <= 1 || column.key === "actions"} onClick={() => { const next = [...columns]; [next[index-1],next[index]] = [next[index],next[index-1]]; setColumns(next); }}>Move Left</button>
          <button disabled={index >= columns.length-2 || column.key === "name" || column.key === "actions"} onClick={() => { const next = [...columns]; [next[index+1],next[index]] = [next[index],next[index+1]]; setColumns(next); }}>Move Right</button>
        </div>)}
        <label>Secondary Sort <select value={secondarySort} onChange={e => { setSecondarySort(e.target.value as TransferSortKey | ""); setPage(0); }}><option value="">None</option>{TRANSFER_COLUMNS.filter(c => !["outlook","actions","nationality","league","contract","wage","appearances","goals","assists","minutes","injury"].includes(c.key) && c.key !== sortKey).map(c => <option key={c.key} value={c.key}>{c.label}</option>)}</select></label>
        <button onClick={() => setSecondaryDirection(d => d === 1 ? -1 : 1)}>{secondaryDirection === 1 ? "Ascending" : "Descending"}</button>
        <button onClick={() => setColumns(transferColumns())}>Reset Layout</button>
        <div className="transfer-column-setting"><label>Layout Name <input value={layoutName} maxLength={50} onChange={e => setLayoutName(e.target.value)} /></label>
          <button disabled={!layoutName.trim()} onClick={() => { setCareer({ ...career, savedTransferLayouts: [...(career.savedTransferLayouts ?? []).filter(l => l.name !== layoutName.trim()), { name: layoutName.trim(), columns }] }); setLayoutName(""); }}>Save Layout</button></div>
        {(career.savedTransferLayouts ?? []).map(layout => <div className="transfer-column-setting" key={layout.name}><button onClick={() => setColumns(layout.columns)}>Load {layout.name}</button><button onClick={() => setCareer({ ...career, savedTransferLayouts: career.savedTransferLayouts?.filter(l => l.name !== layout.name) })}>Remove</button></div>)}
      </details></div></details>{hasScoutedRatingFilter && <p className="transfer-value-filter-note">Established senior players and scouted players can be filtered by ability. Transfer-value filters require a scouting report.</p>}
      {notice && <div className="inline-notice"><Check size={15} />{notice}<button onClick={() => setNotice("")}><X size={13} /></button></div>}

      <RecruitmentCompare career={career} ids={comparisonIds} remove={toggleComparison} open={id => onPlayerProfile(id, true)} />
      {previewPlayerId && (() => { const p = career.players.find(item => item.id === previewPlayerId) ?? getWorldPlayerDetails(previewPlayerId); const r = getScoutingReport(career, previewPlayerId); return p && <section className="panel card-pad" aria-label="Player preview"><h3>{p.name}</h3><p>Age {p.age} · {p.position} · {r ? `Ability ${r.currentAbility}` : "Ability unverified"}</p><p>{developmentOpinion(r?.potential, r?.confidence ?? 0)}</p><button onClick={() => onPlayerProfile(p.id, true)}>Full Profile</button> <button onClick={() => setPreviewPlayerId(null)}>Close Preview</button></section>; })()}
      {playerMenu && <div role="menu" className="transfer-column-settings" style={{position:"fixed", left:Math.max(8, Math.min(playerMenu.x, window.innerWidth-200)), top:Math.max(8, Math.min(playerMenu.y, window.innerHeight-160)), zIndex:50}}>
        <button role="menuitem" onClick={() => { setPreviewPlayerId(playerMenu.id); setPlayerMenu(null); }}>Preview Player</button>
        <button role="menuitem" onClick={() => { onPlayerProfile(playerMenu.id, true); setPlayerMenu(null); }}>Full Profile</button>
        <button role="menuitem" onClick={() => { commissionReport(playerMenu.id); setPlayerMenu(null); }}>Scout Player</button>
        <button role="menuitem" onClick={() => setPlayerMenu(null)}>Close</button></div>}

      <p className="transfer-table-scroll-note">Select a heading to sort. Scroll sideways on smaller screens.</p>
      <div className="transfer-table-scroll transfer-table-custom"><table className="transfer-table" aria-label="Worldwide player transfer table" style={{width: columns.filter(c => c.visible).reduce((n,c) => n+c.width,0), tableLayout:"fixed"}}>
      <colgroup>{columns.filter(c => c.visible).map(c => <col key={c.key} style={{width:c.width}} />)}</colgroup>
      <thead><tr>{columns.filter(c => c.visible).map(c => { const meta = TRANSFER_COLUMNS.find(m => m.key === c.key)!; const sortable = !["outlook","actions","nationality","league","contract","wage","appearances","goals","assists","minutes","injury"].includes(c.key); return <th scope="col" key={c.key} aria-sort={sortable && sortKey === c.key ? sortDirection === 1 ? "ascending" : "descending" : undefined}>{sortable ? <button type="button" onClick={() => sortTransferColumn(c.key as TransferSortKey)}>{meta.label} {sortKey === c.key ? sortDirection === 1 ? "↑" : "↓" : "↕"}</button> : meta.label}</th>; })}</tr></thead><tbody className="transfer-table-body">{sortedListings.map((listing) => {
        const detailedPositions = getPlayerDetailedPositions(listing);
        const selectedPositionFit = positionFilter === "Any" ? 0 : listing.detailedPositionProficiency?.[positionFilter] ?? detailedPositions.find(({ position }) => position === positionFilter)?.proficiency ?? 0;
        const report = getScoutingReport(career, listing.id);
        const assignment = getScoutingAssignment(career, listing.id);
        const trial = getPlayerTrial(career, listing.id);
        const trialDays = trial ? getPlayerTrialDaysRemaining(career, trial) : 0;
        const scoutingDays = getScoutingDaysRemaining(career, listing.id);
        const inClub = career.players.some((player) => player.id === listing.id && player.clubId === club.id && player.contractYears > 0);
        const scoutingCost = getScoutingCost(career, listing.id);
        const registrationFee = 8_000 + listing.age * 3_500 + club.academyLevel * 4_000;
        const availablePlayer = career.players.find((player) => player.id === listing.id);
        const isFree = listing.group === "Free agent" || listing.marketStatus === "Expired contract" || (availablePlayer !== undefined && availablePlayer.contractYears <= 0);
        const interestPlayer = availablePlayer ?? getWorldPlayerDetails(listing.id);
        const interest = interestPlayer ? interestForPlayer({...interestPlayer, clubReputation:listing.clubReputation, leagueName:listing.leagueName, marketStatus:listing.marketStatus}) : "Possible";
        const canTrial = listing.age >= 16 && listing.age <= 36 || isFree && listing.age >= 5 && listing.age <= 20;
        const knowledgePlayer = availablePlayer ?? getWorldPlayerDetails(listing.id) ?? listing;
        const known = Boolean(report) || managerKnowsPlayer(career, knowledgePlayer);
        const knownOverall = report?.currentAbility ?? (known ? availablePlayer?.overall ?? getWorldPlayerDetails(listing.id)?.overall : undefined);
        const value = report?.marketValue ?? 0;
        const { low: estimateLow, high: estimateHigh } = directoryFeeRange(availablePlayer?.value ?? getWorldPlayerDetails(listing.id)?.value ?? 0);
        const estimatedFee = `Est. ${formatPlayerValue(estimateLow)}–${formatPlayerValue(estimateHigh)}`;
        const alreadyLoaned = (career.playerLoans ?? []).some((loan) => loan.playerId === listing.id && loan.status === "Active");
        const canLoan = Boolean(listing.clubId && listing.age >= 16 && !alreadyLoaned);
        const clubReputation = listing.clubReputation ?? career.clubs.find((item) => item.id === listing.clubId)?.reputation ?? 36;
        const playerReputation = reportByPlayerId.has(listing.id) || hasInitialPlayerKnowledge(managedCountry, listing)
          ? Math.round((reportByPlayerId.get(listing.id)?.currentAbility ?? availablePlayer?.overall ?? getWorldPlayerDetails(listing.id)?.overall ?? 45) * 0.72 + clubReputation * 0.28) : null;
        const cells: Record<TransferColumnKey, ReactNode> = {
          name: <td className="transfer-table-cell transfer-table-name" data-label="Name"><button className="player-profile-link" onClick={() => onPlayerProfile(listing.id, !known)}>{listing.name}</button><small>{listing.nationality} · {listing.group}</small><span className={`database-market-status status-${listing.marketStatus.toLowerCase().replaceAll(" ", "-")}`}>{listing.marketStatus}</span></td>,
          age: <td className="transfer-table-cell" data-label="Age"><strong>{listing.age}</strong><small>years</small></td>,
          club: <td className="transfer-table-cell transfer-table-club" data-label="Club">{!isFree && listing.clubId ? <button type="button" className="text-button" onClick={() => onClubProfile(listing.clubId!)}>{getReadableClubLabel(career, listing.clubId, listing.clubName)}</button> : <strong>Free agent</strong>}<small>{listing.country}</small></td>,
          clubReputation: <td className="transfer-table-cell" data-label="Club reputation"><strong>{clubReputation}</strong><small>club standing</small></td>,
          position: <td className="transfer-table-cell transfer-table-position" data-label="Pos"><strong>{detailedPositions[0]?.position || listing.position}</strong>{includeSecondaryPositions && positionFilter !== "Any" && detailedPositions[0]?.position !== positionFilter && <small>{positionFilter} · {selectedPositionFit}% fit</small>}</td>,
          ability: <td className="transfer-table-cell" data-label="Ability">{knownOverall !== undefined ? <><strong>{knownOverall}</strong><small>{report ? "Scouted rating" : "Initial knowledge"}</small></> : <span className="transfer-unscouted">{assignment ? `Scouting · ${scoutingDays}d` : "Unknown"}</span>}</td>,
          outlook: <td className="transfer-table-cell" data-label="Development Outlook">{report ? <><strong>{developmentOpinion(report.potential, report.confidence ?? 0)}</strong><small>{scoutingReportAge(report.availableDate, getCalendarDate(career)).label}</small></> : <span className="transfer-unscouted">Scout to reveal</span>}</td>,
          nationality: <td data-label="Nationality">{listing.nationality}</td>,
          league: <td data-label="League">{listing.leagueName}</td>,
          contract: <td data-label="Contract">{isFree ? "Free agent" : listing.marketStatus === "Expiring contract" ? "Expiring" : known ? ((availablePlayer ?? getWorldPlayerDetails(listing.id))?.contractYears ?? "—") + " yrs" : "Unknown"}</td>,
          wage: <td data-label="Weekly Wage">{report?.estimatedWeeklyWage !== undefined ? MONEY(report.estimatedWeeklyWage) : known && availablePlayer ? MONEY(availablePlayer.wage) : "Unknown"}</td>,
          appearances: <td data-label="Appearances">{known ? (availablePlayer ?? getWorldPlayerDetails(listing.id))?.seasonStats?.appearances ?? "—" : "Unknown"}</td>,
          goals: <td data-label="Goals">{known ? (availablePlayer ?? getWorldPlayerDetails(listing.id))?.seasonStats?.goals ?? "—" : "Unknown"}</td>,
          assists: <td data-label="Assists">{known ? (availablePlayer ?? getWorldPlayerDetails(listing.id))?.seasonStats?.assists ?? "—" : "Unknown"}</td>,
          minutes: <td data-label="Minutes">{known ? (availablePlayer ?? getWorldPlayerDetails(listing.id))?.seasonStats?.minutes ?? "—" : "Unknown"}</td>,
          injury: <td data-label="Injury Outlook">{report?.injuryConcerns ?? (known && availablePlayer ? availablePlayer.injury ? "Currently injured" : "No current injury" : "Unknown")}</td>,
          reputation: <td className="transfer-table-cell" data-label="Player reputation">{playerReputation === null ? <span className="transfer-unscouted">Unknown</span> : <><strong>{playerReputation}</strong><small>world standing</small></>}<span className="recruitment-interest-tag">{interest}</span></td>,
          value: <td className="transfer-table-cell transfer-table-value" data-label="Transfer Value"><strong>{isFree ? "No fee" : report ? formatPlayerValue(report.marketValue) : estimatedFee}</strong><small>{report ? "Scouted estimate" : "Indicative range"}</small></td>,
          competent: <td className="transfer-table-cell" data-label="Also">{detailedPositions.slice(1).map(({ position }) => position).join(" / ") || "—"}</td>,
          actions: <td className="database-player-action transfer-table-actions" data-label="Recruitment"><div className="transfer-action-stack"><label className="transfer-compare-control"><input type="checkbox" aria-label={`Compare ${listing.name}`} checked={comparisonIds.includes(listing.id)} disabled={comparisonIds.length >= 4 && !comparisonIds.includes(listing.id)} onChange={() => toggleComparison(listing.id)} /> Compare</label>
            {(career.recruitmentLists ?? []).length > 0 && <select aria-label={"Add " + listing.name + " to shortlist"} value="" onChange={e => { if (e.target.value) setCareer({ ...career, recruitmentLists: updateRecruitmentList(career.recruitmentLists, e.target.value, listing.id, true) }); }}><option value="">Add to list</option>{(career.recruitmentLists ?? []).filter(l => !l.playerIds.includes(listing.id)).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>}
            {!inClub && !alreadyLoaned && listing.age >= 16 && <select aria-label={`Recruitment actions for ${listing.name}`} defaultValue="" onChange={event => {
              const action=event.target.value; event.target.value="";
              if(action==="bid") makeOffer(listing.id);
              if(action==="contract") makeOffer(listing.id, "pre-contract");
              if(action==="loan") { const player = getTransferPlayer(career, listing.id); if (!player) { setAgentDialog({ name: "Loan request", text: "This player is unavailable." }); } else { if (!career.players.some(item => item.id === player.id)) setCareer({ ...career, players: [...career.players, player] }); setLoanPlayerId(listing.id); } }
              if(action==="scout") commissionReport(listing.id);
              if(action==="trial") invitePlayerToTrial(listing.id);
              if(action==="agent") askAgent(listing.id);
            }}><option value="">Actions ▾</option>{!isFree && listing.marketStatus !== "Expired contract" && <option value="bid">Transfer bid</option>}{listing.clubId && listing.marketStatus !== "Expired contract" && <option value="loan">Loan offer</option>}<option value="scout" disabled={Boolean(assignment)}>Scout</option><option value="trial" disabled={!canTrial}>Offer trial</option><option value="agent">Speak to agent</option>{(isFree || (availablePlayer?.contractYears ?? (listing.marketStatus === "Expired contract" ? 0 : 2)) <= 1 || listing.marketStatus === "Expiring contract") && <option value="contract">Offer contract</option>}</select>}
            {inClub && <span className="signed-player-label">YOUR SQUAD</span>}
            {!inClub && alreadyLoaned && <span className="signed-player-label">ON LOAN</span>}
            {!inClub && !alreadyLoaned && trial?.status === "In progress" && <button className="button button-small button-secondary" disabled>Trial · {trialDays}d</button>}
            {!inClub && !alreadyLoaned && listing.age < 16 && report && <YouthGuardianAction career={career} playerId={listing.id} setCareer={setCareer} />}{!inClub && !alreadyLoaned && listing.age < 16 && report && <button className="button button-small button-secondary" onClick={() => signAcademyPlayer(listing.id)} disabled={!getYouthRegistrationEligibility(career, listing.id).eligible}>Invite to academy · {MONEY(registrationFee)}</button>}
          </div>
          </td>
        };
        return <tr className="transfer-table-row" key={listing.id} onContextMenu={event => { event.preventDefault(); setPlayerMenu({ id: listing.id, x: event.clientX, y: event.clientY }); }}>{columns.filter(c => c.visible).map(c => <Fragment key={c.key}>{cells[c.key]}</Fragment>)}
        </tr>;
      })}</tbody></table>{!listings.length && <div className="database-empty"><Search size={20} /><strong>No players match that search</strong><span>Try a name, position, club or country.</span></div>}</div>
      {interestNotice && <div className="recruitment-interest-notice" role="status">{interestNotice}<button type="button" onClick={() => setInterestNotice("")}>Dismiss</button></div>}<div className="database-pagination"><span>Showing {Math.min(loadedPlayerCount, resultCount).toLocaleString("en-GB")} of {resultCount.toLocaleString("en-GB")} players · scroll the list to compare names, clubs, ability and market value</span><div>{hasMore && <button className="button button-secondary button-small" onClick={() => setPage((current) => current + 1)}>Load 80 more players</button>}</div></div>
      <div className="table-footer"><span>A scouting report is saved to your manager file and the club file that commissioned it.</span><span>Reports found · {knownReports}</span></div>
    </section>}
    </div>
    </div>
    {agentDialog && <div className="contract-modal-backdrop" onClick={() => setAgentDialog(null)}><section role="dialog" aria-modal="true" aria-label="Agent response" className="contract-modal" onClick={event => event.stopPropagation()}><p className="eyebrow">AGENT RESPONSE</p><h2>{agentDialog.name}</h2><p>{agentDialog.text}</p><button type="button" className="button button-primary" onClick={() => setAgentDialog(null)}>Close</button></section></div>}
    {negotiatingDeadlineBid && <IncomingTransferNegotiation career={career} offerId={negotiatingDeadlineBid} setCareer={setCareer} onClose={() => setNegotiatingDeadlineBid(null)} />}
    {transferPlayerId && <TransferNegotiation key={transferPlayerId + transferMode} initialMode={transferMode} career={career} playerId={transferPlayerId} initialFee={activeNegotiationPlayer?.clubId === null || transferMode === "pre-contract" || !activeNegotiationScouted ? 0 : Number(offers[transferPlayerId] ?? activeNegotiationReport?.marketValue ?? 0)} scouted={activeNegotiationScouted} knownOverall={activeNegotiationKnown ? activeNegotiationPlayer?.overall : undefined} setCareer={setCareer} onClose={() => setTransferPlayerId(null)} onAccepted={(message) => { setTransferPlayerId(null); setNotice(message); }} />}
    {loanPlayerId && <PlayerLoanNegotiation career={career} playerId={loanPlayerId} direction="receive" setCareer={setCareer} onClose={() => setLoanPlayerId(null)} onAccepted={(message) => { setLoanPlayerId(null); setNotice(message); }} />}
  </>;
}

function Academy({ career, setCareer, onPlayerProfile, setView }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (playerId: string) => void; setView: (view: View) => void }) {
  const club = getClub(career);
  const youth = getAcademyPlayers(career);
  const candidates = getYouthCandidates(career);
  const localPathwayEffects = getLocalFootballPathwayEffects(club, career.season);
  const expectedIntake = 8 + club.academyLevel + (club.stadium.academyCampusLevel ?? 0) + (club.stadium.youthStadiumLevel ?? 0) + localPathwayEffects.intakePlayers;
  const [notice, setNotice] = useState("");
  const [workspace, setWorkspace] = useState<"pathway" | "roster" | "recruitment">("pathway");
  const [stageFilter, setStageFilter] = useState<"All" | SquadLevel>("All");
  const pathway: { level: SquadLevel; age: string; name: string; phase: string; description: string }[] = [
    { level: "Foundation", age: "5–8", name: "Foundation", phase: "FOUNDATION PHASE", description: "Movement, confidence and first touches" },
    { level: "Academy", age: "9–11", name: "Academy", phase: "FOUNDATION PHASE", description: "Ball mastery and love of the game" },
    { level: "U16", age: "12–15", name: "Under 16s", phase: "YOUTH DEVELOPMENT", description: "Technical skills and game understanding" },
    { level: "U18", age: "16–17", name: "Under 18s", phase: "PROFESSIONAL DEVELOPMENT", description: "Scholarship years and senior training" },
    { level: "Reserves", age: "18–20", name: "Reserves", phase: "PROFESSIONAL DEVELOPMENT", description: "Reserve football, loans and first-team bridge" },
  ];
  const stages = [...pathway, { level: "First team" as const, age: "18+", name: "First team", phase: "SENIOR FOOTBALL", description: "Earn a place in the senior squad" }];
  const seniorCount = career.players.filter((player) => player.clubId === career.clubId && (player.age >= 21 || player.squadLevel === "First team")).length;
  const counts = stages.map((stage) => ({ ...stage, count: stage.level === "First team" ? seniorCount : youth.filter((player) => player.squadLevel === stage.level).length }));
  const seniorPlayers = career.players.filter((player) => player.clubId === career.clubId && (player.age >= 21 || player.squadLevel === "First team"));
  const visiblePlayers = stageFilter === "All" ? [...youth, ...seniorPlayers] : stageFilter === "First team" ? seniorPlayers : youth.filter((player) => player.squadLevel === stageFilter);
  const signProspect = (player: Player) => {
    const result = signYouthPlayer(career, player.id);
    if (result === career) setNotice(getYouthRegistrationEligibility(career, player.id).reason);
    else { setCareer(result); setNotice(`${player.name} signs a youth registration and joins ${club.name}.`); }
  };
  const scoutProspect = (player: Player) => {
    const result = scoutPlayer(career, player.id);
    if (result === career) setNotice(`The club needs ${MONEY(getScoutingCost(career, player.id))} available to complete the report.`);
    else { setCareer(result); setNotice(`${player.name} enters a scouting assessment. Ratings unlock when the report is filed.`); }
  };
  const trialProspect = (player: Player) => {
    const result = startPlayerTrial(career, player.id);
    if (result === career) setNotice(`${player.name} is unavailable for a trial, or the club cannot cover its costs.`);
    else { setCareer(result); setNotice(`${player.name} begins a timed trial. The staff report will provide an ability assessment and development outlook.`); }
  };
  const investInLocalPathway = (id: (typeof LOCAL_FOOTBALL_PROGRAMMES)[number]["id"]) => {
    const fee = getLocalFootballProgrammeInvestmentCost(club, id, career.season);
    const next = developLocalFootballProgramme(career, id);
    if (next === career) setNotice(club.balance < fee ? `The club needs ${MONEY(fee)} available for the build and first year of delivery.` : "This pathway is already at its highest level.");
    else {
      const programme = LOCAL_FOOTBALL_PROGRAMMES.find((entry) => entry.id === id)!;
      setCareer(next);
      setNotice(`${programme.shortName} is now level ${getLocalFootballProgrammeLevel(getClub(next), id)}. The first year of community delivery is funded.`);
    }
  };
  const restartLocalPathways = () => {
    const next = fundLocalFootballPathways(career);
    if (next === career) setNotice(`Keep ${MONEY(localPathwayEffects.annualCost)} available to fund this season's community delivery.`);
    else { setCareer(next); setNotice("Local coaching and recruitment pathways are funded for the rest of this season."); }
  };
  const trainingFor = (player: Player) => {
    const standard = player.squadLevel === "Foundation" || player.squadLevel === "Academy"
      ? ["Fundamentals", "Technical", "Tactical", "Rest"]
      : ["Technical", "Tactical", "Physical", player.position === "GK" ? "Goalkeeping" : "Finishing", "Balanced", "Rest"];
    const positional = player.age >= 14 ? getPlayerTrainingOptions(player).filter((option) => option.startsWith("Position: ")) : [];
    return [...new Set([...standard, ...positional])];
  };
  const stageLabel = (player: Player) => stages.find((stage) => stage.level === player.squadLevel)?.name ?? player.squadLevel ?? "Academy";
  const eligibleForPromotion = (player: Player) => (player.squadLevel === "U18" && player.age >= 16) || (player.squadLevel === "Reserves" && player.age >= 18);
  const promotionLabel = (player: Player) => player.squadLevel === "U18" ? "Promote to reserves" : "Promote to first team";
  const renderPlayerCard = (player: Player) => player.age < 16 ? <YouthDevelopmentCard player={player} onPlayer={onPlayerProfile} /> : <article className="youth-player-card" key={player.id}><div className="youth-player-top"><PlayerPortrait id={player.id} name={player.name} age={player.age} /><div className="youth-name"><button className="player-profile-link" onClick={() => onPlayerProfile(player.id)}>{player.name}</button><small>{player.nationality ?? "English"} · Age {player.age} · {stageLabel(player)}</small></div><span className="ovr-badge">{player.overall}</span></div><div className="youth-overall-progress"><span>Current ability · {player.overall} · Development progress</span><strong>{player.overall >= player.potential || player.age >= 29 ? "At ceiling" : `${Math.round(player.overallProgress ?? 0)}%`}</strong><div className="tiny-progress" role="progressbar" aria-label={`${player.name} progress to the next ability point`} aria-valuenow={player.overall >= player.potential || player.age >= 29 ? 100 : Math.round(player.overallProgress ?? 0)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${player.overall >= player.potential || player.age >= 29 ? 100 : Math.round(player.overallProgress ?? 0)}%` }} /></div><span>{player.overall >= player.potential || player.age >= 29 ? "Current development ceiling" : `Progress ${player.overall} → ${player.overall + 1}`}</span></div><div className="youth-actions"><label>Individual programme<select className="compact-select" value={player.trainingFocus} onChange={(event) => setCareer(setYouthTraining(career, player.id, event.target.value))}>{trainingFor(player).map((option) => <option key={option}>{option}</option>)}</select></label>{eligibleForPromotion(player) ? <button className="button button-secondary button-small" onClick={() => { const next = promoteYouth(career, player.id); setCareer(next); setNotice(next === career ? "This player is not eligible for the next pathway step yet." : `${player.name} advances to the next squad group.`); }}>{promotionLabel(player)}</button> : player.squadLevel === "First team" ? <span className="academy-contract">Senior squad member</span> : <span className="academy-contract">{player.age >= 16 ? "Scholarship agreement" : "Youth development registration"}</span>}</div><div className="academy-player-foot"><span>{player.age < 13 ? "FOUNDATION TRAINING" : player.age < 16 ? "YOUTH DEVELOPMENT" : player.age < 18 ? "SCHOLARSHIP PHASE" : "PROFESSIONAL DEVELOPMENT"}</span><span>RAPPORT {player.managerRapport ?? 55}</span></div></article>;
  return <><SectionHeading kicker="THE PLAYER PATHWAY" title="Youth academy" detail="A club-built route from first football to first-team minutes, with individual development at every step." action={<span className="clubhouse-city"><GraduationCap size={16} /> ACADEMY LEVEL {club.academyLevel}</span>} />
    <div className="academy-workspace">
      <nav className="academy-workspace-tabs" aria-label="Academy workspaces">{([["pathway", "Pathway & facilities"], ["roster", "Registered players"], ["recruitment", "Recruitment"]] as const).map(([id, label]) => <button type="button" key={id} className={workspace === id ? "active" : ""} aria-pressed={workspace === id} onClick={() => setWorkspace(id)}>{label}</button>)}</nav>
      <div className={`academy-workspace-panel academy-workspace-${workspace}`}>
      {notice && <div className="inline-notice academy-workspace-notice" role="status"><Check size={15} />{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={13} /></button></div>}
      {workspace === "pathway" && <>
    <section className="academy-pathway-hero"><div className="academy-pathway-heading"><div><p className="eyebrow">ONE PATH THROUGH THE CLUB</p><h2>Build a player, season by season</h2></div><span>{youth.length} registered prospects</span></div><div className="academy-stage-track">{counts.map((stage, index) => <article className={`academy-stage-card stage-${stage.level.toLowerCase().replaceAll(" ", "-")}`} key={stage.level}><div className="academy-stage-top"><span>{String(index + 1).padStart(2, "0")}</span><strong>{stage.count}</strong></div><small>{stage.phase}</small><h3>{stage.name}</h3><p>{stage.description}</p><div className="stage-age-line"><span>AGES {stage.age}</span><i /></div></article>)}</div><p className="academy-phase-note">Academy ages follow the club’s development phases: foundation learning, youth development and professional development. An early registration is not a senior contract.</p></section>
    <section className="panel local-pathway-panel"><div className="local-pathway-heading"><div><p className="eyebrow">ACADEMY PATHWAYS</p><h2>Grow local talent</h2><p>Invest in four routes that strengthen recruitment, intake and early development.</p></div><div className="local-pathway-status"><span className={localPathwayEffects.active ? "pathway-funded" : "pathway-paused"}>{localPathwayEffects.active ? "PROGRAMMES FUNDED" : localPathwayEffects.annualCost ? "FUNDING NEEDED" : "READY TO BUILD"}</span><strong>{expectedIntake} players</strong><small>expected next intake</small></div></div><div className="local-pathway-grid">{LOCAL_FOOTBALL_PROGRAMMES.map((programme, index) => { const level = getLocalFootballProgrammeLevel(club, programme.id); const fee = getLocalFootballProgrammeInvestmentCost(club, programme.id, career.season); const canUpgrade = level < 10; const impactLevel = Math.max(level, 1); const intake = programme.intakePerLevel * impactLevel; const potential = programme.potentialPerLevel * impactLevel; return <article className={`local-pathway-card pathway-card-${index + 1}`} key={programme.id}><div className="local-pathway-card-top"><span className="pathway-index">0{index + 1}</span><span className={level ? "pathway-active-tag" : "pathway-idle-tag"}>{level ? `LEVEL ${level} / 10` : "NOT ESTABLISHED"}</span></div><h3>{programme.name}</h3><details className="pathway-description"><summary>What it funds</summary><p>{programme.description}</p></details><div className="pathway-level-meter" aria-label={`${level} of 10 levels complete`}>{Array.from({ length: 10 }, (_, index) => index + 1).map((step) => <i className={step <= level ? "filled" : ""} key={step} />)}</div><div className="pathway-impact"><span>{level ? "CURRENT ACADEMY EFFECT" : "EFFECT PER LEVEL"}</span><strong>{intake > 0 ? `+${intake} intake place${intake === 1 ? "" : "s"}` : `+${potential.toFixed(1)} potential`}</strong><small>{programme.earlyGrowthPerLevel ? `+${Math.round(programme.earlyGrowthPerLevel * impactLevel * 100)}% early development` : `${potential.toFixed(1)} average intake potential`}</small></div><div className="pathway-investment"><span>{canUpgrade ? level ? "NEXT EXPANSION" : "ESTABLISH & FUND YEAR 1" : "ANNUAL DELIVERY"}</span><strong>{MONEY(canUpgrade ? fee : level * programme.annualCost)}</strong></div><button type="button" className="button button-secondary button-wide" disabled={!canUpgrade || club.balance < fee} onClick={() => investInLocalPathway(programme.id)}>{canUpgrade ? level ? "Expand local network" : "Establish pathway" : "Maximum reach established"}</button></article>; })}</div><div className="local-pathway-footer"><div><strong>Annual delivery budget</strong><span>{localPathwayEffects.annualCost ? `${MONEY(localPathwayEffects.annualCost)} · charged each new season` : "No recurring community costs yet"}</span>{localPathwayEffects.annualCost > 0 && !localPathwayEffects.active && <button type="button" className="button button-secondary button-small" disabled={club.balance < localPathwayEffects.annualCost} onClick={restartLocalPathways}>Fund delivery · {MONEY(localPathwayEffects.annualCost)}</button>}</div><p>{localPathwayEffects.active ? "This season’s programmes are funded. Delivery develops early training and strengthens the quality and size of the next annual intake." : localPathwayEffects.annualCost ? "Pathway benefits are paused until the yearly delivery budget is funded. Use the funding action to restart delivery this season, or keep enough cash for the automatic new-season charge." : "Each upgrade includes first-year coaching and community delivery. Future annual costs are shown here and funded automatically at season rollover."}</p></div></section>
      </>}
      {workspace === "roster" && <section className="panel academy-roster academy-roster-full"><div className="card-heading"><div><p className="eyebrow">REGISTERED PLAYERS</p><h2>{stageFilter === "All" ? `${visiblePlayers.length} across the full pathway` : `${visiblePlayers.length} in ${stages.find((stage) => stage.level === stageFilter)?.name ?? "this group"}`}</h2></div><GraduationCap size={18} /></div><div className="academy-stage-filters">{(["All", ...stages.map((stage) => stage.level)] as ("All" | SquadLevel)[]).map((level) => <button key={level} className={stageFilter === level ? "selected" : ""} onClick={() => setStageFilter(level)}>{level === "All" ? "All ages" : stages.find((stage) => stage.level === level)?.name}</button>)}</div>
      {stageFilter === "All" ? <AcademyAgeGroups players={[...youth, ...seniorPlayers]} onPlayer={onPlayerProfile} renderPlayer={renderPlayerCard} /> : visiblePlayers.length ? <div className="youth-player-list academy-filtered-list">{visiblePlayers.map(renderPlayerCard)}</div> : <div className="academy-empty"><GraduationCap size={22} /><strong>No players in this age band yet</strong><span>Scouting and future intakes will add prospects to the pathway.</span></div>}
      <div className="table-footer"><span>Training carries on each matchday.</span><span>Age, potential, development plan and squad level shape a player’s progress.</span></div>
      </section>}
      {workspace === "recruitment" && <aside className="panel academy-investment academy-investment-full"><div className="card-heading"><div><p className="eyebrow">RECRUITMENT & FACILITIES</p><h2>Find the next prospect</h2></div><Search size={18} /></div><div className="academy-highlight"><strong>{candidates.length} unattached prospects</strong><p>Scout a prospect before their ability and potential are revealed. A young player begins on development registration; scholarship terms arrive at 16.</p></div>{candidates.length ? <div className="academy-candidate-list">{candidates.slice(0, 10).map((player) => { const fee = 8_000 + player.age * 3_500 + club.academyLevel * 4_000; const report = getScoutingReport(career, player.id); const assignment = getScoutingAssignment(career, player.id); const trial = getPlayerTrial(career, player.id); const days = getScoutingDaysRemaining(career, player.id); const trialDays = trial ? getPlayerTrialDaysRemaining(career, trial) : 0; const reportCost = getScoutingCost(career, player.id); return <article className="academy-candidate" key={player.id}><PlayerPortrait id={player.id} name={player.name} age={player.age} /><div><button className="player-profile-link" onClick={() => onPlayerProfile(player.id)}>{player.name}</button><small>{player.nationality ?? "English"} · Age {player.age} · {stageLabel(player)}</small><span>{report ? <>{developmentOpinion(report.potential, report.confidence ?? 0)} · OVR {report.currentAbility}</> : assignment ? `Report due ${pageDate(assignment.availableDate)} · ${days} days remaining` : "Ability and potential unknown"}</span></div>{report && player.age < 16 && <YouthGuardianAction career={career} playerId={player.id} setCareer={setCareer} />}{report ? <button className="button button-secondary button-small" onClick={() => signProspect(player)} disabled={!getYouthRegistrationEligibility(career, player.id).eligible}>{MONEY(fee)} · Sign</button> : trial?.status === "In progress" ? <button className="button button-secondary button-small" disabled>Trial · {trialDays}d</button> : assignment ? <button className="button button-secondary button-small" disabled>Assessing · {days}d</button> : <div className="academy-trial-actions"><button className="button button-primary button-small" onClick={() => trialProspect(player)} disabled={club.balance < (player.age < 18 ? 750 : 2_000)}>Trial</button><button className="button button-secondary button-small" onClick={() => scoutProspect(player)} disabled={club.balance < reportCost}>Scout · {MONEY(reportCost)}</button></div>}</article>; })}</div> : <div className="academy-empty academy-candidate-empty"><Check size={19} /><strong>Scout pool clear</strong><span>New youth prospects arrive each season.</span></div>}<div className="academy-invest-divider"><p className="eyebrow">ACADEMY STANDARD</p><div className="academy-invest-stat"><span>Baseline annual intake</span><strong>{expectedIntake} players</strong><small>Academy level {club.academyLevel}/20 and funded pathways · up to 4 extra five-year-olds replace retirees</small></div><button type="button" className="button button-secondary button-wide" onClick={() => setView("stadium")}><Building2 size={15} /> Manage academy investment in Club Facilities</button></div><p className="muted academy-footnote">Facility investment is managed in one place. Individual plans, age and match experience shape development.</p></aside>}
      </div>
    </div>
  </>;
}
function Commercial({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const club = getClub(career);
  const [notice, setNotice] = useState("");
  const offers = club.sponsorOffers ?? [];
  const contracts = club.sponsorContracts ?? [];
  const activeContracts = contracts.filter((contract) => contract.yearsRemaining > 0);
  const slots: SponsorSlot[] = ["shirt", "stadium", "boards", "training", "academy"];
  const negotiate = () => {
    const next = sponsorProposal(career);
    const count = getClub(next).sponsorOffers?.length ?? 0;
    setCareer(next);
    setNotice(count ? `${count} fictional partner offer${count === 1 ? "" : "s"} ready for your uncontracted club assets.` : "Every commercial asset already has an active partner.");
  };
  const accept = (offerId: string, company: string, slot: SponsorSlot) => { setCareer(acceptSponsor(career, offerId)); setNotice(`${company} now sponsors the ${slot} deal.`); };
  const slotLabel = (slot: SponsorSlot) => ({ shirt: "Shirt front", stadium: "Stadium naming", boards: "Perimeter boards", training: "Training ground", academy: "Academy" })[slot];
  return <><SectionHeading kicker="PARTNERS & REVENUE" title="Commercial" detail="Negotiate multi-year sponsorships across the shirt, stadium, boards and development sites." action={<button className="button button-primary" onClick={negotiate}><Handshake size={15} /> Request partner offers</button>} />
    {notice && <div className="inline-notice commercial-notice"><Check size={15} />{notice}<button aria-label="Dismiss message" onClick={() => setNotice("")}><X size={13} /></button></div>}
    <div className="commercial-summary"><Metric icon={Banknote} label="Current commercial contracts" value={`${activeContracts.length} / ${slots.length}`} foot="Club assets with signed deals" accent /><Metric icon={Megaphone} label="Contracted annual revenue" value={MONEY(activeContracts.reduce((sum, contract) => sum + contract.annual, 0) || (!activeContracts.length ? club.sponsorAnnual : 0))} foot="Before matchday income" /><Metric icon={Clock3} label="Next expiry" value={activeContracts.length ? `${Math.min(...activeContracts.map((contract) => contract.yearsRemaining))} yr${Math.min(...activeContracts.map((contract) => contract.yearsRemaining)) === 1 ? "" : "s"}` : "No active deals"} foot="Terms roll forward each season" /></div>
    <section className="panel commercial-assets-panel"><div className="card-heading"><div><p className="eyebrow">FIVE CLUB ASSETS</p><h2>Partners & proposals</h2></div><span className="deal-count">{offers.length} open offer{offers.length === 1 ? "" : "s"}</span></div><div className="commercial-assets-grid">{slots.map((slot) => {
      const contract = activeContracts.find((item) => item.slot === slot);
      const offer = offers.find((item) => item.slot === slot);
      return <article className={`commercial-asset-card ${contract ? "asset-contracted" : offer ? "asset-offer-ready" : "asset-open"}`} key={slot}>
        <div className="commercial-asset-head"><span className={`sponsor-slot-icon slot-${slot}`}><Star size={16} /></span><div><small>CLUB ASSET</small><strong>{slotLabel(slot)}</strong></div><span className={`commercial-asset-status ${contract ? "status-contracted" : offer ? "status-offer" : "status-open"}`}>{contract ? "SIGNED" : offer ? "OFFER" : "OPEN"}</span></div>
        {contract ? <div className="commercial-asset-body"><strong>{contract.company}</strong><span>{MONEY(contract.annual)} per season</span><small>{contract.yearsRemaining} year{contract.yearsRemaining === 1 ? "" : "s"} remaining</small></div> : offer ? <div className="commercial-asset-body"><strong>{offer.company}</strong><span>{MONEY(offer.annual)} per season · {offer.years} year{offer.years === 1 ? "" : "s"}</span><small>Signing bonus {MONEY(offer.signingBonus)}</small><button type="button" className="button button-primary button-wide" onClick={() => accept(offer.id, offer.company, slot)}>Accept proposal</button></div> : <div className="commercial-asset-body"><strong>No active partner</strong><span>This asset is available for sponsorship.</span><small>Request offers to compare fictional partners.</small></div>}
      </article>;
    })}</div><div className="commercial-guidance"><Megaphone size={15} /><span>Offers are generated only for assets without an active deal. A signed proposal replaces the agreement for that asset and records its bonus in the club accounts.</span></div></section>
  </>;
}

function Finance({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const club = getClub(career);
  const [notice, setNotice] = useState("");
  const weeklyPayroll = getClubWeeklyPayroll(career, club.id);
  const ledger = career.finance.slice(0, 12);
  return <><SectionHeading kicker="CLUB ACCOUNTS" title="Finances & budget" detail="Keep the club healthy while investing in the team and the ground." action={<div className="balance-pill"><span>CURRENT BALANCE</span><strong>{MONEY(club.balance)}</strong></div>} /><div className="finance-metrics"><Metric icon={Banknote} label="Operating balance" value={MONEY(club.balance)} foot="Available club funds" accent /><Metric icon={Coins} label="Transfer budget" value={MONEY(club.transferBudget)} foot="Player acquisitions" /><Metric icon={Users} label="Weekly payroll" value={MONEY(weeklyPayroll.total)} foot="Players, staff, board & manager" /><Metric icon={Building2} label="Outstanding debt" value={MONEY(club.debt)} foot="Facility loans" /></div><div className="finance-grid"><div className="finance-main"><section className="panel finance-ledger"><div className="card-heading"><div><p className="eyebrow">CASHFLOW</p><h2>Recent transactions</h2></div><span>GBP · LAST {ledger.length}</span></div><div className="ledger-list">{ledger.map((entry, index) => <div key={`${entry.date}-${entry.label}-${index}`} className="ledger-row"><span className={`ledger-icon ${entry.amount < 0 ? "outgoing" : "incoming"}`}>{entry.amount < 0 ? "−" : "+"}</span><div className="ledger-entry-copy"><strong>{entry.label}</strong><small>{entry.date}</small>{entry.breakdown?.length ? <details className="ledger-breakdown"><summary>View income & costs · {entry.breakdown.length} items</summary><div className="ledger-breakdown-list">{entry.breakdown.map((item, itemIndex) => <div className={`ledger-breakdown-item ${item.category === "Income" ? "income" : "cost"}`} key={`${item.category}-${item.label}-${itemIndex}`}><span><small>{item.category}</small>{item.label}</span><b>{item.category === "Income" ? "+" : "−"}{MONEY(item.amount)}</b></div>)}</div></details> : null}</div><b className={entry.amount < 0 ? "negative" : "positive"}>{MONEY(entry.amount)}</b></div>)}</div><div className="table-footer"><span>Matchweek statements open into their income and running-cost items.</span></div></section><CashForecast career={career} /></div><section className="finance-side"><div className="panel sponsor-card"><div className="card-heading"><div><p className="eyebrow">COMMERCIAL PARTNER</p><h2>Sponsorship</h2></div><Megaphone size={17} /></div><div className="sponsor-current"><div className="sponsor-logo"><Star size={19} /></div><div><small>MAIN SHIRT SPONSOR</small><strong>{club.sponsor}</strong><span>{MONEY(club.sponsorAnnual)} per season</span></div></div>{club.sponsorOffer ? <div className="sponsor-offer"><div><span>NEW OFFER</span><strong>{club.sponsorOffer.name}</strong><small>{MONEY(club.sponsorOffer.annual)} per season</small></div><button className="button button-primary button-small" onClick={() => { setCareer(acceptSponsor(career)); setNotice("Sponsorship terms accepted."); }}>Accept offer</button></div> : <button className="button button-secondary button-wide" onClick={() => { setCareer(sponsorProposal(career)); setNotice("A new sponsor has made an offer."); }}>Negotiate a new deal</button>}{notice && <p className="sponsor-notice"><Check size={13} />{notice}</p>}</div><div className="panel loan-card"><div className="loan-head"><span className="loan-icon"><Banknote size={17} /></span><div><p className="eyebrow">FACILITY FINANCING</p><h2>Invest in growth</h2></div></div><p>Secure a £2.0m facility loan for stadium work. Repayments are made from matchday cashflow.</p><div className="loan-terms"><span><small>LOAN OFFER</small><strong>£2.0m</strong></span><span><small>TOTAL REPAYMENT</small><strong>£2.3m</strong></span><span><small>PER MATCHDAY</small><strong>£28.8k</strong></span></div><button className="button button-secondary button-wide" disabled={club.debt > 0} onClick={() => { const next = structuredClone(career); const nextClub = getClub(next); nextClub.balance += 2_000_000; nextClub.debt += 2_300_000; next.finance.unshift({ date: "Today", label: "Facility loan drawdown", amount: 2_000_000 }); setCareer(next); }}> {club.debt > 0 ? "Facility loan active" : "Request facility loan"}<Banknote size={15} /></button></div></section></div></>;
}

function FinanceArea({ career, setCareer, onPlayerProfile = () => {}, initialWorkspace = "accounts" }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile?: (id: string) => void; initialWorkspace?: "accounts" | "supporters" | "commercial" }) {
  const [workspace, setWorkspace] = useState<"accounts" | "forecast" | "breakdown" | "sustainability" | "profit-loss" | "player-trading" | "supporters" | "commercial" | "squad-plan">(initialWorkspace);
  return <div className={`finance-workspace finance-workspace-${workspace}`}>
    <nav className="compact-workspace-tabs finance-workspace-tabs" aria-label="Finance workspaces">
      <button type="button" className={workspace === "accounts" ? "active" : ""} aria-pressed={workspace === "accounts"} onClick={() => setWorkspace("accounts")}>Club Accounts</button>
      {([["forecast", "Cash Forecast"], ["breakdown", "Income & Costs"], ["sustainability", "Sustainability"]] as const).map(([id, label]) => <button type="button" key={id} className={workspace === id ? "active" : ""} aria-pressed={workspace === id} onClick={() => setWorkspace(id)}>{label}</button>)}
      <button type="button" className={workspace === "profit-loss" ? "active" : ""} aria-pressed={workspace === "profit-loss"} onClick={() => setWorkspace("profit-loss")}>Monthly Profit &amp; Loss</button>
      <button type="button" className={workspace === "player-trading" ? "active" : ""} aria-pressed={workspace === "player-trading"} onClick={() => setWorkspace("player-trading")}>Player Trading</button>
      <button type="button" className={workspace === "supporters" ? "active" : ""} aria-pressed={workspace === "supporters"} onClick={() => setWorkspace("supporters")}>Supporters &amp; Matchday</button>
      <button type="button" className={workspace === "commercial" ? "active" : ""} aria-pressed={workspace === "commercial"} onClick={() => setWorkspace("commercial")}>Commercial</button>
      <button type="button" className={workspace === "squad-plan" ? "active" : ""} aria-pressed={workspace === "squad-plan"} onClick={() => setWorkspace("squad-plan")}>Squad Financial Plan</button>
    </nav>
    <div className="finance-workspace-panel">
      {workspace === "forecast" ? <><SectionHeading kicker="CASH MANAGEMENT" title="Cash Forecast" /><CashForecast career={career} /></> : workspace === "breakdown" ? <><SectionHeading kicker="SEASON ACCOUNTS" title="Income & Costs" /><FinanceBreakdown career={career} /></> : workspace === "sustainability" ? <FinanceSustainabilityPanel career={career} setCareer={setCareer} /> : workspace === "player-trading" ? <PlayerTradingDesk career={career} clubIds={[career.clubId]} onPlayerProfile={onPlayerProfile} /> : workspace === "squad-plan" ? <FinanceSquadForecast career={career} onPlayerProfile={onPlayerProfile} /> : workspace === "accounts" ? <Finance career={career} setCareer={setCareer} /> : workspace === "profit-loss" ? <FinanceProfitAndLoss career={career} /> : workspace === "supporters" ? <>
        <SectionHeading kicker="TICKET STRATEGY & SUPPORTER RELATIONS" title="Supporters & matchday" detail="Balance access, loyalty and gate income across every generation of supporter." />
        <SupporterFinancePanel career={career} setCareer={setCareer} />
      </> : <Commercial career={career} setCareer={setCareer} />}
    </div>
  </div>;
}

function FinanceProfitAndLoss({ career }: { career: Career }) {
  const club = getClub(career);
  const periods = buildMonthlyProfitAndLoss(career.finance, getCalendarDate(career));
  const [selectedKey, setSelectedKey] = useState("");
  const selected = periods.find((period) => period.key === selectedKey) ?? periods[0];
  const reportingWindowIncome = periods.reduce((sum, period) => sum + period.income, 0);
  const reportingWindowCosts = periods.reduce((sum, period) => sum + period.expenditure, 0);
  const money = (value: number) => MONEY(value);
  const renderLines = (lines: readonly { label: string; amount: number }[], emptyLabel: string) => lines.length
    ? lines.map((line) => <div className="finance-pnl-line" key={line.label}><span>{line.label}</span><b>{money(line.amount)}</b></div>)
    : <p className="finance-pnl-empty-lines">{emptyLabel}</p>;
  return <>
    <SectionHeading kicker="CLUB ACCOUNTS · ACTUALS" title="Monthly profit & loss" detail={`${club.name} · Itemised operating statements, grouped by calendar month.`} />
    <div className="finance-pnl-metrics">
      <Metric icon={Banknote} label="Income · 12 months" value={money(reportingWindowIncome)} foot="From itemised operating statements" accent />
      <Metric icon={Coins} label="Operating costs · 12 months" value={money(reportingWindowCosts)} foot="Wages, upkeep and matchday costs" />
      <Metric icon={BarChart3} label="Net operating result" value={`${reportingWindowIncome - reportingWindowCosts < 0 ? "−" : "+"}${money(Math.abs(reportingWindowIncome - reportingWindowCosts))}`} foot="Income less itemised costs" />
      <Metric icon={CalendarDays} label="Months reported" value={`${periods.length} / 12`} foot={`${periods.reduce((sum, period) => sum + period.statements, 0)} statements`} />
    </div>
    <section className="panel finance-pnl-panel" aria-label="Monthly profit and loss report">
      <div className="finance-pnl-heading"><div><p className="eyebrow">ACTUAL OPERATING RESULTS</p><h2>Month by month</h2><p>Select a month to see the recorded income and expenditure categories.</p></div><span className="finance-pnl-basis">CASH BASIS · GBP</span></div>
      {periods.length ? <div className="finance-pnl-layout">
        <div className="finance-pnl-table-wrap"><table className="finance-pnl-table"><caption className="sr-only">Monthly operating income, expenditure and net result for {club.name}</caption><thead><tr><th scope="col">Period</th><th scope="col">Statements</th><th scope="col">Income</th><th scope="col">Costs</th><th scope="col">Net</th></tr></thead><tbody>{periods.map((period) => <tr key={period.key} className={selected?.key === period.key ? "selected" : ""}><th scope="row"><button type="button" aria-pressed={selected?.key === period.key} onClick={() => setSelectedKey(period.key)}>{period.label}</button></th><td>{period.statements}</td><td>{money(period.income)}</td><td>{money(period.expenditure)}</td><td className={period.net < 0 ? "negative" : "positive"}>{period.net < 0 ? "−" : "+"}{money(Math.abs(period.net))}</td></tr>)}</tbody></table></div>
        {selected ? <div className="finance-pnl-detail"><div className="finance-pnl-selected-heading"><div><span>SELECTED PERIOD</span><h3>{selected.label}</h3></div><b className={selected.net < 0 ? "negative" : "positive"}>{selected.net < 0 ? "−" : "+"}{money(Math.abs(selected.net))}</b></div><div className="finance-pnl-category-grid"><section className="finance-pnl-category income"><h4>Income <b>{money(selected.income)}</b></h4>{renderLines(selected.incomeLines, "No recorded income lines.")}</section><section className="finance-pnl-category expenditure"><h4>Expenditure <b>{money(selected.expenditure)}</b></h4>{renderLines(selected.expenditureLines, "No recorded cost lines.")}</section></div></div> : null}
      </div> : <div className="finance-pnl-empty"><BarChart3 size={25} /><strong>No itemised statements yet</strong><p>The first monthly result will appear after the next operating statement is recorded.</p></div>}
      {selected && <div className="finance-pnl-detail"><div className="finance-pnl-selected-heading"><div><span>STATEMENT CASH MOVEMENT · {selected.label}</span><h3>Financing & cash</h3></div><b className={selected.cashMovement < 0 ? "negative" : "positive"}>{selected.cashMovement < 0 ? "−" : "+"}{money(Math.abs(selected.cashMovement))}</b></div><p>Operating result {selected.net < 0 ? "−" : "+"}{money(Math.abs(selected.net))} · Debt principal repaid {money(selected.financingOutflow)}. Other cash transactions appear in the transaction ledger.</p></div>}
      <p className="finance-pnl-note">This report uses saved itemised operating statements. Transfer fees, loans, investments and other non-itemised cash movements stay in the transaction ledger and are not treated as operating income or expenditure here.</p>
    </section>
  </>;
}

function FinanceSustainabilityPanel({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const club = getClub(career);
  const forecast = getClubFinancialForecast(career, club.id, 1)[0];
  const compliance = getFinancialComplianceReport(career, club.id);
  const completedReviews = [...(club.financialSeasonReviews ?? [])].sort((first, second) => second.season - first.season);
  const activeSanction = Boolean(compliance.sanction && (compliance.sanction.pointsDeducted > 0 || compliance.sanction.registrationEmbargo));
  const status = activeSanction ? "Sanction active" : compliance.status === "Breach" ? "Projected breach" : compliance.status;
  const statusTone = compliance.status === "Compliant" && !activeSanction ? "stable" : "watch";
  const rollingLossLabel = compliance.rollingReviewAvailable ? MONEY(compliance.rollingLoss) : "Monitoring";
  const transferSchedule = transferCashSchedule(career, club.id, getCalendarDate(career));
  return <section className={`panel finance-sustainability finance-sustainability-${statusTone}`} aria-label="Financial sustainability and competition planning">
    <div className="finance-sustainability-heading"><div><p className="eyebrow">NATIONAL FINANCIAL RULES · SEASON {career.season}</p><h2>Financial rules & compliance</h2><p>{compliance.leagueName} reviews squad costs and the club’s rolling financial balance at each season close.</p></div><span className={`finance-compliance-status ${statusTone}`}>{status}</span></div>
    <div className="finance-forecast-grid financial-rules-grid">
      <article><span>SQUAD COST RATIO</span><strong>{Math.round(compliance.squadCostRatio * 100)}% <small>/ {Math.round(compliance.squadCostLimit * 100)}% limit</small></strong><small>Player wages, bonuses and transfer instalments against football income</small></article>
      <article><span>ROLLING THREE-SEASON LOSS</span><strong>{rollingLossLabel} <small>/ {MONEY(compliance.lossAllowance)} allowance</small></strong><small>{compliance.rollingReviewAvailable ? "Three completed season accounts are available" : `${Math.min(compliance.completedReviewSeasons, 2)} of 3 completed accounts · forecast only`}</small></article>
      <article><span>SEASON OPERATING OUTLOOK</span><strong className={forecast.net < 0 ? "negative" : "positive"}>{forecast.net >= 0 ? "+" : "−"}{MONEY(Math.abs(forecast.net))}</strong><small>Projected income after wages, upkeep, bonuses and scheduled payments</small></article>
      <article><span>COMPETITION DECISION</span><strong>{compliance.sanction ? `${compliance.sanction.pointsDeducted} point deduction` : "No active sanction"}</strong><small>{compliance.sanction?.registrationEmbargo ? "Registration embargo applies this season" : "No registration restriction this season"}</small></article>
    </div>
    <section className="finance-stress-panel" aria-label="Scheduled transfer cash"><h3>Transfer cash commitments</h3><p>Recorded instalments due within the next 12 months. Contingent fees are shown separately.</p><div className="finance-forecast-grid"><article><span>RECEIVABLE</span><strong>{MONEY(transferSchedule.receivable)}</strong></article><article><span>PAYABLE</span><strong>{MONEY(transferSchedule.payable)}</strong></article><article><span>CONTINGENT EXPOSURE</span><strong>{MONEY(transferSchedule.exposure.reduce((sum, item) => sum + item.amount, 0))}</strong></article></div><details><summary>View dated commitments</summary>{transferSchedule.rows.length ? <div className="financial-review-table-wrap"><table><thead><tr><th>Due</th><th>Player</th><th>Type</th><th>Cash</th></tr></thead><tbody>{transferSchedule.rows.map((row, index) => <tr key={index}><td>{pageDate(row.date)}</td><td>{row.player}</td><td>{row.kind}</td><td>{row.amount < 0 ? "−" : "+"}{MONEY(Math.abs(row.amount))}</td></tr>)}</tbody></table></div> : <p>No scheduled instalments.</p>}{transferSchedule.exposure.map(item => <p key={item.player}>{item.player} · {MONEY(item.amount)} if {item.appearances} appearances are reached</p>)}</details></section>
    <section className="finance-stress-panel" aria-label="Cash sensitivity"><h3>Cash sensitivity</h3><p>Illustrative season-end cash. Other commitments remain fixed.</p><table><thead><tr><th>Scenario</th><th>Matchday</th><th>Broadcast &amp; sponsors</th><th>Payroll</th><th>Closing cash</th></tr></thead><tbody>{financeStressScenarios(forecast).map(s => <tr key={s.name}><th scope="row">{s.name}</th><td>{Math.round(s.attendance * 100)}%</td><td>{Math.round(s.central * 100)}%</td><td>{Math.round(s.payroll * 100)}%</td><td className={s.closingBalance < 0 ? "negative" : "positive"}>{MONEY(s.closingBalance)}</td></tr>)}</tbody></table></section>
    <div className="finance-sustainability-foot"><span><Shield size={14} /> Sustainability test · {compliance.leagueName}</span><p>A single projected cost breach triggers monitoring. Two consecutive season breaches or a three-season deficit above the allowance bring a six-point deduction and one-season registration embargo. Selling players, reducing payroll and improving recurring income can bring the club back inside the rules.</p></div>
    {compliance.sanction && <div className="financial-sanction-reason"><p><strong>Regulator’s decision:</strong> {compliance.sanction.reason}</p>
      {club.financialAppeals?.some(appeal => appeal.season === career.season)
        ? <p role="status">Appeal decided · {club.financialAppeals.find(appeal => appeal.season === career.season)!.outcome}. {club.financialAppeals.find(appeal => appeal.season === career.season)!.reason}</p>
        : <><p>Appeal by {financialAppealDeadline(career.season)} with an improved financial forecast.</p><button type="button" className="button button-secondary" disabled={(career.calendarDate ?? "") > financialAppealDeadline(career.season)} onClick={() => setCareer(appealFinancialSanction(career))}>Submit financial appeal</button></>}
    </div>}
    <section className="financial-review-history" aria-label="Completed financial regulation reviews"><div><p className="eyebrow">COMPLETED REVIEWS</p><strong>{completedReviews.length ? `${completedReviews.length} season${completedReviews.length === 1 ? "" : "s"} recorded` : "No completed review yet"}</strong></div>{completedReviews.length ? <div className="financial-review-table-wrap"><table><thead><tr><th scope="col">Season</th><th scope="col">Squad costs</th><th scope="col">Operating result</th><th scope="col">Review</th></tr></thead><tbody>{completedReviews.map((review) => <tr key={review.season}><th scope="row">Season {review.season}</th><td>{Math.round(review.squadCostRatio * 100)}% <small>of {Math.round(review.squadCostLimit * 100)}% limit</small></td><td className={review.operatingResult < 0 ? "negative" : "positive"}>{review.operatingResult < 0 ? "−" : "+"}{MONEY(Math.abs(review.operatingResult))}</td><td><span className={`financial-review-outcome outcome-${review.outcome.toLowerCase().replaceAll(" ", "-")}`}>{review.outcome}</span></td></tr>)}</tbody></table></div> : <p className="financial-review-empty">The first review is completed at the end of the season. Current figures are forecasts until then.</p>}</section>
  </section>;
}

function FinanceBreakdown({ career }: { career: Career }) {
  const club = getClub(career);
  const projection = getClubFinancialForecast(career, club.id, 1)[0];
  const incomeRows = [
    ["Broadcast & merit", projection.incomeBreakdown.broadcast], ["Sponsorship", projection.incomeBreakdown.sponsors],
    ["Tickets", projection.incomeBreakdown.tickets], ["Programmes", projection.incomeBreakdown.programmes],
    ["Food & drink", projection.incomeBreakdown.catering], ["Merchandise", projection.incomeBreakdown.merchandise],
    ["Stadium & facilities", projection.incomeBreakdown.stadium], ["Transfer instalments received", projection.incomeBreakdown.transferSales],
    ...(projection.incomeBreakdown.ownerCommercial ? [["Owner commercial projects", projection.incomeBreakdown.ownerCommercial] as [string, number]] : []),
    ...(projection.incomeBreakdown.namingRights ? [["Stadium naming rights", projection.incomeBreakdown.namingRights] as [string, number]] : []),
  ] as const;
  const expenditureRows = [
    ["Player wages", projection.expenditureBreakdown.playerWages], ["Loan wage commitments", projection.expenditureBreakdown.loanWages],
    ["Club staff wages", projection.expenditureBreakdown.staffWages], ["Board remuneration", projection.expenditureBreakdown.boardWages],
    ["Manager compensation", projection.expenditureBreakdown.managerCompensation], ["Contract bonuses", projection.expenditureBreakdown.bonuses],
    ["Grounds & pitch maintenance", projection.expenditureBreakdown.groundsMaintenance], ["Stadium & facility maintenance", projection.expenditureBreakdown.facilityMaintenance],
    ["Matchday safety & transport", projection.expenditureBreakdown.matchdayOperations], ["Utilities & floodlights", projection.expenditureBreakdown.utilities],
    ["Stadium insurance", projection.expenditureBreakdown.insurance], ["Away team travel", projection.expenditureBreakdown.travel],
    ["Team accommodation", projection.expenditureBreakdown.accommodation],
    ["Debt repayments", projection.expenditureBreakdown.debtRepayment], ["Transfer instalments due", projection.expenditureBreakdown.transferInstallments],
    ...(projection.expenditureBreakdown.ownerCommitments ? [["Business commitments", projection.expenditureBreakdown.ownerCommitments] as [string, number]] : []),
    ...(projection.expenditureBreakdown.ownerInsurance ? [["Business insurance", projection.expenditureBreakdown.ownerInsurance] as [string, number]] : []),
  ] as const;
  const renderRows = (rows: readonly (readonly [string, number])[], total: number, title: string) => <table className="finance-breakdown-table"><caption className="sr-only">{title}</caption><thead><tr><th scope="col">Category</th><th scope="col">Amount</th><th scope="col">Share</th></tr></thead><tbody>{rows.map(([label, amount]) => <tr key={label}><th scope="row">{label}</th><td>{MONEY(amount)}</td><td>{total > 0 ? Math.round(amount / total * 100) : 0}%</td></tr>)}</tbody></table>;
  return <section className="finance-detail-grid" aria-label="Projected income and expenditure breakdown"><div className="panel finance-breakdown-card"><div className="card-heading"><div><p className="eyebrow">SEASON PLAN · {projection.year}</p><h2>Where income comes from</h2></div><strong>{MONEY(projection.income)}</strong></div>{renderRows(incomeRows, projection.income, "Projected income")}</div><div className="panel finance-breakdown-card"><div className="card-heading"><div><p className="eyebrow">SEASON PLAN · {projection.year}</p><h2>What the club spends</h2></div><strong>{MONEY(projection.expenditure)}</strong></div>{renderRows(expenditureRows, projection.expenditure, "Projected expenditure")}</div></section>;
}

function SupporterFinancePanel({ career, setCareer }: { career: Career; setCareer: (career: Career) => void }) {
  const [trendPeriod, setTrendPeriod] = useState<SupporterTrendPeriod>("Monthly");
  const club = getClub(career);
  const trend = supporterTrend(club.supporterHistory ?? [], trendPeriod);
  const expectation = getSupporterExpectation(career, club);
  const trendSeries = [{ key: "manager", name: "Manager", color: "#65d6b2" }, { key: "ownership", name: "Ownership", color: "#f2c65d" }, { key: "confidence", name: "Club confidence", color: "#89b9f2" }] as const;
  const gate = estimateMatchdayGate(club);
  const groups = club.supporterGroups ?? [];
  const managerApproval = getSupporterApproval(club, "manager");
  const ownershipApproval = getSupporterApproval(club, "ownership");
  const referencePrice = getLocalStandardTicketPrice(club);
  const initiativeSeasons = club.supporterInitiativeSeasons ?? {};
  const matchdayTrading = estimateMatchdayRevenue(club);
  return <section className="panel supporter-finance-panel">
    <div className="supporter-finance-heading"><div><p className="eyebrow">THE PEOPLE AROUND THE CLUB</p><h2>Supporter generations</h2><p>Ticket demand reflects loyalty, age, local growth and what each group can afford.</p></div><Users size={20} /></div>
    <div className="supporter-trend"><h3>Supporter expectations</h3><p>Expected finish · Top {expectation.position} · {expectation.seasons} recorded seasons</p><p>Supporters remember past finishes and promotions when judging the season.</p></div>
    {(club.supporterEvents ?? []).some(event => event.status === "Open") && <section className="supporter-trend" aria-label="Supporter requests"><h3>Supporter requests</h3>{(club.supporterEvents ?? []).filter(event => event.status === "Open").map(event => {
      const detail = SUPPORTER_EVENT_DETAILS[event.kind];
      return <article key={event.id}><p><b>{detail.group} · {event.date}</b></p><h3>{detail.title}</h3><p>{detail.brief}</p><div className="supporter-trend-tabs">{([ ["listen", "Hold a meeting"], ["commit", "Commit to action"], ["decline", "Decline"] ] as const).map(([response, label]) => <button type="button" key={response} onClick={() => setCareer(respondToSupporterEvent(career, club.id, event.id, response))}>{label}</button>)}</div></article>;
    })}</section>}
    <section className="supporter-trend" aria-label="Supporter approval history">
      <header><div><h3>Supporter sentiment</h3><p>Recorded approval and confidence over time.</p></div><div className="supporter-trend-tabs">{(["Weekly", "Monthly", "Seasonal"] as const).map(period => <button key={period} type="button" aria-pressed={trendPeriod === period} onClick={() => setTrendPeriod(period)}>{period}</button>)}</div></header>
      {trend.length ? <><svg viewBox="0 0 600 165" role="img" aria-label="Supporter sentiment chart, scale zero to one hundred">
        {[0, 25, 50, 75, 100].map(value => <g key={value}><line x1="36" x2="590" y1={140 - value * 1.2} y2={140 - value * 1.2} stroke="#34495b" strokeDasharray="3 4" /><text x="28" y={144 - value * 1.2} textAnchor="end" fill="#b2c2cf" fontSize="11">{value}</text></g>)}
        {trendSeries.map(series => <g key={series.key}><polyline fill="none" stroke={series.color} strokeWidth="2.5" points={trend.map((point, i) => `${36 + i * 554 / Math.max(1, trend.length - 1)},${140 - point[series.key] * 1.2}`).join(" ")} />{trend.map((point, i) => <circle key={point.date + i} cx={36 + i * 554 / Math.max(1, trend.length - 1)} cy={140 - point[series.key] * 1.2} r="3" fill={series.color}><title>{point.date} · {series.name}: {point[series.key]}%</title></circle>)}</g>)}
        <text x="36" y="160" fill="#b2c2cf" fontSize="11">{trend[0].date}</text><text x="590" y="160" textAnchor="end" fill="#b2c2cf" fontSize="11">{trend[trend.length - 1].date}</text>
      </svg><div className="supporter-trend-legend">{trendSeries.map(series => <span key={series.key}><i style={{ background: series.color }} />{series.name} <b>{trend[trend.length - 1][series.key]}%</b></span>)}</div></> : <p>History will appear as the calendar advances or matches are played.</p>}
    </section>
    <div className="supporter-price-layout">
      <div className="supporter-price-control"><label htmlFor="home-ticket-price">AVERAGE HOME TICKET <strong>{MONEY(gate.ticketPrice)}</strong></label><input id="home-ticket-price" aria-label="Average home ticket price" type="range" min={4} max={80} step={1} value={Math.round(gate.ticketPrice)} onChange={(event) => setCareer(setHomeTicketPrice(career, Number(event.target.value)))} /><div className="supporter-price-range"><span>£4 · Access price</span><span>£80 · Premium price</span></div><small>League reference {MONEY(referencePrice)} · weighted price sensitivity {gate.priceSensitivity}%</small></div>
      <div className="supporter-gate-estimate"><span>NEXT HOME GATE ESTIMATE</span><strong>{MONEY(gate.gate)}</strong><small>{gate.attendance.toLocaleString("en-GB")} of {club.stadium.capacity.toLocaleString("en-GB")} seats · {gate.loyalty}% weighted loyalty</small></div>
    </div>
    <div className="matchday-price-grid" aria-label="Matchday product prices">{(["programme", "food", "merchandise"] as const).map((id) => { const product = getMatchdayProductPrice(club, id); const estimatedIncome = id === "programme" ? matchdayTrading.programmes : id === "food" ? matchdayTrading.catering : matchdayTrading.merchandise; return <label className="matchday-price-card" key={id} htmlFor={`matchday-price-${id}`}><span><b>{product.label}</b><strong>{MONEY(product.price)}</strong></span><input id={`matchday-price-${id}`} aria-label={`${product.label} price`} type="range" min={product.minimum} max={product.maximum} step={1} value={product.price} onChange={(event) => setCareer(setMatchdayProductPrice(career, id, Number(event.target.value)))} /><small>Reference {MONEY(product.referencePrice)} · estimated {MONEY(estimatedIncome)} per home match</small></label>; })}</div>
    <div className="supporter-approval-summary"><article><div><span>SUPPORT FOR THE MANAGER</span><strong>{managerApproval}%</strong></div><small>Results, team selection and the football on show</small><div className="supporter-approval-meter" role="meter" aria-label="Supporter approval of the manager" aria-valuenow={managerApproval} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${managerApproval}%` }} /></div></article><article><div><span>SUPPORT FOR OWNERSHIP</span><strong>{ownershipApproval}%</strong></div><small>Ticket access, investment and club direction</small><div className="supporter-approval-meter owner-approval-meter" role="meter" aria-label="Supporter approval of ownership" aria-valuenow={ownershipApproval} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${ownershipApproval}%` }} /></div></article></div>
    <div className="supporter-group-grid">{groups.map((group) => <article className="supporter-group-card" key={group.id}><div><strong>{group.name}</strong><span>Average age {Math.round(group.averageAge)}</span></div><b>{group.followers.toLocaleString("en-GB")}</b><small>{group.loyalty}% loyalty · {group.priceSensitivity}% price sensitivity</small>{group.priorities?.length ? <small>Priorities · {group.priorities.join(" · ")}</small> : null}<div className="supporter-loyalty-meter"><span style={{ width: `${group.loyalty}%` }} /></div><div className="supporter-group-leadership"><span>Manager <b>{Math.round(group.managerApproval ?? club.supporterConfidence)}%</b></span><span>Owner <b>{Math.round(group.ownershipApproval ?? club.supporterConfidence)}%</b></span></div></article>)}</div>
    <div className="supporter-programmes"><div className="supporter-programmes-heading"><div><p className="eyebrow">COMMUNITY & REACH</p><h3>Supporter programmes</h3></div><span>One programme of each type per season</span></div><div className="supporter-programme-grid">{SUPPORTER_INITIATIVES.map((initiative) => { const cost = getSupporterInitiativeCost(club, initiative.id); const delivered = initiativeSeasons[initiative.id] === career.season; return <article className={`supporter-programme-card${delivered ? " delivered" : ""}`} key={initiative.id}><div className="supporter-programme-top"><div><span>{initiative.audience}</span><h4>{initiative.name}</h4></div><b>{MONEY(cost)}</b></div><p>{initiative.description}</p><button type="button" className={`button ${delivered ? "button-primary" : "button-secondary"} button-small`} disabled={delivered || club.balance < cost} onClick={() => setCareer(fundSupporterInitiative(career, initiative.id))}>{delivered ? "Delivered this season" : club.balance < cost ? "Insufficient funds" : "Fund programme"}</button></article>; })}</div></div>
    <p className="supporter-generation-note">Each season, younger supporters age into the regular crowd. Academy investment, community programmes and results help the next generation grow. Ticket demand updates after every programme.</p>
  </section>;
}

function OwnershipOffice({ career, setCareer, onPlayerProfile }: { career: Career; setCareer: (career: Career) => void; onPlayerProfile: (id: string) => void }) {
  const ownership = career.ownershipCareer;
  const [marketClubId, setMarketClubId] = useState("");
  const [marketCountry, setMarketCountry] = useState("");
  const [stakePercent, setStakePercent] = useState(100);
  const [takeoverOffers, setTakeoverOffers] = useState<Record<string, number>>({});
  const [takeoverLoans, setTakeoverLoans] = useState<Record<string, number>>({});
  const [managerSelections, setManagerSelections] = useState<Record<string, string>>({});
  const [managerOffers, setManagerOffers] = useState<Record<string, { weeklyWage: number; years: number }>>({});
  const [renewalOffers, setRenewalOffers] = useState<Record<string, { weeklyWage: number; years: number }>>({});
  const [forecastClubId, setForecastClubId] = useState("portfolio");
  const [ownerTab, setOwnerTab] = useState<"Overview" | "Portfolio" | "Football Leadership" | "Finance & Risk" | "Player Trading" | "Acquisitions" | "Decision Log" | "Supporter Relations" | "Capital Projects" | "Governance" | "Investment Strategy" | "Commercial Strategy" | "Portfolio Risk" | "Business Office">("Overview");
  if (!ownership) return null;
  const holdings = ownership.ownedClubIds.map((id) => career.clubs.find((club) => club.id === id)).filter((club): club is NonNullable<typeof club> => Boolean(club)).map((club) => ({ ...club, name: getReadableClubLabel(career, club.id, club.name) }));
  const available = career.clubs.filter((club) => !getOwnershipCountryConflict(career, club.id)).map((club) => ({ ...club, name: getReadableClubLabel(career, club.id, club.name) })).sort((a, b) => getClubAcquisitionPrice(career, a.id) - getClubAcquisitionPrice(career, b.id));
  const existingProposal = ownership.takeoverProposal ?? null;
  const activeProposal = existingProposal?.status === "rejected" ? null : existingProposal;
  const takeoverReadiness = getOwnershipTakeoverReadiness(career);
  const selectedId = activeProposal && available.some((club) => club.id === activeProposal.clubId) ? activeProposal.clubId : available.some((club) => club.id === marketClubId) ? marketClubId : available[0]?.id ?? "";
  const selectedClub = available.find((club) => club.id === selectedId);
  const askingPrice = selectedClub ? (stakePercent === 100 ? getClubAcquisitionPrice(career, selectedClub.id) : Math.ceil(getClubMarketValue(career, selectedClub.id) * stakePercent / 100 * 1.06 / 1000) * 1000) : 0;
  const selectedProposal = selectedClub && existingProposal?.clubId === selectedClub.id ? existingProposal : null;
  const suggestedOwnerOffer = selectedProposal?.offerAmount ?? Math.ceil(askingPrice * 1.16 / 100_000) * 100_000;
  const takeoverOffer = takeoverOffers[selectedId] ?? suggestedOwnerOffer;
  const requestedLoan = takeoverLoans[selectedId] ?? 0;
  const borrowingLimit = selectedClub && (selectedProposal?.stakePercent ?? stakePercent) === 100 ? getOwnershipBorrowingLimit(career, takeoverOffer) : 0;
  const loanTerms = selectedClub ? getOwnershipLoanTerms(career, selectedClub.id, requestedLoan) : null;
  const transactionFee = Math.ceil(takeoverOffer * 0.025 / 100_000) * 100_000;
  const equityContribution = Math.max(0, takeoverOffer - requestedLoan);
  const firstYearDebtService = requestedLoan > 0 ? loanTerms?.firstSeasonPayment ?? 0 : 0;
  const cashRequiredToComplete = equityContribution + transactionFee + firstYearDebtService;
  const portfolioValue = holdings.reduce((sum, club) => sum + Math.round(getClubMarketValue(career, club.id) * getBusinessOwnedPercent(career, club.id) / 100), 0) + (ownership.minorityHoldings ?? []).reduce((sum, h) => sum + Math.round(getClubMarketValue(career, h.clubId) * h.percent / 100), 0);
  const selectedForecastClubId = holdings.some((club) => club.id === forecastClubId) ? forecastClubId : "portfolio";
  const forecastTargets = selectedForecastClubId === "portfolio" ? holdings : holdings.filter((club) => club.id === selectedForecastClubId);
  const forecastSources = forecastTargets.map((club) => ({ club, years: getClubFinancialForecast(career, club.id, 10) }));
  const financialForecast = Array.from({ length: 10 }, (_, index) => forecastSources.reduce((total, source) => {
    const year = source.years[index];
    return {
      year: year?.year ?? 2026 + career.season - 1 + index,
      income: total.income + (year?.income ?? 0),
      expenditure: total.expenditure + (year?.expenditure ?? 0),
      net: total.net + (year?.net ?? 0),
      closingBalance: total.closingBalance + (year?.closingBalance ?? 0),
      closingDebt: total.closingDebt + (year?.closingDebt ?? 0),
    };
  }, { year: 2026 + career.season - 1 + index, income: 0, expenditure: 0, net: 0, closingBalance: 0, closingDebt: 0 }));
  const firstForecastYear = financialForecast[0];
  const lastForecastYear = financialForecast[financialForecast.length - 1];
  const totalForecastNet = financialForecast.reduce((sum, year) => sum + year.net, 0);
  return <>
    <SectionHeading kicker="OWNERSHIP & GOVERNANCE" title="Ownership Office" detail="Oversee your investments, appoint football leadership and set the direction for each club." action={<div className="balance-pill"><span>OWNER CAPITAL</span><strong>{MONEY(ownership.capital)}</strong></div>} />
    <nav className="owner-office-tabs" aria-label="Ownership Office sections">{(["Overview", "Portfolio", "Football Leadership", "Finance & Risk", "Player Trading", "Acquisitions", "Governance", "Investment Strategy", "Capital Projects", "Commercial Strategy", "Portfolio Risk", "Business Office", "Supporter Relations", "Decision Log"] as const).map(tab => <button key={tab} type="button" aria-current={ownerTab === tab ? "page" : undefined} onClick={() => setOwnerTab(tab)}>{tab}</button>)}</nav>
    {ownerTab === "Overview" && <><div className="owner-metrics"><Metric icon={Wallet} label="Owner capital" value={MONEY(ownership.capital)} foot="Separate from club finances" accent /><Metric icon={Building2} label="Portfolio value" value={MONEY(portfolioValue)} foot={`${holdings.length} club${holdings.length === 1 ? "" : "s"} under control`} /><Metric icon={Crown} label="Estimated net worth" value={MONEY(getOwnershipNetWorth(career))} foot="Capital plus stake values, less owner debt" /><Metric icon={Star} label="Owner reputation" value={`${ownership.reputation}/100`} foot="Moves with season objectives" /></div>
    <section className="panel owner-executive-brief"><div className="owner-panel-heading"><div><p className="eyebrow">BUSINESS DASHBOARD</p><h2>Portfolio Health</h2><p>Operating indicators for each controlling investment.</p></div><button className="button button-primary" onClick={() => setOwnerTab("Business Office")}>Open Business Office</button></div><div className="owner-brief-list">{holdings.map(club => { const m = businessMetrics(career, club.id); if (!m) return null; return <article key={club.id}><div><strong>{club.name}</strong><small>Valuation {MONEY(m.valuation * getBusinessOwnedPercent(career, club.id) / 100)}</small></div><div><small>Operating margin</small><strong>{m.margin.toFixed(1)}%</strong></div><div><small>Wage / revenue</small><strong>{m.wageRatio.toFixed(1)}%</strong></div><div><small>Risk</small><strong>{m.risk}/100</strong></div><div><small>Supporters</small><strong>{club.supporterConfidence}/100</strong></div></article>; })}</div></section>
    <section className="panel owner-executive-brief"><div className="owner-panel-heading"><div><p className="eyebrow">BOARDROOM BRIEF</p><h2>Club oversight</h2><p>Review each club’s mandate and financial position before making ownership decisions.</p></div></div><div className="owner-brief-list">{holdings.map(club => { const row = getTable(career, club.leagueId).find(entry => entry.clubId === club.id); return <article key={club.id}><ClubCrest club={club} size="small" /><div><strong>{club.name}</strong><small>{row?.played ? `League position ${getTable(career, club.leagueId).findIndex(entry => entry.clubId === club.id) + 1}` : "Season not started"} · Target top {ownership.mandates[club.id] ?? club.targetPosition}</small></div><div><small>Club balance</small><strong>{MONEY(club.balance)}</strong></div><button type="button" className="button button-secondary" onClick={() => setOwnerTab("Portfolio")}>Review club</button></article>; })}</div><div className="owner-brief-actions"><button className="button button-primary" onClick={() => setOwnerTab("Business Office")}>Business control centre</button><button className="button button-secondary" onClick={() => setOwnerTab("Football Leadership")}>Manager appointments</button><button className="button button-secondary" onClick={() => setOwnerTab("Finance & Risk")}>Financial outlook</button><button className="button button-secondary" onClick={() => setOwnerTab("Acquisitions")}>Acquisition market</button></div></section></>}
    {ownerTab === "Portfolio Risk" && <PortfolioRiskComparison career={career} />}
    {(ownerTab === "Supporter Relations" || ownerTab === "Capital Projects" || ownerTab === "Governance" || ownerTab === "Investment Strategy" || ownerTab === "Commercial Strategy" || ownerTab === "Portfolio Risk") && <OwnerGovernance career={career} setCareer={setCareer} section={ownerTab} />}
    {ownerTab === "Business Office" && <OwnerBusinessOffice career={career} setCareer={setCareer} />}
    {ownerTab === "Player Trading" && <PlayerTradingDesk career={career} clubIds={holdings.map(club => club.id)} onPlayerProfile={onPlayerProfile} />}
    {ownerTab === "Finance & Risk" && <>
    <section className="panel owner-finance-panel"><div className="owner-panel-heading"><div><p className="eyebrow">FINANCE & RISK</p><h2>Ten-year cash-flow outlook</h2><p>Compare projected income, spending, cash and debt before committing to a takeover or investment.</p></div><label className="owner-forecast-select">FORECAST SCOPE<select className="compact-select" value={selectedForecastClubId} onChange={(event) => setForecastClubId(event.target.value)}><option value="portfolio">Combined portfolio</option>{holdings.map((club) => <option key={club.id} value={club.id}>{getReadableClubLabel(career, club.id, club.name)}</option>)}</select></label></div><div className="owner-finance-metrics"><article><span>YEAR 1 NET</span><strong className={firstForecastYear.net < 0 ? "negative" : "positive"}>{MONEY(firstForecastYear.net)}</strong></article><article><span>10-YEAR NET</span><strong className={totalForecastNet < 0 ? "negative" : "positive"}>{MONEY(totalForecastNet)}</strong></article><article><span>YEAR 10 CASH</span><strong>{MONEY(lastForecastYear.closingBalance)}</strong></article><article><span>YEAR 10 DEBT</span><strong>{MONEY(lastForecastYear.closingDebt)}</strong></article><article><span>PORTFOLIO LOANS</span><strong>{MONEY(getOwnershipOutstandingDebt(career))}</strong></article></div><div className="owner-debt-register" aria-label="Ownership acquisition finance">{ownership.loans?.some((loan) => loan.outstandingBalance > 0) ? ownership.loans.filter((loan) => loan.outstandingBalance > 0).map((loan) => { const nextPayment = Math.min(loan.outstandingBalance, loan.annualPrincipalPayment) + Math.ceil(loan.outstandingBalance * loan.annualInterestRate / 1_000) * 1_000; return <article key={loan.id}><div><strong>{loan.clubName}</strong><small>{(loan.annualInterestRate * 100).toFixed(1)}% annual interest · {loan.termSeasonsRemaining} seasons remaining · {loan.status === "arrears" ? "In arrears" : "Secured acquisition loan"}</small></div><div><b>{MONEY(loan.outstandingBalance)} outstanding</b><small>Next annual payment {MONEY(nextPayment)}</small></div></article>; }) : <p>No acquisition finance is outstanding.</p>}</div><div className="owner-finance-table-wrap"><table className="owner-finance-table"><caption className="sr-only">Projected annual cash flow for {selectedForecastClubId === "portfolio" ? "the combined ownership portfolio" : getReadableClubLabel(career, selectedForecastClubId, holdings.find((club) => club.id === selectedForecastClubId)?.name)}</caption><thead><tr><th scope="col">YEAR</th><th scope="col">INCOME</th><th scope="col">EXPENDITURE</th><th scope="col">NET</th><th scope="col">CLOSING CASH</th><th scope="col">CLOSING DEBT</th></tr></thead><tbody>{financialForecast.map((year) => <tr key={year.year}><th scope="row">{year.year}</th><td>{MONEY(year.income)}</td><td>{MONEY(year.expenditure)}</td><td className={year.net < 0 ? "negative" : "positive"}>{MONEY(year.net)}</td><td>{MONEY(year.closingBalance)}</td><td>{MONEY(year.closingDebt)}</td></tr>)}</tbody></table></div><p className="owner-finance-note">Planning estimate: holds league position, squad and facilities steady, includes scheduled player-transfer instalments, and assumes 2% annual revenue and 3% wage inflation. Future transfers, borrowing and ownership decisions are not included.</p></section>
    </>}
    {ownerTab === "Football Leadership" && <>
    <section className="panel owner-manager-panel"><div className="owner-panel-heading"><div><p className="eyebrow">FOOTBALL LEADERSHIP</p><h2>Manager appointments</h2><p>Review available managers and approaches, conduct a three-part interview, then make a formal offer. Poaching an employed manager requires compensation from the club.</p></div><BriefcaseBusiness size={20} /></div><div className="owner-manager-grid">{holdings.map((club) => {
      const manager = club.staff?.find((person) => person.role === "First-Team Manager");
      const review = getOwnerLeadershipReview(career, club.id);
      const candidates = getOwnerStaffShortlist(career, club.id, "First-Team Manager").filter((person) => person.id !== manager?.id);
      const watchlist = ownership.managerWatchlists?.[club.id] ?? [];
      const savedCandidates = watchlist.map(id => getWorldStaffById(id)).filter((p): p is NonNullable<typeof p> => Boolean(p));
      const candidatePool = [...candidates, ...savedCandidates.filter(p => !candidates.some(c => c.id === p.id) && p.id !== manager?.id)];
      const selectedManager = managerSelections[club.id] && candidatePool.some((person) => person.id === managerSelections[club.id]) ? managerSelections[club.id] : candidatePool[0]?.id ?? "";
      const interview = ownership.managerInterview?.clubId === club.id ? ownership.managerInterview : null;
      const interviewManager = candidatePool.find((person) => person.id === interview?.managerId);
      const compensation = interview?.compensation ?? (interviewManager ? getOwnerManagerCompensation(career, club.id, interviewManager.id) : 0);
      const severance = getOwnerManagerSettlement(career, club.id);
      const totalAppointmentCost = compensation + severance;
      const contractDemand = interviewManager ? getOwnerManagerContractDemand(career, club.id, interviewManager.id) : null;
      const managerOffer = managerOffers[`${club.id}:${interviewManager?.id}`] ?? contractDemand;
      return <article className="owner-manager-card" key={club.id}>
        <div><small>{club.city} · {club.leagueId.replaceAll("-", " ")}</small><strong>{club.name}</strong><span>{manager ? `${manager.name} · ${manager.experience} years · ${manager.focus}` : "Manager position vacant"}</span></div>
        {review && <div className="owner-leadership-review"><strong>{review.recommendation}</strong><span>{review.played ? `Position ${review.position} · Target ${review.target} · ${review.pointsPerGame.toFixed(2)} points/game` : "Season not started"}</span><span>Review pressure {review.pressure}/100 · {review.contractEnd ? `Contract ends season ${review.contractEnd}` : "Existing terms"}</span><div className="progress-track"><span style={{width: review.pressure + "%"}} /></div></div>}
        <label>Manager candidate<select className="compact-select" aria-label={`Choose a manager candidate for ${club.name}`} value={selectedManager} onChange={(event) => setManagerSelections({ ...managerSelections, [club.id]: event.target.value })}><option value="">Select a candidate</option>{candidatePool.map((person) => <option key={person.id} value={person.id}>{person.name} · {person.clubName ?? "Available"} · {person.ability} ability</option>)}</select></label>
        {(() => { const candidate = candidatePool.find(person => person.id === selectedManager); return candidate && <div className="owner-candidate-evidence"><strong>{candidate.name} · {candidate.ability}/100</strong><span>{candidate.experience} years’ experience · {candidate.focus}</span><span>{MONEY(candidate.wage)} per week · {candidate.clubId ? "Approach requires club compensation" : "Available to interview"}</span><div>{(["tacticalKnowledge", "manManagement", "judgingAbility", "youthDevelopment"] as const).map(key => <small key={key}>{({ tacticalKnowledge: "Tactics", manManagement: "Leadership", judgingAbility: "Talent assessment", youthDevelopment: "Development" })[key]} <b>{candidate.attributes?.[key] ?? candidate.ability}</b></small>)}</div></div>; })()}
        <div className="owner-manager-actions">
          <button type="button" className="button button-secondary button-small" disabled={!selectedManager || (!watchlist.includes(selectedManager) && watchlist.length >= 12)} onClick={() => setCareer(setOwnerManagerWatchlist(career, club.id, selectedManager, !watchlist.includes(selectedManager)))}>{watchlist.includes(selectedManager) ? "Remove from watchlist" : "Save to private watchlist"}</button>
        </div>
        <details className="owner-manager-interview"><summary>Private succession watchlist · {savedCandidates.length}/12</summary>
          {savedCandidates.length ? savedCandidates.map(person => <div className="owner-manager-actions" key={person.id}><span>{person.name} · {person.ability} ability · {person.focus}</span>
            {candidatePool.some(c => c.id === person.id) && <button className="button button-secondary button-small" onClick={() => setManagerSelections({ ...managerSelections, [club.id]: person.id })}>Review candidate</button>}
            <button className="button button-quiet button-small" onClick={() => setCareer(setOwnerManagerWatchlist(career, club.id, person.id, false))}>Remove</button></div>) : <p>Save candidates to monitor them before a vacancy opens.</p>}
        </details>
        <div className="owner-manager-actions"><button type="button" className="button button-secondary button-small" disabled={!selectedManager || Boolean(interview && interview.status !== "declined")} onClick={() => setCareer(startOwnerManagerInterview(career, club.id, selectedManager))}>Arrange interview</button><button type="button" className="button button-quiet button-small" disabled={!manager} onClick={() => setCareer(dismissOwnerManager(career, club.id))}>Dismiss manager</button></div>
        {manager && <details className="owner-manager-interview"><summary>Renew current manager’s contract</summary>
          <label>Weekly wage<input className="text-input" type="number" min={0} step={250} value={renewalOffers[club.id]?.weeklyWage ?? Math.ceil(manager.wage * 1.05 / 250) * 250} onChange={event => setRenewalOffers({ ...renewalOffers, [club.id]: { years: renewalOffers[club.id]?.years ?? 2, weeklyWage: Number(event.target.value) } })} /></label>
          <label>Years<select className="compact-select" value={renewalOffers[club.id]?.years ?? 2} onChange={event => setRenewalOffers({ ...renewalOffers, [club.id]: { weeklyWage: renewalOffers[club.id]?.weeklyWage ?? Math.ceil(manager.wage * 1.05 / 250) * 250, years: Number(event.target.value) } })}>{[1, 2, 3, 4, 5].map(years => <option key={years} value={years}>{years} years</option>)}</select></label>
          <button type="button" className="button button-secondary button-small" onClick={() => setCareer(renewOwnerManagerContract(career, club.id, renewalOffers[club.id]?.weeklyWage ?? Math.ceil(manager.wage * 1.05 / 250) * 250, renewalOffers[club.id]?.years ?? 2))}>Offer renewal</button>
        </details>}
        {interview?.status === "eligible" && interviewManager && contractDemand && managerOffer && <div className="owner-manager-interview">
          <strong>Manager contract offer</strong>
          <label>Weekly wage<input className="text-input" type="number" min={0} step={250} value={managerOffer.weeklyWage} onChange={event => setManagerOffers({ ...managerOffers, [`${club.id}:${interviewManager.id}`]: { ...managerOffer, weeklyWage: Number(event.target.value) } })} /></label>
          <label>Contract years<select className="compact-select" value={managerOffer.years} onChange={event => setManagerOffers({ ...managerOffers, [`${club.id}:${interviewManager.id}`]: { ...managerOffer, years: Number(event.target.value) } })}>{[1, 2, 3, 4, 5].map(years => <option key={years} value={years}>{years} years</option>)}</select></label>
          <small>{managerOffer.weeklyWage < contractDemand.weeklyWage || managerOffer.years < contractDemand.years ? "The candidate requires higher terms before accepting." : "The candidate is willing to accept these terms."} Requested {MONEY(contractDemand.weeklyWage)} per week for {contractDemand.years} years.</small>
        </div>}
        {interview && interviewManager && <div className="owner-manager-interview">
          {interview.status === "declined" ? <><strong>{interviewManager.name} is not interested</strong><span>The approach was declined. No fee was paid.</span></> : interview.status === "in-progress" ? <><p className="eyebrow">INTERVIEW · {interview.questionIndex + 1} / {OWNER_MANAGER_INTERVIEW_TOPICS.length}</p><strong>{interviewManager.name}</strong><span>{OWNER_MANAGER_INTERVIEW_QUESTIONS[interview.questionIndex]?.question}</span>{OWNER_MANAGER_INTERVIEW_QUESTIONS[interview.questionIndex]?.options.map(answer => <button key={answer} type="button" className="button button-secondary button-small" onClick={() => setCareer(advanceOwnerManagerInterview(career, answer))}>{answer}</button>)}</> : <><p className="eyebrow">INTERVIEW COMPLETE · CANDIDATE INTERESTED</p><strong>{interviewManager.name} · {interviewManager.ability} ability</strong><span>Interview alignment {interview.assessment ?? "—"}/100</span><span>{compensation ? `Compensation ${MONEY(compensation)}` : "No compensation required"}{severance ? ` · contract settlement ${MONEY(severance)}` : ""}</span><button type="button" className="button button-primary button-small" disabled={club.balance < totalAppointmentCost || !managerOffer || !contractDemand || managerOffer.weeklyWage < contractDemand.weeklyWage || managerOffer.years < contractDemand.years} onClick={() => setCareer(appointOwnerManager(career, club.id, interview.managerId, managerOffer ?? undefined))}>{club.balance < totalAppointmentCost ? `Club funds below ${MONEY(totalAppointmentCost)}` : "Offer manager contract"}</button></>}
        </div>}
      </article>;
    })}</div></section>
    </>}
    {ownerTab === "Acquisitions" && <>
    <section className="panel owner-acquisition-panel"><div className="owner-panel-heading"><div><p className="eyebrow">TAKEOVER MARKET</p><h2>Acquire another club</h2><p>Review the accounts and liabilities, negotiate with sellers and fund the transaction. The group may hold only one club per country, including minority stakes.</p><p className={`owner-takeover-readiness${takeoverReadiness.ready ? " is-ready" : ""}`}>{takeoverReadiness.ready ? "Portfolio expansion approved" : "Build a track record before expanding"}<span>{takeoverReadiness.completedSeasons}/{takeoverReadiness.seasonsRequired} completed seasons · {takeoverReadiness.reputation}/{takeoverReadiness.reputationRequired} owner reputation</span></p></div><Crown size={20} /></div><div className="owner-acquisition-control"><label className="owner-market-select">Explore another country<select className="field-select" value={marketCountry} onChange={e => setMarketCountry(e.target.value)}><option value="">Select country</option>{getOwnershipMarketCountries(career).map(c => <option key={c.country} value={c.country} disabled={c.blocked || c.loaded}>{c.country}{c.blocked ? " · Already invested" : c.loaded ? " · Loaded" : ""}</option>)}</select></label><button className="button button-secondary" disabled={!marketCountry || Boolean(activeProposal)} onClick={() => { const next = loadOwnershipMarketCountry(career, marketCountry); setCareer(next); const club = next.clubs.find(c => c.country === marketCountry); if (club) setMarketClubId(club.id); setMarketCountry(""); }}>Open country market</button></div>{activeProposal && getOwnershipCountryConflict(career, activeProposal.clubId) && <div className="owner-takeover-complete"><span>An existing proposal conflicts with the one-club-per-country rule.</span><button className="button button-secondary" onClick={() => setCareer(withdrawOwnershipTakeover(career))}>Withdraw proposal</button></div>}{selectedClub ? <><div className="owner-acquisition-control"><label className="owner-market-select">Available club<select className="field-select" value={selectedId} disabled={Boolean(selectedProposal && selectedProposal.status !== "rejected")} onChange={(event) => setMarketClubId(event.target.value)}>{available.map((club) => <option key={club.id} value={club.id}>{club.name} · {club.city}, {club.country} · {MONEY(getClubAcquisitionPrice(career, club.id))}</option>)}</select></label><label className="owner-market-select">Ownership interest<select className="field-select" value={selectedProposal?.stakePercent ?? stakePercent} disabled={Boolean(selectedProposal && selectedProposal.status !== "rejected")} onChange={event => setStakePercent(Number(event.target.value))}><option value={100}>Controlling interest</option>{[5,10,15,20,25,30,35,40,45,49].map(n => <option key={n} value={n}>{n}% minority stake</option>)}</select></label><div className="owner-price-readout"><span>INDICATIVE STAKE VALUATION</span><strong>{MONEY(askingPrice)}</strong><small>{selectedClub.stadium.capacity.toLocaleString("en-GB")} seats · {selectedClub.leagueId.replaceAll("-", " ")}</small></div>{!selectedProposal && <button type="button" className="button button-primary" disabled={Boolean(activeProposal) || !takeoverReadiness.ready || ownership.capital < Math.max(250_000, Math.ceil(askingPrice * 0.004 / 100_000) * 100_000)} onClick={() => setCareer(startOwnershipDueDiligence(career, selectedClub.id, stakePercent))}>Open due diligence<Building2 size={15} /></button>}</div>{selectedProposal && <div className="owner-takeover-review"><div className="owner-takeover-step"><span className={`owner-takeover-status ${selectedProposal.status}`}>{selectedProposal.approval?.status === "rejected" ? "LEAGUE APPROVAL REFUSED" : selectedProposal.approval?.status === "approved" ? "LEAGUE APPROVED" : selectedProposal.status === "review" ? "DUE DILIGENCE COMPLETE" : selectedProposal.status === "accepted" ? "SELLERS ACCEPTED" : "OFFER DECLINED"}</span><p>{selectedProposal.status === "review" ? `The independent review cost ${MONEY(selectedProposal.dueDiligenceCost)}. The club has ${MONEY(selectedClub.balance)} in cash, ${MONEY(selectedClub.debt)} in debt, ${career.players.filter((player) => player.clubId === selectedClub.id).length} registered players and a ${selectedClub.stadium.capacity.toLocaleString("en-GB")}-seat ground.` : selectedProposal.decision}</p></div>{selectedProposal.diligence && <details className="owner-diligence" open={selectedProposal.status === "review"}><summary>Due diligence report · Season {selectedProposal.diligence.reviewedSeason}</summary><div className="owner-diligence-grid">{[["Cash", MONEY(selectedProposal.diligence.cash)], ["Club debt", MONEY(selectedProposal.diligence.debt)], ["Weekly payroll", MONEY(selectedProposal.diligence.weeklyPayroll)], ["Wage budget", MONEY(selectedProposal.diligence.wageBudget)], ["Transfer budget", MONEY(selectedProposal.diligence.transferBudget)], ["Transfer payables", MONEY(selectedProposal.diligence.transferPayables)], ["Transfer receivables", MONEY(selectedProposal.diligence.transferReceivables)], ["Ground capacity", selectedProposal.diligence.stadiumCapacity.toLocaleString("en-GB")], ["Registered players", selectedProposal.diligence.squadSize], ["Forecast net", MONEY(selectedProposal.diligence.operatingNet)]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div><ul className="owner-suitability-checks">{selectedProposal.diligence.findings.map(finding => <li key={finding.label}><strong>{finding.severity.toUpperCase()} RISK · {finding.label}</strong><span>{finding.detail}</span></li>)}</ul></details>}{selectedProposal.approval?.checks && <ul className="owner-suitability-checks">{selectedProposal.approval.checks.map(check => <li key={check.label}><strong>{check.passed ? "Pass" : "Review"} · {check.label}</strong><span>{check.detail}</span></li>)}</ul>}{selectedProposal.status === "review" && <div className="owner-takeover-offer"><label>Formal bid<input className="text-input" type="number" min={100_000} step={100_000} value={takeoverOffer} onChange={(event) => setTakeoverOffers({ ...takeoverOffers, [selectedId]: Math.max(0, Number(event.target.value)) })} /><small>Transaction costs of 2.5% are charged at completion. The seller may reject a low offer.</small></label><label>Secured acquisition loan<input className="text-input" type="number" min={0} max={borrowingLimit} step={100_000} value={requestedLoan} disabled={borrowingLimit === 0} onChange={(event) => setTakeoverLoans({ ...takeoverLoans, [selectedId]: Math.floor(Math.max(0, Number(event.target.value)) / 100_000) * 100_000 })} /><small>{borrowingLimit > 0 ? `Available up to ${MONEY(borrowingLimit)} · ${(loanTerms!.annualInterestRate * 100).toFixed(1)}% fixed annual rate · 5-year term` : "Secured finance unlocks after a proven ownership record and 65 reputation."}</small></label><div className="owner-takeover-funding"><span>Owner equity <b>{MONEY(equityContribution)}</b></span><span>Transaction cost <b>{MONEY(transactionFee)}</b></span><span>First-year repayment reserve <b>{MONEY(firstYearDebtService)}</b></span><span>Cash required <b>{MONEY(cashRequiredToComplete)}</b></span><span>Annual repayment <b>{MONEY(firstYearDebtService)}</b></span></div><button type="button" className="button button-primary" disabled={!takeoverReadiness.ready || requestedLoan > borrowingLimit || ownership.capital < cashRequiredToComplete} onClick={() => setCareer(submitOwnershipTakeoverOffer(career, takeoverOffer, requestedLoan))}>Submit offer</button></div>}{selectedProposal.status === "accepted" && !selectedProposal.approval && <div className="owner-takeover-complete"><span>The sellers have accepted. League review must confirm competition integrity and proof of funds before completion.</span><button type="button" className="button button-secondary" onClick={() => setCareer(reviewOwnershipTakeover(career))}>Submit for league approval<Building2 size={15} /></button></div>}{selectedProposal.approval?.status === "approved" && <div className="owner-takeover-complete"><span>{selectedProposal.approval.decision} Equity {MONEY(selectedProposal.offerAmount - (selectedProposal.loanAmount ?? 0))} · secured loan {MONEY(selectedProposal.loanAmount ?? 0)} · first annual repayment {MONEY((selectedProposal.loanAmount ?? 0) > 0 ? getOwnershipTakeoverLoanTerms(career, selectedProposal).firstSeasonPayment : 0)}.</span><button type="button" className="button button-primary" disabled={!takeoverReadiness.ready || ownership.capital < selectedProposal.offerAmount - (selectedProposal.loanAmount ?? 0) + Math.ceil(selectedProposal.offerAmount * 0.025 / 100_000) * 100_000 + ((selectedProposal.loanAmount ?? 0) > 0 ? getOwnershipTakeoverLoanTerms(career, selectedProposal).firstSeasonPayment : 0)} onClick={() => { const next = acquireOwnershipClub(career, selectedClub.id); if (next.ownershipCareer?.ownedClubIds.includes(selectedClub.id) || next.ownershipCareer?.minorityHoldings?.some(h => h.clubId === selectedClub.id)) { setCareer(next); setMarketClubId(""); } }}>Complete acquisition</button></div>}{selectedProposal.status === "rejected" && <button type="button" className="button button-secondary" disabled={!takeoverReadiness.ready} onClick={() => { setMarketClubId(selectedClub.id); setCareer(startOwnershipDueDiligence(career, selectedClub.id)); }}>Reopen due diligence</button>}</div>}</> : <p className="owner-market-empty">No clubs are currently eligible under the one-club-per-country rule.</p>}</section>
    </>}
    {ownerTab === "Portfolio" && <>
    <div className="owner-holdings-heading"><div><p className="eyebrow">PORTFOLIO</p><h2>Clubs under your control</h2></div><span>{holdings.length} holding{holdings.length === 1 ? "" : "s"}</span></div>
    {Boolean(ownership.minorityHoldings?.length) && <section className="panel"><h2>Minority holdings</h2><p>These interests receive eligible dividends and carry no managerial control.</p><div className="owner-holdings-grid">{ownership.minorityHoldings?.map(holding => { const club = career.clubs.find(item => item.id === holding.clubId); if (!club) return null; const value = Math.floor(getClubMarketValue(career, club.id) * holding.percent / 100); return <article className="panel owner-holding-card" key={club.id}><h3>{club.name}</h3><p>{holding.percent}% interest · {MONEY(value)} estimated value</p><button className="button button-secondary" onClick={() => { if (window.confirm("Sell this minority holding?")) setCareer(sellMinorityHolding(career, club.id)); }}>Sell minority stake</button></article>; })}</div></section>}
    <div className="owner-holdings-grid">{holdings.map((club) => { const table = getTable(career, club.leagueId); const position = Math.max(1, table.findIndex((row) => row.clubId === club.id) + 1); const target = ownership.mandates[club.id] ?? club.targetPosition; const valuation = getClubMarketValue(career, club.id); return <article className="panel owner-holding-card" key={club.id}><div className="owner-holding-top"><ClubCrest club={club} size="normal" /><div><p className="eyebrow">{club.city} · {club.country}</p><h3>{club.name}</h3><span>{club.leagueId.replaceAll("-", " ")} · {club.stadium.name}</span></div><strong className="owner-holding-value">{MONEY(valuation)}</strong></div><div className="owner-holding-stats"><span><small>LEAGUE POSITION</small><b>{table.some(row => row.played) ? `#${position}` : "Not started"}</b></span><span><small>CLUB BALANCE</small><b>{MONEY(club.balance)}</b></span><span><small>DEBT</small><b>{MONEY(club.debt)}</b></span></div><label className="owner-mandate-label">Season mandate<select className="compact-select" value={target} onChange={(event) => setCareer(setOwnershipMandate(career, club.id, Number(event.target.value)))}>{Array.from({ length: getCurrentLeague({ ...career, clubId: club.id }).clubs }, (_, index) => <option key={index + 1} value={index + 1}>{index === 0 ? "Challenge for the title" : `Finish in the top ${index + 1}`}</option>)}</select></label><div className="owner-investment-actions"><span>INJECT CAPITAL</span>{[2_000_000, 10_000_000, 50_000_000].map((amount) => <button type="button" key={amount} className="button button-secondary button-small" disabled={ownership.capital < amount} onClick={() => setCareer(investOwnerCapital(career, club.id, amount))}>+{MONEY(amount)}</button>)}</div><button type="button" className="owner-sell-button" disabled={holdings.length <= 1} title={holdings.length <= 1 ? "Retain a controlling club to continue this ownership career" : undefined} onClick={() => { if (window.confirm(`Sell your controlling stake in ${club.name} for around ${MONEY(Math.floor(valuation * 0.9 / 100_000) * 100_000)}?`)) setCareer(sellOwnershipClub(career, club.id)); }}>Sell controlling stake <span>Estimated proceeds {MONEY(Math.floor(valuation * 0.9 / 100_000) * 100_000)}</span></button></article>; })}</div>
    </>}
    {ownerTab === "Decision Log" && <>
    <section className="panel owner-history-panel"><div className="owner-panel-heading"><div><p className="eyebrow">OWNERSHIP RECORD</p><h2>Decisions & season reviews</h2></div><Archive size={18} /></div>{ownership.history.length ? <div className="owner-history-list">{ownership.history.map((event) => <article key={event.id}><span className={`owner-event-marker owner-event-${event.kind.toLowerCase().replaceAll(" ", "-")}`} /><div><small>SEASON {event.season} · {event.kind.toUpperCase()} · {getReadableClubLabel(career, event.clubId, event.clubName)}</small><strong>{event.title}</strong><p>{event.detail}</p></div><b className={event.amount < 0 ? "negative" : event.amount > 0 ? "positive" : ""}>{event.amount ? MONEY(event.amount) : "—"}</b></article>)}</div> : <p className="owner-market-empty">Acquisition, investment and yearly results will be recorded here.</p>}</section>
    </>}
  </>;
}

function KitShirt({ club, color, trim, pattern, sponsor, edition, details, showShorts = true, viewSide = "front" }: { club: Club; color: string; trim: string; pattern: KitPattern; sponsor: string; edition: string; details: KitDesignDetails; showShorts?: boolean; viewSide?: "front" | "back" }) {
  const id = useId().replace(/[^a-z0-9-]/gi, "");
  const badge = club.badge ?? getClubBadgeDesign(club.id, club.colors, club.foundedYear);
  const isBack = viewSide === "back";
  const source = isBack
    ? details.collar === "V-neck" ? "/kits/football-jersey-back-studio-v4.webp" : "/kits/football-jersey-back-performance-v3.webp"
    : details.collar === "Crew neck" ? "/kits/football-jersey-front-crew-studio-v5.webp"
      : details.collar === "V-neck" ? "/kits/football-jersey-front-studio-v4.webp"
        : "/kits/football-jersey-front-polo-studio-v5.webp";
  const shortsSource = "/kits/football-shorts-blank.webp";
  const cleanColor = /^#[0-9a-f]{6}$/i.test(color) ? color : "#ffffff";
  const channels = [1, 3, 5].map((index) => parseInt(cleanColor.slice(index, index + 2), 16) / 255);
  const trimRgb = /^#[0-9a-f]{6}$/i.test(trim) ? [1, 3, 5].map((index) => parseInt(trim.slice(index, index + 2), 16) / 255) : [1, 1, 1];
  const shirtLuminance = channels[0] * .299 + channels[1] * .587 + channels[2] * .114;
  const trimLuminance = trimRgb[0] * .299 + trimRgb[1] * .587 + trimRgb[2] * .114;
  const collarColor = Math.abs(shirtLuminance - trimLuminance) > .32 ? trim : shirtLuminance > .56 ? "#173248" : "#f5f0df";
  const patternContrast = Math.hypot(channels[0] - trimRgb[0], channels[1] - trimRgb[1], channels[2] - trimRgb[2]);
  const patternColor = patternContrast > .34 ? trim : shirtLuminance > .52 ? "#152536" : "#f4edcf";
  const shortsColor = /^#[0-9a-f]{6}$/i.test(details.shorts) ? details.shorts : cleanColor;
  const sponsorWords = (sponsor.trim() || club.name).toUpperCase().replace(/[^A-Z0-9&' .-]/g, "").split(/\s+/).filter(Boolean);
  const sponsorLines = sponsorWords.reduce<string[]>((lines, word) => {
    const previous = lines.at(-1) ?? "";
    if (previous && `${previous} ${word}`.length <= 15) lines[lines.length - 1] = `${previous} ${word}`;
    else if (lines.length < 3) lines.push(word);
    else lines[2] = `${lines[2]} ${word}`;
    return lines;
  }, []);
  // Keep sponsor marks inside the chest panel even for long company names.
  const sponsorPrintWidth = (line: string) => Math.min(86, Math.max(32, line.length * 5.6));
  const sponsorInk = channels[0] * .299 + channels[1] * .587 + channels[2] * .114 > .62 ? "#15201c" : "#fffdf3";
  // Every studio cutout uses the same 1199 × 1312 product framing. Render at
  // its natural ratio so the shirts keep real garment proportions.
  const shirtHeight = 219;
  const shortsX = 44;
  const shortsY = 224;
  const shortsWidth = 112;
  const shortsHeight = 88;
  const socksColor = /^#[0-9a-f]{6}$/i.test(details.socks) ? details.socks : cleanColor;
  const stripeXs = [60, 80, 100, 120, 140];
  const patternOverlay = (() => {
    switch (pattern) {
      case "Stripes":
        return <g stroke={patternColor} strokeWidth="8" opacity=".82">{stripeXs.map((x) => <path key={x} d={"M" + x + " 46v146"} />)}</g>;
      case "Hoops":
        return <g stroke={patternColor} strokeWidth="8" opacity=".78"><path d="M47 83h106M48 112h104M50 142h100" /></g>;
      case "Sash":
        return <path d="m51 50 12-6 85 112-12 7z" fill={patternColor} opacity=".82" />;
      case "Halves":
        return <path d="M101 43h49v151h-49z" fill={patternColor} opacity=".72" />;
      case "Quarters":
        return <g fill={patternColor} opacity=".76"><path d="M50 45h51v68H50zM101 117h49v77h-49z" /></g>;
      case "Chevron":
        return <path d="m49 83 52 23 50-23v12l-50 31-52-31z" fill={patternColor} opacity=".84" />;
      case "Pinstripes":
        return <g stroke={patternColor} strokeWidth="1.8" opacity=".82">{Array.from({ length: 14 }, (_, index) => <path key={index} d={"M" + (49 + index * 8) + " 45v147"} />)}</g>;
      case "Fade":
      case "Shadow Gradient":
        return <rect x="48" y="44" width="104" height="150" fill={"url(#" + id + "-fade)"} opacity=".66" />;
      case "Engineered Grid":
        return <g fill="none" stroke={patternColor} strokeWidth=".9" opacity=".36"><path d="M42 69h116M38 78h124M36 87h128M36 96h128M38 105h124M41 114h118M45 123h110M49 132h102M52 141h96M52 150h96M49 159h102M45 168h110M41 177h118" /><path d="M52 58v130m12-134v139m12-140v141m12-142v143m12-143v143m12-141v140m12-139v136m12-130v126" /></g>;
      case "Topographic":
        return <g fill="none" stroke={patternColor} strokeWidth="1.8" opacity=".82"><path d="M24 77q32-31 72 0t80 0M19 91q39-31 82 0t82 0M18 106q43-29 84 0t80 0M24 122q38-25 78 0t76 0M33 138q31-21 68 0t66 0M39 155q28-18 61 0t55 0M42 69q28-22 56-2t57 0" /></g>;
      case "Pixel Fade":
        return <g fill={patternColor}>{Array.from({ length: 60 }, (_, index) => { const row = Math.floor(index / 10); const column = index % 10; return <rect key={index} x={39 + column * 13 + (row % 2) * 3} y={98 + row * 12} width={5 + (column % 3)} height="6" opacity={Math.max(.12, .82 - row * .1 - column * .035)} />; })}</g>;
      case "Diagonal Motion":
        return <g fill={patternColor}><path d="m24 59 10-9 111 143-11 9z" opacity=".82" /><path d="m52 48 5-4 107 137-5 4z" opacity=".68" /><path d="m23 121 5-4 69 87-5 4z" opacity=".72" /></g>;
      case "Contour Lines":
        return <g fill="none" stroke={patternColor} strokeWidth="2.2" opacity=".84"><path d="M30 81q24-23 48 0t48 0q24-22 48 0M27 98q27-22 53 0t51 0q23-20 44 0M29 116q25-20 50 0t47 0q22-18 40 0M35 135q22-16 43 0t41 0q19-15 35 0M45 153q18-12 35 0t33 0q16-11 28 0" /></g>;
      case "Split Panel":
        return <g fill={patternColor} opacity=".84"><path d="M30 51h22v159L41 214zM148 51h22l-10 159h-12z" /><path d="M32 204h136v10H32z" opacity=".68" /></g>;
      case "Micro Dot":
        return <g fill={patternColor}>{Array.from({ length: 112 }, (_, index) => <circle key={index} cx={47 + (index % 8) * 14} cy={78 + Math.floor(index / 8) * 10} r={index % 3 === 0 ? 1.3 : .8} opacity=".54" />)}</g>;
      case "Clean Block":
        return <g><rect x="23" y="38" width="154" height="166" fill={`url(#${id}-diamond-weave)`} opacity=".34" /><g fill="none" stroke={patternColor} strokeWidth="4" opacity=".66"><path d="M44 202h112" /><path d="M49 49h18m66 0h18" strokeWidth="2.5" /></g></g>;
      case "Solid":
      default:
        return <path d="M44 204h112" fill="none" stroke={trim} strokeWidth="6" opacity=".72" />;
    }
  })();
  return <svg viewBox={`0 0 200 ${showShorts ? 405 : shirtHeight}`} width="200" height={showShorts ? 405 : shirtHeight} preserveAspectRatio="xMidYMid meet" className="kit-shirt-illustration" role="img" aria-label={`${edition} ${pattern.toLowerCase()} ${isBack ? "back" : "front"} performance kit for ${club.name}`}>
    <defs>
      <linearGradient id={id + "-fade"} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".08" /><stop offset=".56" stopColor={trim} stopOpacity=".12" /><stop offset="1" stopColor={trim} stopOpacity=".9" /></linearGradient>
      <pattern id={id + "-diamond-weave"} width="18" height="18" patternUnits="userSpaceOnUse"><path d="M9 0 18 9 9 18 0 9Z" fill="none" stroke={patternColor} strokeWidth="1.2" opacity=".72" /><path d="M9 4 14 9 9 14 4 9Z" fill="none" stroke={patternColor} strokeWidth=".7" opacity=".5" /></pattern>
      <linearGradient id={id + "-socks-shade"} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#111b25" stopOpacity=".42" /><stop offset=".24" stopColor={socksColor} /><stop offset=".72" stopColor={socksColor} /><stop offset="1" stopColor="#0b1420" stopOpacity=".4" /></linearGradient>
      <linearGradient id={id + "-shorts-shade"} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#101820" stopOpacity=".42" /><stop offset=".2" stopColor="#fff" stopOpacity=".14" /><stop offset=".43" stopColor="#101820" stopOpacity=".17" /><stop offset=".52" stopColor="#fff" stopOpacity=".06" /><stop offset=".79" stopColor="#fff" stopOpacity=".16" /><stop offset="1" stopColor="#101820" stopOpacity=".4" /></linearGradient>
      {/* Custom pattern artwork is clipped to a separate torso panel below.
          This avoids relying on asynchronously-loaded image masks for bounds. */}
      {/* Keep every custom mark inside the same exact silhouette as the shirt
          base. Matching this path to the rendered body prevents patterns from
          crossing the sleeves and hem without depending on image-mask loading. */}
      <clipPath id={`${id}-shirt-cut`} clipPathUnits="userSpaceOnUse"><path d="M100 5 C87 5 78 11 70 21 L25 42 C14 47 8 64 4 81 L1 94 27 101 43 84 44 207 Q100 218 156 207 L157 84 173 101 199 94 196 81 C192 64 186 47 175 42 L130 21 C122 11 113 5 100 5 Z" /></clipPath>
      <clipPath id={`${id}-shirt-pattern-cut`} clipPathUnits="userSpaceOnUse"><path d="M75 22 C66 30 55 37 44 43 L43 79 48 84 45 205 Q100 216 155 205 L152 84 157 79 156 43 C145 37 134 30 125 22 C117 29 109 33 100 33 C91 33 83 29 75 22 Z" /></clipPath>
    </defs>
    <defs>
      <clipPath id={`${id}-shorts-cut`} clipPathUnits="userSpaceOnUse"><path d="M44 224Q70 230 100 228Q130 230 156 224L154 297Q137 302 112 298L100 259 88 298Q63 302 46 297Z" /></clipPath>
    </defs>
    {showShorts && <g>
    <ellipse cx="100" cy="398" rx="43" ry="3.5" fill="#010609" opacity=".3" />
    <g clipPath={`url(#${id}-shorts-cut)`}>
    <path d="M43 222Q100 230 157 222L157 235Q100 242 43 235Z" fill={shortsColor} />
    <path d="M44 224Q70 230 100 228Q130 230 156 224L154 297Q137 302 112 298L100 259 88 298Q63 302 46 297Z" fill={shortsColor} />
    <image href={shortsSource} x={shortsX} y={shortsY} width={shortsWidth} height={shortsHeight} preserveAspectRatio="none" opacity=".3" />
    <path d="M44 224Q70 230 100 228Q130 230 156 224L154 297Q137 302 112 298L100 259 88 298Q63 302 46 297Z" fill={`url(#${id}-shorts-shade)`} />
    <g fill="none" strokeLinecap="round">
      <path d="M46 231q27 5 54 4t54-4M48 294q18 5 39 1m26 0q21 4 39-1" stroke="#10202a" strokeOpacity=".38" strokeWidth="1.4" />
      <path d="M51 239q-2 24 3 48m98-48q2 24-3 48M92 239q-3 12 3 22m13-22q3 12-3 22" stroke="#fff" strokeOpacity=".23" strokeWidth="1" />
      <path d="M97 234l-2 10m8-10 2 10" stroke="#fff" strokeOpacity=".65" strokeWidth="1.3" />
    </g>
    <path d="M99 229v30M47 291q20 5 42 0m22 0q22 5 42 0M46 237q54 7 108 0" fill="none" stroke={trim} strokeOpacity=".72" strokeWidth="1.5" />
    </g>
            <g className="kit-socks" stroke={trim} strokeLinecap="round" strokeLinejoin="round">
      <path d="M51 310Q64 313 77 310L74 342Q72 355 70 368Q68 375 63 375H59Q54 375 53 368L51 342Z" fill={`url(#${id}-socks-shade)`} stroke="#0c1720" strokeWidth="1.25" />
      <path d="M54 315q10 4 21 0m-21 5q10 4 21 0" fill="none" strokeWidth="2.7" />
      <path d="M59 325l2 22m4-22v23m5-23l-1 22" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1" />
      <path d="M51 310Q64 313 77 310L74 342Q72 355 70 368Q68 375 63 375H59Q54 375 53 368L51 342Z" transform="translate(200 0) scale(-1 1)" fill={`url(#${id}-socks-shade)`} stroke="#0c1720" strokeWidth="1.25" />
      <path d="M54 315q10 4 21 0m-21 5q10 4 21 0" transform="translate(200 0) scale(-1 1)" fill="none" strokeWidth="2.7" />
      <path d="M59 325l2 22m4-22v23m5-23l-1 22" transform="translate(200 0) scale(-1 1)" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1" />
    </g>
    </g>}
    <g clipPath={`url(#${id}-shirt-cut)`}>
    <path d="M100 5 C87 5 78 11 70 21 L25 42 C14 47 8 64 4 81 L1 94 27 101 43 84 44 207 Q100 218 156 207 L157 84 173 101 199 94 196 81 C192 64 186 47 175 42 L130 21 C122 11 113 5 100 5 Z" fill={cleanColor} />
    <image href={source} x="0" y="0" width="200" height={shirtHeight} preserveAspectRatio="none" opacity=".36" />
       <g opacity=".78" clipPath={`url(#${id}-shirt-pattern-cut)`}>{patternOverlay}</g>
      <g fill="none" stroke="#ffffff" strokeLinecap="round" strokeLinejoin="round">
        <path d="M57 63q-8 54-6 137m92-137q8 54 6 137M53 207q47 8 94 0" strokeOpacity=".22" strokeWidth="1" />
        <path d="M43 52q8 8 14 19m100-19q-8 8-14 19M47 213q53 9 106 0" strokeOpacity=".24" strokeWidth=".8" strokeDasharray="1 2" />
        <path d="M19 79q14 4 27 1m108-1q13 3 27-1" stroke={trim} strokeOpacity=".62" strokeWidth="2" />
      </g>
      <g fill="none" stroke={trim} strokeLinecap="round" opacity=".9">
        {details.sleeves === "Contrast cuffs" && <g strokeWidth="4"><path d="M14 77q18 2 35-3M151 74q18 5 35 3" /></g>}
        {details.sleeves === "Shoulder flashes" && <g strokeWidth="2.4"><path d="m36 48 13 16m-6-19 13 16m-6-18 13 16m101-11-13 16m6-19-13 16m6-18-13 16" /></g>}
        {details.sleeves === "Raglan seams" && <g strokeWidth="2.2"><path d="M39 51q14 14 19 44M161 51q-14 14-19 44" /></g>}
      </g>
      {details.collar === "V-neck" && <path d="M79 17 100 32 121 17" fill="none" stroke={collarColor} strokeWidth="2.1" strokeLinejoin="round" opacity=".96" />}
      {details.collar === "Crew neck" && <path d="M78 12q4 18 22 18t22-18" fill="none" stroke={collarColor} strokeWidth="1.8" opacity=".9" />}
      {details.collar === "Polo collar" && <g fill="none" stroke={collarColor} strokeLinejoin="round" strokeLinecap="round" opacity=".95"><path d="m77 12 15 9 8-4 8 4 15-9m-23 5v24m-3-13h6" strokeWidth="1.7" /><circle cx="100" cy="30" r=".8" fill={collarColor} /></g>}
      {!isBack && <g transform="translate(63 64) scale(.8 .7) translate(-63 -64)">
        <path d="m50 54 13-7 13 6v12q-2 11-13 17Q52 76 50 65z" fill="#101713" fillOpacity=".92" stroke="#fff9e8" strokeOpacity=".82" strokeWidth="1.3" />
        <path d="m53 55 10-5 10 5v10q-1 8-10 14-9-6-10-14z" fill={badge.colors[0]} stroke={badge.colors[1]} strokeWidth="1.1" />
        <path d="m63 50 10 5v10q-1 8-10 14z" fill={badge.colors[1]} fillOpacity={badge.field === "vertical" || badge.field === "quartered" ? ".64" : ".2"} />
        <g transform="translate(56 51) scale(.19 .25)"><ClubBadgeEmblemArt emblem={badge.emblem} metal={badge.colors[1]} ink={badge.colors[0]} accent={badge.accent ?? trim} /></g>
        <path d="M50 59q-3 4-1 8m27-8q3 4 1 8" fill="none" stroke={badge.colors[1]} strokeWidth=".8" strokeDasharray="1 1.8" opacity=".9" />
      </g>}
      <path d="m142 52 6-2 4 3-5 2 4 3-10 6 3-6-5-1z" fill={trim} stroke={collarColor} strokeOpacity=".28" strokeWidth=".7" strokeLinejoin="round" />
      {isBack ? <g className="kit-back-print"><text x="100" y="76" textAnchor="middle" fill={sponsorInk} stroke="#0d1721" strokeOpacity=".38" strokeWidth="1.2" paintOrder="stroke" fontFamily="Arial Narrow,Arial,sans-serif" fontWeight="700" fontSize="9" letterSpacing="1.8">PLAYER</text><text x="100" y="157" textAnchor="middle" fill={sponsorInk} stroke="#111a20" strokeOpacity=".64" strokeWidth="1.6" paintOrder="stroke" fontFamily="Impact,Arial Narrow,sans-serif" fontWeight="900" fontSize="59" letterSpacing="-3">10</text><path d="M82 164h36" stroke={trim} strokeWidth="1.3" opacity=".82" /><path d="M63 44q37 15 74 0M63 53q37 14 74 0" fill="none" stroke={trim} strokeOpacity=".55" strokeWidth="1.8" /></g> : <text x="100" y={sponsorLines.length > 1 ? sponsorLines.length > 2 ? "102" : "108" : "114"} textAnchor="middle" fill={sponsorInk} stroke={sponsorInk === "#fffdf3" ? "#102019" : "#ffffff"} strokeOpacity=".2" strokeWidth=".25" paintOrder="stroke" fontFamily="Arial,sans-serif" fontWeight="750" fontSize={sponsorLines.length > 2 ? 8.3 : sponsorLines.length > 1 ? 9.4 : 10.5} letterSpacing=".01">
        {sponsorLines.map((line, index) => <tspan key={line + index} x="100" dy={index === 0 ? 0 : sponsorLines.length > 2 ? 8 : 9} textLength={sponsorPrintWidth(line)} lengthAdjust="spacingAndGlyphs">{line}</tspan>)}
      </text>}
    </g>
    </svg>;
}
function Clubhouse({ career, setCareer, setView }: { career: Career; setCareer: (career: Career) => void; setView: (view: View) => void }) {
  const club = getClub(career);
  const kitPatterns = career.kitPatterns ?? { home: "Stripes" as const, away: "Clean Block" as const, third: "Diagonal Motion" as const };
  const kitDesignDetails: KitDesignCollection = career.kitDesignDetails ?? {
    home: { collar: "Crew neck", sleeves: "Contrast cuffs", shorts: career.kit.home, socks: career.kit.home },
    away: { collar: "V-neck", sleeves: "Classic", shorts: career.kit.away, socks: career.kit.trim },
    third: { collar: "Polo collar", sleeves: "Shoulder flashes", shorts: career.kit.third, socks: career.kit.third },
  };
  const [notice, setNotice] = useState("");
  const [kitEditorOpen, setKitEditorOpen] = useState(false);
  const [focusedKit, setFocusedKit] = useState<"home" | "away" | "third">("home");
  const [kitSide, setKitSide] = useState<"front" | "back">("front");
  const [kitTool, setKitTool] = useState<"kit" | "patterns" | "colours" | "badge">("kit");
  const designOpen = career.kitCollectionSeason === 0 || (career.round > getSeasonWeekCount() && career.kitCollectionSeason !== career.season);
  const canEditKit = designOpen && !career.kitDesignReady;
  const kitChecks = ([["Home / away", career.kit.home, career.kit.away], ["Home / third", career.kit.home, career.kit.third], ["Away / third", career.kit.away, career.kit.third], ["Home / trim", career.kit.home, career.kit.trim]] as const).map(([label, a, b]) => ({ label, ...kitClash(a, b) }));
  const shirtSponsor = (club.sponsorContracts ?? []).find((contract) => contract.slot === "shirt")?.company ?? club.sponsor;
  const [badgeDraft, setBadgeDraft] = useState<ClubBadge>(() => club.badge ? structuredClone(club.badge) : { shape: "shield", emblem: "star", colors: [...club.colors], foundingYear: club.foundedYear ?? 1900 });
  useEffect(() => { setBadgeDraft(club.badge ? structuredClone(club.badge) : { shape: "shield", emblem: "star", colors: [...club.colors], foundingYear: club.foundedYear ?? 1900 }); }, [club.id]);
  const badgeNeedsReview = JSON.stringify(badgeDraft) !== JSON.stringify(club.badge ?? { shape: "shield", emblem: "star", colors: club.colors, foundingYear: club.foundedYear ?? 1900 });
  const updateKit = (key: keyof Career["kit"], value: string) => { if (canEditKit) setCareer({ ...career, kit: { ...career.kit, [key]: value } }); };
  const updatePattern = (key: "home" | "away" | "third", value: NonNullable<Career["kitPatterns"]>["home"]) => { if (canEditKit) setCareer({ ...career, kitPatterns: { ...kitPatterns, [key]: value } }); };
  const updateKitDetail = (key: KitVariant, field: keyof KitDesignDetails, value: string) => {
    if (!canEditKit) return;
    setCareer({ ...career, kitDesignDetails: { ...kitDesignDetails, [key]: { ...kitDesignDetails[key], [field]: value } } as KitDesignCollection });
  };
  const submitKitDesigns = () => {
    if (!canEditKit) return;
    const approved = submitKitDesignsToBoard(career);
    if (approved === career) { setNotice(club.boardTrust < 30 ? "The board has asked for stronger confidence before approving a new kit collection." : "Submit the collection after the final fixture and before the new season begins."); return; }
    setCareer(approved);
    setNotice("The board approved the home, away and third designs. Release the collection to the club superstore when ready.");
  };
  const updateBadge = (field: "shape" | "emblem" | "field" | "foundingYear", value: string | number) => {
    setBadgeDraft((current) => ({ ...current, [field]: field === "foundingYear" ? Number(value) : value } as ClubBadge));
  };
  const updateBadgeColor = (index: 0 | 1, value: string) => {
    setBadgeDraft((current) => { const colors: [string, string] = [...current.colors]; colors[index] = value; return { ...current, colors }; });
  };
  const submitBadgeForApproval = () => {
    if (!badgeNeedsReview) return;
    const next = structuredClone(career);
    const nextClub = getClub(next);
    if (nextClub.boardTrust < 40 || nextClub.supporterConfidence < 35) {
      setNotice("The board declined the badge proposal. It wants stronger confidence from the club and its supporters before changing the crest.");
      return;
    }
    const oldBadge = nextClub.badge;
    const majorChange = !oldBadge || oldBadge.shape !== badgeDraft.shape || oldBadge.emblem !== badgeDraft.emblem || oldBadge.field !== badgeDraft.field;
    nextClub.badge = structuredClone(badgeDraft);
    const supporterCost = majorChange ? 5 : 2;
    nextClub.supporterConfidence = Math.max(15, nextClub.supporterConfidence - supporterCost);
    nextClub.boardTrust = Math.max(15, nextClub.boardTrust - 1);
    setCareer(next);
    setNotice(`Board approved the new badge. Supporter confidence dipped by ${supporterCost} points while fans react to the identity change.`);
  };
  return <>
    <div className="clubhouse-grid" data-workspace="kits"><section className="panel kit-panel" data-kit-studio="true" data-kit-editor-open={kitEditorOpen ? "true" : "false"}><header className="kit-designer-masthead"><span className="kit-masthead-icon"><Shirt size={21} /></span><div className="kit-masthead-title"><h2>Kit Designer</h2><small>{club.name} · {career.season + 2025}/{String(career.season + 2026).slice(-2)}</small></div><div className="kit-masthead-club"><ClubCrest club={club} size="small" /><div><strong>{club.city}, {club.country}</strong></div></div>{kitEditorOpen && <button type="button" className="button button-secondary button-small kit-editor-close" onClick={() => setKitEditorOpen(false)}>Close editor <X size={14} /></button>}</header>{notice && <div className="inline-notice"><Check size={15} />{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}><X size={13} /></button></div>}
      <details className="kit-contrast-review"><summary>Kit colour checks · {kitChecks.filter(x => x.risk === "High").length} high-risk pairings</summary><p>Contrast is an advisory colour check. Patterns and opponent kits can change the matchday result.</p><div>{kitChecks.map(x => <article key={x.label}><strong>{x.label}</strong><span>{x.contrast == null ? "Unavailable" : x.contrast.toFixed(1) + ":1"}</span><b data-risk={x.risk}>{x.risk} risk</b></article>)}</div></details>
      <div className="kit-room-layout">
        <aside className="kit-tool-rail" aria-label="Kit design tools"><div className="kit-rail-heading"><span>DESIGN TOOLS</span><strong>{focusedKit === "home" ? "HOME KIT" : focusedKit === "away" ? "AWAY KIT" : "THIRD KIT"}</strong></div>
          <div className="kit-variant-switcher" role="group" aria-label="Choose kit to edit">{([['home', 'Home'], ['away', 'Away'], ['third', 'Third']] as const).map(([key, label]) => <button type="button" key={key} className={focusedKit === key ? 'active' : ''} aria-pressed={focusedKit === key} onClick={() => { setFocusedKit(key); setKitTool("kit"); }}>{label}</button>)}</div>
          <div className="kit-tool-tabs" role="tablist" aria-label="Design categories">{([['kit', 'Kit', Shirt], ['patterns', 'Pattern', Sparkles], ['colours', 'Colours', Palette], ['badge', 'Badge', BadgeCheck]] as const).map(([key, label, Icon]) => <button type="button" role="tab" key={key} aria-selected={kitTool === key} className={kitTool === key ? 'active' : ''} onClick={() => setKitTool(key)}><Icon size={16} /><span>{label}</span></button>)}</div>
          <div className="kit-tool-content" role="tabpanel">
            {kitTool === "kit" && <><label className="kit-control-label">Kit template<select className="compact-select" value={kitPatterns[focusedKit]} disabled={!canEditKit} onChange={(event) => updatePattern(focusedKit, event.target.value as KitPattern)}>{KIT_PATTERNS.map((pattern) => <option key={pattern}>{pattern}</option>)}</select></label><label className="kit-control-label">Collar style<select className="compact-select" value={kitDesignDetails[focusedKit].collar} disabled={!canEditKit} onChange={(event) => updateKitDetail(focusedKit, 'collar', event.target.value as KitDesignDetails['collar'])}><option>Crew neck</option><option>V-neck</option><option>Polo collar</option></select></label><label className="kit-control-label">Sleeve finish<select className="compact-select" value={kitDesignDetails[focusedKit].sleeves} disabled={!canEditKit} onChange={(event) => updateKitDetail(focusedKit, 'sleeves', event.target.value as KitDesignDetails['sleeves'])}><option>Classic</option><option>Contrast cuffs</option><option>Shoulder flashes</option><option>Raglan seams</option></select></label><div className="kit-colour-inputs kit-garment-colour-inputs"><label>Shorts colour<input aria-label="Shorts colour" type="color" value={kitDesignDetails[focusedKit].shorts} disabled={!canEditKit} onChange={(event) => updateKitDetail(focusedKit, 'shorts', event.target.value)} /></label><label>Socks colour<input aria-label="Socks colour" type="color" value={kitDesignDetails[focusedKit].socks} disabled={!canEditKit} onChange={(event) => updateKitDetail(focusedKit, 'socks', event.target.value)} /></label></div></>}
            {kitTool === "patterns" && <div className="kit-pattern-choices">{KIT_PATTERNS.map((pattern) => <button type="button" key={pattern} className={kitPatterns[focusedKit] === pattern ? 'active' : ''} disabled={!canEditKit} onClick={() => updatePattern(focusedKit, pattern)}><i className={`pattern-swatch pattern-${pattern.toLowerCase().replaceAll(' ', '-')}`} /><span>{pattern}</span></button>)}</div>}
            {kitTool === "colours" && <><KitColourPalette label="Primary shirt colour" value={career.kit[focusedKit]} disabled={!canEditKit} onChange={(value) => updateKit(focusedKit, value)} /><KitColourPalette label="Trim colour" value={career.kit.trim} disabled={!canEditKit} onChange={(value) => updateKit('trim', value)} /></>}
            {kitTool === "badge" && <div className="kit-badge-tool"><ClubCrest club={club} size="large" /><div><strong>{club.name} crest</strong><span>Official club badge</span><small>Badge proportions are scaled to the shirt chest.</small></div><div className="kit-sponsor-mark"><span>SHIRT PARTNER</span><strong>{shirtSponsor}</strong></div></div>}
          </div>
        </aside>
        <div className="kit-collection-board" aria-label="Home, away and third kit previews">
          <div className="kit-view-toggle" role="group" aria-label="Choose garment view"><span>GARMENT VIEW</span>{([['front', 'Front'], ['back', 'Back']] as const).map(([side, label]) => <button type="button" key={side} className={kitSide === side ? "active" : ""} aria-pressed={kitSide === side} onClick={() => setKitSide(side)}>{label}</button>)}</div>
          {([['home', 'HOME'], ['away', 'AWAY'], ['third', 'THIRD']] as const).map(([key, label]) => <article className={`kit-card ${focusedKit === key ? 'kit-card-focused' : ''}`} key={key}>
            <button type="button" className="kit-art-button" onClick={() => { setFocusedKit(key); setKitTool("kit"); setKitEditorOpen(true); }} aria-label={`Edit ${label.toLowerCase()} kit`} aria-pressed={focusedKit === key}>
              <KitShirt club={club} color={career.kit[key]} trim={career.kit.trim} pattern={kitPatterns[key]} sponsor={shirtSponsor} edition={label} details={kitDesignDetails[key]} viewSide={kitSide} />
              <span className="kit-edit-ribbon">{kitEditorOpen && focusedKit === key ? 'SELECTED' : 'EDIT KIT'}</span>
            </button>
            <div className="kit-card-caption"><strong>{label} KIT</strong><small>{key === 'home' ? 'THE COLOURS OF HOME' : key === 'away' ? 'MADE FOR THE ROAD' : 'A DIFFERENT SIDE'}</small></div>
          </article>)}
        </div>
        <aside className="kit-detail-rail"><div className="kit-rail-heading"><span>KIT DETAILS</span><strong>{club.name}</strong></div><div className="kit-mini-preview" aria-label="Three kit previews">{([['home', 'HOME'], ['away', 'AWAY'], ['third', 'THIRD']] as const).map(([key, label]) => <button type="button" key={key} className={focusedKit === key ? 'active' : ''} aria-label={`Edit ${label.toLowerCase()} kit`} onClick={() => { setFocusedKit(key); setKitTool("kit"); }}><KitShirt club={club} color={career.kit[key]} trim={career.kit.trim} pattern={kitPatterns[key]} sponsor={shirtSponsor} edition={`${label}-mini`} details={kitDesignDetails[key]} /><span>{label}</span></button>)}</div><div className="kit-detail-season"><span>COLLECTION</span><strong>{career.season + 2025}/{String(career.season + 2026).slice(-2)}</strong></div><label className="kit-name-field">Kit name<input value={`${focusedKit === "home" ? "Home" : focusedKit === "away" ? "Away" : "Third"} Kit ${career.season + 2025}/${String(career.season + 2026).slice(-2)}`} readOnly aria-label="Kit name" /></label><div className="kit-sponsor-card"><span>SHIRT SPONSOR</span><strong>{shirtSponsor}</strong><small>Scaled to fit the shirt chest</small></div><div className="kit-detail-description"><span>DESIGN NOTE</span><p>{kitPatterns[focusedKit]} · {kitDesignDetails[focusedKit].collar} · {kitDesignDetails[focusedKit].sleeves}</p></div><p className="kit-edit-window-note">{canEditKit ? 'Design the full collection, then send it to the board.' : 'The design room opens after the final match. Your current collection remains active.'}</p></aside>
      </div>
      <KitDesignIdeas club={club} sponsor={shirtSponsor} edition={focusedKit} details={kitDesignDetails[focusedKit]} selected={kitPatterns[focusedKit]} color={career.kit[focusedKit]} trim={career.kit.trim} disabled={!canEditKit} onSelect={(pattern) => updatePattern(focusedKit, pattern)} />
      <div className="kit-release-row"><div className="kit-room-status"><span className={designOpen ? 'kit-room-open' : ''}><Shirt size={14} /> {designOpen ? career.kitCollectionSeason === 0 ? 'APPOINTMENT DESIGN WINDOW' : 'PRE-SEASON DESIGN WINDOW' : `SEASON ${career.season} COLLECTION`}</span><small>{designOpen ? career.kitDesignReady ? 'Board approved. Release the new collection to the club superstore.' : 'Finish the home, away and third shirts, then submit designs to the board.' : 'Design opens after the final match. The current collection stays with the squad through this season.'}</small></div>{designOpen && !career.kitDesignReady && <button type="button" className="button button-primary button-small kit-launch" onClick={submitKitDesigns}>Submit designs to board <Building2 size={15} /></button>}{designOpen && career.kitDesignReady && <button type="button" className="button button-primary button-small kit-launch" onClick={() => { const next = launchKitCollection(career); if (next !== career) { setCareer(next); setNotice('Collection released to the club superstore. ' + MONEY(getClub(next).balance - club.balance) + ' in sales revenue has been added.'); } }}>Release to club superstore <Shirt size={15} /></button>}{career.kitCollectionSeason === career.season && <div className="kit-launched"><Check size={14} /> Collection launched. Kit sales have been added to club finances.</div>}</div>
      </section></div></>;
}

function FacilityOverviewRow({ icon: Icon, name, detail, level, maximum = 20 }: { icon: LucideIcon; name: string; detail: string; level: number; maximum?: number }) {
  return <div className="facility-row"><span className="facility-icon"><Icon size={17} /></span><div className="facility-copy"><strong>{name}</strong><small>{detail}</small><span className="facility-level-track" role="progressbar" aria-label={`${name} level`} aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={level}><i style={{ width: `${Math.min(100, level / maximum * 100)}%` }} /></span></div><div className="facility-level"><strong>{level}<small> / {maximum}</small></strong><small>LEVEL</small></div></div>;
}

function InterviewFlow({ career, setCareer, onAppointed }: { career: Career; setCareer: (career: Career) => void; onAppointed?: () => void }) {
  const interview = career.pendingJobInterview;
  const [offerWage, setOfferWage] = useState(0);
  const [offerYears, setOfferYears] = useState(2);
  useEffect(() => {
    if (interview) document.getElementById("manager-interview")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [interview?.clubId, interview?.status]);
  if (!interview || interview.status === "appointed") return null;
  const club = career.clubs.find((item) => item.id === interview.clubId) ?? getClubDirectoryProfile(career, interview.clubId);
  const questions = getJobInterviewQuestions(career);
  const question = questions[interview.questionIndex];
  const finishAppointment = () => {
    const next = applyForJob(career, interview.clubId);
    if (next !== career) { setCareer(next); if (next.clubId === interview.clubId && !next.pendingJobInterview) onAppointed?.(); }
  };
  return <section id="manager-interview" className="panel job-interview-panel" aria-live="polite">
    {interview.status === "under-review" && <div className="job-interview-result"><Clock3 size={20} /><div><strong>Application under review</strong><span>The board expects to respond by {interview.reviewDate}. Advance the calendar to receive its decision.</span></div></div>}
    <div className="job-interview-heading"><div><p className="eyebrow">BOARD INTERVIEW · {club?.country.toUpperCase()}</p><h2>{club ? `${getReadableClubLabel(career, club.id, club.name)} · ${club.city}` : "Manager interview"}</h2><span>Questions about your record, approach and what you can bring to the club.</span></div><strong>{interview.status === "in-progress" ? `${Math.min(interview.questionIndex + 1, 10)} / 10` : `${interview.score ?? 0} / 100`}</strong></div>
    {interview.status === "in-progress" && question && <><div className="job-interview-progress"><span style={{ width: `${Math.min(100, interview.questionIndex * 10)}%` }} /></div><p className="job-interview-question">{interview.questionIndex + 1}. {question.prompt}</p><div className="job-interview-answers">{question.options.map((option, index) => <button type="button" key={option.label} onClick={() => setCareer(answerJobInterviewQuestion(career, index))}>{option.label}<ChevronRight size={15} /></button>)}</div>
      <WrittenConversation key={interview.questionIndex} context="job" question={question.prompt}
        onSubmit={(text, followUp) => setCareer(answerJobInterviewQuestion(career, 0, text, followUp))} /></>}
    {interview.status === "shortlisted" && <div className="job-interview-result"><BadgeCheck size={20} /><div><strong>Your application has been shortlisted.</strong><span>The club reviewed your record and would like to interview you before making a decision.</span></div><button type="button" className="button button-primary" onClick={() => setCareer(startJobInterview(career, interview.clubId))}>Begin interview</button></div>}
    {interview.status === "not-shortlisted" && <div className="job-interview-result is-unsuccessful"><AlertTriangle size={19} /><div><strong>The club has not shortlisted this application.</strong><span>The board selected other candidates after reviewing your experience and the club’s expectations.</span></div><button type="button" className="button button-secondary" onClick={() => setCareer({ ...career, pendingJobInterview: null })}>Return to vacancies</button></div>}
    {interview.status === "offered" && interview.offer && <div className="job-interview-result"><div><strong>Contract Negotiation</strong><span>Offer · £{interview.offer.weeklyWage.toLocaleString()}/week · {interview.offer.years} years</span><span>Club compensation · £{interview.offer.compensation.toLocaleString()}</span><label>Weekly Wage<input type="number" min={250} step={250} value={offerWage || interview.offer.weeklyWage} onChange={e => setOfferWage(Number(e.target.value))} /></label><label>Term<select value={offerYears} onChange={e => setOfferYears(Number(e.target.value))}>{[1,2,3].map(y => <option key={y} value={y}>{y} years</option>)}</select></label>{interview.offer.response && <span role="status">{interview.offer.response}</span>}</div><button className="button button-secondary" onClick={() => setCareer(negotiateManagerOffer(career, offerWage || interview.offer!.weeklyWage, offerYears))}>Propose Terms</button></div>}
    {interview.status === "offered" && <div className="job-interview-result"><BadgeCheck size={20} /><div><strong>The board would like to offer you the role.</strong><span>Your interview score was {interview.score}/100. Accepting will create a contract and a new career appointment.</span></div><button type="button" className="button button-primary" onClick={finishAppointment}>Accept contract</button><button type="button" className="button button-secondary" onClick={() => setCareer(declineJobInterviewOffer(career))}>Decline</button></div>}
    {interview.status === "unsuccessful" && <div className="job-interview-result is-unsuccessful"><AlertTriangle size={19} /><div><strong>The club has decided not to offer a contract.</strong><span>Interview score: {interview.score}/100. You can apply to another suitable opening.</span></div><button type="button" className="button button-secondary" onClick={() => setCareer({ ...career, pendingJobInterview: null })}>Return to vacancies</button></div>}
    {interview.status === "closed" && <div className="job-interview-result is-unsuccessful"><div><strong>The vacancy has closed.</strong><span>The club has appointed another manager. Your application remains in your record.</span></div><button type="button" className="button button-secondary" onClick={() => setCareer({ ...career, pendingJobInterview: null })}>Return to vacancies</button></div>}
    {interview.status === "declined" && <div className="job-interview-result"><div><strong>You declined the offer.</strong><span>Your application remains in your career record; you can approach another club.</span></div><button type="button" className="button button-secondary" onClick={() => setCareer({ ...career, pendingJobInterview: null })}>Return to vacancies</button></div>}
  </section>;
}

function managerSeasonLabel(season: number) {
  const start = 2026 + season - 1;
  return `${start}/${String(start + 1).slice(-2)}`;
}

function managerOrdinal(position: number) {
  const ending = position % 100;
  const suffix = ending >= 11 && ending <= 13 ? "th" : position % 10 === 1 ? "st" : position % 10 === 2 ? "nd" : position % 10 === 3 ? "rd" : "th";
  return `${position}${suffix}`;
}

function ManagerCareerPage({ career, setCareer, setView }: { career: Career; setCareer: (career: Career) => void; setView: (view: View) => void }) {
  const [purchaseClubId, setPurchaseClubId] = useState("");
  const [careerTab, setCareerTab] = useState<"record" | "ownership" | "world">("record");
  const appointments = [...(career.managerCareerHistory ?? [])].reverse();
  const trackedAppointments = appointments.filter((appointment) => appointment.matches > 0);
  const matches = trackedAppointments.reduce((sum, appointment) => sum + appointment.matches, 0);
  const wins = trackedAppointments.reduce((sum, appointment) => sum + appointment.wins, 0);
  const draws = trackedAppointments.reduce((sum, appointment) => sum + appointment.draws, 0);
  const losses = trackedAppointments.reduce((sum, appointment) => sum + appointment.losses, 0);
  const winRate = matches ? Math.round(wins / matches * 100) : 0;
  const titles = appointments.flatMap((appointment) => appointment.seasons).filter((season) => season.champion).length;
  const promotions = appointments.flatMap((appointment) => appointment.seasons).filter((season) => season.promoted).length;

  return <div className="manager-career-page">
    <SectionHeading kicker="THE MANAGER’S JOURNEY" title="Manager career" detail={career.unemployed ? "Choose your next appointment and carry your record into a new dressing room." : "Your appointments, results and league campaigns are saved with this career."} action={!career.unemployed ? <button className="button button-secondary" onClick={() => setView("overview")}><Home size={14} /> Return to club</button> : undefined} />
    <nav className="scouting-desk-tabs" aria-label="Career sections">{([["record", "Career Record"], ["ownership", "Ownership Options"], ["world", "World Managers"]] as const).map(([id,label]) => <button key={id} type="button" className={careerTab === id ? "active" : ""} onClick={() => setCareerTab(id)}>{label}</button>)}</nav>
    <section className="manager-career-summary" aria-label="Manager career summary">
      <div><span>APPOINTMENTS</span><strong>{appointments.length}</strong><small>{appointments.filter((appointment) => appointment.endSeason === null).length ? "Current role included" : "Across this career"}</small></div>
      <div><span>MANAGED MATCHES</span><strong>{matches.toLocaleString("en-GB")}</strong><small>{wins} W · {draws} D · {losses} L</small></div>
      <div><span>WIN RATE</span><strong>{winRate}%</strong><small>Across recorded matches</small></div>
      <div><span>CAREER CLUBS</span><strong>{new Set(appointments.map(a => a.clubId)).size}</strong><small>Distinct appointments</small></div>
      <div><span>LEAGUE TITLES</span><strong>{titles}</strong><small>Season finishes saved</small></div>
      <div><span>PROMOTIONS</span><strong>{promotions}</strong><small>League movement earned</small></div>
    </section>
    {careerTab === "ownership" && <section className="panel manager-earnings-panel"><p className="eyebrow">CAREER OPTIONS</p><h2>Become a Club Owner</h2><p>Fund due diligence from personal savings, negotiate with the sellers and seek league approval. Completing a purchase ends your managerial appointment.</p>
      {!career.managerTakeover ? <label>Club to acquire<select className="field-select" value={purchaseClubId} onChange={event => setPurchaseClubId(event.target.value)}><option value="">Choose a club</option>{career.clubs.map(club => <option key={club.id} value={club.id}>{club.name} · {club.country} · {MONEY(getClubAcquisitionPrice(career, club.id))}</option>)}</select></label> : <div><strong>{career.clubs.find(club => club.id === career.managerTakeover?.clubId)?.name}</strong><p>Stage · {career.managerTakeover.stage} · {career.managerTakeover.decision}</p><p>Due diligence cost {MONEY(career.managerTakeover.reviewCost)} · Cash {MONEY(career.managerTakeover.report.cash)} · Debt {MONEY(career.managerTakeover.report.debt)}</p><ul>{career.managerTakeover.report.findings.map(f => <li key={f.label}>{f.label} · {f.severity} risk — {f.detail}</li>)}</ul></div>}
      {!career.managerTakeover && purchaseClubId && <><p>Asking price {MONEY(getClubAcquisitionPrice(career, purchaseClubId))}</p><button className="button button-primary" disabled={Boolean(career.activeMatch) || (career.managerEarnings?.balance ?? 0) < Math.max(250000, Math.ceil(getClubAcquisitionPrice(career, purchaseClubId) * .004 / 100000) * 100000)} onClick={() => setCareer(openManagerTakeover(career, purchaseClubId))}>Open due diligence</button></>}
      {career.managerTakeover?.stage === "review" && <button className="button button-primary" onClick={() => setCareer(offerManagerTakeover(career, Math.ceil(career.managerTakeover!.price * 1.12)))}>Submit offer at seller expectation</button>}
      {career.managerTakeover?.stage === "offered" && <button className="button button-primary" onClick={() => setCareer(approveManagerTakeover(career))}>Request league approval</button>}
      {career.managerTakeover?.stage === "approved" && <button className="button button-primary" onClick={() => { const next = completeManagerTakeover(career); if (next !== career) { setCareer(next); setView("ownership"); } }}>Complete acquisition</button>}
      {career.managerTakeover?.stage === "rejected" && <button className="button button-secondary" onClick={() => setCareer({ ...career, managerTakeover: undefined })}>Close rejected proposal</button>}
    </section>}
    {careerTab === "record" && <><section className="panel career-results"><h2>Career Results</h2><div className="career-result-bar" aria-label={wins + " wins, " + draws + " draws, " + losses + " losses"}><i style={{flex: wins}}/><i style={{flex: draws}}/><i style={{flex: losses}}/></div><p>Wins {wins} · Draws {draws} · Losses {losses}</p><button className="button button-secondary" onClick={() => setView("jobs")}>Explore Worldwide Jobs</button></section>
    <section className="manager-appointments" aria-label="Career appointments">
      <div className="manager-appointments-heading"><div><p className="eyebrow">CAREER FILE</p><h2>Appointments & seasons</h2></div><span>{appointments.length} appointment{appointments.length === 1 ? "" : "s"}</span></div>
      {!appointments.length && <div className="manager-empty-state"><BriefcaseBusiness size={20} /><p>Your managerial record will appear here after your first season.</p></div>}
      {appointments.map((appointment: ManagerCareerAppointment) => {
        const club = career.clubs.find((item) => item.id === appointment.clubId);
        const active = appointment.endSeason === null;
        const displayLeagueId = active ? club?.leagueId ?? appointment.leagueId : appointment.leagueId;
        const displayLeagueName = [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].find((league) => league.id === displayLeagueId)?.name ?? displayLeagueId;
        const tracked = appointment.matches > 0;
        const status = active ? "IN POST" : appointment.endReason === "Dismissed" ? "DISMISSED" : appointment.endReason === "Contract Expired" ? "CONTRACT ENDED" : appointment.endReason === "Moved" ? "MOVED ON" : "PAST ROLE";
        return <article className={`manager-appointment-card ${active ? "is-active" : ""}`} key={appointment.id}>
          <div className="manager-appointment-header">
            {club ? <ClubCrest club={club} size="normal" /> : <span className="manager-club-monogram">{appointment.clubName.slice(0, 2).toUpperCase()}</span>}
            <div className="manager-appointment-club"><p className="eyebrow">{appointment.country} · {displayLeagueName}</p><h3>{getReadableClubLabel(career, appointment.clubId, appointment.clubName)}</h3><span>{appointment.city} · {managerSeasonLabel(appointment.startSeason)}{active ? "–Present" : `–${managerSeasonLabel(appointment.endSeason ?? appointment.startSeason)}`}</span></div>
            <span className={`manager-appointment-status ${active ? "current" : ""}`}>{status}</span>
          </div>
          {appointment.contract && <div className="manager-contract-detail"><span>MANAGER CONTRACT</span><strong>{MONEY(appointment.contract.weeklyWage)} / week <i>·</i> through {managerSeasonLabel(appointment.contract.endSeason)}</strong><small>Board objective · finish in the top {appointment.contract.targetPosition}</small></div>}
          <div className="manager-appointment-stats">
            <div><strong>{tracked ? appointment.matches : "—"}</strong><span>Matches</span></div>
            <div><strong>{tracked ? `${appointment.wins}–${appointment.draws}–${appointment.losses}` : "—"}</strong><span>W–D–L</span></div>
            <div><strong>{appointment.seasons.length}</strong><span>Seasons</span></div>
            <div><strong>{appointment.seasons.filter((season) => season.champion).length}</strong><span>Titles</span></div>
          </div>
          {appointment.seasons.length ? <div className="manager-season-records">{[...appointment.seasons].reverse().map((season) => <div className="manager-season-record" key={`${appointment.id}-${season.season}`}>
            <strong>{managerSeasonLabel(season.season)}</strong><span>{season.leagueName}</span><b>{managerOrdinal(season.position)} <small>/ {season.clubCount}</small></b><span>{season.recordTracked ? `${season.wins}W · ${season.draws}D · ${season.losses}L` : `${season.wins} wins recorded`} · {season.points} pts</span><span className="manager-season-honours">{season.champion ? "Champions" : season.promoted ? "Promoted" : season.relegated ? "Relegated" : ""}</span>
          </div>)}</div> : <p className="manager-appointment-note">Appointment begins in {managerSeasonLabel(appointment.startSeason)}. League record will be added when the season closes.</p>}
          {!active && appointment.endReason === "Dismissed" && <p className="manager-appointment-note manager-departure-note">Dismissed during {managerSeasonLabel(appointment.endSeason ?? appointment.startSeason)}{appointment.endRound ? ` · round ${appointment.endRound}` : ""}. The board pressure was driven by results, confidence and dressing-room conditions.</p>}
          {!active && appointment.endReason === "Contract Expired" && <p className="manager-appointment-note manager-departure-note">The board did not offer a new deal after its season review. The appointment ended in {managerSeasonLabel(appointment.endSeason ?? appointment.startSeason)}.</p>}
        </article>;
      })}
    </section>
    </>}
    {careerTab === "world" && <section className="panel archive-panel"><div className="archive-panel-heading"><div><p className="eyebrow">LIVING FOOTBALL WORLD</p><h2>AI Manager Careers</h2></div><BriefcaseBusiness size={18} /></div>
      {Object.values(career.aiManagerCareers ?? {}).length ? Object.values(career.aiManagerCareers ?? {}).sort((a, b) => b.reputation - a.reputation).map(manager => <details className="archive-record-list" key={manager.id}><summary>{manager.name} · {manager.status} · Reputation {manager.reputation}</summary><p>{manager.tacticalPreference} · {manager.qualifications.join(", ") || "No recorded qualifications"}</p>{manager.spells.map((spell, index) => <div className="network-row" key={index}><strong>{spell.clubName}</strong><span>Season {spell.startSeason}–{spell.endSeason ?? "Present"} · {spell.wins}W {spell.draws}D {spell.losses}L · {spell.matches ? Math.round(spell.wins / spell.matches * 100) : 0}% wins</span><small>{spell.titles.length} titles · {spell.promotions} promotions · {spell.youthDebuts.length} youth debuts · {spell.transferIds.length} signings · {spell.endReason ?? "In post"}</small></div>)}</details>) : <p className="archive-data-note">AI manager records appear as clubs play competitive matches.</p>}
    </section>}
  </div>;
}

function handleCareerNavigation(setView: (view: View) => void) {
  useEffect(() => {
    const listener = (event: Event) => {
      const target = (event as CustomEvent<string>).detail as View;
      if (NAV_ITEMS.some((item) => item.id === target)) setView(target);
    };
    document.addEventListener("the-club-view", listener);
    return () => document.removeEventListener("the-club-view", listener);
  }, [setView]);
}



