import { getOwnerStaffShortlist } from "./ownership-shortlist";
import { getBackgroundPlayerProfile } from "./game";
import { playerFootballQuality } from "./squad-quality";
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import type { StaffMember } from "./world-staff-database";
import { chemistryPitchLineWidth, getChemistryPitchPairKeys } from "./tactical-chemistry-links";
import { getStadiumSeatPalette } from "./stadium-seat-colors";
import { compareDetailedPositionOrder, DETAILED_POSITION_ORDER } from "./detailed-position-order";
import {
  type Career,
  type AIClubTactics,
  type FootballStyle,
  type TacticalPhasePlan,
  type MatchPreparationPlan,
  type LiveMatchAction,
  type MatchEvent,
  type LeagueSeasonArchive,
  acceptSponsor,
  applyForJob,
  applyForManagerJob,
  reviewManagerApplications,
  answerJobInterviewQuestion,
  appointOwnerManager,
  advanceOwnerManagerInterview,
  startOwnerManagerInterview,
  addCalendarDays,
  getNextFixture,
  advanceCareerDays,
  advanceCareerCalendarDay,
  advanceTransferDeadline,
  advanceToNextCalendarEvent,
  appointClubCaptain,
  appointViceCaptain,
  beginNextSeason,
  calculateSeasonAwards,
  calculateManagerSeasonAwards,
  CLUB_BADGE_EMBLEMS,
  CLUB_BADGE_FIELDS,
  CLUB_OPTIONS,
  CLUB_RESPONSIBILITY_DEFINITIONS,
  createMatchRandom,
  chooseAIManagerTeamTalk,
  CLUB_BADGE_SHAPES,
  commissionStaffCourse,
  requestStaffCourse,
  resolveStaffCareerRequest,
  getClubProfessionalStandards,
  getManagerProfessionalDevelopmentId,
  getStaffCourseOptions,
  buyPlayer,
  branchCareerTimeline,
  createCareer,
  getCareerFixture,
  getContinentalCupPlayerHistory,
  getDomesticCupPlayerHistory,
  createCareerId,
  createOwnershipCareer,
  loadOwnershipMarketCountry,
  dismissOwnerManager,
  getAreaScoutingCost,
  getAreaScoutingCrew,
  getAreaScoutingDaysRemaining,
  getAreaScoutingDuration,
  getAreaScoutingLeadLimit,
  getAreaScoutingRegionalExpertise,
  getNextTransferDeadline,
  getJobInterviewQuestions,
  getManagerJobVacancies,
  startJobInterview,
  startAreaScouting,
  toggleScoutingShortlist,
  acquireOwnershipClub,
  startOwnershipDueDiligence,
  submitOwnershipTakeoverOffer,
  getClubAcquisitionPrice,
  getClubMarketValue,
  getOwnershipNetWorth,
  getOwnershipOutstandingDebt,
  getOwnershipBorrowingLimit,
  getOwnershipLoanTerms,
  getOwnershipTakeoverLoanTerms,
  getOwnershipTakeoverReadiness,
  reviewOwnershipTakeover,
  investOwnerCapital,
  sellOwnershipClub,
  setOwnershipMandate,
  endManagerLeaveEarly,
  estimateStadiumCommercialIncome,
  estimateMatchdayGate,
  expectedMatchGoalsPer90,
  getWidePassThrowIn,
  buildWidePassThrowIn,
  simulateGoalsFromMatchPower,
  fundSupporterInitiative,
  fundLocalFootballPathways,
  generateInternationalFixtures,
  generateFixtures,
  getInternationalCallups,
  getInternationalTables,
  getAcademyPlayers,
  getLocalFootballPathwayEffects,
  getLocalFootballProgrammeLevel,
  developLocalFootballProgramme,
  getScoutingCost,
  getScoutingAssignment,
  getScoutingDaysRemaining,
  getScoutingReport,
  getYouthRegistrationEligibility,
  getYouthGuardianConsent,
  requestYouthGuardianConsent,
  getPlayerTrial,
  getPlayerTrialDaysRemaining,
  getClubBadgeDesign,
  getManagedMatchPlayerRatings,
  getManagedGoalReplayActions,
  getLiveWireEntries,
  getTacticalCarryTackleChance,
  resolveCarryChallenge,
  getLiveFixtureScore,
  isLiveFixtureComplete,
  getMatchdayLiveWireEntries,
  getManagedMatchDuration,
  isManagedMatchComplete,
  formatMatchMinute,
  getSetPieceMatchEffects,
  getSetPiecePlan,
  getSetPieceDutyTaker,
  getTeamTalkPerformanceAdjustment,
  getTeamTalkStatement,
  MANAGER_TEAM_TALK_OPTIONS,
  setManagedMatchTeamTalk,
  setManagedMatchPostTalk,
  getFormationSlots,
  getLineupPositionReport,
  getYouthCandidates,
  simulateInternationalWindow,
  getBoardPressureSignals,
  getCurrentBoardAgenda,
  getContractDemand,
  getTransferDemand,
  canOpenContractTalks,
  getClubProjectProgress,
  getClubResponsibilities,
  getClubDNAStatus,
  getResponsibilityEffects,
  getResponsibilityOptions,
  getLeadershipDynamics,
  getTacticalChemistry,
  getManagerBriefing,
  getManagerInbox,
  getRequiredManagerInboxActions,
  getNewsroomArchive,
  getUnreadManagerInboxCount,
  markAllManagerInboxRead,
  markManagerInboxRead,
  setManagerInboxDelegation,
  respondToPressConference,
  resolveContractReview,
  resolveClubTransferBid,
  makeManagerPromise,
  requestManagerLeave,
  getMatchPreparation,
  getOppositionScoutingAssignment,
  getOppositionScoutingDaysRemaining,
  getMatchdaySubstitutionOptions,
  getSubstitutionMatchPowerChange,
  getLiveMatchFatiguePowerAdjustment,
  getTacticalPressingWorkload,
  getLiveMatchSubstitutionOptions,
  MATCH_PREPARATION_PLANS,
  getClubFacilityUpgradeCost,
  getClubFinancialForecast,
  getSupporterApproval,
  getSquadSuccessionPlan,
  getSupporterInitiativeCost,
  getStandardTicketPrice,
  getClubSackingPoint,
  getClubArchive,
  getClubDirectoryProfile,
  getLeagueSeasonHistory,
  getClubSeasonDocumentary,
  getClub,
  getFinancialComplianceReport,
  getReadableClubLabel,
  getClubMatchStrength,
  getQuickMatchInputs,
  getMatchFormationPoints,
  getTacticalPressInterceptionChance,
  getLivePassExecutionErrorChance,
  getMatchKickoffFormationPoints,
  assignMatchFormationSlots,
  rankLivePassCandidates,
  getTacticalPossessionActionCount,
  getMatchShapeReadiness,
  getMatchShapeMetrics,
  isOffsideAtPass,
  isMatchPenaltyAreaContact,
  shouldPlayMatchAdvantage,
  buildMatchAdvantageReturnFreeKick,
  findMatchAdvantageReturnIndex,
  getMatchPenaltyExpectedGoals,
  resolveMatchPenaltyOutcome,
  buildMatchPenaltyKick,
  resolveMatchFoulContact,
  sampleLiveMatchFoulCount,
  getAIManagerStartingXI,
  getCurrentLeague,
  getActivePlayerLoans,
  getPlayerLoanMonitoringReport,
  getLoanDestinationOptions,
  exercisePlayerLoanPurchaseOption,
  simulateAIDomesticYouthLoans,
  hireStaff,
  releaseStaff,
  getSeasonWeekCount,
  isSeasonComplete,
  getSecondHalfDirectiveEffects,
  getSecondHalfMatchupPowers,
  getTable,
  hasActiveFinancialRegistrationEmbargo,
  getTransferRumours,
  getUserPlayers,
  getPlayerTrainingSummary,
  getPlayerRelationshipMemory,
  getPlayerConditionModifier,
  getPlayerRoleAssessment,
  getPlayerRoleOptions,
  getPlayerRolePreferences,
  getPlayerPositionPreferences,
  getPlayerDetailedPositions,
  getPlayerPositionProficiency,
  getPositionConversionAssessment,
  getCoachPositionConversionRecommendation,
  getPositionConversionPlayerFeedback,
  runAIPositionDevelopmentWeek,
  runAIPlayerTrainingWeek,
  getPlayerFootProfile,
  getPlayerTrainingOptions,
  setPlayerPositionPreference,
  setPlayerPositionTrainingIntensity,
  setPlayerPrimaryPosition,
  setPlayerRolePreference,
  getPlayerInstructionAssessment,
  getPlayerInstructionMatchImpact,
  getPlayerIndividualInstructionOptions,
  launchKitCollection,
  submitKitDesignsToBoard,
  normalizeCareer,
  playMatchday,
  startManagedMatch,
  advanceManagedMatch,
  addManagedMatchSubstitution,
  applyLiveMatchShout,
  applyLiveMatchTactics,
  setManagedMatchDirective,
  setSetPieceSelection,
  setSetPieceDutyPlayer,
  finishManagedMatch,
  validateMatchdayManagementPlan,
  proposeClubProject,
  setHomeTicketPrice,
  SUPPORTER_INITIATIVES,
  negotiatePlayerContract,
  negotiatePlayerLoan,
  negotiateTransferOffer,
  resolveBoardAgenda,
  promoteYouth,
  renewContract,
  setYouthTraining,
  setPlayerTraining,
  setPlayerRole,
  setPlayerIndividualInstruction,
  saveTacticalSystem,
  loadTacticalSystem,
  deleteTacticalSystem,
  editPlayerAttribute,
  setPlayerInLineupSlot,
  setClubResponsibility,
  setClubTrainingCulture,
  scoutPlayer,
  startPlayerTrial,
  signYouthPlayer,
  squadLevelForAge,
  setPlayerSelection,
  endPlayerLoan,
  setMatchPreparation,
  commissionOppositionScouting,
  sponsorProposal,
  startStadiumProject,
  selectAIManagerStyle,
  tacticalStyleAdvantage,
  upgradeClubFacility,
} from "./game";
import { getWorldPlayerDetails, getWorldPlayerCounts, getWorldPlayerName, getWorldSquadDepth, listWorldPlayersForClub, searchWorldDatabase, WORLD_PLAYER_COUNT, WORLD_PLAYER_COUNTRIES } from "./world-database";
import { calculatePlayerMarketValue } from "./player-economy";
import { ENGLISH_CLUB_SEEDS, ENGLISH_LEAGUES, isKnownRealEnglishClubName, leagueDefinition } from "./league-pyramid";
import { HISTORICAL_REGIONAL_LEAGUES, getPreCareerContinentalHistory, getPreCareerCountryHistory, getPreCareerCupHistory, type HistoricalPlayerSeasonStat } from "./historical-football";
import { deriveLeagueSeasonRecordBook } from "./league-records";
import { WORLD_CITY_NAMES_BY_COUNTRY, WORLD_COUNTRIES, WORLD_CLUB_COUNT, WORLD_CLUB_SEEDS, WORLD_LEAGUES, worldClubCityAnchor } from "./world-leagues";
import { simulateBackgroundWorldSeason, simulateWorldCountrySeason } from "./world-season-simulation";
import { createPlayerPortraitRegistry, getPlayerFace, getPlayerPhotoPortrait, getPlayerPhotoPortraitPoolSize, isPlayerPortraitUnlocked } from "./player-faces";
import { getNewsStoryPlayerIds } from "./news-entities";
import { getPlayerNameParts, hasLocalizedPlayerNamePool, isPlayerNameCompatible } from "./player-names";
import { getPreCareerLeagueHistory, getPreCareerPlayerSeason } from "./historical-football";
import { countWorldStaff, searchWorldStaff, WORLD_STAFF_COUNT, STAFF_ROLES } from "./world-staff-database";
import { formatGameCurrency, formatGameDistance } from "./game-settings";
import { summarizeCareerSave } from "./career-save-store";
import { FACILITY_DESIGNS, campusPlotIsOwned, defaultFacilityPlan, facilityBuildFactor, facilityLayoutChangeCost, facilityRevenueFactor, facilitySiteHasCollision, getStadiumLandAccessRoads, getStadiumLandParcel, normalizeFacilityPlan, siteParcelAcquisitionCost, STADIUM_LAND_PARCEL_OFFSET, STADIUM_LAND_PARCEL_SHORT, STADIUM_LAND_PARCEL_LONG } from "./stadium-facilities";
import { CORNER_STAND_DESIGN_OPTIONS, STAND_DESIGN_OPTIONS, STAND_STRUCTURES, defaultStandDesigns, defaultStandFacades, getMatchedCornerTierBands, getStandBuildCost, getStandTierChangeCost, standCapacityFactor } from "./stadium-designs";

function assertLeagueArchiveReconciles(archive: LeagueSeasonArchive) {
  assert.ok(archive.results, `${archive.leagueName} stores its final match results`);
  const stats = archive.table.map(() => ({ played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }));
  for (const [round, homeIndex, awayIndex, homeGoals, awayGoals] of archive.results!) {
    assert.ok(round >= 1);
    assert.ok(homeIndex >= 0 && homeIndex < archive.table.length);
    assert.ok(awayIndex >= 0 && awayIndex < archive.table.length);
    assert.notEqual(homeIndex, awayIndex);
    const home = stats[homeIndex];
    const away = stats[awayIndex];
    home.played += 1;
    away.played += 1;
    home.goalsFor += homeGoals;
    home.goalsAgainst += awayGoals;
    away.goalsFor += awayGoals;
    away.goalsAgainst += homeGoals;
    if (homeGoals > awayGoals) {
      home.wins += 1;
      home.points += 3;
      away.losses += 1;
    } else if (homeGoals < awayGoals) {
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
  for (const [index, row] of archive.table.entries()) assert.deepEqual(
    { played: row.played, wins: row.wins, draws: row.draws, losses: row.losses, goalsFor: row.goalsFor, goalsAgainst: row.goalsAgainst, points: row.points },
    stats[index],
    `${row.club}'s final table entry reconciles with archived match results`,
  );
}

function expectedLeagueFixtureCount(clubs: ReturnType<typeof createCareer>["clubs"]) {
  const clubsByLeague = new Map<string, number>();
  for (const club of clubs) clubsByLeague.set(club.leagueId, (clubsByLeague.get(club.leagueId) ?? 0) + 1);
  return [...clubsByLeague.values()].reduce((total, clubCount) => total + clubCount * (clubCount - 1), 0);
}

function assertHistoricalPlayerArchiveReconciles(archive: LeagueSeasonArchive) {
  const players = archive.playerStats ?? [];
  const results = archive.results ?? [];
  const events = archive.playerMatchStats ?? [];
  const rounds = archive.table[0]?.played ?? 0;
  assert.equal(players.length, archive.table.length * 18, `${archive.leagueName} has an 18-player historical squad at each club`);
  assert.equal(new Set(players.map((player) => player.id)).size, players.length, "historic player identities are unique within a season");
  assert.equal(new Set(players.map((player) => player.name)).size, players.length, "historic player names are unique within a season");
  const playerByClubShirt = new Map(players.map((player) => [`${player.clubId}:${player.shirtNumber}`, player]));
  const matchPlayerTotals = new Map<string, { goals: number; assists: number }>();
  const matchGoalTotals = results.map(() => [0, 0]);
  for (const [matchIndex, side, scorerShirt, assisterShirt] of events) {
    assert.ok(matchIndex >= 0 && matchIndex < results.length);
    assert.ok(scorerShirt >= 1 && scorerShirt <= 18);
    assert.ok(assisterShirt >= 0 && assisterShirt <= 18 && assisterShirt !== scorerShirt);
    const clubIndex = results[matchIndex][side === 0 ? 1 : 2];
    const clubId = archive.table[clubIndex].clubId;
    const scorer = playerByClubShirt.get(`${clubId}:${scorerShirt}`);
    assert.ok(scorer, "every recorded goal has a player in the scoring club's season squad");
    matchGoalTotals[matchIndex][side] += 1;
    const scorerKey = `${clubId}:${scorerShirt}`;
    const scorerTotal = matchPlayerTotals.get(scorerKey) ?? { goals: 0, assists: 0 };
    scorerTotal.goals += 1;
    matchPlayerTotals.set(scorerKey, scorerTotal);
    if (assisterShirt > 0) {
      assert.ok(playerByClubShirt.has(`${clubId}:${assisterShirt}`), "every assist belongs to the scoring side");
      const assisterKey = `${clubId}:${assisterShirt}`;
      const assisterTotal = matchPlayerTotals.get(assisterKey) ?? { goals: 0, assists: 0 };
      assisterTotal.assists += 1;
      matchPlayerTotals.set(assisterKey, assisterTotal);
    }
  }
  for (const [index, result] of results.entries()) assert.deepEqual(matchGoalTotals[index], [result[3], result[4]], `${archive.leagueName} archived player goals reproduce every scoreline`);
  for (const row of archive.table) {
    const roster = players.filter((player) => player.clubId === row.clubId);
    assert.equal(roster.length, 18);
    assert.equal(roster.reduce((sum, player) => sum + player.goals, 0), row.goalsFor ?? 0, `${row.club} player goals equal team goals`);
    assert.ok(roster.reduce((sum, player) => sum + player.assists, 0) <= (row.goalsFor ?? 0), `${row.club} assists never exceed team goals`);
    for (const player of roster) {
      assert.ok(player.appearances >= 0 && player.appearances <= rounds);
      assert.ok(player.careerSeasons >= 1 && player.careerAppearances >= player.appearances);
      assert.ok(player.careerGoals >= player.goals && player.careerAssists >= player.assists && player.careerCleanSheets >= player.cleanSheets);
      assert.deepEqual(matchPlayerTotals.get(`${player.clubId}:${player.shirtNumber}`) ?? { goals: 0, assists: 0 }, { goals: player.goals, assists: player.assists });
    }
  }
  for (const award of archive.playerAwards ?? []) {
    const player = players.find((entry) => entry.id === award.playerId);
    assert.ok(player, `${award.award} recipient exists in the recorded season squads`);
    assert.equal(award.goals, player.goals);
    assert.equal(award.assists, player.assists);
    assert.equal(award.performanceScore, player.performanceScore);
  }
  assert.ok((archive.playerAwards ?? []).some((award) => award.award === "Golden Boot"));
  assert.ok((archive.playerAwards ?? []).some((award) => award.award === "Player of the Season"));
  assert.ok((archive.playerAwards ?? []).some((award) => award.award === "Young Player of the Season"));
  assert.ok((archive.playerAwards ?? []).some((award) => award.award === "Goalkeeper of the Season"));
  const managerAward = archive.managerAward;
  assert.ok(managerAward, `${archive.leagueName} records a Manager of the Season`);
  assert.equal(managerAward.award, "Manager of the Season");
  assert.equal(managerAward.season, archive.season);
  assert.equal(managerAward.leagueId, archive.leagueId);
  const managerClub = archive.table.find((row) => row.clubId === managerAward.clubId);
  assert.ok(managerClub, "the manager award recipient is tied to a club in the final table");
  assert.equal(managerAward.clubName, managerClub.club);
  assert.equal(managerAward.position, managerClub.position);
  assert.equal(managerAward.points, managerClub.points);
  assert.deepEqual([managerAward.wins, managerAward.draws, managerAward.losses], [managerClub.wins, managerClub.draws, managerClub.losses]);
  const teamOfSeason = archive.teamOfSeason ?? [];
  assert.equal(teamOfSeason.length, 11, archive.leagueName + " records a complete Team of the Season");
  assert.deepEqual(
    ["GK", "DEF", "MID", "FWD"].map((position) => teamOfSeason.filter((player) => player.position === position).length),
    [1, 4, 3, 3],
    "the historic Team of the Season uses a balanced 4-3-3",
  );
  assert.deepEqual(teamOfSeason.map((player) => player.teamOrder), Array.from({ length: 11 }, (_, index) => index + 1));
  assert.equal(new Set(teamOfSeason.map((player) => player.playerId)).size, 11, "a historic player appears only once in the Team of the Season");
  for (const selected of teamOfSeason) {
    const player = players.find((entry) => entry.id === selected.playerId);
    assert.ok(player, "Team of the Season entries link to the recorded league player pool");
    assert.equal(selected.clubId, player.clubId);
    assert.equal(selected.playerName, player.name);
    assert.equal(selected.goals, player.goals);
    assert.equal(selected.assists, player.assists);
    assert.equal(selected.appearances, player.appearances);
  }
}

function assertHistoricalCupReconciles(cup: ReturnType<typeof getPreCareerCupHistory>[number]) {
  const entrantIds = new Set(cup.entrants.map((entrant) => entrant.clubId));
  assert.equal(entrantIds.size, cup.entrants.length, `${cup.country} cup entrants are unique`);
  assert.ok(cup.entrants.length >= 8);
  assert.equal(cup.matches.at(-1), cup.final, "the cup final is the final tie in the retained knockout ledger");
  assert.ok(cup.matches.length >= Math.ceil(cup.entrants.length - 1));
  assert.equal(cup.winnerClubId, cup.final.winnerClubId);
  assert.notEqual(cup.winnerClubId, cup.runnerUpClubId);
  assert.equal(cup.entrants.find((entry) => entry.clubId === cup.winnerClubId)?.clubName, cup.winnerClubName);
  assert.equal(cup.entrants.find((entry) => entry.clubId === cup.runnerUpClubId)?.clubName, cup.runnerUpClubName);
  const roundNumbers = [...new Set(cup.matches.map((match) => match.round))].sort((first, second) => first - second);
  assert.deepEqual(roundNumbers, Array.from({ length: roundNumbers.length }, (_, index) => index + 1), "cup rounds have no gaps");
  for (const round of roundNumbers) {
    const ties = cup.matches.filter((match) => match.round === round);
    const participants = ties.flatMap((match) => [match.homeClubId, match.awayClubId]);
    assert.equal(new Set(participants).size, participants.length, "a club can appear in only one tie in a round");
    for (const tie of ties) {
      assert.ok(entrantIds.has(tie.homeClubId) && entrantIds.has(tie.awayClubId), "each tie uses two cup entrants");
      assert.ok(tie.winnerClubId === tie.homeClubId || tie.winnerClubId === tie.awayClubId, "each tie records one advancing club");
      if (tie.homeGoals === tie.awayGoals) {
        assert.ok(tie.homePenalties !== undefined && tie.awayPenalties !== undefined, "a drawn knockout tie is decided on penalties");
        assert.notEqual(tie.homePenalties, tie.awayPenalties);
        assert.equal(tie.winnerClubId, tie.homePenalties! > tie.awayPenalties! ? tie.homeClubId : tie.awayClubId);
      } else {
        assert.equal(tie.homePenalties, undefined, "penalties are only stored for drawn ties");
        assert.equal(tie.winnerClubId, tie.homeGoals > tie.awayGoals ? tie.homeClubId : tie.awayClubId);
      }
    }
  }
  assert.equal(cup.final.roundName, "Final");
  const playersById = new Map(cup.playerStats.map((player) => [player.playerId, player]));
  assert.equal(playersById.size, cup.playerStats.length, "each historic cup player is linked once in the competition ledger");
  assert.ok(cup.playerStats.length > 0, "cup ties retain appearances and individual contributions");
  for (const clubId of entrantIds) {
    const clubStats = cup.playerStats.filter((player) => player.clubId === clubId);
    const clubTies = cup.matches.filter((tie) => tie.homeClubId === clubId || tie.awayClubId === clubId);
    const expectedGoals = cup.matches.reduce((sum, tie) => sum + (tie.homeClubId === clubId ? tie.homeGoals : tie.awayClubId === clubId ? tie.awayGoals : 0), 0);
    assert.equal(clubStats.reduce((sum, player) => sum + player.appearances, 0), clubTies.length * 11, `${cup.entrants.find((entrant) => entrant.clubId === clubId)?.clubName} cup appearances reflect one starting XI per tie`);
    assert.equal(clubStats.reduce((sum, player) => sum + player.goals, 0), expectedGoals, `${cup.entrants.find((entrant) => entrant.clubId === clubId)?.clubName} cup scorers reproduce their tie goals`);
    assert.ok(clubStats.reduce((sum, player) => sum + player.assists, 0) <= expectedGoals);
  }
  const topScorerGoals = Math.max(...cup.playerStats.map((player) => player.goals));
  assert.ok(cup.awards.some((award) => award.award === "National Cup Golden Boot" && award.goals === topScorerGoals));
  assert.ok(cup.awards.some((award) => award.award === "National Cup Player of the Tournament"));
  assert.ok(cup.awards.some((award) => award.award === "National Cup Goalkeeper of the Tournament"));
  for (const award of cup.awards) {
    const player = playersById.get(award.playerId);
    assert.ok(player, `${award.award} recipient appears in the cup player ledger`);
    assert.equal(award.goals, player.goals);
    assert.equal(award.assists, player.assists);
    assert.equal(award.performanceScore, player.performanceScore);
  }
}

function assertHistoricalContinentalReconciles(competition: ReturnType<typeof getPreCareerContinentalHistory>[number]) {
  const entrants = new Map(competition.entrants.map((entrant) => [entrant.clubId, entrant]));
  assert.equal(entrants.size, 32, `${competition.competition} draws 32 unique clubs`);
  assert.equal(competition.matches.length, 31, "a single-leg knockout has 31 recorded ties");
  assert.equal(competition.matches.at(-1), competition.final, "the final is the last archived tie");
  const playerStats = competition.playerStats ?? [];
  assert.equal(playerStats.reduce((total, player) => total + player.goals, 0), competition.matches.reduce((total, match) => total + match.homeGoals + match.awayGoals, 0), "continental player goals reconcile with the scorelines");
  assert.equal(playerStats.reduce((total, player) => total + player.appearances, 0), competition.matches.length * 22);
  assert.ok(competition.awards?.some(award => award.award === "Continental Cup Golden Boot"));
  assert.ok(playerStats.every(player => entrants.has(player.clubId)));
  assert.equal(competition.final.roundName, "Final");
  assert.equal(competition.winnerClubId, competition.final.winnerClubId);
  assert.notEqual(competition.winnerClubId, competition.runnerUpClubId);
  assert.equal(entrants.get(competition.winnerClubId)?.clubName, competition.winnerClubName);
  assert.equal(entrants.get(competition.runnerUpClubId)?.clubName, competition.runnerUpClubName);
  const rounds = [...new Set(competition.matches.map((match) => match.round))].sort((first, second) => first - second);
  assert.deepEqual(rounds, [1, 2, 3, 4, 5]);
  assert.deepEqual(rounds.map((round) => competition.matches.filter((match) => match.round === round).length), [16, 8, 4, 2, 1]);
  for (const entrant of competition.entrants) {
    assert.equal(WORLD_COUNTRIES.find((country) => country.country === entrant.country)?.continent, competition.continent, "every entrant belongs to the tournament's confederation");
  }
  for (const round of rounds) {
    const ties = competition.matches.filter((match) => match.round === round);
    const participants = ties.flatMap((match) => [match.homeClubId, match.awayClubId]);
    assert.equal(new Set(participants).size, participants.length, "a club can play in only one tie per tournament round");
    for (const tie of ties) {
      assert.ok(entrants.has(tie.homeClubId) && entrants.has(tie.awayClubId));
      assert.ok(tie.winnerClubId === tie.homeClubId || tie.winnerClubId === tie.awayClubId);
      if (tie.homeGoals === tie.awayGoals) {
        assert.ok(tie.homePenalties !== undefined && tie.awayPenalties !== undefined);
        assert.notEqual(tie.homePenalties, tie.awayPenalties);
        assert.equal(tie.winnerClubId, tie.homePenalties! > tie.awayPenalties! ? tie.homeClubId : tie.awayClubId);
      } else assert.equal(tie.winnerClubId, tie.homeGoals > tie.awayGoals ? tie.homeClubId : tie.awayClubId);
    }
  }
}

function reviewApplicationForTest(career: ReturnType<typeof createCareer>) {
  return reviewManagerApplications(career, "2100-01-01");
}

function completeInterviewWithStrongAnswers(career: ReturnType<typeof createCareer>) {
  while (career.pendingJobInterview?.status === "in-progress") {
    const question = getJobInterviewQuestions(career)[career.pendingJobInterview.questionIndex];
    const best = question.options.findIndex(option => option.score === Math.max(...question.options.map(a => a.score)));
    career = answerJobInterviewQuestion(career, best);
  }
  return career;
}

function continueManagerCareer(career: ReturnType<typeof createCareer>) {
  if (!career.unemployed) return career;
  const vacancy = getManagerJobVacancies(career)[0];
  assert.ok(vacancy, "a dismissed manager should have at least one vacancy within their reputation range");
  career = startJobInterview(reviewApplicationForTest(applyForManagerJob(career, vacancy.id)), vacancy.id);
  career = completeInterviewWithStrongAnswers(career);
  const appointment = applyForJob(career, vacancy.id);
  assert.notEqual(appointment, career, "the manager should be able to resume the career at an available club");
  return appointment;
}

function previousSeededBadge(clubId: string, colors: [string, string], foundingYear: number) {
  const seed = (value: string) => [...value].reduce((current, character) => Math.imul(current ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const accents = ["#d9b86c", "#e8e6d4", "#75bdb0", "#c47b55", "#8ea1c2", "#d88caa", "#c9d26c", "#8bbaa0", "#d1a1cf", "#dfd0a5"];
  const choose = <T,>(values: T[], part: string) => values[seed(`${clubId}:club-identity:${part}`) % values.length];
  return { shape: choose(CLUB_BADGE_SHAPES, "silhouette"), field: choose(CLUB_BADGE_FIELDS, "heraldry"), emblem: choose(CLUB_BADGE_EMBLEMS, "symbol"), accent: choose(accents, "accent"), colors, foundingYear };
}

test("career IDs always match the UUID format required by cloud save storage", () => {
  const first = createCareerId();
  const second = createCareerId();
  assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.match(second, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notEqual(first, second);
});

test("a 12-club season has a balanced home-and-away fixture list", () => {
  const teams = Array.from({ length: 12 }, (_, index) => `T${index + 1}`);
  const fixtures = generateFixtures(1, teams);
  assert.equal(fixtures.length, 132);
  assert.equal(new Set(fixtures.map((fixture) => fixture.id)).size, 132);
  assert.equal(new Set(fixtures.map((fixture) => fixture.round)).size, 22);
  for (const team of teams) {
    const ownFixtures = fixtures.filter((fixture) => fixture.homeClubId === team || fixture.awayClubId === team);
    assert.equal(ownFixtures.length, 22);
    assert.equal(ownFixtures.filter((fixture) => fixture.homeClubId === team).length, 11);
    assert.equal(ownFixtures.filter((fixture) => fixture.awayClubId === team).length, 11);
  }
  for (let first = 0; first < teams.length; first += 1) {
    for (let second = first + 1; second < teams.length; second += 1) {
      const pair = fixtures.filter((fixture) => [fixture.homeClubId, fixture.awayClubId].includes(teams[first]) && [fixture.homeClubId, fixture.awayClubId].includes(teams[second]));
      assert.equal(pair.length, 2);
      assert.notEqual(pair[0].homeClubId, pair[1].homeClubId);
    }
  }
});

test("new careers include a working league, editable squad and believable funds", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  assert.equal(career.manager, "Jamie Taylor");
  assert.equal(career.clubs.length, 164);
  assert.equal(career.fixtures.length, 3692);
  assert.ok(career.players.length > 3000);
  for (const league of ENGLISH_LEAGUES) assert.equal(career.clubs.filter((club) => club.leagueId === league.id).length, league.clubs);
  assert.equal(getClub(career).name, "Plymouth Sound");
  assert.ok(getClub(career).balance > 2_000_000);
  assert.equal(career.lineup.length, 11);
  assert.deepEqual(career.lineup.map((id) => career.players.find((player) => player.id === id)?.position), getFormationSlots(career.formation));
  assert.ok(career.clubs.find((club) => club.id === "NPA")!.stadium.capacity > career.clubs.find((club) => club.id === "WPR")!.stadium.capacity);
  assert.ok(career.clubs.find((club) => club.id === "MCA")!.stadium.capacity > career.clubs.find((club) => club.id === "WKV")!.stadium.capacity);
  const communityGround = career.clubs.find((club) => club.id === "WKV")!.stadium;
  const flagshipGround = career.clubs.find((club) => club.id === "NPA")!.stadium;
  assert.ok((communityGround.openedYear ?? 3000) <= 1966, "small lower-league grounds start with a believable historic opening date");
  assert.ok((flagshipGround.openedYear ?? 0) >= 1998, "the most prestigious grounds can reflect a modern build era");
  assert.equal(communityGround.tiers, 1, "small community grounds begin as a single-tier ground");
  assert.ok(communityGround.pitchQuality < flagshipGround.pitchQuality, "groundkeeping standards scale with club stature");
  assert.ok(communityGround.floodlights <= flagshipGround.floodlights, "lighting standards scale with club stature");
  assert.match(communityGround.name, /^Wickford /, "the ground belongs to its club's home town");
  assert.equal(getTable(career).reduce((total, row) => total + row.played, 0), 0);
  assert.ok(getAcademyPlayers(career).some((player) => player.age === 5));
  assert.equal(new Set(career.clubs.map((club) => club.stadium.name)).size, 164);
  assert.ok(new Set(career.clubs.map((club) => club.stadium.architecture)).size >= 5);
  assert.ok(new Set(career.clubs.map((club) => JSON.stringify(club.stadium.standDesigns))).size > 150, "stadiums start with individually seeded stand combinations");
  assert.ok(career.clubs.every((club) => new Set(Object.values(club.stadium.standDesigns ?? {})).size === 4), "each ground starts with four different stand designs");
  assert.ok(new Set(career.clubs.map((club) => [club.badge?.shape, club.badge?.field, club.badge?.emblem].join("/"))).size > 90, "club badges have individually varied silhouettes, heraldic fields and emblems");
  assert.ok(career.clubs.every((club) => club.badge?.accent && club.badge.field), "badge palettes include a distinct accent and a field pattern");
  assert.ok(CLUB_OPTIONS.every((club) => club.badge && club.badge.foundingYear === club.foundedYear), "every worldwide club-directory entry carries its own full badge design and founding year");
  assert.equal(new Set(CLUB_OPTIONS.map((club) => [club.badge.shape, club.badge.field, club.badge.emblem, club.badge.accent].join("/"))).size, CLUB_OPTIONS.length, "every worldwide club has a unique silhouette, field, emblem and accent combination");
  assert.deepEqual(getClubBadgeDesign(CLUB_OPTIONS[0].id, CLUB_OPTIONS[0].colors), CLUB_OPTIONS[0].badge, "partial directory entries resolve to the same stable crest as career club records");
  assert.ok(new Set(career.clubs.map((club) => club.stadium.siteSetting)).size >= 6, "grounds inherit varied neighborhood settings");
  const priorCatalogue = structuredClone(career);
  const priorClub = priorCatalogue.clubs[0];
  const catalogueIndex = [...new Set([...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map(club => club.short))].sort().indexOf(priorClub.id);
  if (catalogueIndex >= 0) {
    priorClub.badge = { shape: CLUB_BADGE_SHAPES[catalogueIndex % CLUB_BADGE_SHAPES.length], field: CLUB_BADGE_FIELDS[Math.floor(catalogueIndex / CLUB_BADGE_SHAPES.length) % CLUB_BADGE_FIELDS.length], emblem: CLUB_BADGE_EMBLEMS[Math.floor(catalogueIndex / (CLUB_BADGE_SHAPES.length * CLUB_BADGE_FIELDS.length)) % CLUB_BADGE_EMBLEMS.length], accent: ["#d9b86c", "#e8e6d4", "#75bdb0", "#c47b55", "#8ea1c2", "#d88caa", "#c9d26c", "#8bbaa0", "#d1a1cf", "#dfd0a5"][Math.floor(catalogueIndex / (CLUB_BADGE_SHAPES.length * CLUB_BADGE_FIELDS.length * CLUB_BADGE_EMBLEMS.length)) % 9], colors: priorClub.colors, foundingYear: priorClub.foundedYear ?? 1900 };
    assert.deepEqual(normalizeCareer(priorCatalogue).clubs[0].badge, getClubBadgeDesign(priorClub.id, priorClub.colors, priorClub.foundedYear), "prior catalogue crests migrate to the new varied designs");
  }
  const legacyBadgeClub = career.clubs[0];
  legacyBadgeClub.badge = { shape: "roundel", emblem: "tower", colors: [legacyBadgeClub.colors[0], legacyBadgeClub.colors[1]], foundingYear: 1875 };
  assert.ok(normalizeCareer(career).clubs[0].badge?.field, "a career made with the former shared badge template is upgraded on load");
  const previousSave = structuredClone(career);
  const previousGeneratedClub = previousSave.clubs[1];
  previousGeneratedClub.badge = previousSeededBadge(previousGeneratedClub.id, previousGeneratedClub.colors, previousGeneratedClub.badge!.foundingYear);
  assert.deepEqual(normalizeCareer(previousSave).clubs.find((club) => club.id === previousGeneratedClub.id)?.badge, getClubBadgeDesign(previousGeneratedClub.id, previousGeneratedClub.colors, previousGeneratedClub.foundedYear), "existing generated default crests migrate to the collision-free catalogue while preserving their founding year");
  const customSave = structuredClone(career);
  const customClub = customSave.clubs[2];
  const previousCustomDefault = previousSeededBadge(customClub.id, customClub.colors, customClub.badge!.foundingYear);
  customClub.badge = { ...customClub.badge!, shape: customClub.badge!.shape === "roundel" ? "diamond" : "roundel", emblem: CLUB_BADGE_EMBLEMS.find((emblem) => emblem !== previousCustomDefault.emblem)! };
  const approvedCustomBadge = structuredClone(customClub.badge);
  assert.deepEqual(normalizeCareer(customSave).clubs.find((club) => club.id === customClub.id)?.badge, approvedCustomBadge, "board-approved custom crests are not overwritten by the default-design migration");
  const profile = career.players.find((player) => player.clubId === career.clubId)!;
  const isSeniorSquadPlayer = (player: (typeof career.players)[number]) => !player.id.startsWith("academy-") && !player.id.startsWith("ai-y") && !player.id.startsWith("scout-") && !/^y\d+-/.test(player.id);
  const premierSquad = career.players.filter((player) => player.clubId === "NPA" && player.age >= 16 && isSeniorSquadPlayer(player) && player.squadLevel === "First team");
  const lowerTierSquad = career.players.filter((player) => player.clubId === "ASH118" && player.age >= 16 && isSeniorSquadPlayer(player) && player.squadLevel === "First team");
  const squadAverage = (players: typeof premierSquad) => players.reduce((sum, player) => sum + player.overall, 0) / Math.max(1, players.length);
  assert.ok(squadAverage(premierSquad) >= 75 && premierSquad.some((player) => player.overall >= 80), "top-flight clubs contain quality and world-class players");
  assert.ok(squadAverage(premierSquad) > squadAverage(lowerTierSquad) + 15, "the squad ability gap between a leading club and the lower pyramid is visible");
  assert.ok(squadAverage(lowerTierSquad) >= 40 && squadAverage(lowerTierSquad) <= 60, "lower-pyramid squads are built around the 40–60 rating range");
  assert.match(profile.dateOfBirth ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(profile.birthPlace);
  assert.ok(profile.attributes && Object.values(profile.attributes).every((value) => value >= 5 && value <= 99));
  assert.ok(getAcademyPlayers(career).find((player) => player.age === 5)?.academyHistory?.length);
  assert.ok(career.clubs.every((club) => (club.staff?.length ?? 0) >= 8 && club.board?.length === 4), "clubs retain the core staff and board alongside specialist appointments");
  assert.ok(career.clubs.every((club) => club.dna?.styleAdaptation[club.dna.tacticalIdentity] === 100));
});

test("season rollover saves attribute development for managed and scouted players", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const managed = career.players.find((player) => player.clubId === career.clubId)!;
  const scouted = career.players.find((player) => player.clubId && player.clubId !== career.clubId)!;
  const untracked = career.players.find((player) => player.clubId && player.clubId !== career.clubId && player.id !== scouted.id)!;
  const managedStart = { overall: managed.overall, attributes: { ...managed.attributes! } };
  managed.seasonAttributeHistory = Array.from({ length: 15 }, (_, index) => ({
    season: index - 14,
    startOverall: managed.overall,
    endOverall: managed.overall,
    startAttributes: { ...managed.attributes! },
    endAttributes: { ...managed.attributes! },
    changes: Object.fromEntries(Object.keys(managed.attributes!).map((key) => [key, 0])) as NonNullable<typeof managed.seasonAttributeHistory>[number]["changes"],
  }));
  const scoutedStart = { overall: scouted.overall, attributes: { ...scouted.attributes! } };
  career.scoutingReports = [{ id: "test-season-attribute-report", playerId: scouted.id, managerId: career.id, clubId: career.clubId, currentAbility: scouted.overall, potential: scouted.potential, marketValue: scouted.value, season: career.season, round: career.round }];
  career.round = getSeasonWeekCount(career) + 1;

  const next = beginNextSeason(career);
  for (const [id, start] of [[managed.id, managedStart], [scouted.id, scoutedStart]] as const) {
    const player = next.players.find((candidate) => candidate.id === id)!;
    const snapshot = player.seasonAttributeHistory?.at(-1);
    assert.ok(snapshot, `${player.name} should retain a completed-season attribute snapshot`);
    assert.equal(snapshot.season, 1);
    assert.equal(snapshot.startOverall, start.overall);
    assert.equal(snapshot.endOverall, player.overall);
    for (const key of Object.keys(snapshot.startAttributes) as (keyof typeof snapshot.startAttributes)[]) {
      assert.equal(snapshot.changes[key], (snapshot.endAttributes[key] ?? 0) - (snapshot.startAttributes[key] ?? 0));
    }
  }
  const retainedHistory = next.players.find((player) => player.id === managed.id)?.seasonAttributeHistory;
  assert.equal(retainedHistory?.length, 16, "annual development records are retained beyond twelve seasons");
  assert.equal(normalizeCareer(next).players.find((player) => player.id === managed.id)?.seasonAttributeHistory?.[0].season, -14, "save normalization preserves older development records");
  assert.equal(next.players.find((player) => player.id === untracked.id)?.seasonAttributeHistory, undefined, "the rest of the world is not given a large snapshot payload");
});

test("career normalization repairs only incomplete profiles and validates captains through indexed records", () => {
  const career = createCareer("Normalization regression", "WPR");
  const legacy = structuredClone(career);
  const club = legacy.clubs.find((entry) => entry.id === legacy.clubId)!;
  club.captainId = "missing-captain";
  club.viceCaptainId = "missing-vice-captain";
  const player = legacy.players.find((entry) => entry.clubId === legacy.clubId && entry.age >= 16)!;
  delete player.dateOfBirth;
  delete player.birthPlace;
  delete player.careerStats;
  delete player.seasonStats;
  delete player.attributes;
  delete player.attributeGrowth;
  delete player.attributeTrainingProgress;
  delete player.clubHistory;
  delete player.academyHistory;
  player.contractTerms = {
    clubId: "missing-club", signedSeason: 1, loyaltyPaidThroughSeason: 1,
    agentFee: 0, appearanceBonus: 0, goalBonus: 0, assistBonus: 0, cleanSheetBonus: 0, loyaltyBonus: 0,
    annualWageRisePercent: 0, relegationWageDropPercent: 0, releaseClause: 0,
  };

  const normalized = normalizeCareer(legacy);
  const normalizedClub = normalized.clubs.find((entry) => entry.id === legacy.clubId)!;
  const captain = normalized.players.find((entry) => entry.id === normalizedClub.captainId);
  const viceCaptain = normalized.players.find((entry) => entry.id === normalizedClub.viceCaptainId);
  const repairedPlayer = normalized.players.find((entry) => entry.id === player.id)!;

  assert.ok(captain && captain.clubId === normalizedClub.id && captain.age >= 16);
  assert.ok(viceCaptain && viceCaptain.clubId === normalizedClub.id && viceCaptain.age >= 16 && viceCaptain.id !== captain.id);
  assert.match(repairedPlayer.dateOfBirth ?? "", /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(repairedPlayer.birthPlace && repairedPlayer.careerStats && repairedPlayer.seasonStats && repairedPlayer.attributes);
  assert.ok(repairedPlayer.clubHistory && repairedPlayer.academyHistory && repairedPlayer.attributeGrowth && repairedPlayer.attributeTrainingProgress);
  assert.equal(repairedPlayer.contractTerms, undefined, "terms for a missing club are removed using the normalized club index");
  assert.equal(legacy.clubs.find((entry) => entry.id === legacy.clubId)?.captainId, "missing-captain", "normalization does not mutate the saved source career");
});

test("National South reputation keeps a fallen giant distinctive without overrating the full squad", () => {
  const career = createCareer("National South balance check", "SBU");
  const league = career.clubs.filter((club) => club.leagueId === "national-south");
  const topElevenAverage = (clubId: string) => {
    const starters = career.players
      .filter((player) => player.clubId === clubId && player.age >= 18 && !player.retired)
      .sort((first, second) => second.overall - first.overall)
      .slice(0, 11);
    return starters.reduce((total, player) => total + player.overall / starters.length, 0);
  };
  const docklands = career.clubs.find((club) => club.id === "SBU")!;
  const orderedStrengths = league.map((club) => topElevenAverage(club.id)).sort((first, second) => first - second);
  const leagueMedian = (orderedStrengths[11] + orderedStrengths[12]) / 2;
  const docklandsStrength = topElevenAverage(docklands.id);

  const worldStrength = (clubId: string) => {
    const seedIndex = ENGLISH_CLUB_SEEDS.findIndex((club) => club.short === clubId);
    assert.ok(seedIndex >= 0, `${clubId} has a deterministic world-club identity`);
    const ratings: number[] = [];
    const worldRosterCycleLength = ENGLISH_CLUB_SEEDS.length + WORLD_CLUB_COUNT;
    for (let playerIndex = seedIndex; playerIndex < 115_000; playerIndex += worldRosterCycleLength) {
      const player = getWorldPlayerDetails(`world-${String(playerIndex + 1).padStart(5, "0")}`);
      if (player?.clubId === clubId && player.age >= 18 && !player.retired) ratings.push(player.overall);
    }
    return ratings.sort((first, second) => second - first).slice(0, 11).reduce((total, rating, _, starters) => total + rating / starters.length, 0);
  };
  const worldLeagueMedian = league
    .map((club) => worldStrength(club.id))
    .sort((first, second) => first - second)
    .slice(11, 13)
    .reduce((total, rating) => total + rating / 2, 0);
  const worldDocklandsStrength = worldStrength("SBU");

  assert.ok(docklands.reputation >= 50, "London Docklands retains its fallen-giant reputation identity");
  assert.ok(docklandsStrength > leagueMedian + 1, "the bigger club still starts with a stronger XI than a typical divisional rival");
  assert.ok(docklandsStrength <= leagueMedian + 3, `its whole XI should stay within three points of the divisional median (${docklandsStrength.toFixed(2)} vs ${leagueMedian.toFixed(2)})`);
  assert.ok(worldDocklandsStrength > worldLeagueMedian, `the world database keeps the same club identity and modest XI edge (${worldDocklandsStrength.toFixed(2)} vs ${worldLeagueMedian.toFixed(2)})`);
  assert.ok(worldDocklandsStrength <= worldLeagueMedian + 3, `world-database ratings should match the career balance (${worldDocklandsStrength.toFixed(2)} vs ${worldLeagueMedian.toFixed(2)})`);
});

test("new careers assign eligible leaders to all operating responsibilities", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const assignments = getClubResponsibilities(career);
  assert.deepEqual(assignments.map((item) => item.id), CLUB_RESPONSIBILITY_DEFINITIONS.map((item) => item.id));
  for (const responsibility of assignments) {
    assert.ok(responsibility.options.length > 0, `${responsibility.title} has eligible staff`);
    assert.ok(responsibility.assigned, `${responsibility.title} has a named lead`);
    assert.ok(responsibility.roles.includes(responsibility.assigned!.role));
    assert.ok(responsibility.effect.length > 0);
  }
});

test("one staff member can cover compatible duties but loses focus across assignments", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const coach = getResponsibilityOptions(career, "matchPreparation").find((person) => person.role === "First-Team Coach")!;
  // Isolate the two assignments from existing duties and qualification bonuses.
  const club = getClub(career);
  for (const area of Object.keys(club.responsibilities!) as (keyof NonNullable<typeof club.responsibilities>)[]) {
    if (club.responsibilities![area] === coach.id) club.responsibilities![area] = null;
  }
  coach.professionalQualifications = [];
  const matchLead = setClubResponsibility(career, "matchPreparation", coach.id);
  const dualLead = setClubResponsibility(matchLead, "firstTeamTraining", coach.id);
  const matchArea = getClubResponsibilities(dualLead).find((item) => item.id === "matchPreparation")!;
  assert.equal(matchArea.effectiveAbility, Math.max(20, coach.ability - 7));
});

test("responsibility delegation changes club outcomes and survives save migration", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const strong = structuredClone(career);
  const weak = structuredClone(career);
  const setLeadAbility = (save: typeof career, area: "matchPreparation" | "firstTeamTraining" | "academyDevelopment" | "scouting" | "commercial" | "supporters", ability: number) => {
    const club = getClub(save);
    const personId = club.responsibilities![area]!;
    const person = [...club.staff!, ...club.board!].find((member) => member.id === personId)!;
    person.ability = ability;
    // Keep the assigned lead through the season boundary being tested.
    person.contractExpirySeason = save.season + 3;
  };
  for (const area of ["matchPreparation", "firstTeamTraining", "academyDevelopment", "scouting", "commercial", "supporters"] as const) {
    setLeadAbility(strong, area, 90);
    setLeadAbility(weak, area, 40);
  }
  assert.ok(getMatchPreparation(strong)!.coachInsight > getMatchPreparation(weak)!.coachInsight);
  assert.ok(getResponsibilityEffects(strong).trainingBonus > getResponsibilityEffects(weak).trainingBonus);
  assert.ok(getResponsibilityEffects(strong).academyPotentialBonus > getResponsibilityEffects(weak).academyPotentialBonus);
  assert.ok(getResponsibilityEffects(strong).supporterConfidenceShield > getResponsibilityEffects(weak).supporterConfidenceShield);
  const target = career.players.find((player) => player.clubId !== career.clubId)!;
  assert.ok(getScoutingCost(strong, target.id) < getScoutingCost(weak, target.id));
  const strongOffer = sponsorProposal(strong).clubs.find((club) => club.id === career.clubId)!.sponsorOffers![0].annual;
  const weakOffer = sponsorProposal(weak).clubs.find((club) => club.id === career.clubId)!.sponsorOffers![0].annual;
  assert.ok(strongOffer > weakOffer, "commercial leadership improves sponsor proposals");

  const scout = getResponsibilityOptions(career, "scouting")[0];
  const assigned = setClubResponsibility(career, "scouting", scout.id);
  assert.equal(getClub(assigned).responsibilities!.scouting, scout.id);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(assigned)) as typeof career);
  assert.equal(getClub(restored).responsibilities!.scouting, scout.id);
  const legacy = structuredClone(career);
  delete getClub(legacy).responsibilities;
  assert.ok(getClubResponsibilities(normalizeCareer(legacy)).every((item) => item.assigned));

  strong.round = getSeasonWeekCount() + 1;
  weak.round = getSeasonWeekCount() + 1;
  const strongIntake = beginNextSeason(strong);
  const weakIntake = beginNextSeason(weak);
  const newYouth = strongIntake.players.filter((player) => player.clubId === career.clubId && player.id.startsWith(`y${strongIntake.season}-`));
  assert.ok(newYouth.length > 0);
  const potentialGains = newYouth.map(player => player.potential - weakIntake.players.find(candidate => candidate.id === player.id)!.potential);
  assert.ok(potentialGains.every(gain => gain >= 0) && potentialGains.some(gain => gain > 0), "the academy lead improves intake potential within the natural ceiling");

  const shielded = structuredClone(career);
  const unshielded = structuredClone(career);
  const supporterId = getClub(shielded).responsibilities!.supporters!;
  const supportLeads = [getClub(shielded), getClub(unshielded)].map((club) => [...club.staff!, ...club.board!].find((person) => person.id === supporterId)!);
  supportLeads[0].ability = 90;
  supportLeads[1].ability = 50;
  const initialConfidence = getClub(unshielded).supporterConfidence;
  let protectedDefeat: ReturnType<typeof playMatchday> | null = null;
  let ordinaryDefeat: ReturnType<typeof playMatchday> | null = null;
  for (let seed = 1; seed <= 40 && !ordinaryDefeat; seed += 1) {
    const result = playMatchday(unshielded, seed);
    const [forGoals, againstGoals] = result.lastReport!.result.split("–").map(Number);
    if (forGoals < againstGoals) {
      ordinaryDefeat = result;
      protectedDefeat = playMatchday(shielded, seed);
    }
  }
  assert.ok(ordinaryDefeat && protectedDefeat, "a deterministic trial produces a defeat to review");
  const shieldDifference = getResponsibilityEffects(shielded).supporterConfidenceShield - getResponsibilityEffects(unshielded).supporterConfidenceShield;
  assert.ok(shieldDifference > 0, "the stronger supporter lead provides protection");
  assert.equal(getClub(protectedDefeat).supporterConfidence, getClub(ordinaryDefeat).supporterConfidence + shieldDifference);
  assert.equal(getClub(unshielded).supporterConfidence, initialConfidence, "the original career remains unchanged by delegated response");
});

test("local football programmes increase academy intake, affect development and require annual funding", () => {
  const baseline = createCareer("Rory Vale", "WPR");
  const built = structuredClone(baseline);
  getClub(baseline).balance = 5_000_000;
  getClub(built).balance = 5_000_000;
  const invested = developLocalFootballProgramme(built, "schoolLinks");
  assert.notEqual(invested, built, "a funded community pathway is installable");
  assert.equal(getLocalFootballProgrammeLevel(getClub(invested), "schoolLinks"), 1);
  assert.equal(getLocalFootballPathwayEffects(getClub(invested), invested.season).active, true);
  assert.ok(getLocalFootballPathwayEffects(getClub(invested), invested.season).earlyGrowthMultiplier > 1, "school coaching improves early-age development");
  assert.equal(getClub(invested).localPathwaysFundedSeason, invested.season);
  assert.ok(getClub(invested).balance < 5_000_000, "build and first-year costs are charged to the club");

  const seasonLength = getSeasonWeekCount(invested);
  baseline.round = seasonLength + 1;
  invested.round = seasonLength + 1;
  const ordinaryIntake = beginNextSeason(baseline);
  const communityIntake = beginNextSeason(invested);
  const ordinaryYouth = ordinaryIntake.players.filter((player) => player.clubId === baseline.clubId && player.id.startsWith(`y${ordinaryIntake.season}-`));
  const communityYouth = communityIntake.players.filter((player) => player.clubId === invested.clubId && player.id.startsWith(`y${communityIntake.season}-`));
  assert.equal(communityYouth.length, ordinaryYouth.length + 1, "school delivery adds one locally recruited academy prospect");
  assert.ok(communityYouth[0].potential > ordinaryYouth[0].potential, "local coaching improves intake potential");
  assert.equal(getClub(communityIntake).localPathwaysFundedSeason, communityIntake.season, "annual delivery is funded on the new-season rollover");
  assert.ok(communityIntake.finance.some((entry) => entry.label === "Local football programme delivery" && entry.amount < 0));

  const shortOfFunds = structuredClone(invested);
  // Rollover pays league prizes before renewing programmes. Keep the club
  // insolvent even after those receipts and other season-end transactions.
  getClub(shortOfFunds).balance = -1_000_000_000;
  shortOfFunds.round = seasonLength + 1;
  const paused = beginNextSeason(shortOfFunds);
  assert.equal(getLocalFootballPathwayEffects(getClub(paused), paused.season).active, false, "unfunded community work pauses its gameplay benefits");
  assert.ok(paused.news.some((item) => item.id === `pathways-paused-s${paused.season}`), "the manager receives a clear funding alert");
  getClub(paused).balance = 500_000;
  const restarted = fundLocalFootballPathways(paused);
  assert.equal(getLocalFootballPathwayEffects(getClub(restarted), restarted.season).active, true, "the manager can manually restart delivery after an unfunded rollover");
});

test("responsibility assignments reject ineligible staff and recover after a lead leaves", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const scout = getResponsibilityOptions(career, "scouting")[0];
  assert.equal(setClubResponsibility(career, "supporters", scout.id), career);
  const assigned = setClubResponsibility(career, "scouting", scout.id);
  const released = releaseStaff(assigned, scout.id);
  assert.equal(getClub(released).responsibilities!.scouting, null);
  const managerHandles = setClubResponsibility(released, "scouting", null);
  const restored = normalizeCareer(managerHandles);
  assert.equal(getClub(restored).responsibilities!.scouting, null, "an intentional manager-led area stays unassigned during save normalization");
});

test("club project proposals use recorded director votes and allow only one active plan", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  club.boardTrust = 100;
  const approved = proposeClubProject(career, "academy", 3);
  const project = getClub(approved).project!;
  assert.equal(project.status, "Active");
  assert.equal(project.duration, 3);
  assert.equal(project.target, club.academyLevel + 1);
  assert.ok(project.votes.length >= 3);
  assert.ok(project.votes.filter((vote) => vote.vote === "For").length > project.votes.filter((vote) => vote.vote === "Against").length);
  assert.equal(proposeClubProject(approved, "league", 5), approved, "an active project blocks a second concurrent plan");

  const lowConfidence = structuredClone(career);
  const lowTrustClub = getClub(lowConfidence);
  lowTrustClub.boardTrust = 0;
  for (const member of lowTrustClub.board!) member.ability = 40;
  const rejected = proposeClubProject(lowConfidence, "finances", 5);
  assert.equal(getClub(rejected).project?.status, "Rejected");
  assert.ok(rejected.news[0].headline.includes("rejects"));
});

test("board agendas respond to supporter confidence and record a consequential meeting choice", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  getClub(career).supporterConfidence = 30;
  const meeting = playMatchday(career, 1801);
  const agenda = getCurrentBoardAgenda(meeting).find((item) => item.kind === "supporters");
  assert.ok(agenda, "low supporter confidence should call a board meeting after the match");
  assert.equal(agenda.status, "Open");
  assert.equal(agenda.choices.length, 2);
  assert.ok(agenda.choices.every((choice) => choice.votes.length >= 3));
  assert.ok(agenda.reason.includes("confidence"));

  const confidence = getClub(meeting).supporterConfidence;
  const decision = resolveBoardAgenda(meeting, agenda.id, "supporter-forum");
  const resolved = getCurrentBoardAgenda(decision).find((item) => item.id === agenda.id)!;
  assert.equal(resolved.status, "Resolved");
  assert.equal(resolved.selectedChoice, "supporter-forum");
  assert.equal(getClub(decision).supporterConfidence, Math.min(100, confidence + 5));
  assert.ok(decision.news[0].headline.includes("decision recorded"));
  assert.equal(resolveBoardAgenda(decision, agenda.id, "community-day"), decision, "a completed agenda cannot be decided twice");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(decision)) as typeof career);
  assert.equal(getCurrentBoardAgenda(restored).find((item) => item.id === agenda.id)?.status, "Resolved", "meeting decisions survive save and reload");
});

test("board finance agenda shifts transfer allocation or records a real working-capital loan", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  club.balance = -10_000_000;
  club.debt = 10_000_000;
  club.transferBudget = 800_000;
  const meeting = playMatchday(career, 4102);
  const agenda = getCurrentBoardAgenda(meeting).find((item) => item.kind === "finance")!;
  assert.ok(agenda);

  const beforeBalance = getClub(meeting).balance;
  const beforeBudget = getClub(meeting).transferBudget;
  const controlled = resolveBoardAgenda(meeting, agenda.id, "cash-controls");
  const reserve = Math.min(beforeBudget, Math.max(50_000, Math.round(beforeBudget * 0.25)));
  assert.equal(getClub(controlled).transferBudget, beforeBudget - reserve);
  assert.equal(getClub(controlled).balance, beforeBalance + reserve);
  assert.equal(getClub(controlled).debt, getClub(meeting).debt);

  const loan = resolveBoardAgenda(meeting, agenda.id, "working-capital");
  const loanCost = agenda.choices.find((choice) => choice.id === "working-capital")!.cost;
  assert.equal(getClub(loan).balance, beforeBalance + loanCost);
  assert.equal(getClub(loan).debt, getClub(meeting).debt + loanCost);
  assert.ok(loan.finance.some((entry) => entry.label === "Working-capital loan" && entry.amount === loanCost));
});

test("board agendas respond to dressing-room strain and academy decisions apply priced upgrades", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  club.dressingRoomTension = 60;
  for (const player of career.players.filter((item) => item.clubId === career.clubId && item.age >= 16)) player.managerRapport = 30;
  const managedSeniorSquad = career.players.filter((item) => item.clubId === career.clubId && item.age >= 16);
  managedSeniorSquad[0].professionalism = 45;
  managedSeniorSquad[1].professionalism = 80;
  const meeting = playMatchday(career, 8123);
  const agenda = getCurrentBoardAgenda(meeting).find((item) => item.kind === "dressing-room")!;
  assert.ok(agenda);
  const tension = getClub(meeting).dressingRoomTension!;
  const players = meeting.players.filter((item) => item.clubId === meeting.clubId && item.age >= 16);
  const rapport = players[0].managerRapport!;
  const united = resolveBoardAgenda(meeting, agenda.id, "captains-council");
  assert.equal(getClub(united).dressingRoomTension, Math.max(0, tension - 14));
  assert.ok(united.players.find((item) => item.id === players[0].id)!.managerRapport! >= rapport + 6);
  const standards = resolveBoardAgenda(meeting, agenda.id, "manager-standards");
  assert.equal(standards.players.find((item) => item.id === managedSeniorSquad[0].id)!.professionalism, 48, "the staff-supported standards reset mentors players below 55 professionalism");
  assert.equal(standards.players.find((item) => item.id === managedSeniorSquad[1].id)!.professionalism, 80, "established professionals do not receive an artificial trait boost");
  assert.ok(standards.news[0].body.includes("targeted professional mentoring"));

  const academyCareer = createCareer("Morgan Lee", "EMT");
  academyCareer.season = 3;
  const academyClub = getClub(academyCareer);
  academyClub.academyLevel = 1;
  const academyMeeting = playMatchday(academyCareer, 321);
  const academyAgenda = getCurrentBoardAgenda(academyMeeting).find((item) => item.kind === "academy");
  assert.ok(academyAgenda);
  const cost = academyAgenda.choices.find((choice) => choice.id === "academy-expansion")!.cost;
  const expanded = resolveBoardAgenda(academyMeeting, academyAgenda.id, "academy-expansion");
  assert.equal(getClub(expanded).academyLevel, 2);
  assert.equal(getClub(expanded).balance, getClub(academyMeeting).balance - cost);
});

test("multi-season project milestones review real club progress and keep a history", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  getClub(career).boardTrust = 100;
  const approved = proposeClubProject(career, "academy", 3);
  const project = getClub(approved).project!;
  getClub(approved).academyLevel = project.target;
  approved.round = getSeasonWeekCount() + 1;
  const reviewed = beginNextSeason(approved);
  const completed = getClub(reviewed).project!;
  assert.equal(completed.status, "Completed");
  assert.equal(completed.seasonsReviewed, 1);
  assert.equal(completed.seasonsRemaining, 2);
  assert.equal(getClubProjectProgress(completed), 100);
  assert.ok(reviewed.news.some((item) => item.headline.includes("delivered at")));

  const nextPlan = proposeClubProject(reviewed, "stadium", 4);
  assert.equal(getClub(nextPlan).project?.kind, "stadium");
  assert.equal(getClub(nextPlan).projectHistory?.[0].status, "Completed");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(nextPlan)) as typeof career);
  assert.equal(getClub(restored).project?.kind, "stadium");
  assert.equal(getClub(restored).projectHistory?.[0].id, completed.id);
});

test("missing a club project deadline lowers board trust and raises pressure", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  club.boardTrust = 100;
  club.targetPosition = career.clubs.filter((item) => item.leagueId === club.leagueId).length;
  career.managerContract!.targetPosition = club.targetPosition;
  career.managerContract!.endSeason = 3;
  const approved = proposeClubProject(career, "finances", 3);
  // Give the club a deliberately unreachable target so its matchday revenue
  // cannot complete this project before the three-season deadline.
  getClub(approved).project!.target = Number.MAX_SAFE_INTEGER;
  const withoutPlan = structuredClone(approved);
  delete getClub(withoutPlan).project;
  let reviewed = approved;
  let comparison = withoutPlan;
  for (let season = 0; season < 3; season += 1) {
    reviewed.round = getSeasonWeekCount() + 1;
    comparison.round = getSeasonWeekCount() + 1;
    reviewed = beginNextSeason(reviewed);
    comparison = beginNextSeason(comparison);
  }
  assert.equal(getClub(reviewed).project?.status, "Missed");
  assert.equal(getClub(reviewed).project?.seasonsRemaining, 0);
  assert.equal(getClub(reviewed).boardTrust, getClub(comparison).boardTrust - 7);
  assert.equal(reviewed.pressure, (comparison.pressure ?? 18) + 6);
  assert.ok(reviewed.news.some((item) => item.headline.includes("fall short")));
});

test("stadium and league project metrics update from completed construction and table finishes", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  club.boardTrust = 100;
  club.targetPosition = getCurrentLeague(career).clubs;
  career.managerContract!.targetPosition = club.targetPosition;
  career.managerContract!.endSeason = 3;
  const stadiumPlan = proposeClubProject(career, "stadium", 3);
  getClub(stadiumPlan).stadium.capacity = getClub(stadiumPlan).project!.target;
  stadiumPlan.round = getSeasonWeekCount() + 1;
  const stadiumReview = beginNextSeason(stadiumPlan);
  assert.equal(getClub(stadiumReview).project?.status, "Completed");

  // This fixture advances an unplayed season. Set a reachable target so the
  // tied opening table cannot depend on alphabetical ordering.
  getClub(stadiumReview).targetPosition = getCurrentLeague(stadiumReview).clubs;
  const leaguePlan = proposeClubProject(stadiumReview, "league", 3);
  assert.equal(getClub(leaguePlan).project?.target, 2);
  leaguePlan.round = getSeasonWeekCount() + 1;
  const leagueReview = beginNextSeason(leaguePlan);
  assert.equal(getClub(leagueReview).project?.status, "Active");
  assert.equal(getClub(leagueReview).project?.current, 1);
  assert.equal(getClubProjectProgress(getClub(leagueReview).project!), 50);
});

test("club DNA is distinct, compatible with the starting tactics and shapes scouting", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const club = getClub(career);
  assert.ok(club.dna);
  assert.equal(career.style, club.dna!.tacticalIdentity);
  assert.equal(getClubDNAStatus(career).styleFit, 100);
  assert.ok(new Set(career.clubs.map((entry) => JSON.stringify(entry.dna))).size > 100, "club identities are individually seeded");

  const changed = structuredClone(career);
  changed.style = (["Possession", "High press", "Counter attack"] as const).find((style) => style !== club.dna!.tacticalIdentity)!;
  assert.equal(getClubDNAStatus(changed).styleFit, 0, "a new style starts without earned acceptance");

  const youthTarget = career.players.find((player) => player.age < 18 && player.clubId !== career.clubId)!;
  const provenTalentPolicy = structuredClone(career);
  getClub(provenTalentPolicy).dna!.recruitmentPolicy = "Proven talent";
  const academyPolicy = structuredClone(career);
  getClub(academyPolicy).dna!.recruitmentPolicy = "Academy pathway";
  assert.ok(getScoutingCost(academyPolicy, youthTarget.id) < getScoutingCost(provenTalentPolicy, youthTarget.id));
});

test("results gradually earn acceptance for a changed tactical identity", () => {
  const career = createCareer("Avery Stone", "WPR");
  const club = getClub(career);
  club.dna!.tacticalIdentity = "Possession";
  club.dna!.supporterIdentity = "Front-foot football";
  club.dna!.identityStrength = 85;
  club.dna!.styleAdaptation = { Possession: 100 };
  career.style = "Counter attack";
  const supporterLead = club.board!.find((member) => member.id === club.responsibilities!.supporters)!;
  supporterLead.ability = 50;
  assert.equal(getClubDNAStatus(career).supporterStyleFit, 38);
  const originalSupporters = getClub(career).supporterConfidence;
  let win: ReturnType<typeof playMatchday> | null = null;
  let loss: ReturnType<typeof playMatchday> | null = null;
  for (let seed = 1; seed <= 100 && (!win || !loss); seed += 1) {
    const result = playMatchday(career, seed);
    const [forGoals, againstGoals] = result.lastReport!.result.split("–").map(Number);
    if (forGoals > againstGoals) win ??= result;
    if (forGoals < againstGoals) loss ??= result;
  }
  assert.ok(win && loss, "a fixed seed range should produce wins and losses");
  assert.ok(getClubDNAStatus(win).styleFit > 0, "a win increases acceptance of the new style");
  assert.equal(getClub(loss).supporterConfidence, originalSupporters - 5, "strong traditions and a style supporters dislike add a point of frustration");
});

test("the set-piece designer persists valid starters and changes modelled match impact", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const starters = career.lineup.map((id) => career.players.find((player) => player.id === id)!);
  const originalPlan = getSetPiecePlan(career);
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const AIClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const aiPlan = getSetPiecePlan(career, AIClubId);
  const aiEffects = getSetPieceMatchEffects(career, AIClubId);
  assert.ok(aiPlan.cornerTakerId && !career.lineup.includes(aiPlan.cornerTakerId), "AI clubs receive their own automatic set-piece assignments");
  assert.ok(aiEffects.attackingXg > 0 && aiEffects.defendingXg > 0, "AI routines affect both their chance creation and the opponent's set-piece chances");
  assert.equal(getSetPiecePlan(setSetPieceSelection(career, "cornerDelivery", "Outswinging"), AIClubId).cornerDelivery, "Inswinging", "the manager's custom routine is not reused for AI clubs");
  assert.ok([originalPlan.cornerTakerId, originalPlan.cornerTargetId, originalPlan.freeKickTakerId, originalPlan.penaltyTakerId].every((id) => career.lineup.includes(id)));
  assert.ok(getSetPieceMatchEffects(career).attackingXg > 0);
  assert.ok(getSetPieceMatchEffects(career).defendingXg > 0);

  const alternateDelivery = setSetPieceSelection(career, "cornerDelivery", "Outswinging");
  assert.equal(getSetPiecePlan(alternateDelivery).cornerDelivery, "Outswinging");
  assert.notEqual(getSetPieceMatchEffects(alternateDelivery).attackingXg, getSetPieceMatchEffects(career).attackingXg);
  const alternateRoutine = setSetPieceSelection(career, "cornerRoutine", "Far-post overload");
  assert.equal(getSetPiecePlan(alternateRoutine).cornerRoutine, "Far-post overload");
  assert.notEqual(getSetPieceMatchEffects(alternateRoutine).attackingXg, getSetPieceMatchEffects(career).attackingXg, "the selected near/far-post routine changes both match modes through set-piece xG");
  assert.equal(setSetPieceSelection(career, "cornerRoutine", "Invalid routine"), career, "unsupported routines cannot be saved");
  const alternateDefence = setSetPieceSelection(career, "cornerDefence", "Zonal");
  assert.notEqual(getSetPieceMatchEffects(alternateDefence).defendingXg, getSetPieceMatchEffects(career).defendingXg);

  const newTaker = starters.find((player) => player.id !== originalPlan.cornerTakerId)!;
  const assigned = setSetPieceSelection(career, "cornerTakerId", newTaker.id);
  assert.equal(getSetPiecePlan(assigned).cornerTakerId, newTaker.id);
  assert.equal(setSetPieceSelection(career, "cornerTakerId", "opposition-player"), career, "assignments cannot point to players outside the selected XI");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(assigned)) as typeof career);
  assert.deepEqual(getSetPiecePlan(restored), getSetPiecePlan(assigned), "routine choices survive career save/load normalization");
});

test("set-piece duties keep a distinct primary and ordered availability backups", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const starters = career.lineup;
  let assigned = setSetPieceDutyPlayer(career, "freeKick", "primary", starters[0]);
  assigned = setSetPieceDutyPlayer(assigned, "freeKick", "backup-1", starters[1]);
  assigned = setSetPieceDutyPlayer(assigned, "freeKick", "backup-2", starters[2]);
  let duty = getSetPiecePlan(assigned).duties.freeKick;
  assert.equal(duty.primaryId, starters[0]);
  assert.deepEqual(duty.fallbackIds, [starters[1], starters[2]]);
  assert.equal(getSetPieceDutyTaker(assigned, "freeKick"), starters[0]);
  assert.equal(getSetPieceDutyTaker(assigned, "freeKick", [starters[1], starters[2]]), starters[1], "when the first choice is unavailable, use backup one");
  assert.equal(getSetPieceDutyTaker(assigned, "freeKick", [starters[2]]), starters[2], "continue down the ordered list when two players are unavailable");
  const primaryUnavailable = { ...assigned, players: assigned.players.map((player) => player.id === starters[0] ? { ...player, injuryWeeksRemaining: 2 } : player) };
  assert.equal(getSetPiecePlan(primaryUnavailable).duties.freeKick.primaryId, starters[1], "a saved first-choice injury promotes the named first backup");

  assigned = setSetPieceDutyPlayer(assigned, "freeKick", "primary", starters[1]);
  duty = getSetPiecePlan(assigned).duties.freeKick;
  assert.equal(duty.primaryId, starters[1]);
  assert.equal(duty.fallbackIds[0], starters[0], "moving a backup into first choice preserves the displaced taker as a backup");
  assert.equal(setSetPieceDutyPlayer(assigned, "freeKick", "backup-1", "opposition-player"), assigned, "a player outside the eligible selected XI cannot be assigned");

  const legacyTaker = setSetPieceSelection(career, "cornerTakerId", starters[3]);
  assert.equal(getSetPiecePlan(legacyTaker).duties.leftCorner.primaryId, starters[3]);
  assert.equal(getSetPiecePlan(legacyTaker).duties.rightCorner.primaryId, starters[3], "legacy corner taker edits map onto both corner sides");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(assigned)) as typeof career);
  assert.deepEqual(getSetPiecePlan(restored).duties, getSetPiecePlan(assigned).duties, "all duty orders persist through save/load normalization");
});

test("manager inbox keeps global transfer coverage in the newsroom and club business in the inbox", () => {
  const career = createCareer("Inbox Relevance Test", "WPR");
  career.news.unshift(
    { id: "global-ai-transfer", date: "01 Jul", headline: "A player joins another club", body: "A world transfer with no link to this club.", type: "transfer", relatedClubIds: ["ARS", "CHE"] },
    { id: "club-transfer", date: "01 Jul", headline: "A player joins this club", body: "A transfer involving the manager's club.", type: "transfer", relatedClubIds: [career.clubId] },
  );

  const inboxIds = new Set(getManagerInbox(career).map((message) => message.id));
  assert.equal(inboxIds.has("news:global-ai-transfer"), false, "unrelated world-market stories should not crowd the manager's inbox");
  assert.equal(inboxIds.has("news:club-transfer"), true, "business involving the manager's club remains in the inbox");
  assert.equal(inboxIds.has("news:welcome"), true, "club correspondence remains visible");
});

test("manager inbox delivers match briefings, press decisions and actionable transfer bids", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const beforeCommission = getManagerInbox(career);
  assert.equal(beforeCommission.some((message) => message.category === "Match analysis"), false, "a tactical briefing is not invented before scouting is complete");
  const commissioned = commissionOppositionScouting(career, fixture.id);
  assert.notEqual(commissioned, career);
  // Contract decisions are mandatory before advancing the calendar.
  let ready = commissioned;
  for (let batch = 0; batch < 20; batch++) {
    const contracts = getRequiredManagerInboxActions(ready).filter(message => message.id.startsWith("contract:"));
    if (!contracts.length) break;
    for (const message of contracts) if (message.references?.[0]) ready = resolveContractReview(ready, message.references[0].id);
  }
  assert.equal(getRequiredManagerInboxActions(ready).filter(message => message.id.startsWith("contract:")).length, 0);
  const delivered = advanceToNextCalendarEvent(ready);
  assert.equal(delivered.event, "scouting");
  const reported = delivered.career;
  reported.calendarDate = addCalendarDays(fixture.date, -1);
  const initial = getManagerInbox(reported);
  const briefing = initial.find((message) => message.category === "Scouting" && message.route === "tactics" && message.subject.startsWith("Opposition report filed"));
  const pressInvite = initial.find((message) => message.category === "Press conference");
  assert.ok(briefing, "opposition analysis should arrive before the next fixture");
  assert.ok(pressInvite, "the media invitation should appear shortly before the match");
  assert.equal(getUnreadManagerInboxCount(reported), initial.length);

  const read = markManagerInboxRead(reported, [briefing.id]);
  assert.equal(getManagerInbox(read).find((message) => message.id === briefing.id)?.read, true);
  assert.equal(markAllManagerInboxRead(read).inboxReadIds?.length, getManagerInbox(read).length);

  const initialClub = getClub(career);
  const managerApprovalBefore = getSupporterApproval(initialClub, "manager");
  const ownerApprovalBefore = getSupporterApproval(initialClub, "ownership");
  const answered = respondToPressConference(career, fixture.id, "Keep expectations measured");
  assert.equal(answered.pressConferenceResponses?.[fixture.id], "Keep expectations measured");
  assert.equal(getManagerInbox(answered).some((message) => message.id === pressInvite.id), false);
  assert.ok(getClub(answered).supporterGroups!.some((group) => group.managerApproval !== initialClub.supporterGroups!.find((previous) => previous.id === group.id)!.managerApproval), "measured public communication reaches manager approval");
  assert.ok(getClub(answered).supporterGroups!.some((group) => group.ownershipApproval !== initialClub.supporterGroups!.find((previous) => previous.id === group.id)!.ownershipApproval), "reassuring the board also affects ownership approval");
  assert.equal(respondToPressConference(answered, fixture.id, "Demand a response"), answered, "a press invitation can only be answered once");
  const demanded = respondToPressConference(career, fixture.id, "Demand a response");
  assert.ok(getSupporterApproval(getClub(demanded), "manager") < managerApprovalBefore, "a hard-line response can cost the manager support");
  assert.equal(getSupporterApproval(getClub(demanded), "ownership"), ownerApprovalBefore, "a hard-line response does not change the ownership rating");

  career.calendarDate ??= addCalendarDays(fixture.date, -1);
  const seller = getClub(career);
  const target = career.players.find((player) => player.clubId === seller.id && player.age >= 18 && player.contractYears >= 1)!;
  const buyer = career.clubs.filter((club) => club.id !== seller.id).sort((first, second) => second.balance - first.balance)[0];
  const offerId = "test-incoming-bid";
  career.incomingTransferOffers = [{ id: offerId, playerId: target.id, bidderClubId: buyer.id, fee: 100_000, date: career.calendarDate, expiresDate: addCalendarDays(career.calendarDate, 5), season: career.season, round: career.round, status: "Pending" }];
  career.deadlineDay = { date: career.calendarDate, minute: 20 * 60, closed: false, events: [{ id: `deadline-incoming:${offerId}`, minute: 20 * 60, status: "Offer", headline: "Formal bid arrives", body: "Resolve this bid." }] };
  const bidMessage = getManagerInbox(career).find((message) => message.id === `transfer-bid:${offerId}`);
  assert.ok(bidMessage, "a formal approach should have an inbox decision");
  assert.deepEqual(bidMessage.references?.map((reference) => reference.kind), ["player", "club"], "transfer messages link directly to the player and bidding club");
  const sold = resolveClubTransferBid(career, offerId, "Accept");
  assert.equal(sold.players.find((player) => player.id === target.id)?.clubId, buyer.id);
  assert.equal(sold.incomingTransferOffers?.[0].status, "Accepted");
  assert.equal(sold.deadlineDay?.events[0].status, "Completed", "accepting the bid updates its saved deadline wire row");
  assert.ok(sold.deadlineDay?.events[0].headline.includes("completes a move"));
  assert.ok(getClub(sold).balance >= seller.balance + 100_000);
  assert.ok(sold.transferHistory?.some((record) => record.id === offerId));

  const windowCareer = createCareer("Test Manager", "WPR");
  windowCareer.id = "inbox-window-test";
  const windowMatch = playMatchday(windowCareer, 5);
  const windowOffer = windowMatch.incomingTransferOffers?.find((offer) => offer.status === "Pending");
  assert.ok(windowOffer, "AI clubs should generate a real bid during the summer transfer window");
  assert.ok(windowMatch.news.some((news) => news.id === `incoming-bid:${windowOffer.id}` && news.urgent), "the formal approach should raise an urgent club alert");
  assert.equal(getManagerInbox(windowMatch).filter((message) => message.category === "Transfer offer").length, 1, "the bid should have one actionable inbox entry, without a duplicate news message");
  const pausedDay = advanceCareerCalendarDay(windowMatch);
  assert.equal(pausedDay.event, "inbox");
  assert.equal(pausedDay.advancedDays, 0);
  assert.equal(pausedDay.career, windowMatch, "the calendar must stop until the bid is resolved");
  windowMatch.deadlineDay = { date: windowOffer.date, minute: 20 * 60, closed: false, events: [{ id: `deadline-incoming:${windowOffer.id}`, minute: 20 * 60, status: "Offer", headline: "Formal bid arrives", body: "Resolve this bid." }] };
  const rejected = resolveClubTransferBid(windowMatch, windowOffer.id, "Reject");
  assert.equal(rejected.incomingTransferOffers?.[0].status, "Rejected");
  assert.equal(rejected.deadlineDay?.events[0].status, "Failed", "rejecting the bid leaves a truthful failure state in the deadline wire");
  assert.ok(rejected.deadlineDay?.events[0].headline.includes("Bid rejected"));
  let cleared = rejected;
  for (let batch = 0; batch < 10; batch++) {
    const contracts = getRequiredManagerInboxActions(cleared).filter(message => message.id.startsWith("contract:"));
    if (!contracts.length) break;
    for (const message of contracts) if (message.references?.[0]) cleared = resolveContractReview(cleared, message.references[0].id);
  }
  const resumed = advanceCareerCalendarDay(cleared);
  assert.ok(!getRequiredManagerInboxActions(cleared).some(message => message.id === `transfer-bid:${windowOffer.id}`), "the resolved bid no longer blocks the calendar");
  // Other competitions may settle on the current date before the clock moves.
  // This is a valid calendar step when the saved fixture results change.
  const settledWorldFixture = resumed.event === "day" && resumed.advancedDays === 0
    && (resumed.career.continentalFixtures ?? []).some(fixture => fixture.played
      && !cleared.continentalFixtures?.find(previous => previous.id === fixture.id)?.played);
  assert.ok(resumed.advancedDays === 1 || resumed.event === "inbox" || resumed.event === "preseason" || settledWorldFixture, resumed.message);
});

test("the tactical laboratory reads the opponent, rehearses a counter and uses it once", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const initialPreview = getMatchPreparation(career);
  assert.ok(initialPreview);
  assert.equal(initialPreview.report, null, "opponent tactical information remains hidden until scouts return");
  assert.equal(initialPreview.recommendedPlan, null);
  const commissioned = commissionOppositionScouting(career, initialPreview.fixture.id);
  let ready = commissioned;
  for (let batch = 0; batch < 20; batch++) {
    const contracts = getRequiredManagerInboxActions(ready).filter(message => message.id.startsWith("contract:"));
    if (!contracts.length) break;
    for (const message of contracts) if (message.references?.[0]) ready = resolveContractReview(ready, message.references[0].id);
  }
  const delivered = advanceToNextCalendarEvent(ready);
  assert.equal(delivered.event, "scouting");
  const scoutedCareer = delivered.career;
  const preview = getMatchPreparation(scoutedCareer);
  assert.ok(preview);
  assert.ok(preview.report);
  assert.ok(preview.recommendedPlan);
  assert.equal(preview.opponentFormation, preview.opponent.aiTactics?.formation);
  assert.equal(preview.opponentMentality, preview.opponent.aiTactics?.mentality);
  assert.equal(preview.recommendedStyle, preview.opponentStyle === "Possession" ? "High press" : preview.opponentStyle === "High press" ? "Counter attack" : "Possession");
  assert.equal(preview.styleAdvantage, tacticalStyleAdvantage(career.style as "Possession" | "High press" | "Counter attack", preview.opponentStyle as "Possession" | "High press" | "Counter attack"));
  assert.equal(preview.recommendedPlan, preview.opponentStyle === "Possession" ? "Press their build-up" : preview.opponentStyle === "High press" ? "Break the press" : "Protect against counters");
  const prepared = setMatchPreparation(scoutedCareer, preview.recommendedPlan);
  const rehearsal = getMatchPreparation(prepared);
  assert.equal(rehearsal?.plan, preview.recommendedPlan);
  assert.ok(rehearsal!.matchRatingAdjustment > 0);
  const mismatchedPlan = MATCH_PREPARATION_PLANS.find((plan) => plan !== preview.recommendedPlan)!;
  assert.equal(getMatchPreparation(setMatchPreparation(scoutedCareer, mismatchedPlan))?.matchRatingAdjustment, -0.2);

  const played = playMatchday(prepared, 4319);
  assert.ok(played.lastReport?.notes.some((note) => note.includes("Rehearsal matches")));
  assert.equal(played.matchPreparation, undefined, "the selected rehearsal is consumed by its targeted fixture");
  const playedFixture = played.fixtures.find((item) => item.id === initialPreview.fixture.id)!;
  assert.equal(playedFixture.homeStartingPlayerIds?.length, 11, "played league fixtures preserve the kickoff home XI");
  assert.equal(playedFixture.awayStartingPlayerIds?.length, 11, "played league fixtures preserve the kickoff away XI");
});

test("TC-005 opposition reports take time, reveal evidence after delivery and persist for the club", () => {
  const career = createCareer("TC-005 scouting", "WPR");
  const firstRead = getMatchPreparation(career)!;
  const opponentId = firstRead.opponent.id;
  const opponentClub = getClub(career, opponentId);
  const observedStyle: FootballStyle = opponentClub.dna?.tacticalIdentity === "Possession" ? "High press" : "Possession";
  opponentClub.aiTactics = { ...opponentClub.aiTactics!, style: observedStyle };
  assert.equal(firstRead.opponentConfidence, 0);
  assert.equal(firstRead.opponentSampleSize, 0);
  assert.equal(firstRead.opponentForm.length, 0);
  assert.equal(firstRead.opponentPattern, null);
  assert.equal(firstRead.opponentStrength, null);
  assert.equal(firstRead.opponentWeakness, null);

  const commissioned = commissionOppositionScouting(career, firstRead.fixture.id);
  const assignment = getOppositionScoutingAssignment(commissioned, firstRead.fixture.id);
  assert.ok(assignment);
  assert.equal(assignment.status, "In progress");
  assert.ok(getOppositionScoutingDaysRemaining(commissioned, assignment) >= 1);
  assert.equal(getMatchPreparation(commissioned)?.report, null, "commissioning does not disclose the findings instantly");
  assert.ok(getClub(career).balance - getClub(commissioned).balance === firstRead.scoutingCost && firstRead.scoutingCost > 0, "the quoted assignment cost is charged exactly once");
  assert.equal(commissionOppositionScouting(commissioned, firstRead.fixture.id), commissioned, "one report cannot be commissioned twice for the same fixture");
  const unfunded = structuredClone(career);
  getClub(unfunded).balance = 0;
  assert.equal(commissionOppositionScouting(unfunded, firstRead.fixture.id), unfunded, "the club cannot commission a report it cannot afford");
  const tooLate = structuredClone(career);
  tooLate.calendarDate = addCalendarDays(firstRead.fixture.date, -1);
  assert.equal(commissionOppositionScouting(tooLate, firstRead.fixture.id), tooLate, "a one-day lead time is too short to commission a report");

  const recent = commissioned.fixtures
    .filter((item) => item.id !== firstRead.fixture.id && (item.homeClubId === opponentId || item.awayClubId === opponentId))
    .sort((first, second) => first.date.localeCompare(second.date))
    .slice(0, 5);
  assert.equal(recent.length, 5);
  const historicOutcomes = ["W", "D", "L", "W", "W"] as const;
  const striker = career.players.find((player) => player.clubId === opponentId && player.position === "FWD")!;
  const creator = career.players.find((player) => player.clubId === opponentId && player.position === "MID")!;
  const opponentSquad = career.players.filter((player) => player.clubId === opponentId && player.age >= 16);
  const consistentStarters = opponentSquad.slice(0, 11);
  const rotatingStarter = opponentSquad[11];
  assert.equal(consistentStarters.length, 11);
  assert.ok(rotatingStarter);
  recent.forEach((item, index) => {
    item.date = addCalendarDays(firstRead.fixture.date, index - 5);
    const opponentIsHome = item.homeClubId === opponentId;
    const outcome = historicOutcomes[index];
    const goalsFor = outcome === "D" ? 1 : outcome === "W" ? 2 : 0;
    const goalsAgainst = outcome === "D" ? 1 : outcome === "W" ? 0 : 2;
    item.played = true;
    item.homeGoals = opponentIsHome ? goalsFor : goalsAgainst;
    item.awayGoals = opponentIsHome ? goalsAgainst : goalsFor;
    const observedStarters = index === 4 ? [...consistentStarters.slice(0, 10), rotatingStarter] : consistentStarters;
    if (opponentIsHome) item.homeStartingPlayerIds = observedStarters.map((player) => player.id);
    else item.awayStartingPlayerIds = observedStarters.map((player) => player.id);
    const opponentStats = { shots: 6 + index, shotsOnTarget: 2 + index, possession: 50 + index, corners: 3, expectedGoals: 0.8 };
    const otherStats = { shots: 5, shotsOnTarget: 2, possession: 50, corners: 2, expectedGoals: 0.6 };
    item.stats = opponentIsHome ? { home: opponentStats, away: otherStats } : { home: otherStats, away: opponentStats };
    item.events = Array.from({ length: goalsFor }, (_, goalIndex) => ({
      id: `${item.id}-scout-goal-${goalIndex}`,
      minute: 15 + goalIndex * 20,
      type: "goal" as const,
      clubId: opponentId,
      playerId: striker.id,
      playerName: striker.name,
      assistPlayerId: goalIndex === 0 ? creator.id : undefined,
      assistPlayerName: goalIndex === 0 ? creator.name : undefined,
      description: `${striker.name} scores for ${getClub(career, opponentId).name}.`,
    }));
  });

  let readyToAdvance = commissioned;
  for (const player of commissioned.players.filter((item) => item.clubId === commissioned.clubId && item.age >= 16 && item.contractYears <= 1)) {
    readyToAdvance = resolveContractReview(readyToAdvance, player.id);
  }
  const delivered = advanceToNextCalendarEvent(readyToAdvance);
  assert.equal(delivered.event, "scouting", `calendar advancement stops when the report is due: ${delivered.message}; required: ${getRequiredManagerInboxActions(readyToAdvance).map((item) => item.id).join(", ")}`);
  const completed = delivered.career;
  const report = getMatchPreparation(completed)!;
  assert.ok(report.report);
  assert.equal(report.opponentSampleSize, 5);
  assert.equal(report.opponentStyle, observedStyle, "the filed style read reflects the opponent's current tactical setup");
  assert.equal(report.opponentForm.join(""), "WWLDW", "form is shown latest first and respects the opponent's home/away score");
  assert.deepEqual(report.report?.opponentKeyPlayers?.slice(0, 2).map((player) => [player.playerId, player.goals, player.assists]), [
    [striker.id, 7, 0],
    [creator.id, 0, 4],
  ], "the threat list is counted from actual goals and assists in those five match reports");
  assert.equal(report.report?.opponentLineupSampleSize, 5, "the dossier counts only reports with an observed starting XI");
  assert.equal(report.report?.opponentStatsSampleSize, 5, "the dossier counts reports with actual match statistics");
  assert.equal(report.report?.opponentAveragePossession, 52);
  assert.equal(report.report?.opponentAverageShots, 8);
  assert.equal(report.report?.opponentAverageShotsOnTarget, 4);
  assert.equal(report.report?.opponentObservedPlayers?.find((player) => player.playerId === consistentStarters[0].id)?.starts, 5, "regular starters are identified from saved lineups");
  assert.equal(report.report?.opponentObservedPlayers?.find((player) => player.playerId === consistentStarters[10].id)?.starts, 4, "the report distinguishes regulars from a player rotated for one of five matches");
  assert.ok(report.opponentConfidence >= 28 && report.opponentConfidence <= 92, "confidence is calibrated from staff and evidence");
  const noHistory = advanceToNextCalendarEvent(commissionOppositionScouting(career, firstRead.fixture.id)).career;
  assert.ok(report.opponentConfidence > getMatchPreparation(noHistory)!.opponentConfidence, "more reviewed results increase confidence in the report");
  assert.equal(report.recommendedPlan, report.opponentStyle === "Possession" ? "Press their build-up" : report.opponentStyle === "High press" ? "Break the press" : "Protect against counters");
  assert.deepEqual(getMatchPreparation(completed), report, "scout confidence and recommendations are stable for the same career evidence");
  const opponent = completed.clubs.find((club) => club.id === opponentId)!;
  opponent.aiTactics = { ...opponent.aiTactics!, style: "Counter attack" };
  assert.deepEqual(getMatchPreparation(completed)?.report, report.report, "the filed dossier is a saved snapshot, not a live leak of opponent tactics");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(completed)) as typeof completed);
  assert.deepEqual(getMatchPreparation(restored)?.report, report.report, "the manager and club scouting record survives save/load normalization");
  const legacyReport = structuredClone(completed);
  delete legacyReport.oppositionScoutingReports?.[0].opponentKeyPlayers;
  assert.deepEqual(getMatchPreparation(normalizeCareer(legacyReport))?.report?.opponentKeyPlayers, [], "older opposition reports migrate with an empty evidence list");
  delete legacyReport.oppositionScoutingReports?.[0].opponentObservedPlayers;
  assert.deepEqual(getMatchPreparation(normalizeCareer(legacyReport))?.report?.opponentObservedPlayers, [], "older opposition reports migrate without invented lineup evidence");
});

test("manager briefing turns live injuries, board pressure and opponent scouting into actionable advice", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const injuredStarter = career.players.find((player) => player.id === career.lineup[0])!;
  injuredStarter.injury = "Hamstring strain";
  injuredStarter.injuryWeeksRemaining = 3;
  career.pressure = 81.4;
  career.winlessRun = 8;

  const match = getMatchPreparation(career)!;
  const mismatchedPlan = MATCH_PREPARATION_PLANS.find((plan) => plan !== match.recommendedPlan)!;
  const preparedCareer = setMatchPreparation(career, mismatchedPlan);
  const briefing = getManagerBriefing(preparedCareer);

  assert.ok(briefing.some((item) => item.id === "selection-injuries" && item.route === "squad" && item.evidence.includes("3 weeks")));
  assert.ok(briefing.some((item) => item.id === "board-pressure" && item.priority === "Urgent" && item.evidence.includes("8 without a win")));
  assert.ok(briefing.some((item) => item.id === `match-preparation-${match.fixture.id}` && item.priority === "Watch" && item.route === "tactics"));
  assert.ok(briefing.every((item) => item.headline.length > 0 && item.detail.length > 0 && item.evidence.length > 0));
  assert.deepEqual(getManagerBriefing(preparedCareer), briefing, "the briefing is deterministic for a fixed career state");
});

test("manager briefing highlights contract risk, academy upside and respects its display limit", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const senior = career.players.find((player) => player.clubId === career.clubId && player.age >= 18)!;
  senior.contractYears = 1;
  for (const player of career.players) {
    if (player.clubId === career.clubId && player.age <= 20) player.potential = Math.min(99, player.overall + 25);
  }

  const briefing = getManagerBriefing(career, 6);
  assert.ok(briefing.some((item) => item.id === "contract-watch" && item.route === "transfers" && item.evidence.includes("due within a season")));
  assert.ok(briefing.some((item) => item.id.startsWith("academy-pathway-") && item.route === "academy"));
  assert.ok(getManagerBriefing(career, 2).length <= 2);
  assert.ok(getManagerBriefing(career, 0).length <= 1);
  assert.deepEqual(getManagerBriefing(career, Number.NaN), getManagerBriefing(career), "an invalid limit falls back to the normal briefing size");
});

test("match reports carry rivalry, debut and former-club context", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const userClub = getClub(career);
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const opponent = getClub(career, fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId);
  userClub.rivals = [opponent.id];
  for (const playerId of career.lineup) {
    const player = career.players.find((entry) => entry.id === playerId)!;
    player.clubHistory!.push({ clubId: opponent.id, clubName: opponent.name, country: opponent.country, fromSeason: 1, toSeason: 1, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  }
  let report: ReturnType<typeof playMatchday> | null = null;
  for (let seed = 1; seed <= 40 && !report; seed += 1) {
    const played = playMatchday(career, seed);
    if (played.lastReport?.notes.some((note) => note.includes("scores against a former club"))) report = played;
  }
  assert.ok(report, "the starting XI should have a scoring chance across the fixed seed range");
  assert.ok(report.lastReport!.notes.some((note) => note.includes("Derby context")));
  assert.ok(report.lastReport!.notes.some((note) => note.includes("First-team debut")));
  assert.ok(report.lastReport!.notes.some((note) => note.includes("scores against a former club")));
});

test("career save library summaries identify the manager, club and progress", () => {
  const career = createCareer("Avery Stone", "WPR");
  career.season = 4;
  career.round = 17;
  assert.deepEqual(summarizeCareerSave(career, "2026-11-23T12:00:00.000Z"), {
    id: career.id,
    name: `Avery Stone · ${getClub(career).name}`,
    lineage: null,
    manager: "Avery Stone",
    club: getClub(career).name,
    country: getClub(career).country,
    season: 4,
    round: 17,
    updatedAt: "2026-11-23T12:00:00.000Z",
  });
});

test("named career branches preserve an independent snapshot and record their timeline origin", () => {
  const source = createCareer("Avery Stone", "WPR");
  source.saveName = "Original campaign";
  source.season = 3;
  source.round = 12;
  const branch = branchCareerTimeline(source, "  The   Rebuild  ");
  assert.ok(branch);
  assert.notEqual(branch.id, source.id, "a branch is stored as a separate career save");
  assert.equal(branch.saveName, "The Rebuild");
  assert.deepEqual(branch.timelineOrigin, {
    careerId: source.id,
    saveName: "Original campaign",
    season: 3,
    round: 12,
    date: source.calendarDate,
  });
  assert.equal(branch.timelineDepth, 1);
  assert.equal(branch.clubs[0].balance, source.clubs[0].balance, "the branch begins from the exact same snapshot");
  branch.clubs[0].balance += 1_000_000;
  assert.notEqual(branch.clubs[0].balance, source.clubs[0].balance, "later changes cannot mutate the original save");
  const nested = branchCareerTimeline(branch, "The Rebuild · Second Route");
  assert.ok(nested);
  assert.equal(nested.timelineDepth, 2);
  assert.equal(nested.timelineOrigin?.careerId, branch.id, "a nested branch records its immediate parent");
  assert.equal(branchCareerTimeline(source, "   "), null, "blank names are rejected");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(branch)) as typeof branch);
  assert.equal(restored.schemaVersion, 56);
  assert.equal(restored.saveName, "The Rebuild");
  assert.deepEqual(restored.timelineOrigin, branch.timelineOrigin);
  const branchSummary = summarizeCareerSave(restored, "2026-11-23T12:00:00.000Z");
  assert.equal(branchSummary.name, "The Rebuild");
  assert.equal(branchSummary.lineage, "Alternate timeline · from Original campaign");
});

test("the global world has playable national leagues, unique clubs and deep player records", () => {
  const continents = new Set(WORLD_COUNTRIES.map((entry) => entry.continent));
  assert.deepEqual([...continents].sort(), ["Africa", "Asia", "Europe", "North America", "Oceania", "South America"]);
  assert.equal(WORLD_LEAGUES.length, (WORLD_COUNTRIES.length - 1) * 2);
  assert.equal(WORLD_CLUB_SEEDS.length, WORLD_LEAGUES.reduce((total, league) => total + league.clubs, 0));
  assert.ok(WORLD_LEAGUES.every((league) => league.clubs >= 10 && league.clubs % 2 === 0 && league.rounds >= league.clubs - 1));
  assert.ok(WORLD_COUNTRIES.filter((entry) => entry.country !== "England").every((entry) => WORLD_LEAGUES.some((league) => league.country === entry.country && league.tier === 1) && WORLD_LEAGUES.some((league) => league.country === entry.country && league.tier === 2)));
  assert.ok(WORLD_LEAGUES.filter((league) => league.tier === 1).every((league) => league.relegationPlaces === 2));
  assert.ok(WORLD_LEAGUES.filter((league) => league.tier === 2).every((league) => league.promotionPlaces === 2 && league.automaticPromotion === 2));
  assert.ok(WORLD_LEAGUES.every((league) => WORLD_CITY_NAMES_BY_COUNTRY[league.country]?.length > 0));
  assert.ok(WORLD_CLUB_SEEDS.every((club) => WORLD_CITY_NAMES_BY_COUNTRY[club.country]?.includes(club.city)));
  assert.ok(WORLD_CLUB_SEEDS.every((club) => club.name.includes(club.city) || club.name.includes(worldClubCityAnchor(club.city))), "club names retain the full city or a recognizable city anchor");
  assert.equal(new Set(WORLD_CLUB_SEEDS.map((club) => club.short)).size, WORLD_CLUB_SEEDS.length);
  assert.equal(new Set(WORLD_CLUB_SEEDS.map((club) => club.name)).size, WORLD_CLUB_SEEDS.length);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Spain")?.clubs, 20);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Spain" && league.tier === 2)?.clubs, 22);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "France")?.clubs, 18);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Italy")?.clubs, 20);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Germany")?.clubs, 18);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Japan")?.clubs, 20);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 2)?.clubs, 20);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Brazil")?.clubs, 20);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "Argentina")?.clubs, 30);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "United States")?.clubs, 30);
  assert.equal(WORLD_LEAGUES.find((league) => league.country === "United States" && league.tier === 2)?.clubs, 24);
  for (const league of WORLD_LEAGUES) {
    const clubIds = WORLD_CLUB_SEEDS.filter((club) => club.leagueId === league.id).map((club) => club.short);
    const fixtures = generateFixtures(1, clubIds, league.id);
    assert.equal(fixtures.length, league.clubs * league.rounds / 2);
    assert.ok(clubIds.every((clubId) => fixtures.filter((fixture) => fixture.homeClubId === clubId || fixture.awayClubId === clubId).length === league.rounds));
  }
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Spain" && club.city === "Sevilla"));
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "France" && club.city === "Paris"));
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Spain" && club.name === "Sevilla Vega"));
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "France" && club.name === "Paris Union"));
  const seededClubNames = [...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map((club) => club.name.normalize("NFKD").toLocaleLowerCase("en").replace(/[^\p{L}\p{N}]+/gu, " ").trim());
  assert.equal(new Set(seededClubNames).size, seededClubNames.length, "default club identities are unique across the full world database");
  assert.ok([...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].every((club) => club.name.trim().split(/\s+/).length <= 5), "seeded club identities remain short enough for tables and scoreboards");
  assert.equal(new Set([...ENGLISH_CLUB_SEEDS, ...WORLD_CLUB_SEEDS].map((club) => club.country ?? "England")).size, WORLD_COUNTRIES.length, "the seeded catalogue covers all represented countries");
  for (const city of ["Lille", "Lyon", "Nantes"]) {
    const cityClubs = WORLD_CLUB_SEEDS.filter((club) => club.country === "France" && club.city === city);
    assert.ok(cityClubs.length >= 3, `${city} should support several distinct clubs across the two divisions`);
    assert.equal(new Set(cityClubs.map((club) => club.name)).size, cityClubs.length, `${city} clubs should have distinct identities`);
    assert.ok(cityClubs.every((club) => club.name.includes(city)), `${city} should remain visible in each club name`);
    assert.ok(new Set(cityClubs.map((club) => club.name.split(" ")[0])).size >= 3, `${city} should use several naming structures, not only city-first names`);
    assert.equal(new Set(cityClubs.map((club) => club.name.split(city).join("{city}").toLocaleLowerCase("fr"))).size, cityClubs.length, `${city} clubs should not reuse the same naming construction`);
  }
  for (const league of WORLD_LEAGUES.filter((entry) => entry.tier === 1)) {
    const clubs = WORLD_CLUB_SEEDS.filter((club) => club.leagueId === league.id);
    const namingForms = new Set(clubs.map((club) => club.name.split(club.city).join("{city}").toLocaleLowerCase("en").replace(/\s+/g, " ").trim()));
    assert.ok(namingForms.size >= Math.min(8, Math.ceil(league.clubs / 2)), `${league.country} should use a varied mix of naming forms across its top flight`);
  }
  const realFrenchClubNames = new Set(["lille osc", "olympique lyonnais", "fc nantes", "olympique de marseille", "paris saint-germain", "girondins de bordeaux"]);
  assert.ok(WORLD_CLUB_SEEDS.filter((club) => club.country === "France").every((club) => !realFrenchClubNames.has(club.name.toLocaleLowerCase("en"))));
  assert.ok(WORLD_CLUB_SEEDS.every((club) => !club.name.endsWith(` ${club.country}`) || club.city.endsWith(club.country)), "duplicate names should use a local football identity, except where the city itself contains the country name");
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Japan" && /Tokyo (Kuroshio|Akatsuki|Aozora|Kintsugi|Raiden|Yamabiko|Shinkai|Hinode|Kazanami|Tenku|Asahi|Sazanami)/.test(club.name)));
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Japan" && club.city === "Tokyo"));
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Nauru" && club.city === "Yaren"));
  const squadDepth = getWorldSquadDepth();
  assert.equal(squadDepth.clubs, ENGLISH_CLUB_SEEDS.length + WORLD_CLUB_SEEDS.length);
  assert.ok(squadDepth.firstTeamMinimum >= 18);
  assert.ok(squadDepth.reserveMinimum >= 10);
  assert.ok(squadDepth.academyMinimum >= 12);
  const names = new Set<string>();
  for (let index = 0; index < WORLD_PLAYER_COUNT; index += 1) names.add(getWorldPlayerName(index));
  assert.equal(names.size, WORLD_PLAYER_COUNT);
  assert.ok(WORLD_CLUB_SEEDS.every((club) => WORLD_LEAGUES.some((league) => league.id === club.leagueId && league.country === club.country)));
  assert.ok(STAFF_ROLES.includes("First-Team Manager"));
});

test("club names and badge labels stay readable across the world and old careers", () => {
  assert.ok(CLUB_OPTIONS.every((club) => !/\d/.test(club.name)), "club names must not expose database numbers");
  assert.ok(CLUB_OPTIONS.every((club) => !/\d/.test(club.shortName)), "badge labels must not expose database numbers");
  assert.ok(CLUB_OPTIONS.every((club) => !/\b(?:of|the|and|on|upon|in|at|by|to|under|over|de|del|la|le|el)$/i.test(club.shortName)), "badge labels must not end on a clipped place-name connector");
  const nameCounts = new Map<string, number>();
  for (const club of CLUB_OPTIONS) {
    const key = club.name.normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "").toLocaleLowerCase("en");
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const duplicateNames = [...nameCounts].filter(([, count]) => count > 1).map(([name]) => name);
  assert.deepEqual(duplicateNames, [], `clubs in the worldwide directory need distinct display names: ${duplicateNames.slice(0, 20).join(", ")}`);

  const retiredIndustrialLabels = /\b(?:Clayworks|Windmill|Forges|Engine Works|Lace|Loom|Promenade)\b/i;
  assert.ok(ENGLISH_CLUB_SEEDS.every((club) => !retiredIndustrialLabels.test(club.name)), "seeded English club names should not use the old random industrial labels");
  assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === "Stoke-on-Trent" && club.name === "Stoke-on-Trent Athletic"));
  assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === "Birmingham" && club.name === "Birmingham Borough"));

  const migratedCareer = createCareer("Saved Name", "WPR");
  const formerDefault = migratedCareer.clubs.find((club) => club.id === "KHF")!;
  formerDefault.name = "Stoke-on-Trent Clayworks";
  const renamedByPlayer = migratedCareer.clubs.find((club) => club.id === "NPA")!;
  renamedByPlayer.name = "Wearside Community Club";
  const grimsbySeed = ENGLISH_CLUB_SEEDS.find((club) => club.city === "Grimsby")!;
  migratedCareer.clubs.find((club) => club.id === grimsbySeed.short)!.name = "Grimsby Town";
  migratedCareer.news.unshift({
    id: "old-default-club-name",
    date: "Today",
    headline: "Stoke-on-Trent Clayworks announce a new captain",
    body: "The board confirmed the appointment this morning.",
    type: "club",
    relatedClubIds: ["KHF"],
  });
  const migratedNames = normalizeCareer(migratedCareer);
  assert.equal(getClub(migratedNames, "KHF").name, "Stoke-on-Trent Athletic", "an old generated default migrates to its current identity");
  assert.equal(getClub(migratedNames, "NPA").name, "Wearside Community Club", "a player-edited club identity is preserved");
  assert.equal(getClub(migratedNames, grimsbySeed.short).name, "Grimsby Mariners", "a saved real-club collision migrates to the fictional club identity");
  assert.match(migratedNames.news[0]?.headline ?? "", /Stoke-on-Trent Athletic/, "saved articles follow the renamed default club");

  const career = createCareer("Name Check", "WPR");
  const savedClub = career.clubs.find((club) => club.id === "WPR")!;
  savedClub.name = "Newcastle upon Tyne Windmill";
  savedClub.shortName = "Newcastle upon";
  savedClub.city = "Newcastle upon Tyne";
  assert.equal(getClub(normalizeCareer(career), "WPR").shortName, "Newcastle Windmill", "loading repairs clipped labels");

  savedClub.name = "Plymouth Sound WPR206";
  savedClub.shortName = "WPR206";
  const savedPlayer = career.players.find((player) => player.clubId === "WPR" && player.age >= 16)!;
  savedPlayer.clubHistory = [{ clubId: "WPR", clubName: savedClub.name, country: "England", fromSeason: 1, toSeason: null, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 }];
  career.history = [{ season: career.season, club: savedClub.name, clubId: "WPR", leagueId: savedClub.leagueId, position: 1, points: 0, wins: 0 }];
  career.transferHistory = [{ id: "legacy-label-check", season: career.season, playerId: savedPlayer.id, playerName: savedPlayer.name, fromClubId: "WPR", fromClubName: savedClub.name, toClubId: "WPR", toClubName: savedClub.name, fee: 0, date: "Today" }];
  career.news.unshift({ id: "legacy-coded-club-story", date: "Today", headline: `A new chapter for ${savedClub.name}`, body: `${savedClub.name} have confirmed their plans for the season.`, type: "club", relatedClubIds: ["WPR"] });
  const normalized = normalizeCareer(career);
  assert.equal(getClub(normalized, "WPR").name, "Plymouth Sound", "legacy club names lose their internal numeric suffix");
  assert.equal(normalized.players.find((player) => player.id === savedPlayer.id)?.clubHistory?.[0]?.clubName, "Plymouth Sound", "old player histories point to the readable club name");
  assert.equal(normalized.history[0]?.club, "Plymouth Sound", "archived club records point to the readable club name");
  assert.equal(normalized.transferHistory?.[0]?.fromClubName, "Plymouth Sound", "transfer records repair coded club labels");
  assert.match(normalized.news[0]?.headline ?? "", /Plymouth Sound/);
  assert.doesNotMatch(`${normalized.news[0]?.headline} ${normalized.news[0]?.body}`, /\d/);

  const concatenatedLegacy = structuredClone(normalized);
  const concatenatedClub = concatenatedLegacy.clubs.find((club) => club.id === "WPR")!;
  concatenatedClub.name = "PlymouthSound206";
  concatenatedClub.shortName = "PlymouthSound206";
  assert.equal(getClub(normalizeCareer(concatenatedLegacy), "WPR").name, "Plymouth Sound", "legacy identifiers joined directly to club names are repaired too");

  const codedSuffixCareer = structuredClone(normalized);
  const codedSuffixClub = codedSuffixCareer.clubs.find((club) => club.id === "WPR")!;
  codedSuffixClub.name = "Plymouth Sound WPR";
  codedSuffixClub.shortName = "Plymouth Sound WPR";
  assert.equal(getClub(normalizeCareer(codedSuffixCareer), "WPR").name, "Plymouth Sound", "legacy saved labels drop a separated internal club code");
  codedSuffixClub.name = "PlymouthSoundWPR";
  assert.equal(getClub(normalizeCareer(codedSuffixCareer), "WPR").name, "Plymouth Sound", "legacy saved labels drop a joined internal club code");

  const opaqueNameCareer = structuredClone(normalized);
  const opaqueNameClub = opaqueNameCareer.clubs.find((club) => club.id === "WPR")!;
  opaqueNameClub.name = "PIN158";
  assert.equal(getClub(normalizeCareer(opaqueNameCareer), "WPR").name, "Plymouth Sound", "opaque migrated club codes resolve back to the known club identity");

  const alphaCodeCareer = structuredClone(normalized);
  const alphaCodeClub = alphaCodeCareer.clubs.find((club) => club.id === "WPR")!;
  alphaCodeClub.name = "WKV";
  alphaCodeClub.shortName = "SABO68";
  const repairedAlphaCode = getClub(normalizeCareer(alphaCodeCareer), "WPR");
  assert.equal(repairedAlphaCode.name, "Plymouth Sound", "unrelated uppercase fixture keys never become club names");
  assert.equal(repairedAlphaCode.shortName, "Plymouth Sound", "numeric fixture keys never become badge labels");
});

test("legacy scoreboard codes resolve to readable club identities", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const seededClub = CLUB_OPTIONS.find((club) => club.id.includes("0") && !club.id.includes("O"));
  assert.ok(seededClub, "the catalogue includes numeric stable IDs to exercise old scoreboard labels");
  const oldLabel = seededClub.id.replace("0", "O");
  assert.equal(getClub(career, oldLabel).id, seededClub.id);
  assert.equal(getReadableClubLabel(career, oldLabel), getClub(career, seededClub.id).name);

  // A legacy live-score row used this transposed key for Borough Swindon.
  // It must resolve to the saved club identity instead of exposing the code.
  assert.equal(getClub(career, "WLI115").id, "WIL115");
  assert.equal(getReadableClubLabel(career, "WLI115"), getClub(career, "WIL115").name);
});

test("inactive world leagues play complete seasons and keep promotion routes between years", () => {
  const first = simulateWorldCountrySeason(1, "Japan");
  assert.ok(first);
  const topLeague = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 1)!;
  const secondLeague = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 2)!;
  assert.equal(first.tables.top.length, topLeague.clubs);
  assert.equal(first.tables.second.length, secondLeague.clubs);
  const cupTies = (first.summary.nationalCupTies?.length ?? 0) + (first.summary.leagueCupTies?.length ?? 0);
  assert.equal(first.matches, topLeague.clubs * (topLeague.clubs - 1) + secondLeague.clubs * (secondLeague.clubs - 1) + cupTies, "both cup competitions and leagues are included");
  assert.equal(first.summary.nationalCupTies?.length, topLeague.clubs + secondLeague.clubs - 1);
  const cupFinal = first.summary.nationalCup;
  assert.ok(cupFinal, "the background season archives its national cup final");
  assert.equal(cupFinal.competition, "Japan National Cup");
  assert.notEqual(cupFinal.championClubId, cupFinal.runnerUpClubId);
  assert.ok(WORLD_CLUB_SEEDS.some((club) => club.country === "Japan" && club.short === cupFinal.championClubId));
  assert.equal(cupFinal.championClubId, cupFinal.homeGoals === cupFinal.awayGoals
    ? cupFinal.homePenalties! > cupFinal.awayPenalties! ? cupFinal.homeClubId : cupFinal.awayClubId
    : cupFinal.homeGoals > cupFinal.awayGoals ? cupFinal.homeClubId : cupFinal.awayClubId, "the saved cup champion wins its recorded final, including penalties");
  assert.deepEqual(cupFinal, simulateWorldCountrySeason(1, "Japan")?.summary.nationalCup, "the cup draw and final remain deterministic");
  for (const table of [first.tables.top, first.tables.second]) {
    assert.ok(table.every((row) => row.played === 2 * (table.length - 1) && row.played === row.wins + row.draws + row.losses));
    assert.ok(table.every((row) => row.points === row.wins * 3 + row.draws));
    assert.equal(table.reduce((sum, row) => sum + row.goalsFor, 0), table.reduce((sum, row) => sum + row.goalsAgainst, 0));
  }
  assert.equal(first.summary.tables?.length, 2, "the saved world history keeps both ordered league tables");
  for (const [index, table] of (first.summary.tables ?? []).entries()) {
    const expectedIds: string[] = index === 0 ? first.tables.top.map((row) => row.clubId) : first.tables.second.map((row) => row.clubId);
    assert.deepEqual(table.rows.map(([clubId]) => clubId), expectedIds, "compact archive rows preserve the final table order");
    assert.ok(table.rows.every(([, wins, draws, losses]) => wins + draws + losses === 2 * (expectedIds.length - 1)));
  }
  assert.deepEqual(first.summary.promotedClubIds, first.tables.second.slice(0, 2).map((row) => row.clubId));
  assert.deepEqual(first.summary.relegatedClubIds, first.tables.top.slice(-2).map((row) => row.clubId));
  for (const clubId of first.summary.promotedClubIds) assert.equal(first.overrides[clubId], topLeague.id);
  for (const clubId of first.summary.relegatedClubIds) assert.equal(first.overrides[clubId], secondLeague.id);

  const second = simulateWorldCountrySeason(2, "Japan", first.overrides);
  assert.ok(second);
  assert.equal(second.tables.top.length, topLeague.clubs, "promotions and relegations preserve the top-flight size");
  assert.equal(second.tables.second.length, secondLeague.clubs, "promotions and relegations preserve the second-tier size");
  assert.deepEqual(first.tables, simulateWorldCountrySeason(1, "Japan")?.tables, "the background schedule is deterministic");

  const background = simulateBackgroundWorldSeason(3, new Set(["Japan"]), second.overrides);
  assert.equal(background.summaries.length, WORLD_COUNTRIES.filter((country) => country.country !== "England" && country.country !== "Japan").length);
  assert.ok(background.summaries.every((summary) => WORLD_COUNTRIES[summary.countryIndex].country !== "Japan"));
  assert.ok(background.summaries.every((summary) => summary.nationalCup?.championClubId && summary.nationalCup.runnerUpClubId), "every inactive country keeps its cup winners in the career world history");
  assert.ok(background.matches > 0);

  const career = createCareer("World season test", "WPR");
  career.worldLeagueOverrides = first.overrides;
  career.worldLeagueHistory = [first.summary];
  const worldArchive = getLeagueSeasonHistory(career, topLeague.id).find((record) => record.season === 1);
  assert.ok(worldArchive, "background league seasons are available in the league history view");
  assert.equal(worldArchive.results?.length, topLeague.clubs * (topLeague.clubs - 1));
  assert.equal(worldArchive.table[0].clubId, first.summary.champions[0]);
  assert.equal(worldArchive.records?.champion?.clubId, first.summary.champions[0]);
  const scorerAward = worldArchive.playerAwards?.find((award) => award.award === "Golden Boot");
  assert.ok(scorerAward);
  const backgroundProfile = getBackgroundPlayerProfile(career, scorerAward.playerId);
  assert.equal(backgroundProfile?.goals, scorerAward.goals);
  assert.equal(backgroundProfile?.careerHistory.length, 1);
  const worldDocumentary = getClubSeasonDocumentary(career, 1, first.summary.champions[0]);
  assert.ok(worldDocumentary?.highlights.some((highlight) => highlight.headline === "Largest recorded win"), "background club recaps use actual results");
  career.worldLeagueHistory = [first.summary, second.summary];
  const movedProfile = getBackgroundPlayerProfile(career, scorerAward.playerId);
  assert.ok(movedProfile?.careerHistory.length);
  const transferArchive = getClubArchive(career, first.summary.champions[0]);
  assert.ok(transferArchive.transfers.some((transfer) => transfer.id.startsWith("background-transfer-")), "background club transfer ledgers include market activity");
  const promotedId = first.summary.promotedClubIds[0];
  const promotedProfile = getClubDirectoryProfile(career, promotedId)!;
  assert.equal(promotedProfile.leagueId, topLeague.id, "the club directory follows its new division");
  const archive = getClubArchive(career, promotedId);
  assert.ok(archive.moments.some((moment) => moment.title === "Promotion secured"), "a promoted club receives its own history entry");
  const promotedTableRow = first.summary.tables?.[1].rows.find(([clubId]) => clubId === promotedId);
  assert.ok(promotedTableRow);
  const promotedFinish = archive.moments.find((moment) => moment.title.startsWith(`${secondLeague.name} ·`));
  assert.ok(promotedFinish?.detail.includes(`${promotedTableRow[1] * 3 + promotedTableRow[2]} points`), "club history shows the finish and points earned in the promotion season");
  const cupChampionArchive = getClubArchive(career, cupFinal.championClubId);
  assert.ok(cupChampionArchive.cupHonours.some((honour) => honour.season === 1 && honour.competition === cupFinal.competition && honour.result === "Winner"), "background cup victories appear in the trophy cabinet");
  assert.ok(cupChampionArchive.moments.some((moment) => moment.title === "Japan National Cup winners"), "the directory history includes the cup champion's honour");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.equal(getClubDirectoryProfile(restored, promotedId)?.leagueId, topLeague.id, "world movements survive save normalization");
  assert.equal(restored.worldLeagueHistory?.[0]?.promotedClubIds[0], promotedId);
  assert.deepEqual(restored.worldLeagueHistory?.[0]?.nationalCup, { ...cupFinal, competition: "The Club Japan Challenge Cup" }, "cup winners and final records survive career save normalization with the current competition name");
  assert.deepEqual(restored.worldLeagueHistory?.[0]?.tables, first.summary.tables, "compact league finishes survive career save normalization");

  const legacyCareer = structuredClone(career);
  const legacySummary = { ...first.summary } as typeof first.summary;
  delete legacySummary.tables;
  legacyCareer.worldLeagueHistory = [legacySummary];
  const restoredLegacy = normalizeCareer(JSON.parse(JSON.stringify(legacyCareer)) as typeof legacyCareer);
  assert.deepEqual(restoredLegacy.worldLeagueHistory?.[0]?.champions, first.summary.champions, "older world history remains loadable without archived tables");
  assert.equal(restoredLegacy.worldLeagueHistory?.[0]?.tables, undefined);

  const invalidArchiveCareer = structuredClone(career);
  const invalidArchive = structuredClone(first.summary);
  invalidArchive.tables![0].rows[0][1] = -1;
  invalidArchiveCareer.worldLeagueHistory = [invalidArchive];
  const restoredInvalidArchive = normalizeCareer(JSON.parse(JSON.stringify(invalidArchiveCareer)) as typeof invalidArchiveCareer);
  assert.equal(restoredInvalidArchive.worldLeagueHistory?.[0]?.tables, undefined, "invalid table statistics are discarded safely");
  assert.deepEqual(restoredInvalidArchive.worldLeagueHistory?.[0]?.champions, first.summary.champions, "valid season honours survive a damaged table archive");
});

test("a global career starts a full league season with its own academy and staff", () => {
  const chosen = WORLD_CLUB_SEEDS.find((club) => club.country === "Japan")!;
  const career = createCareer("Aiko Tanaka", chosen.short);
  const club = getClub(career);
  assert.equal(club.country, "Japan");
  const clubSeniorPlayers = career.players.filter((player) => player.clubId === club.id && player.id.startsWith(`${club.id}-`) && /^\d{2}$/.test(player.id.slice(club.id.length + 1)));
  const clubAcademyPlayers = career.players.filter((player) => player.id.startsWith(`academy-${club.id}-`));
  assert.ok(clubSeniorPlayers.length >= 20 && clubSeniorPlayers.length <= 25);
  assert.ok(clubSeniorPlayers.filter((player) => player.nationality === club.country).length >= 8, "a national club squad should be primarily made up of domestic players");
  assert.ok(clubSeniorPlayers.some((player) => player.nationality !== club.country), "international signings should still appear in senior squads");
  assert.equal(clubAcademyPlayers.length, 39);
  assert.ok(clubAcademyPlayers.filter((player) => player.nationality === club.country).length >= 34, "academy intakes should be strongly rooted in their club's country");
  assert.ok(career.players.every((player) => WORLD_COUNTRIES.some((entry) => entry.country === player.nationality)), "generated player nationalities should use the same country data as the world database");
  assert.equal(getCurrentLeague(career).id, chosen.leagueId);
  const leagueTeams = career.clubs.filter((entry) => entry.leagueId === chosen.leagueId);
  assert.equal(leagueTeams.length, 20);
  assert.equal(career.fixtures.filter((fixture) => fixture.leagueId === chosen.leagueId).length, 380);
  const secondTier = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 2)!;
  const secondTeams = career.clubs.filter((entry) => entry.leagueId === secondTier.id);
  assert.equal(secondTeams.length, secondTier.clubs);
  assert.equal(career.fixtures.filter((fixture) => fixture.leagueId === secondTier.id).length, secondTier.clubs * secondTier.rounds / 2);
  for (const team of [...leagueTeams, ...secondTeams]) {
    const count = career.players.filter((player) => player.clubId === team.id && player.id.startsWith(`${team.id}-`) && /^\d{2}$/.test(player.id.slice(team.id.length + 1))).length;
    assert.ok(count >= 20 && count <= 25);
    assert.equal(career.players.filter((player) => player.id.startsWith(`academy-${team.id}-`)).length, 39);
  }
  assert.ok(career.players.some((player) => player.clubId === career.clubId && player.age === 5));
  assert.ok(career.managerContract?.clubId === club.id, "the human manager holds the managed club's appointment");
  assert.equal(getTable(career).length, 20);
});

test("world season rollover promotes two clubs and relegates two across the active national pyramid", () => {
  const chosen = WORLD_CLUB_SEEDS.find((club) => club.country === "Japan")!;
  const career = createCareer("Aiko Tanaka", chosen.short);
  const top = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 1)!;
  const second = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 2)!;
  const topBottom = career.clubs.filter((club) => club.leagueId === top.id).at(-1)!;
  const secondChampion = career.clubs.find((club) => club.leagueId === second.id)!;
  const secondRunnerUp = career.clubs.filter((club) => club.leagueId === second.id)[1];

  for (const fixture of career.fixtures) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
    if (fixture.leagueId === second.id && (fixture.homeClubId === secondChampion.id || fixture.awayClubId === secondChampion.id)) {
      fixture.homeGoals = fixture.homeClubId === secondChampion.id ? 1 : 0;
      fixture.awayGoals = fixture.awayClubId === secondChampion.id ? 1 : 0;
    }
    if (fixture.leagueId === second.id && (fixture.homeClubId === secondRunnerUp.id || fixture.awayClubId === secondRunnerUp.id)) {
      fixture.homeGoals = fixture.homeClubId === secondRunnerUp.id ? 1 : 0;
      fixture.awayGoals = fixture.awayClubId === secondRunnerUp.id ? 1 : 0;
    }
    if (fixture.leagueId === top.id && (fixture.homeClubId === topBottom.id || fixture.awayClubId === topBottom.id)) {
      fixture.homeGoals = fixture.homeClubId === topBottom.id ? 0 : 1;
      fixture.awayGoals = fixture.awayClubId === topBottom.id ? 0 : 1;
    }
  }
  career.round = 47;

  const next = beginNextSeason(career);
  assert.equal(getClub(next, secondChampion.id).leagueId, top.id);
  assert.equal(getClub(next, secondRunnerUp.id).leagueId, top.id);
  assert.equal(getClub(next, topBottom.id).leagueId, second.id);
  assert.ok(["Mid-Table", "Avoid Relegation"].includes(getClub(next, secondChampion.id).ambition ?? ""), "promoted clubs receive a fresh, achievable objective");
  assert.ok(getClub(next, topBottom.id).targetPosition >= 1 && getClub(next, topBottom.id).targetPosition <= second.clubs, "relegated clubs receive a valid target");
  assert.equal(next.clubs.filter((club) => club.leagueId === top.id).length, top.clubs);
  assert.equal(next.clubs.filter((club) => club.leagueId === second.id).length, second.clubs);
  assert.ok(getClub(next, secondChampion.id).history?.some((entry) => entry.title === "Promotion won"));
  assert.ok(getClub(next, topBottom.id).history?.some((entry) => entry.title === "Relegation confirmed"));
  const topArchive = getLeagueSeasonHistory(next, top.id).find((record) => record.season === 1);
  const secondArchive = getLeagueSeasonHistory(next, second.id).find((record) => record.season === 1);
  assert.equal(next.worldLeagueHistory?.length, WORLD_COUNTRIES.length - 2, "other countries complete a background season while England and the active country use career fixtures");
  assert.ok(next.worldLeagueHistory?.every((summary) => WORLD_COUNTRIES[summary.countryIndex].country !== "Japan"));
  const otherPromotion = next.worldLeagueHistory?.find((summary) => summary.promotedClubIds.length)?.promotedClubIds[0];
  assert.ok(otherPromotion, "background divisions produce promotion outcomes");
  assert.notEqual(getClubDirectoryProfile(next, otherPromotion)?.leagueId, WORLD_CLUB_SEEDS.find((club) => club.short === otherPromotion)?.leagueId, "the world directory reflects background promotion");
  assert.equal(topArchive?.table.length, top.clubs, "the foreign top flight receives its full final table");
  assert.equal(secondArchive?.table.length, second.clubs, "the foreign second tier receives its full final table");
  assert.equal(topArchive?.records?.champion?.clubId, topArchive?.table[0].clubId, "season records are derived from the final table");
  assertLeagueArchiveReconciles(topArchive!);
  assertLeagueArchiveReconciles(secondArchive!);
  assert.ok(secondArchive?.table.find((entry) => entry.clubId === secondChampion.id)?.promoted);
  assert.ok(topArchive?.table.find((entry) => entry.clubId === topBottom.id)?.relegated);
  assert.ok(next.leagueHistory?.some((record) => record.leagueId === top.id) && next.leagueHistory.some((record) => record.leagueId === second.id), "foreign tables join the same saved football archive");
  const legacyScoreOnlyResults = topArchive?.results?.map(([round, home, away, homeGoals, awayGoals]) => [round, home, away, homeGoals, awayGoals] as [number, number, number, number, number]);
  const legacyArchive = normalizeCareer({ ...next, schemaVersion: 44, leagueHistory: [{ ...topArchive!, results: legacyScoreOnlyResults, records: undefined }] });
  assert.equal(legacyArchive.leagueHistory?.[0].records?.champion?.clubId, topArchive?.table[0].clubId, "older saved tables rebuild derived records from the score ledger");
  assert.equal(legacyArchive.leagueHistory?.[0].records?.highestAttendance, undefined, "older five-value score ledgers do not invent historic gates");
  const gateArchive = normalizeCareer({ ...next, leagueHistory: [topArchive!] }).leagueHistory?.[0];
  assert.equal(gateArchive?.records?.highestAttendance?.attendance, topArchive?.records?.highestAttendance?.attendance, "saved attendance tuples survive archive normalization");
  assert.ok(next.news.some((item) => item.body.includes("clubs earn promotion")), "the promotion report remains in the feed alongside season-honours coverage");
});

test("season rollover stores sourced player honours before season statistics reset", () => {
  const career = createCareer("Aiko Tanaka", "WPR");
  const leagueId = getClub(career).leagueId;
  const leagueClubIds = new Set(career.clubs.filter((club) => club.leagueId === leagueId).map((club) => club.id));
  const star = career.players.find((player) => player.clubId === career.clubId && player.age >= 22)!;
  const young = career.players.find((player) => player.clubId && leagueClubIds.has(player.clubId) && player.id !== star.id && player.age <= 21)!;
  const teamOfSeasonPlayers: typeof career.players = [];
  for (const position of ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "FWD", "FWD", "FWD"] as const) {
    const candidate = career.players.find((player) => player.position === position && player.age >= 16 && player.clubId && leagueClubIds.has(player.clubId) && !teamOfSeasonPlayers.some((selected) => selected.id === player.id));
    assert.ok(candidate, "the active league has enough players to form a Team of the Season");
    teamOfSeasonPlayers.push(candidate);
    candidate.seasonStats = { appearances: 34, goals: 2, assists: 2, cleanSheets: position === "GK" || position === "DEF" ? 8 : 0, minutes: 2_850 };
  }
  star.seasonStats = { appearances: 34, goals: 29, assists: 13, cleanSheets: 0, minutes: 2_850 };
  young.seasonStats = { appearances: 25, goals: 8, assists: 12, cleanSheets: 0, minutes: 1_980 };

  const awards = calculateSeasonAwards(career, career.season);
  assert.ok(awards.some((award) => award.award === "World Player of the Year" && award.playerId === star.id));
  assert.ok(awards.some((award) => award.leagueId === leagueId && award.award === "Top Scorer" && award.playerId === star.id));
  assert.ok(awards.some((award) => award.leagueId === leagueId && award.award === "Young Player of the Season" && award.playerId === young.id), `Expected ${young.name}; selected ${awards.find(a => a.leagueId === leagueId && a.award === "Young Player of the Season")?.playerName}`);
  career.fixtures = career.fixtures.map((fixture) => {
    const managedAtHome = fixture.homeClubId === career.clubId;
    const managedAway = fixture.awayClubId === career.clubId;
    return { ...fixture, played: true, homeGoals: managedAtHome ? 2 : 0, awayGoals: managedAway ? 2 : 0 };
  });
  const currentManagerAward = calculateManagerSeasonAwards(career).find((award) => award.leagueId === leagueId);
  assert.ok(currentManagerAward, "a completed league table can award its manager of the season");
  assert.equal(currentManagerAward.clubId, career.clubId, "the managed club's strong completed campaign wins the managerial award");
  career.round = getSeasonWeekCount(career) + 1;

  const next = beginNextSeason(career);
  const worldCandidate = next.pendingWorldCrownCandidates?.find(award => award.season === 1)
    ?? next.awardHistory?.find(award => award.season === 1 && award.award === "World Player of the Year");
  assert.equal(worldCandidate?.playerId, awards.find(award => award.leagueId === "career-world")?.playerId, "the provisional world winner is retained for the worldwide review");
  if (next.pendingWorldCrownSeasons?.includes(1)) assert.ok(!next.awardHistory?.some(award => award.season === 1 && award.award === "World Player of the Year"), "the world award waits for global review");
  assert.equal(next.players.find((player) => player.id === star.id)?.seasonStats?.appearances, 0, "award records keep the finished season before player figures reset");
  const archivedTeam = next.leagueHistory?.find((record) => record.season === 1 && record.leagueId === leagueId)?.teamOfSeason;
  const archivedManagerAward = next.leagueHistory?.find((record) => record.season === 1 && record.leagueId === leagueId)?.managerAward;
  assert.deepEqual(archivedManagerAward, currentManagerAward, "season rollover stores the manager award beside the final league ledger");
  assert.ok(next.managerAwardHistory?.some((award) => award.id === currentManagerAward.id), "career history keeps the award beyond the current league archive");
  assert.ok(getClubArchive(next, career.clubId).managerHonours.some((award) => award.id === currentManagerAward.id), "the club archive lists the manager honour");
  assert.ok(getClubSeasonDocumentary(next, 1, career.clubId)?.highlights.some((highlight) => highlight.headline === "Manager of the Season"), "the finished season documentary includes the managerial award");
  assert.equal(archivedTeam?.length, 11, "season rollover archives the league's full Team of the Season");
  assert.equal(new Set(archivedTeam?.map((player) => player.playerId)).size, 11);
  assert.deepEqual(["GK", "DEF", "MID", "FWD"].map((position) => archivedTeam?.filter((player) => player.position === position).length ?? 0), [1, 4, 3, 3]);
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)) as typeof next);
  assert.deepEqual(restored.pendingWorldCrownCandidates, next.pendingWorldCrownCandidates, "pending world award evidence survives save normalization");
  assert.deepEqual(restored.awardHistory?.filter(award => award.season === 1), next.awardHistory?.filter(award => award.season === 1), "completed awards survive save normalization");
  assert.deepEqual(restored.leagueHistory?.find((record) => record.season === 1 && record.leagueId === leagueId)?.teamOfSeason, archivedTeam, "the Team of the Season survives save normalization");
  assert.deepEqual(restored.leagueHistory?.find((record) => record.season === 1 && record.leagueId === leagueId)?.managerAward, currentManagerAward, "the manager award survives save normalization");
  assert.ok(restored.managerAwardHistory?.some((award) => award.id === currentManagerAward.id));
});

test("transfer whispers use expiring contracts, outlet confidence and no hidden player ratings", () => {
  const career = createCareer("Aiko Tanaka", "WPR");
  const leagueId = getClub(career).leagueId;
  const leagueClubIds = new Set(career.clubs.filter((club) => club.leagueId === leagueId).map((club) => club.id));
  const candidate = career.players.find((player) => player.clubId && player.clubId !== career.clubId && leagueClubIds.has(player.clubId) && player.age >= 18)!;
  for (const player of career.players) if (player.clubId && leagueClubIds.has(player.clubId)) player.contractYears = 3;
  candidate.contractYears = 1;
  career.transferHistory = [];

  const rumours = getTransferRumours(career, leagueId);
  assert.equal(rumours.length, 1);
  assert.equal(rumours[0].playerId, candidate.id);
  assert.notEqual(rumours[0].fromClubId, rumours[0].toClubId);
  assert.ok(rumours[0].reliability >= 25 && rumours[0].reliability <= 92);
  assert.ok(rumours[0].body.includes("unverified transfer speculation"));
  assert.doesNotMatch(rumours[0].body, /overall|potential|rated/i);
  assert.deepEqual(getTransferRumours(career, leagueId), rumours, "the desk is deterministic while the saved career state is unchanged");
  const laterRound = { ...career, round: career.round + 1 };
  assert.notEqual(getTransferRumours(laterRound, leagueId)[0].id, rumours[0].id, "new matchdays produce a new, reviewable rumour item");
});

test("legacy international saves expand to the full country league without replacing the manager's club", () => {
  const chosen = WORLD_CLUB_SEEDS.find((club) => club.country === "Japan")!;
  const legacy = structuredClone(createCareer("Aiko Tanaka", chosen.short));
  const secondTier = WORLD_LEAGUES.find((league) => league.country === "Japan" && league.tier === 2)!;
  const leagueClubIds = new Set(legacy.clubs.filter((club) => club.leagueId === chosen.leagueId).map((club) => club.id));
  const removedIds = new Set([...leagueClubIds].slice(8));
  legacy.clubs = legacy.clubs.filter((club) => !removedIds.has(club.id));
  legacy.players = legacy.players.filter((player) => !removedIds.has(player.clubId ?? ""));
  legacy.playerRelationships = legacy.playerRelationships?.filter((link) => !legacy.players.some((player) => player.id === link.playerId && removedIds.has(player.clubId ?? "")));
  legacy.fixtures = legacy.fixtures.filter((fixture) => fixture.leagueId !== chosen.leagueId);
  legacy.round = 14;
  legacy.schemaVersion = 13;
  const managerClubBalance = getClub(legacy).balance;
  const history = structuredClone(legacy.history);

  const migrated = normalizeCareer(legacy);
  const leagueTeams = migrated.clubs.filter((club) => club.leagueId === chosen.leagueId);
  assert.equal(leagueTeams.length, 20);
  assert.equal(migrated.clubs.filter((club) => club.leagueId === secondTier.id).length, secondTier.clubs);
  assert.equal(migrated.season, legacy.season + 1);
  assert.equal(migrated.round, 1);
  assert.equal(getClub(migrated).balance, managerClubBalance);
  assert.deepEqual(migrated.history, history);
  assert.equal(getTable(migrated).length, 20);
  assert.ok(migrated.news.some((item) => item.headline === "The national pyramid expands"));
  for (const team of leagueTeams.filter((entry) => entry.id !== migrated.clubId)) {
    const seed = WORLD_CLUB_SEEDS.find((entry) => entry.short === team.id)!;
    assert.equal(team.name, seed.name);
    assert.equal(team.city, seed.city);
    assert.ok(migrated.players.some((player) => player.clubId === team.id));
  }
});

test("AI boards replace a manager when accumulated pressure passes the private limit", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const pressuredClub = career.clubs.find((club) => club.id !== career.clubId && club.leagueId === "premier")!;
  const outgoing = pressuredClub.staff?.find((person) => person.role === "First-Team Manager");
  assert.ok(outgoing);
  pressuredClub.managerSackingPoint = 70;
  pressuredClub.aiTactics!.managerPressure = 99;

  const next = playMatchday(career, 97_721);
  const replacementClub = getClub(next, pressuredClub.id);
  const history = next.managerHistory?.find((entry) => entry.clubId === pressuredClub.id);
  assert.ok(history);
  assert.equal(history.outgoingManagerId, outgoing.id);
  assert.notEqual(history.incomingManagerId, outgoing.id);
  assert.equal(replacementClub.managerShortlist?.selectedId, history.incomingManagerId);
  assert.equal(replacementClub.managerShortlist?.candidates[0]?.id, history.incomingManagerId);
  assert.ok((replacementClub.managerShortlist?.candidates.length ?? 0) <= 5);
  assert.ok(!replacementClub.managerShortlist?.candidates.some(candidate => candidate.id === outgoing.id));
  assert.equal(JSON.parse(JSON.stringify(replacementClub)).managerShortlist.selectedId, history.incomingManagerId);
  assert.ok(replacementClub.staff?.some((person) => person.id === history.incomingManagerId && person.role === "First-Team Manager"));
  assert.ok(!replacementClub.staff?.some((person) => person.id === outgoing.id));
  assert.ok(next.news.some((item) => item.id === history.id && item.headline.includes(replacementClub.name)));
  assert.ok((replacementClub.aiTactics?.managerPressure ?? 100) < 99);
});

test("AI first teams gain and lose morale and manager rapport with results", () => {
  const career = createCareer("Morgan Lee", "NPA");
  const fixture = career.fixtures.find((item) => item.round === career.round && item.homeClubId !== career.clubId && item.awayClubId !== career.clubId)!;
  const weakerId = fixture.homeClubId;
  const strongerId = fixture.awayClubId;
  for (const player of career.players) {
    if (player.clubId === weakerId) { player.overall = 1; player.morale = 50; player.managerRapport = 50; player.contractRole = "Prospect"; }
    if (player.clubId === strongerId) { player.overall = 99; player.morale = 50; player.managerRapport = 50; player.contractRole = "Prospect"; }
  }
  const selectedForTalk = career.players.filter((player) => player.clubId === strongerId && player.age >= 16).slice(0, 11);
  assert.equal(chooseAIManagerTeamTalk(selectedForTalk, 18), "Encouraging");
  assert.equal(chooseAIManagerTeamTalk(selectedForTalk.map((player) => ({ ...player, managerRapport: 58 })), 70), "Calm");
  assert.equal(chooseAIManagerTeamTalk(selectedForTalk.map((player) => ({ ...player, managerRapport: 80 })), 18), "Demanding");
  const priorAppearances = new Map(career.players.map((player) => [player.id, player.careerStats?.appearances ?? 0]));

  const next = playMatchday(career, 98_231);
  const playedFixture = next.fixtures.find((item) => item.id === fixture.id)!;
  assert.ok((playedFixture.awayGoals ?? 0) > (playedFixture.homeGoals ?? 0), "the stronger AI squad should win the deliberately mismatched fixture");
  const losingPlayers = next.players.filter((player) => player.clubId === weakerId && player.age >= 16);
  const winningPlayers = next.players.filter((player) => player.clubId === strongerId && player.age >= 16);
  assert.ok(losingPlayers.length >= 18);
  assert.ok(winningPlayers.length >= 18);
  assert.ok(losingPlayers.reduce((sum, player) => sum + player.morale, 0) / losingPlayers.length < 50, "a defeat should lower senior squad morale overall");
  assert.ok(losingPlayers.reduce((sum, player) => sum + (player.managerRapport ?? 58), 0) / losingPlayers.length <= 50, "loss damage can be offset for players trusted with a starting place");
  assert.ok(losingPlayers.some((player) => (player.managerRapport ?? 58) < 50), "a defeat should reduce manager rapport for at least part of the squad");
  assert.ok(winningPlayers.reduce((sum, player) => sum + player.morale, 0) / winningPlayers.length > 50, "a victory should lift senior squad morale overall");
  assert.ok(winningPlayers.some((player) => (player.managerRapport ?? 58) > 50), "winning starters should build trust in the AI manager");
  const losingStarters = losingPlayers.filter((player) => (player.careerStats?.appearances ?? 0) > (priorAppearances.get(player.id) ?? 0));
  const winningStarters = winningPlayers.filter((player) => (player.careerStats?.appearances ?? 0) > (priorAppearances.get(player.id) ?? 0));
  assert.equal(losingStarters.length, 11);
  assert.equal(winningStarters.length, 11);
  assert.ok(losingPlayers.every((player) => player.managerRapport === 48), "AI team talk and the result use the shared rapport response");
  assert.ok(winningStarters.every((player) => player.managerRapport === 53), "AI starters receive the same result and talk relationship changes");
  assert.ok(winningPlayers.filter((player) => !winningStarters.includes(player)).every((player) => player.managerRapport === 52), "AI substitutes receive the same selected team-talk response without the starter bonus");
});

test("instant and live match scoring share one bounded chance model", () => {
  assert.equal(expectedMatchGoalsPer90(70, 70, 0), 1.3);
  assert.equal(expectedMatchGoalsPer90(70, 70, 0.18, 0.2), 1.68, "home support and set-piece quality adjust the shared chance baseline");
  assert.equal(expectedMatchGoalsPer90(100, 0, 0), 3.5, "chance quality has the same upper bound in both match modes");
  assert.equal(expectedMatchGoalsPer90(0, 100, 0), 0.24, "weaker teams retain a small chance floor in both match modes");
});

test("LiveWire uses only the saved match event stream and shows each score at that event", () => {
  const events = [
    { id: "home-9", minute: 9, type: "goal" as const, clubId: "home", playerName: "Harris", description: "Harris scores." },
    { id: "away-22", minute: 22, type: "goal" as const, clubId: "away", playerName: "Silva", description: "Silva scores." },
    { id: "away-red-39", minute: 39, type: "red-card" as const, clubId: "away", playerName: "Costa", description: "Costa is sent off." },
    { id: "half-time", minute: 45, type: "half-time" as const, clubId: null, description: "Half-time." },
    { id: "home-61", minute: 61, type: "goal" as const, clubId: "home", playerName: "Reed", description: "Reed scores." },
    { id: "home-red-70", minute: 70, type: "red-card" as const, clubId: "home", playerName: "Ward", description: "Ward is sent off." },
    { id: "away-75", minute: 75, type: "goal" as const, clubId: "away", playerName: "Silva", description: "Silva equalises." },
    { id: "full-time", minute: 90, type: "full-time" as const, clubId: null, description: "Full-time." },
  ];
  const live = getLiveWireEntries({ minute: 75, events }, "home", "away");
  assert.equal(live.length, 6, "the broadcast strip keeps six recent key events");
  assert.deepEqual(live.map((entry) => entry.event.id), ["away-22", "away-red-39", "half-time", "home-61", "home-red-70", "away-75"], "the six newest key events remain visible in chronological order and future events stay hidden");
  assert.deepEqual(live.map(({ homeGoals, awayGoals }) => [homeGoals, awayGoals]), [[1, 1], [1, 1], [1, 1], [2, 1], [2, 1], [2, 2]], "the score is reconstructed at each goal or dismissal instead of repeating the current score");
  const fullTime = getLiveWireEntries({ minute: 90, events }, "home", "away");
  assert.equal(fullTime.at(-1)?.event.type, "full-time");
  assert.deepEqual([fullTime.at(-1)?.homeGoals, fullTime.at(-1)?.awayGoals], [2, 2]);
  assert.deepEqual(getLiveWireEntries({ minute: 90, events }, "home", "away", 0), []);
});

test("matchday scores and the vertical LiveWire follow locked concurrent event timelines", () => {
  const otherFixture = { id: "other-fixture", homeClubId: "other-home", awayClubId: "other-away", played: false, events: undefined };
  const currentFixture = { id: "current-fixture", homeClubId: "current-home", awayClubId: "current-away", played: false, events: undefined };
  const otherEvents = [
    { id: "other-goal-12", minute: 12, type: "goal" as const, clubId: "other-home", playerName: "Vale", description: "Vale scores." },
    { id: "other-red-24", minute: 24, type: "red-card" as const, clubId: "other-away", playerName: "Santos", description: "Santos is sent off." },
    { id: "other-goal-58", minute: 58, type: "goal" as const, clubId: "other-away", playerName: "Costa", description: "Costa equalises." },
    { id: "other-stoppage-goal-91", minute: 91, type: "goal" as const, clubId: "other-home", playerName: "Vale", description: "Vale scores in stoppage time." },
    { id: "other-full-time-93", minute: 93, type: "full-time" as const, clubId: null, description: "Full time." },
  ];
  const currentEvents = [
    { id: "current-goal-20", minute: 20, type: "goal" as const, clubId: "current-home", playerName: "Reed", description: "Reed scores." },
    { id: "current-goal-65", minute: 65, type: "goal" as const, clubId: "current-away", playerName: "Silva", description: "Silva levels." },
  ];
  const locked = { fixtureId: otherFixture.id, homeGoals: 2, awayGoals: 1, events: otherEvents };
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 0), { homeGoals: 0, awayGoals: 0 }, "the final result is not exposed at kick-off");
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 30), { homeGoals: 1, awayGoals: 0 }, "a goal appears only after its saved event minute");
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 60), { homeGoals: 1, awayGoals: 1 });
  assert.equal(isLiveFixtureComplete(locked, 90), false, "90 minutes does not end a match with saved stoppage time");
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 90), { homeGoals: 1, awayGoals: 1 }, "the eventual result remains hidden at 90′");
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 92), { homeGoals: 2, awayGoals: 1 }, "the stoppage-time goal appears at its event minute");
  assert.deepEqual(getLiveFixtureScore(locked, otherFixture.homeClubId, otherFixture.awayClubId, 93), { homeGoals: 2, awayGoals: 1 });

  const rows = getMatchdayLiveWireEntries({ minute: 30, events: currentEvents, otherFixtureResults: [locked] }, currentFixture, [currentFixture, otherFixture]);
  assert.deepEqual(rows.map((entry) => entry.event.id), ["other-goal-12", "current-goal-20", "other-red-24"], "the newest key events from both matches remain in match-minute order and no later event leaks into the feed");
  assert.deepEqual(rows.map(({ homeGoals, awayGoals }) => [homeGoals, awayGoals]), [[1, 0], [1, 0], [1, 0]], "each event retains its own match score snapshot");
  assert.equal(getMatchdayLiveWireEntries({ minute: 30, events: currentEvents, otherFixtureResults: [locked] }, currentFixture, [currentFixture, otherFixture], 0).length, 0);

  const crowdedTimeline = Array.from({ length: 8 }, (_, index) => ({
    id: `current-goal-${index + 1}`,
    minute: index + 1,
    type: "goal" as const,
    clubId: index % 2 ? "current-away" : "current-home",
    playerName: `Player ${index + 1}`,
    description: `Goal ${index + 1}.`,
  }));
  const rollingRows = getMatchdayLiveWireEntries({ minute: 30, events: crowdedTimeline, otherFixtureResults: [] }, currentFixture, [currentFixture]);
  assert.deepEqual(rollingRows.map((entry) => entry.event.id), ["current-goal-3", "current-goal-4", "current-goal-5", "current-goal-6", "current-goal-7", "current-goal-8"], "the rolling broadcast shows the latest six events from oldest to newest");
});

test("TC-002: 10,000 seeded scorelines use generated squads, tactics and set pieces", () => {
  const samplesPerGroup = 2_500;
  const baseCareer = createCareer("TC-002 match input calibration", "ASH118");
  const userFixture = baseCareer.fixtures.find((fixture) => fixture.round === 1 && [fixture.homeClubId, fixture.awayClubId].includes(baseCareer.clubId));
  assert.ok(userFixture, "the calibration career has a first-round match");
  const awayClubId = userFixture.homeClubId === baseCareer.clubId ? userFixture.awayClubId : userFixture.homeClubId;
  const setTeamQuality = (career: Career, clubId: string, rating: number) => {
    for (const player of career.players) {
      if (player.clubId !== clubId || player.age < 16) continue;
      player.overall = rating;
      if (player.attributes) {
        for (const key of Object.keys(player.attributes) as Array<keyof typeof player.attributes>) {
          player.attributes[key] = rating;
        }
      }
    }
  };
  const groups = [
    { id: "balanced", homeQuality: 70, awayQuality: 70, homeStyle: "Possession" as FootballStyle, awayStyle: "Possession" as FootballStyle },
    { id: "home tactical counter", homeQuality: 70, awayQuality: 70, homeStyle: "High press" as FootballStyle, awayStyle: "Possession" as FootballStyle },
    { id: "strong home favourite", homeQuality: 80, awayQuality: 65, homeStyle: "Possession" as FootballStyle, awayStyle: "Possession" as FootballStyle },
    { id: "strong away favourite", homeQuality: 65, awayQuality: 80, homeStyle: "Possession" as FootballStyle, awayStyle: "Possession" as FootballStyle },
  ];
  const measured = groups.map((group, groupIndex) => {
    const career = structuredClone(baseCareer);
    const awayClub = getClub(career, awayClubId);
    career.style = group.homeStyle;
    if (awayClub.aiTactics) awayClub.aiTactics.style = group.awayStyle;
    setTeamQuality(career, career.clubId, group.homeQuality);
    setTeamQuality(career, awayClubId, group.awayQuality);
    const inputs = getQuickMatchInputs(career, career.clubId, awayClubId, { styles: { home: group.homeStyle, away: group.awayStyle } });
    const tally = { played: 0, homeWins: 0, draws: 0, awayWins: 0, homeGoals: 0, awayGoals: 0, homeCleanSheets: 0, awayCleanSheets: 0 };
    for (let index = 0; index < samplesPerGroup; index += 1) {
      const random = createMatchRandom(710_000 + groupIndex * samplesPerGroup + index);
      // The quick engine plays two halves with the same seeded fixture stream.
      // Hold the tactical inputs steady here so 10,000 replays isolate outcome
      // calibration while still using generated squads, roles, tactics and set pieces.
      const homeGoals = simulateGoalsFromMatchPower(inputs.homePower, inputs.awayPower, 0.18, random, 45, inputs.homeSetPieceXg)
        + simulateGoalsFromMatchPower(inputs.homePower, inputs.awayPower, 0.18, random, 45, inputs.homeSetPieceXg);
      const awayGoals = simulateGoalsFromMatchPower(inputs.awayPower, inputs.homePower, 0, random, 45, inputs.awaySetPieceXg)
        + simulateGoalsFromMatchPower(inputs.awayPower, inputs.homePower, 0, random, 45, inputs.awaySetPieceXg);
      tally.played += 1;
      tally.homeGoals += homeGoals;
      tally.awayGoals += awayGoals;
      if (homeGoals > awayGoals) tally.homeWins += 1;
      else if (homeGoals === awayGoals) tally.draws += 1;
      else tally.awayWins += 1;
      if (awayGoals === 0) tally.homeCleanSheets += 1;
      if (homeGoals === 0) tally.awayCleanSheets += 1;
    }
    return {
      ...group,
      homePower: Number(inputs.homePower.toFixed(2)),
      awayPower: Number(inputs.awayPower.toFixed(2)),
      homeSetPieceXg: inputs.homeSetPieceXg,
      awaySetPieceXg: inputs.awaySetPieceXg,
      homeWins: tally.homeWins,
      draws: tally.draws,
      awayWins: tally.awayWins,
      homeWinRate: tally.homeWins / tally.played,
      drawRate: tally.draws / tally.played,
      awayWinRate: tally.awayWins / tally.played,
      averageGoals: (tally.homeGoals + tally.awayGoals) / tally.played,
      homeGoalsPerMatch: tally.homeGoals / tally.played,
      awayGoalsPerMatch: tally.awayGoals / tally.played,
      cleanSheetRate: (tally.homeCleanSheets + tally.awayCleanSheets) / (2 * tally.played),
    };
  });
  const balanced = measured[0];
  const tacticalCounter = measured[1];
  const homeFavourite = measured[2];
  const awayFavourite = measured[3];

  assert.equal(measured.reduce((sum, group) => sum + group.homeWins + group.draws + group.awayWins, 0), 10_000, "the calibration includes 10,000 complete match results");
  assert.ok(balanced.averageGoals > 2.5 && balanced.averageGoals < 3.1, `balanced teams averaged ${balanced.averageGoals.toFixed(3)} goals`);
  assert.ok(balanced.homeWinRate > 0.35 && balanced.homeWinRate < 0.5, `balanced home win rate was ${balanced.homeWinRate.toFixed(3)}`);
  assert.ok(balanced.homeWinRate > balanced.awayWinRate, `home advantage should lift balanced home wins (${balanced.homeWinRate.toFixed(3)} vs ${balanced.awayWinRate.toFixed(3)})`);
  assert.ok(tacticalCounter.homeWinRate > balanced.homeWinRate + 0.025, `the countering style should shift a balanced matchup (${tacticalCounter.homeWinRate.toFixed(3)} vs ${balanced.homeWinRate.toFixed(3)})`);
  assert.ok(homeFavourite.homeWinRate > balanced.homeWinRate + 0.12, `the stronger home squad should win more often (${homeFavourite.homeWinRate.toFixed(3)} vs ${balanced.homeWinRate.toFixed(3)})`);
  assert.ok(awayFavourite.homeWinRate > 0.05 && awayFavourite.homeWinRate < balanced.homeWinRate - 0.12, `the weaker home side should still upset sometimes (${awayFavourite.homeWinRate.toFixed(3)} home win rate)`);
  console.info(`TC-002 scoreline calibration · seeds 710000–719999 · ${JSON.stringify(measured)}`);
});

test("TC-001 foundation: matched pre-match inputs and deterministic replays have no hidden control bonus", () => {
  const managed = createCareer("TC-001 parity check", "ASH118");
  const aiManaged = structuredClone(managed);
  const parityFixture = managed.fixtures.find((fixture) => fixture.round === 1 && [fixture.homeClubId, fixture.awayClubId].includes(managed.clubId));
  assert.ok(parityFixture, "the selected club must have a first-round league fixture");
  const parityFixtureId: string = parityFixture.id;
  const participatingClubs = new Set([parityFixture.homeClubId, parityFixture.awayClubId]);
  const fixturePlayers = managed.players.filter((player) => player.clubId && participatingClubs.has(player.clubId));
  assert.ok(fixturePlayers.length >= 22, "both clubs need full squads for the parity replay");
  const nonParticipant = managed.players.find((player) => player.clubId && !participatingClubs.has(player.clubId));
  assert.ok(nonParticipant, "the full world includes players outside this fixture");
  nonParticipant.injury = "calibration knock";
  nonParticipant.injuryWeeksRemaining = 3;
  nonParticipant.condition = 41;
  nonParticipant.suspensionMatchesRemaining = 2;
  const fixtureAndControlPlayers = [...fixturePlayers, nonParticipant];
  managed.players = fixtureAndControlPlayers;
  aiManaged.players = structuredClone(fixtureAndControlPlayers);
  // The parity invariant concerns this fixture only; keeping the unrelated 200,000-player
  // database and every other league match in each replay made this regression prohibitively slow.
  managed.fixtures = [structuredClone(parityFixture)];
  aiManaged.fixtures = [structuredClone(parityFixture)];
  aiManaged.unemployed = true;
  const aiClub = aiManaged.clubs.find((club) => club.id === aiManaged.clubId)!;
  const aiManager = aiClub.staff?.find((person) => person.role === "First-Team Manager")
    ?? { id: "parity-manager", role: "First-Team Manager" as const, ability: 50, professionalQualifications: [] };
  if (!aiClub.staff?.some(person => person.id === aiManager.id)) aiClub.staff = [...(aiClub.staff ?? []), aiManager as NonNullable<typeof aiClub.staff>[number]];
  managed.clubs.find(club => club.id === managed.clubId)!.staff = structuredClone(aiClub.staff);
  assert.ok(aiManager, "the AI-controlled parity case needs an appointed manager");
  const managerQualification = {
    courseId: "match-analysis",
    title: "Performance Analyst Diploma",
    focus: "Match analysis",
    completedDate: "01 Jul 2026",
    attempt: 1,
  };
  managed.managerQualifications = [managerQualification];
  aiManaged.managerQualifications = [];
  // Compare equivalent tactical inputs without a human-only authored charter.
  managed.tacticalCharter = undefined;
  managed.commandRehearsal = undefined;
  aiManager.professionalQualifications = [structuredClone(managerQualification)];
  aiClub.aiTactics = {
    ...aiClub.aiTactics!,
    formation: managed.formation,
    style: managed.style as FootballStyle,
    mentality: managed.mentality as AIClubTactics["mentality"],
    pressingIntensity: managed.pressingIntensity,
    defensiveLine: managed.defensiveLine,
    passingTempo: managed.passingTempo,
    attackingWidth: managed.attackingWidth,
    defensiveCompactness: managed.defensiveCompactness,
    tacticalPhasePlan: managed.tacticalPhasePlan,
    managerPressure: managed.pressure ?? 18,
  };
  aiClub.dna!.tacticalIdentity = managed.style as FootballStyle;
  aiClub.tacticalFamiliarity = managed.tacticalFamiliarity;
  const initialAITactics = {
    style: aiClub.aiTactics!.style,
    mentality: aiClub.aiTactics!.mentality,
    pressingIntensity: aiClub.aiTactics!.pressingIntensity,
    defensiveLine: aiClub.aiTactics!.defensiveLine,
  };
  const opponentId = parityFixture.homeClubId === managed.clubId ? parityFixture.awayClubId : parityFixture.homeClubId;
  const opponentStyle = aiManaged.clubs.find((club) => club.id === opponentId)?.aiTactics?.style ?? "Possession";
  const recommendedPlan: MatchPreparationPlan = opponentStyle === "Possession" ? "Press their build-up"
    : opponentStyle === "High press" ? "Break the press" : "Protect against counters";
  const scoutingReport = {
    id: `tc001-${parityFixture.id}`,
    fixtureId: parityFixture.id,
    opponentClubId: opponentId,
    managerId: managed.id,
    clubId: managed.clubId,
    commissionedDate: "01 Jul",
    completedDate: "02 Jul",
    opponentStyle,
    opponentFormation: "4-2-3-1",
    opponentMentality: "Balanced",
    opponentForm: ["W"] as ("W" | "D" | "L")[],
    opponentConfidence: 65,
    opponentSampleSize: 5,
    opponentPattern: "Build patiently through midfield.",
    opponentStrength: "They keep the ball well.",
    opponentWeakness: "They leave space after losing possession.",
    recommendedPlan,
  };
  managed.oppositionScoutingReports = [scoutingReport];
  aiManaged.oppositionScoutingReports = structuredClone(managed.oppositionScoutingReports);
  managed.matchPreparation = { fixtureId: parityFixture.id, plan: recommendedPlan };
  aiManaged.matchPreparation = structuredClone(managed.matchPreparation);
  const managedPreparation = getMatchPreparation(managed);
  const aiPreparation = getMatchPreparation(aiManaged);
  assert.ok((managedPreparation?.matchRatingAdjustment ?? 0) > 0, "the parity case must include a real prepared-match bonus");
  assert.equal(aiPreparation?.matchRatingAdjustment, managedPreparation?.matchRatingAdjustment, "saved preparation remains part of the club's match inputs under AI control");
  const sameStartingIds = getAIManagerStartingXI(aiManaged, aiClub.id).map((player) => player.id);
  managed.lineup = sameStartingIds;
  const chemistryPairIds = [sameStartingIds[0], sameStartingIds[1]].sort();
  const sharedChemistry: Career["playerPairChemistry"] = [{
    playerAId: chemistryPairIds[0],
    playerBId: chemistryPairIds[1],
    clubId: managed.clubId,
    sharedMinutes: 1_800,
    lastPlayedSeason: managed.season,
    lastPlayedRound: managed.round,
  }];
  managed.playerPairChemistry = structuredClone(sharedChemistry);
  aiManaged.playerPairChemistry = structuredClone(sharedChemistry);
  const startingPlayers = sameStartingIds.map((id) => managed.players.find((player) => player.id === id)!).filter(Boolean);
  const talk = chooseAIManagerTeamTalk(startingPlayers, managed.pressure ?? 18);
  managed.teamTalk = talk;
  aiManaged.teamTalk = talk;
  const humanChemistry = getTacticalChemistry(managed, sameStartingIds, managed.clubId);
  const AIchemistry = getTacticalChemistry(aiManaged, sameStartingIds, managed.clubId);
  assert.ok(humanChemistry.matchImpact > 0, "the parity case includes established player connections");
  assert.equal(AIchemistry.matchImpact, humanChemistry.matchImpact, "the same saved player connections count after control passes to the AI manager");
  assert.equal(getClubMatchStrength(managed, managed.clubId, true), getClubMatchStrength(aiManaged, managed.clubId, true), "equivalent manager qualifications contribute the same home strength in both control modes");
  assert.equal(getClubMatchStrength(managed, managed.clubId, false), getClubMatchStrength(aiManaged, managed.clubId, false), "equivalent manager qualifications contribute the same away strength in both control modes");
  const parityStyles = { home: managed.style as FootballStyle, away: managed.style as FootballStyle };
  const managedInputs = getQuickMatchInputs(managed, parityFixture.homeClubId, parityFixture.awayClubId, { styles: parityStyles });
  const aiInputs = getQuickMatchInputs(aiManaged, parityFixture.homeClubId, parityFixture.awayClubId, { styles: parityStyles });
  assert.deepEqual(aiInputs, managedInputs, "matched manager inputs, including attacking and defending set pieces, produce equal pre-match strengths in both control modes");
  const parityLeagueId = getClub(managed, managed.clubId).leagueId;
  const baselineTable = getTable(managed, parityLeagueId);
  const assertFixtureAndTableReconcile = (result: Career, fixture: Career["fixtures"][number], control: string) => {
    assert.equal(fixture.played, true, `${control} result is marked played`);
    assert.equal(typeof fixture.homeGoals, "number", `${control} result stores the home score`);
    assert.equal(typeof fixture.awayGoals, "number", `${control} result stores the away score`);
    const table = getTable(result, parityLeagueId);
    const previous = new Map(baselineTable.map((row) => [row.clubId, row]));
    const home = table.find((row) => row.clubId === fixture.homeClubId)!;
    const away = table.find((row) => row.clubId === fixture.awayClubId)!;
    const priorHome = previous.get(fixture.homeClubId)!;
    const priorAway = previous.get(fixture.awayClubId)!;
    assert.equal(home.played, priorHome.played + 1, `${control} home club gets one league appearance`);
    assert.equal(away.played, priorAway.played + 1, `${control} away club gets one league appearance`);
    assert.equal(home.goalsFor, priorHome.goalsFor + fixture.homeGoals!, `${control} home goals reconcile with the fixture`);
    assert.equal(home.goalsAgainst, priorHome.goalsAgainst + fixture.awayGoals!, `${control} home concessions reconcile with the fixture`);
    assert.equal(away.goalsFor, priorAway.goalsFor + fixture.awayGoals!, `${control} away goals reconcile with the fixture`);
    assert.equal(away.goalsAgainst, priorAway.goalsAgainst + fixture.homeGoals!, `${control} away concessions reconcile with the fixture`);
    const homeWon = fixture.homeGoals! > fixture.awayGoals!;
    const awayWon = fixture.homeGoals! < fixture.awayGoals!;
    const drawn = !homeWon && !awayWon;
    assert.equal(home.wins, priorHome.wins + Number(homeWon), `${control} home win count follows the fixture`);
    assert.equal(home.draws, priorHome.draws + Number(drawn), `${control} home draw count follows the fixture`);
    assert.equal(home.losses, priorHome.losses + Number(awayWon), `${control} home loss count follows the fixture`);
    assert.equal(away.wins, priorAway.wins + Number(awayWon), `${control} away win count follows the fixture`);
    assert.equal(away.draws, priorAway.draws + Number(drawn), `${control} away draw count follows the fixture`);
    assert.equal(away.losses, priorAway.losses + Number(homeWon), `${control} away loss count follows the fixture`);
    assert.equal(home.points - priorHome.points, homeWon ? 3 : drawn ? 1 : 0, `${control} home points follow the fixture`);
    assert.equal(away.points - priorAway.points, awayWon ? 3 : drawn ? 1 : 0, `${control} away points follow the fixture`);
  };

  for (const seed of [
    1_442_001, 1_442_002, 1_442_003, 1_442_004, 1_442_005,
    1_442_006, 1_442_007, 1_442_008, 1_442_009, 1_442_010,
  ]) {
    // Compare the same aggregate simulation path for both control modes.
    // The watched-match engine has its own event stream and is covered by
    // the separate watched/quick parity tests.
    const managedResult = playMatchday(structuredClone(managed), seed, undefined, undefined, undefined, true);
    const managedReplay = playMatchday(structuredClone(managed), seed, undefined, undefined, undefined, true);
    const aiResult = playMatchday(structuredClone(aiManaged), seed, undefined, undefined, undefined, true);
    const aiReplay = playMatchday(structuredClone(aiManaged), seed, undefined, undefined, undefined, true);
    const managedFixture: Career["fixtures"][number] = managedResult.fixtures.find((fixture) => fixture.id === parityFixtureId)!;
    const managedReplayFixture: Career["fixtures"][number] = managedReplay.fixtures.find((fixture) => fixture.id === parityFixtureId)!;
    const aiFixture: Career["fixtures"][number] = aiResult.fixtures.find((fixture) => fixture.id === parityFixtureId)!;
    const aiReplayFixture: Career["fixtures"][number] = aiReplay.fixtures.find((fixture) => fixture.id === parityFixtureId)!;
    if (seed === 1_442_001) {
      const recoveredWorldPlayer: Career["players"][number] = managedResult.players.find((player) => player.id === nonParticipant.id)!;
      assert.equal(recoveredWorldPlayer.injuryWeeksRemaining, 2, "injury weeks advance globally when a different league fixture is simulated");
      assert.equal(recoveredWorldPlayer.condition, 41, "a non-playing club does not receive matchday recovery");
      assert.equal(recoveredWorldPlayer.suspensionMatchesRemaining, 2, "a non-playing club does not serve a match suspension");
    }
    assert.deepEqual(
      [managedFixture.homeGoals, managedFixture.awayGoals],
      [managedReplayFixture.homeGoals, managedReplayFixture.awayGoals],
      `a manager-controlled career must replay the same seeded score (seed ${seed})`,
    );
    assert.deepEqual(
      [aiFixture.homeGoals, aiFixture.awayGoals],
      [aiReplayFixture.homeGoals, aiReplayFixture.awayGoals],
      `an AI-controlled career must replay the same seeded score (seed ${seed})`,
    );
    assertFixtureAndTableReconcile(managedResult, managedFixture, `managed seed ${seed}`);
    assertFixtureAndTableReconcile(managedReplay, managedReplayFixture, `managed replay seed ${seed}`);
    assertFixtureAndTableReconcile(aiResult, aiFixture, `AI seed ${seed}`);
    assertFixtureAndTableReconcile(aiReplay, aiReplayFixture, `AI replay seed ${seed}`);
    const scorelinesDiffer = managedFixture.homeGoals !== aiFixture.homeGoals || managedFixture.awayGoals !== aiFixture.awayGoals;
    if (scorelinesDiffer) {
      // A changed control path lets the AI manager make its own half-time decision;
      // any resulting score difference must be visible in the match timeline.
      const aiManagerChangedTactics = aiFixture.events?.some((event) =>
        event.type === "tactical-change" && event.minute === 45 && event.clubId === managed.clubId,
      );
      assert.equal(
        aiManagerChangedTactics,
        true,
        `a scoreline may only diverge when the AI manager makes a recorded half-time change (seed ${seed})`,
      );
      const AIResultTactics = aiResult.clubs.find((club) => club.id === managed.clubId)!.aiTactics!;
      assert.ok(
        AIResultTactics.style !== initialAITactics.style
          || AIResultTactics.mentality !== initialAITactics.mentality
          || AIResultTactics.pressingIntensity !== initialAITactics.pressingIntensity
          || AIResultTactics.defensiveLine !== initialAITactics.defensiveLine,
        `the recorded AI half-time change alters a tactical input used by the shared second-half strength calculation (seed ${seed})`,
      );
    }
    const fixtureSnapshot = (result: Career) => result.fixtures.map((fixture) => ({
      id: fixture.id,
      played: fixture.played,
      homeGoals: fixture.homeGoals,
      awayGoals: fixture.awayGoals,
    }));
    if (!scorelinesDiffer) {
      assert.deepEqual(fixtureSnapshot(managedResult), fixtureSnapshot(aiResult), `equal seeded scores must persist the same fixture result (seed ${seed})`);
      assert.deepEqual(
        getTable(managedResult, parityLeagueId),
        getTable(aiResult, parityLeagueId),
        `equal seeded scores must award the same league points and standings (seed ${seed})`,
      );
    }
  }
});

test("TC-001 fixture RNG isolation: unrelated match order cannot change the managed score", () => {
  const career = createCareer("TC-001 fixture stream audit", "ASH118");
  const managedFixture = career.fixtures.find((fixture) => fixture.round === career.round
    && [fixture.homeClubId, fixture.awayClubId].includes(career.clubId));
  assert.ok(managedFixture, "the managed club has a current-round fixture");
  const managedClubIds = new Set([managedFixture.homeClubId, managedFixture.awayClubId]);
  const unrelatedFixture = career.fixtures.find((fixture) => fixture.round === managedFixture.round
    && fixture.id !== managedFixture.id
    && !managedClubIds.has(fixture.homeClubId)
    && !managedClubIds.has(fixture.awayClubId));
  assert.ok(unrelatedFixture, "the same round includes a fixture between two other clubs");

  const relevantClubIds = new Set([
    ...managedClubIds,
    unrelatedFixture.homeClubId,
    unrelatedFixture.awayClubId,
  ]);
  career.players = career.players.filter((player) => player.clubId && relevantClubIds.has(player.clubId));
  const baseFixtures = [structuredClone(managedFixture), structuredClone(unrelatedFixture)];
  career.fixtures = structuredClone(baseFixtures);

  const fixtureScore = (input: Career, fixtureId: string, seed: number) => {
    const result = playMatchday(input, seed);
    const fixture = result.fixtures.find((item) => item.id === fixtureId);
    assert.ok(fixture?.played, `fixture ${fixtureId} is completed`);
    return [fixture.homeGoals, fixture.awayGoals];
  };

  for (const seed of [1_442_021, 1_442_022, 1_442_023]) {
    const targetOnly = structuredClone(career);
    targetOnly.fixtures = [structuredClone(managedFixture)];
    const unrelatedFirst = structuredClone(career);
    unrelatedFirst.fixtures = structuredClone(baseFixtures).reverse();
    const unrelatedLast = structuredClone(career);
    unrelatedLast.fixtures = structuredClone(baseFixtures);

    const expected = fixtureScore(targetOnly, managedFixture.id, seed);
    assert.deepEqual(fixtureScore(unrelatedFirst, managedFixture.id, seed), expected,
      `an unrelated fixture played first does not consume the managed match's random stream (seed ${seed})`);
    assert.deepEqual(fixtureScore(unrelatedLast, managedFixture.id, seed), expected,
      `an unrelated fixture played after the managed match does not change its seeded score (seed ${seed})`);
  }
});

test("TC-001 season archive: a completed seeded league table is preserved when manager control changes", () => {
  const baseline = createCareer("TC-001 season parity", "ASH118");
  const leagueId = getClub(baseline, baseline.clubId).leagueId;
  const leagueClubs = baseline.clubs.filter((club) => club.leagueId === leagueId);
  const leagueClubIds = new Set(leagueClubs.map((club) => club.id));
  const leaguePlayers = baseline.players.filter((player) => player.clubId && leagueClubIds.has(player.clubId));
  const leagueFixtures = baseline.fixtures.filter((fixture) => fixture.leagueId === leagueId && fixture.competition !== "national-cup");
  assert.ok(leagueClubs.length >= 18, "the season audit uses a complete senior league");
  assert.ok(leaguePlayers.length >= leagueClubs.length * 18, "each league club has a complete senior squad");
  assert.ok(leagueFixtures.length >= leagueClubs.length * (leagueClubs.length - 1), "the audit includes the league's full home-and-away schedule");

  const makeSeason = () => {
    const career = structuredClone(baseline);
    career.clubs = structuredClone(baseline.clubs);
    career.players = structuredClone(leaguePlayers);
    career.fixtures = structuredClone(leagueFixtures);
    career.domesticCupFixtures = [];
    career.continentalFixtures = [];
    career.internationalFixtures = [];
    career.round = 1;
    career.fixtures.forEach((fixture, index) => {
      if (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId) return;
      fixture.played = true;
      fixture.homeGoals = (fixture.round + index * 3) % 4;
      fixture.awayGoals = (fixture.round * 2 + index) % 3;
    });
    return career;
  };
  let managed = makeSeason();

  const fixtureSnapshot = (career: Career, round?: number) => career.fixtures
    .filter((fixture) => fixture.leagueId === leagueId && (round === undefined || fixture.round === round))
    .sort((first, second) => first.id.localeCompare(second.id))
    .map((fixture) => ({ id: fixture.id, played: fixture.played, homeGoals: fixture.homeGoals, awayGoals: fixture.awayGoals }));

  for (let round = 1; round <= getSeasonWeekCount(managed); round += 1) {
    assert.equal(managed.round, round, `the managed season reaches round ${round} in order`);
    const unplayedManagedFixtures = managed.fixtures.filter((fixture) => fixture.leagueId === leagueId && fixture.round === round && !fixture.played);
    assert.equal(unplayedManagedFixtures.length, 1, `round ${round} has only the managed club's fixture left to play`);
    const seed = 1_442_100 + round;
    managed = playMatchday(managed, seed);
    assert.ok(fixtureSnapshot(managed, round).every((fixture) => fixture.played), `round ${round} results are recorded to the fixture ledger`);
  }

  const AIManaged = structuredClone(managed);
  AIManaged.unemployed = true;
  assert.ok(isSeasonComplete(managed) && isSeasonComplete(AIManaged), "both controlled versions finish the same season");
  assert.ok(leagueFixtures.every((fixture) => managed.fixtures.find((played) => played.id === fixture.id)?.played), "every league fixture has been played");
  assert.deepEqual(fixtureSnapshot(managed), fixtureSnapshot(AIManaged), "the persisted full-season fixture ledger matches");
  assert.deepEqual(getTable(managed, leagueId), getTable(AIManaged, leagueId), "the final full-season tables match");

  const managedArchive = beginNextSeason(managed);
  const AIArchive = beginNextSeason(AIManaged);
  const managedSeasonRecord = managedArchive.leagueHistory?.find((record) => record.season === managed.season && record.leagueId === leagueId);
  const AISeasonRecord = AIArchive.leagueHistory?.find((record) => record.season === AIManaged.season && record.leagueId === leagueId);
  assert.ok(managedSeasonRecord, "the managed season is saved to the league archive");
  assert.ok(AISeasonRecord, "the AI-controlled season is saved to the league archive");
  assert.deepEqual(managedSeasonRecord, AISeasonRecord, "the archived results and final table do not depend on manager control");
});

test("a manager on leave uses the acting AI manager's complete match plan", () => {
  const awayCareer = createCareer("Manager leave parity", "WPR");
  const fixture = awayCareer.fixtures.find((item) => item.round === awayCareer.round && (item.homeClubId === awayCareer.clubId || item.awayClubId === awayCareer.clubId))!;
  const matchClubIds = new Set([fixture.homeClubId, fixture.awayClubId]);
  awayCareer.fixtures = [structuredClone(fixture)];
  awayCareer.players = awayCareer.players.filter((player) => player.clubId && matchClubIds.has(player.clubId));
  awayCareer.calendarDate = "2026-07-01";
  awayCareer.managerLeave = { startDate: "2026-07-01", endDate: "2026-07-02", days: 2, status: "active", message: "Approved leave" };
  awayCareer.style = "Possession";
  awayCareer.pressingIntensity = 25;
  awayCareer.defensiveLine = 78;
  awayCareer.passingTempo = 72;
  awayCareer.setPiecePlan = { ...getSetPiecePlan(awayCareer), cornerDelivery: "Short routine", cornerRoutine: "Screen goalkeeper" };
  const actingManagerClub = getClub(awayCareer);
  actingManagerClub.aiTactics = {
    ...actingManagerClub.aiTactics!,
    style: "High press",
    pressingIntensity: 86,
    defensiveLine: 35,
    passingTempo: 42,
    attackingWidth: 68,
  };

  const AIManagedCareer = structuredClone(awayCareer);
  AIManagedCareer.unemployed = true;
  AIManagedCareer.managerLeave = null;

  const awayInputs = getQuickMatchInputs(awayCareer, fixture.homeClubId, fixture.awayClubId);
  const AIInputs = getQuickMatchInputs(AIManagedCareer, fixture.homeClubId, fixture.awayClubId);
  assert.deepEqual(awayInputs, AIInputs, "leave coverage uses the same style, tactical inputs and automatic set pieces as an AI-run club");
  assert.equal(getSetPiecePlan(awayCareer, awayCareer.clubId).cornerRoutine, getSetPiecePlan(AIManagedCareer, AIManagedCareer.clubId).cornerRoutine, "the absent manager's saved set-piece routine is not used by the caretaker");

  for (const seed of [3_551_021, 3_551_022, 3_551_023]) {
    const coveredMatch = playMatchday(structuredClone(awayCareer), seed).fixtures[0];
    const AIOnlyMatch = playMatchday(structuredClone(AIManagedCareer), seed).fixtures[0];
    assert.deepEqual(
      [coveredMatch.homeGoals, coveredMatch.awayGoals],
      [AIOnlyMatch.homeGoals, AIOnlyMatch.awayGoals],
      `leave coverage must not simulate the user tactic against the AI manager's match power (seed ${seed})`,
    );
  }
});

test("managed and AI squads share one match-result morale response", () => {
  const career = createCareer("Morgan Lee", "NPA");
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const startingIds = new Set(getMatchdaySubstitutionOptions(career).starting.map((player) => player.id));
  const startingPlayer = career.players.find((player) => player.clubId === career.clubId && startingIds.has(player.id))!;
  for (const player of career.players) {
    if (player.clubId === career.clubId && player.age >= 16) { player.overall = 1; player.morale = 50; player.managerRapport = 50; player.contractRole = "Prospect"; }
    if (player.clubId === opponentId) player.overall = 99;
  }
  const next = playMatchday(career, 98_232);
  const playedFixture = next.fixtures.find((item) => item.id === fixture.id)!;
  const playedIds = new Set(fixture.homeClubId === career.clubId ? playedFixture.homePlayerIds : playedFixture.awayPlayerIds);
  const benchPlayer = next.players.find(player => player.clubId === career.clubId && player.age >= 16 && !playedIds.has(player.id))!;
  assert.ok(benchPlayer, "the club retains an unselected senior player");
  const userLost = fixture.homeClubId === career.clubId
    ? (playedFixture.homeGoals ?? 0) < (playedFixture.awayGoals ?? 0)
    : (playedFixture.awayGoals ?? 0) < (playedFixture.homeGoals ?? 0);
  assert.equal(userLost, true, "the deliberately weaker managed squad should be able to lose");
  assert.equal(next.players.find((player) => player.id === startingPlayer.id)?.morale, 46, "a selected starter receives one four-point result response");
  assert.equal(next.players.find((player) => player.id === benchPlayer.id)?.morale, 48, "a substitute receives one two-point result response");
  assert.equal(next.players.find((player) => player.id === startingPlayer.id)?.managerRapport, 48, "the managed team talk and result are applied once through the shared response");
  assert.equal(next.players.find((player) => player.id === benchPlayer.id)?.managerRapport, 48, "substitutes receive the same talk response as the AI squad");
});

test("club finances reflect the large gap between the top flight and the bottom tiers", () => {
  const career = createCareer("Morgan Lee", "ASH118");
  const lowerLeagueClub = getClub(career);
  const richestClub = [...career.clubs].sort((first, second) => second.wageBudget - first.wageBudget)[0];
  assert.ok(richestClub.wageBudget > lowerLeagueClub.wageBudget * 15);
  assert.ok(richestClub.balance > lowerLeagueClub.balance * 75);
});

test("financial rules record repeat breaches and enforce the next-season points deduction and registration embargo", () => {
  const career = createCareer("Morgan Lee", "ASH118");
  const club = getClub(career);
  club.financialSeasonReviews = [{
    season: career.season - 1,
    footballIncome: 1_000_000,
    squadCosts: 1_500_000,
    operatingResult: 0,
    squadCostRatio: 1.5,
    squadCostLimit: 0.8,
    rollingLoss: 0,
    lossAllowance: 250_000,
    outcome: "Breach",
  }];
  club.financialSeasonReviews = Array.from({ length: 10 }, (_, index) => ({ ...club.financialSeasonReviews![0], season: career.season - 10 + index, operatingResult: 1_000_000 }));
  for (const player of career.players.filter((item) => item.clubId === club.id)) player.wage = 500_000;

  const report = getFinancialComplianceReport(career, club.id);
  assert.equal(report.status, "Breach", "the current squad-cost ratio should flag a breach before the review");

  career.round = getSeasonWeekCount(career) + 1;
  const nextSeason = beginNextSeason(career);
  const reviewedClub = getClub(nextSeason, club.id);
  const seasonReview = reviewedClub.financialSeasonReviews?.find((review) => review.season === career.season);

  assert.equal(seasonReview?.outcome, "Breach", "the season close stores the result for later reviews");
  assert.equal(reviewedClub.financialSeasonReviews?.length, 11, "older financial reviews remain available in the archive");
  assert.equal(reviewedClub.financialSanction?.season, nextSeason.season);
  assert.equal(reviewedClub.financialSanction?.pointsDeducted, 9, "a severe repeat breach receives an increased deduction");
  assert.match(reviewedClub.financialSanction?.reason ?? "", /consecutive seasons|three-season adjusted operating loss/);
  assert.equal(hasActiveFinancialRegistrationEmbargo(nextSeason, club.id), true);
  assert.equal(getTable(nextSeason, club.leagueId).find((row) => row.clubId === club.id)?.points, -9);
  const archived = nextSeason.leagueHistory?.find((record) => record.season === career.season && record.leagueId === club.leagueId)?.table.find((row) => row.clubId === club.id);
  assert.equal(archived?.pointsDeducted, 0, "the deduction applies to the following season");
  const saved = structuredClone(nextSeason);
  const prior = saved.leagueHistory!.find((record) => record.season === career.season && record.leagueId === club.leagueId)!.table.find((row) => row.clubId === club.id)!;
  prior.wins = 0; prior.draws = 0; prior.points = -6; delete prior.pointsDeducted;
  const restoredRow = normalizeCareer(saved).leagueHistory!.find((record) => record.season === career.season && record.leagueId === club.leagueId)!.table.find((row) => row.clubId === club.id)!;
  assert.equal(restoredRow.points, -6, "negative archived points survive loading");
  assert.equal(restoredRow.pointsDeducted, 6, "legacy deductions are reconstructed");
  const otherClubPlayer = career.players.find((player) => player.clubId !== club.id);
  assert.ok(otherClubPlayer);
  assert.equal(buyPlayer(nextSeason, otherClubPlayer.id, 0), nextSeason, "the active registration embargo blocks a transfer registration");
});

test("Premier League ownership funds a multi-signing top-six summer market within its budget", () => {
  const lowerLeagueClub = ENGLISH_CLUB_SEEDS.find((club) => club.leagueId !== "premier")!;
  const career = createCareer("Casey Rowan", lowerLeagueClub.short);
  const topSix = career.clubs.filter((club) => club.leagueId === "premier").sort((first, second) => second.reputation - first.reputation || first.id.localeCompare(second.id)).slice(0, 6);
  const topSixIds = new Set(topSix.map((club) => club.id));
  const summerMoves = (career.transferHistory ?? []).filter((transfer) => topSixIds.has(transfer.toClubId) && transfer.date === "01 Jul" && transfer.fee > 0);
  const spending = summerMoves.reduce((sum, transfer) => sum + transfer.fee, 0);
  assert.equal(topSix.length, 6);
  assert.ok(topSix.every((club) => (club.ownerWealth ?? 0) >= 5_000_000_000));
  assert.ok(summerMoves.length >= 15, "the leading clubs should each make several meaningful signings");
  assert.ok(spending >= 100_000_000 && spending <= 240_000_000, `top-six summer spending was ${spending}`);
  assert.ok(summerMoves.every((transfer) => career.players.find((player) => player.id === transfer.playerId)?.clubId === transfer.toClubId));
});

test("AI managers adapt after a losing run and the January rescue window stays smaller", () => {
  const career = createCareer("Casey Rowan", "NPA");
  const fixture = career.fixtures.find((item) => item.round === 23 && item.homeClubId !== career.clubId && item.awayClubId !== career.clubId)!;
  const losingClubId = fixture.homeClubId;
  const opponentId = fixture.awayClubId;
  const losingClub = getClub(career, losingClubId);
  losingClub.aiTactics!.winlessRun = 2;
  losingClub.aiTactics!.adaptationCooldown = 0;
  const manager = losingClub.staff?.find((person) => person.role === "First-Team Manager");
  if (manager) manager.ability = 60;
  for (const player of career.players) {
    if (player.clubId === losingClubId) { player.overall = 1; player.morale = 20; player.managerRapport = 20; }
    if (player.clubId === opponentId) player.overall = 99;
  }
  career.round = 23;
  const next = playMatchday(career, 12345);
  const updatedManager = getClub(next, losingClubId).aiTactics!;
  const januaryMoves = (next.transferHistory ?? []).filter((transfer) => transfer.date === "01 Jan" && transfer.fee > 0);
  const summerMoves = (next.transferHistory ?? []).filter((transfer) => transfer.date === "01 Jul" && transfer.fee > 0);
  assert.equal(updatedManager.adaptations, 1);
  assert.equal(updatedManager.winlessRun, 3);
  assert.deepEqual(next.winterTransferSeasons, [1]);
  assert.ok(januaryMoves.length > 0, "clubs near relegation should make targeted January signings");
  assert.ok(januaryMoves.reduce((sum, transfer) => sum + transfer.fee, 0) < summerMoves.reduce((sum, transfer) => sum + transfer.fee, 0));
});

test("AI managers scout opponents, choose a tactical counter and the style cycle is consistent", () => {
  assert.equal(tacticalStyleAdvantage("High press", "Possession"), 1.7);
  assert.equal(tacticalStyleAdvantage("Possession", "Counter attack"), 1.7);
  assert.equal(tacticalStyleAdvantage("Counter attack", "High press"), 1.7);
  assert.equal(tacticalStyleAdvantage("Possession", "High press"), -1.7);
  assert.equal(tacticalStyleAdvantage("Counter attack", "Counter attack"), 0);

  const career = createCareer("Jordan Ellis", "WPR");
  const club = career.clubs.find((item) => item.id !== career.clubId)!;
  club.dna!.tacticalIdentity = "Counter attack";
  club.dna!.styleAdaptation = { "Counter attack": 100, "High press": 0, Possession: 0 };
  club.aiTactics!.style = "Counter attack";
  const manager = club.staff!.find((person) => person.role === "First-Team Manager")!;
  manager.ability = 95;
  assert.equal(selectAIManagerStyle(club, "Possession", career.season, career.round), "High press");
  assert.equal(club.aiTactics!.style, "High press");
});

test("TC-006: paired seeds reward the right tactical counter without a dominant style", () => {
  const cycles: { favourite: FootballStyle; opponent: FootballStyle }[] = [
    { favourite: "High press", opponent: "Possession" },
    { favourite: "Possession", opponent: "Counter attack" },
    { favourite: "Counter attack", opponent: "High press" },
  ];
  const samplesPerVenue = 3_000;
  const stylePoints: Record<FootballStyle, { points: number; matches: number }> = {
    Possession: { points: 0, matches: 0 },
    "High press": { points: 0, matches: 0 },
    "Counter attack": { points: 0, matches: 0 },
  };
  const counterDeltas: { fixture: string; matches: number; favouritePointsPerMatch: number; neutralPointsPerMatch: number }[] = [];

  for (const [cycleIndex, cycle] of cycles.entries()) {
    let favouritePoints = 0;
    let neutralFavouritePoints = 0;
    for (let venue = 0; venue < 2; venue += 1) {
      const favouriteAtHome = venue === 0;
      const homeStyle = favouriteAtHome ? cycle.favourite : cycle.opponent;
      const awayStyle = favouriteAtHome ? cycle.opponent : cycle.favourite;
      assert.equal(tacticalStyleAdvantage(homeStyle, awayStyle), favouriteAtHome ? 1.7 : -1.7);
      assert.equal(tacticalStyleAdvantage(awayStyle, homeStyle), favouriteAtHome ? -1.7 : 1.7);

      for (let sample = 0; sample < samplesPerVenue; sample += 1) {
        const seed = 6_200_000 + cycleIndex * samplesPerVenue * 2 + venue * samplesPerVenue + sample;
        const tacticalRandom = createMatchRandom(seed);
        const homeGoals = simulateGoalsFromMatchPower(70 + tacticalStyleAdvantage(homeStyle, awayStyle), 70 + tacticalStyleAdvantage(awayStyle, homeStyle), 0.18, tacticalRandom);
        const awayGoals = simulateGoalsFromMatchPower(70 + tacticalStyleAdvantage(awayStyle, homeStyle), 70 + tacticalStyleAdvantage(homeStyle, awayStyle), 0, tacticalRandom);
        const neutralRandom = createMatchRandom(seed);
        const neutralHomeGoals = simulateGoalsFromMatchPower(70, 70, 0.18, neutralRandom);
        const neutralAwayGoals = simulateGoalsFromMatchPower(70, 70, 0, neutralRandom);
        const points = (forGoals: number, againstGoals: number) => forGoals > againstGoals ? 3 : forGoals === againstGoals ? 1 : 0;
        const homePoints = points(homeGoals, awayGoals);
        const awayPoints = points(awayGoals, homeGoals);
        const favouriteMatchPoints = favouriteAtHome ? homePoints : awayPoints;
        const neutralFavouriteMatchPoints = favouriteAtHome ? points(neutralHomeGoals, neutralAwayGoals) : points(neutralAwayGoals, neutralHomeGoals);
        favouritePoints += favouriteMatchPoints;
        neutralFavouritePoints += neutralFavouriteMatchPoints;
        stylePoints[homeStyle].points += homePoints;
        stylePoints[homeStyle].matches += 1;
        stylePoints[awayStyle].points += awayPoints;
        stylePoints[awayStyle].matches += 1;
      }
    }
    const matches = samplesPerVenue * 2;
    const favouritePointsPerMatch = favouritePoints / matches;
    const neutralPointsPerMatch = neutralFavouritePoints / matches;
    counterDeltas.push({
      fixture: `${cycle.favourite} counters ${cycle.opponent}`,
      matches,
      favouritePointsPerMatch: Number(favouritePointsPerMatch.toFixed(3)),
      neutralPointsPerMatch: Number(neutralPointsPerMatch.toFixed(3)),
    });
    assert.ok(favouritePointsPerMatch > neutralPointsPerMatch + 0.04, `${cycle.favourite} should gain paired-seed points when it counters ${cycle.opponent}: ${favouritePointsPerMatch.toFixed(3)} vs ${neutralPointsPerMatch.toFixed(3)} neutral`);
  }

  const stylePointsPerMatch = Object.fromEntries(Object.entries(stylePoints).map(([style, tally]) => [style, tally.points / tally.matches])) as Record<FootballStyle, number>;
  const values = Object.values(stylePointsPerMatch);
  assert.ok(Math.max(...values) - Math.min(...values) < 0.12, `the rock-paper-scissors cycle should avoid a universally dominant style: ${JSON.stringify(stylePointsPerMatch)}`);
  console.info(`TC-006 paired-seed counter outcomes · ${JSON.stringify({ counterDeltas, stylePointsPerMatch })}`);
});

test("TC-004 AI squad selection follows its own tactical identity without opponent rating knowledge", () => {
  const career = createCareer("TC-004 lineup audit", "WPR");
  const club = career.clubs.find((item) => item.id !== career.clubId)!;
  const roster = career.players.filter((player) => player.clubId === club.id);
  const neutralAttributes = {
    pace: 50, shooting: 50, passing: 50, dribbling: 50, defending: 50, physical: 50,
    vision: 50, crossing: 50, finishing: 50, tackling: 50, strength: 50, stamina: 50,
    reactions: 50, handling: 50, positioning: 50, composure: 50,
  };
  for (const player of roster) {
    player.overall = 60;
    player.age = 25;
    player.condition = 100;
    player.morale = 60;
    player.managerRapport = 58;
    player.role = "Defender";
    player.roleFamiliarity = 55;
    player.retired = false;
    player.injuryWeeksRemaining = 0;
    player.suspensionMatchesRemaining = 0;
    player.attributes = { ...neutralAttributes };
  }
  const midfielders = roster.filter((player) => player.position === "MID");
  assert.ok(midfielders.length >= 2, "test club has competing midfield candidates");
  while (midfielders.length < 4) {
    const clone = structuredClone(midfielders[0]);
    clone.id = `tc004-mid-${midfielders.length}`;
    clone.name = `TC-004 Midfielder ${midfielders.length}`;
    clone.clubId = club.id;
    career.players.push(clone);
    roster.push(clone);
    midfielders.push(clone);
  }
  const playmaker = midfielders[0];
  const runner = midfielders[1];
  playmaker.role = "Playmaker";
  playmaker.attributes = { ...neutralAttributes, passing: 100, vision: 100, dribbling: 100, composure: 100, stamina: 20, physical: 20, defending: 20, tackling: 20 };
  runner.role = "Box-to-box";
  runner.attributes = { ...neutralAttributes, stamina: 100, physical: 100, defending: 100, tackling: 100, passing: 20, vision: 20, dribbling: 20, composure: 20 };
  const manager = club.staff?.find((person) => person.role === "First-Team Manager");
  if (manager) manager.ability = 75;
  club.aiTactics!.formation = "4-3-3";

  const setStyle = (style: FootballStyle) => { club.aiTactics!.style = style; };
  setStyle("Possession");
  const possessionXI = getAIManagerStartingXI(career, club.id);
  assert.deepEqual(getAIManagerStartingXI(career, club.id).map((player) => player.id), possessionXI.map((player) => player.id), "the same squad and tactics produce a deterministic XI");
  assert.ok(possessionXI.some((player) => player.id === playmaker.id), "possession selection values the playmaker's passing profile");
  assert.ok(!possessionXI.some((player) => player.id === runner.id), "a style-mismatched midfielder loses a tight selection contest");

  const opponent = career.clubs.find((item) => item.id !== club.id)!;
  for (const player of career.players.filter((item) => item.clubId === opponent.id)) {
    player.overall = player.overall === 99 ? 1 : 99;
    player.attributes = { ...neutralAttributes, pace: player.overall, shooting: player.overall, passing: player.overall, vision: player.overall };
  }
  assert.deepEqual(getAIManagerStartingXI(career, club.id).map((player) => player.id), possessionXI.map((player) => player.id), "opponent ratings cannot leak into the AI's squad choice");

  setStyle("High press");
  const pressingXI = getAIManagerStartingXI(career, club.id);
  assert.ok(pressingXI.some((player) => player.id === runner.id), "high-press selection values stamina and defensive work");
  assert.ok(!pressingXI.some((player) => player.id === playmaker.id), "the AI changes its XI when its style changes");
  assert.equal(new Set(pressingXI.map((player) => player.id)).size, 11, "an AI team sheet has eleven distinct players");
  assert.ok(pressingXI.every((player) => player.clubId === club.id && player.age >= 16 && !player.retired && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0), "unavailable, retired and rival players are never selected");

  const injuredId = pressingXI[5].id;
  career.players.find((player) => player.id === injuredId)!.injuryWeeksRemaining = 2;
  const afterInjury = getAIManagerStartingXI(career, club.id);
  assert.equal(afterInjury.length, 11);
  assert.ok(!afterInjury.some((player) => player.id === injuredId), "the AI replaces an injured starter");
});

test("TC-004 AI opponent changes approach at half-time and makes a visible fatigue substitution", () => {
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let career = startManagedMatch(createCareer("TC-004 live opponent", "WPR"), plan, 640_004);
  const fixture = getCareerFixture(career, career.activeMatch!.fixtureId)!;
  const aiClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const aiClub = getClub(career, aiClubId);
  const startingIds = career.activeMatch!.startingPlayerIdsByClub![aiClubId];
  const manager = aiClub.staff!.find((person) => person.role === "First-Team Manager")!;
  manager.ability = 95;
  for (const player of career.players.filter((item) => item.clubId === aiClubId)) {
    player.condition = startingIds.includes(player.id) ? 0 : 100;
  }
  career = advanceManagedMatch(career);
  career = advanceManagedMatch(career);
  if (fixture.homeClubId === aiClubId) {
    career.activeMatch!.homeGoals = 0;
    career.activeMatch!.awayGoals = 30;
  } else {
    career.activeMatch!.homeGoals = 30;
    career.activeMatch!.awayGoals = 0;
  }
  career = advanceManagedMatch(career);

  const live = career.activeMatch!;
  const aiSubstitution = live.aiSubstitutions?.find((substitution) => substitution.clubId === aiClubId);
  assert.ok(aiSubstitution, "the tired AI team makes a substitution at the break");
  assert.equal(aiSubstitution.reason, "Chasing the game");
  assert.ok(live.events.some((event) => event.type === "tactical-change" && event.clubId === aiClubId && event.minute === 45), "the AI's half-time adjustment is recorded in the match timeline");
  const updatedAIClub = getClub(career, aiClubId);
  assert.equal(updatedAIClub.aiTactics!.mentality, "Attacking", "a capable manager responds to a heavy half-time deficit");
  assert.ok((updatedAIClub.aiTactics!.pressingIntensity ?? 0) >= 62);
  assert.ok(live.events.some((event) => event.type === "substitution" && event.clubId === aiClubId && event.playerId === aiSubstitution.playerOnId));
  const ratings = getManagedMatchPlayerRatings(career)!;
  const onPitch = fixture.homeClubId === aiClubId ? ratings.home : ratings.away;
  assert.ok(onPitch.some((player) => player.id === aiSubstitution.playerOnId), "the incoming player appears in the live team sheet");
  assert.ok(!onPitch.some((player) => player.id === aiSubstitution.playerOffId), "the outgoing player leaves the live team sheet");
  assert.equal(onPitch.length, 11, "a tactical change does not silently replace the rest of the starting XI");
  const resumed = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(resumed.activeMatch!.startingPlayerIdsByClub, live.startingPlayerIdsByClub, "both clubs' kickoff XIs survive save and resume");
  assert.deepEqual(resumed.activeMatch!.aiSubstitutions, live.aiSubstitutions, "AI tactical substitutions survive save and resume");
  const resumedRatings = getManagedMatchPlayerRatings(resumed)!;
  const resumedOnPitch = fixture.homeClubId === aiClubId ? resumedRatings.home : resumedRatings.away;
  assert.ok(resumedOnPitch.some((player) => player.id === aiSubstitution.playerOnId));
});

test("AI managers react to the half-time score in deterministic quick results", () => {
  const career = createCareer("TC-004 quick-result management", "WPR");
  const seed = 640_045;
  const result = playMatchday(structuredClone(career), seed);
  const quickChanges = result.fixtures
    .filter((fixture) => fixture.round === career.round)
    .flatMap((fixture) => (fixture.events ?? []).filter((event) => event.id.endsWith("-quick-halftime")));
  assert.ok(quickChanges.length > 0, "at least one AI manager makes a score-led half-time adjustment in a league round");
  assert.ok(quickChanges.every((event) => event.minute === 45 && event.description.includes("half-time")));

  const repeated = playMatchday(structuredClone(career), seed);
  assert.deepEqual(
    repeated.fixtures.filter((fixture) => fixture.round === career.round).map((fixture) => ({
      id: fixture.id,
      score: [fixture.homeGoals, fixture.awayGoals],
      halfTimeChanges: (fixture.events ?? []).filter((event) => event.id.endsWith("-quick-halftime")).map((event) => [event.clubId, event.description]),
    })),
    result.fixtures.filter((fixture) => fixture.round === career.round).map((fixture) => ({
      id: fixture.id,
      score: [fixture.homeGoals, fixture.awayGoals],
      halfTimeChanges: (fixture.events ?? []).filter((event) => event.id.endsWith("-quick-halftime")).map((event) => [event.clubId, event.description]),
    })),
    "the same career and seed reproduce both match outcomes and tactical reactions",
  );
});

test("half-time instructions create distinct tactical trade-offs for either home or away side", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  career.style = "High press";
  career.pressingIntensity = 80;
  career.attackingWidth = 72;
  career.formation = "3-5-2";
  career.tacticalFamiliarity = 88;

  const balanced = getSecondHalfDirectiveEffects(career, "Balanced");
  const press = getSecondHalfDirectiveEffects(career, "Raise the press");
  const protect = getSecondHalfDirectiveEffects(career, "Protect the lead");
  const overload = getSecondHalfDirectiveEffects(career, "Overload the wings");
  const possession = getSecondHalfDirectiveEffects(career, "Keep possession");
  assert.deepEqual(balanced, { attack: 0, defence: 0 });
  assert.ok(press.attack > possession.attack && press.defence > 0);
  assert.ok(protect.attack < 0 && protect.defence > 0, "protecting a lead sacrifices attack to strengthen defence");
  assert.ok(overload.attack > 0 && overload.defence < 0, "wing overload creates transition risk");
  assert.ok(possession.attack > 0 && possession.defence > 0);

  for (const userIsHome of [true, false]) {
    const powers = getSecondHalfMatchupPowers(80, 78, userIsHome, overload);
    const userAttack = userIsHome ? powers.homeAttack : powers.awayAttack;
    const userDefence = userIsHome ? powers.homeDefence : powers.awayDefence;
    const opponentAttack = userIsHome ? powers.awayAttack : powers.homeAttack;
    const opponentDefence = userIsHome ? powers.awayDefence : powers.homeDefence;
    assert.equal(userAttack, (userIsHome ? 80 : 78) + overload.attack);
    assert.equal(userDefence, (userIsHome ? 80 : 78) + overload.defence);
    assert.equal(opponentAttack, userIsHome ? 78 : 80);
    assert.equal(opponentDefence, userIsHome ? 78 : 80);
  }
});

test("elite AI clubs keep first-team squads at a believable size across summer windows", () => {
  let career = createCareer("Casey Rowan", "WPR");
  for (let season = 0; season < 3; season += 1) {
    career.round = getSeasonWeekCount() + 1;
    career = beginNextSeason(career);
  }
  const topSix = career.clubs.filter((club) => club.leagueId === "premier").sort((first, second) => second.reputation - first.reputation || first.id.localeCompare(second.id)).slice(0, 6);
  for (const club of topSix) {
    const seniorPlayers = career.players.filter((player) => player.clubId === club.id && player.squadLevel === "First team" && player.age >= 18);
    assert.ok(seniorPlayers.length >= 18, `${club.name} should keep enough senior cover`);
    assert.ok(seniorPlayers.length <= 24, `${club.name} should release fringe players before overfilling its squad`);
  }
});

test("an expiring manager contract leaves the former club open to AI recruitment", () => {
  const career = createCareer("Contract expiry regression", "WPR");
  const club = getClub(career);
  career.round = getSeasonWeekCount(career) + 1;
  career.managerContract = { ...career.managerContract!, endSeason: career.season };
  club.boardTrust = 0;
  career.pressure = 100;
  const squad = career.players.filter((player) => player.clubId === club.id && player.age >= 18);
  for (const player of squad.slice(0, Math.max(0, squad.length - 12))) player.clubId = null;
  const next = beginNextSeason(career);
  assert.equal(next.unemployed, true);
  assert.ok(next.players.filter((player) => player.clubId === club.id && player.age >= 18 && !player.retired).length >= 18);
});

test("AI clubs renew contracts and replenish squads instead of emptying over seasons", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const targetClub = career.clubs.find((club) => club.id !== career.clubId)!;
  let retained = 0;
  career.round = getSeasonWeekCount() + 1;
  for (const player of career.players) {
    if (player.clubId !== targetClub.id) continue;
    if (player.age >= 18 && retained < 4) {
      retained += 1;
      player.contractYears = 1;
    } else player.clubId = null;
  }
  const nextSeason = beginNextSeason(career);
  for (const club of nextSeason.clubs.filter((item) => item.id !== nextSeason.clubId)) {
    assert.ok(nextSeason.players.filter((player) => player.clubId === club.id && player.age >= 18).length >= 18, `${club.name} should maintain an 18-player senior squad`);
  }
  assert.ok(nextSeason.transferHistory?.some((transfer) => transfer.id.startsWith(`ai-free-agent-s${nextSeason.season}-`)));
  assert.ok(nextSeason.transferHistory?.some((transfer) => transfer.toClubId === targetClub.id && transfer.fromClubName === "Free agent"));
});

test("retired players keep their career record and leave every signing pool", () => {
  const career = createCareer("Morgan Lee", "WPR");
  career.id = "retirement-regression-career";
  career.round = getSeasonWeekCount(career) + 1;
  const archived = career.players.find((player) => player.clubId && player.clubId !== career.clubId)!;
  archived.retiredFromClubId = archived.clubId ?? undefined;
  archived.clubId = null;
  archived.retired = true;
  const archivedSnapshot = structuredClone(archived);
  const veterans = career.players.filter((player) => player.clubId === career.clubId && player.age >= 18);
  const veteranIds = new Set(veterans.map((player) => player.id));
  for (const player of veterans) {
    player.age = 35;
    player.contractYears = 5;
    player.leadership = 80;
    player.careerStats = { appearances: 500, goals: 40, assists: 25, cleanSheets: 0, minutes: 40_000 };
    player.clubHistory ??= [];
    if (!player.clubHistory.some((record) => record.toSeason === null)) player.clubHistory.push({ clubId: career.clubId, clubName: getClub(career).name, country: getClub(career).country, fromSeason: career.season, toSeason: null, squadLevel: "First team", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 });
  }
  const nextSeason = beginNextSeason(career);
  {
    const retained = nextSeason.players.find((player) => player.id === archivedSnapshot.id);
    assert.equal(retained?.age, archivedSnapshot.age, "retired players no longer age");
    assert.equal(retained?.overall, archivedSnapshot.overall, "retired ability remains historical");
    assert.deepEqual(retained?.attributes, archivedSnapshot.attributes);
  }
  const retiree = nextSeason.players.find((player) => player.retired && veteranIds.has(player.id));
  assert.ok(retiree, "season rollover retires the selected veteran group");
  assert.equal(retiree!.clubId, null);
  assert.ok(nextSeason.retiredPlayerIds?.includes(retiree!.id));
  assert.equal(retiree!.clubHistory?.find((record) => record.toSeason === 1)?.clubId, career.clubId, "retirement closes the active club record without deleting history");
  const managedRetirements = nextSeason.players.filter((player) => player.retired && player.retiredFromClubId === career.clubId).length;
  const managedFiveYearOlds = nextSeason.players.filter((player) => player.id.startsWith(`y${nextSeason.season}-`) && player.clubId === career.clubId && player.age === 5).length;
  assert.equal(managedFiveYearOlds, 1 + Math.min(4, managedRetirements), "retirements create new five-year-old academy places at the same club");
  assert.equal(getScoutingCost(nextSeason, retiree!.id), 0);
  assert.equal(scoutPlayer(nextSeason, retiree!.id), nextSeason, "retired players cannot receive a new scouting assignment");
  assert.equal(buyPlayer(nextSeason, retiree!.id, 0), nextSeason, "a retired player cannot be re-signed as a free agent");
  assert.ok(nextSeason.news.some((item) => item.headline.includes("retire from the game")));
  const formerPlayerCoach = nextSeason.clubs.find((club) => club.id === career.clubId)?.staff?.find((person) => person.formerPlayerId && veteranIds.has(person.formerPlayerId));
  assert.ok(formerPlayerCoach, "an experienced, high-leadership retiree begins a coaching career at their last club");
  assert.ok(["First-Team Coach", "Goalkeeping Coach", "Assistant Manager"].includes(formerPlayerCoach!.role));
  const coachMentor = nextSeason.clubs.find((club) => club.id === career.clubId)?.staff?.find((person) => person.id === formerPlayerCoach!.mentorStaffId);
  assert.ok(coachMentor && ["First-Team Manager", "Assistant Manager", "First-Team Coach", "Goalkeeping Coach", "Academy Director"].includes(coachMentor.role));
  assert.equal(formerPlayerCoach!.mentorshipStartedSeason, nextSeason.season);
  assert.equal(formerPlayerCoach!.mentorshipProgress, 0);
  assert.ok(formerPlayerCoach!.mentorshipIdea);
  assert.ok(nextSeason.news.some((item) => item.headline.includes("begins a coaching career")));
});

test("an exceptional AI club legend can move straight into management after retiring", () => {
  const career = createCareer("Morgan Lee", "WPR");
  career.id = "former-player-manager-path-test";
  career.round = getSeasonWeekCount(career) + 1;
  const aiClub = career.clubs.find((club) => club.id !== career.clubId && club.staff?.some((member) => member.role === "First-Team Manager"))!;
  const candidate = career.players.find((player) => player.clubId === aiClub.id && player.age >= 18)!;
  candidate.age = 39;
  candidate.overall = 90;
  candidate.potential = 90;
  candidate.leadership = 95;
  candidate.personality = "Natural leader";
  candidate.contractYears = 5;
  candidate.careerStats = { appearances: 500, goals: 60, assists: 40, cleanSheets: 0, minutes: 45_000 };
  let suffix = 0;
  let candidateId = "";
  while (!candidateId) {
    const possible = `former-player-manager-test-${suffix++}`;
    const seed = (value: string) => [...value].reduce((result, character) => Math.imul(result ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
    const route = seed(`${possible}:former-manager-route`);
    if (route % 100 < 8 && seed(`${possible}:personality`) % 6 === 5 && seed(`${possible}:leadership`) % 26 >= 14) candidateId = possible;
  }
  candidate.id = candidateId;

  const next = beginNextSeason(career);
  const appointed = next.clubs.find((club) => club.id === aiClub.id)?.staff?.find((member) => member.formerPlayerId === candidateId);
  assert.equal(next.players.find((player) => player.id === candidateId)?.retired, true, "the former player has retired from playing");
  assert.equal(appointed?.role, "First-Team Manager");
  const aiRetirements = next.players.filter((player) => player.retired && player.retiredFromClubId === aiClub.id).length;
  const aiFiveYearOlds = next.players.filter((player) => player.id.startsWith(`ai-y${next.season}-${aiClub.id}-`) && player.age === 5).length;
  assert.equal(aiFiveYearOlds, 1 + Math.min(4, aiRetirements), "AI academies create new five-year-olds to replace retirees");
  assert.ok(next.managerHistory?.some((change) => change.incomingManagerId === appointed?.id));
  assert.ok(next.news.some((item) => item.headline === `${candidate.name} appointed at ${aiClub.name}`));
});

test("player development peaks at 28, annual academies add five-year-olds and free youth span ages five to twenty", () => {
  const career = createCareer("Riley Hart", "WPR");
  career.id = "annual-player-cycle-test";
  career.round = getSeasonWeekCount(career) + 1;
  const rising = career.players.find((player) => player.clubId === career.clubId && player.age >= 18)!;
  rising.age = 27;
  rising.overall = 60;
  rising.potential = 90;
  rising.contractYears = 5;
  const declining = career.players.find((player) => player.clubId === career.clubId && player.id !== rising.id && player.age >= 18 && player.position === "FWD")!;
  declining.age = 28;
  declining.overall = 60;
  declining.potential = 60;
  declining.contractYears = 5;

  const next = beginNextSeason(career);
  assert.equal(next.players.find((player) => player.id === rising.id)?.age, 28);
  assert.ok(next.players.find((player) => player.id === rising.id)!.overall >= 60, "development remains active through age 28");
  assert.equal(next.players.find((player) => player.id === declining.id)?.age, 29);
  assert.equal(next.players.find((player) => player.id === declining.id)?.overall, 60, "players retain their ability at age 29");
  assert.equal(next.players.find((player) => player.id === `y${next.season}-1`)?.age, 5);
  const aiClub = next.clubs.find((club) => club.id !== next.clubId)!;
  assert.equal(next.players.find((player) => player.id === `ai-y${next.season}-${aiClub.id}-1`)?.age, 5);
  for (let age = 5; age <= 20; age += 1) {
    assert.equal(next.players.find((player) => player.id === `scout-${next.season}-${age - 4}`)?.age, age, `unattached intake includes age ${age}`);
  }
});

test("expired AI veterans can continue playing at a lower division", () => {
  const career = createCareer("Riley Hart", "WPR");
  career.id = "veteran-pyramid-move-test";
  career.round = getSeasonWeekCount(career) + 1;
  const topClub = career.clubs.find((club) => club.leagueId === "premier" && club.id !== career.clubId)!;
  const originalTier = getCurrentLeague({ ...career, clubId: topClub.id }).tier;
  const veterans = career.players.filter((player) => player.clubId === topClub.id && player.age >= 18).slice(0, 16);
  assert.equal(veterans.length, 16);
  for (const player of veterans) {
    player.age = 34;
    player.overall = 45;
    player.potential = 45;
    player.contractYears = 0;
    player.careerStats = { appearances: 300, goals: 10, assists: 10, cleanSheets: 0, minutes: 20_000 };
  }
  const next = beginNextSeason(career);
  const move = next.transferHistory?.find((transfer) => transfer.id.startsWith(`veteran-move-s${next.season}-`) && transfer.fromClubId === topClub.id);
  assert.ok(move, "an expired veteran survives retirement and finds a lower-division club");
  const player = next.players.find((item) => item.id === move!.playerId)!;
  assert.equal(player.age, 35);
  assert.equal(player.clubId, move!.toClubId);
  assert.ok(getCurrentLeague({ ...next, clubId: move!.toClubId }).tier > originalTier, "an expired veteran moves into a lower division even when intervening squads are full");
});

function approveYouthForRegistration(career: Career, playerId: string): Career {
  const player = career.players.find(item => item.id === playerId) ?? getWorldPlayerDetails(playerId);
  if (!player || player.age >= 16) return career;
  const requested = requestYouthGuardianConsent(career, playerId);
  assert.notEqual(requested, career);
  assert.equal(getYouthGuardianConsent(requested, playerId)?.status, "Pending");
  assert.equal(signYouthPlayer(requested, playerId), requested);
  const decided = advanceCareerDays(requested, 7);
  const consent = getYouthGuardianConsent(decided, playerId)!;
  // A test fixture can represent a family that agreed, even when the generated decision is a refusal.
  if (consent.status === "Declined") consent.status = "Granted";
  return decided;
}

test("unattached youth can be invited to a timed trial which unlocks a shared scouting report", () => {
  const career = createCareer("Riley Hart", "WPR");
  const youngFreeAgent = searchWorldDatabase("", "Free agent", 0, 1, { minAge: 5, maxAge: 17, country: "England" }).players[0];
  assert.ok(youngFreeAgent);
  assert.equal(youngFreeAgent.clubId, null);
  const started = startPlayerTrial(career, youngFreeAgent.id);
  assert.notEqual(started, career);
  const trial = getPlayerTrial(started, youngFreeAgent.id)!;
  assert.equal(trial.status, "In progress");
  assert.equal(getPlayerTrialDaysRemaining(started, trial), 7);
  assert.equal(getScoutingReport(started, youngFreeAgent.id), null);

  const completed = advanceCareerDays(started, 35);
  assert.equal(getPlayerTrial(completed, youngFreeAgent.id)?.status, "Complete");
  assert.equal(getPlayerTrial(started, youngFreeAgent.id)?.status, "In progress", "calendar updates do not mutate the saved trial state they started from");
  assert.ok(getScoutingReport(completed, youngFreeAgent.id), "the seven-day trial publishes current ability, potential and value");
  const inboxReport = getManagerInbox(completed).find((message) => message.subject.includes("trial report is ready"));
  assert.ok(inboxReport, "the completed trial report stays in the manager inbox after the public feed rolls over");
  assert.ok(inboxReport.references?.some((reference) => reference.kind === "player" && reference.id === youngFreeAgent.id), "the inbox item links to the player's dossier");
  const signed = signYouthPlayer(approveYouthForRegistration(completed, youngFreeAgent.id), youngFreeAgent.id);
  assert.notEqual(signed, completed);
  assert.equal(getPlayerTrial(signed, youngFreeAgent.id)?.status, "Signed");
  assert.equal(signed.players.find((player) => player.id === youngFreeAgent.id)?.clubId, signed.clubId);
  assert.ok(searchWorldDatabase("", "Free agent", 0, 1, { minAge: 18, maxAge: 20 }).total > 0, "young unattached senior prospects are also in the free-agent market");
});

test("youth registration blocks cross-border minors and players already registered elsewhere", () => {
  const career = createCareer("Youth Safeguarding Test", "WPR");
  const foreign = searchWorldDatabase("", "Free agent", 0, 1, { minAge: 16, maxAge: 17, country: "France" }).players[0];
  assert.ok(foreign, "the world database contains an unattached French minor");
  assert.equal(startPlayerTrial(career, foreign.id), career, "a minor from another registration association cannot bypass the safeguard through a trial");
  const scoutingCareer = structuredClone(career);
  getClub(scoutingCareer).balance = 10_000_000;
  const foreignReport = advanceCareerDays(scoutPlayer(scoutingCareer, foreign.id), 14);
  const foreignEligibility = getYouthRegistrationEligibility(foreignReport, foreign.id);
  assert.equal(foreignEligibility.eligible, false);
  assert.match(foreignEligibility.reason, /registered abroad/i);
  assert.equal(signYouthPlayer(foreignReport, foreign.id), foreignReport, "scouting cannot bypass the under-18 association safeguard");

  const registeredMinor = career.players.find((player) => player.age >= 16 && player.age < 18 && player.clubId && player.clubId !== career.clubId)!;
  assert.ok(registeredMinor, "the career contains a minor registered to another club");
  const registeredCareer = structuredClone(career);
  registeredCareer.scoutingReports = [{ id: "test-report-registered-minor", playerId: registeredMinor.id, managerId: career.id, clubId: career.clubId, currentAbility: registeredMinor.overall, potential: registeredMinor.potential, marketValue: registeredMinor.value, season: career.season, round: career.round, availableDate: career.calendarDate }];
  const registeredEligibility = getYouthRegistrationEligibility(registeredCareer, registeredMinor.id);
  assert.equal(registeredEligibility.eligible, false);
  assert.match(registeredEligibility.reason, /registered with another club/i);
  assert.equal(signYouthPlayer(registeredCareer, registeredMinor.id), registeredCareer, "a scouting report cannot turn a contracted player into an unattached player");
});

test("coaching apprentices gain experience, tactical influence and ability through a mentor", () => {
  const career = createCareer("Morgan Ellis", "WPR");
  const club = getClub(career);
  const mentor = club.staff!.find((person) => person.role === "First-Team Manager")
    ?? { ...club.staff![0], id: "test-mentor", role: "First-Team Manager" as const };
  if (!club.staff!.includes(mentor)) club.staff!.push(mentor);
  const apprentice = club.staff!.find((person) => person.role === "First-Team Coach")
    ?? { ...mentor, id: "test-coaching-apprentice", role: "First-Team Coach" as const };
  if (!club.staff!.includes(apprentice)) club.staff!.push(apprentice);
  mentor.ability = 95;
  apprentice.ability = 45;
  apprentice.experience = 5;
  apprentice.mentorStaffId = mentor.id;
  apprentice.mentorshipStartedSeason = career.season;
  apprentice.mentorshipProgress = 95;
  const idea = club.dna!.tacticalIdentity === "Possession" ? "High press" : "Possession";
  apprentice.mentorshipIdea = idea;
  club.dna!.styleAdaptation[idea] = 5;

  const hash = (value: string) => [...value].reduce((seed, character) => Math.imul(seed ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
  while (hash(`${career.id}:2:coaching-mentorship:${apprentice.id}`) % 100 >= 78) career.id += "x";
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  const developed = getClub(next).staff!.find((person) => person.id === apprentice.id)!;

  assert.equal(developed.mentorStaffId, mentor.id);
  assert.equal(developed.mentorshipProgress, 16);
  assert.equal(developed.experience, 7, "mentoring and the season of employment each add experience");
  assert.equal(developed.ability, 46);
  assert.ok(developed.wage >= apprentice.wage, "a trained coach's weekly pay does not fall");
  assert.equal(getClub(next).dna!.styleAdaptation[idea], 8, "the apprentice's tactical idea becomes more familiar to the club");
  assert.ok(next.news.some((item) => item.id === `staff-mentorship-${next.season}-${apprentice.id}`));
});

test("career migration removes mentorship links to staff who are no longer at the club", () => {
  const career = createCareer("Morgan Ellis", "WPR");
  const apprentice = getClub(career).staff!.find((person) => person.role === "First-Team Coach")!;
  apprentice.mentorStaffId = "departed-mentor";
  apprentice.mentorshipStartedSeason = 1;
  apprentice.mentorshipProgress = 42;
  apprentice.mentorshipIdea = "Possession";

  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  const migratedApprentice = getClub(restored).staff!.find((person) => person.id === apprentice.id)!;
  assert.equal(migratedApprentice.mentorStaffId, undefined);
  assert.equal(migratedApprentice.mentorshipProgress, undefined);
  assert.equal(migratedApprentice.mentorshipIdea, undefined);
  assert.equal(restored.schemaVersion, 56);
});

test("all generated world player portraits have their own render identity", () => {
  const portraitKeys = new Set<string>();
  for (let index = 1; index <= WORLD_PLAYER_COUNT; index += 1) {
    const playerId = `world-${String(index).padStart(5, "0")}`;
    const face = getPlayerFace(playerId);
    const renderedFace = JSON.stringify([face.skin, face.skinShade, face.hair, face.eye, face.background, face.hairStyle, face.beardStyle, face.faceWidth, face.faceHeight, face.eyeY, face.eyeGap, face.noseWidth, face.mouthWidth, face.browTilt, face.earSize, face.freckles, face.collar, face.faceShape, face.eyeShape, face.noseLength, face.lipFullness, face.chinWidth, face.eyeSize, face.irisSize, face.browWeight, face.noseBridge, face.hairline, face.skinTexture, face.cheekAsymmetry, face.lipColor]);
    portraitKeys.add(renderedFace);
  }
  assert.equal(portraitKeys.size, WORLD_PLAYER_COUNT);
});

test("photo portraits are assigned uniquely and players beyond the catalogue use the blackout fallback", () => {
  const poolSize = getPlayerPhotoPortraitPoolSize();
  const assignedSlots = new Set<number>();
  for (let index = 1; index <= poolSize; index += 1) {
    const id = `world-${String(index).padStart(5, "0")}`;
    const portrait = getPlayerPhotoPortrait(id);
    assert.deepEqual(getPlayerPhotoPortrait(id), portrait, "a saved player keeps the same photo on every render");
    assert.ok(portrait, "each catalogue identity has a photo");
    assert.ok(portrait.src.endsWith(".webp"));
    assert.equal(portrait.gridSize, 8);
    assignedSlots.add(portrait.slot);
  }
  assert.equal(assignedSlots.size, poolSize, "the first catalogue-sized world cohort receives distinct portrait images");
  assert.equal(getPlayerPhotoPortrait(`world-${String(poolSize).padStart(5, "0")}`)?.slot !== undefined, true, "the last catalogue portrait remains assigned");
  assert.equal(getPlayerPhotoPortrait(`world-${String(poolSize + 1).padStart(5, "0")}`), null, "players beyond the catalogue do not reuse another player's face");
  assert.equal(getPlayerPhotoPortrait(`world-${String(WORLD_PLAYER_COUNT).padStart(5, "0")}`), null, "the remaining world database players use the blackout fallback");
  assert.equal(getPlayerPhotoPortrait("world-00000"), null, "invalid world-player IDs do not receive a recycled face");
  const firstWorldCohortAtlases = new Set(Array.from({ length: 100 }, (_, index) => getPlayerPhotoPortrait(`world-${String(index + 1).padStart(5, "0")}`)!.atlasIndex));
  assert.ok(firstWorldCohortAtlases.size > 50, "the initial world cohort is spread across source groups instead of clustering one ancestry category");
  assert.equal(getPlayerPhotoPortrait("career-player-example"), null, "unmapped player IDs use the blackout fallback instead of reusing a catalogue face");
});

test("career-created player IDs receive visible, non-reused catalogue portraits", () => {
  const registry = createPlayerPortraitRegistry();
  const ids = Array.from({ length: 1_200 }, (_, index) => `WPR-${String(index + 1).padStart(2, "0")}`);
  registry.register(ids);
  const portraits = ids.map((id) => registry.get(id));
  assert.ok(portraits.every((portrait) => portrait !== null), "the active career squad and world fit within the supplied photo pool");
  assert.equal(new Set(portraits).size, ids.length, "different player IDs never share one source face");
  assert.equal(registry.get(ids[0]), portraits[0], "a saved player keeps the same portrait assignment");
});

test("active squad portrait priority reserves unique faces beyond the first world cohort", () => {
  const registry = createPlayerPortraitRegistry();
  const activeSquad = ["world-150000", "world-180000", "world-199999"];
  const fullWorld = [...activeSquad, ...Array.from({ length: 35_500 }, (_, index) => `world-${String(index + 1).padStart(5, "0")}`)];
  registry.register(fullWorld, activeSquad);
  const portraits = activeSquad.map((id) => registry.get(id));

  assert.ok(portraits.every(Boolean), "the manager's high-numbered first team has visible catalogue portraits");
  assert.equal(new Set(portraits).size, activeSquad.length, "the first team still receives distinct faces");
});

test("player names follow nationality across generated careers and world countries", () => {
  assert.deepEqual(getPlayerNameParts("England", 0, 0), { first: "Jim", last: "Smith" });
  assert.deepEqual(getPlayerNameParts("Scotland", 0, 0), { first: "Jim", last: "Smith" });
  assert.deepEqual(getPlayerNameParts("Wales", 0, 0), { first: "Jim", last: "Smith" });
  assert.deepEqual(getPlayerNameParts("Ireland", 0, 0), { first: "Jim", last: "Smith" });
  assert.deepEqual(getPlayerNameParts("Portugal", 0, 0), { first: "Hugo", last: "Almeida" });
  assert.deepEqual(getPlayerNameParts("Brazil", 0, 0), { first: "Hugo", last: "Silva" });
  assert.deepEqual(getPlayerNameParts("Spain", 0, 0), { first: "Hugo", last: "García" });
  assert.ok(WORLD_PLAYER_COUNTRIES.every(hasLocalizedPlayerNamePool), "every simulated nation should have a localized naming pool");

  const career = createCareer("Jamie Smith", "WPR");
  for (const player of career.players) {
    assert.ok(isPlayerNameCompatible(player.name, player.nationality ?? "England"), `${player.name} should fit ${player.nationality}`);
  }
  const legacySave = structuredClone(career);
  const legacyPlayer = legacySave.players[0];
  legacyPlayer.name = "Ari Ainsley";
  legacyPlayer.nationality = "Japan";
  delete legacyPlayer.nameLocaleVersion;
  const migratedPlayer = normalizeCareer(legacySave).players.find((player) => player.id === legacyPlayer.id)!;
  assert.ok(isPlayerNameCompatible(migratedPlayer.name, "Japan"), "old generated career names should localize when a save is loaded");
  assert.equal(migratedPlayer.nameLocaleVersion, 1);
  for (const nationality of ["England", "Portugal", "Brazil", "Spain", "Japan", "Nigeria", "United States"]) {
    assert.ok(isPlayerNameCompatible(getWorldPlayerName(97, nationality), nationality), `world database names should fit ${nationality}`);
  }
});

test("academy players remain anonymous until unique portraits unlock at age sixteen", () => {
  for (const age of [5, 8, 12, 15, 16, 17, 18]) {
    const listing = searchWorldDatabase("", "Academy", 0, 1, { minAge: age, maxAge: age }).players[0];
    assert.ok(listing, `world academy includes an age ${age} player`);
    assert.equal(listing.gender, "male");
    const face = getPlayerFace(listing.id, listing.age);
    assert.equal(face.age, age);
    assert.equal(isPlayerPortraitUnlocked(age), age >= 16);
    if (age < 15) assert.equal(face.beardStyle, 0, "young boys should not receive facial hair");
  }
});

test("academy intake can carry a senior player's football family into a saved youth pathway", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const parent = career.players.find((player) => player.clubId === career.clubId)!;
  parent.name = "Avery Calder";
  parent.age = 37;
  parent.retired = true;
  parent.retiredFromClubId = career.clubId;
  parent.clubId = null;
  parent.overall = 88;
  parent.potential = 94;
  parent.careerStats = { appearances: 500, goals: 60, assists: 42, cleanSheets: 0, minutes: 41_000 };
  career.retiredPlayerIds = [parent.id];

  const hash = (value: string) => [...value].reduce((seed, character) => Math.imul(seed ^ character.charCodeAt(0), 16_777_619), 2_166_136_261) >>> 0;
  let saveId = "family-generation-test";
  while (hash(`${saveId}:2:${career.clubId}:family-generation`) % 5 !== 0) saveId += "x";
  career.id = saveId;
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  const child = next.players.find((player) => player.parentPlayerId === parent.id);
  assert.ok(child, "one eligible academy intake should continue a senior player's family at the club");
  assert.equal(child!.parentPlayerName, parent.name);
  assert.equal(child!.familyName, "Calder");
  assert.match(child!.name, /Calder$/);
  assert.ok(child!.age >= 5 && child!.age <= 17);
  assert.ok(child!.potential <= 91, "a family inheritance never pushes youth potential beyond the academy ceiling");
  assert.ok(next.players.find((player) => player.id === parent.id)!.childrenPlayerIds?.includes(child!.id));
  assert.ok(next.news.some((item) => item.id === `family-academy-s${next.season}-${child!.id}` && item.relatedPlayerIds?.includes(parent.id)));

  const savedAndLoaded = normalizeCareer(JSON.parse(JSON.stringify(next)) as typeof next);
  const restoredChild = savedAndLoaded.players.find((player) => player.id === child!.id)!;
  const restoredParent = savedAndLoaded.players.find((player) => player.id === parent.id)!;
  assert.equal(restoredChild.parentPlayerId, parent.id);
  assert.ok(restoredParent.childrenPlayerIds?.includes(restoredChild.id), "the parent and academy player remain linked after save migration");
  assert.equal(savedAndLoaded.schemaVersion, 54);
});

test("currency and pitch-unit settings change the displayed values", () => {
  assert.match(formatGameCurrency(1_000_000, true, "EUR"), /€/);
  assert.match(formatGameCurrency(1_000_000, true, "USD"), /\$/);
  assert.equal(formatGameDistance(105), "105 m");
});

test("the 75,000-person staff world supports searchable appointments and releases", () => {
  const career = createCareer("Riley Shaw", "WPR");
  assert.equal(WORLD_STAFF_COUNT, 75_000);
  const staffCounts = countWorldStaff(career.staffChanges);
  assert.equal(staffCounts.total, 75_000);
  assert.ok(staffCounts.atClub > 20_000);
  assert.equal(staffCounts.atClub + staffCounts.available, 75_000);
  const search = searchWorldStaff("", "Assistant Manager", "Available", 0, 1, career.staffChanges);
  assert.ok(search.total > 0);
  const candidate = search.people[0];
  const hired = hireStaff(career, candidate.id);
  assert.notEqual(hired, career);
  assert.ok(getClub(hired).staff?.some((person) => person.id === candidate.id && person.role === "Assistant Manager"));
  assert.equal(Object.prototype.hasOwnProperty.call(hired.staffChanges, candidate.id), true);
  const released = releaseStaff(hired, candidate.id);
  assert.notEqual(released, hired);
  assert.equal(released.staffChanges?.[candidate.id], null);
  assert.ok(!getClub(released).staff?.some((person) => person.id === candidate.id));
});

test("staff development waits for board approval, advances over game days and persists assessment outcomes", () => {
  const career = createCareer("Riley Shaw", "WPR");
  const club = getClub(career);
  club.balance = 50_000_000;
  club.boardTrust = 100;
  const coach = club.staff!.find((person) => person.role === "First-Team Coach")!;
  coach.ability = 72;
  coach.experience = 20;
  club.staff = [coach];
  club.responsibilities = { matchPreparation: null, firstTeamTraining: coach.id, academyDevelopment: null, scouting: null, commercial: null, supporters: null };
  const trainingEffectBefore = getResponsibilityEffects(career).trainingBonus;
  const options = getStaffCourseOptions(career, coach.id);
  const foundation = options.find((course) => course.id === "foundation-coaching")!;
  assert.equal(foundation.eligible, true);
  assert.equal(options.find((course) => course.id === "national-a")?.eligible, false, "advanced badges require the foundation qualification");
  assert.equal(commissionStaffCourse(career, coach.id, foundation.id), career, "a staff nomination cannot proceed until consent is recorded");
  const requested = commissionStaffCourse(career, coach.id, foundation.id, true);
  assert.notEqual(requested, career);
  assert.equal(getClub(requested).balance, club.balance, "course fee is not charged before board approval");
  assert.equal(requested.staffCourseApplications?.[0].status, "Awaiting board");

  const decision = advanceCareerDays(requested, 3);
  assert.equal(decision.staffCourseApplications?.[0].status, "In progress");
  assert.ok(getClub(decision).balance < club.balance, "approved course fee is recorded against club cash");
  assert.equal(requested.staffCourseApplications?.[0].status, "Awaiting board", "calendar progression does not mutate the previous career snapshot");
  assert.equal(getClub(requested).balance, club.balance);
  const completed = advanceCareerDays(decision, foundation.durationDays);
  const application = completed.staffCourseApplications?.[0];
  assert.ok(application?.status === "Passed" || application?.status === "Failed");
  const developedCoach = getClub(completed).staff!.find((person) => person.id === coach.id)!;
  if (application.status === "Passed") {
    assert.equal(developedCoach.professionalQualifications?.[0].courseId, foundation.id);
    assert.ok(developedCoach.ability > coach.ability);
    assert.ok(getClubProfessionalStandards(completed).coachingQuality > coach.ability - 1);
    assert.ok(getResponsibilityEffects(completed).trainingBonus > trainingEffectBefore, "a relevant qualification improves actual first-team training support");
    assert.equal(normalizeCareer(completed).staffCourseApplications?.[0].status, "Passed", "course history survives career save normalization");
  } else {
    const resit = getStaffCourseOptions(completed, coach.id).find((course) => course.id === foundation.id)!;
    assert.equal(resit.resit, true);
    assert.equal(resit.feeDue, Math.round(foundation.fee * 0.7));
    assert.notEqual(commissionStaffCourse(completed, coach.id, foundation.id, true), completed, "failed courses can be resubmitted at the reduced fee");
    assert.match(application.outcomeReason ?? "", /resit/i);
  }
});

test("AI clubs invest in staff qualifications when their finances and football strategy allow it", () => {
  const career = createCareer("Riley Shaw", "WPR");
  career.id = "ai-staff-course-regression";
  const managedClubId = career.clubId;
  const startingBalances = new Map(career.clubs.map((club) => [club.id, club.balance]));
  const advanced = advanceCareerDays(career, 365);
  const applications = (advanced.staffCourseApplications ?? []).filter((application) => application.clubId !== managedClubId);
  const completed = applications.filter((application) => application.status === "Passed");

  assert.ok(applications.length > 0, "AI clubs periodically approve courses instead of leaving staff development to the human club");
  assert.ok(completed.length > 0, "AI course investments progress through the shared assessment path");
  assert.ok(advanced.clubs.some((club) => club.id !== managedClubId && club.balance < (startingBalances.get(club.id) ?? club.balance)), "course fees are paid by the AI club that approved the investment");
  assert.ok(advanced.clubs.some((club) => club.id !== managedClubId && club.staff?.some((person) => (person.professionalQualifications?.length ?? 0) > 0)), "passed qualifications persist on AI staff and can affect later club development");
  assert.equal(career.staffCourseApplications, undefined, "advancing time keeps the source save unchanged");
});

test("staff can raise a pay review and the manager can approve, defer or decline it without mutating an earlier save", () => {
  const career = createCareer("Riley Shaw", "WPR");
  career.id = "staff-pay-review-regression";
  career.calendarDate = "2026-07-25";
  const club = getClub(career);
  club.balance = 10_000_000;
  club.wageBudget = Math.max(club.wageBudget, 100_000);
  const candidate = club.staff!.find((person) => person.role === "First-Team Coach")!;
  candidate.ability = 96;
  candidate.experience = 18;
  candidate.wage = 500;
  candidate.professionalQualifications = [{ courseId: "foundation-coaching", title: "Foundation Coaching Certificate", focus: "Coaching", completedDate: "01 Jul", attempt: 1 }];

  const advanced = advanceCareerDays(career, 10);
  const request = advanced.staffCareerRequests?.find((item) => item.staffId === candidate.id && item.status === "Awaiting manager");
  assert.ok(request, "a qualified, materially underpaid staff member can ask for a contract review");
  const approved = resolveStaffCareerRequest(advanced, request.id, "Approve");
  assert.notEqual(approved, advanced);
  assert.equal(getClub(approved).staff!.find((person) => person.id === candidate.id)!.wage, request.requestedWeeklyWage);
  assert.equal(advanced.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Awaiting manager", "resolving a request preserves the previous save snapshot");

  const deferred = resolveStaffCareerRequest(advanced, request.id, "Defer");
  assert.equal(deferred.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Deferred");
  const declined = resolveStaffCareerRequest(advanced, request.id, "Decline");
  assert.equal(declined.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Declined");
  assert.ok(getClub(declined).staff!.find((person) => person.id === candidate.id)!.morale! < (candidate.morale ?? 65), "a refusal affects morale without causing an automatic departure");
});

test("a qualified first-team coach can request an affordable promotion and the decision persists", () => {
  const career = createCareer("Riley Shaw", "WPR");
  career.id = "staff-promotion-regression";
  career.calendarDate = "2026-07-25";
  const club = getClub(career);
  club.balance = 10_000_000;
  club.wageBudget = Math.max(club.wageBudget, 100_000);
  const marketWage = (person: StaffMember, role = person.role) => {
    const rolePremium = role === "Sporting Director" ? 220 : role === "Head Scout" || role === "Academy Director" ? 120 : role === "Assistant Manager" ? 160 : 0;
    const qualificationPremium = Math.min(360, (person.professionalQualifications?.length ?? 0) * 90);
    return Math.round((250 + person.ability * 8.2 + person.experience * 2 + club.reputation * 1.7 + rolePremium + qualificationPremium) / 50) * 50;
  };
  for (const person of club.staff ?? []) person.wage = marketWage(person);
  const candidate = club.staff!.find((person) => person.role === "First-Team Coach")!;
  candidate.ability = 90;
  candidate.experience = 12;
  candidate.professionalQualifications = [{ courseId: "leadership", title: "Football Leadership Programme", focus: "Leadership and tactical preparation", completedDate: "01 Jul", attempt: 1 }];
  candidate.wage = Math.round(marketWage(candidate) * 0.82 / 50) * 50;
  const hash = (value: string) => [...value].reduce((seed, character) => Math.imul(seed ^ character.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const promotionSeed = Array.from({ length: 1000 }, (_, index) => `staff-promotion-regression-${index}`).find((id) => hash(`${id}:${candidate.id}:2026-08-01:staff-promotion`) % 100 < 24 && hash(`${id}:${candidate.id}:2026-08-01:staff-pay-review`) % 100 >= 18);
  assert.ok(promotionSeed, "a deterministic seed isolates promotion from a competing pay review");
  career.id = promotionSeed;

  const advanced = advanceCareerDays(career, 10);
  const request = advanced.staffCareerRequests?.find((item) => item.staffId === candidate.id && item.kind === "Promotion" && item.status === "Awaiting manager");
  assert.ok(request, "an experienced coach with a leadership qualification can ask to move into an assistant-manager role");
  assert.equal(request.currentRole, "First-Team Coach");
  assert.equal(request.targetRole, "Assistant Manager");
  assert.ok(request.requestedWeeklyWage > candidate.wage, "the proposed wage reflects the added responsibility");

  const approved = resolveStaffCareerRequest(advanced, request.id, "Approve");
  const promoted = getClub(approved).staff!.find((person) => person.id === candidate.id)!;
  assert.equal(promoted.role, "Assistant Manager");
  assert.equal(promoted.wage, request.requestedWeeklyWage);
  assert.equal(advanced.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Awaiting manager", "the earlier save remains unchanged");
  assert.equal(normalizeCareer(JSON.parse(JSON.stringify(approved)) as typeof approved).staffCareerRequests?.find((item) => item.id === request.id)?.targetRole, "Assistant Manager", "the approved role survives save normalization");

  const deferred = resolveStaffCareerRequest(advanced, request.id, "Defer");
  assert.equal(deferred.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Deferred");
  const declined = resolveStaffCareerRequest(advanced, request.id, "Decline");
  assert.equal(getClub(declined).staff!.find((person) => person.id === candidate.id)!.role, "First-Team Coach", "declining records the decision without changing the staff structure");
  assert.ok(getClub(declined).staff!.find((person) => person.id === candidate.id)!.morale! < (candidate.morale ?? 65));
});

test("staff course requests need manager consent before separate board funding approval", () => {
  const career = createCareer("Riley Shaw", "WPR");
  career.id = "staff-course-request-regression";
  career.calendarDate = "2026-07-25";
  const club = getClub(career);
  club.balance = 5_000_000;
  club.boardTrust = 100;
  const candidate = club.staff!.find((person) => person.role === "First-Team Coach")!;
  const startingBalance = club.balance;

  const requested = requestStaffCourse(career, candidate.id, "set-piece-design");
  assert.notEqual(requested, career, "eligible staff can ask the manager to fund specialist development");
  assert.equal(career.staffCareerRequests, undefined, "recording the request preserves the earlier save");
  const request = requested.staffCareerRequests?.find((item) => item.staffId === candidate.id && item.kind === "Course request");
  assert.ok(request);
  assert.equal(request.courseId, "set-piece-design");
  assert.equal(request.status, "Awaiting manager");
  assert.equal(requestStaffCourse(requested, candidate.id, "set-piece-design"), requested, "a second open request for the same staff member is prevented");
  assert.equal(commissionStaffCourse(requested, candidate.id, "set-piece-design", true), requested, "a manager cannot bypass the pending staff request even after consent");
  assert.equal(getClub(requested).balance, startingBalance, "no money is taken before either decision");

  const managerApproved = resolveStaffCareerRequest(requested, request.id, "Approve");
  const approvedRequest = managerApproved.staffCareerRequests?.find((item) => item.id === request.id);
  assert.equal(approvedRequest?.status, "Approved");
  assert.match(approvedRequest?.response ?? "", /awaits a board decision/i);
  assert.equal(managerApproved.staffCourseApplications?.[0].status, "Awaiting board");
  assert.equal(getClub(managerApproved).balance, startingBalance, "manager approval does not bypass board funding approval");
  assert.equal(normalizeCareer(JSON.parse(JSON.stringify(managerApproved)) as typeof managerApproved).staffCareerRequests?.find((item) => item.id === request.id)?.courseId, "set-piece-design", "the request and course survive save normalization");

  const boardApproved = advanceCareerDays(managerApproved, 3);
  assert.equal(boardApproved.staffCourseApplications?.[0].status, "In progress");
  assert.ok(getClub(boardApproved).balance < startingBalance, "the board decision books the fee only when it approves the course");

  const declined = resolveStaffCareerRequest(requested, request.id, "Decline");
  assert.equal(declined.staffCareerRequests?.find((item) => item.id === request.id)?.status, "Declined");
  assert.ok(getClub(declined).staff!.find((person) => person.id === candidate.id)!.morale! >= (candidate.morale ?? 65) - 3, "a declined study request has a limited morale effect");
});

test("the manager can earn professional qualifications that improve their match preparation", () => {
  const career = createCareer("Riley Shaw", "WPR");
  const club = getClub(career);
  club.balance = 50_000_000;
  club.boardTrust = 100;
  career.managerReputation = 90;
  career.season = 80;
  career.managerQualifications = [];
  const managerId = getManagerProfessionalDevelopmentId(career);
  const foundation = getStaffCourseOptions(career, managerId).find((course) => course.id === "foundation-coaching")!;
  assert.equal(foundation.eligible, true);
  const trainingBonusBefore = getResponsibilityEffects(career).trainingBonus;
  const requested = commissionStaffCourse(career, managerId, foundation.id);
  assert.notEqual(requested, career);
  const approved = advanceCareerDays(requested, 3);
  assert.equal(approved.staffCourseApplications?.[0].status, "In progress");
  const completed = advanceCareerDays(approved, foundation.durationDays);
  const application = completed.staffCourseApplications?.[0];
  assert.ok(application?.status === "Passed" || application?.status === "Failed");
  if (application.status === "Passed") {
    assert.equal(completed.managerQualifications?.[0].courseId, foundation.id);
    assert.ok(completed.managerReputation > career.managerReputation);
    assert.ok(getResponsibilityEffects(completed).trainingBonus > trainingBonusBefore, "the manager's player-development qualification improves training support");
  } else {
    const resit = getStaffCourseOptions(completed, managerId).find((course) => course.id === foundation.id)!;
    assert.equal(resit.resit, true);
    assert.equal(resit.feeDue, Math.round(foundation.fee * 0.7));
  }
  assert.equal(normalizeCareer(completed).managerQualifications?.length, completed.managerQualifications?.length);
});

test("playing a matchday resolves all games and updates standings and finances", () => {
  const before = createCareer("Morgan Lee", "EMT");
  const after = playMatchday(before);
  assert.equal(after.round, 2);
  assert.equal(after.fixtures.filter((fixture) => fixture.round === 1 && fixture.played).length, 82);
  assert.equal(after.lastReport?.fixtureId, before.fixtures.find((fixture) => fixture.round === 1 && [fixture.homeClubId, fixture.awayClubId].includes(before.clubId))?.id);
  assert.equal(getTable(after).reduce((total, row) => total + row.played, 0), ENGLISH_LEAGUES.find((league) => league.id === getClub(after).leagueId)!.clubs);
  assert.notEqual(getClub(after).balance, getClub(before).balance);
  assert.ok(after.news.some((item) => item.type === "match"));
  const selected = after.players.filter((player) => after.lineup.includes(player.id));
  assert.ok(selected.length > 0 && selected.every((player) => player.careerStats?.appearances === 1));
  assert.ok(selected.every((player) => player.clubHistory?.some((record) => record.clubId === after.clubId && record.appearances === 1)));
});

test("match reports persist score-matched goal events, match statistics and player records", () => {
  const before = createCareer("Morgan Lee", "EMT");
  const after = playMatchday(before, 80421);
  const played = after.fixtures.filter((fixture) => fixture.round === 1 && fixture.played);
  assert.ok(played.length > 0);
  for (const fixture of played) {
    const goals = fixture.events?.filter((event) => event.type === "goal") ?? [];
    assert.equal(goals.filter((event) => event.clubId === fixture.homeClubId).length, fixture.homeGoals);
    assert.equal(goals.filter((event) => event.clubId === fixture.awayClubId).length, fixture.awayGoals);
    assert.ok(goals.every((event) => typeof event.x === "number" && event.x >= 0 && event.x <= 100 && typeof event.y === "number" && event.y >= 0 && event.y <= 100));
    assert.ok(goals.filter((event) => event.clubId === fixture.homeClubId).every((event) => event.x! >= 90));
    assert.ok(goals.filter((event) => event.clubId === fixture.awayClubId).every((event) => event.x! <= 10));
    assert.ok((fixture.events ?? []).filter((event) => event.type === "yellow-card").every((event) => typeof event.x === "number" && event.x >= 0 && event.x <= 100 && typeof event.y === "number" && event.y >= 0 && event.y <= 100));
    assert.equal((fixture.stats?.home.possession ?? 0) + (fixture.stats?.away.possession ?? 0), 100);
    assert.ok(fixture.events?.some((event) => event.type === "half-time"));
    assert.ok(fixture.events?.some((event) => event.type === "full-time"));
  }
  const managedFixture = played.find((fixture) => fixture.homeClubId === after.clubId || fixture.awayClubId === after.clubId)!;
  const creditedGoals = managedFixture.events?.filter((event) => event.type === "goal" && event.clubId === after.clubId).length;
  assert.equal(after.players.filter((player) => player.clubId === after.clubId).reduce((sum, player) => sum + (player.seasonStats?.goals ?? 0), 0), creditedGoals);
  const aiClubId = managedFixture.homeClubId === after.clubId ? managedFixture.awayClubId : managedFixture.homeClubId;
  assert.ok(after.players.filter((player) => player.clubId === aiClubId && player.age >= 16).some((player) => player.seasonStats?.appearances === 1));
  assert.equal(playMatchday(before, 80421).fixtures.find((fixture) => fixture.id === managedFixture.id)?.events?.map((event) => event.description).join("|"), managedFixture.events?.map((event) => event.description).join("|"));
  assert.deepEqual(playMatchday(before, 80421).fixtures.find((fixture) => fixture.id === managedFixture.id)?.events?.map((event) => [event.x, event.y]), managedFixture.events?.map((event) => [event.x, event.y]));
});

test("TC-004 AI managers make visible fatigue substitutions in quick-sim league matches", () => {
  const career = createCareer("TC-004 unattended match", "WPR");
  career.unemployed = true;
  const fixture = career.fixtures.find((item) => item.round === career.round && !item.played)!;
  const teamIds = [fixture.homeClubId, fixture.awayClubId];
  const startingByClub = new Map<string, Set<string>>();
  for (const clubId of teamIds) {
    const club = career.clubs.find((item) => item.id === clubId)!;
    const manager = club.staff?.find((person) => person.role === "First-Team Manager");
    if (manager) manager.ability = 78;
    for (const player of career.players.filter((item) => item.clubId === clubId)) {
      player.condition = 0;
      player.attributes = { ...player.attributes!, stamina: 25 };
    }
    const starting = getAIManagerStartingXI(career, clubId);
    startingByClub.set(clubId, new Set(starting.map((player) => player.id)));
    assert.ok(career.players.some((player) => player.clubId === clubId && player.age >= 16 && !startingByClub.get(clubId)!.has(player.id)), "each AI team has a senior substitute available");
  }

  const simulated = playMatchday(career, 640_004);
  const result = simulated.fixtures.find((item) => item.id === fixture.id)!;
  for (const clubId of teamIds) {
    const substitutions = (result.events ?? []).filter((event) => event.type === "substitution" && event.clubId === clubId);
    assert.ok(substitutions.length > 0, `the AI manager for ${clubId} reacts to severe fatigue in quick simulation`);
    const activePlayers = new Set(startingByClub.get(clubId));
    const expectedMinutes = new Map([...activePlayers].map((id) => [id, 90]));
    for (const event of substitutions) {
      const outgoing = simulated.players.find((player) => player.id === event.playerOffId);
      const incoming = simulated.players.find((player) => player.id === event.playerId);
      assert.ok(outgoing && activePlayers.has(outgoing.id), "the outgoing player was on the pitch before the change");
      assert.ok(incoming && incoming.clubId === clubId && incoming.age >= 16, "the replacement is an eligible player from that club");
      assert.ok(!activePlayers.has(incoming!.id), "the replacement was not already on the pitch");
      assert.equal(outgoing!.position, incoming!.position, "quick-sim substitutions preserve the player's position");
      assert.ok([45, 60, 75].includes(event.minute));
      activePlayers.delete(outgoing!.id);
      activePlayers.add(incoming!.id);
      expectedMinutes.set(outgoing!.id, event.minute);
      expectedMinutes.set(incoming!.id, 90 - event.minute);
    }
    assert.equal(activePlayers.size, startingByClub.get(clubId)!.size, "AI substitutions preserve the opening team size");
    for (const [playerId, minutes] of expectedMinutes) {
      assert.equal(simulated.players.find((player) => player.id === playerId)?.seasonStats?.minutes, minutes, "the saved player minutes follow the quick-sim substitution timeline");
    }
  }
});

test("TC-004 quick-sim substitutions change a team's seeded match strength", () => {
  const career = createCareer("TC-004 substitution impact", "WPR");
  const options = getMatchdaySubstitutionOptions(career);
  const usedOutgoing = new Set<string>();
  const usedIncoming = new Set<string>();
  const pairs: { outgoing: (typeof options.starting)[number]; incoming: (typeof options.bench)[number] }[] = [];
  for (const outgoing of options.starting) {
    const incoming = options.bench.find((player) => player.position === outgoing.position && !usedIncoming.has(player.id));
    if (!incoming || usedOutgoing.has(outgoing.id) || pairs.length >= 3) continue;
    usedOutgoing.add(outgoing.id);
    usedIncoming.add(incoming.id);
    pairs.push({ outgoing, incoming });
  }
  assert.ok(pairs.length >= 2, "the managed side has at least two like-for-like replacements");
  for (const { outgoing, incoming } of pairs) {
    career.players.find((player) => player.id === outgoing.id)!.overall = 1;
    career.players.find((player) => player.id === incoming.id)!.overall = 100;
  }
  const substitutions = pairs.map(({ outgoing, incoming }, index) => ({ minute: ([45, 60, 75] as const)[index], playerOffId: outgoing.id, playerOnId: incoming.id }));
  const noChanges = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const withChanges = { substitutions, secondHalfDirective: "Balanced" as const };
  assert.equal(validateMatchdayManagementPlan(career, withChanges), true, "the seeded comparison uses a valid like-for-like plan");
  let changedSeed = false;
  for (const seed of [730_001, 730_002, 730_003, 730_004, 730_005, 730_006, 730_007, 730_008]) {
    const without = playMatchday(structuredClone(career), seed, noChanges);
    const withSubstitutions = playMatchday(structuredClone(career), seed, withChanges);
    const fixture = career.fixtures.find((item) => item.round === career.round && item.played === false && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
    const withoutFixture = without.fixtures.find((item) => item.id === fixture.id)!;
    const withFixture = withSubstitutions.fixtures.find((item) => item.id === fixture.id)!;
    if (withoutFixture.homeGoals !== withFixture.homeGoals || withoutFixture.awayGoals !== withFixture.awayGoals) changedSeed = true;
  }
  assert.ok(changedSeed, "the same match seed can resolve differently when higher-quality players enter the XI at planned intervals");

  const tiredPlayers = structuredClone(career.players);
  const freshPlayers = structuredClone(career.players);
  for (const { outgoing, incoming } of pairs) {
    const tiredOutgoing = tiredPlayers.find((item) => item.id === outgoing.id)!;
    const freshOutgoing = freshPlayers.find((item) => item.id === outgoing.id)!;
    tiredOutgoing.attributes = { ...tiredOutgoing.attributes!, stamina: 25 };
    freshOutgoing.attributes = { ...freshOutgoing.attributes!, stamina: 25 };
    const tiredIncoming = tiredPlayers.find((item) => item.id === incoming.id)!;
    const freshIncoming = freshPlayers.find((item) => item.id === incoming.id)!;
    tiredIncoming.attributes = { ...tiredIncoming.attributes!, stamina: 25 };
    freshIncoming.attributes = { ...freshIncoming.attributes!, stamina: 90 };
  }
  const startingXI = options.starting.map((player) => career.players.find((item) => item.id === player.id)!);
  const tiredPower = getSubstitutionMatchPowerChange(startingXI, substitutions, new Map(tiredPlayers.map((player) => [player.id, player])), 1.3);
  const freshPower = getSubstitutionMatchPowerChange(startingXI, substitutions, new Map(freshPlayers.map((player) => [player.id, player])), 1.3);
  assert.ok(freshPower > tiredPower, "fresh substitutes preserve more effective team strength late in a demanding match");
});

test("full-management plans apply like-for-like substitutions, minutes and half-time instructions", () => {
  const before = createCareer("Morgan Lee", "EMT");
  const options = getMatchdaySubstitutionOptions(before);
  const substitutionPair = options.starting.flatMap((outgoing) => {
    const incoming = options.bench.find((player) => player.position === outgoing.position);
    return incoming ? [{ outgoing, incoming }] : [];
  })[0];
  assert.ok(substitutionPair, "the opening squad should provide at least one like-for-like replacement");
  const plan = {
    substitutions: [{ minute: 60 as const, playerOffId: substitutionPair.outgoing.id, playerOnId: substitutionPair.incoming.id }],
    secondHalfDirective: "Keep possession" as const,
  };
  assert.equal(validateMatchdayManagementPlan(before, plan), true);
  assert.equal(validateMatchdayManagementPlan(before, { ...plan, substitutions: [{ ...plan.substitutions[0], minute: 30 as 45 }] }), false);
  assert.equal(validateMatchdayManagementPlan(before, { ...plan, substitutions: [{ ...plan.substitutions[0], playerOnId: substitutionPair.outgoing.id }] }), false);

  const after = playMatchday(before, 23941, plan);
  const managedFixture = after.fixtures.find((fixture) => fixture.round === 1 && [fixture.homeClubId, fixture.awayClubId].includes(after.clubId))!;
  assert.ok(managedFixture.events?.some((event) => event.type === "substitution" && event.playerId === substitutionPair.incoming.id));
  assert.ok(managedFixture.events?.some((event) => event.type === "tactical-change" && event.description.includes("Keep possession")));
  assert.ok(after.lastReport?.notes.some((note) => note.includes("Substitution plan completed")));
  assert.ok(after.lastReport?.notes.some((note) => note.includes("Half-time instruction applied: Keep possession")));
  assert.equal(after.players.find((player) => player.id === substitutionPair.outgoing.id)?.seasonStats?.minutes, 60);
  assert.equal(after.players.find((player) => player.id === substitutionPair.incoming.id)?.seasonStats?.minutes, 30);
  assert.equal(after.players.find((player) => player.id === substitutionPair.incoming.id)?.seasonStats?.appearances, 1);
});

test("kick-off shape obeys the halfway line and centre-circle restriction in either direction", () => {
  for (const attacksRight of [true, false]) {
    const points = getMatchKickoffFormationPoints("4-2-3-1", attacksRight, 10);
    assert.equal(points.length, 11, "the starting formation contains a goalkeeper and ten outfield players");
    const outfield = points.slice(1);
    const kicker = outfield[9];
    assert.deepEqual([kicker.x, kicker.y], [50, 32], "the named taker starts on the centre mark");
    assert.ok(outfield.filter((_, index) => index !== 9).every((point) => attacksRight ? point.x < 50 : point.x > 50), "every non-kicker starts in their own half");
    assert.ok(outfield.filter((_, index) => index !== 9).every((point) => Math.abs(point.x - 50) >= 9.5), "every non-kicker starts outside the centre circle");
  }
});

test("saved XI selection order cannot break formation lines or the kickoff taker slot", () => {
  const shuffledXI = [
    { id: "striker", position: "FWD" },
    { id: "holding-mid", position: "MID" },
    { id: "left-back", position: "DEF" },
    { id: "keeper", position: "GK" },
    { id: "right-back", position: "DEF" },
    { id: "right-mid", position: "MID" },
    { id: "centre-back-one", position: "DEF" },
    { id: "left-mid", position: "MID" },
    { id: "centre-back-two", position: "DEF" },
    { id: "attacking-mid", position: "MID" },
    { id: "second-mid", position: "MID" },
  ];
  const slots = assignMatchFormationSlots("4-2-3-1", shuffledXI);
  const formation = getMatchFormationPoints("4-2-3-1", true);
  assert.equal(slots.size, 11, "all starters receive a unique formation slot");
  assert.equal(new Set(slots.values()).size, 11, "no two starters share a slot");
  for (const player of shuffledXI) {
    const slot = slots.get(player.id);
    assert.notEqual(slot, undefined, `${player.id} has a slot`);
    assert.equal(formation[slot!].role, player.position, `${player.id} stays in a position-compatible line`);
  }
  const defensiveLine = ["left-back", "right-back", "centre-back-one", "centre-back-two"]
    .map((id) => formation[slots.get(id)!].x);
  assert.equal(new Set(defensiveLine).size, 1, "left and right backs stay level with both centre-backs");

  const strikerSlot = slots.get("striker")!;
  const kickoff = getMatchKickoffFormationPoints("4-2-3-1", true, strikerSlot);
  assert.deepEqual([kickoff[strikerSlot].x, kickoff[strikerSlot].y], [50, 32], "the actual striker starts on the centre mark even when saved XI order is shuffled");
  assert.ok(kickoff.filter((_, index) => index !== strikerSlot).slice(1).every((point) => point.x < 50), "all other home players stay in their own half at kickoff");
});

test("manager-assigned wide zones move a midfielder into the winger slot", () => {
  const squad: Parameters<typeof assignMatchFormationSlots>[1] = [
    { id: "keeper", position: "GK" },
    { id: "left-back", position: "DEF" },
    { id: "centre-back-one", position: "DEF" },
    { id: "centre-back-two", position: "DEF" },
    { id: "right-back", position: "DEF" },
    { id: "holding-mid", position: "MID" },
    { id: "central-mid", position: "MID" },
    { id: "moved-wide", position: "MID", tacticalPosition: "RW" },
    { id: "left-wing", position: "FWD" },
    { id: "striker", position: "FWD" },
    { id: "right-wing", position: "FWD" },
  ];
  const slots = assignMatchFormationSlots("4-3-3", squad);
  const shape = getMatchFormationPoints("4-3-3", true);
  const movedPlayerSlot = slots.get("moved-wide");
  assert.notEqual(movedPlayerSlot, undefined);
  assert.equal(shape[movedPlayerSlot!].role, "FWD", "the manager's RW assignment controls the player's formation line");
  assert.equal(shape[movedPlayerSlot!].slotRole, "RW", "the player is placed in the requested right-wing zone");
});

test("live foul counts vary by passage and respond to press and tackling", () => {
  const passages = Array.from({ length: 12_000 }, (_, index) => sampleLiveMatchFoulCount(createMatchRandom(900_000 + index), 7.5, 55, 65));
  const teamFoulsPer90 = passages.reduce((sum, count) => sum + count, 0) / passages.length * 12;
  assert.ok(teamFoulsPer90 > 11.8 && teamFoulsPer90 < 12.9, `baseline should average near 12 fouls per team per 90, got ${teamFoulsPer90.toFixed(2)}`);
  assert.ok(passages.filter((count) => count === 0).length > passages.length * 0.25, "some passages should flow without a foul or forced restart");
  assert.ok(passages.some((count) => count >= 3), "busy passages can contain several fouls");

  const lowerContactRate = Array.from({ length: 4_000 }, (_, index) => sampleLiveMatchFoulCount(createMatchRandom(920_000 + index), 7.5, 25, 80));
  const higherContactRate = Array.from({ length: 4_000 }, (_, index) => sampleLiveMatchFoulCount(createMatchRandom(920_000 + index), 7.5, 90, 40));
  const average = (counts: number[]) => counts.reduce((sum, count) => sum + count, 0) / counts.length;
  assert.ok(average(higherContactRate) > average(lowerContactRate), "a harder press and weaker tackling should increase foul frequency without guaranteeing a foul");
});

test("wide-pass throw-ins are seeded, touchline-bound and reflect execution quality", () => {
  const base = {
    fixtureId: "wide-pass-fixture",
    clubId: "attacking-club",
    periodStart: 15,
    step: 2,
    passerId: "wide-passer",
    receiverId: "wide-receiver",
    targetY: 8,
    plan: { onBall: "Switch play early", transition: "Release quickly", offBall: "Mid block" } as const,
  };
  const first = getWidePassThrowIn({ ...base, seed: 902, passing: 38, vision: 41, composure: 44, condition: 72 });
  assert.deepEqual(first, getWidePassThrowIn({ ...base, seed: 902, passing: 38, vision: 41, composure: 44, condition: 72 }), "the same pass and seed always produce the same outcome");
  assert.equal(getWidePassThrowIn({ ...base, seed: 902, targetY: 32, passing: 38, vision: 41, composure: 44, condition: 72 }), null, "central passes cannot be called out for a throw-in");

  const lowQualityOutcomes = Array.from({ length: 2_000 }, (_, seed) => getWidePassThrowIn({ ...base, seed: seed + 1, passing: 35, vision: 35, composure: 35, condition: 100 }) !== null).filter(Boolean).length;
  const highQualityOutcomes = Array.from({ length: 2_000 }, (_, seed) => getWidePassThrowIn({ ...base, seed: seed + 1, passing: 90, vision: 90, composure: 90, condition: 100 }) !== null).filter(Boolean).length;
  assert.ok(lowQualityOutcomes > highQualityOutcomes, "inaccurate wide passing produces more touchline errors than accurate passing");
});

test("offside is decided from the ball, halfway line and second-last opponent in either direction", () => {
  assert.equal(isOffsideAtPass(62, 55, [58, 56, 34], true), true, "an attacker beyond the ball and second-last opponent in the opponent half is offside");
  assert.equal(isOffsideAtPass(56, 55, [58, 56, 34], true), false, "level with the second-last opponent is onside");
  assert.equal(isOffsideAtPass(57, 54, [59, 58, 40], true), false, "being beyond one opponent but behind the second-last opponent is onside");
  assert.equal(isOffsideAtPass(49, 45, [18, 58, 34], true), false, "a player in their own half cannot be offside");
  assert.equal(isOffsideAtPass(62, 66, [58, 56, 34], true), false, "a player behind the ball when it is played is onside");
  assert.equal(isOffsideAtPass(38, 45, [82, 42, 66], false), true, "the same law is mirrored when attacking toward the left goal");
});

test("foul incidents identify nearby opponents and mirror across the pitch", () => {
  const homeDirection = resolveMatchFoulContact(
    [
      { id: "home-carrier", x: 60, y: 32 },
      { id: "home-wide", x: 80, y: 52 },
      { id: "home-cover", x: 48, y: 24 },
    ],
    [
      { id: "away-marker", x: 62, y: 32 },
      { id: "away-cover", x: 55, y: 29 },
      { id: "away-far", x: 78, y: 54 },
    ],
    { x: 60, y: 32 },
  );
  assert.deepEqual(homeDirection, { offenderId: "away-marker", fouledPlayerId: "home-carrier", x: 61, y: 32 });

  const awayDirection = resolveMatchFoulContact(
    [
      { id: "home-carrier", x: 40, y: 32 },
      { id: "home-wide", x: 20, y: 52 },
      { id: "home-cover", x: 52, y: 24 },
    ],
    [
      { id: "away-marker", x: 38, y: 32 },
      { id: "away-cover", x: 45, y: 29 },
      { id: "away-far", x: 22, y: 54 },
    ],
    { x: 40, y: 32 },
  );
  assert.deepEqual(awayDirection, { offenderId: "away-marker", fouledPlayerId: "home-carrier", x: 39, y: 32 });
  assert.equal(resolveMatchFoulContact([], [], { x: 50, y: 32 }), null, "an incomplete formation cannot invent a player contact");
});

test("advantage decisions are seeded, mirror attacking direction, and preserve the foul spot for a fallback", () => {
  assert.equal(shouldPlayMatchAdvantage(72, 32, 1, 0.1), true, "a promising central attack can continue after a foul");
  assert.equal(shouldPlayMatchAdvantage(28, 32, -1, 0.1), true, "the same decision mirrors when attacking toward the left goal");
  assert.equal(shouldPlayMatchAdvantage(43, 32, 1, 0.01), false, "a foul in the defensive half does not earn advantage");
  assert.equal(shouldPlayMatchAdvantage(90, 32, 1, 0.01), false, "a penalty-area foul is handled as a penalty instead");
  assert.equal(shouldPlayMatchAdvantage(72, 32, 1, 0.99), false, "the referee decision is not guaranteed");

  const foul = { id: "advantage-foul", x: 72, y: 50 };
  const returnedFreeKick = buildMatchAdvantageReturnFreeKick({
    fixtureId: "advantage-fixture",
    clubId: "home",
    clubName: "Home Club",
    taker: { id: "free-kick-taker", name: "Free Kick Taker" },
    foul,
    minute: 24,
    attackDirection: 1,
  });
  assert.equal(returnedFreeKick.type, "free-kick");
  assert.equal(returnedFreeKick.sourceEventId, foul.id, "the fallback restart links to the original foul");
  assert.equal(returnedFreeKick.x, foul.x, "the fallback restart returns to the foul location");
  assert.equal(returnedFreeKick.y, 32, "event coordinates are converted back to pitch metres");
  assert.equal(returnedFreeKick.targetX, 81);
  const immediateTurnover = [
    { clubId: "home", minute: 24, type: "carry" as const },
    { clubId: "away", minute: 24, type: "carry" as const },
  ];
  assert.equal(findMatchAdvantageReturnIndex(immediateTurnover, { minute: 24 }, "home"), 1, "a quick turnover restores the foul restart");
  assert.equal(findMatchAdvantageReturnIndex([
    { clubId: "home", minute: 24, type: "shot" as const },
    { clubId: "away", minute: 24, type: "carry" as const },
  ], { minute: 24 }, "home"), -1, "a shot means the attack has received an opportunity");
  assert.equal(findMatchAdvantageReturnIndex([
    { clubId: "home", minute: 24, type: "carry" as const },
    { clubId: "away", minute: 26, type: "carry" as const },
  ], { minute: 24 }, "home"), -1, "a later loss of possession does not call back a completed advantage");

  const event = { id: "advantage-feed", minute: 18, type: "advantage" as const, clubId: "home", sourceEventId: "foul-feed", description: "Advantage played." };
  assert.ok(getLiveWireEntries({ minute: 18, events: [event] }, "home", "away").some((entry) => entry.event.id === event.id), "the live score wire surfaces advantage decisions");
});

test("a live match links a played advantage to its foul and keeps the attacking side in the sequence", () => {
  const career = createCareer("Advantage sequence check", "ASH118");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 8_081_247);
  for (let passage = 0; passage < 6; passage += 1) {
    live = advanceManagedMatch(live);
    if (live.activeMatch?.events.some((event) => event.type === "advantage")) break;
  }

  const advantage = live.activeMatch?.events.find((event) => event.type === "advantage");
  assert.ok(advantage, "the seeded match exercises the advantage path");
  const foul = live.activeMatch?.events.find((event) => event.id === advantage.sourceEventId);
  assert.equal(foul?.type, "foul");
  assert.equal(foul?.advantagePlayed, true);
  const actions = (live.activeMatch?.playHistory ?? []).flatMap((passage) => passage.actions);
  const advantageContinuation = actions.find((action) => action.sourceEventId === foul?.id);
  assert.ok(advantageContinuation, "the attacking sequence or fallback restart links back to the foul");
  assert.equal(advantageContinuation.clubId, advantage.clubId);
  const returnedFreeKick = actions.find((action) => action.id.includes("advantage-return") && action.sourceEventId === foul?.id);
  if (returnedFreeKick) {
    assert.equal(returnedFreeKick.type, "free-kick");
    assert.equal(returnedFreeKick.x, foul?.x);
    assert.equal(returnedFreeKick.clubId, advantage.clubId);
  }
  assert.ok(actions.some((action) => action.clubId === advantage.clubId && action.minute >= advantage.minute), "the attack carries on after the referee plays advantage");
});

test("penalty-area fouls become a taker-led kick with linked goal, save or miss outcomes", () => {
  assert.equal(isMatchPenaltyAreaContact(84, 32, 1), true, "the area boundary is inside the box when attacking right");
  assert.equal(isMatchPenaltyAreaContact(83.9, 32, 1), false, "a foul just outside the box remains a free kick");
  assert.equal(isMatchPenaltyAreaContact(16, 51, -1), true, "penalty-area checks mirror when attacking left");
  assert.equal(isMatchPenaltyAreaContact(16, 12.9, -1), false, "a foul outside the area width remains a free kick");

  const career = createCareer("Penalty resolution check", "ASH118");
  const fixture = career.fixtures.find((item) => item.round === career.round && [item.homeClubId, item.awayClubId].includes(career.clubId))!;
  const defendingClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const taker = career.players.find((player) => player.clubId === career.clubId && player.position !== "GK")!;
  const goalkeeper = career.players.find((player) => player.clubId === defendingClubId && player.position === "GK")!;
  const foul: MatchEvent = {
    id: "penalty-cause-foul",
    minute: 37,
    type: "foul",
    clubId: defendingClubId,
    playerId: "defender-1",
    playerName: "Defender",
    x: 90,
    y: 50,
    description: "A foul inside the penalty area.",
  };
  const lowTaker = structuredClone(taker);
  const highTaker = structuredClone(taker);
  lowTaker.attributes!.finishing = 35;
  lowTaker.attributes!.composure = 35;
  highTaker.attributes!.finishing = 95;
  highTaker.attributes!.composure = 95;
  const strongKeeper = structuredClone(goalkeeper);
  strongKeeper.attributes!.reactions = 95;
  strongKeeper.attributes!.positioning = 95;
  strongKeeper.attributes!.handling = 95;
  assert.ok(getMatchPenaltyExpectedGoals(highTaker, goalkeeper) > getMatchPenaltyExpectedGoals(lowTaker, goalkeeper), "a composed finisher gets a better penalty chance");
  assert.ok(getMatchPenaltyExpectedGoals(highTaker, strongKeeper) < getMatchPenaltyExpectedGoals(highTaker, goalkeeper), "a stronger goalkeeper reduces the penalty chance");
  assert.equal(resolveMatchPenaltyOutcome(highTaker, goalkeeper, 0), "goal");
  assert.equal(resolveMatchPenaltyOutcome(highTaker, goalkeeper, 0.99), "missed");

  const seenOutcomes = new Set<string>();
  for (let seed = 1; seed <= 80; seed += 1) {
    const resolution = buildMatchPenaltyKick({
      seed,
      fixtureId: fixture.id,
      clubId: career.clubId,
      defendingClubId,
      taker: highTaker,
      goalkeeper,
      minute: foul.minute,
      attackDirection: 1,
      foul,
    });
    const { action, shotEvent, goalEvent, saveEvent } = resolution;
    seenOutcomes.add(action.shotOutcome ?? "");
    assert.equal(action.isPenalty, true, "the kick is identifiable in the saved replay");
    assert.equal(action.playerId, highTaker.id, "the configured taker controls the attempt");
    assert.equal(action.sourceEventId, foul.id, "the action links back to the in-box foul");
    assert.equal(shotEvent.sourceEventId, foul.id, "the match feed retains the foul that awarded the kick");
    assert.equal(shotEvent.sourceActionId, action.id, "the attempt event links to its on-pitch animation");
    if (goalEvent) {
      assert.equal(goalEvent.playerId, highTaker.id, "the penalty taker is credited with their own goal");
      assert.equal(goalEvent.shotActionId, action.id, "the goal is caused by this penalty action");
      assert.equal(goalEvent.sourceEventId, foul.id, "the goal retains the foul cause");
    }
    if (saveEvent) {
      assert.equal(saveEvent.playerId, goalkeeper.id, "a saved penalty credits the correct goalkeeper");
      assert.equal(saveEvent.sourceActionId, action.id, "the save is caused by the penalty attempt");
    }
  }
  assert.deepEqual([...seenOutcomes].sort(), ["goal", "missed", "saved"], "seeded penalties can score, be saved or miss the goal");
  const broadcastPenalty = buildMatchPenaltyKick({
    seed: 1,
    fixtureId: fixture.id,
    clubId: career.clubId,
    defendingClubId,
    taker: highTaker,
    goalkeeper,
    minute: foul.minute,
    attackDirection: 1,
    foul,
  });
  const penaltyWire = getLiveWireEntries({
    minute: foul.minute,
    events: [broadcastPenalty.shotEvent, ...(broadcastPenalty.goalEvent ? [broadcastPenalty.goalEvent] : [])],
  }, fixture.homeClubId, fixture.awayClubId);
  const wirePenalty = penaltyWire.find(({ event }) => event.isPenalty);
  assert.ok(wirePenalty, "the live score wire includes a distinct penalty update");
  assert.equal(wirePenalty.homeGoals + wirePenalty.awayGoals, broadcastPenalty.goalEvent ? 1 : 0, "the penalty update carries the resulting score");
});

test("broadcast formation points identify the role each player should occupy", () => {
  const home433 = getMatchFormationPoints("4-3-3", true).map((point) => point.slotRole);
  const away433 = getMatchFormationPoints("4-3-3", false).map((point) => point.slotRole);
  const home4231 = getMatchFormationPoints("4-2-3-1", true).map((point) => point.slotRole);

  assert.deepEqual(home433, ["GK", "DL", "DC", "DC", "DR", "CM", "CDM", "CM", "LW", "ST", "RW"],
    "the broadcast marks full-backs, centre-backs, the holding midfielder, wide forwards and striker separately");
  assert.deepEqual(away433, ["GK", "DR", "DC", "DC", "DL", "CM", "CDM", "CM", "RW", "ST", "LW"],
    "wide roles mirror correctly when the team attacks the opposite goal");
  assert.deepEqual(home4231.slice(5), ["CDM", "CM", "LW", "CAM", "RW", "ST"],
    "a double pivot and advanced three receive distinct positional responsibilities");
});

test("the defensive line tracks the ball in both directions and stays level", () => {
  for (const attacksRight of [true, false]) {
    const ballNearOwnGoal = attacksRight ? 18 : 82;
    const ballInOppositionHalf = attacksRight ? 82 : 18;
    const deepBlock = getMatchFormationPoints("4-3-3", attacksRight, {
      phase: "Out of possession",
      ballX: ballNearOwnGoal,
    }).slice(1, 5).map((point) => point.x);
    const advancedBlock = getMatchFormationPoints("4-3-3", attacksRight, {
      phase: "Out of possession",
      ballX: ballInOppositionHalf,
    }).slice(1, 5).map((point) => point.x);

    assert.equal(new Set(deepBlock).size, 1, "the four defenders drop together instead of splitting the back line");
    assert.equal(new Set(advancedBlock).size, 1, "the four defenders step up together instead of splitting the back line");
    assert.ok(attacksRight ? advancedBlock[0] > deepBlock[0] : advancedBlock[0] < deepBlock[0], "the defensive line follows the ball toward the opponent's goal in either direction");
  }
});

test("pressing plans change the chance of winning a live pass", () => {
  const chance = (
    offBall: TacticalPhasePlan["offBall"],
    transition: TacticalPhasePlan["transition"] = "Regroup",
    nearestDefenderDistance = 6,
    pressingIntensity = 80,
    centrality = 0.5,
    isGoalKickLike = false,
    nearbyDefenderCount = 1,
  ) => getTacticalPressInterceptionChance({
    plan: { onBall: "Patient build-up", transition, offBall },
    pressingIntensity,
    defensiveLine: 50,
    defensiveCompactness: 55,
    nearestDefenderDistance,
    pressingQuality: 65,
    centrality,
    isGoalKickLike,
    nearbyDefenderCount,
  });

  assert.ok(chance("High press") > chance("Mid block"), "a high press attempts more lane interceptions than a mid block");
  assert.ok(chance("Mid block") > chance("Low block"), "a low block protects space instead of hunting every pass");
  assert.ok(chance("Press on goal kicks", "Regroup", 6, 80, 0.5, true) > chance("Press on goal kicks", "Regroup", 6, 80, 0.5, false), "the goal-kick press focuses its pressure on the goalkeeper's first pass");
  assert.ok(chance("Mid block", "Counter-press") > chance("Mid block", "Regroup"), "counter-press increases the immediate pressure attempt");
  assert.ok(chance("High press", "Regroup", 6, 95) > chance("High press", "Regroup", 6, 35), "higher pressing intensity increases the chance of a turnover");
  assert.ok(chance("High press", "Regroup", 5) > chance("High press", "Regroup", 22), "nearby defenders are more likely to affect the pass");
  assert.ok(chance("High press", "Regroup", 8, 80, 0.5, false, 3) > chance("High press", "Regroup", 8, 80, 0.5, false, 1), "supporting players closing the passing lane strengthen a coordinated press");
  assert.ok(chance("High press", "Regroup", 8, 80, 0.5, false, 20) <= 0.38, "collective pressure remains a difficult attempt rather than a guaranteed turnover");
  assert.ok(chance("High press", "Regroup", 8, 80, 0.5, false, 3) > chance("Low block", "Counter-attack", 8, 80, 0.5, false, 3), "a low-block counter team is less likely to crowd the same passing lane");
  assert.ok(chance("Force play wide", "Regroup", 6, 80, 0.95) > chance("Force play wide", "Regroup", 6, 80, 0.05), "forcing wide makes central passing lanes harder to use");
  assert.ok(chance("Protect the centre", "Regroup", 6, 80, 0.95) > chance("Protect the centre", "Regroup", 6, 80, 0.05), "protecting the centre directs pressure toward central lanes");
});

test("carry challenges reflect the block, pressing intent and both players' quality", () => {
  const chance = (offBall: TacticalPhasePlan["offBall"], tacklingQuality = 60, carrierControl = 60, distance = 8, nearbyDefenders = 1) => getTacticalCarryTackleChance({
    plan: { onBall: "Patient build-up", transition: "Regroup", offBall },
    pressingIntensity: 70,
    nearestDefenderDistance: distance,
    tacklingQuality,
    carrierControl,
    nearbyDefenderCount: nearbyDefenders,
  });
  assert.ok(chance("High press") > chance("Mid block"), "a high press challenges carriers more often than a mid block");
  assert.ok(chance("Mid block") > chance("Low block"), "a low block remains selective rather than chasing every dribble");
  assert.ok(chance("High press", 85) > chance("High press", 35), "better tackling and defensive quality improve the challenge");
  assert.ok(chance("High press", 60, 35) > chance("High press", 60, 85), "a strong dribbler is harder to dispossess");
  assert.ok(chance("High press", 60, 60, 5) > chance("High press", 60, 60, 19), "a defender closer to the carrier is more likely to win the ball");
  assert.ok(chance("High press", 60, 60, 8, 3) > chance("High press", 60, 60, 8, 1), "nearby cover makes a challenge more likely");
  assert.ok(chance("High press", 99, 1, 0, 12) <= 0.38, "even an extreme mismatch cannot exceed the tackle chance cap");
});

test("a successful carry challenge creates a deterministic tackle and continuous counter-carry", () => {
  const settings = {
    fixtureId: "fixture-tackle-regression",
    attackingClubId: "club-attacking",
    defendingClubId: "club-defending",
    from: 15,
    step: 2,
    minute: 23,
    direction: 1,
    carrier: { id: "player-carrier", name: "A. Carrier" },
    challenger: { id: "player-challenger", name: "B. Defender" },
    sourceX: 42,
    sourceY: 28,
    targetX: 62,
    targetY: 42,
    contactX: 56,
    contactY: 38,
    plan: { onBall: "Patient build-up", transition: "Counter-press", offBall: "High press" } as const,
    pressingIntensity: 95,
    nearestDefenderDistance: 3,
    tacklingQuality: 88,
    carrierControl: 38,
    nearbyDefenderCount: 3,
  };
  const seed = Array.from({ length: 500 }, (_, index) => index + 1)
    .find((candidate) => resolveCarryChallenge({ ...settings, seed: candidate }) !== null);
  assert.ok(seed, "a close, well-supported high press can win a tackle in the deterministic match engine");
  const challenge = resolveCarryChallenge({ ...settings, seed })!;
  const repeated = resolveCarryChallenge({ ...settings, seed });
  assert.deepEqual(repeated, challenge, "the same match state always reproduces the same challenge without consuming later match randomness");
  assert.equal(challenge.challengedCarry.playerId, settings.carrier.id);
  assert.equal(challenge.challengedCarry.targetPlayerId, settings.challenger.id);
  assert.equal(challenge.counterCarry.playerId, settings.challenger.id);
  assert.equal(challenge.counterCarry.clubId, settings.defendingClubId);
  assert.equal(challenge.counterCarry.x, challenge.challengedCarry.targetX, "the tackler wins the ball exactly where the challenged carry ends");
  assert.equal(challenge.counterCarry.y, challenge.challengedCarry.targetY, "the counter-carry begins in the same lane as the tackle contact");
  assert.ok(challenge.counterCarry.targetX < challenge.counterCarry.x, "the new carrier breaks into space toward the opponent's goal");
  assert.equal(resolveCarryChallenge({ ...settings, seed, nearestDefenderDistance: 31 }), null, "a distant defender does not teleport into a tackle");
});

test("a generated high-press match can win a carry and transition with the ball", () => {
  const career = createCareer("Generated tackle probe", "EMT");
  const fixture = career.fixtures.find((item) => item.round === career.round && [item.homeClubId, item.awayClubId].includes(career.clubId))!;
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const opponent = career.clubs.find((club) => club.id === opponentId)!;
  opponent.dna!.tacticalIdentity = "High press";
  opponent.dna!.styleAdaptation = { Possession: 0, "High press": 100, "Counter attack": 0 };
  opponent.staff!.find((staff) => staff.role === "First-Team Manager")!.ability = 95;
  opponent.aiTactics!.style = "High press";
  opponent.aiTactics!.formation = "4-2-3-1";
  opponent.aiTactics!.tacticalPhasePlan = { onBall: "Quick combinations", transition: "Counter-press", offBall: "High press" };
  opponent.aiTactics!.pressingIntensity = 100;
  opponent.aiTactics!.defensiveLine = 82;
  opponent.aiTactics!.defensiveCompactness = 55;
  career.style = "Possession";
  career.tacticalPhasePlan = { onBall: "Overload the flanks", transition: "Counter-attack", offBall: "Mid block" };
  career.individualInstructions = Object.fromEntries(career.players
    .filter((player) => player.clubId === career.clubId && player.position !== "GK")
    .map((player) => [player.id, { instruction: "Stay wider" as const, familiarity: 100 }]));

  const readyCareer = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 2);
  assert.ok(readyCareer.activeMatch);
  let live: Career | undefined;
  for (let seed = 2; seed < 42 && !live; seed += 1) {
    const attempt = structuredClone(readyCareer);
    attempt.activeMatch!.seed = seed;
    const candidate = advanceManagedMatch(attempt);
    const candidateActions = candidate.activeMatch?.playSequence ?? [];
    const hasChallenge = candidateActions.some((action) => action.description.includes("drives into a challenge"));
    const restart = candidateActions.find((action) => action.type === "free-kick" && action.id.includes("-restart-"));
    const hasContactAtRestart = Boolean(restart && candidate.activeMatch?.events.some((event) => event.type === "foul"
      && event.clubId !== restart.clubId
      && event.x === restart.x
      && Math.abs((event.y ?? 50) * 64 / 100 - restart.y) <= 1));
    if (hasChallenge && hasContactAtRestart) live = candidate;
  }
  assert.ok(live, "a bounded set of seeded high-press passages includes a clean tackle and a foul-awarded restart");
  const actions = live.activeMatch?.playSequence ?? [];
  const tackleIndex = actions.findIndex((action) => action.description.includes("drives into a challenge"));
  assert.ok(tackleIndex >= 0, "the seeded, wide-carrying attack encounters the opponent's high press");
  const challengedCarry = actions[tackleIndex];
  const counterCarry = actions[tackleIndex + 1];
  assert.ok(counterCarry, "the successful tackle is followed by the new carrier's transition");
  assert.equal(challengedCarry.clubId, career.clubId);
  assert.equal(challengedCarry.targetPlayerId, counterCarry.playerId, "the named tackler wins possession");
  assert.equal(counterCarry.clubId, opponentId);
  assert.equal(counterCarry.minute, challengedCarry.minute);
  assert.equal(counterCarry.x, challengedCarry.targetX, "the defender controls the ball at the tackle contact point");
  assert.equal(counterCarry.y, challengedCarry.targetY, "the turnover keeps the same pitch lane");
  assert.ok(counterCarry.targetX !== counterCarry.x || counterCarry.targetY !== counterCarry.y, "the defender carries away instead of the ball remaining loose");
  const restart = actions.find((action) => action.type === "free-kick" && action.id.includes("-restart-"));
  assert.ok(restart, "the generated passage includes its awarded free-kick restart");
  assert.ok(live.activeMatch?.events.some((event) => event.type === "foul"
    && event.clubId !== restart.clubId
    && event.x === restart.x
    && Math.abs((event.y ?? 50) * 64 / 100 - restart.y) <= 1), "the free kick is placed at the recorded foul contact, not at a separate invented location");
  const restartEvent = live.activeMatch?.events.find((event) => event.id === restart.id);
  const awardedFoul = live.activeMatch?.events.find((event) => event.type === "foul"
    && event.clubId !== restart.clubId
    && event.x === restart.x
    && Math.abs((event.y ?? 50) * 64 / 100 - restart.y) <= 1);
  assert.equal(restartEvent?.sourceEventId, awardedFoul?.id, "the awarded free kick links to the foul that caused it");
  const cardsInPassage = live.activeMatch?.events.filter((event) => event.type === "yellow-card" || event.type === "red-card") ?? [];
  for (const card of cardsInPassage) {
    const cause = live.activeMatch?.events.find((event) => event.id === card.sourceEventId);
    assert.ok(cause?.type === "foul" && cause.playerId === card.playerId && cause.minute === card.minute, "every generated card links to its specific foul incident");
  }
});

test("a deflected live shot creates the linked corner counted in match statistics", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 8);
  live = advanceManagedMatch(live);

  const actions = live.activeMatch?.playSequence ?? [];
  const shot = actions.find((action) => action.type === "shot" && action.shotOutcome === "deflected");
  assert.ok(shot, "the fixed opening passage contains a goalkeeper deflection");
  const corner = actions.find((action) => action.type === "corner");
  assert.ok(corner, "the deflection is followed by a corner delivery");
  assert.equal(corner.sourceActionId, shot.id, "the saved corner action identifies the shot that caused it");
  assert.ok(actions.indexOf(corner) > actions.indexOf(shot), "the corner is shown after the shot");
  assert.equal(corner.x, shot.targetX, "the corner begins at the shot's goal-line endpoint");
  assert.equal(corner.y, shot.targetY, "the corner begins at the same point where the deflection went out");

  const cornerEvent = live.activeMatch?.events.find((event) => event.id === corner.id);
  assert.equal(cornerEvent?.type, "corner");
  assert.equal(cornerEvent?.sourceActionId, shot.id, "the saved match event retains the deflection link");
  const fixture = live.activeMatch ? getCareerFixture(live, live.activeMatch.fixtureId) : undefined;
  const statSide = corner.clubId === fixture?.homeClubId ? "home" : "away";
  assert.equal(live.activeMatch?.stats[statSide].corners, 1, "the match statistic counts the corner shown in the live sequence");
  assert.ok(live.activeMatch?.playHistory?.[0]?.actions.some((action) => action.id === corner.id), "the linked restart is included in the saved replay segment");
});

test("a missed live shot starts a linked goal kick and the next possession uses its receiver", () => {
  const career = createCareer("Goal kick flow", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 8);
  let goalKick: LiveMatchAction | undefined;
  for (let passage = 0; passage < 8 && !goalKick; passage += 1) {
    live = advanceManagedMatch(live);
    goalKick = live.activeMatch?.playHistory?.flatMap((segment) => segment.actions).find((action) => action.type === "goal-kick");
  }

  assert.ok(goalKick, "a seeded missed shot awards a goal kick in the observed match passages");
  const segment = live.activeMatch?.playHistory?.find((item) => item.actions.some((action) => action.id === goalKick.id));
  const actions = segment?.actions ?? [];
  const shot = actions.find((action) => action.id === goalKick.sourceActionId);
  const fixture = live.activeMatch ? getCareerFixture(live, live.activeMatch.fixtureId) : undefined;
  assert.equal(shot?.type, "shot");
  assert.equal(shot?.shotOutcome, "missed", "the goalkeeper restart follows a wide miss rather than a save or deflection");
  const shotAttacksRight = Boolean(fixture && ((shot?.clubId === fixture.homeClubId) !== ((segment?.from ?? 0) >= 45)));
  assert.equal(shot?.targetX, shotAttacksRight ? 100 : 0, "the missed effort reaches the goal line at the end being attacked");
  assert.notEqual(goalKick.clubId, shot?.clubId, "the defending side receives the goal kick");
  assert.equal(live.players.find((player) => player.id === goalKick.playerId)?.position, "GK", "the restart is taken by the defending goalkeeper");
  assert.equal(goalKick.targetPlayerId !== undefined, true, "the goal kick names a receiving teammate");
  assert.equal(live.activeMatch?.events.find((event) => event.id === goalKick.id)?.sourceActionId, shot?.id, "the saved stoppage links to the missed shot");

  const restartIndex = actions.findIndex((action) => action.id === goalKick.id);
  const receiverAction = actions.slice(restartIndex + 1).find((action) => action.clubId === goalKick.clubId);
  assert.equal(receiverAction?.playerId, goalKick.targetPlayerId, "the next passage starts with the nominated goal-kick receiver");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(live)) as Career);
  assert.ok(restored.activeMatch?.playHistory?.some((item) => item.actions.some((action) => action.id === goalKick!.id)), "the restart survives save normalization");
});

test("a failed wide pass produces a defending throw-in at the crossing point", () => {
  const pass: LiveMatchAction = {
    id: "fixture-home-action-12-4",
    minute: 27,
    clubId: "home",
    type: "pass",
    playerId: "home-winger",
    playerName: "Home Winger",
    targetPlayerId: "home-forward",
    targetPlayerName: "Home Forward",
    x: 63,
    y: 17,
    targetX: 72,
    targetY: 12,
    description: "Home Winger passes forward to Home Forward.",
  };
  const { failedPass, restart, event } = buildWidePassThrowIn({
    pass,
    touchlineY: 0,
    defendingClubId: "away",
    defendingClubName: "Away Club",
    throwerId: "away-fullback",
    throwerName: "Away Fullback",
    receiverId: "away-winger",
    receiverName: "Away Winger",
    direction: 1,
  });

  assert.equal(failedPass.targetPlayerId, undefined, "the intended receiver is not credited with controlling a ball that left play");
  assert.equal(failedPass.targetY, 0, "the failed pass ends on the touchline");
  assert.match(failedPass.description, /runs out of play/);
  assert.equal(restart.type, "throw-in");
  assert.equal(restart.clubId, "away", "the opponents take possession from the throw-in");
  assert.equal(restart.x, failedPass.targetX, "the throw-in is awarded where the pass crossed the line");
  assert.equal(restart.y, failedPass.targetY, "the throw-in uses the same touchline as the pass");
  assert.equal(restart.targetY, 6, "the throw-in target is placed inside the pitch");
  assert.equal(event.id, restart.id, "the stoppage is written to the match event timeline");
  assert.equal(event.type, "throw-in");
  assert.equal(event.sourceActionId, failedPass.id, "the throw-in links to the pass that crossed the touchline");
});

test("a forward run beyond the defensive line creates an offside stoppage and indirect free kick", () => {
  const career = createCareer("Offside run check", "ASH118");
  career.style = "Counter attack";
  career.individualInstructions = {
    ...career.individualInstructions,
    ...Object.fromEntries(career.players
      .filter((player) => player.clubId === career.clubId && player.position === "FWD")
      .map((player) => [player.id, { instruction: "Run in behind" as const, familiarity: 100 }])),
  };
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 8_081_246);
  for (let passage = 0; passage < 6; passage += 1) {
    live = advanceManagedMatch(live);
    if (live.activeMatch?.events.some((event) => event.type === "offside")) break;
  }

  const fixture = live.activeMatch ? getCareerFixture(live, live.activeMatch.fixtureId) : undefined;
  const offside = live.activeMatch?.events.find((event) => event.type === "offside");
  assert.ok(offside, "the match engine flags a forward who runs past the second-last opponent");
  const actions = (live.activeMatch?.playHistory ?? []).flatMap((passage) => passage.actions);
  const offsidePass = actions.find((action) => action.type === "pass" && action.id.includes("-offside-pass-"));
  assert.ok(offsidePass, "the broadcast shows the pass that triggered the flag");
  assert.equal(offside?.sourceActionId, offsidePass.id, "the offside decision links to the pass that triggered the flag");
  const restart = actions.find((action) => action.type === "free-kick" && action.id.includes("-offside-free-kick-") && action.clubId !== offside.clubId);
  assert.ok(restart, "the defending side restarts with an indirect free kick");
  assert.equal(live.activeMatch?.events.find((event) => event.id === restart.id)?.sourceEventId, offside?.id, "the indirect free kick links to the offside decision");
  assert.ok(fixture, "the offside is recorded against the active fixture");
});

test("the managed live match starts each half with the correct team", () => {
  const career = createCareer("Kick-off law check", "ASH118");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 8_081_245);
  const fixture = career.fixtures.find((item) => item.id === live.activeMatch?.fixtureId)!;
  assert.ok(live.activeMatch?.playSequence?.some((action) => action.type === "kickoff" && action.clubId === fixture.homeClubId), "the home team takes the opening kick-off");
  live = advanceManagedMatch(advanceManagedMatch(advanceManagedMatch(live)));
  assert.equal(live.activeMatch?.minute, 45);
  live = advanceManagedMatch(live);
  assert.ok(live.activeMatch?.playSequence?.some((action) => action.type === "kickoff" && action.minute === 45 && action.clubId === fixture.awayClubId), "the away team takes the second-half kick-off");
});

test("defensive compactness and width produce measurable team-shape changes", () => {
  const compact = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveCompactness: 92, defensiveLine: 50 });
  const stretched = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveCompactness: 8, defensiveLine: 50 });
  assert.ok(compact.blockWidthMeters < stretched.blockWidthMeters, "a compact block visibly closes its width");
  assert.ok(compact.averageLineGapMeters < stretched.averageLineGapMeters, "a compact block reduces the measured gaps between lines");
  assert.ok(compact.defenceMidfieldGapMeters > 0 && compact.midfieldForwardGapMeters > 0, "the analyst separates both line gaps in metres");
  assert.ok(compact.pressingLineHeightMeters > 0, "the front line is measured from its own goal");

  const organised = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveCompactness: 55, tacticalFamiliarity: 94, teamFatigue: 4 });
  const disjoint = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveCompactness: 55, tacticalFamiliarity: 28, teamFatigue: 72 });
  assert.ok(disjoint.averageLineGapMeters > organised.averageLineGapMeters, "poor familiarity and fatigue open gaps between the lines");
  assert.ok(disjoint.blockWidthMeters > organised.blockWidthMeters, "a tired, unfamiliar side loses coordinated lateral compactness");

  const highPressLine = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveLine: 88, pressingIntensity: 88, tacticalFamiliarity: 90 });
  const lowPressLine = getMatchShapeMetrics("4-3-3", true, { phase: "Out of possession", defensiveLine: 28, pressingIntensity: 28, tacticalFamiliarity: 90 });
  assert.ok(highPressLine.pressingLineHeightMeters > lowPressLine.pressingLineHeightMeters, "a higher defensive line and press move the first line up the pitch");

  const narrowAttack = getMatchShapeMetrics("4-3-3", true, { phase: "In possession", attackingWidth: 12 });
  const wideAttack = getMatchShapeMetrics("4-3-3", true, { phase: "In possession", attackingWidth: 88 });
  assert.ok(wideAttack.blockWidthMeters > narrowAttack.blockWidthMeters, "attacking width stretches the shape with the ball");

  const homePoints = getMatchFormationPoints("4-3-3", true, { phase: "Out of possession", defensiveCompactness: 70 });
  const awayPoints = getMatchFormationPoints("4-3-3", false, { phase: "Out of possession", defensiveCompactness: 70 });
  assert.deepEqual(awayPoints.map((point) => point.x), homePoints.map((point) => 100 - point.x), "the away shape mirrors the home shape along the pitch");

  const broadcastShape = getMatchFormationPoints("4-3-3", true, { phase: "In possession" });
  assert.ok(broadcastShape[1].x < 30, "the back line stays in its own half");
  assert.ok(broadcastShape[5].x > 45 && broadcastShape[5].x < 60, "the midfield line occupies the centre third");
  assert.ok(broadcastShape[8].x > 70, "the front line occupies the attacking third while remaining onside of a standard back four");
  assert.equal(new Set(broadcastShape.slice(1, 5).map((point) => point.x)).size, 1, "all four defenders, including both full-backs, hold the same line");

  const career = createCareer("Morgan Lee", "EMT");
  const originalStyle = career.style;
  const originalPress = career.pressingIntensity;
  const originalTempo = career.passingTempo;
  const originalReadiness = career.players.filter((player) => player.clubId === career.clubId).map((player) => ({ id: player.id, condition: player.condition, stamina: player.attributes?.stamina }));
  career.style = "High press";
  career.pressingIntensity = 90;
  career.passingTempo = 80;
  for (const player of career.players.filter((item) => item.clubId === career.clubId)) {
    player.condition = 100;
    player.attributes = { ...player.attributes!, stamina: 20 };
  }
  const kickoffReadiness = getMatchShapeReadiness(career, career.clubId, 0);
  const lateReadiness = getMatchShapeReadiness(career, career.clubId, 90);
  assert.equal(kickoffReadiness.teamFatigue, 0);
  assert.ok(lateReadiness.teamFatigue > kickoffReadiness.teamFatigue, "high-intensity match minutes and low stamina increase shape fatigue");
  for (const snapshot of originalReadiness) {
    const player = career.players.find((item) => item.id === snapshot.id)!;
    player.condition = snapshot.condition;
    player.attributes = { ...player.attributes!, stamina: snapshot.stamina ?? 55 };
  }
  career.style = originalStyle;
  career.pressingIntensity = originalPress;
  career.passingTempo = originalTempo;
  career.tacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Protect the centre" };
  const compactPlan = { ...career, defensiveCompactness: 82 };
  const loosePlan = { ...career, defensiveCompactness: 8 };
  assert.ok(getClubMatchStrength(compactPlan, career.clubId) > getClubMatchStrength(loosePlan, career.clubId), "compactness should fit the selected defensive plan");

  const sequenceAgainst = (defensiveCompactness: number) => {
    const candidate = structuredClone(career);
    const fixture = candidate.fixtures.find((item) => item.round === candidate.round && [item.homeClubId, item.awayClubId].includes(candidate.clubId))!;
    const opponentId = fixture.homeClubId === candidate.clubId ? fixture.awayClubId : fixture.homeClubId;
    const opponent = candidate.clubs.find((club) => club.id === opponentId)!;
    opponent.aiTactics!.defensiveCompactness = defensiveCompactness;
    return advanceManagedMatch(startManagedMatch(candidate, { substitutions: [], secondHalfDirective: "Balanced" }, 773_402));
  };
  const highBlock = sequenceAgainst(92).activeMatch?.playSequence ?? [];
  const lowBlock = sequenceAgainst(8).activeMatch?.playSequence ?? [];
  const lateralDistance = (actions: LiveMatchAction[]) => {
    const userAdvances = actions.filter((action) => action.clubId === career.clubId && action.type !== "shot");
    return userAdvances.reduce((sum, action) => sum + Math.abs(action.targetY - 32), 0) / Math.max(1, userAdvances.length);
  };
  assert.ok(lateralDistance(highBlock) > lateralDistance(lowBlock), "a compact opposing block pushes simulated attacking moves farther from the central lane");

  const oldSave = structuredClone(career);
  Reflect.deleteProperty(oldSave, "defensiveCompactness");
  const restored = normalizeCareer(oldSave);
  assert.equal(restored.defensiveCompactness, 55, "older careers receive a balanced compactness default");
  assert.equal(restored.schemaVersion, 56, "older careers migrate to the current save schema");
});

test("live pass selection follows patient, direct, switch-play, flank and secure-possession instructions", () => {
  const source = { x: 48, y: 12 };
  const options = [
    { id: "safe-mid", position: "MID" as const, role: "Playmaker", x: 55, y: 16, instruction: "Come short", passing: 76, vision: 74, pace: 58 },
    { id: "runner", position: "FWD" as const, role: "Pressing forward", x: 77, y: 15, instruction: "Run in behind", passing: 60, vision: 58, pace: 88 },
    { id: "weakside-wing", position: "FWD" as const, role: "Wide winger", x: 61, y: 54, instruction: "Stay wider", passing: 64, vision: 63, pace: 82 },
    { id: "near-wing", position: "MID" as const, role: "Wide midfielder", x: 60, y: 17, instruction: "Stay wider", passing: 65, vision: 61, pace: 72 },
    { id: "between-lines", position: "MID" as const, role: "Playmaker", x: 66, y: 31, instruction: "Take more risks", passing: 86, vision: 88, pace: 64 },
  ];
  const ranked = (onBall: TacticalPhasePlan["onBall"], transition: TacticalPhasePlan["transition"] = "Regroup", focusLane = 32) =>
    rankLivePassCandidates(source, options, { onBall, transition, offBall: "Mid block" }, 1, focusLane, transition !== "Regroup").map((candidate) => candidate.id);

  assert.equal(ranked("Patient build-up")[0], "safe-mid", "patient play finds a nearby support option");
  assert.equal(ranked("Direct play")[0], "runner", "direct play finds the forward run beyond midfield");
  assert.equal(ranked("Switch play early")[0], "weakside-wing", "early switches seek the far-side outlet");
  assert.equal(ranked("Overload the flanks", "Regroup", 54)[0], "weakside-wing", "flank overloads seek the manager's chosen wide lane");
  assert.equal(ranked("Patient build-up", "Secure possession")[0], "safe-mid", "secure possession prioritizes a short, controlled option");
  assert.equal(ranked("Quick combinations")[0], "safe-mid", "quick combinations prefer close links");
  assert.equal(ranked("Play through the press")[0], "between-lines", "playing through pressure targets a progressive central receiver");
  assert.equal(ranked("Patient build-up", "Counter-attack")[0], "runner", "a counter attack sends the ball toward a forward runner");
});

test("live possession length follows the manager's build-up, transition and tempo instructions", () => {
  const draw = () => 0;
  const plan = (onBall: TacticalPhasePlan["onBall"], transition: TacticalPhasePlan["transition"] = "Regroup"): TacticalPhasePlan => ({
    onBall,
    transition,
    offBall: "Mid block",
  });
  const patient = getTacticalPossessionActionCount(draw, false, plan("Patient build-up"), 50);
  const directCounter = getTacticalPossessionActionCount(draw, false, plan("Direct play", "Counter-attack"), 50);
  const highTempo = getTacticalPossessionActionCount(draw, true, plan("Quick combinations"), 85);
  const lowTempo = getTacticalPossessionActionCount(draw, true, plan("Quick combinations"), 20);

  assert.ok(patient > directCounter, "patient circulation attempts more touches than a direct counter");
  assert.ok(highTempo > lowTempo, "higher tempo moves through more live actions inside the same match passage");
  assert.ok(directCounter >= 2 && highTempo <= 5, "tactical changes preserve a readable sequence length");
});

test("pass execution reflects technique, distance, pressure and fatigue", () => {
  const baseline = { distance: 15, pressureDistance: 20, passing: 65, technique: 65, composure: 65, condition: 100, risky: false };
  const chance = getLivePassExecutionErrorChance(baseline);
  assert.ok(chance > getLivePassExecutionErrorChance({ ...baseline, passing: 90, technique: 90, composure: 90 }));
  assert.ok(chance < getLivePassExecutionErrorChance({ ...baseline, distance: 40 }));
  assert.ok(chance < getLivePassExecutionErrorChance({ ...baseline, pressureDistance: 2 }));
  assert.ok(chance < getLivePassExecutionErrorChance({ ...baseline, condition: 45 }));
  assert.ok(chance < getLivePassExecutionErrorChance({ ...baseline, risky: true }));
  assert.ok(getLivePassExecutionErrorChance({ ...baseline, distance: 200, condition: 0, risky: true, pressureDistance: 0 }) <= .32);
});

test("live pass selection checks receiver pressure and passing-lane space", () => {
  const source = { x: 48, y: 32 };
  const markedOutlet = {
    id: "marked-outlet", position: "MID" as const, x: 58, y: 32,
    receiverPressureDistance: 2, lanePressureDistance: 1,
  };
  const openOutlet = {
    id: "open-outlet", position: "MID" as const, x: 58, y: 32,
    receiverPressureDistance: 16, lanePressureDistance: 12,
  };
  const plans: TacticalPhasePlan[] = [
    { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" },
    { onBall: "Play through the press", transition: "Release quickly", offBall: "High press" },
  ];

  for (const plan of plans) {
    const selected = rankLivePassCandidates(source, [markedOutlet, openOutlet], plan, 1, 32, true)[0];
    assert.equal(selected?.id, "open-outlet", `${plan.onBall} finds the teammate with a clearer reception and passing lane`);
  }
});

test("live tactical changes are saved to the match record and direct attacking play into the chosen lane", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const opening = startManagedMatch(career, plan, 351702);
  assert.equal(opening.activeMatch?.plan.attackingFocus, "Middle", "older or default plans begin with a central attacking focus");
  const right = applyLiveMatchTactics(opening, { attackingFocus: "Right", style: "High press", mentality: "Attacking", pressingIntensity: 124, defensiveLine: 72, passingTempo: 65, attackingWidth: 80, defensiveCompactness: 124, tacticalPhasePlan: { onBall: "Quick combinations", transition: "Counter-press", offBall: "High press" } });
  assert.notEqual(right, opening);
  assert.equal(right.activeMatch?.plan.attackingFocus, "Right");
  assert.equal(right.style, "High press");
  assert.equal(right.mentality, "Attacking");
  assert.equal(right.pressingIntensity, 100, "live tactical sliders clamp to the supported 0–100 range");
  assert.equal(right.defensiveLine, 72);
  assert.equal(right.defensiveCompactness, 100, "live compactness is bounded to the supported 0–100 range");
  assert.ok(right.activeMatch?.events.some((event) => event.type === "tactical-change" && event.description.includes("right channel")));
  assert.ok(right.activeMatch?.events.some((event) => event.type === "tactical-change" && event.description.includes("on-ball quick combinations") && event.description.includes("off-ball high press")), "the match record stores changes to each tactical phase");

  const left = applyLiveMatchTactics(opening, { attackingFocus: "Left" });
  const rightAdvanced = advanceManagedMatch(right);
  const leftAdvanced = advanceManagedMatch(left);
  const directPlan = applyLiveMatchTactics(opening, { tacticalPhasePlan: { onBall: "Direct play", transition: "Counter-attack", offBall: "Low block" } });
  const directAdvanced = advanceManagedMatch(directPlan);
  assert.ok(rightAdvanced.activeMatch?.playSequence?.some((action) => action.clubId === career.clubId && action.description.includes("combines quickly with")), "the active match attempts the chosen on-ball instruction in its next passage");
  const meanLane = (actions: LiveMatchAction[]) => {
    const userActions = actions.filter((action) => action.clubId === career.clubId && action.type !== "shot");
    return userActions.reduce((sum, action) => sum + action.targetY, 0) / Math.max(1, userActions.length);
  };
  const rightLane = meanLane(rightAdvanced.activeMatch?.playSequence ?? []);
  const leftLane = meanLane(leftAdvanced.activeMatch?.playSequence ?? []);
  const fixture = career.fixtures.find((item) => item.id === opening.activeMatch?.fixtureId)!;
  const attackDirection = fixture.homeClubId === career.clubId ? 1 : -1;
  const meanForwardPass = (actions: LiveMatchAction[]) => {
    const passes = actions.filter((action) => action.clubId === career.clubId && action.type === "pass");
    return passes.reduce((sum, action) => sum + (action.targetX - action.x) * attackDirection, 0) / Math.max(1, passes.length);
  };
  assert.ok(meanForwardPass(directAdvanced.activeMatch?.playSequence ?? []) > meanForwardPass(leftAdvanced.activeMatch?.playSequence ?? []) + 3,
    "direct play plus a counter-attack attempts longer forward passes than patient build-up");
  assert.ok(fixture.homeClubId === career.clubId ? rightLane > leftLane : rightLane < leftLane, "the left/right focus is interpreted from the managed team's attacking direction");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(rightAdvanced)) as typeof rightAdvanced);
  assert.equal(restored.activeMatch?.plan.attackingFocus, "Right", "the chosen lane survives save/load normalization");
  assert.ok(restored.activeMatch?.events.some((event) => event.type === "tactical-change" && event.description.includes("right channel")));
});

test("live match strength responds to stamina, pressing load and a fresh planned substitute", () => {
  const career = createCareer("Live fatigue regression", "EMT");
  const options = getMatchdaySubstitutionOptions(career);
  const outgoing = options.starting.find((player) => player.position !== "GK")!;
  const incoming = options.bench.find((player) => player.position === outgoing.position)!;
  assert.ok(outgoing && incoming);
  for (const starter of options.starting) {
    const player = career.players.find((item) => item.id === starter.id)!;
    player.attributes = { ...player.attributes!, stamina: 25 };
  }
  career.players.find((player) => player.id === incoming.id)!.attributes = {
    ...career.players.find((player) => player.id === incoming.id)!.attributes!,
    stamina: 90,
  };
  career.style = "High press";
  career.pressingIntensity = 100;
  career.passingTempo = 80;
  const noChanges = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const plannedChanges = {
    substitutions: [{ minute: 60 as const, playerOffId: outgoing.id, playerOnId: incoming.id }],
    secondHalfDirective: "Balanced" as const,
  };
  assert.equal(validateMatchdayManagementPlan(career, plannedChanges), true);
  const liveWithoutChange = startManagedMatch(career, noChanges, 930_107);
  const liveWithChange = startManagedMatch(career, plannedChanges, 930_107);
  const tiredStarterAdjustment = getLiveMatchFatiguePowerAdjustment(liveWithoutChange, career.clubId, 75, noChanges, "High press");
  const freshSubstitutionAdjustment = getLiveMatchFatiguePowerAdjustment(liveWithChange, career.clubId, 75, plannedChanges, "High press");
  assert.ok(freshSubstitutionAdjustment > tiredStarterAdjustment, "a fresh like-for-like substitute reduces the late-match fatigue penalty");

  const balanced = structuredClone(liveWithoutChange);
  balanced.style = "Possession";
  balanced.pressingIntensity = 50;
  balanced.passingTempo = 50;
  balanced.tacticalPhasePlan = { onBall: "Patient build-up", transition: "Regroup", offBall: "Mid block" };
  const balancedAdjustment = getLiveMatchFatiguePowerAdjustment(balanced, career.clubId, 75, noChanges, "Possession");
  assert.ok(tiredStarterAdjustment < balancedAdjustment, "a high press and fast tempo create a larger fatigue cost than balanced possession");

  const explicitPress = structuredClone(balanced);
  explicitPress.tacticalPhasePlan!.offBall = "High press";
  const explicitPressAdjustment = getLiveMatchFatiguePowerAdjustment(explicitPress, career.clubId, 75, noChanges, "Possession");
  assert.ok(explicitPressAdjustment < balancedAdjustment, "an explicit high press instruction increases live fatigue even with a possession style");
  assert.equal(getTacticalPressingWorkload("Possession", balanced.tacticalPhasePlan), 0);
  assert.equal(getTacticalPressingWorkload("Possession", { offBall: "Press on goal kicks", transition: "Counter-press" }), 0.7);
  assert.equal(getTacticalPressingWorkload("Possession", { offBall: "High press", transition: "Counter-press" }), 1.4);
});

test("touchline shouts produce personality-specific morale and rapport responses", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const live = startManagedMatch(career, { substitutions: [], secondHalfDirective: "Balanced" }, 71109);
  const starters = live.players.filter((player) => player.clubId === live.clubId && live.lineup.includes(player.id));
  const teamFirst = starters[0];
  const reserved = starters[1];
  const fiery = starters[2];
  const professional = starters[3];
  assert.ok(teamFirst && reserved && fiery && professional);
  teamFirst.personality = "Team-first";
  reserved.personality = "Reserved";
  fiery.personality = "Fiery";
  professional.personality = "Professional";
  for (const player of [teamFirst, reserved, fiery, professional]) {
    player.morale = 60;
    player.managerRapport = 58;
  }

  const encouraged = applyLiveMatchShout(live, "Encourage");
  const teamFirstChange = encouraged.players.find((player) => player.id === teamFirst.id)!.morale - 60;
  const reservedChange = encouraged.players.find((player) => player.id === reserved.id)!.morale - 60;
  assert.equal(teamFirstChange, 4);
  assert.equal(reservedChange, 2);

  const angry = applyLiveMatchShout(live, "Anger");
  const fieryResponse = angry.players.find((player) => player.id === fiery.id)!;
  const professionalResponse = angry.players.find((player) => player.id === professional.id)!;
  assert.equal(fieryResponse.morale, 59, "a fiery player turns anger into a smaller loss of matchday confidence");
  assert.equal(professionalResponse.morale, 56, "a professional reacts poorly to an angry touchline message");
  assert.equal(fieryResponse.managerRapport, 56);
  assert.equal(professionalResponse.managerRapport, 54);

  const teamPressureBefore = live.pressPressure;
  const individuallyPraised = applyLiveMatchShout(live, "Praise", reserved.id);
  assert.equal(individuallyPraised.players.find((player) => player.id === reserved.id)?.morale, 64, "an individual shout applies the same personality response only to its target");
  assert.equal(individuallyPraised.players.find((player) => player.id === teamFirst.id)?.morale, 60, "individual praise leaves untargeted teammates unchanged");
  assert.equal(individuallyPraised.pressPressure, teamPressureBefore, "an individual shout does not alter the whole team's pressing pressure");
  assert.ok(individuallyPraised.activeMatch?.events.some((event) => event.type === "shout" && event.playerId === reserved.id && event.playerName === reserved.name), "individual shouts identify their player in the saved event stream");
  assert.equal(applyLiveMatchShout(live, "Praise", "not-on-the-pitch"), live, "a manager cannot shout at a player who is not on the pitch");
});

test("a live match can be saved at half-time, managed, and resolved from its exact timeline", () => {
  const before = createCareer("Morgan Lee", "EMT");
  const ballPlayingDefender = before.players.find((player) => player.clubId === before.clubId && before.lineup.includes(player.id) && player.position === "DEF")!;
  const rolePrepared = setPlayerRole(before, ballPlayingDefender.id, "Ball-playing defender");
  rolePrepared.individualInstructions = {};
  for (const defender of rolePrepared.players.filter((player) => player.clubId === rolePrepared.clubId && player.position === "DEF" && player.id !== ballPlayingDefender.id)) {
    if (defender.role === "Ball-playing defender") defender.role = "Centre-back";
  }
  for (const goalkeeper of rolePrepared.players.filter((player) => player.clubId === rolePrepared.clubId && player.position === "GK")) {
    if (goalkeeper.role === "Sweeper keeper") goalkeeper.role = "Goalkeeper";
  }
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  const fixtureBefore = before.fixtures.find((fixture) => fixture.round === before.round && [fixture.homeClubId, fixture.awayClubId].includes(before.clubId))!;
  // Configure the opponent on the same cloned career that is used to start
  // the match; mutating `before` here left the live fixture unchanged.
  const opponentBefore = getClub(rolePrepared, fixtureBefore.homeClubId === before.clubId ? fixtureBefore.awayClubId : fixtureBefore.homeClubId);
  opponentBefore.dna!.tacticalIdentity = "High press";
  opponentBefore.dna!.styleAdaptation = { Possession: 0, "High press": 100, "Counter attack": 0 };
  opponentBefore.staff!.find((member) => member.role === "First-Team Manager")!.ability = 95;
  rolePrepared.style = "Counter attack";
  let live = startManagedMatch(rolePrepared, plan, 613902);
  assert.equal(live.calendarDate, fixtureBefore.date, "the calendar moves to matchday when the live match begins");
  assert.equal(live.activeMatch?.minute, 0);
  assert.equal(Object.keys(live.activeMatch?.playerRatings ?? {}).length, 22, "both starting elevens get a live rating record");
  assert.ok((live.activeMatch?.otherFixtureResults?.length ?? 0) > 0, "other league fixtures receive locked scorelines at kick-off");
  assert.equal(getManagedMatchPlayerRatings(live)?.home.length, 11);
  assert.equal(getManagedMatchPlayerRatings(live)?.away.length, 11);
  const shoutedPlayer = live.players.find((player) => player.id === live.lineup[0])!;
  const moraleBeforeShout = shoutedPlayer.morale;
  live = applyLiveMatchShout(live, "Encourage");
  const moraleAfterShout = live.players.find((player) => player.id === shoutedPlayer.id)?.morale ?? moraleBeforeShout;
  assert.ok(moraleAfterShout > moraleBeforeShout && moraleAfterShout <= Math.min(100, moraleBeforeShout + 4), "encouragement changes morale by an amount shaped by personality and rapport");
  assert.ok(live.activeMatch?.events.some((event) => event.type === "shout"), "touchline instructions enter the live commentary timeline");
  assert.ok(live.activeMatch?.events.some((event) => event.description.includes("switch to possession in response to your counter attack approach")), "an experienced opponent shows its scouting adjustment in the live timeline");
  assert.equal(live.round, before.round);
  assert.equal(live.fixtures.find((fixture) => fixture.id === fixtureBefore.id)?.played, false);
  assert.equal(playMatchday(live, 22), live, "a live match cannot be skipped by quick-sim");

  live = advanceManagedMatch(live);
  assert.equal(live.activeMatch?.playHistory?.[0]?.from, 0);
  assert.equal(live.activeMatch?.playHistory?.[0]?.to, 5, "playback records five-minute passages");
  assert.deepEqual(live.activeMatch?.playHistory?.at(-1)?.actions, live.activeMatch?.playSequence, "the latest saved replay segment matches the actions shown in the live scene");
  const firstLiveSequence = live.activeMatch?.playHistory?.[0]?.actions ?? [];
  assert.ok(firstLiveSequence.every((action, index) => index === 0 || firstLiveSequence[index - 1].minute <= action.minute), "the broadcast action timeline never runs backwards across the two possessions");
  assert.equal(firstLiveSequence[0]?.clubId, fixtureBefore.homeClubId, "the home side opens the match");
  assert.equal(firstLiveSequence[0]?.type, "kickoff", "the opening action is a kick-off");
  const userSequence = firstLiveSequence.filter((action) => action.clubId === live.clubId);
  assert.ok(userSequence.length >= 2, "the managed team participates in the passage");
  for (let index = 1; index < firstLiveSequence.length; index += 1) {
    const previous = firstLiveSequence[index - 1];
    const action = firstLiveSequence[index];
    if (["kickoff", "goal-kick", "corner", "throw-in", "free-kick"].includes(action.type)) continue;
    if (action.sourceActionId === previous.id || (previous.clubId === action.clubId && (previous.type === "pass" || previous.type === "carry"))) {
      assert.equal(action.x, previous.targetX, "the next touch begins at the previous endpoint");
      assert.equal(action.y, previous.targetY, "the next touch follows the ball lane");
      if (previous.type === "pass" && previous.targetPlayerId && previous.clubId === action.clubId) assert.equal(action.playerId, previous.targetPlayerId, "the named receiver takes the next touch");
    }
  }
  live = advanceManagedMatch(live);
  const secondLiveSequence = live.activeMatch?.playSequence ?? [];
  assert.ok(secondLiveSequence.every((action, index) => index === 0 || secondLiveSequence[index - 1].minute <= action.minute), "the next broadcast timeline remains chronological");
  assert.ok(secondLiveSequence.length > 0, "play continues in the next segment");
  assert.notDeepEqual(
    secondLiveSequence.filter((action) => action.clubId === live.clubId).map(({ playerId, x, y, targetX, targetY }) => [playerId, x, y, targetX, targetY]),
    userSequence.map(({ playerId, x, y, targetX, targetY }) => [playerId, x, y, targetX, targetY]),
    "successive intervals produce different players and passing lanes instead of repeating a fixed route",
  );
  live = advanceManagedMatch(live);
  assert.equal(live.activeMatch?.minute, 45);
  assert.ok((live.activeMatch?.playSequence?.length ?? 0) >= 4, "both teams publish a passing/carrying/shot sequence including any additional recoveries and restarts");
  assert.ok(live.activeMatch?.playSequence?.some((action) => action.type === "pass"));
  assert.ok(live.activeMatch?.playSequence?.some((action) => action.type === "shot"));
  assert.ok(Object.values(live.activeMatch?.playerRatings ?? {}).some((rating) => rating !== 6.2), "match events and play update player ratings during the first half");
  assert.ok(live.activeMatch?.events.some((event) => event.type === "half-time"));
  const firstHalfEvents = live.activeMatch?.events ?? [];
  const firstHalfGoals = firstHalfEvents.filter((event) => event.type === "goal");
  const firstHalfShots = firstHalfEvents.filter((event) => event.type === "shot");
  const savedShots = firstHalfEvents.filter((event) => event.type === "shot" && event.shotOutcome === "saved");
  const parriedShots = firstHalfEvents.filter((event) => event.type === "shot" && event.shotOutcome === "rebound");
  const goalkeeperSaves = firstHalfEvents.filter((event) => event.type === "save");
  const savedShotActions = live.activeMatch?.playHistory?.flatMap((segment) => segment.actions) ?? [];
  const interceptions = savedShotActions.filter((action) => action.id.includes("-intercepted-pass-"));
  for (const interception of interceptions) {
    const interceptor = live.players.find((player) => player.id === interception.targetPlayerId);
    assert.ok(interceptor && interceptor.clubId !== interception.clubId, "the intercepted pass names a defender from the opposing team");
    const interceptionSuffix = interception.id.split("-intercepted-pass-")[1];
    assert.ok(savedShotActions.some((action) => action.playerId === interception.targetPlayerId && (action.id.endsWith(`-press-carry-${interceptionSuffix}`) || action.sourceActionId === interception.id || action.id === `${interception.id}-recovery`)), `the defender who reads ${interception.id} carries the recovered ball into transition (${interception.targetPlayerId})`);
  }
  assert.ok(savedShots.length + parriedShots.length > 0, "the seeded live fixture includes an on-target non-goal shot for the keeper to handle");
  assert.equal(goalkeeperSaves.length, savedShots.length + parriedShots.length, "each on-target live shot has a matching recorded goalkeeper save or parry");
  for (const shot of savedShots) {
    assert.ok(goalkeeperSaves.some((event) => event.minute === shot.minute && event.playerId === shot.goalkeeperId), "the save event names the goalkeeper attached to the shot action");
    assert.ok(savedShotActions.some((action) => action.id === shot.id && action.shotOutcome === "saved"), "the same saved-shot outcome drives the saved live broadcast action");
  }
  for (const shot of parriedShots) {
    const action = savedShotActions.find((item) => item.id === shot.id);
    assert.ok(action?.shotOutcome === "rebound" && action.reboundPlayerId && action.reboundX !== undefined && action.reboundY !== undefined,
      "a parried shot names its rebound point and player in the saved broadcast action");
    const recoveryId = `${shot.id}-rebound-recovery`;
    const recovery = savedShotActions.find((item) => item.id === recoveryId);
    assert.ok(recovery && recovery.type === "carry" && recovery.playerId === action.reboundPlayerId,
      "the rebounder immediately controls the loose ball in the same match passage");
    const recoverySegmentActions: LiveMatchAction[] | undefined = live.activeMatch?.playHistory?.find((segment: { actions: LiveMatchAction[] }) =>
      segment.actions.some((item: LiveMatchAction) => item.id === recoveryId))?.actions;
    const recoveryIndex: number = recoverySegmentActions?.findIndex((item: LiveMatchAction) => item.id === recoveryId) ?? -1;
    const nextTouch: LiveMatchAction | undefined = recoveryIndex >= 0 ? recoverySegmentActions?.[recoveryIndex + 1] : undefined;
    if (nextTouch) {
      assert.equal(nextTouch.x, recovery.targetX, "the next action starts from the rebounder's recovery touch");
      assert.equal(nextTouch.y, recovery.targetY, "the next action keeps the recovered ball's lane");
    }
    assert.ok(goalkeeperSaves.some((event) => event.minute === shot.minute && event.playerId === shot.goalkeeperId && /parries it into the penalty area/.test(event.description)),
      "the keeper's saved event distinguishes a parry from a clean gather");
  }
  assert.equal(firstHalfGoals.length, live.activeMatch!.homeGoals + live.activeMatch!.awayGoals, "the match event stream contains exactly one goal record for each score");
  for (const [side, clubId] of [["home", fixtureBefore.homeClubId], ["away", fixtureBefore.awayClubId]] as const) {
    const sideShots = firstHalfShots.filter((event) => event.clubId === clubId);
    assert.equal(live.activeMatch!.stats[side].shots, sideShots.length, `${side} shot totals match the saved shot events`);
    assert.equal(live.activeMatch!.stats[side].shotsOnTarget, sideShots.filter((event) => event.shotOutcome === "goal" || event.shotOutcome === "saved" || event.shotOutcome === "rebound").length, `${side} shots on target match saved or scored shot events`);
  }
  for (const goal of firstHalfGoals) {
    assert.ok(firstHalfEvents.some((event) => event.type === "shot" && event.clubId === goal.clubId && event.playerId === goal.playerId && event.minute === goal.minute && event.shotOutcome === "goal"), `goal by ${goal.playerName} at ${goal.minute}′ comes from a matching on-pitch shot action`);
    const replaySegment = live.activeMatch?.playHistory?.find((segment) => goal.minute > segment.from && goal.minute <= segment.to);
    assert.ok(replaySegment?.actions.some((action) => action.type === "shot" && action.clubId === goal.clubId && action.playerId === goal.playerId), `goal by ${goal.playerName} at ${goal.minute}′ has a saved shot for replay`);
    const replayActions = getManagedGoalReplayActions(live.activeMatch!, goal);
    assert.ok(replayActions.length > 0 && replayActions.length <= 5, `goal by ${goal.playerName} has a bounded replay sequence`);
    assert.equal(replayActions.at(-1)?.type, "shot", "the replay sequence ends with the scorer's shot");
    assert.equal(replayActions.at(-1)?.playerId, goal.playerId, "the replay shot belongs to the recorded scorer");
    assert.equal(replayActions.at(-1)?.id, goal.shotActionId, "the goal stores the exact shot action used by its replay");
  }
  assert.equal(firstHalfEvents.filter((event) => event.type === "shot" && event.description.startsWith("Goal!")).length, 0, "the shot in a scoring sequence is described as a shot, not a second goal");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(live)) as typeof live);
  assert.equal(restored.activeMatch?.minute, 45, "active match state survives a save/load round trip");
  for (const goal of firstHalfGoals) {
    const restoredGoal: MatchEvent | undefined = restored.activeMatch?.events.find((event) => event.id === goal.id);
    assert.equal(restoredGoal?.shotActionId, goal.shotActionId, "the shot link survives saving and loading the live match");
    assert.equal(getManagedGoalReplayActions(restored.activeMatch!, restoredGoal!).at(-1)?.id, goal.shotActionId, "a loaded replay still ends on the goal's linked shot");
  }
  assert.ok((restored.activeMatch?.playSequence?.length ?? 0) >= 2, "the animated play route survives a match save/load round trip");
  assert.equal(restored.activeMatch?.playHistory?.length, 9, "all first-half five-minute passages survive a match save/load round trip");
  live = setManagedMatchDirective(restored, "Keep possession");
  assert.equal(live.activeMatch?.plan.secondHalfDirective, "Keep possession");

  const options = getLiveMatchSubstitutionOptions(live);
  const outgoing = options.starting[0];
  const incoming = options.bench.find((player) => player.position === outgoing?.position);
  assert.ok(outgoing && incoming, "a like-for-like live change is available");
  live = addManagedMatchSubstitution(live, 60, outgoing.id, incoming.id);
  assert.equal(live.activeMatch?.plan.substitutions.length, 1);
  live = advanceManagedMatch(live);
  assert.equal(live.activeMatch?.minute, 60);
  assert.ok(live.activeMatch?.executedSubstitutions.some((substitution) => substitution.playerOnId === incoming.id));
  live = setManagedMatchDirective(live, "Protect the lead");
  assert.equal(live.activeMatch?.plan.secondHalfDirective, "Protect the lead", "the tactical panel can change the instruction during the second half");
  assert.ok(live.activeMatch?.events.some((event) => event.type === "tactical-change" && event.minute === 60 && event.description.includes("Protect the lead")), "a mid-half tactical change is recorded at its actual minute");
  live = advanceManagedMatch(advanceManagedMatch(live));
  assert.equal(live.activeMatch?.minute, 90);
  assert.ok(live.activeMatch);
  for (const goal of firstHalfGoals) assert.ok(getManagedGoalReplayActions(live.activeMatch, goal).length > 0, "opening-half goals remain replayable at regulation time");
  assert.ok((live.activeMatch.stoppageMinutes ?? 0) >= 2 && (live.activeMatch.stoppageMinutes ?? 0) <= 6);
  assert.equal(isManagedMatchComplete(live.activeMatch), false, "minute 90 begins stoppage time instead of ending the match");
  assert.equal(live.activeMatch.events.some((event) => event.type === "full-time"), false);
  assert.equal(live.fixtures.find((fixture) => fixture.id === fixtureBefore.id)?.played, false, "full time waits for the manager to confirm the result");

  const lateScorer = live.players.find((player) => player.clubId === fixtureBefore.homeClubId && player.age >= 16)!;
  live.activeMatch.homeGoals += 1;
  live.activeMatch.events.push({ id: `${fixtureBefore.id}-test-stoppage-goal`, minute: 91, type: "goal", clubId: fixtureBefore.homeClubId, playerId: lateScorer.id, playerName: lateScorer.name, x: 94, y: 32, description: `Goal! ${lateScorer.name} scores in stoppage time.` });

  const savedInStoppageTime = normalizeCareer(JSON.parse(JSON.stringify(live)) as typeof live);
  assert.equal(savedInStoppageTime.activeMatch?.minute, 90, "stoppage time survives a save/load round trip");
  assert.equal(savedInStoppageTime.activeMatch?.stoppageMinutes, live.activeMatch.stoppageMinutes);
  assert.ok(savedInStoppageTime.activeMatch?.events.some((event) => event.id === `${fixtureBefore.id}-test-stoppage-goal`), "late goals survive a save/load round trip");
  const legacyMinute90 = structuredClone(savedInStoppageTime);
  delete legacyMinute90.activeMatch!.stoppageMinutes;
  const restoredLegacyMinute90 = normalizeCareer(legacyMinute90);
  assert.equal(restoredLegacyMinute90.activeMatch?.stoppageMinutes, 0, "older saves already at 90 remain finishable without replaying time");
  assert.equal(isManagedMatchComplete(restoredLegacyMinute90.activeMatch!), true);
  live = advanceManagedMatch(savedInStoppageTime);
  assert.equal(live.activeMatch?.minute, getManagedMatchDuration(live.activeMatch!));
  for (const goal of firstHalfGoals) assert.ok(getManagedGoalReplayActions(live.activeMatch!, goal).length > 0, "opening-half goals remain replayable after added time");
  assert.equal(isManagedMatchComplete(live.activeMatch!), true);
  assert.ok(live.activeMatch?.events.some((event) => event.type === "full-time" && event.minute === live.activeMatch?.minute));
  assert.equal(formatMatchMinute(live.activeMatch!.minute), `90+${live.activeMatch!.stoppageMinutes}′`);

  const finalScore = { home: live.activeMatch!.homeGoals, away: live.activeMatch!.awayGoals };
  const result = finishManagedMatch(live);
  const played = result.fixtures.find((fixture) => fixture.id === fixtureBefore.id)!;
  assert.equal(played.played, true);
  assert.equal(played.homeGoals, finalScore.home);
  assert.equal(played.awayGoals, finalScore.away);
  for (const lockedResult of live.activeMatch!.otherFixtureResults ?? []) {
    const playedOtherFixture = result.fixtures.find((candidate) => candidate.id === lockedResult.fixtureId)!;
    assert.equal(playedOtherFixture.homeGoals, lockedResult.homeGoals, "score ticker results remain identical after the round is committed");
    assert.equal(playedOtherFixture.awayGoals, lockedResult.awayGoals, "score ticker results remain identical after the round is committed");
  }
  assert.equal(played.events?.filter((event) => event.description.includes("switch to possession in response to your counter attack approach")).length, 1, "the scouting change is recorded once across the live save and full-time resolution");
  assert.equal(played.stats?.home.shots, live.activeMatch!.stats.home.shots);
  assert.equal(played.stats?.away.expectedGoals, live.activeMatch!.stats.away.expectedGoals);
  assert.equal(played.events?.filter((event) => event.type === "goal" && event.clubId === played.homeClubId).length, played.homeGoals);
  assert.equal(played.events?.filter((event) => event.type === "goal" && event.clubId === played.awayClubId).length, played.awayGoals);
  assert.ok(played.events?.some((event) => event.type === "tactical-change" && event.description.includes("Keep possession")));
  assert.ok(played.events?.some((event) => event.type === "substitution" && event.playerId === incoming.id));
  assert.equal(result.players.find((player) => player.id === outgoing.id)?.seasonStats?.minutes, 60);
  assert.equal(result.players.find((player) => player.id === incoming.id)?.seasonStats?.minutes, live.activeMatch!.minute - 60);
  assert.equal(result.round, before.round + 1);
  assert.equal(result.activeMatch, null);
  assert.equal(result.lastReport?.fixtureId, played.id);
});

test("a live second yellow removes a player, creates a ban, and the ban is served after one fixture", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 60419);
  const fixture = live.fixtures.find((item) => item.id === live.activeMatch?.fixtureId)!;
  const dismissed = live.players.find((player) => player.clubId === live.clubId && live.lineup.includes(player.id) && (player.position === "DEF" || player.position === "MID"))!;
  live.activeMatch!.minute = 30;
  live.activeMatch!.events.push({ id: `${fixture.id}-test-dismissal`, minute: 24, type: "red-card", clubId: live.clubId, playerId: dismissed.id, playerName: dismissed.name, x: 44, y: 32, description: `Second yellow · ${dismissed.name} is sent off.` });

  assert.equal(getManagedMatchPlayerRatings(live)!.home.concat(getManagedMatchPlayerRatings(live)!.away).some((player) => player.id === dismissed.id), false, "a sent-off player no longer appears in live ratings");
  const liveOptions = getLiveMatchSubstitutionOptions(live);
  assert.equal([...liveOptions.starting, ...liveOptions.bench].some((player) => player.id === dismissed.id), false, "the match console cannot select a player after dismissal");

  live.activeMatch!.minute = 90;
  live.activeMatch!.stoppageMinutes = 0;
  const finished = finishManagedMatch(live);
  const dismissedAfterMatch = finished.players.find((player) => player.id === dismissed.id)!;
  assert.equal(dismissedAfterMatch.yellowCardsThisSeason, 1, "a second-yellow red also enters the season booking record");
  assert.equal(dismissedAfterMatch.suspensionMatchesRemaining, 1, "the player receives a one-match ban");
  assert.deepEqual(dismissedAfterMatch.suspensionBans, [{ remainingMatches: 1, scope: "domestic", reason: "second-yellow" }], "the dismissal is recorded as a domestic competition sanction");
  assert.equal(getMatchdaySubstitutionOptions(finished).starting.concat(getMatchdaySubstitutionOptions(finished).bench).some((player) => player.id === dismissed.id), false, "the next matchday selection excludes the banned player");
  assert.ok(getManagerInbox(finished).some((message) => message.subject.includes("sent off and suspended")));

  const afterBan = playMatchday(finished, 90514);
  assert.equal(afterBan.players.find((player) => player.id === dismissed.id)?.suspensionMatchesRemaining, 0, "the ban is served after the club's next fixture");
});

test("a straight red is not recorded as a yellow and serves a three-match ban", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let live = startManagedMatch(career, plan, 60420);
  const fixture = live.fixtures.find((item) => item.id === live.activeMatch?.fixtureId)!;
  const dismissed = live.players.find((player) => player.clubId === live.clubId && live.lineup.includes(player.id) && (player.position === "DEF" || player.position === "MID"))!;
  dismissed.yellowCardsThisSeason = 2;
  live.activeMatch!.minute = 30;
  live.activeMatch!.events.push({ id: `${fixture.id}-test-straight-red`, minute: 24, type: "red-card", dismissalType: "straight-red", clubId: live.clubId, playerId: dismissed.id, playerName: dismissed.name, x: 44, y: 32, description: `Straight red · ${dismissed.name} is dismissed for serious foul play.` });

  const savedLiveMatch = normalizeCareer(JSON.parse(JSON.stringify(live)) as typeof live);
  assert.equal(savedLiveMatch.activeMatch?.events.find((event) => event.id.endsWith("test-straight-red"))?.dismissalType, "straight-red", "the card type survives an in-progress save");
  savedLiveMatch.activeMatch!.minute = 90;
  savedLiveMatch.activeMatch!.stoppageMinutes = 0;
  const finished = finishManagedMatch(savedLiveMatch);
  const dismissedAfterMatch = finished.players.find((player) => player.id === dismissed.id)!;
  assert.equal(dismissedAfterMatch.yellowCardsThisSeason, 2, "a straight red does not add a booking to the accumulation total");
  assert.equal(dismissedAfterMatch.suspensionMatchesRemaining, 3, "serious foul play earns a three-match ban");
  assert.deepEqual(dismissedAfterMatch.suspensionBans, [{ remainingMatches: 3, scope: "domestic", reason: "straight-red" }], "the dismissal records both its competition scope and reason");
  const committedFixture = finished.fixtures.find((item) => item.id === fixture.id)!;
  assert.ok(committedFixture.events?.some((event) => event.dismissalType === "straight-red" && event.description.includes("3-match suspension")), "the committed report preserves the dismissal and its sanction");
  assert.equal(getMatchdaySubstitutionOptions(finished).starting.concat(getMatchdaySubstitutionOptions(finished).bench).some((player) => player.id === dismissed.id), false, "the banned player is unavailable at selection");

  const afterOne = playMatchday(finished, 90515);
  assert.equal(afterOne.players.find((player) => player.id === dismissed.id)?.suspensionMatchesRemaining, 2, "the first competitive fixture serves one match of the ban");
  const afterTwo = playMatchday(afterOne, 90516);
  assert.equal(afterTwo.players.find((player) => player.id === dismissed.id)?.suspensionMatchesRemaining, 1, "the second competitive fixture serves the next match");
  const afterThree = playMatchday(afterTwo, 90517);
  assert.equal(afterThree.players.find((player) => player.id === dismissed.id)?.suspensionMatchesRemaining, 0, "the player returns after serving all three fixtures");
});

test("continental suspensions carry across saves and are served only by continental fixtures", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const player = career.players.find((item) => item.id === career.lineup[0])!;
  player.suspensionBans = [{ remainingMatches: 1, scope: "continental", reason: "straight-red" }];
  player.suspensionMatchesRemaining = 1;
  const leagueFixture = career.fixtures.find((fixture) => fixture.round === career.round && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId))!;
  const continentalFixture = {
    ...leagueFixture,
    id: "discipline-continental-test",
    competition: "continental-cup" as const,
    competitionName: "Test Continental Cup",
    competitionRound: 1,
    date: "2026-08-09",
    played: false,
    homeGoals: null,
    awayGoals: null,
  };
  career.continentalFixtures = [continentalFixture];

  assert.ok(getMatchdaySubstitutionOptions(career).starting.some((candidate) => candidate.id === player.id), "a continental ban does not block the player's domestic league selection");
  const afterLeague = playMatchday(career, 883301);
  assert.equal(afterLeague.players.find((candidate) => candidate.id === player.id)?.suspensionMatchesRemaining, 1, "a domestic league fixture does not serve a continental ban");
  assert.ok(getMatchdaySubstitutionOptions(afterLeague).starting.concat(getMatchdaySubstitutionOptions(afterLeague).bench).every((candidate) => candidate.id !== player.id), "the upcoming continental fixture excludes the suspended player");

  const afterContinental = playMatchday(afterLeague, 883302, undefined, undefined, {
    competition: "continental-cup",
    competitionRound: 1,
    competitionName: "Test Continental Cup",
  });
  assert.equal(afterContinental.players.find((candidate) => candidate.id === player.id)?.suspensionMatchesRemaining, 0, "the continental fixture serves the ban");

  const legacy = structuredClone(career);
  const legacyPlayer = legacy.players.find((candidate) => candidate.id === player.id)!;
  legacyPlayer.suspensionBans = undefined;
  legacyPlayer.suspensionMatchesRemaining = 2;
  const restored = normalizeCareer(legacy).players.find((candidate) => candidate.id === player.id)!;
  assert.deepEqual(restored.suspensionBans, [{ remainingMatches: 2, scope: "all", reason: "legacy" }], "older scalar-only saves retain their previous all-competitions sanction");
});

test("the new-season transfer window creates consistent AI moves and is repeatable", () => {
  const career = createCareer("Casey Rowan", "WPR");
  career.round = getSeasonWeekCount() + 1;
  const first = beginNextSeason(career);
  const second = beginNextSeason(career);
  assert.equal(first.season, 2);
  assert.ok((first.transferHistory?.length ?? 0) > 0);
  assert.deepEqual(first.transferHistory, second.transferHistory);
  assert.equal(new Set(first.transferHistory?.map((transfer) => transfer.playerId)).size, first.transferHistory?.length);
  for (const transfer of first.transferHistory ?? []) {
    assert.notEqual(transfer.toClubId, first.clubId, "the AI window never moves players into the manager's club");
    const player = first.players.find((candidate) => candidate.id === transfer.playerId);
    assert.ok(player, "every recorded signing remains in the player database");
    assert.ok(player.clubHistory?.some((record) => record.clubId === transfer.toClubId && record.fromSeason === transfer.season), "the player's permanent history records the club and season of the signing");
    assert.ok(transfer.fee >= 0);
  }
  assert.ok(first.clubs.every((club) => club.transferBudget >= 0 && club.balance >= 0));
});

test("AI contract renewals respond to trust, morale and ambition fit", () => {
  const baseline = createCareer("Casey Rowan", "WPR");
  baseline.round = getSeasonWeekCount() + 1;
  const aiClubId = baseline.clubs.find((club) => club.id !== baseline.clubId)!.id;
  const candidates = baseline.players.filter((player) => player.clubId === aiClubId && player.age >= 18 && player.age <= 34).slice(0, 20);
  assert.ok(candidates.length >= 10);
  for (const player of candidates) player.contractYears = 1;
  const highConfidence = structuredClone(baseline);
  const lowConfidence = structuredClone(baseline);
  const highClub = getClub(highConfidence, aiClubId);
  const lowClub = getClub(lowConfidence, aiClubId);
  highClub.boardTrust = 100;
  lowClub.boardTrust = 0;
  highClub.wageBudget = lowClub.wageBudget = 50_000_000;
  const candidateIds = new Set(candidates.map((player) => player.id));
  for (const player of highConfidence.players) {
    if (candidateIds.has(player.id)) { player.morale = 100; player.managerRapport = 100; }
  }
  for (const player of lowConfidence.players) {
    if (candidateIds.has(player.id)) { player.morale = 20; player.managerRapport = 10; }
  }

  const highResult = beginNextSeason(highConfidence);
  const lowResult = beginNextSeason(lowConfidence);
  const retainedCount = (career: typeof highResult) => career.players.filter((player) => candidateIds.has(player.id) && player.clubId === aiClubId && player.contractYears > 0).length;
  assert.ok(retainedCount(highResult) > retainedCount(lowResult), "a trusted, settled squad should keep more of its expiring players than a low-confidence group");
});

test("club DNA changes annual academy potential and transfer funding", () => {
  const baseline = createCareer("Casey Rowan", "WPR");
  const sustainable = structuredClone(baseline);
  const bold = structuredClone(baseline);
  const sustainableClub = getClub(sustainable);
  const boldClub = getClub(bold);
  sustainableClub.dna!.academyTradition = "Local roots";
  sustainableClub.dna!.recruitmentPolicy = "Proven talent";
  sustainableClub.dna!.spendingPolicy = "Sustainable growth";
  boldClub.dna!.academyTradition = "Elite production";
  boldClub.dna!.recruitmentPolicy = "Academy pathway";
  boldClub.dna!.spendingPolicy = "Bold ambition";
  sustainable.round = getSeasonWeekCount() + 1;
  bold.round = sustainable.round;
  const sustainableNext = beginNextSeason(sustainable);
  const boldNext = beginNextSeason(bold);
  const sustainableYouth = sustainableNext.players.filter((player) => player.id.startsWith("y2-")).reduce((sum, player) => sum + player.potential, 0);
  const boldYouth = boldNext.players.filter((player) => player.id.startsWith("y2-")).reduce((sum, player) => sum + player.potential, 0);
  assert.ok(boldYouth > sustainableYouth, "elite academy culture and an academy-first policy improve the intake");
  const sustainableAllocation = getClub(sustainableNext).transferBudget - sustainableClub.transferBudget;
  const boldAllocation = getClub(boldNext).transferBudget - boldClub.transferBudget;
  assert.ok(boldAllocation > sustainableAllocation, "an ambitious board allocates more transfer funding at the season boundary");
});

test("executive suites produce matchday income and can be expanded in a stadium project", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const homeFixture = career.fixtures.find((fixture) => fixture.homeClubId === career.clubId)!;
  career.round = homeFixture.round;
  const withoutSuites = structuredClone(career);
  getClub(withoutSuites).stadium.boxes = 0;
  const withSuites = structuredClone(career);
  getClub(withSuites).stadium.boxes += 8;
  const baseResult = playMatchday(withoutSuites, 881);
  const suiteResult = playMatchday(withSuites, 881);
  assert.ok(getClub(suiteResult).balance > getClub(baseResult).balance);
  const cost = Math.abs(getClub(withSuites).stadium.boxes - getClub(withoutSuites).stadium.boxes) * 18_000;
  const project = startStadiumProject(career, "Executive suite wing", cost, 2, { boxes: getClub(career).stadium.boxes + 8 });
  assert.notEqual(project, career);
  assert.equal(getClub(project).stadium.project?.cost, cost);
});

test("stadium seats retain selected red and migrate saved mid-grey to club colours", () => {
  const clubRed = new THREE.Color().setHSL(0.98, 0.95, 0.58);
  const visibleHsl = (color: THREE.Color) => color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  const selectedRed = visibleHsl(getStadiumSeatPalette("#cf263b", clubRed)[1]);
  assert.equal(getStadiumSeatPalette("#cf263b", clubRed)[1].getHexString(), "cf263b", "selected seat red is preserved exactly");
  assert.ok(selectedRed.h < 0.05 || selectedRed.h > 0.95, `selected red seat hue remains red (${selectedRed.h.toFixed(3)})`);
  assert.ok(selectedRed.s >= 0.65, `selected red seats remain visibly saturated (${selectedRed.s.toFixed(3)})`);

  const migratedGrey = visibleHsl(getStadiumSeatPalette("#777f86", clubRed)[1]);
  assert.ok(migratedGrey.h < 0.05 || migratedGrey.h > 0.95, `legacy mid-grey seats adopt the club's red palette (${migratedGrey.h.toFixed(3)})`);
  assert.ok(migratedGrey.s >= 0.7, "legacy mid-grey saves become visibly coloured rather than blue-grey");

  const charcoal = visibleHsl(getStadiumSeatPalette("#252525", clubRed)[1]);
  assert.ok(charcoal.s < 0.02 && charcoal.l < 0.28, "intentional charcoal seating stays dark and neutral");
  const ivory = visibleHsl(getStadiumSeatPalette("#f0ede1", clubRed)[1]);
  assert.ok(ivory.s < 0.36 && ivory.l > 0.85, `intentional light neutral seating stays ivory (${ivory.s.toFixed(3)}, ${ivory.l.toFixed(3)})`);
});

test("club campus parcels preserve existing buildings and fit the largest four-tier stadium", () => {
  const siteInnerX = 112;
  const siteInnerZ = 86;
  const north = getStadiumLandParcel(siteInnerX, siteInnerZ, "north");
  const east = getStadiumLandParcel(siteInnerX, siteInnerZ, "east");
  assert.equal(north.centerX, 0);
  assert.equal(north.centerZ, -(siteInnerZ + STADIUM_LAND_PARCEL_OFFSET));
  assert.equal(east.centerX, siteInnerX + STADIUM_LAND_PARCEL_OFFSET);
  assert.equal(north.width, STADIUM_LAND_PARCEL_LONG);
  assert.equal(north.depth, STADIUM_LAND_PARCEL_SHORT);
  assert.equal(east.width, STADIUM_LAND_PARCEL_SHORT);
  assert.equal(east.depth, STADIUM_LAND_PARCEL_LONG);
  let largestEastWestStand = 0;
  let largestNorthSouthStand = 0;
  for (const capacity of [5_000, 10_000, 16_000, 30_000, 45_000, 100_000]) {
    const compact = capacity <= 10_000;
    const rows = capacity <= 10_000 ? 6 : capacity <= 16_000 ? 7 : capacity >= 45_000 ? 13 : capacity >= 30_000 ? 11 : 9;
    const giantRows = compact ? 15 : 22;
    const extentFor = (side: "north" | "east" | "south" | "west") => Math.max(...Object.entries(STAND_STRUCTURES).map(([profile, structure]) => {
      const sideRows = profile === "giant-end" ? giantRows : Math.max(5, Math.round(rows * structure.rowFactor));
      const sideTierRun = sideRows * structure.treadDepth + (compact ? 2.5 : capacity >= 30_000 ? 4.5 : 3.8);
      const startRadius = side === "north" || side === "south" ? 41.5 : 59.5;
      return startRadius + 3 * sideTierRun + sideRows * structure.treadDepth + 11;
    }));
    largestEastWestStand = Math.max(largestEastWestStand, extentFor("east"), extentFor("west"));
    largestNorthSouthStand = Math.max(largestNorthSouthStand, extentFor("north"), extentFor("south"));
  }
  assert.ok(STADIUM_LAND_PARCEL_LONG >= largestEastWestStand * 2 + 24, "the vacant plot fits a maximum-size east/west stand plan with perimeter clearance");
  assert.ok(STADIUM_LAND_PARCEL_SHORT >= largestNorthSouthStand * 2 + 24, "the vacant plot fits a maximum-size north/south stand plan with perimeter clearance");
  for (const side of ["north", "east", "south", "west"] as const) {
    const plot = getStadiumLandParcel(siteInnerX, siteInnerZ, side);
    const closestEdgeToGround = side === "north" || side === "south" ? Math.abs(plot.centerZ) - plot.depth / 2 - siteInnerZ : Math.abs(plot.centerX) - plot.width / 2 - siteInnerX;
    assert.ok(closestEdgeToGround >= 350, `${side} plot remains beyond the generated buildings, streets and waterfront with a clear buffer`);
    assert.equal(campusPlotIsOwned(plot.centerX, plot.centerZ, 132, 104, siteInnerX, siteInnerZ, [side]), true, `${side} plot fits a complete small stadium footprint`);
    const existingHomesAndFrontage = [
      { x: 0, z: -(siteInnerZ + 139), width: siteInnerX * 1.8 + 40, depth: 24 },
      { x: 0, z: -(siteInnerZ + 189), width: siteInnerX * 1.8 + 40, depth: 24 },
      { x: 0, z: siteInnerZ + 122, width: siteInnerX * 1.8 + 40, depth: 24 },
      { x: 0, z: siteInnerZ + 172, width: siteInnerX * 1.8 + 40, depth: 24 },
      { x: 0, z: -(siteInnerZ + 68), width: siteInnerX * 1.8 + 40, depth: 32 },
      { x: 0, z: siteInnerZ + 68, width: siteInnerX * 1.8 + 40, depth: 32 },
      { x: siteInnerX + 150, z: 0, width: 30, depth: siteInnerZ * 1.8 + 40 },
      { x: siteInnerX + 188, z: 0, width: 30, depth: siteInnerZ * 1.8 + 40 },
      { x: -(siteInnerX + 150), z: 0, width: 30, depth: siteInnerZ * 1.8 + 40 },
      { x: -(siteInnerX + 188), z: 0, width: 30, depth: siteInnerZ * 1.8 + 40 },
      { x: siteInnerX + 68, z: 0, width: 32, depth: siteInnerZ * 1.8 + 40 },
      { x: -(siteInnerX + 68), z: 0, width: 32, depth: siteInnerZ * 1.8 + 40 },
    ];
    const accessRoads = getStadiumLandAccessRoads(siteInnerX, siteInnerZ, side);
    const campusRoadJoin = {
      x: side === "west" ? -(siteInnerX + 91) : siteInnerX + 91,
      z: side === "north" || side === "east" || side === "west" ? -(siteInnerZ + 115) : siteInnerZ + 88,
    };
    assert.equal(accessRoads.some((road) => Math.abs(road.x - campusRoadJoin.x) <= road.width / 2 && Math.abs(road.z - campusRoadJoin.z) <= road.depth / 2), true, `${side} access roads join the existing stadium road loop`);
    for (const road of accessRoads) {
      const overlapsPlot = Math.abs(road.x - plot.centerX) < (road.width + plot.width) / 2 && Math.abs(road.z - plot.centerZ) < (road.depth + plot.depth) / 2;
      assert.equal(overlapsPlot, false, `${side} access roads stop outside the empty development plot`);
      for (const building of existingHomesAndFrontage) {
        const overlapsBuilding = Math.abs(road.x - building.x) < (road.width + building.width) / 2 && Math.abs(road.z - building.z) < (road.depth + building.depth) / 2;
        assert.equal(overlapsBuilding, false, `${side} access roads route around existing houses and frontage`);
      }
    }
  }
  assert.equal(campusPlotIsOwned(0, 0, 24, 18, siteInnerX, siteInnerZ), true, "the original stadium campus remains buildable");
  assert.equal(campusPlotIsOwned(north.centerX, north.centerZ, 36, 28, siteInnerX, siteInnerZ), false, "neighboring plots are not club land before purchase");
  assert.equal(campusPlotIsOwned(north.centerX, north.centerZ, 36, 28, siteInnerX, siteInnerZ, ["north"]), true, "a normal facility footprint fits after acquisition");
  assert.equal(campusPlotIsOwned(north.centerX + STADIUM_LAND_PARCEL_LONG / 2 + 1, north.centerZ, 18, 18, siteInnerX, siteInnerZ, ["north"]), false, "the parcel boundary rejects buildings extending beyond the purchased plot");
  assert.ok(siteParcelAcquisitionCost("Harbour edge", "north", 30_000) > siteParcelAcquisitionCost("Industrial fringe", "north", 30_000), "waterfront plots cost more than industrial fringe land");
  assert.ok(siteParcelAcquisitionCost("Suburban campus", "north", 40_000) > siteParcelAcquisitionCost("Suburban campus", "north", 8_000), "larger clubs pay more for land acquisition");
});

test("a new ground stays at the old site through construction, then moves onto acquired land and saves", () => {
  let career = createCareer("Avery Quinn", "ASH118");
  const club = getClub(career);
  club.balance = 20_000_000;
  const cost = siteParcelAcquisitionCost(club.stadium.siteSetting, "north", club.stadium.capacity);
  const project = startStadiumProject(career, "North campus plot", cost, 1, { acquiredLand: ["north"], groundSite: "north" });
  assert.notEqual(project, career);
  assert.deepEqual(getClub(project).stadium.acquiredLand, [], "the title transfers when the project finishes, not when it is approved");
  assert.equal(getClub(project).stadium.groundSite, undefined, "the active stadium stays at its current site while the new ground is being built");
  assert.deepEqual(getClub(project).stadium.project?.upgrades.acquiredLand, ["north"]);
  assert.equal(getClub(project).stadium.project?.upgrades.groundSite, "north");
  career = playMatchday(project, 41_882);
  assert.equal(getClub(career).stadium.project, null);
  assert.deepEqual(getClub(career).stadium.acquiredLand, ["north"]);
  assert.equal(getClub(career).stadium.groundSite, "north", "the completed ground takes its saved plot location");
  const restoredStadium = getClub(normalizeCareer(JSON.parse(JSON.stringify(career)) as ReturnType<typeof createCareer>)).stadium;
  assert.deepEqual(restoredStadium.acquiredLand, ["north"], "owned land persists through save normalization");
  assert.equal(restoredStadium.groundSite, "north", "the new stadium location persists through save normalization");
});

test("club facilities can reach twenty levels and become sharply more expensive after level fifteen", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  club.trainingLevel = 15;
  club.balance = 5_000_000_000;
  const levelFifteenCost = getClubFacilityUpgradeCost(14, "trainingLevel");
  const levelSixteenCost = getClubFacilityUpgradeCost(15, "trainingLevel");
  assert.ok(levelSixteenCost > levelFifteenCost * 2);
  const upgraded = upgradeClubFacility(career, "trainingLevel");
  assert.equal(getClub(upgraded).trainingLevel, 16);
  assert.equal(getClub(upgraded).balance, club.balance - levelSixteenCost);
  const capped = structuredClone(upgraded);
  getClub(capped).trainingLevel = 20;
  assert.equal(upgradeClubFacility(capped, "trainingLevel"), capped);
});

test("editor financial outlook projects ten seasons from the club's operating rules", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  club.debt = 12_000_000;
  const forecast = getClubFinancialForecast(career);
  assert.equal(forecast.length, 10);
  assert.equal(forecast[0].year + 1, forecast[1].year);
  assert.ok(forecast.every((year) => year.income > 0 && year.expenditure > 0));
  assert.ok(forecast[0].closingDebt < club.debt);
  assert.equal(forecast[0].closingBalance, club.balance + forecast[0].net);
  assert.equal(getClubFinancialForecast(career, club.id, 40).length, 10);
  const higherWages = structuredClone(career);
  const player = higherWages.players.find((item) => item.clubId === club.id)!;
  player.wage += 1_000;
  assert.ok(getClubFinancialForecast(higherWages)[0].expenditure > forecast[0].expenditure);
});

test("club forecasts budget weekly ground upkeep, facility maintenance and stadium insurance", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const baseline = getClubFinancialForecast(career, club.id, 1)[0].expenditureBreakdown;
  assert.ok(baseline.groundsMaintenance > 0);
  assert.ok(baseline.facilityMaintenance > 0);
  assert.ok(baseline.insurance > 0);

  const expandedGround = structuredClone(career);
  const expandedStadium = getClub(expandedGround).stadium;
  expandedStadium.trainingCentreLevel = (expandedStadium.trainingCentreLevel ?? 0) + 1;
  const expanded = getClubFinancialForecast(expandedGround, club.id, 1)[0].expenditureBreakdown;
  assert.ok(expanded.facilityMaintenance > baseline.facilityMaintenance, "an additional facility creates recurring upkeep");
  assert.ok(expanded.insurance > baseline.insurance, "an additional insured facility raises the annual premium");
});

test("away match operating statements charge recurring ground upkeep, facilities and insurance", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const firstTeamFixture = career.fixtures.find((fixture) => fixture.round === career.round && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId));
  assert.ok(firstTeamFixture, "the managed club has a fixture in the current round");
  if (firstTeamFixture.homeClubId === career.clubId) {
    [firstTeamFixture.homeClubId, firstTeamFixture.awayClubId] = [firstTeamFixture.awayClubId, firstTeamFixture.homeClubId];
  }

  const settled = playMatchday(career, 21_120);
  const statement = settled.finance.find((entry) => entry.label.startsWith("Away matchday") && entry.breakdown);
  assert.ok(statement, "the away fixture writes an itemized operating statement");
  const amounts = new Map(statement.breakdown!.map((item) => [item.label, item.amount]));
  assert.ok((amounts.get("Grounds & pitch maintenance") ?? 0) > 0);
  assert.ok((amounts.get("Stadium & facility maintenance") ?? 0) > 0);
  assert.ok((amounts.get("Stadium insurance") ?? 0) > 0);
  assert.equal(amounts.get("Matchday safety & transport") ?? 0, 0, "home crowd operations are not charged for an away match");
});

test("career editor safely changes individual player attributes on a 0–100 scale", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const player = career.players.find((item) => item.clubId === career.clubId && item.age >= 18)!;
  const originalPace = player.attributes!.pace;
  const boosted = editPlayerAttribute(career, player.id, "pace", 110);
  assert.equal(boosted.players.find((item) => item.id === player.id)?.attributes?.pace, 100);
  assert.equal(career.players.find((item) => item.id === player.id)?.attributes?.pace, originalPace, "editor changes never mutate the source career");
  const lowered = editPlayerAttribute(boosted, player.id, "pace", -8);
  assert.equal(lowered.players.find((item) => item.id === player.id)?.attributes?.pace, 0);
  assert.equal(editPlayerAttribute(lowered, player.id, "pace", Number.NaN), lowered, "invalid numbers are ignored");
  assert.equal(editPlayerAttribute(lowered, "missing-player", "pace", 50), lowered, "unknown player IDs are ignored");
});

test("ten-year club forecast assigns each transfer instalment to one calendar year", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  career.calendarDate = "2026-07-01";
  const buyer = getClub(career);
  const seller = career.clubs.find((club) => club.id !== buyer.id)!;
  career.transferInstallments = [{
    id: "annual-forecast-cross-year",
    playerId: "forecast-player",
    playerName: "Forecast Player",
    buyerClubId: buyer.id,
    sellerClubId: seller.id,
    installmentAmount: 100_000,
    finalInstallmentAmount: 100_000,
    installmentsRemaining: 12,
    nextDueDate: "2026-07-31",
  }];

  const withoutPlan = getClubFinancialForecast({ ...career, transferInstallments: [] }, buyer.id, 2);
  const buyerForecast = getClubFinancialForecast(career, buyer.id, 2);
  const sellerForecast = getClubFinancialForecast(career, seller.id, 2);
  assert.equal(buyerForecast[0].expenditure - withoutPlan[0].expenditure, 600_000, "six summer-to-year-end payments count in year one");
  assert.equal(buyerForecast[1].expenditure - withoutPlan[1].expenditure, 600_000, "the remaining six payments count in year two without repeating year one");

  const sellerWithoutPlan = getClubFinancialForecast({ ...career, transferInstallments: [] }, seller.id, 2);
  assert.equal(sellerForecast[0].income - sellerWithoutPlan[0].income, 600_000);
  assert.equal(sellerForecast[1].income - sellerWithoutPlan[1].income, 600_000);
});

test("five-season squad plan joins contract expiry, academy arrivals, wages and scheduled transfer cash", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const [contracted, expiring, ageing] = career.players.filter((player) => player.clubId === club.id && player.age >= 18).slice(0, 3);
  contracted.wage = 10_000;
  contracted.contractYears = 4;
  contracted.contractRole = "Star";
  contracted.contractTerms = { clubId: club.id, signedSeason: career.season, loyaltyPaidThroughSeason: career.season, agentFee: 0, appearanceBonus: 500, goalBonus: 0, assistBonus: 0, cleanSheetBonus: 0, loyaltyBonus: 6_000, annualWageRisePercent: 10, relegationWageDropPercent: 0, releaseClause: 0 };
  expiring.contractYears = 1;
  const academyPlayer = career.players.find((player) => player.clubId === club.id && player.age < 16)!;
  academyPlayer.age = 14;
  ageing.age = 32;
  ageing.contractYears = 5;
  career.transferInstallments = [{ id: "succession-instalment", playerId: contracted.id, playerName: contracted.name, buyerClubId: club.id, sellerClubId: "seller", installmentAmount: 125_000, finalInstallmentAmount: 125_000, installmentsRemaining: 2, nextDueDate: "2026-08-01" }];

  const agreed = getSquadSuccessionPlan(career);
  const flatGrowth = getSquadSuccessionPlan(career, club.id, 5, "3% annual growth");
  assert.equal(agreed.length, 5);
  assert.equal(agreed[0].season, career.season);
  assert.ok(agreed[1].weeklyWages > flatGrowth[1].weeklyWages, "a negotiated 10% wage rise differs from the 3% baseline");
  assert.ok(agreed[0].expiringContracts.some((item) => item.playerId === expiring.id));
  assert.ok(agreed[0].ageingCore.some((item) => item.playerId === ageing.id && item.age === 32));
  assert.ok(agreed[1].ageingCore.some((item) => item.playerId === ageing.id && item.age === 33));
  assert.ok(agreed[2].academyArrivals.some((item) => item.playerId === academyPlayer.id && item.age === 16));
  assert.equal(agreed[0].transferInstalments, 250_000);
  assert.equal(agreed[1].transferInstalments, 0);
  assert.equal(agreed[0].annualWages, agreed[0].weeklyWages * 52);
  assert.ok(agreed[0].knownCommitments >= agreed[0].annualWages + agreed[0].transferInstalments);
});

test("home ticket prices trade attendance against gate income using supporter sensitivity", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  club.ticketPrice = getStandardTicketPrice(club.reputation);
  club.supporterGroups = club.supporterGroups!.map((group) => ({ ...group, priceSensitivity: 100 }));
  const standardGate = estimateMatchdayGate(club);
  const higherPriceCareer = setHomeTicketPrice(career, Math.round(standardGate.ticketPrice * 1.8));
  const higherPriceClub = getClub(higherPriceCareer);
  const higherGate = estimateMatchdayGate(higherPriceClub);
  assert.equal(standardGate.ticketPrice, standardGate.baselinePrice);
  assert.ok(higherGate.ticketPrice > standardGate.ticketPrice);
  assert.ok(higherGate.attendance < standardGate.attendance, "price-sensitive groups reduce demand when prices rise");
  assert.ok(higherGate.gate < standardGate.gate, "a steep price increase can reduce total gate income");
  assert.ok(getClubFinancialForecast(higherPriceCareer)[0].income < getClubFinancialForecast(career)[0].income);
  assert.equal(getClub(setHomeTicketPrice(career, 100)).ticketPrice, 80, "home pricing stays within a supported range");
});

test("supporter groups keep manager and ownership approval separate across match and ticket decisions", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const managerBefore = getSupporterApproval(club, "manager");
  const ownerBefore = getSupporterApproval(club, "ownership");

  const raisedTicketCareer = setHomeTicketPrice(career, 80);
  const raisedTicketClub = getClub(raisedTicketCareer);
  assert.equal(getSupporterApproval(raisedTicketClub, "manager"), managerBefore, "a pricing decision changes opinion of ownership only");
  assert.ok(getSupporterApproval(raisedTicketClub, "ownership") < ownerBefore, "price-sensitive supporter groups reduce owner approval after a steep increase");

  const matchday = playMatchday(career, 1729);
  const afterMatchClub = getClub(matchday);
  const managedPlayedFixture = matchday.fixtures.find((fixture) => fixture.played && (fixture.homeClubId === matchday.clubId || fixture.awayClubId === matchday.clubId));
  assert.ok(managedPlayedFixture, "the managed club completes its scheduled league fixture");
  assert.ok(Number.isInteger(managedPlayedFixture.attendance) && managedPlayedFixture.attendance! <= getClub(matchday, managedPlayedFixture.homeClubId).stadium.capacity, "played league fixtures retain the estimated home gate within the ground's capacity");
  assert.ok(afterMatchClub.supporterGroups!.some((group) => group.managerApproval !== club.supporterGroups!.find((previous) => previous.id === group.id)!.managerApproval), "the manager's match result moves cohort approval even when the rounded overall percentage stays level");
  assert.equal(getSupporterApproval(afterMatchClub, "ownership"), ownerBefore, "a manager's result does not change the separate ownership rating");

  const legacy = JSON.parse(JSON.stringify(career)) as typeof career;
  for (const savedClub of legacy.clubs) {
    for (const group of savedClub.supporterGroups ?? []) {
      delete group.managerApproval;
      delete group.ownershipApproval;
    }
  }
  const migrated = getClub(normalizeCareer(legacy));
  assert.ok(migrated.supporterGroups?.every((group) => Number.isFinite(group.managerApproval) && Number.isFinite(group.ownershipApproval)), "older saves receive stable group-level approval values");
});

test("supporter generations grow locally and move young fans into the regular crowd each season", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  club.targetPosition = 100;
  const beginning = Object.fromEntries(club.supporterGroups!.map((group) => [group.id, group.followers]));
  career.round = getSeasonWeekCount(career) + 1;
  const next = beginNextSeason(career);
  const evolved = getClub(next);
  const groups = Object.fromEntries(evolved.supporterGroups!.map((group) => [group.id, group]));
  assert.ok(groups["under-25s"].followers < beginning["under-25s"], "some young fans age into the regular group");
  assert.ok(groups.regulars.followers > beginning.regulars, "graduating supporters join the match-going core");
  assert.ok(groups.families.followers > beginning.families, "a successful club grows its local family following");
  assert.ok(groups.heritage.averageAge > 64, "the older supporter cohort ages with the calendar");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(next)) as typeof next);
  assert.deepEqual(getClub(restored).supporterGroups, evolved.supporterGroups, "fan cohorts and aging survive career saves");
  assert.equal(restored.schemaVersion, 56);
});

test("legacy saves receive a seeded supporter base and sustainable ticket price", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const legacy = JSON.parse(JSON.stringify(career)) as typeof career;
  for (const legacyClub of legacy.clubs) {
    delete legacyClub.supporterGroups;
    delete legacyClub.ticketPrice;
    delete legacyClub.supporterInitiativeSeasons;
  }
  const restored = normalizeCareer(legacy);
  const club = getClub(restored);
  assert.equal(club.supporterGroups?.length, 10);
  assert.equal(club.ticketPrice, getStandardTicketPrice(club.reputation));
  assert.deepEqual(club.supporterInitiativeSeasons, {});
});

test("supporter programmes have real costs, cohort outcomes and a one-per-season limit", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const programme = SUPPORTER_INITIATIVES.find((item) => item.id === "family-matchday")!;
  const cost = getSupporterInitiativeCost(club, programme.id);
  const familyBefore = club.supporterGroups!.find((group) => group.id === "families")!;
  const gateBefore = estimateMatchdayGate(club).gate;
  const funded = fundSupporterInitiative(career, programme.id);
  const fundedClub = getClub(funded);
  const familyAfter = fundedClub.supporterGroups!.find((group) => group.id === "families")!;
  assert.equal(fundedClub.balance, club.balance - cost);
  assert.ok(familyAfter.followers > familyBefore.followers);
  assert.ok(familyAfter.loyalty > familyBefore.loyalty);
  assert.ok(estimateMatchdayGate(fundedClub).gate > gateBefore);
  assert.equal(fundedClub.supporterInitiativeSeasons?.[programme.id], funded.season);
  assert.ok(funded.news.some((item) => item.headline.includes("family matchday") && item.relatedClubIds?.includes(club.id)));
  assert.ok(funded.finance.some((item) => item.label.includes("Family matchday") && item.amount === -cost));
  const repeated = fundSupporterInitiative(funded, programme.id);
  assert.equal(getClub(repeated).balance, fundedClub.balance, "the same programme cannot be charged twice in one season");
});

test("clubs cannot commit to a supporter programme they cannot afford", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  getClub(career).balance = 0;
  const next = fundSupporterInitiative(career, "global-supporter-tour");
  assert.equal(getClub(next).balance, 0);
  assert.equal(getClub(next).supporterInitiativeSeasons?.["global-supporter-tour"], undefined);
});

test("ownership careers begin with a priced controlling stake and separate capital", () => {
  const career = createOwnershipCareer("Jordan Ellis", "WPR");
  const ownership = career.ownershipCareer!;
  const club = getClub(career);
  assert.equal(ownership.ownerName, "Jordan Ellis");
  assert.deepEqual(ownership.ownedClubIds, [career.clubId]);
  assert.ok(ownership.capital > 0, "the acquisition leaves investment capital in a separate owner account");
  assert.equal(ownership.history[0]?.kind, "Acquisition");
  assert.equal(ownership.history[0]?.amount, -getClubAcquisitionPrice(career, club.id));
  assert.ok(getClubMarketValue(career, club.id) > 0);
  assert.ok(getOwnershipNetWorth(career) > ownership.capital);
  assert.ok(career.news.some((item) => item.headline.includes("new owner") && item.relatedClubIds?.includes(club.id)));
  assert.equal(career.manager, club.staff?.find((person) => person.role === "First-Team Manager")?.name, "an owner career appoints an in-world manager");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(restored.ownershipCareer, ownership, "ownership portfolio state survives save normalization");
  assert.equal(restored.schemaVersion, 56);
});

test("owners can acquire clubs, invest capital, set manager mandates and sell holdings", () => {
  let career = createOwnershipCareer("Jordan Ellis", "WPR");
  const primaryClubId = career.clubId;
  const primaryLeagueId = getClub(career).leagueId;
  const sameCompetitionCandidate = career.clubs.filter((club) => club.leagueId === primaryLeagueId && !career.ownershipCareer!.ownedClubIds.includes(club.id)).sort((a, b) => getClubAcquisitionPrice(career, a.id) - getClubAcquisitionPrice(career, b.id))[0];
  assert.ok(sameCompetitionCandidate, "the active league has another club for the ownership-conflict check");


  assert.equal(getOwnershipTakeoverReadiness(career).ready, false, "a new owner must first prove their stewardship");
  assert.strictEqual(startOwnershipDueDiligence(career, sameCompetitionCandidate.id), career, "an immediate second-club purchase is blocked before due diligence");
  career = structuredClone(career);
  career.season = 4;
  career.ownershipCareer!.lastAcquisitionSeason = 1;
  career.ownershipCareer!.lastReviewedSeason = 3;
  career.ownershipCareer!.reputation = 70;
  career.ownershipCareer!.capital = 1_000_000_000_000; // Represents committed consortium backing after the stewardship period.
  const ownership = career.ownershipCareer!;
  assert.equal(getOwnershipTakeoverReadiness(career).ready, true, "three reviewed seasons and a good owner record unlock expansion");
  assert.ok(!acquireOwnershipClub(career, sameCompetitionCandidate.id).ownershipCareer!.ownedClubIds.includes(sameCompetitionCandidate.id), "a direct takeover cannot bypass the offer process");

  assert.strictEqual(startOwnershipDueDiligence(career, sameCompetitionCandidate.id), career, "a second domestic club is blocked");
  career = loadOwnershipMarketCountry(career, "Spain");
  const candidate = career.clubs.find(c => c.country === "Spain")!;
  assert.ok(candidate, "a foreign club can be loaded for acquisition");
  const askingPriceForeign = getClubAcquisitionPrice(career, candidate.id);
  career = startOwnershipDueDiligence(career, candidate.id);
  const beforeDueDiligence = ownership.capital;
  assert.equal(career.ownershipCareer!.takeoverProposal?.status, "review");
  assert.ok(career.ownershipCareer!.capital < beforeDueDiligence, "due diligence is funded before any bid is submitted");
  const proposal = career.ownershipCareer!.takeoverProposal!;
  const purchasePrice = Math.ceil(askingPriceForeign * 1.3 / 100_000) * 100_000;
  const loanAmount = Math.floor(Math.min(purchasePrice * 0.2, getOwnershipBorrowingLimit(career, purchasePrice)) / 100_000) * 100_000;
  assert.ok(loanAmount > 0, "an established, reputable owner receives a secured lending offer");
  career = submitOwnershipTakeoverOffer(career, purchasePrice, loanAmount);
  assert.equal(career.ownershipCareer!.takeoverProposal?.status, "accepted", "the seller accepts a properly funded, serious offer");
  assert.equal(career.ownershipCareer!.takeoverProposal?.loanAmount, loanAmount, "the accepted proposal saves its financing structure");
  const acceptedLoanTerms = getOwnershipTakeoverLoanTerms(career, career.ownershipCareer!.takeoverProposal!);
  career.ownershipCareer!.reputation = 66;
  assert.notEqual(getOwnershipLoanTerms(career, candidate.id, loanAmount).annualInterestRate, acceptedLoanTerms.annualInterestRate, "changing owner reputation would change a fresh quote");
  assert.strictEqual(acquireOwnershipClub(career, candidate.id), career, "seller acceptance alone cannot bypass league approval");
  career = reviewOwnershipTakeover(career);
  assert.equal(career.ownershipCareer!.takeoverProposal?.approval?.status, "approved", "the league approves a funded takeover in a separate competition");
  const beforeCompletion = career.ownershipCareer!.capital;
  const transactionFee = Math.ceil(purchasePrice * 0.025 / 100_000) * 100_000;
  const loanTerms = getOwnershipTakeoverLoanTerms(career, career.ownershipCareer!.takeoverProposal!);
  career = acquireOwnershipClub(career, candidate.id);
  assert.ok(career.ownershipCareer!.ownedClubIds.includes(candidate.id));
  assert.equal(career.ownershipCareer!.capital, beforeCompletion - (purchasePrice - loanAmount) - transactionFee);
  assert.equal(getOwnershipOutstandingDebt(career), loanAmount, "secured acquisition borrowing is saved as portfolio debt");
  assert.equal(career.ownershipCareer!.loans?.[0].annualInterestRate, loanTerms.annualInterestRate);
  assert.equal(getOwnershipNetWorth(career), career.ownershipCareer!.capital + career.ownershipCareer!.ownedClubIds.reduce((sum, clubId) => sum + getClubMarketValue(career, clubId), 0) - loanAmount);
  assert.equal(career.ownershipCareer!.lastAcquisitionSeason, career.season, "a new acquisition restarts the stewardship period");
  assert.equal(getOwnershipTakeoverReadiness(career).ready, false, "a further takeover needs a fresh stewardship record");

  const primary = getClub(career, primaryClubId);
  const cashBefore = primary.balance;
  const allocationBefore = primary.transferBudget;
  const ownerCapitalBefore = career.ownershipCareer!.capital;
  career = investOwnerCapital(career, primaryClubId, 2_000_000);
  assert.equal(getClub(career, primaryClubId).balance, cashBefore + 2_000_000);
  assert.equal(getClub(career, primaryClubId).transferBudget, allocationBefore + 800_000);
  assert.equal(career.ownershipCareer!.capital, ownerCapitalBefore - 2_000_000);
  assert.ok(career.news.some((item) => item.headline.includes("receive new owner investment")));

  const target = primary.targetPosition === 1 ? 2 : 1;
  career = setOwnershipMandate(career, primaryClubId, target);
  assert.equal(getClub(career, primaryClubId).targetPosition, target);
  assert.equal(career.ownershipCareer!.mandates[primaryClubId], target);
  const saleProceeds = Math.floor(getClubMarketValue(career, candidate.id) * 0.9 / 100_000) * 100_000;
  const capitalBeforeSale = career.ownershipCareer!.capital;
  career = sellOwnershipClub(career, candidate.id);
  assert.ok(!career.ownershipCareer!.ownedClubIds.includes(candidate.id));
  assert.equal(career.ownershipCareer!.capital, capitalBeforeSale + saleProceeds - loanAmount, "a sale settles the acquired club's secured debt before crediting the owner");
  assert.equal(getOwnershipOutstandingDebt(career), 0, "selling the financed club clears its associated loan");
  assert.equal(career.ownershipCareer!.loans?.[0].status, "repaid");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(restored.ownershipCareer, career.ownershipCareer);
});

test("owner careers leave team selection and tactics to the appointed manager", () => {
  const ownerCareer = createOwnershipCareer("Jordan Ellis", "WPR");
  const club = getClub(ownerCareer);
  const initialAIPressure = club.aiTactics!.managerPressure;
  const alteredOwnerChoices = structuredClone(ownerCareer);
  const weakestEleven = alteredOwnerChoices.players
    .filter((player) => player.clubId === alteredOwnerChoices.clubId && player.age >= 16)
    .sort((first, second) => first.overall - second.overall || first.id.localeCompare(second.id))
    .slice(0, 11)
    .map((player) => player.id);
  assert.equal(weakestEleven.length, 11);
  alteredOwnerChoices.lineup = weakestEleven;
  alteredOwnerChoices.formation = "3-5-2";
  alteredOwnerChoices.style = "High press";
  alteredOwnerChoices.mentality = "Attacking";
  alteredOwnerChoices.pressingIntensity = 100;
  alteredOwnerChoices.defensiveLine = 100;
  alteredOwnerChoices.teamTalk = "Demanding";
  alteredOwnerChoices.pressure = 100;
  club.managerSackingPoint = 35;

  for (const seed of [91_501, 91_502, 91_503]) {
    const managedResult = playMatchday(structuredClone(ownerCareer), seed);
    const ownerResult = playMatchday(structuredClone(alteredOwnerChoices), seed);
    const first = managedResult.fixtures.find((fixture) => fixture.round === 1 && [fixture.homeClubId, fixture.awayClubId].includes(ownerCareer.clubId))!;
    const second = ownerResult.fixtures.find((fixture) => fixture.id === first.id)!;
    assert.deepEqual([second.homeGoals, second.awayGoals], [first.homeGoals, first.awayGoals], "editing hidden manager-only choices must not alter an owner-controlled club's AI result");
    assert.ok(ownerResult.lastReport?.fixtureId === first.id, "owners receive a report of the match managed by their staff");
    assert.equal(ownerResult.unemployed, false, "poor manager-pressure values cannot dismiss the owner from their role");
    assert.ok(ownerResult.clubs.find((item) => item.id === ownerResult.clubId)!.aiTactics!.managerPressure !== initialAIPressure, "the appointed manager's own pressure responds to the result");
  }
});

test("ownership mandates receive a saved annual performance review", () => {
  let career = createOwnershipCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  career = setOwnershipMandate(career, club.id, getCurrentLeague(career).clubs);
  const ownerCapitalBeforeService = career.ownershipCareer!.capital;
  career.ownershipCareer!.loans = [{
    id: "test-owner-loan",
    clubId: club.id,
    clubName: club.name,
    originalAmount: 100_000,
    outstandingBalance: 100_000,
    annualInterestRate: 0.1,
    annualPrincipalPayment: 100_000,
    termSeasonsRemaining: 1,
    issuedSeason: 1,
    lastServicedSeason: 0,
    status: "current",
  }];
  const expectedLoanPayment = 110_000;
  for (const fixture of career.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.round = getSeasonWeekCount(career) + 1;
  const reviewed = beginNextSeason(career);
  const ownership = reviewed.ownershipCareer!;
  assert.equal(ownership.capital, ownerCapitalBeforeService - expectedLoanPayment, "scheduled principal and interest are paid from separate owner capital");
  assert.equal(getOwnershipOutstandingDebt(reviewed), 0, "the final scheduled payment clears portfolio debt");
  assert.equal(ownership.loans?.[0].status, "repaid");
  assert.ok(ownership.history.some((event) => event.kind === "Debt service" && event.amount === -expectedLoanPayment));
  assert.equal(ownership.lastReviewedSeason, 1);
  assert.ok(ownership.history.some((event) => event.kind === "Season review" && event.clubId === club.id && event.detail.includes("met the objective")));
  assert.ok(reviewed.news.some((item) => item.headline.includes("ownership review") && item.relatedClubIds?.includes(club.id)));
});

test("manager contract payroll appears in the forecast without double-charging the club's staff manager", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const contract = career.managerContract!;
  const staffManagerWage = club.staff?.find((person) => person.role === "First-Team Manager")?.wage ?? 0;
  assert.equal(contract.clubId, club.id);
  assert.equal(contract.startSeason, career.season);
  assert.equal(contract.targetPosition, club.targetPosition);
  assert.ok(contract.weeklyWage > 0);
  assert.deepEqual(career.managerCareerHistory?.[0].contract, contract);

  const withoutUserContract = structuredClone(career);
  withoutUserContract.managerContract = null;
  const forecastWithContract = getClubFinancialForecast(career)[0];
  const forecastWithoutContract = getClubFinancialForecast(withoutUserContract)[0];
  assert.equal(
    forecastWithContract.expenditure - forecastWithoutContract.expenditure,
    (contract.weeklyWage - staffManagerWage) * getCurrentLeague(career).rounds,
    "the user manager's deal replaces the existing staff manager's salary",
  );
});

test("stadium assets have safe defaults, distinct commercial designs and priced layout changes", () => {
  const plan = defaultFacilityPlan();
  assert.deepEqual(Object.keys(plan).sort(), Object.keys(FACILITY_DESIGNS).sort());
  assert.deepEqual(plan.trainingPitches, { style: "Natural grass complex", size: "Standard", location: "north" });
  assert.equal(normalizeFacilityPlan({ hotel: { style: "not a hotel", size: "Huge" as never, location: "moon" as never } }).hotel.style, "Boutique brick");
  assert.ok(facilityBuildFactor({ style: "City glass tower", size: "Flagship", location: "south" }) > facilityBuildFactor({ style: "Boutique brick", size: "Compact", location: "south" }));
  assert.ok(facilityRevenueFactor({ style: "City glass tower", size: "Flagship", location: "south" }) > facilityRevenueFactor({ style: "Boutique brick", size: "Compact", location: "south" }));
  assert.ok(facilityLayoutChangeCost(1_000_000, plan.hotel, { ...plan.hotel, location: "north" }) > 0);
  assert.ok(facilityLayoutChangeCost(1_000_000, plan.hotel, { ...plan.hotel, position: { x: 38, z: -52 } }) > 0, "moving a built facility adds a site refit cost");
  assert.equal(facilitySiteHasCollision({ key: "hotel", x: 0, z: 0, width: 20, depth: 14 }, [{ key: "restaurant", x: 10, z: 0, width: 18, depth: 12 }]), true);
  assert.equal(facilitySiteHasCollision({ key: "hotel", x: 0, z: 0, width: 20, depth: 14 }, [{ key: "restaurant", x: 40, z: 0, width: 18, depth: 12 }]), false);
  assert.deepEqual(normalizeFacilityPlan({ carPark: { ...plan.carPark, position: { x: 1500, z: -1500 } } }).carPark.position, { x: 1200, z: -1200 });
  assert.equal(new Set(STAND_DESIGN_OPTIONS.map((option) => option.id)).size, STAND_DESIGN_OPTIONS.length);
  assert.ok(STAND_DESIGN_OPTIONS.some((option) => option.id === "matched-bowl-corner" && option.profile === "corner"), "the stand library provides a corner that matches the adjoining bowl");
  assert.ok(CORNER_STAND_DESIGN_OPTIONS.some((option) => option.id === "matched-bowl-corner"), "the matching style is selectable in the corner-specific design menu");
  assert.ok(Object.values(defaultStandDesigns("Civic colonnade", "club-corner-test")).every((design) => design !== "matched-bowl-corner"), "the dedicated corner design is not offered as a straight stand");
  assert.ok(STAND_DESIGN_OPTIONS.some((option) => option.profile === "giant-end"), "the library includes a deep single-tier terrace wall");
  assert.ok(STAND_DESIGN_OPTIONS.length >= 18, "stadium stand catalog has broad structural variety");
  assert.equal(STAND_DESIGN_OPTIONS.find((option) => option.id === "deep-bowl-four-tier")?.preferredTiers, 4);
  assert.equal(STAND_DESIGN_OPTIONS.find((option) => option.id === "open-bank-terrace")?.preferredTiers, 1);
  assert.ok(STAND_DESIGN_OPTIONS.every((option) => option.cost >= 1_500_000), "every new stand begins at a multi-million construction scale");
  assert.ok(STAND_DESIGN_OPTIONS.every((option) => getStandBuildCost(option.id, 1, 5_000) >= 1_200_000), "even compact lower-league grounds pay a million-plus price to build a new stand");
  assert.ok(getStandBuildCost("deep-bowl-four-tier", 4) > getStandBuildCost("deep-bowl-four-tier", 3));
  assert.ok(getStandBuildCost("deep-bowl-four-tier", 3) > getStandBuildCost("deep-bowl-four-tier", 2));
  assert.ok(getStandBuildCost("deep-bowl-four-tier", 2) > getStandBuildCost("deep-bowl-four-tier", 1));
  assert.ok(getStandBuildCost("deep-bowl-four-tier", 4, 60_000) > getStandBuildCost("deep-bowl-four-tier", 4, 8_000), "large grounds require a larger stand construction budget");
  assert.ok(getStandTierChangeCost("deep-bowl-four-tier", 3, 4) > getStandTierChangeCost("deep-bowl-four-tier", 1, 2), "higher tiers have rising construction costs");
  assert.ok(getStandTierChangeCost("deep-bowl-four-tier", 4, 3) > 0, "removing a tier still includes demolition cost");
  assert.ok(STAND_STRUCTURES["giant-end"].rowFactor > STAND_STRUCTURES.terrace.rowFactor * 2, "the single-tier terrace wall has visibly deeper seating geometry");
  assert.ok(standCapacityFactor("terrace-wall") > standCapacityFactor("compact-terrace") * 2, "a giant end stand increases ground capacity when selected");
  assert.ok(STAND_STRUCTURES.ribbon.overhang > STAND_STRUCTURES.heritage.overhang * 3, "floating ribbon canopies differ from heritage roofs");
  const defaultFacades = defaultStandFacades(defaultStandDesigns());
  assert.notEqual(defaultFacades.west, "Curtain glass", "the default exterior is not mostly see-through");
  const stadium = { ...getClub(createCareer("Taylor Reed", "WPR")).stadium, hotelLevel: 1, facilityPlan: plan };
  const glassHotel = { ...stadium, facilityPlan: { ...plan, hotel: { style: "City glass tower", size: "Flagship" as const, location: "south" as const } } };
  assert.ok(estimateStadiumCommercialIncome(glassHotel, 65) > estimateStadiumCommercialIncome(stadium, 65));
  const standBusinesses = { ...stadium, standFrontages: { north: "Club superstore" as const, east: "Restaurant" as const, south: "None" as const, west: "Supporters bar" as const } };
  assert.ok(estimateStadiumCommercialIncome(standBusinesses, 65) > estimateStadiumCommercialIncome(stadium, 65), "built-in stand businesses produce matchday revenue");
});

test("matched stadium corners step cleanly between adjoining stand heights", () => {
  assert.deepEqual(getMatchedCornerTierBands(3, 3), [{ startProgress: 0, endProgress: 1, tierCount: 3 }]);
  assert.deepEqual(getMatchedCornerTierBands(1, 4).map((band) => band.tierCount), [1, 2, 3, 4]);
  assert.deepEqual(getMatchedCornerTierBands(4, 1).map((band) => band.tierCount), [4, 3, 2, 1]);

  for (let first = 1; first <= 4; first += 1) {
    for (let second = 1; second <= 4; second += 1) {
      const bands = getMatchedCornerTierBands(first, second);
      assert.equal(bands[0].startProgress, 0);
      assert.equal(bands.at(-1)?.endProgress, 1);
      assert.equal(bands[0].tierCount, first);
      assert.equal(bands.at(-1)?.tierCount, second);
      for (let index = 0; index < bands.length; index += 1) {
        assert.ok(bands[index].endProgress > bands[index].startProgress, "every deck band has a visible span");
        assert.ok(bands[index].tierCount >= 1 && bands[index].tierCount <= 4);
        if (index > 0) assert.equal(bands[index - 1].endProgress, bands[index].startProgress, "adjacent deck bands meet without a gap");
      }
    }
  }
});

test("generated English grounds get smaller down the pyramid while legacy lower-league giants remain", () => {
  const averageCapacity = (leagueId: string) => {
    const leagueClubs = ENGLISH_CLUB_SEEDS.filter((club) => club.leagueId === leagueId);
    return leagueClubs.reduce((sum, club) => sum + club.capacity, 0) / leagueClubs.length;
  };
  const averages = ["premier", "championship", "league-one", "league-two", "national"].map(averageCapacity);
  assert.ok(averages.every((capacity, index) => index === 0 || capacity < averages[index - 1]), "average ground size descends at each national tier");
  assert.ok(averageCapacity("national-north") < averageCapacity("national"));
  assert.ok(averageCapacity("national-south") < averageCapacity("national"));
  assert.ok(ENGLISH_CLUB_SEEDS.find((club) => club.short === "MCA")!.capacity > 20_000, "Manchester Exchange stays a fallen giant with a large historic ground");
  assert.ok(ENGLISH_CLUB_SEEDS.find((club) => club.short === "RCB")!.capacity > 18_000, "Birmingham Borough retains its oversized legacy stadium");
  assert.ok(ENGLISH_CLUB_SEEDS.filter((club) => club.leagueId === "national-south").some((club) => club.capacity < 5_000), "regional clubs include properly compact grounds");
  assert.equal(new Set(ENGLISH_CLUB_SEEDS.map((club) => club.city.toLocaleLowerCase("en"))).size, ENGLISH_CLUB_SEEDS.length, "English clubs use distinct towns and cities rather than repeating the same place");
  assert.ok(ENGLISH_CLUB_SEEDS.every((club) => club.name.includes(club.city)), "each English club identity keeps its town or city visible");
  assert.ok(ENGLISH_CLUB_SEEDS.every((club) => club.name.startsWith(`${club.city} `)), "club names should put the town or city first");
  for (const league of ENGLISH_LEAGUES) {
    const clubs = ENGLISH_CLUB_SEEDS.filter((club) => club.leagueId === league.id);
    const namingForms = new Set(clubs.map((club) => club.name.split(club.city).join("{city}").toLocaleLowerCase("en").replace(/\s+/g, " ").trim()));
    assert.ok(namingForms.size >= Math.min(8, Math.ceil(league.clubs / 2)), `${league.name} should retain varied fictional naming forms`);
  }
  assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === "Sunderland" && club.name === "Sunderland Wearside"));
  assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === "Reading" && club.name === "Reading Vale"));
  assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === "Grimsby" && club.name === "Grimsby Mariners"), "Grimsby uses a fictional name instead of Grimsby Town");
  for (const city of ["London", "Manchester", "Liverpool", "Birmingham", "Bradford", "Blackpool", "Brighton", "Exeter"]) {
    assert.ok(ENGLISH_CLUB_SEEDS.some((club) => club.city === city), `${city} should be represented in the English pyramid`);
  }
  assert.ok(ENGLISH_CLUB_SEEDS.every((club) => !isKnownRealEnglishClubName(club.name)), "fictional clubs should not reuse known real English club names");
});

test("goalkeeper ability uses only goalkeeping attributes", () => {
  const attributes = { pace: 30, shooting: 30, passing: 30, dribbling: 30, defending: 30, physical: 30, vision: 30, crossing: 30, finishing: 30, tackling: 30, strength: 30, stamina: 30, reactions: 70, handling: 70, positioning: 70, composure: 30, kicking: 70, jumping: 70, commandOfArea: 70, shotStopping: 70, reflexes: 70, communication: 70 };
  const player = { overall: 90, position: "GK" as const, attributes };
  assert.equal(playerFootballQuality(player), 70);
  assert.equal(playerFootballQuality({ ...player, overall: 99, attributes: { ...attributes, shooting: 99, dribbling: 99, finishing: 99 } }), 70);
  assert.ok(playerFootballQuality({ ...player, attributes: { ...attributes, handling: 90, reflexes: 90 } }) > 70);
});

test("players receive stable detailed positions with realistic adjacent roles", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const players = career.players.filter((player) => player.clubId === career.clubId && player.age >= 16);
  const detailed = players.map((player) => ({ player, positions: getPlayerDetailedPositions(player) }));
  assert.ok(detailed.every(({ positions }) => positions.length >= 1 && positions.length <= 4), "each player has one to four credible detailed roles");
  assert.ok(detailed.filter(({ player }) => player.position === "GK").every(({ positions }) => positions.length === 1 && positions[0].position === "GK"), "goalkeepers are not assigned outfield roles");
  assert.ok(detailed.filter(({ player }) => player.position === "DEF").every(({ positions }) => positions.some(({ position }) => ["DC", "DL", "DR"].includes(position))), "defenders receive centre or full-back positions");
  assert.ok(detailed.some(({ positions }) => positions.length > 1), "compatible secondary positions are available");
  assert.deepEqual(getPlayerDetailedPositions(players[0]), getPlayerDetailedPositions(players[0]), "the same saved player always receives the same position assessment");
});

test("selection, renewals, free-agent signings and sponsor offers change career data", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const substitute = career.players.find((player) => player.clubId === career.clubId && !career.lineup.includes(player.id))!;
  const selected = setPlayerSelection(career, substitute.id);
  assert.ok(selected.lineup.includes(substitute.id));
  assert.equal(selected.lineup.length, 11);

  const slotCareer = createCareer("Alex Morgan", "WPR");
  const slot = getFormationSlots(slotCareer.formation).findIndex((position) => position === "DEF");
  const outgoing = slotCareer.players.find((player) => player.id === slotCareer.lineup[slot])!;
  const incoming = slotCareer.players.find((player) => player.clubId === slotCareer.clubId && player.age >= 16 && !slotCareer.lineup.includes(player.id))!;
  const slotted = setPlayerInLineupSlot(slotCareer, slot, incoming.id);
  assert.equal(slotted.lineup[slot], incoming.id, "the selected player is placed directly into the chosen shirt");
  assert.ok(!slotted.lineup.includes(outgoing.id), "an unselected player replaces the player in the chosen shirt");
  assert.equal(slotted.lineup.length, 11);
  const movedStarter = slotCareer.players.find((player) => player.id === slotCareer.lineup[0])!;
  const swapped = setPlayerInLineupSlot(slotCareer, slot, movedStarter.id);
  assert.equal(swapped.lineup[slot], movedStarter.id, "a starter can be moved to a different shirt");
  assert.equal(swapped.lineup[0], outgoing.id, "an already selected player swaps the displaced starter to their former shirt");
  assert.equal(setPlayerInLineupSlot(slotCareer, -1, incoming.id), slotCareer, "invalid lineup slots do not mutate the career");

  assert.ok(calculatePlayerMarketValue(90, 94, 26) >= 150_000_000, "the world's best ratings carry a £150m+ valuation");
  assert.ok(calculatePlayerMarketValue(85, 89, 26) >= 80_000_000 && calculatePlayerMarketValue(85, 89, 26) < 150_000_000, "world-class ratings sit in the £80m–£150m band");
  assert.ok(calculatePlayerMarketValue(75, 80, 26) >= 20_000_000 && calculatePlayerMarketValue(75, 80, 26) < 80_000_000, "quality ratings sit in the £20m–£80m band");
  assert.ok(calculatePlayerMarketValue(65, 70, 26) >= 1_000_000 && calculatePlayerMarketValue(65, 70, 26) < 20_000_000, "good ratings sit in the £1m–£20m band");
  assert.ok(calculatePlayerMarketValue(50, 55, 26) >= 50_000 && calculatePlayerMarketValue(50, 55, 26) <= 1_000_000, "average ratings stay below £1m");

  const player = career.players.find((item) => item.clubId === career.clubId)!;
  const renewed = renewContract(career, player.id);
  assert.ok(renewed.players.find((item) => item.id === player.id)!.contractYears >= 3);
  assert.ok(renewed.players.find((item) => item.id === player.id)!.wage > player.wage);

  const freeAgent = career.players.find((item) => item.clubId === null)!;
  assert.equal(buyPlayer(career, freeAgent.id, 0), career, "players must be scouted before a signing");
  const report = advanceCareerDays(scoutPlayer(career, freeAgent.id), 14);
  assert.ok(Math.abs((getScoutingReport(report, freeAgent.id)?.currentAbility ?? 0) - freeAgent.overall) <= 10);
  const signed = buyPlayer(report, freeAgent.id, 0);
  assert.equal(signed.players.find((item) => item.id === freeAgent.id)!.clubId, career.clubId);
  assert.equal(signed.players.find((item) => item.id === freeAgent.id)!.contractYears, 3);

  const offered = sponsorProposal(career);
  assert.ok(getClub(offered).sponsorOffer);
  const accepted = acceptSponsor(offered);
  assert.equal(getClub(accepted).sponsor, getClub(offered).sponsorOffer?.name ?? "Morrow Works");
  assert.ok(getClub(accepted).sponsorAnnual > 0);
});

test("playing players out of position lowers tactical fit without changing their ability rating", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const slots = getFormationSlots(career.formation);
  const goalkeeperSlot = slots.findIndex((position) => position === "GK");
  const forwardSlot = slots.findIndex((position) => position === "FWD");
  const goalkeeper = career.players.find((player) => player.id === career.lineup[goalkeeperSlot])!;
  const originalOverall = goalkeeper.overall;
  const balancedReport = getLineupPositionReport(career);
  assert.equal(balancedReport.averageFit, 100);
  assert.equal(balancedReport.outOfPosition, 0);
  assert.equal(balancedReport.matchPenalty, 0);

  const improvised = setPlayerInLineupSlot(career, forwardSlot, goalkeeper.id);
  const improvisedReport = getLineupPositionReport(improvised);
  const keeperAssessment = improvisedReport.players.find((player) => player.playerId === goalkeeper.id)!;
  assert.equal(improvised.players.find((player) => player.id === goalkeeper.id)!.overall, originalOverall);
  assert.equal(keeperAssessment.naturalPosition, "GK");
  assert.equal(keeperAssessment.assignedPosition, "FWD");
  assert.ok(keeperAssessment.fit < 100);
  assert.ok(improvisedReport.averageFit < balancedReport.averageFit);
  assert.ok(improvisedReport.outOfPosition >= 2, "the displaced forward also needs to cover the goalkeeper slot");
  assert.ok(improvisedReport.matchPenalty > 0, "an improvised lineup has a measurable team-level match penalty");
});

test("a tactical zone such as RW contributes detailed positional fit and match penalty", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const forwardSlot = getFormationSlots(career.formation).findIndex((position) => position === "FWD");
  const forward = career.players.find((player) => player.id === career.lineup[forwardSlot])!;
  forward.detailedPositionProficiency = { ST: 90, RW: 60 };

  const naturalReport = getLineupPositionReport(career);
  const movedCareer = { ...career, tacticalPositionAssignments: { [forward.id]: "RW" as const } };
  const movedReport = getLineupPositionReport(movedCareer);
  const movedAssessment = movedReport.players.find((item) => item.playerId === forward.id)!;

  assert.equal(naturalReport.matchPenalty, 0, "the player's broad forward slot remains a natural fit");
  assert.equal(movedAssessment.detailedPosition, "RW");
  assert.equal(movedAssessment.detailedFit, 60);
  assert.equal(movedAssessment.fit, 60);
  assert.ok(movedAssessment.mismatchSeverity > 0, "limited winger familiarity creates a team performance cost");
  assert.ok(movedReport.matchPenalty > naturalReport.matchPenalty);
  assert.equal(movedCareer.players.find((player) => player.id === forward.id)?.overall, forward.overall, "a tactical move does not change player ability");
});

test("a selling club counters, then records an agreed player transfer and negotiated deal", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const target = career.players.find((item) => item.age >= 18 && item.clubId !== null && item.clubId !== career.clubId && item.value < 500_000)!;
  assert.ok(getTransferDemand(career, target.id), "unscouted players can be approached");
  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const demand = getTransferDemand(report, target.id)!;
  assert.ok(demand.fee > 0);
  const tightBudget = structuredClone(report);
  getClub(tightBudget).transferBudget = 0;
  assert.equal(negotiateTransferOffer(tightBudget, target.id, demand).status, "rejected");
  assert.equal(tightBudget.players.find((item) => item.id === target.id)?.clubId, target.clubId);
  const buyer = getClub(report);
  buyer.transferBudget = Math.max(buyer.transferBudget, demand.fee + 100_000);
  buyer.balance = Math.max(buyer.balance, demand.fee + demand.signingBonus + 100_000);
  const seller = getClub(report, target.clubId!);
  const sellerBalance = seller.balance;
  const buyerBalance = buyer.balance;
  const lowOffer = { ...demand, fee: Math.floor(demand.fee * 0.8 / 1_000) * 1_000 };
  const counter = negotiateTransferOffer(report, target.id, lowOffer);
  assert.equal(counter.status, "countered");
  assert.equal(counter.career, report, "the selling club's counter leaves personal negotiations untouched");
  assert.equal(report.agentInteractions?.length ?? 0, 0, "the original save remains unchanged");
  assert.ok(counter.counterOffer!.fee > lowOffer.fee);

  const completed = negotiateTransferOffer(report, target.id, counter.counterOffer!);
  assert.equal(completed.status, "accepted", completed.message);
  const signed = completed.career.players.find((item) => item.id === target.id)!;
  assert.equal(signed.clubId, report.clubId);
  assert.equal(signed.wage, demand.weeklyWage);
  assert.equal(signed.contractYears, demand.years);
  assert.equal(signed.contractRole, demand.squadRole);
  assert.equal(getClub(completed.career).balance, buyerBalance - demand.fee - demand.signingBonus - (demand.agentFee ?? 0));
  assert.equal(getClub(completed.career, seller.id).balance, sellerBalance + demand.fee);
  assert.ok(completed.career.transferHistory?.some((move) => move.playerId === target.id && move.fee === demand.fee && move.toClubId === report.clubId));
  assert.ok(completed.career.finance.some((entry) => entry.label === "Transfer fee · " + target.name && entry.amount === -demand.fee));
  assert.ok(completed.career.finance.some((entry) => entry.label === "Signing bonus · " + target.name && entry.amount === -demand.signingBonus));
  assert.equal(signed.clubHistory?.at(-1)?.clubId, report.clubId);
  assert.ok(completed.career.news[0].headline.includes("joins"));
});

test("transfer instalments reserve the full fee and settle monthly into both clubs' accounts", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const target = career.players.find((item) => item.age >= 18 && item.clubId !== null && item.clubId !== career.clubId && item.value < 500_000)!;
  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const demand = getTransferDemand(report, target.id)!;
  const buyer = getClub(report);
  const seller = getClub(report, target.clubId!);
  const upfrontPercent = 25;
  const upfront = Math.round(demand.fee * upfrontPercent / 100);
  buyer.transferBudget = demand.fee + 100_000;
  buyer.balance = upfront + demand.signingBonus + (demand.agentFee ?? 0) + 1_000;
  const buyerOpeningBalance = buyer.balance;
  const sellerOpeningBalance = seller.balance;
  const result = negotiateTransferOffer(report, target.id, { ...demand, upfrontPercent, installments: 3 });
  assert.equal(result.status, "accepted", result.message);
  const plan = result.career.transferInstallments?.[0];
  assert.ok(plan, "the deferred part is saved as an installment plan");
  assert.equal(getClub(result.career).balance, buyerOpeningBalance - upfront - demand.signingBonus - (demand.agentFee ?? 0));
  assert.equal(getClub(result.career, seller.id).balance, sellerOpeningBalance + upfront);
  assert.equal(result.career.transferHistory?.at(-1)?.fee, demand.fee, "the full agreed amount is retained in transfer history");
  assert.equal(result.career.transferHistory?.at(-1)?.deferredFee, demand.fee - upfront);
  const beforeForecast = getClubFinancialForecast({ ...result.career, transferInstallments: [] }, buyer.id, 1)[0];
  const withForecast = getClubFinancialForecast(result.career, buyer.id, 1)[0];
  assert.equal(withForecast.expenditure - beforeForecast.expenditure, demand.fee - upfront, "future installments are included in the annual cash forecast");
  const sellerForecastWithout = getClubFinancialForecast({ ...result.career, transferInstallments: [] }, seller.id, 1)[0];
  const sellerForecastWith = getClubFinancialForecast(result.career, seller.id, 1)[0];
  assert.equal(sellerForecastWith.income - sellerForecastWithout.income, demand.fee - upfront, "the selling club forecast includes the scheduled receipts");

  const paid = advanceCareerDays(result.career, 30);
  const installment = plan.installmentAmount;
  assert.ok(paid.players !== result.career.players, "weekly training copies the player database before changing it");
  assert.equal(getClub(paid).balance, buyerOpeningBalance - upfront - demand.signingBonus - (demand.agentFee ?? 0) - installment);
  assert.equal(getClub(paid, seller.id).balance, sellerOpeningBalance + upfront + installment);
  assert.equal(getClub(result.career).balance, buyerOpeningBalance - upfront - demand.signingBonus - (demand.agentFee ?? 0), "installment settlement leaves the source career balance unchanged");
  assert.equal(getClub(result.career, seller.id).balance, sellerOpeningBalance + upfront, "installment settlement leaves the source seller balance unchanged");
  assert.equal(paid.transferInstallments?.[0].installmentsRemaining, 2);
  assert.equal(result.career.transferInstallments?.[0].installmentsRemaining, 3, "installment settlement does not mutate the source schedule");
  assert.ok(!result.career.finance.some((entry) => entry.label === `Transfer instalment · ${target.name}`), "finance entries are copied before settlement");
  assert.ok(paid.finance.some((entry) => entry.label === `Transfer instalment · ${target.name}` && entry.amount === -installment));
  assert.equal(normalizeCareer(paid).transferInstallments?.[0].installmentsRemaining, 2, "the remaining schedule survives career normalization");
});

test("free-agent representatives counter low personal terms before accepting without a fee", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const target = career.players.find((item) => item.age >= 18 && item.clubId === null)!;
  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const demand = getTransferDemand(report, target.id)!;
  assert.equal(demand.fee, 0);
  assert.equal(negotiateTransferOffer(report, target.id, { ...demand, fee: 1_000 }).status, "rejected", "free agents cannot generate a transfer fee");
  const counter = negotiateTransferOffer(report, target.id, { ...demand, weeklyWage: Math.round(demand.weeklyWage * 0.65 / 100) * 100, signingBonus: 0 });
  assert.equal(counter.status, "countered");
  assert.ok(counter.counterOffer!.weeklyWage >= demand.weeklyWage);
  const completed = negotiateTransferOffer(report, target.id, counter.counterOffer!);
  assert.equal(completed.status, "accepted", completed.message);
  assert.equal(completed.career.players.find((item) => item.id === target.id)?.clubId, report.clubId);
  assert.equal(completed.career.transferHistory?.at(-1)?.fee, 0);
  assert.equal(completed.career.transferHistory?.at(-1)?.fromClubName, "Free agent");
});

test("young elite players reject unrealistic moves several tiers down", () => {
  const lowerLeagueSeed = ENGLISH_CLUB_SEEDS.find((club) => leagueDefinition(club.leagueId).tier >= 4)!;
  const career = createCareer("Transfer Ambition Test", lowerLeagueSeed.short);
  const buyer = getClub(career);
  buyer.balance = 2_000_000_000;
  buyer.transferBudget = 1_000_000_000;
  const target = career.players.find((player) => player.clubId && player.age <= 22
    && career.clubs.find((club) => club.id === player.clubId)?.leagueId === "premier")!;
  assert.ok(target, "the world contains an elite-league player for the scenario");
  target.age = 20;
  target.overall = 83;
  target.potential = 92;
  target.personality = "Ambitious";
  target.squadLevel = "First team";
  target.morale = 80;
  const demand = getTransferDemand(career, target.id)!;
  const result = negotiateTransferOffer(career, target.id, demand);
  assert.equal(result.status, "rejected");
  assert.match(result.message, /step below the level|not willing to drop/i);
  assert.equal(result.career, career, "an implausible approach does not move the player or mutate the career");
});

test("a lower-division club cannot outbid an elite young free agent's ambition with inflated wages", () => {
  const lowerLeagueSeed = ENGLISH_CLUB_SEEDS.find((club) => leagueDefinition(club.leagueId).tier === 4)!;
  const career = createCareer("Free Agent Ambition Test", lowerLeagueSeed.short);
  const buyer = getClub(career);
  buyer.reputation = 95;
  buyer.targetPosition = 1;
  buyer.balance = 2_000_000_000;
  buyer.transferBudget = 1_000_000_000;
  const target = career.players.find((player) => player.clubId && career.clubs.find((club) => club.id === player.clubId)?.leagueId === "premier")!;
  assert.ok(target, "the career contains an elite-league player for the free-agent scenario");
  target.age = 20;
  target.overall = 83;
  target.potential = 92;
  target.personality = "Ambitious";
  target.squadLevel = "First team";
  target.morale = 80;
  target.clubId = null;
  target.clubHistory = [];
  target.contractYears = 0;
  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const demand = getTransferDemand(report, target.id)!;
  assert.equal(demand.fee, 0, "an unattached player can be approached without a transfer fee");
  const ordinaryOffer = negotiateTransferOffer(report, target.id, {
    ...demand,
    weeklyWage: demand.weeklyWage * 2,
    squadRole: "First team",
  });
  assert.equal(ordinaryOffer.status, "rejected", "club reputation and a doubled wage cannot erase a three-division step down for an elite 20-year-old");
  assert.match(ordinaryOffer.message, /step below the level|not willing to drop/i);
  assert.equal(ordinaryOffer.career, report, "turning down an unrealistic move leaves the career unchanged");
  const exceptionalOffer = negotiateTransferOffer(report, target.id, {
    ...demand,
    weeklyWage: demand.weeklyWage * 3,
    signingBonus: demand.signingBonus * 3,
    squadRole: "Star",
  });
  assert.equal(exceptionalOffer.status, "rejected", "even a top squad role and exceptional wages cannot pull an elite 20-year-old from the top tier to the fourth tier");
  assert.match(exceptionalOffer.message, /step below the level|not willing to drop/i);
  assert.equal(exceptionalOffer.career, report, "ambition refusal leaves the free agent available to pursue better career options");
  const directSigning = buyPlayer(report, target.id, 0, {
    ...demand,
    weeklyWage: demand.weeklyWage * 3,
    signingBonus: demand.signingBonus * 3,
    squadRole: "Star",
  });
  assert.equal(directSigning, report, "the lower-level registration path cannot bypass the player's ambition decision");
});

test("outgoing loans move a player temporarily, credit the parent and support recall", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const parent = getClub(career);
  const player = career.players.find((item) => item.clubId === parent.id && item.age >= 16 && item.contractYears > 0 && !career.lineup.includes(item.id) && parent.captainId !== item.id)!;
  const destination = getLoanDestinationOptions(career, player.id)[0];
  assert.ok(destination, "the manager can choose a suitable club in the career world");
  const fee = Math.max(5_000, Math.round(player.value * 0.012 / 1_000) * 1_000);
  const offer = { loanClubId: destination.id, loanFee: fee, wageContributionPercent: 50, durationRounds: 2 };
  const selectedCareer = structuredClone(career);
  selectedCareer.lineup.push(player.id);
  assert.equal(negotiatePlayerLoan(selectedCareer, player.id, offer).status, "rejected", "a selected player cannot be loaned out");
  const startingBalance = parent.balance;
  const result = negotiatePlayerLoan(career, player.id, offer);
  assert.equal(result.status, "accepted", result.message);
  const loan = getActivePlayerLoans(result.career).find((item) => item.playerId === player.id)!;
  assert.ok(loan);
  assert.equal(result.career.players.find((item) => item.id === player.id)?.clubId, destination.id);
  assert.equal(getClub(result.career).balance, startingBalance + fee);
  assert.equal(result.career.players.find((item) => item.id === player.id)?.clubHistory?.at(-1)?.clubId, destination.id);
  assert.equal(result.career.players.find((item) => item.id === player.id)?.clubHistory?.at(-2)?.toSeason, career.season);
  assert.equal(negotiatePlayerLoan(result.career, player.id, offer).status, "rejected", "an active loanee cannot be moved again");

  const recalled = endPlayerLoan(result.career, loan.id);
  assert.equal(recalled.playerLoans?.find((item) => item.id === loan.id)?.status, "Recalled");
  assert.equal(recalled.players.find((item) => item.id === player.id)?.clubId, parent.id);
  assert.equal(recalled.players.find((item) => item.id === player.id)?.clubHistory?.at(-1)?.clubId, parent.id);
  assert.ok(recalled.news[0].headline.includes("loan ends"));
  assert.equal(endPlayerLoan(recalled, "missing-loan"), recalled, "unknown loan IDs leave a career untouched");
});

test("incoming loans can be negotiated before scouting, share weekly wages and return automatically", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const target = career.players.find((item) => item.age >= 16 && item.contractYears > 0 && item.clubId !== career.clubId)!;
  const requestedFee = Math.max(5_000, Math.round(target.value * 0.012 / 1_000) * 1_000);
  const offer = { loanClubId: career.clubId, loanFee: requestedFee, wageContributionPercent: 50, durationRounds: 1 };
  const hidden = negotiatePlayerLoan(career, target.id, offer);
  assert.equal(hidden.status, "accepted", hidden.message);
  assert.equal(hidden.career.players.find(player => player.id === target.id)?.clubId, career.clubId, "an unscouted target can agree to a loan");

  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const accepted = negotiatePlayerLoan(report, target.id, offer);
  assert.equal(accepted.status, "accepted", accepted.message);
  const loan = getActivePlayerLoans(accepted.career).find((item) => item.playerId === target.id)!;
  assert.ok(loan);
  const restoredSave = normalizeCareer(JSON.parse(JSON.stringify(accepted.career)) as typeof accepted.career);
  assert.deepEqual(restoredSave.playerLoans, accepted.career.playerLoans, "active loan terms survive the same JSON round-trip used by local and cloud saves");
  assert.equal(accepted.career.players.find((item) => item.id === target.id)?.clubId, career.clubId);
  assert.equal(getTransferDemand(accepted.career, target.id), null, "active loanees cannot be permanently transferred mid-loan");
  assert.equal(buyPlayer(accepted.career, target.id, requestedFee), accepted.career);

  const fullWageCareer = structuredClone(accepted.career);
  fullWageCareer.playerLoans = [];
  const fullWageMatch = playMatchday(fullWageCareer, 9271);
  const sharedWageMatch = playMatchday(accepted.career, 9271);
  const expectedWeeklySaving = Math.round(target.wage * 0.5);
  assert.equal(sharedWageMatch.finance[0].amount - fullWageMatch.finance[0].amount, expectedWeeklySaving, "the borrower pays only its agreed share of wages");
  assert.equal(sharedWageMatch.playerLoans?.find((item) => item.id === loan.id)?.status, "Completed");
  assert.equal(sharedWageMatch.players.find((item) => item.id === target.id)?.clubId, target.clubId);
  assert.equal(sharedWageMatch.playerLoans?.find((item) => item.id === loan.id)?.appearances, sharedWageMatch.players.find((item) => item.id === target.id)?.seasonStats?.appearances ?? 0);
});

test("loan agreements record expected minutes and an exercisable optional transfer", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const managedClub = getClub(career);
  const target = career.players.find((player) => player.age >= 18 && player.contractYears > 0 && player.value < 500_000 && Boolean(player.clubId) && player.clubId !== career.clubId
    && career.clubs.find((club) => club.id === player.clubId)?.country === managedClub.country)!;
  assert.ok(target, "an adult, contracted domestic target is available for a loan request");
  const report = advanceCareerDays(scoutPlayer(career, target.id), 14);
  const optionFee = Math.max(10_000, Math.round(target.value * 1.25 / 10_000) * 10_000);
  const loanFee = Math.max(5_000, Math.round(target.value * 0.012 / 1_000) * 1_000);
  const offer = {
    loanClubId: career.clubId,
    loanFee,
    wageContributionPercent: 50,
    durationRounds: 2,
    expectedPlayingTime: "Regular starter" as const,
    expectedPosition: target.position,
    purchaseOptionFee: optionFee,
  };
  const counter = negotiatePlayerLoan(report, target.id, { ...offer, purchaseOptionFee: Math.max(1, Math.round(optionFee * 0.8 / 1_000) * 1_000) });
  assert.equal(counter.status, "countered", `a discounted optional transfer fee prompts a counter rather than silently changing the clause: ${counter.message}`);
  assert.equal(counter.counterOffer?.purchaseOptionFee, optionFee);
  const accepted = negotiatePlayerLoan(report, target.id, offer);
  assert.equal(accepted.status, "accepted", accepted.message);
  const loan = getActivePlayerLoans(accepted.career).find((item) => item.playerId === target.id)!;
  assert.equal(loan.expectedPlayingTime, "Regular starter");
  assert.equal(loan.expectedPosition, target.position);
  assert.equal(loan.purchaseOptionFee, optionFee);
  assert.deepEqual(normalizeCareer(JSON.parse(JSON.stringify(accepted.career)) as Career).playerLoans, accepted.career.playerLoans,
    "playing expectations and purchase clauses survive the career-save normalization path");

  const noFunds = structuredClone(accepted.career);
  getClub(noFunds).balance = optionFee - 1;
  getClub(noFunds).transferBudget = optionFee - 1;
  assert.equal(exercisePlayerLoanPurchaseOption(noFunds, loan.id), noFunds, "an unaffordable clause does not mutate the career");
  const parentBalance = getClub(accepted.career, loan.parentClubId).balance;
  const borrowerBalance = getClub(accepted.career).balance;
  const purchased = exercisePlayerLoanPurchaseOption(accepted.career, loan.id);
  assert.notEqual(purchased, accepted.career);
  assert.equal(getClub(purchased, loan.parentClubId).balance, parentBalance + optionFee);
  assert.equal(getClub(purchased).balance, borrowerBalance - optionFee);
  assert.equal(purchased.playerLoans?.find((item) => item.id === loan.id)?.status, "Purchased");
  assert.equal(purchased.players.find((player) => player.id === target.id)?.clubId, career.clubId);
  assert.equal(purchased.transferHistory?.filter((move) => move.playerId === target.id && move.fee === optionFee).length, 1,
    "the permanent transfer is written once to the transfer ledger");
  assert.equal(exercisePlayerLoanPurchaseOption(purchased, loan.id), purchased, "a completed option cannot be exercised twice");
});

test("parent clubs can review loan development and receive one linked progress report every four rounds", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const parent = getClub(career);
  const player = career.players.find((item) => item.clubId === parent.id && item.age >= 18 && item.contractYears > 0
    && item.id !== parent.captainId && !career.lineup.includes(item.id))!;
  const destination = getLoanDestinationOptions(career, player.id).find((club) => club.id !== parent.id)!;
  const scouted = advanceCareerDays(scoutPlayer(career, player.id), 14);
  const result = negotiatePlayerLoan(scouted, player.id, {
    loanClubId: destination.id,
    loanFee: Math.max(5_000, Math.round(player.value * .012 / 1_000) * 1_000),
    wageContributionPercent: 50,
    durationRounds: 10,
    expectedPlayingTime: "Regular starter",
  });
  assert.equal(result.status, "accepted", result.message);
  const loan = getActivePlayerLoans(result.career).find((item) => item.playerId === player.id)!;
  assert.equal(loan.startOverall, player.overall, "the move records a development baseline");

  const reportCareer = structuredClone(result.career);
  reportCareer.round = loan.startRound + 3;
  const reportPlayer = reportCareer.players.find((item) => item.id === player.id)!;
  reportPlayer.overall = (loan.startOverall ?? reportPlayer.overall) + 1;
  reportPlayer.morale = 30;
  reportPlayer.seasonStats = { ...reportPlayer.seasonStats!, appearances: (loan.startAppearances ?? 0) + 1 };
  const report = getPlayerLoanMonitoringReport(reportCareer, loan);
  assert.equal(report?.appearances, 1);
  assert.equal(report?.developmentChange, 1);
  assert.equal(report?.morale, 30);
  assert.equal(report?.status, "review");
  assert.ok((report?.trainingQuality ?? 0) > 0, "the report rates the borrowing club's coaching and training facilities");
  assert.ok(report?.recommendationTitle.includes("Wellbeing"));

  const afterMatchday = playMatchday(reportCareer, 77123);
  const bulletin = afterMatchday.news.find((item) => item.id.startsWith(`loan-monitoring-${parent.id}-`));
  assert.ok(bulletin, "the parent manager receives a scheduled check-in in the club inbox/news feed");
  assert.deepEqual(bulletin.relatedPlayerIds, [player.id], "the report remains linked to its player dossier");
  const inboxItem = getManagerInbox(afterMatchday).find((item) => item.subject === bulletin.headline);
  assert.equal(inboxItem?.category, "Player welfare");
  assert.equal(inboxItem?.route, "squad");
  assert.ok(inboxItem?.references?.some((reference) => reference.kind === "player" && reference.id === player.id));
  const nextRound = playMatchday(afterMatchday, 77123);
  assert.equal(nextRound.news.filter((item) => item.id.startsWith(`loan-monitoring-${parent.id}-`)).length, 1,
    "a loan report is not duplicated on the following matchday");
});

test("loan rules block cross-border moves for under-18 players", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const managedClub = getClub(career);
  const parent = { ...structuredClone(managedClub), id: "foreign-loan-parent", name: "Foreign Academy", country: "France" };
  const target = structuredClone(career.players.find((player) => player.clubId === career.clubId && player.age >= 16)!);
  target.id = "cross-border-under-18-loanee";
  target.name = "Young academy player";
  target.age = 17;
  target.clubId = parent.id;
  target.contractYears = 2;
  career.clubs.push(parent);
  career.players.push(target);
  const result = negotiatePlayerLoan(career, target.id, {
    loanClubId: career.clubId,
    loanFee: 0,
    wageContributionPercent: 35,
    durationRounds: 1,
  });
  assert.equal(result.status, "rejected");
  assert.match(result.message, /under 18.*within their current country/i);
  assert.equal(result.career, career);
  assert.notEqual(parent.country, managedClub.country);
});

test("AI clubs make deterministic domestic youth loans to lower-tier clubs", () => {
  const source = createCareer("Loan market calibration", "WPR");
  const parentSource = source.clubs.find((club) => club.id !== source.clubId && club.country === "England" && leagueDefinition(club.leagueId).tier === 1)!;
  const borrowerSource = source.clubs.find((club) => club.id !== source.clubId && club.country === "England" && leagueDefinition(club.leagueId).tier === 2)!;
  assert.ok(parentSource && borrowerSource, "the career world includes two domestic professional tiers");

  const parent = structuredClone(parentSource);
  const borrower = structuredClone(borrowerSource);
  parent.reputation = 95;
  borrower.reputation = 40;
  borrower.balance = 100_000;
  borrower.transferBudget = 10_000;
  borrower.wageBudget = 100_000;
  const template = source.players.find((player) => player.clubId === parent.id)!;
  const cover = structuredClone(template);
  cover.id = "loan-market-parent-cover";
  cover.name = "Senior midfield cover";
  cover.age = 24;
  cover.position = "MID";
  cover.overall = 76;
  cover.potential = 78;
  cover.clubId = parent.id;
  cover.squadLevel = "First team";
  const prospect = structuredClone(template);
  prospect.id = "loan-market-youth-prospect";
  prospect.name = "Academy midfield prospect";
  prospect.age = 19;
  prospect.position = "MID";
  prospect.overall = 45;
  prospect.potential = 75;
  prospect.value = 45_000;
  prospect.wage = 500;
  prospect.contractYears = 2;
  prospect.clubId = parent.id;
  prospect.squadLevel = "Reserves";
  prospect.injuryWeeksRemaining = 0;
  prospect.clubHistory = [{ clubId: parent.id, clubName: parent.name, country: parent.country, fromSeason: source.season, toSeason: null, squadLevel: "Reserves", appearances: 0, goals: 0, assists: 0, cleanSheets: 0 }];
  const depthPositions = ["GK", "DEF", "MID", "FWD"] as const;
  const parentDepth = Array.from({ length: 17 }, (_, index) => ({
    ...structuredClone(cover),
    id: `loan-market-parent-depth-${index + 1}`,
    name: `Senior depth ${index + 1}`,
    age: 25,
    position: depthPositions[index % depthPositions.length],
    overall: 55,
    potential: 61,
  }));
  const parentSquad = [cover, prospect, ...parentDepth];
  const baseMarket: Career = {
    ...source,
    unemployed: true,
    clubs: [parent, borrower],
    players: parentSquad,
    playerLoans: [],
    news: [],
    round: 1,
  };
  const first = structuredClone(baseMarket);
  const second = structuredClone(baseMarket);
  const firstCount = simulateAIDomesticYouthLoans(first);
  const secondCount = simulateAIDomesticYouthLoans(second);
  assert.ok(firstCount > 0, "a lower-tier club with a vacancy can recruit a contracted domestic prospect");
  assert.equal(firstCount, secondCount);
  assert.deepEqual(first.playerLoans, second.playerLoans, "the same career seed creates identical loan records");
  const loan = first.playerLoans?.find((item) => item.playerId === prospect.id);
  assert.ok(loan);
  assert.equal(loan.parentClubId, parent.id);
  assert.equal(loan.loanClubId, borrower.id);
  assert.equal(loan.status, "Active");
  assert.equal(loan.endSeason, first.season, "the loan is scheduled to return at season end");
  assert.equal(loan.wageContributionPercent, 35, "the borrower takes a bounded share of wages");
  assert.equal(first.players.find((player) => player.id === prospect.id)?.clubId, borrower.id);
  assert.equal(first.players.filter((player) => player.clubId === parent.id && player.age >= 18).length, 18, "the loan market preserves the parent club's minimum senior cover");
  assert.equal(first.players.find((player) => player.id === prospect.id)?.clubHistory?.at(-1)?.clubId, borrower.id);
  assert.ok(first.news.some((item) => item.id === loan.id && item.relatedPlayerIds?.includes(prospect.id) && item.relatedClubIds?.includes(parent.id)));

  const protectedMarket = structuredClone(baseMarket);
  protectedMarket.players = parentSquad.slice(0, 18);
  assert.equal(simulateAIDomesticYouthLoans(protectedMarket), 0, "a club with exactly 18 senior players keeps its prospects rather than dropping below safe cover");
  assert.equal(protectedMarket.players.find((player) => player.id === prospect.id)?.clubId, parent.id);
});

test("contract requests adapt to player potential, personality and time remaining", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const prospect = career.players.find((item) => item.clubId === career.clubId && item.age >= 16)!;
  prospect.age = 19;
  prospect.overall = 55;
  prospect.potential = 84;
  prospect.wage = 2_200;
  prospect.contractYears = 1;
  prospect.contractRole = "Prospect";
  prospect.personality = "Ambitious";
  prospect.managerRapport = 80;
  const demand = getContractDemand(career, prospect.id)!;
  assert.ok(demand.weeklyWage > prospect.wage, "a high-potential prospect requests a development premium");
  assert.equal(demand.years, 4);
  assert.equal(demand.squadRole, "Prospect");
  assert.ok(demand.signingBonus > 0);

  const originalBalance = getClub(career).balance;
  const result = negotiatePlayerContract(career, prospect.id, demand);
  assert.equal(result.accepted, true, result.message);
  const renewed = result.career.players.find((item) => item.id === prospect.id)!;
  assert.equal(renewed.contractYears, 4);
  assert.equal(renewed.contractRole, "Prospect");
  assert.equal(renewed.wage, demand.weeklyWage);
  assert.equal(result.career.players.find((item) => item.id === prospect.id)?.managerRapport, 86);
  assert.equal(getClub(result.career).balance, originalBalance - demand.signingBonus - demand.agentFee!);
  assert.deepEqual(renewed.contractTerms, {
    clubId: career.clubId,
    signedSeason: career.season,
    loyaltyPaidThroughSeason: career.season - 1,
    agentFee: demand.agentFee,
    appearanceBonus: demand.appearanceBonus,
    goalBonus: demand.goalBonus,
    assistBonus: demand.assistBonus,
    cleanSheetBonus: demand.cleanSheetBonus,
    loyaltyBonus: demand.loyaltyBonus,
    annualWageRisePercent: demand.annualWageRisePercent,
    relegationWageDropPercent: demand.relegationWageDropPercent,
    releaseClause: demand.releaseClause,
  });
  assert.ok(result.career.finance.some((entry) => entry.label === `Contract signing bonus · ${prospect.name}`));
  assert.ok(result.career.finance.some((entry) => entry.label === `Agent fee · ${prospect.name}`));
  assert.ok(result.career.news[0].headline.includes("commits"));
  assert.equal(prospect.contractYears, 1, "negotiating does not mutate the source career");
});

test("accepted one-year renewals resolve the required contract inbox decision", () => {
  const career = createCareer("Contract inbox resolution", "WPR");
  const player = career.players.find((item) => item.clubId === career.clubId && item.age >= 18)!;
  player.age = 33;
  player.contractYears = 1;
  player.managerRapport = 90;
  player.morale = 90;
  const reviewId = `contract:${career.season}:${player.id}`;
  const demand = getContractDemand(career, player.id)!;
  assert.equal(demand.years, 1, "older players may accept a realistic one-year extension");
  const result = negotiatePlayerContract(career, player.id, demand);
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.career.players.find((item) => item.id === player.id)?.contractYears, 1);
  assert.ok(result.career.contractReviewDecisions?.includes(reviewId), "the accepted renewal is recorded as this season's contract decision");
  assert.ok(!getRequiredManagerInboxActions(result.career).some((message) => message.id === reviewId), "the same resolved contract does not block calendar advance");
});

test("matchday contract bonuses settle against the player stats actually recorded", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const starters = career.lineup.map((id) => career.players.find((player) => player.id === id)!).filter(Boolean);
  for (const player of starters) player.contractTerms = {
    clubId: career.clubId,
    signedSeason: career.season,
    loyaltyPaidThroughSeason: career.season,
    agentFee: 0,
    appearanceBonus: 200,
    goalBonus: 1_100,
    assistBonus: 800,
    cleanSheetBonus: 350,
    loyaltyBonus: 0,
    annualWageRisePercent: 0,
    relegationWageDropPercent: 0,
    releaseClause: 0,
  };
  const before = new Map(starters.map((player) => [player.id, { ...player.seasonStats }]));
  const played = playMatchday(career, 52_481);
  const expected = starters.reduce((total, beforePlayer) => {
    const after = played.players.find((player) => player.id === beforePlayer.id)!;
    const prior = before.get(beforePlayer.id)!;
    const terms = beforePlayer.contractTerms!;
    return total
      + Math.max(0, (after.seasonStats?.appearances ?? 0) - (prior?.appearances ?? 0)) * terms.appearanceBonus
      + Math.max(0, (after.seasonStats?.goals ?? 0) - (prior?.goals ?? 0)) * terms.goalBonus
      + Math.max(0, (after.seasonStats?.assists ?? 0) - (prior?.assists ?? 0)) * terms.assistBonus
      + Math.max(0, (after.seasonStats?.cleanSheets ?? 0) - (prior?.cleanSheets ?? 0)) * terms.cleanSheetBonus;
  }, 0);
  const ledgerTotal = played.finance.filter((entry) => entry.label.startsWith("Contract bonuses · ")).reduce((sum, entry) => sum + Math.abs(entry.amount), 0);
  assert.ok(expected > 0, "at least appearance bonuses are due for the selected starting eleven");
  assert.equal(ledgerTotal, expected, "the finance ledger equals the exact appearance, goal, assist and clean-sheet bonus costs");
});

test("contract clauses feed the forecast and a release clause can force an accepted bid", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const player = career.players.find((item) => item.clubId === career.clubId && item.age >= 18 && !career.lineup.includes(item.id))!;
  player.wage = 18_000;
  player.contractYears = 4;
  player.contractRole = "Star";
  player.contractTerms = {
    clubId: career.clubId,
    signedSeason: career.season,
    loyaltyPaidThroughSeason: career.season,
    agentFee: 0,
    appearanceBonus: 650,
    goalBonus: 0,
    assistBonus: 0,
    cleanSheetBonus: 0,
    loyaltyBonus: 8_000,
    annualWageRisePercent: 10,
    relegationWageDropPercent: 25,
    releaseClause: 0,
  };
  const forecastWithClauses = getClubFinancialForecast(career, career.clubId, 2);
  const forecastWithoutClauses = getClubFinancialForecast({ ...career, players: career.players.map((item) => item.id === player.id ? { ...item, contractTerms: undefined } : item) }, career.clubId, 2);
  assert.ok(forecastWithClauses[0].expenditure > forecastWithoutClauses[0].expenditure, "expected bonuses and a scheduled loyalty payment count as future costs");
  assert.ok(forecastWithClauses[1].expenditure > forecastWithoutClauses[1].expenditure, "an agreed annual rise is reflected in the following-year wage forecast");

  const bidCareer = createCareer("Taylor Quinn", "WPR");
  const offeredPlayer = bidCareer.players.find((item) => item.clubId === bidCareer.clubId && item.age >= 18 && !bidCareer.lineup.includes(item.id))!;
  const seller = getClub(bidCareer);
  const bidder = bidCareer.clubs.filter((club) => club.id !== seller.id).sort((first, second) => second.balance - first.balance)[0];
  offeredPlayer.contractYears = 3;
  offeredPlayer.contractTerms = { clubId: seller.id, signedSeason: 1, loyaltyPaidThroughSeason: 1, agentFee: 0, appearanceBonus: 0, goalBonus: 0, assistBonus: 0, cleanSheetBonus: 0, loyaltyBonus: 0, annualWageRisePercent: 0, relegationWageDropPercent: 0, releaseClause: 125_000 };
  bidCareer.incomingTransferOffers = [{ id: "release-clause-test", playerId: offeredPlayer.id, bidderClubId: bidder.id, fee: 125_000, date: bidCareer.calendarDate!, expiresDate: addCalendarDays(bidCareer.calendarDate!, 5), season: 1, round: 1, status: "Pending" }];
  const released = resolveClubTransferBid(bidCareer, "release-clause-test", "Reject");
  assert.equal(released.players.find((item) => item.id === offeredPlayer.id)?.clubId, bidder.id, "a bid at the clause value transfers the player despite a rejection response");
  assert.equal(released.incomingTransferOffers?.[0].status, "Accepted");
  assert.equal(released.players.find((item) => item.id === offeredPlayer.id)?.contractTerms, undefined, "the selling club's clauses do not follow the player to his new club");
  assert.ok(released.news[0].body.includes("must accept the release clause"));
});

test("annual rises, relegation reductions and loyalty fees settle at the season rollover", () => {
  const career = createCareer("Taylor Quinn", "NPA");
  const club = getClub(career);
  const player = career.players.find((item) => item.clubId === club.id && item.age >= 18)!;
  player.age = 25;
  player.contractYears = 3;
  player.wage = 10_000;
  player.contractTerms = { clubId: club.id, signedSeason: 1, loyaltyPaidThroughSeason: 0, agentFee: 0, appearanceBonus: 0, goalBonus: 0, assistBonus: 0, cleanSheetBonus: 0, loyaltyBonus: 50_000, annualWageRisePercent: 10, relegationWageDropPercent: 20, releaseClause: 0 };
  career.fixtures = career.fixtures.map((fixture) => {
    const isManagedFixture = fixture.homeClubId === club.id || fixture.awayClubId === club.id;
    return { ...fixture, played: true, homeGoals: fixture.homeClubId === club.id ? 0 : isManagedFixture ? 1 : 0, awayGoals: fixture.awayClubId === club.id ? 0 : isManagedFixture ? 1 : 0 };
  });
  career.round = getSeasonWeekCount(career) + 1;
  assert.ok(getTable(career, club.leagueId).findIndex((row) => row.clubId === club.id) >= 17, "the selected club is in a relegation place");

  const rolled = beginNextSeason(career);
  const updatedPlayer = rolled.players.find((item) => item.id === player.id)!;
  assert.equal(getClub(rolled).leagueId, "championship");
  assert.equal(updatedPlayer.wage, 8_800, "the 10% rise is applied before the 20% relegation wage reduction");
  assert.equal(updatedPlayer.contractYears, 2);
  assert.ok(rolled.finance.some((entry) => entry.label === `Loyalty payment · ${player.name}` && entry.amount === -50_000));
  assert.ok(!rolled.finance.some((entry) => entry.label.startsWith("Relegation wage reduction")), "a recurring wage change is not misrepresented as a cash debit");
});

test("contract talks stay unavailable for players under sixteen", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const youth = career.players.find((item) => item.clubId === career.clubId && item.age >= 16)!;
  youth.age = 15;
  assert.equal(getContractDemand(career, youth.id), null);
  assert.equal(canOpenContractTalks(career, youth.id), false);
  assert.equal(negotiatePlayerContract(career, youth.id, { weeklyWage: 1_000, years: 3, squadRole: "Prospect", signingBonus: 0 }).accepted, false);
});

test("a poor contract proposal hurts rapport and cannot be spammed before the cooling-off period", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  const player = career.players.find((item) => item.clubId === career.clubId && item.age >= 16)!;
  player.personality = "Ambitious";
  player.contractRole = "Star";
  player.contractYears = 1;
  player.managerRapport = 30;
  const demand = getContractDemand(career, player.id)!;
  const rapport = player.managerRapport;
  const morale = player.morale;
  const rejected = negotiatePlayerContract(career, player.id, { weeklyWage: Math.floor(demand.weeklyWage * 0.5), years: 1, squadRole: "Rotation", signingBonus: 0 });
  assert.equal(rejected.accepted, false);
  assert.ok(rejected.message.includes("turns down"));
  assert.equal(rejected.career.players.find((item) => item.id === player.id)!.managerRapport, rapport - 5);
  assert.equal(rejected.career.players.find((item) => item.id === player.id)!.morale, morale - 4);
  assert.equal(canOpenContractTalks(rejected.career, player.id), false);
  assert.equal(negotiatePlayerContract(rejected.career, player.id, demand).career, rejected.career);
  const afterThreeMatchdays = structuredClone(rejected.career);
  afterThreeMatchdays.round += 3;
  assert.equal(canOpenContractTalks(afterThreeMatchdays, player.id), true);
});

test("promised first-team status affects morale and manager rapport when a player is left out", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const substitute = career.players.find((item) => item.clubId === career.clubId && item.age >= 16 && !career.lineup.includes(item.id))!;
  const starPromise = structuredClone(career);
  const rotationPromise = structuredClone(career);
  starPromise.players.find((item) => item.id === substitute.id)!.contractRole = "Star";
  rotationPromise.players.find((item) => item.id === substitute.id)!.contractRole = "Rotation";
  const starMatch = playMatchday(starPromise, 90331);
  const rotationMatch = playMatchday(rotationPromise, 90331);
  const star = starMatch.players.find((item) => item.id === substitute.id)!;
  const rotation = rotationMatch.players.find((item) => item.id === substitute.id)!;
  assert.equal(rotation.morale - star.morale, 3);
  assert.equal(rotation.managerRapport! - star.managerRapport!, 3);
});

test("stadium construction completes over matchdays and seasons continue indefinitely", () => {
  let career = createCareer("Taylor Quinn", "ASH118");
  const existing = getClub(career).stadium.capacity;
  const project = startStadiumProject(career, "Two-tier stand", 500_000, 1, { tiers: 2, capacity: existing + 1200 });
  assert.notEqual(project, career);
  career = playMatchday(project, 10_001);
  assert.equal(getClub(career).stadium.tiers, 2);
  assert.equal(getClub(career).stadium.capacity, existing + 1200);
  // A season/archive regression should not require a newly sampled vacancy
  // after dismissal. The former manager can stay unemployed while the world
  // advances, and this keeps job-market randomness out of league accounting.
  for (let matchday = career.round; matchday <= getSeasonWeekCount(); matchday += 1) {
    career = playMatchday(career, 10_000 + matchday);
  }
  const seasonRow = getTable(career).find((entry) => entry.clubId === career.clubId)!;
  assert.ok(seasonRow.wins < seasonRow.played * 0.8, "a lower-league side should not steamroll the division on quick-sim alone");
  assert.ok(seasonRow.losses > 0, "league opponents should be able to beat the selected club");
  const youthBefore = career.players.filter((player) => player.clubId === career.clubId && player.age < 19).length;
  const finalLeagueTables = ENGLISH_LEAGUES.map((league) => ({ league, rows: getTable(career, league.id) }));
  const nextSeason = beginNextSeason(career);
  assert.equal(nextSeason.season, 2);
  assert.equal(nextSeason.round, 1);
  assert.equal(nextSeason.history.length, career.unemployed ? 0 : 1, "a manager dismissed before season end does not receive a full-season club record");
  assert.equal(nextSeason.leagueHistory?.length, ENGLISH_LEAGUES.length, "all seven English divisions are archived after rollover");
  for (const { league, rows } of finalLeagueTables) {
    const archived = getLeagueSeasonHistory(nextSeason, league.id).find((record) => record.season === 1);
    assert.ok(archived, `${league.name} receives a permanent end-of-season table`);
    assertLeagueArchiveReconciles(archived);
    assert.equal(archived.table.length, rows.length);
    assert.deepEqual(archived.table.map((entry) => entry.position), rows.map((_, index) => index + 1));
    for (const entry of archived.table) {
      assert.equal(entry.played, entry.wins + (entry.draws ?? 0) + (entry.losses ?? 0));
      assert.equal(entry.points, 3 * entry.wins + (entry.draws ?? 0));
    }
    assert.equal(archived.table.reduce((total, entry) => total + (entry.goalsFor ?? 0), 0), archived.table.reduce((total, entry) => total + (entry.goalsAgainst ?? 0), 0), "league goals for and against balance");
    assert.deepEqual([...archived.promotedClubIds].sort(), archived.table.filter((entry) => entry.promoted).map((entry) => entry.clubId!).sort());
    assert.deepEqual([...archived.relegatedClubIds].sort(), archived.table.filter((entry) => entry.relegated).map((entry) => entry.clubId!).sort());
    for (const entry of archived.table.filter((item) => item.promoted || item.relegated)) {
      assert.notEqual(nextSeason.clubs.find((club) => club.id === entry.clubId)?.leagueId, league.id, "movement markers belong to clubs that left the archived division");
    }
  }
  const savedArchive = normalizeCareer(JSON.parse(JSON.stringify(nextSeason)) as typeof nextSeason);
  assert.deepEqual(savedArchive.leagueHistory, nextSeason.leagueHistory, "full tables survive career save normalization");
  const archivedClub = nextSeason.leagueHistory?.[0].table[0];
  assert.ok(archivedClub?.clubId && getClubArchive(nextSeason, archivedClub.clubId).seasons.some((entry) => entry.season === 1), "club history links to the permanent league archive");
  const regionalEntrants = nextSeason.clubs.filter((club) => club.id.startsWith("feeder-"));
  assert.equal(regionalEntrants.length, 8);
  assert.equal(new Set(regionalEntrants.map((club) => JSON.stringify(club.badge))).size, regionalEntrants.length, "new regional clubs receive their own crest designs");
  assert.ok(new Set(regionalEntrants.map((club) => club.stadium.siteSetting)).size >= 3, "new regional clubs get varied neighborhood stadium settings");
  const expectedManagedMatchArchiveLength = career.unemployed
    ? career.matchArchive?.length ?? 0
    : career.fixtures.filter((fixture) => fixture.played && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId)).length;
  assert.equal(nextSeason.matchArchive?.length ?? 0, expectedManagedMatchArchiveLength);
  assert.equal(nextSeason.fixtures.length, expectedLeagueFixtureCount(nextSeason.clubs), "every active league, including newly opened regional feeders, receives a full schedule");
  assert.ok(nextSeason.players.filter((player) => player.clubId === nextSeason.clubId && player.age < 19).length >= youthBefore);
  assert.ok(nextSeason.clubs.filter((club) => club.id !== nextSeason.clubId).every((club) => nextSeason.players.filter((player) => player.clubId === club.id && player.age >= 18).length >= 18));
});

test("regional feeder clubs exchange with the sixth tier without growing the career world each season", () => {
  const closeSeason = (source: ReturnType<typeof createCareer>) => {
    const finished = structuredClone(source);
    finished.fixtures = finished.fixtures.map((fixture) => ({ ...fixture, played: true, homeGoals: 0, awayGoals: 0 }));
    finished.round = getSeasonWeekCount(finished) + 1;
    return beginNextSeason(finished);
  };

  const firstSeason = closeSeason(createCareer("Pyramid Continuity", "WPR"));
  const initialWorldSize = firstSeason.clubs.length;
  const firstFeederEntrants = firstSeason.clubs.filter((club) => club.id.startsWith("feeder-"));
  assert.equal(firstFeederEntrants.length, 8, "the first rollover seeds four replacement clubs per feeder region");
  const regionalEntrants = firstSeason.clubs.filter((club) => club.id.startsWith("regional-pool-"));
  assert.equal(regionalEntrants.length, 40, "the two playable feeder leagues are filled to 24 clubs");
  assert.equal(firstSeason.clubs.filter((club) => club.leagueId === "regional-north").length, 24);
  assert.equal(firstSeason.clubs.filter((club) => club.leagueId === "regional-south").length, 24);
  assert.equal(firstSeason.fixtures.filter((fixture) => fixture.leagueId === "regional-north").length, 552, "regional north receives a complete 46-round double round-robin schedule");
  assert.equal(firstSeason.fixtures.filter((fixture) => fixture.leagueId === "regional-south").length, 552, "regional south receives a complete 46-round double round-robin schedule");

  const northArchive = firstSeason.leagueHistory?.find((record) => record.season === 1 && record.leagueId === "national-north");
  const southArchive = firstSeason.leagueHistory?.find((record) => record.season === 1 && record.leagueId === "national-south");
  assert.ok(northArchive && southArchive, "both regional divisions keep their sixth-tier season archive");
  for (const [archive, feederId] of [[northArchive, "regional-north"], [southArchive, "regional-south"]] as const) {
    for (const entry of archive.table) {
      const destinationLeague = firstSeason.clubs.find((club) => club.id === entry.clubId)?.leagueId;
      const destinationTier = leagueDefinition(destinationLeague).tier;
      const sourceTier = leagueDefinition(archive.leagueId).tier;
      assert.equal(entry.promoted, destinationTier < sourceTier, "archive promotion matches the club's destination tier");
      assert.equal(entry.relegated, destinationTier > sourceTier, "archive relegation matches the club's destination tier");
      if (destinationLeague === feederId) assert.equal(destinationTier, 7);
    }
  }

  const secondSeason = closeSeason(firstSeason);
  assert.equal(secondSeason.clubs.length, initialWorldSize, "existing regional clubs fill sixth-tier vacancies without creating more clubs");
  assert.deepEqual(secondSeason.clubs.filter((club) => club.id.startsWith("feeder-")).map((club) => club.id).sort(), firstFeederEntrants.map((club) => club.id).sort());
  assert.deepEqual(secondSeason.clubs.filter((club) => club.id.startsWith("regional-pool-")).map((club) => club.id).sort(), regionalEntrants.map((club) => club.id).sort());
  assert.equal(secondSeason.clubs.filter((club) => club.leagueId === "national-north").length, 24);
  assert.equal(secondSeason.clubs.filter((club) => club.leagueId === "national-south").length, 24);
  assert.equal(secondSeason.clubs.filter((club) => club.leagueId === "regional-north").length, 24);
  assert.equal(secondSeason.clubs.filter((club) => club.leagueId === "regional-south").length, 24);
  for (const feederId of ["regional-north", "regional-south"]) {
    const archive = secondSeason.leagueHistory?.find((record) => record.season === 2 && record.leagueId === feederId);
    assert.ok(archive, `${feederId} gets a permanent season archive`);
    assert.equal(archive.table.length, 24);
    assert.equal(archive.promotedClubIds.length, 4, `${feederId} promotes its four best finishers`);
    assert.equal(archive.table.filter((entry) => entry.promoted).length, 4);
  }
  assert.equal(secondSeason.fixtures.length, 4_796, "both active regional divisions continue into the next season");

  const thirdSeason = closeSeason(secondSeason);
  assert.equal(thirdSeason.clubs.length, initialWorldSize, "club and player database sizes stay bounded through later rollovers");
  assert.equal(thirdSeason.clubs.filter((club) => club.id.startsWith("feeder-")).length, 8);
  assert.equal(thirdSeason.clubs.filter((club) => club.leagueId === "national-north").length, 24);
  assert.equal(thirdSeason.clubs.filter((club) => club.leagueId === "national-south").length, 24);
  assert.equal(thirdSeason.clubs.filter((club) => club.leagueId === "regional-north").length, 24);
  assert.equal(thirdSeason.clubs.filter((club) => club.leagueId === "regional-south").length, 24);
});

test("top-flight clubs advance through the shared world calendar before pre-season", () => {
  let career = createCareer("Taylor Quinn", "NPA");
  const premierLeagueRounds = getCurrentLeague(career).rounds;
  assert.equal(premierLeagueRounds, 38);
  assert.equal(isSeasonComplete(career), false);

  for (let week = 1; week <= premierLeagueRounds; week += 1) {
    career = continueManagerCareer(career);
    career = playMatchday(career, 73_000 + week);
  }
  assert.equal(career.round, 39);
  assert.equal(getTable(career).find((row) => row.clubId === career.clubId)!.played, 38);
  assert.equal(isSeasonComplete(career), false);
  assert.equal(beginNextSeason(career), career, "pre-season must wait for the other divisions");

  const worldWeek = career.round;
  career = continueManagerCareer(career);
  const worldResult = playMatchday(career, 74_000 + worldWeek);
  assert.equal(worldResult.round, 40);
  assert.ok(worldResult.fixtures.some((fixture) => fixture.round === worldWeek && fixture.leagueId !== "premier" && fixture.played));

  career = worldResult;
  for (let week = career.round; week <= getSeasonWeekCount(); week += 1) {
    career = continueManagerCareer(career);
    career = playMatchday(career, 74_000 + week);
  }
  career = continueManagerCareer(career);
  assert.equal(career.round, getSeasonWeekCount() + 1);
  assert.equal(isSeasonComplete(career), true);
  assert.equal(beginNextSeason(career).season, 2);
});

test("season rollover preserves permanent match, transfer and international history beyond former limits", () => {
  const career = createCareer("Taylor Quinn", "WPR");
  career.id = "permanent-history-ledger-test";
  career.round = getSeasonWeekCount(career) + 1;
  const managedFixture = career.fixtures.find((fixture) => fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId)!;
  managedFixture.played = true;
  managedFixture.homeGoals = 1;
  managedFixture.awayGoals = 0;
  const internationalFixture = career.internationalFixtures?.[0];
  assert.ok(internationalFixture);
  internationalFixture.played = true;
  internationalFixture.homeGoals = 1;
  internationalFixture.awayGoals = 0;

  career.matchArchive = Array.from({ length: 5_000 }, (_, index) => ({
    id: index === 0 ? "oldest-match-record" : `old-match-${index}`,
    season: 0,
    round: index + 1,
    homeClubId: career.clubId,
    awayClubId: career.clubs.find((club) => club.id !== career.clubId)!.id,
    played: true,
    homeGoals: 0,
    awayGoals: 0,
    date: "01 Jan",
  }));
  career.internationalArchive = Array.from({ length: 1_500 }, (_, index) => ({
    id: index === 0 ? "oldest-international-record" : `old-international-${index}`,
    season: 0,
    window: "September",
    confederation: "UEFA",
    competition: "International friendly",
    homeCountry: "Testland A",
    awayCountry: "Testland B",
    played: true,
    homeGoals: 0,
    awayGoals: 0,
    date: "01 Jan",
  }));
  career.transferHistory = Array.from({ length: 500 }, (_, index) => ({
    id: index === 0 ? "oldest-transfer-record" : `old-transfer-${index}`,
    season: 0,
    playerId: `historical-player-${index}`,
    playerName: `Historical Player ${index}`,
    fromClubId: null,
    fromClubName: "Free agent",
    toClubId: career.clubId,
    toClubName: getClub(career).name,
    fee: 0,
    date: "01 Jan",
  }));

  const nextSeason = beginNextSeason(career);
  assert.ok(nextSeason.matchArchive?.some((fixture) => fixture.id === "oldest-match-record"), "the oldest managed match remains in the career archive");
  assert.ok(nextSeason.internationalArchive?.some((fixture) => fixture.id === "oldest-international-record"), "international records remain available across seasons");
  assert.ok(nextSeason.transferHistory?.some((transfer) => transfer.id === "oldest-transfer-record"), "the original transfer ledger remains available after summer recruitment");
});

test("four consecutive seasons retain player aging, retirement and archive continuity", () => {
  let career = createCareer("Taylor Quinn", "WPR");
  career.id = "four-season-career-continuity-test";
  career.managerContract = { ...career.managerContract!, endSeason: 100 };
  const trackedClub = getClub(career);
  const decliningPlayer = career.players.find((player) => player.clubId === trackedClub.id && player.age >= 18 && player.position === "FWD")!;
  const retiringPlayer = career.players.find((player) => player.clubId === trackedClub.id && player.id !== decliningPlayer.id && player.age >= 18)!;
  const academyPlayer = career.players.find((player) => player.clubId === trackedClub.id && player.age === 5)!;
  decliningPlayer.age = 28;
  decliningPlayer.overall = 60;
  decliningPlayer.potential = 60;
  decliningPlayer.contractYears = 20;
  retiringPlayer.age = 39;
  retiringPlayer.contractYears = 10;
  retiringPlayer.careerStats = { appearances: 500, goals: 42, assists: 26, cleanSheets: 0, minutes: 39_000 };
  const initialPlayers = career.players.length;
  let expectedArchivedLeagueCount = 0;

  for (let year = 0; year < 4; year += 1) {
    const completedSeason = career.season;
    const completedLeagueCount = new Set(career.clubs.map((club) => club.leagueId)).size;
    career.fixtures = career.fixtures.map((fixture) => ({
      ...fixture,
      played: true,
      homeGoals: fixture.round % 3,
      awayGoals: (fixture.round + fixture.homeClubId.length) % 3,
    }));
    career.internationalFixtures = career.internationalFixtures?.map((fixture) => ({
      ...fixture,
      played: true,
      homeGoals: fixture.season % 3,
      awayGoals: fixture.date.length % 3,
    }));
    career.round = getSeasonWeekCount(career) + 1;
    career = beginNextSeason(career);

    assert.equal(career.season, year + 2, "every completed season starts the following season exactly once");
    assert.equal(new Set(career.players.map((player) => player.id)).size, career.players.length, "yearly youth and recruitment keep player IDs unique");
    assert.ok(career.players.length > initialPlayers, "the world continues to add academy and senior players");
    assert.ok(career.players.every((player) => player.age >= 5 && Number.isFinite(player.overall) && Number.isFinite(player.value)));
    assert.equal(career.history.length, year + 1, "manager season records remain continuous");
    expectedArchivedLeagueCount += completedLeagueCount;
    assert.equal(career.leagueHistory?.length, expectedArchivedLeagueCount, "every league active in each completed season keeps its table");
    assert.equal(career.leagueHistory?.filter((record) => record.season === completedSeason).length, completedLeagueCount, "each completed season archives exactly its active divisions");
    assert.ok((career.matchArchive?.length ?? 0) > year * 40, "managed match records remain available across season boundaries");
    assert.ok((career.internationalArchive?.length ?? 0) > 0, "international history continues to accumulate");
  }

  const veteranAbility = career.players.find((player) => player.id === decliningPlayer.id)!.overall;
  assert.ok(veteranAbility >= 50 && veteranAbility <= 60, "veteran decline remains bounded across four seasons");
  assert.equal(career.players.find((player) => player.id === decliningPlayer.id)?.age, 32);
  assert.equal(career.players.find((player) => player.id === academyPlayer.id)?.age, 9, "academy players age along the pathway between intakes");
  assert.equal(career.players.find((player) => player.id === retiringPlayer.id)?.retired, true, "a 39-year-old exits playing at the end of the season");
  assert.ok(career.retiredPlayerIds?.includes(retiringPlayer.id));
});

test("season rollover soak keeps every league archive, AI squad and player identity intact", () => {
  const seasons = process.env.THE_CLUB_SOAK === "30" ? 30 : 10;
  let career = createCareer("Thirty Season Continuity", "WPR");
  career.id = "thirty-season-rollover-continuity-test";
  career.managerContract = { ...career.managerContract!, endSeason: 100 };
  let stableSeasonClubCount = 0;
  const initialPlayerCount = career.players.length;
  let expectedArchivedLeagueCount = 0;
  const activeLeagueCountBySeason = new Map<number, number>();

  for (let year = 0; year < seasons; year += 1) {
    const rolloverStarted = Date.now();
    const completedSeason = career.season;
    const completedLeagueCount = new Set(career.clubs.map((club) => club.leagueId)).size;
    activeLeagueCountBySeason.set(completedSeason, completedLeagueCount);
    career.fixtures = career.fixtures.map((fixture) => ({
      ...fixture,
      played: true,
      homeGoals: (fixture.round + fixture.homeClubId.length) % 4,
      awayGoals: (fixture.round * 2 + fixture.awayClubId.length) % 3,
    }));
    career.internationalFixtures = career.internationalFixtures?.map((fixture) => ({
      ...fixture,
      played: true,
      homeGoals: (fixture.season + fixture.date.length) % 4,
      awayGoals: (fixture.season * 2 + fixture.homeCountry.length) % 3,
    }));
    career.round = getSeasonWeekCount(career) + 1;
    career = beginNextSeason(career);

    assert.equal(career.season, year + 2, "each rollover advances exactly one season");
    assert.equal(new Set(career.players.map((player) => player.id)).size, career.players.length, "new intakes and signings never duplicate a player identity");
    expectedArchivedLeagueCount += completedLeagueCount;
    assert.equal(career.leagueHistory?.length, expectedArchivedLeagueCount, "every division active in each completed season keeps an untrimmed archive");
    assert.equal(career.leagueHistory?.filter((record) => record.season === completedSeason).length, completedLeagueCount, "the archive records every division active in that season");
    assert.equal(new Set(career.leagueHistory?.map((record) => `${record.leagueId}:${record.season}`)).size, career.leagueHistory?.length, "a league season is archived only once");
    assert.ok(career.internationalArchive?.length, "international records remain across rollover");
    assert.ok(career.players.every((player) => player.age >= 5 && player.age <= 100 && Number.isFinite(player.overall) && Number.isFinite(player.value)), "aged and retired player records stay valid");
    const seniorPlayersByClub = new Map<string, number>();
    for (const player of career.players) {
      if (player.clubId && player.age >= 18 && !player.retired) seniorPlayersByClub.set(player.clubId, (seniorPlayersByClub.get(player.clubId) ?? 0) + 1);
    }
    for (const club of career.clubs.filter((club) => club.id !== career.clubId)) {
      const minimum = hasActiveFinancialRegistrationEmbargo(career, club.id) ? 11 : 18;
      assert.ok((seniorPlayersByClub.get(club.id) ?? 0) >= minimum, `AI club ${club.id} retains ${minimum} senior players after rollover ${year + 1}`);
    }
    if (year === 0) stableSeasonClubCount = career.clubs.length;
    else assert.equal(career.clubs.length, stableSeasonClubCount, "regional feeder setup does not add clubs indefinitely");
    console.info(`TC-002 rollover ${year + 1}/${seasons} · ${Date.now() - rolloverStarted}ms · ${career.players.length} players`);
  }

  assert.equal(career.season, seasons + 1);
  assert.equal(career.leagueHistory?.filter((record) => record.season === 1).length, activeLeagueCountBySeason.get(1), "the first season remains available after all rollovers");
  assert.equal(career.leagueHistory?.filter((record) => record.season === seasons).length, activeLeagueCountBySeason.get(seasons), "the final completed season is fully archived");
  assert.ok(career.players.length > initialPlayerCount, "the player population renews as youth intakes and free agents enter");
  assert.ok(career.transferHistory?.length, "the permanent transfer ledger survives repeated summer windows");
});

test("TC-003 every saved live goal is resolved from a visible shot action", () => {
  const base = createCareer("Live Goal Link Audit", "EMT");
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  for (let seed = 620_001; seed < 620_010; seed += 1) {
    let career = startManagedMatch(structuredClone(base), plan, seed);
    for (let period = 0; period < 6; period += 1) {
      const from = career.activeMatch!.minute;
      career = advanceManagedMatch(career);
      const live = career.activeMatch!;
      const fixture = career.fixtures.find((item) => item.id === live.fixtureId)!;
      const periodGoals = live.events.filter((event) => event.type === "goal" && event.minute > from && event.minute <= live.minute);
      const periodShots = (live.playSequence ?? []).filter((action) => action.type === "shot");
      for (const goal of periodGoals) {
        assert.ok(periodShots.some((shot) => shot.clubId === goal.clubId && shot.playerId === goal.playerId && shot.minute === goal.minute), `seed ${seed}, minute ${goal.minute}′: ${goal.playerName}'s goal is represented by that player's shot; goal ${goal.clubId}/${goal.playerId}, shots ${periodShots.map((shot) => `${shot.clubId}/${shot.playerName}/${shot.playerId}/${shot.minute}`).join(", ")}`);
        const linkedShot = (live.playSequence ?? []).find((action) => action.id === goal.shotActionId);
        assert.ok(linkedShot && linkedShot.type === "shot" && linkedShot.shotOutcome === "goal"
          && linkedShot.clubId === goal.clubId && linkedShot.playerId === goal.playerId && linkedShot.minute === goal.minute,
        `seed ${seed}, minute ${goal.minute}′: goal ${goal.id} points to its exact saved shot action`);
        assert.equal(getManagedGoalReplayActions(live, goal).at(-1)?.id, goal.shotActionId,
          `seed ${seed}, minute ${goal.minute}′: the saved goal replay ends on its linked shot`);
      }
      assert.equal(live.homeGoals, live.events.filter((event) => event.type === "goal" && event.clubId === fixture.homeClubId).length, `seed ${seed}: the home score matches its visible goal events`);
      assert.equal(live.awayGoals, live.events.filter((event) => event.type === "goal" && event.clubId === fixture.awayClubId).length, `seed ${seed}: the away score matches its visible goal events`);
    }
  }
});

test("TC-003 live goals keep an exact shot-action link through replay and save/load", () => {
  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const };
  let career = startManagedMatch(createCareer("Live Goal Replay Link", "EMT"), plan, 620_001);
  for (let period = 0; period < 6; period += 1) career = advanceManagedMatch(career);
  const match = career.activeMatch!;
  const goals = match.events.filter((event) => event.type === "goal");
  assert.ok(goals.length > 0, "the fixed seeded match exercises the goal replay path");
  const replayActions = match.playHistory?.flatMap((segment) => segment.actions) ?? [];
  for (const goal of goals) {
    const shot = replayActions.find((action) => action.id === goal.shotActionId);
    assert.ok(shot && shot.type === "shot" && shot.shotOutcome === "goal"
      && shot.clubId === goal.clubId && shot.playerId === goal.playerId && shot.minute === goal.minute,
    `goal ${goal.id} points to the exact scoring shot`);
    assert.equal(getManagedGoalReplayActions(match, goal).at(-1)?.id, shot.id, "the replay finishes on the linked shot");
  }
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  for (const goal of goals) {
    const restoredGoal = restored.activeMatch?.events.find((event) => event.id === goal.id);
    assert.equal(restoredGoal?.shotActionId, goal.shotActionId, "the saved match retains the action link");
    assert.equal(getManagedGoalReplayActions(restored.activeMatch!, restoredGoal!).at(-1)?.id, goal.shotActionId, "the loaded replay ends on the same scoring shot");
  }
});

test("academy prospects can be trained and promoted through age bands", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  assert.equal(squadLevelForAge(5), "Foundation");
  assert.equal(squadLevelForAge(10), "Academy");
  assert.equal(squadLevelForAge(14), "U16");
  assert.equal(squadLevelForAge(17), "U18");
  const youth = getAcademyPlayers(career).find((player) => player.age === 5)!;
  const trained = setYouthTraining(career, youth.id, "Technical");
  assert.equal(trained.players.find((player) => player.id === youth.id)?.trainingFocus, "Technical");
  assert.equal(setYouthTraining(career, youth.id, "invented focus"), career, "the academy only accepts listed programmes");
  const prospect = getAcademyPlayers(career).find((player) => player.age === 16)!;
  const promoted = promoteYouth(career, prospect.id);
  assert.equal(promoted.players.find((player) => player.id === prospect.id)?.squadLevel, "Reserves");
  assert.ok(promoted.players.find((player) => player.id === prospect.id)!.contractYears >= 3);
  const reserve = getAcademyPlayers(career).find((player) => player.age === 18)!;
  const firstTeam = promoteYouth(career, reserve.id);
  assert.equal(firstTeam.players.find((player) => player.id === reserve.id)?.squadLevel, "First team");
});

test("individual training permanently improves its target attributes and survives rating refreshes", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const prospect = getUserPlayers(career).find((player) => player.age < 24 && player.overall < player.potential)!;
  const before = prospect.attributes!;
  const focused = setPlayerTraining(career, prospect.id, "Finishing");
  assert.equal(focused.players.find((player) => player.id === prospect.id)?.trainingFocus, "Finishing");
  assert.equal(setPlayerTraining(career, prospect.id, "invented focus"), career, "an unknown training programme cannot be assigned");
  const player = focused.players.find((item) => item.id === prospect.id)!;
  player.attributeGrowth = {};
  player.attributeTrainingProgress = { shooting: 0.98, finishing: 0.98, passing: 0.55 };

  const result = playMatchday(focused, 6_281);
  const developed = result.players.find((item) => item.id === prospect.id)!;
  assert.equal(developed.attributeGrowth?.shooting, 1);
  assert.equal(developed.attributeGrowth?.finishing, 1);
  assert.equal(developed.attributeTrainingProgress?.passing, 0.55, "a finishing session must not advance an unrelated skill");
  assert.ok(developed.attributes!.shooting >= before.shooting + 1);
  assert.ok(developed.attributes!.finishing >= before.finishing + 1);

  const savedAndLoaded = normalizeCareer(JSON.parse(JSON.stringify(result)) as typeof result);
  const retained = savedAndLoaded.players.find((item) => item.id === prospect.id)!;
  assert.equal(retained.attributeGrowth?.shooting, 1, "career save/load retains training gains");
  assert.ok(retained.attributes!.shooting >= developed.attributes!.shooting, "career normalisation retains the trained rating");
  assert.ok(getPlayerTrainingSummary(retained).improvedAttributes.some((attribute) => attribute.name === "Finishing" && attribute.value >= 1));
});

test("player roles are position-safe, attribute-aware, and learned through match use and tactical training", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const defender = getUserPlayers(career).find((player) => player.position === "DEF")!;
  assert.ok(getPlayerRoleOptions(defender).includes("Defender"), "the default defender role is available in the squad editor");
  assert.equal(setPlayerRole(career, defender.id, "Playmaker"), career, "a player cannot be assigned a role for another position");
  const changedRole = setPlayerRole(career, defender.id, "Ball-playing defender");
  assert.equal(changedRole.players.find((player) => player.id === defender.id)?.roleFamiliarity, 47, "changing roles slightly lowers role familiarity without resetting the player's experience");
  assert.equal(changedRole.players.find((player) => player.id === defender.id)?.overall, defender.overall, "assigning a tactical job never changes a player's ability rating");
  assert.equal(setPlayerRole(changedRole, defender.id, "Ball-playing defender"), changedRole, "reselecting a role does not reset familiarity");

  const midfielder = getUserPlayers(career).find((player) => player.position === "MID")!;
  const skilledPlaymaker = { ...midfielder, role: "Playmaker", roleFamiliarity: 80, attributes: { ...midfielder.attributes!, passing: 95, vision: 95, dribbling: 95, composure: 95, crossing: 95, positioning: 95 } };
  const poorFitPlaymaker = structuredClone(skilledPlaymaker);
  for (const attribute of Object.keys(poorFitPlaymaker.attributes!) as (keyof NonNullable<typeof poorFitPlaymaker.attributes>)[]) poorFitPlaymaker.attributes![attribute] = 20;
  assert.ok(getPlayerRoleAssessment(skilledPlaymaker).fit > getPlayerRoleAssessment(poorFitPlaymaker).fit + 30, "role suitability reflects the player's actual attributes");

  const starter = career.players.find((player) => player.id === career.lineup[0])!;
  starter.roleFamiliarity = 40;
  const reserve = getUserPlayers(career).find((player) => player.age >= 16 && !career.lineup.includes(player.id) && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0)!;
  const trainedCareer = setPlayerTraining(career, reserve.id, "Tactical");
  const afterMatch = playMatchday(trainedCareer, 6281);
  assert.ok(afterMatch.players.find((player) => player.id === starter.id)!.roleFamiliarity! > 40, "starting minutes improve role understanding");
  assert.ok(afterMatch.players.find((player) => player.id === reserve.id)!.roleFamiliarity! > (reserve.roleFamiliarity ?? 55), "tactical training improves role understanding for non-starters");
  const saveLoaded = normalizeCareer(JSON.parse(JSON.stringify(afterMatch)) as typeof afterMatch);
  assert.equal(saveLoaded.players.find((player) => player.id === starter.id)!.roleFamiliarity, afterMatch.players.find((player) => player.id === starter.id)!.roleFamiliarity, "role familiarity survives save/load");
});

test("position versatility, retraining progress and player preferences survive saves and inform role fit", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const youthMidfielder = career.players.find((player) => player.clubId === career.clubId && player.position === "MID" && player.age >= 16 && player.age < 18 && !career.lineup.includes(player.id) && (player.injuryWeeksRemaining ?? 0) === 0)!;
  assert.ok(youthMidfielder, "the club has an eligible U18 midfielder to retrain");
  youthMidfielder.condition = 55;
  youthMidfielder.positionProficiency = { GK: 8, DEF: 63, MID: 100, FWD: 58 };
  youthMidfielder.positionTrainingProgress = { FWD: 0.9 };
  youthMidfielder.preferredFoot = "Left";
  youthMidfielder.preferredFlank = "Right";
  youthMidfielder.preferredPositions = ["MID"];
  youthMidfielder.preferredRoles = ["Playmaker"];
  youthMidfielder.attributes = { ...youthMidfielder.attributes!, defending: 82, tackling: 80, positioning: 82, pace: 78, stamina: 80, strength: 75, passing: 78, vision: 80, dribbling: 79, finishing: 78, shooting: 76, composure: 80, physical: 80 };
  const steadyConversion = getPositionConversionAssessment(youthMidfielder, "FWD", "Steady");
  const intensiveConversion = getPositionConversionAssessment(youthMidfielder, "FWD", "Intensive");
  assert.equal(getPlayerPositionProficiency(youthMidfielder, "FWD"), 58);
  assert.ok(intensiveConversion.progressPerMatchweek > steadyConversion.progressPerMatchweek, "workload choice changes the actual retraining rate");
  assert.ok(intensiveConversion.attributeFit >= 0 && intensiveConversion.proficiencyCeiling <= 82, "the conversion estimate uses attributes and keeps a bounded ceiling");
  const coachRecommendation = getCoachPositionConversionRecommendation(youthMidfielder);
  assert.ok(coachRecommendation && coachRecommendation.assessment.proficiencyCeiling >= 70, "the coach recommends a realistic role with a reachable standard");
  assert.equal(getPositionConversionPlayerFeedback({ ...youthMidfielder, preferredPositions: ["FWD"], managerRapport: 82, professionalism: 88 }, "FWD", intensiveConversion).stance, "positive", "interest and trust make a player more receptive to conversion");
  assert.equal(getPositionConversionPlayerFeedback({ ...youthMidfielder, managerRapport: 24 }, "FWD", intensiveConversion).stance, "resistant", "low rapport can make the player wary of a new role");
  assert.ok(!getPlayerTrainingOptions({ ...youthMidfielder, age: 13 }).some((option) => option.startsWith("Position: ")), "position conversion is not offered before age 14");
  assert.ok(getPlayerPositionPreferences(youthMidfielder).some((entry) => entry.position === "MID" && entry.preferred), "saved natural-position preference is visible in the profile");
  assert.ok(getPlayerRoleOptions(youthMidfielder).includes("Inside forward"), "a proficient secondary position unlocks its tactical roles");
  assert.ok(getPlayerRolePreferences(youthMidfielder).length > 0, "the profile lists the player's strongest role fits");
  assert.deepEqual(getPlayerFootProfile(youthMidfielder), { preferredFoot: "Left", preferredFlank: "Right" });
  assert.ok(getPlayerTrainingOptions(youthMidfielder).includes("Position: FWD"), "the player can train toward a suitable second position");

  const preferredPositionCareer = setPlayerPositionPreference(career, youthMidfielder.id, "FWD");
  assert.notEqual(preferredPositionCareer, career, "the manager can save a suitable secondary position");
  assert.ok(getPlayerPositionPreferences(preferredPositionCareer.players.find((player) => player.id === youthMidfielder.id)!).find((entry) => entry.position === "FWD")?.preferred, "the manager's preferred secondary position is visible in the player profile");
  const unpreferredPositionCareer = setPlayerPositionPreference(preferredPositionCareer, youthMidfielder.id, "FWD");
  assert.deepEqual(unpreferredPositionCareer.players.find((player) => player.id === youthMidfielder.id)?.preferredPositions, ["MID"], "toggling a secondary position off preserves the natural-position preference");
  const preferredRoleCareer = setPlayerRolePreference(career, youthMidfielder.id, "Inside forward");
  assert.ok(getPlayerRolePreferences(preferredRoleCareer.players.find((player) => player.id === youthMidfielder.id)!).find((entry) => entry.role === "Inside forward")?.preferred, "the manager can save an individual role preference");
  assert.deepEqual(setPlayerRolePreference(preferredRoleCareer, youthMidfielder.id, "Inside forward").players.find((player) => player.id === youthMidfielder.id)?.preferredRoles, ["Playmaker"], "toggling a role preference off restores the prior order");
  assert.equal(setPlayerPositionPreference(career, "not-this-club", "FWD"), career, "the player profile cannot edit another club's preferences");

  const training = setYouthTraining(career, youthMidfielder.id, "Position: FWD");
  assert.notEqual(training, career, "the academy can assign an age-appropriate position plan");
  const intensifiedTraining = setPlayerPositionTrainingIntensity(training, youthMidfielder.id, "Intensive");
  assert.equal(intensifiedTraining.players.find((player) => player.id === youthMidfielder.id)?.positionTrainingIntensity, "Intensive", "the manager can choose an individual conversion workload");
  assert.equal(setPlayerPositionTrainingIntensity(career, "not-this-club", "Intensive"), career, "workload edits are restricted to the managed squad");
  const played = playMatchday(training, 8_822);
  const intensivePlayed = playMatchday(intensifiedTraining, 8_822);
  const developed = played.players.find((player) => player.id === youthMidfielder.id)!;
  const intensiveDevelopment = intensivePlayed.players.find((player) => player.id === youthMidfielder.id)!;
  assert.ok(getPlayerPositionProficiency(developed, "FWD") > 58, "focused training increases positional proficiency without changing the natural position");
  assert.ok((intensiveDevelopment.condition ?? 0) < (developed.condition ?? 0), "intensive conversion work trades recovery for faster learning");
  assert.equal(developed.position, "MID");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(played)) as typeof played);
  const reloaded = restored.players.find((player) => player.id === youthMidfielder.id)!;
  assert.equal(reloaded.positionProficiency?.FWD, developed.positionProficiency?.FWD, "secondary-position progress survives save/load");
  assert.equal(reloaded.positionTrainingProgress?.FWD, developed.positionTrainingProgress?.FWD, "fractional progress survives save/load");
  assert.equal(reloaded.positionTrainingIntensity, "Focused", "the conversion workload persists through career saves");
  assert.equal(reloaded.preferredFoot, "Left");
  assert.deepEqual(reloaded.preferredRoles, ["Playmaker"]);
  assert.equal(setPlayerPrimaryPosition(training, youthMidfielder.id, "FWD"), training, "a player cannot be converted before reaching the suitability threshold");
  const readyToConvert = { ...training, players: training.players.map((player) => player.id === youthMidfielder.id ? { ...player, positionProficiency: { ...player.positionProficiency, FWD: 70 } } : player) };
  const converted = setPlayerPrimaryPosition(readyToConvert, youthMidfielder.id, "FWD");
  const convertedPlayer = converted.players.find((player) => player.id === youthMidfielder.id)!;
  assert.equal(convertedPlayer.position, "FWD", "a player with proven proficiency can take the new primary position");
  assert.equal(getPlayerPositionProficiency(convertedPlayer, "MID"), 100, "the old primary position remains playable after conversion");
});

test("position conversion milestones send a player-linked inbox report with player feedback", () => {
  const career = createCareer("Position Milestone Test", "WPR");
  const player = career.players.find((candidate) => candidate.clubId === career.clubId && candidate.position === "MID" && candidate.age >= 16 && candidate.age < 18 && !career.lineup.includes(candidate.id))!;
  player.trainingFocus = "Position: DEF";
  player.positionTrainingIntensity = "Focused";
  player.positionProficiency = { MID: 100, DEF: 39, FWD: 34 };
  player.positionTrainingProgress = { DEF: 0.99 };
  player.managerRapport = 22;
  player.attributes = { ...player.attributes!, defending: 90, tackling: 88, positioning: 86, stamina: 78, strength: 76, passing: 61, physical: 79 };

  const progressed = playMatchday(career, 6_201);
  const milestone = getManagerInbox(progressed).find((message) => message.id.includes(`-${player.id}-DEF-40`));
  assert.ok(milestone, "crossing the 40-point threshold creates an inbox report");
  assert.equal(milestone.category, "Training");
  assert.ok(milestone.references?.some((reference) => reference.kind === "player" && reference.id === player.id), "the report links back to the player's profile");
  assert.match(milestone.body, /trust|player is|player likes/i, "the coaching report includes the player's view of the plan");
});

test("AI clubs select and progress one attribute-led position conversion at a time", () => {
  const career = createCareer("AI Conversion Test", "WPR");
  const rival = career.clubs.find((club) => club.id !== career.clubId && club.leagueId === getClub(career).leagueId)!;
  const roster = career.players.filter((player) => player.clubId === rival.id);
  for (const player of roster) {
    player.age = 38;
    player.position = "MID";
    player.trainingFocus = "Rest";
  }
  const prospect = roster[0];
  prospect.age = 23;
  prospect.potential = Math.max(80, prospect.overall + 10);
  prospect.trainingFocus = "Balanced";
  prospect.positionProficiency = { MID: 100, DEF: 58, FWD: 35 };
  prospect.attributes = { ...prospect.attributes!, defending: 88, tackling: 86, positioning: 84, pace: 72, stamina: 76, strength: 79, passing: 62, physical: 81 };

  runAIPositionDevelopmentWeek(career, rival.id, roster, [prospect.id]);
  assert.equal(prospect.trainingFocus, "Position: DEF", "the AI selects a suitable role where its squad has room");
  assert.equal(prospect.position, "MID", "starting a plan does not instantly change the player's position");
  assert.ok((prospect.positionTrainingProgress?.DEF ?? 0) > 0, "the AI player accumulates gradual matchweek progress");
  assert.equal(runAIPositionDevelopmentWeek(career, career.clubId, career.players.filter((player) => player.clubId === career.clubId)), undefined, "AI development does not overwrite the user's individual plan controls");
});

test("AI clubs run deterministic weekly player training alongside the managed club", () => {
  const career = createCareer("AI Weekly Training Test", "WPR");
  const fixture = career.fixtures.find((item) => item.round === career.round && [item.homeClubId, item.awayClubId].includes(career.clubId));
  assert.ok(fixture);
  const rivalId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const rival = career.clubs.find((club) => club.id === rivalId)!;
  const roster = career.players.filter((player) => player.clubId === rival.id);
  for (const player of roster) {
    player.age = 38;
    player.trainingFocus = "Rest";
  }
  const prospect = roster[0];
  prospect.age = 23;
  prospect.potential = prospect.overall + 5;
  prospect.trainingFocus = "Technical";
  prospect.roleFamiliarity = 60;
  prospect.attributeTrainingProgress = {};
  prospect.attributeGrowth = {};
  const aiManager = rival.staff?.find((person) => person.role === "First-Team Manager");
  assert.ok(aiManager, "the AI weekly training case needs an appointed manager");
  aiManager.professionalQualifications = [{
    courseId: "foundation-coaching",
    title: "Foundation Coach",
    focus: "Player development",
    completedDate: "01 Jul 2026",
    attempt: 1,
  }];
  const replayRoster = structuredClone(roster);
  const replayCareer = { ...career, players: replayRoster };
  const unqualifiedCareer = structuredClone(career);
  const unqualifiedClub = unqualifiedCareer.clubs.find((club) => club.id === rival.id)!;
  unqualifiedClub.staff!.find((person) => person.role === "First-Team Manager")!.professionalQualifications = [];
  const unqualifiedRoster = unqualifiedCareer.players.filter((player) => player.clubId === rival.id);

  runAIPlayerTrainingWeek(career, rival.id, roster, [prospect.id]);
  runAIPlayerTrainingWeek(replayCareer, rival.id, replayRoster, [prospect.id]);
  runAIPlayerTrainingWeek(unqualifiedCareer, rival.id, unqualifiedRoster, [prospect.id]);

  const trained = roster.find((player) => player.id === prospect.id)!;
  const replayed = replayRoster.find((player) => player.id === prospect.id)!;
  const unqualifiedProspect = unqualifiedRoster.find((player) => player.id === prospect.id)!;
  assert.ok((trained.attributeTrainingProgress?.passing ?? 0) > 0, "technical training accumulates progress for an AI player");
  assert.ok((trained.overallProgress ?? 0) > (unqualifiedProspect.overallProgress ?? 0), "an AI manager's player-development qualification improves the same growth meter it improves for a managed squad");
  assert.equal(trained.attributeTrainingProgress?.pace, undefined, "technical training advances only its assigned attributes");
  assert.equal(trained.roleFamiliarity, 61.15, "AI starters build role familiarity as they train and play");
  assert.deepEqual(trained.attributeTrainingProgress, replayed.attributeTrainingProgress, "the same club, week and player produce repeatable development");
  assert.deepEqual(trained.attributeGrowth, replayed.attributeGrowth, "weekly attribute gains are deterministic");
  assert.equal(runAIPlayerTrainingWeek(career, career.clubId, career.players.filter((player) => player.clubId === career.clubId)), undefined, "the AI routine leaves manager-controlled training to the manager path");

  career.fixtures = [structuredClone(fixture)];
  const progressBeforeMatchday = trained.attributeTrainingProgress?.passing ?? 0;
  const advanced = playMatchday(career, 1_442_006);
  const progressedAfterMatchday = advanced.players.find((player) => player.id === prospect.id)!;
  assert.ok((progressedAfterMatchday.attributeTrainingProgress?.passing ?? 0) > progressBeforeMatchday, "AI weekly training runs as part of ordinary matchday processing");
});

test("AI position conversion preserves the old position and only promotes into a squad need", () => {
  const career = createCareer("AI Conversion Completion Test", "WPR");
  const rival = career.clubs.find((club) => club.id !== career.clubId && club.leagueId === getClub(career).leagueId)!;
  const roster = career.players.filter((player) => player.clubId === rival.id);
  for (const player of roster) {
    player.age = 38;
    player.position = "MID";
    player.trainingFocus = "Rest";
  }
  const prospect = roster[0];
  prospect.age = 25;
  prospect.trainingFocus = "Position: DEF";
  prospect.positionTrainingIntensity = "Focused";
  prospect.positionTrainingProgress = { DEF: 0.95 };
  prospect.positionProficiency = { MID: 100, DEF: 69, FWD: 30 };
  prospect.attributes = { ...prospect.attributes!, defending: 88, tackling: 86, positioning: 84, pace: 72, stamina: 76, strength: 79, passing: 62, physical: 81 };

  runAIPositionDevelopmentWeek(career, rival.id, roster, [prospect.id]);
  assert.equal(prospect.position, "DEF", "the AI promotes a trained secondary position when its squad needs cover there");
  assert.equal(getPlayerPositionProficiency(prospect, "MID"), 100, "the former primary position remains fully familiar");
  assert.deepEqual(prospect.preferredPositions?.slice(0, 2), ["DEF", "MID"]);
  assert.equal(prospect.trainingFocus, "Balanced", "the completed plan returns to regular training");
  assert.ok(career.news.some((item) => item.id.includes(`-${prospect.id}-DEF`)), "a same-league conversion appears as a clickable coaching report");
});

test("national teammates retain established chemistry when joining the same club", () => {
  const career = createCareer("National link", "WPR");
  const [first, second] = career.players.filter(player => player.clubId === career.clubId && player.age >= 16);
  first.internationalMatchIds = ["international-shared"];
  second.internationalMatchIds = ["international-shared"];
  career.playerPairChemistry = [];
  const link = getTacticalChemistry(career, [first.id, second.id]).links[0];
  assert.ok(link.rating >= 75);
  assert.match(link.explanation, /national team/);
  second.internationalMatchIds = [];
  assert.ok(getTacticalChemistry(career, [first.id, second.id]).links[0].rating < 55);
});

test("tactical partnerships combine shared minutes and role fit, persist across saves and stay separate from shape familiarity", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const opposingClubId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  career.style = "Possession";
  const defender = career.players.find((player) => career.lineup.includes(player.id) && player.position === "DEF")!;
  const midfielder = career.players.find((player) => career.lineup.includes(player.id) && player.position === "MID")!;
  defender.role = "Ball-playing defender";
  defender.roleFamiliarity = 76;
  defender.trainingFocus = "Tactical";
  midfielder.role = "Playmaker";
  midfielder.roleFamiliarity = 70;
  midfielder.trainingFocus = "Tactical";
  defender.nationality = "French";
  midfielder.nationality = "Japanese";
  const [playerAId, playerBId] = [defender.id, midfielder.id].sort();
  career.playerPairChemistry = [{ playerAId, playerBId, sharedMinutes: 1_800, lastPlayedSeason: 1, lastPlayedRound: 8 }];
  career.tacticalFamiliarity = 82;

  const first = getTacticalChemistry(career, [defender.id, midfielder.id]);
  const link = first.links[0];
  assert.ok(link);
  assert.equal(link.roleCompatibility, 8, "the build-up roles make a complementary link");
  assert.ok(link.tacticalFit >= 74, "chemistry separates position and style fit from shared experience");
  assert.equal(link.tacticalFitBand, "good");
  assert.match(link.tacticalExplanation, /suit their assigned positions/);
  assert.equal(link.sharedMinutes, 1_800);
  assert.equal(first.tacticalFamiliarity, 82, "team shape understanding is reported separately");
  assert.ok(first.matchImpact > 0 && first.matchImpact <= 0.32, "established player connections add a small, capped performance adjustment");

  const nationalityChanged = structuredClone(career);
  nationalityChanged.players.find((player) => player.id === defender.id)!.nationality = "Ghanaian";
  nationalityChanged.players.find((player) => player.id === midfielder.id)!.nationality = "Norwegian";
  assert.deepEqual(getTacticalChemistry(nationalityChanged, [defender.id, midfielder.id]).links, first.links, "nationality alone never changes chemistry");

  const savedAndLoaded = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(savedAndLoaded.playerPairChemistry, career.playerPairChemistry?.map((pair) => ({ ...pair, clubId: career.clubId })), "legacy pair evidence is scoped to its club on save load");
  assert.equal(savedAndLoaded.schemaVersion, 56);
  const afterMatch = playMatchday(savedAndLoaded, 73_821);
  const updatedPair = afterMatch.playerPairChemistry?.find((pair) => pair.playerAId === playerAId && pair.playerBId === playerBId);
  assert.ok(updatedPair && updatedPair.sharedMinutes > 1_800, "players who share a match build pairing experience");
  assert.equal(updatedPair.clubId, career.clubId, "pair minutes are scoped to the club that played them");
  assert.ok(afterMatch.playerPairChemistry?.some((pair) => pair.clubId === opposingClubId), "AI-controlled teams also retain shared match experience");
  assert.equal(updatedPair.sharedTrainingSessions, 1, "players assigned tactical training build their partnership away from match minutes");
  const restedPair = { ...updatedPair, sharedMinutes: 2_000 };
  const replacement = getUserPlayers(afterMatch).find((player) => player.position === defender.position && player.id !== defender.id && !afterMatch.lineup.includes(player.id) && (player.injuryWeeksRemaining ?? 0) === 0 && (player.suspensionMatchesRemaining ?? 0) === 0)!;
  const decayCareer = { ...afterMatch, playerPairChemistry: [restedPair], lineup: afterMatch.lineup.map((id) => id === defender.id ? replacement.id : id) };
  const nextMatch = playMatchday(decayCareer, 73_822);
  const decayedPair = nextMatch.playerPairChemistry?.find((pair) => pair.playerAId === playerAId && pair.playerBId === playerBId);
  assert.ok(decayedPair);
  assert.equal(decayedPair.sharedMinutes, restedPair.sharedMinutes - 24, "players who stop sharing the pitch slowly lose familiarity");
});

test("chemistry pitch links follow defensive, midfield and same-side wide relationships", () => {
  const slots = [
    { playerId: "keeper", position: "GK" as const, detailedPosition: "GK" as const, lineIndex: 0, x: 50, y: 94 },
    { playerId: "leftBack", position: "DEF" as const, detailedPosition: "DL" as const, lineIndex: 1, x: 18, y: 76 },
    { playerId: "leftCentreBack", position: "DEF" as const, detailedPosition: "DC" as const, lineIndex: 1, x: 39, y: 76 },
    { playerId: "rightCentreBack", position: "DEF" as const, detailedPosition: "DC" as const, lineIndex: 1, x: 61, y: 76 },
    { playerId: "rightBack", position: "DEF" as const, detailedPosition: "DR" as const, lineIndex: 1, x: 82, y: 76 },
    { playerId: "leftMidfielder", position: "MID" as const, detailedPosition: "CM" as const, lineIndex: 2, x: 24, y: 55 },
    { playerId: "centralMidfielder", position: "MID" as const, detailedPosition: "CDM" as const, lineIndex: 2, x: 50, y: 55 },
    { playerId: "rightMidfielder", position: "MID" as const, detailedPosition: "CM" as const, lineIndex: 2, x: 76, y: 55 },
    { playerId: "leftWinger", position: "FWD" as const, detailedPosition: "LW" as const, lineIndex: 3, x: 25, y: 30 },
    { playerId: "striker", position: "FWD" as const, detailedPosition: "ST" as const, lineIndex: 3, x: 50, y: 30 },
    { playerId: "rightWinger", position: "FWD" as const, detailedPosition: "RW" as const, lineIndex: 3, x: 76, y: 30 },
  ];
  const links = getChemistryPitchPairKeys(slots);
  const hasLink = (first: string, second: string) => links.has([first, second].sort().join("\u0000"));

  assert.ok(hasLink("rightBack", "keeper"), "the goalkeeper connects to every defender");
  assert.ok(hasLink("rightBack", "rightCentreBack"), "defenders connect along the back line");
  assert.ok(hasLink("rightBack", "rightMidfielder"), "the fullback connects into its adjacent midfield lane");
  assert.ok(hasLink("rightBack", "centralMidfielder"), "the fullback connects to the holding midfielder who covers its side");
  assert.ok(hasLink("rightBack", "rightWinger"), "the fullback connects to the winger in its lane");
  assert.ok(hasLink("keeper", "leftBack"), "the other side of the defensive line is also linked to the goalkeeper");
});

test("chemistry links fullbacks in a midfield line to the goalkeeper, centre-back, wide player and central cover", () => {
  const slots = [
    { playerId: "keeper", position: "GK" as const, detailedPosition: "GK" as const, lineIndex: 0, x: 50, y: 94 },
    { playerId: "leftCentreBack", position: "DEF" as const, detailedPosition: "DC" as const, lineIndex: 1, x: 25, y: 76 },
    { playerId: "centreBack", position: "DEF" as const, detailedPosition: "DC" as const, lineIndex: 1, x: 50, y: 76 },
    { playerId: "rightCentreBack", position: "DEF" as const, detailedPosition: "DC" as const, lineIndex: 1, x: 75, y: 76 },
    { playerId: "leftWingBack", position: "MID" as const, detailedPosition: "DL" as const, lineIndex: 2, x: 15, y: 55 },
    { playerId: "centralMidfielder", position: "MID" as const, detailedPosition: "CM" as const, lineIndex: 2, x: 40, y: 55 },
    { playerId: "holdingMidfielder", position: "MID" as const, detailedPosition: "CDM" as const, lineIndex: 2, x: 60, y: 55 },
    { playerId: "rightWingBack", position: "MID" as const, detailedPosition: "DR" as const, lineIndex: 2, x: 85, y: 55 },
    { playerId: "leftWinger", position: "FWD" as const, detailedPosition: "LW" as const, lineIndex: 3, x: 20, y: 30 },
    { playerId: "striker", position: "FWD" as const, detailedPosition: "ST" as const, lineIndex: 3, x: 50, y: 30 },
    { playerId: "rightWinger", position: "FWD" as const, detailedPosition: "RW" as const, lineIndex: 3, x: 80, y: 30 },
  ];
  const links = getChemistryPitchPairKeys(slots);
  const hasLink = (first: string, second: string) => links.has([first, second].sort().join("\u0000"));

  assert.ok(hasLink("rightWingBack", "keeper"), "a wing-back retains the goalkeeper connection when deployed in midfield");
  assert.ok(hasLink("rightWingBack", "rightCentreBack"), "a wing-back links to the nearest centre-back behind them");
  assert.ok(hasLink("rightWingBack", "rightWinger"), "a wing-back links to the same-side wide attacker");
  assert.ok(hasLink("rightWingBack", "centralMidfielder"), "a wing-back links to central midfield cover");
  assert.ok(hasLink("rightWingBack", "holdingMidfielder"), "a wing-back also links to the holding midfielder when present");
});

test("chemistry pitch connections grow with shared minutes and stop at the display cap", () => {
  assert.equal(chemistryPitchLineWidth(0), 1.8);
  assert.ok(chemistryPitchLineWidth(1_800) > chemistryPitchLineWidth(0));
  assert.ok(chemistryPitchLineWidth(8_000) > chemistryPitchLineWidth(1_800));
  assert.equal(chemistryPitchLineWidth(20_000), chemistryPitchLineWidth(10_000));
});

test("squad position sorting follows the football line from goalkeeper to striker in either direction", () => {
  const ascending = [...DETAILED_POSITION_ORDER].sort((first, second) => compareDetailedPositionOrder(first, second, "asc"));
  const descending = [...DETAILED_POSITION_ORDER].sort((first, second) => compareDetailedPositionOrder(first, second, "desc"));
  assert.deepEqual(ascending, ["GK", "DL", "DC", "DR", "CDM", "CM", "CAM", "LW", "RW", "ST"]);
  assert.deepEqual(descending, [...ascending].reverse());
});

test("individual tactical instructions are position-safe, learned through match use and influence team preparation", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const defender = career.players.find((player) => career.lineup.includes(player.id) && player.position === "DEF")!;
  const balanced = getPlayerInstructionAssessment(career, defender.id);
  const playerIndex = new Map(career.players.map((player) => [player.id, player]));
  assert.deepEqual(getPlayerInstructionAssessment(career, defender.id, playerIndex), balanced, "the matchday player index returns the same instruction assessment");
  assert.ok(getPlayerIndividualInstructionOptions(defender.position).includes("Step into midfield"));
  assert.equal(setPlayerIndividualInstruction(career, defender.id, "Run in behind"), career, "a defender cannot receive a forward-only instruction");
  const instructed = setPlayerIndividualInstruction(career, defender.id, "Step into midfield");
  const plan = getPlayerInstructionAssessment(instructed, defender.id);
  assert.equal(plan.instruction, "Step into midfield");
  assert.equal(plan.familiarity, 42, "a new individual instruction needs to be learned");
  assert.notEqual(getPlayerInstructionMatchImpact(instructed, defender.id), 0, "player fit and instruction context affect the managed team's match preparation");
  assert.equal(getPlayerInstructionMatchImpact(instructed, defender.id, playerIndex), getPlayerInstructionMatchImpact(instructed, defender.id), "indexed player lookup preserves tactical match impact");
  assert.equal(setPlayerIndividualInstruction(instructed, defender.id, "Step into midfield"), instructed, "reselecting an instruction does not reset its familiarity");

  const live = advanceManagedMatch(startManagedMatch(instructed, { substitutions: [], secondHalfDirective: "Balanced" }, 5217));
  assert.ok(live.activeMatch?.playSequence?.some((action) => action.playerId === defender.id && action.description.includes("steps into midfield")), "the live sequence visibly follows the selected defender instruction");
  const played = playMatchday(instructed, 5217);
  assert.ok(getPlayerInstructionAssessment(played, defender.id).familiarity > 42, "match minutes improve understanding of an individual instruction");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(played)) as typeof played);
  assert.deepEqual(restored.individualInstructions?.[defender.id], played.individualInstructions?.[defender.id], "instruction and understanding survive save/load");
  assert.equal(restored.schemaVersion, 56);
  assert.equal(getPlayerInstructionMatchImpact({ ...restored, individualInstructions: { [defender.id]: { instruction: "Step into midfield", familiarity: 900 } } }, defender.id) <= 0.42, true, "instruction impact is capped");
  assert.ok(balanced.fit >= 50);
});

test("saved tactical systems restore the full plan, safely replace unavailable starters and enforce the preset limit", () => {
  const base = createCareer("Jamie Taylor", "WPR");
  const defender = base.players.find((player) => base.lineup.includes(player.id) && player.position === "DEF")!;
  const positionedPlayer = base.players.find((player) => base.lineup.includes(player.id) && player.id !== defender.id)!;
  const withRole = setPlayerRole(base, defender.id, "Ball-playing defender");
  const withInstruction = setPlayerIndividualInstruction(withRole, defender.id, "Step into midfield");
  const prepared = setSetPieceSelection(withInstruction, "cornerRoutine", "Far-post overload");
  prepared.formation = "4-2-3-1";
  prepared.style = "High press";
  prepared.mentality = "Attacking";
  prepared.pressingIntensity = 82;
  prepared.defensiveLine = 69;
  prepared.passingTempo = 74;
  prepared.attackingWidth = 63;
  prepared.defensiveCompactness = 87;
  prepared.tacticalPhasePlan = { onBall: "Play through the press", transition: "Release quickly", offBall: "Protect the centre" };
  prepared.tacticalFamiliarity = 77;
  prepared.playerPositions = { [`In possession|${positionedPlayer.id}`]: { x: 243, y: 419 } };
  const saved = saveTacticalSystem(prepared, "Press and pin");
  assert.notEqual(saved, prepared);
  const system = saved.tacticalSystems![0];
  assert.equal(saved.activeTacticalSystemId, system.id);
  assert.equal(system.playerRoles[defender.id], "Ball-playing defender");
  assert.equal(system.playerRoleFamiliarity[defender.id], 47);
  assert.equal(system.individualInstructions[defender.id].instruction, "Step into midfield");
  assert.equal(system.setPiecePlan.cornerRoutine, "Far-post overload");
  assert.equal(system.defensiveCompactness, 87);
  assert.deepEqual(system.tacticalPhasePlan, { onBall: "Play through the press", transition: "Release quickly", offBall: "Protect the centre" });

  const manualEdits = structuredClone(saved);
  manualEdits.formation = "5-3-2";
  manualEdits.style = "Counter attack";
  manualEdits.lineup = [...manualEdits.lineup].reverse();
  manualEdits.tacticalFamiliarity = 10;
  manualEdits.individualInstructions = {};
  manualEdits.players.find((player) => player.id === defender.id)!.role = "Defender";
  manualEdits.players.find((player) => player.id === defender.id)!.injuryWeeksRemaining = 2;
  manualEdits.activeTacticalSystemId = null;
  const loaded = loadTacticalSystem(manualEdits, system.id);
  assert.equal(loaded.formation, "4-2-3-1");
  assert.equal(loaded.style, "High press");
  assert.equal(loaded.mentality, "Attacking");
  assert.equal(loaded.pressingIntensity, 82);
  assert.equal(loaded.defensiveLine, 69);
  assert.equal(loaded.passingTempo, 74);
  assert.equal(loaded.attackingWidth, 63);
  assert.equal(loaded.defensiveCompactness, 87);
  assert.deepEqual(loaded.tacticalPhasePlan, { onBall: "Play through the press", transition: "Release quickly", offBall: "Protect the centre" });
  assert.equal(loaded.tacticalFamiliarity, 77);
  assert.equal(loaded.lineup.length, 11);
  assert.equal(new Set(loaded.lineup).size, 11);
  assert.ok(!loaded.lineup.includes(defender.id), "the injured saved starter is replaced");
  assert.equal(loaded.players.find((player) => player.id === defender.id)!.role, "Ball-playing defender", "the preset restores player jobs");
  assert.equal(loaded.individualInstructions?.[defender.id].instruction, "Step into midfield", "the preset restores its instruction snapshot");
  assert.deepEqual(loaded.playerPositions?.[`In possession|${positionedPlayer.id}`], { x: 243, y: 419 });
  assert.equal(loaded.setPiecePlan!.cornerRoutine, "Far-post overload");

  let library = saved;
  for (let index = 2; index <= 8; index += 1) library = saveTacticalSystem({ ...library, activeTacticalSystemId: null }, `System ${index}`);
  assert.equal(library.tacticalSystems!.length, 8);
  assert.equal(saveTacticalSystem(library, "Ninth system"), library, "a ninth system cannot exceed the per-career limit");
  assert.equal(saveTacticalSystem(library, "press and pin"), library, "names are unique without regard to letter case");
  const updated = saveTacticalSystem(library, "Press and pin v2", library.tacticalSystems![0].id);
  assert.equal(updated.tacticalSystems!.length, 8);
  assert.equal(updated.tacticalSystems![0].name, "Press and pin v2");
  const normalized = normalizeCareer(JSON.parse(JSON.stringify(updated)) as typeof updated);
  assert.equal(normalized.tacticalSystems!.length, 8);
  assert.equal(normalized.schemaVersion, 54);
  const deleted = deleteTacticalSystem({ ...normalized, activeTacticalSystemId: normalized.tacticalSystems![0].id }, normalized.tacticalSystems![0].id);
  assert.equal(deleted.tacticalSystems!.length, 7);
  assert.equal(deleted.activeTacticalSystemId, null);
});

test("academy recruitment signs an unattached five-year-old into the right pathway", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const prospect = getYouthCandidates(career).find((player) => player.age === 5)!;
  const balance = getClub(career).balance;
  assert.equal(signYouthPlayer(career, prospect.id), career, "an unscouted youth prospect cannot be signed");
  const report = advanceCareerDays(scoutPlayer(career, prospect.id), 14);
  assert.ok(getScoutingReport(report, prospect.id));
  const signed = signYouthPlayer(approveYouthForRegistration(report, prospect.id), prospect.id);
  const player = signed.players.find((item) => item.id === prospect.id)!;
  assert.equal(player.clubId, career.clubId);
  assert.equal(player.squadLevel, "Foundation");
  assert.equal(player.wage, 0);
  assert.equal(player.contractYears, 0);
  assert.ok(getClub(signed).balance < balance);
  assert.ok(getAcademyPlayers(signed).some((item) => item.id === prospect.id));
  assert.ok(signed.news.some((item) => item.headline.includes("joins") && item.body.includes("5-year-old")));
});

test("global player directory includes reserves and listings hide ability and potential", () => {
  const counts = getWorldPlayerCounts();
  assert.equal(WORLD_PLAYER_COUNT, 265_000 + (ENGLISH_CLUB_SEEDS.length + WORLD_CLUB_COUNT) * 4);
  assert.equal(counts.total, WORLD_PLAYER_COUNT);
  assert.equal(counts.firstTeam + counts.reserves + counts.academy + counts.freeAgents, WORLD_PLAYER_COUNT);
  const firstTeam = searchWorldDatabase("", "First team", 0, 12);
  const academy = searchWorldDatabase("", "Academy", 0, 12);
  const freeAgents = searchWorldDatabase("", "Free agent", 0, 12);
  assert.equal(firstTeam.players.length, 12);
  assert.equal(academy.players.length, 12);
  assert.equal(freeAgents.players.length, 12);
  assert.ok(firstTeam.hasMore && academy.hasMore && freeAgents.hasMore);
  const activeWorldPlayers = searchWorldDatabase("", "All players", 0, 12, { excludePlayerIds: new Set([firstTeam.players[0].id]) });
  assert.equal(activeWorldPlayers.total, WORLD_PLAYER_COUNT - 1);
  assert.ok(!activeWorldPlayers.players.some((player) => player.id === firstTeam.players[0].id));
  assert.equal("overall" in firstTeam.players[0], false);
  assert.equal("potential" in firstTeam.players[0], false);
  assert.ok(getWorldPlayerDetails(firstTeam.players[0].id)?.overall);
  const detail = getWorldPlayerDetails(firstTeam.players[0].id)!;
  assert.notEqual(firstTeam.players[0].country, "Unknown");
  assert.ok(detail.dateOfBirth && detail.birthPlace && detail.clubHistory?.length && detail.attributes);
  const seededClubId = WORLD_CLUB_SEEDS[0].short;
  const clubSquad = listWorldPlayersForClub(seededClubId, "First team", "", 0, 20);
  const clubAcademy = listWorldPlayersForClub(seededClubId, "Academy", "", 0, 20);
  assert.equal(clubSquad.players.length, 20);
  assert.ok(clubSquad.players.every((player) => player.clubId === seededClubId && player.group === "First team"));
  assert.ok(clubAcademy.players.every((player) => player.clubId === seededClubId && player.group === "Academy"));
  assert.equal("overall" in clubSquad.players[0], false, "the directory roster hides ratings until the manager scouts a player");
  assert.ok(clubSquad.hasMore, "the club dossier can page through its generated first team");
  assert.ok(clubAcademy.total >= 12, "each club receives an academy roster in the global player database");
});

test("world player search filters by position, age and country before pagination", () => {
  const filters = { position: "GK" as const, minAge: 18, maxAge: 21, country: "Germany" };
  const firstPage = searchWorldDatabase("", "First team", 0, 12, filters);
  const nextPage = searchWorldDatabase("", "First team", 1, 12, filters);
  assert.ok(firstPage.total > 12);
  assert.equal(firstPage.players.length, 12);
  assert.equal(nextPage.total, firstPage.total);
  assert.ok(firstPage.players.every((player) => player.position === "GK" && player.age >= 18 && player.age <= 21 && player.country === "Germany"));
  assert.ok(nextPage.players.every((player) => player.position === "GK" && player.age >= 18 && player.age <= 21 && player.country === "Germany"));
  assert.notEqual(firstPage.players[0].id, nextPage.players[0].id);
});

test("world player search filters detailed positions before pagination", () => {
  const firstPage = searchWorldDatabase("", "First team", 0, 12, { detailedPosition: "DL" });
  const nextPage = searchWorldDatabase("", "First team", 1, 12, { detailedPosition: "DL" });
  assert.ok(firstPage.total > 12, "the generated world includes enough natural left-backs for paging");
  assert.equal(firstPage.players.length, 12);
  assert.equal(nextPage.total, firstPage.total);
  assert.ok(firstPage.players.every((player) => getPlayerDetailedPositions(player)[0]?.position === "DL"));
  assert.ok(nextPage.players.every((player) => getPlayerDetailedPositions(player)[0]?.position === "DL"));
  assert.notEqual(firstPage.players[0].id, nextPage.players[0].id);

  const secondaryOnlyIncluded = searchWorldDatabase("", "First team", 0, 100, { detailedPosition: "DC", includeSecondaryPositions: true });
  assert.ok(secondaryOnlyIncluded.players.some((player) => getPlayerDetailedPositions(player)[0]?.position !== "DC"), "secondary-position search includes suitable players whose best role is elsewhere");
  assert.ok(secondaryOnlyIncluded.players.every((player) => (player.detailedPositionProficiency?.DC ?? 0) >= 58));
});

test("fictional international clubs use country-specific naming and league styles", () => {
  const countries = ["Spain", "France", "Japan"];
  const profiles = countries.map((country) => searchWorldDatabase("", "First team", 0, 1, { country }).players[0]!);
  assert.equal(new Set(profiles.map((profile) => profile.country)).size, profiles.length);
  assert.equal(new Set(profiles.map((profile) => profile.clubName)).size, profiles.length);
  assert.deepEqual(profiles.map((profile) => profile.leagueName), ["Argentina Premier Division", "France Premier Division", "Japan Premier Division"]);
});

test("scouting reports are filed to the manager and commissioning club", () => {
  const career = createCareer("Jamie Taylor", "EMT");
  const listing = searchWorldDatabase("", "First team", 0, 1).players[0];
  const cost = getScoutingCost(career, listing.id);
  const commissioned = scoutPlayer(career, listing.id);
  assert.equal(getScoutingReport(commissioned, listing.id), null, "ratings stay hidden while a report is in progress");
  const days = getScoutingDaysRemaining(commissioned, listing.id);
  assert.ok(days >= 5 && days <= 14);
  assert.equal(getClub(commissioned).balance, getClub(career).balance - cost);
  assert.equal(scoutPlayer(commissioned, listing.id), commissioned, "an assignment cannot be commissioned or charged twice");
  assert.equal(getScoutingCost(commissioned, listing.id), 0);
  const fourDays = advanceCareerDays(commissioned, days - 1);
  assert.equal(getScoutingDaysRemaining(fourDays, listing.id), 1);
  assert.equal(getScoutingReport(fourDays, listing.id), null, "the report stays private through the fourth day");
  const scouted = advanceCareerDays(fourDays, 1);
  const report = getScoutingReport(scouted, listing.id)!;
  assert.ok(report);
  assert.equal(report.managerId, career.id);
  assert.equal(report.clubId, career.clubId);
  assert.equal(getScoutingAssignment(scouted, listing.id), null);
  assert.equal(getClub(scouted).balance, getClub(career).balance - cost);
  const managerMoved = structuredClone(scouted);
  managerMoved.clubId = "WPR";
  assert.equal(getScoutingReport(managerMoved, listing.id)?.currentAbility, report.currentAbility);
  const colleagueAtOldClub = structuredClone(scouted);
  colleagueAtOldClub.id = "another-manager-career";
  assert.equal(getScoutingReport(colleagueAtOldClub, listing.id)?.potential, report.potential);
  assert.ok(scouted.finance[0].label.includes("Scouting assessment"));
  assert.ok(scouted.news.some((item) => item.headline.includes("assessment complete") && item.body.includes("scouting assessment")));
  assert.ok((report.confidence ?? 0) > 0 && (report.confidence ?? 100) < 100);
  assert.ok(report.estimatedAttributes && report.strengths?.length);
  const repeated = scoutPlayer(scouted, listing.id, true);
  assert.notEqual(repeated, scouted);
  assert.ok(getScoutingReport(repeated, listing.id), "the old report remains available while the new one is commissioned");
  const repeatDays = getScoutingDaysRemaining(repeated, listing.id);
  const refined = advanceCareerDays(repeated, repeatDays);
  const latest = getScoutingReport(refined, listing.id)!;
  assert.ok((latest.confidence ?? 0) > (report.confidence ?? 0));
  assert.notEqual(latest.id, report.id);
});

test("scouted world free agents and academy players can join a career", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const freeListing = searchWorldDatabase("", "Free agent", 0, 1).players[0];
  const freeReport = advanceCareerDays(scoutPlayer(career, freeListing.id), 14);
  const freeSigned = buyPlayer(freeReport, freeListing.id, 0);
  assert.equal(freeSigned.players.find((player) => player.id === freeListing.id)?.clubId, career.clubId);

  const academyListing = searchWorldDatabase("", "Free agent", 0, 1, { minAge: 5, maxAge: 17, country: "England" }).players[0];
  const youthReport = advanceCareerDays(scoutPlayer(freeSigned, academyListing.id), 14);
  assert.ok(getScoutingReport(youthReport, academyListing.id));
  const academySigned = signYouthPlayer(approveYouthForRegistration(youthReport, academyListing.id), academyListing.id);
  const youth = academySigned.players.find((player) => player.id === academyListing.id)!;
  assert.equal(youth.clubId, career.clubId);
  assert.ok(youth.age < 18);
  assert.equal(youth.squadLevel, squadLevelForAge(youth.age));
});

test("older local saves gain the new optional stadium, badge and pressure data", () => {
  const career = createCareer("Alex Morgan", "WPR");
  const legacy = structuredClone(career);
  legacy.lineup = legacy.players.filter((player) => player.clubId === legacy.clubId && player.age >= 16).sort((a, b) => b.overall - a.overall).slice(0, 11).map((player) => player.id);
  delete legacy.schemaVersion;
  delete legacy.calendarDate;
  delete legacy.managerLeave;
  delete legacy.pressure;
  legacy.players.forEach((player) => { delete player.condition; });
  delete legacy.clubs[0].stadium.standTiers;
  delete legacy.clubs[0].stadium.acquiredLand;
  delete legacy.clubs[0].badge;
  Reflect.deleteProperty(legacy.clubs[0].aiTactics!, "style");
  delete legacy.clubs[0].dna;
  delete legacy.clubs[0].projectHistory;
  delete legacy.clubs[0].boardAgenda;
  delete legacy.scoutingReports;
  delete legacy.playerLoans;
  delete legacy.awardHistory;
  delete legacy.managerCareerHistory;
  delete legacy.managerContract;
  const restored = normalizeCareer(legacy);
  assert.equal(restored.pressure, 18);
  assert.equal(restored.clubs[0].stadium.standTiers?.north, restored.clubs[0].stadium.tiers);
  assert.deepEqual(restored.clubs[0].stadium.acquiredLand, [], "legacy stadium saves start with no acquired neighboring land");
  assert.ok(restored.clubs[0].badge);
  assert.equal(restored.managerCareerHistory?.length, 1, "older saves receive a current manager appointment");
  assert.equal(restored.managerCareerHistory?.[0].endSeason, null);
  assert.equal(restored.managerContract?.clubId, restored.clubId);
  assert.deepEqual(restored.managerCareerHistory?.[0].contract, restored.managerContract, "older saves receive a contract on their current appointment");
  assert.ok(restored.clubs[0].dna);
  assert.equal(restored.clubs[0].aiTactics?.style, restored.clubs[0].dna?.tacticalIdentity, "older saves inherit the club's established tactical identity");
  assert.deepEqual(restored.clubs[0].projectHistory, []);
  assert.equal(restored.schemaVersion, 56);
  assert.equal(restored.calendarDate, "2026-07-01");
  assert.equal(restored.managerLeave, null);
  assert.deepEqual(restored.scoutingReports, []);
  assert.deepEqual(restored.playerLoans, []);
  assert.deepEqual(restored.awardHistory, []);
  assert.deepEqual(restored.clubs[0].boardAgenda, []);
  assert.ok(restored.players.every((player) => player.contractRole));
  assert.ok(restored.players.every((player) => player.condition === 100), "legacy players enter the new workload model fully fit");
  assert.deepEqual(restored.lineup.map((id) => restored.players.find((player) => player.id === id)?.position), getFormationSlots(restored.formation));
});

test("match workload, tactical pressing and recovery make fitness affect squad choices", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const fixture = getNextFixture(career)!;
  career.calendarDate = addCalendarDays(fixture.date, -1);
  const starters = new Set(career.lineup);
  const restPlayer = career.players.find((player) => player.clubId === career.clubId && player.age >= 16 && !starters.has(player.id))!;
  const balancedPlayer = career.players.find((player) => player.clubId === career.clubId && player.age >= 16 && !starters.has(player.id) && player.id !== restPlayer.id)!;
  assert.ok(restPlayer && balancedPlayer, "the squad has rotation options");
  restPlayer.condition = 70;
  restPlayer.trainingFocus = "Rest";
  balancedPlayer.condition = 70;
  balancedPlayer.trainingFocus = "Balanced";
  const resolved = playMatchday(career, 74021);
  const resolvedById = new Map(resolved.players.map((player) => [player.id, player]));
  assert.ok(career.lineup.some((id) => (resolvedById.get(id)?.condition ?? 100) < 100), "players lose condition after match minutes");
  assert.ok((resolvedById.get(restPlayer.id)?.condition ?? 0) > 70, "rest days restore condition before the fixture");
  assert.ok((resolvedById.get(balancedPlayer.id)?.condition ?? 0) > 70, "unused players recover between fixtures");
  assert.ok((resolvedById.get(restPlayer.id)?.condition ?? 0) > (resolvedById.get(balancedPlayer.id)?.condition ?? 0), "individual Rest focus remains the stronger recovery plan");
  assert.equal(getPlayerConditionModifier(100), 0);
  assert.ok(getPlayerConditionModifier(60) < getPlayerConditionModifier(90), "low condition has a larger performance penalty");
});

test("commercial assets have multi-year sponsor deals and seasonal kit sales", () => {
  const career = createCareer("Morgan Lee", "EMT");
  const offers = sponsorProposal(career);
  const stadiumOffer = getClub(offers).sponsorOffers!.find((offer) => offer.slot === "stadium")!;
  const signed = acceptSponsor(offers, stadiumOffer.id);
  assert.ok(getClub(signed).sponsorContracts!.some((contract) => contract.slot === "stadium" && contract.yearsRemaining === stadiumOffer.years));
  const endOfSeason = { ...signed, round: getSeasonWeekCount() + 1 };
  assert.equal(launchKitCollection(endOfSeason), endOfSeason, "the club cannot release designs before board approval");
  const declined = structuredClone(endOfSeason);
  getClub(declined).boardTrust = 20;
  assert.equal(submitKitDesignsToBoard(declined), declined, "the board refuses the collection when trust is too low");
  const approved = submitKitDesignsToBoard(endOfSeason);
  assert.notEqual(approved, endOfSeason);
  assert.equal(approved.kitDesignReady, true);
  assert.ok(approved.news.some((item) => item.id === "kit-approved-1"), "board approval is recorded in club news");
  assert.equal(submitKitDesignsToBoard(approved), approved, "one collection cannot be submitted twice");
  const roundTrip = normalizeCareer(JSON.parse(JSON.stringify(approved)) as typeof approved);
  assert.deepEqual(roundTrip.kitDesignDetails, approved.kitDesignDetails, "full-kit choices persist in a career save");
  const legacyKitSave = structuredClone(approved);
  delete legacyKitSave.kitDesignDetails;
  assert.ok(normalizeCareer(legacyKitSave).kitDesignDetails?.home.shorts, "legacy careers receive safe full-kit defaults");
  const launched = launchKitCollection(approved);
  assert.equal(launched.kitCollectionSeason, 1);
  assert.ok(getClub(launched).balance > getClub(approved).balance);
  const plainCollection = structuredClone(approved);
  plainCollection.kitDesignDetails = {
    home: { collar: "Crew neck", sleeves: "Classic", shorts: plainCollection.kit.home, socks: plainCollection.kit.home },
    away: { collar: "Crew neck", sleeves: "Classic", shorts: plainCollection.kit.home, socks: plainCollection.kit.home },
    third: { collar: "Crew neck", sleeves: "Classic", shorts: plainCollection.kit.home, socks: plainCollection.kit.home },
  };
  const plainSales = launchKitCollection(plainCollection);
  assert.ok(getClub(launched).balance - getClub(approved).balance > getClub(plainSales).balance - getClub(plainCollection).balance, "a more varied three-kit collection earns a stronger launch return");
});

test("board pressure responds to poor results, press heat, supporters, players and club expectations", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const baseline = getBoardPressureSignals(career);
  assert.equal(baseline.expectations, 0);
  const stressed = structuredClone(career);
  stressed.pressPressure = 90;
  stressed.winlessRun = 7;
  const club = getClub(stressed);
  club.supporterConfidence = 18;
  club.boardTrust = 15;
  for (const player of stressed.players.filter((item) => item.clubId === stressed.clubId && item.age >= 16)) player.managerRapport = 16;
  const fixture = stressed.fixtures.find((item) => item.homeClubId === stressed.clubId || item.awayClubId === stressed.clubId)!;
  fixture.played = true;
  fixture.homeGoals = fixture.homeClubId === stressed.clubId ? 0 : 3;
  fixture.awayGoals = fixture.awayClubId === stressed.clubId ? 0 : 3;
  const signals = getBoardPressureSignals(stressed);
  assert.ok(signals.form > baseline.form);
  assert.ok(signals.press > baseline.press);
  assert.ok(signals.supporters > baseline.supporters);
  assert.ok(signals.players > baseline.players);
  assert.ok(signals.board > baseline.board);
  assert.ok(signals.expectations > baseline.expectations);
});

test("bad match results raise manager pressure", () => {
  const career = createCareer("Morgan Lee", "WPR");
  let losingMatch: ReturnType<typeof playMatchday> | undefined;
  for (let seed = 1; seed <= 100 && !losingMatch; seed += 1) {
    const resolved = playMatchday(career, seed);
    const [goalsFor, goalsAgainst] = resolved.lastReport!.result.split("–").map(Number);
    if (goalsFor < goalsAgainst) losingMatch = resolved;
  }
  assert.ok(losingMatch);
  assert.ok(losingMatch.pressure! > career.pressure!);
  assert.equal(losingMatch.winlessRun, 1);
});

test("winning form reduces accumulated board pressure even below expectations", () => {
  const career = createCareer("Morgan Lee", "NPA");
  career.pressure = 75;
  career.winlessRun = 5;
  let winning: ReturnType<typeof playMatchday> | undefined;
  for (let seed = 1; seed <= 100 && !winning; seed++) {
    const result = playMatchday(career, seed);
    const [scored, conceded] = result.lastReport!.result.split("–").map(Number);
    if (scored > conceded) winning = result;
  }
  assert.ok(winning);
  assert.ok(winning.pressure! < career.pressure!, "a win provides meaningful board-pressure relief");
  assert.equal(winning.unemployed, false);
});

test("the editor override lowers a club's hidden sacking point and the board uses it", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const club = getClub(career);
  const generatedPoint = getClubSackingPoint(club);
  club.managerSackingPoint = 35;
  career.pressure = 34;
  assert.equal(getClubSackingPoint(club), 35);
  assert.ok(generatedPoint >= 66);
  let dismissed: ReturnType<typeof createCareer> | undefined;
  for (let seed = 1; seed <= 100 && !dismissed; seed += 1) {
    const resolved = playMatchday(career, seed);
    if (resolved.unemployed) dismissed = resolved;
  }
  assert.ok(dismissed, "a poor result at the configured short-fuse club should cross its board threshold");
});

test("clubs have saved leadership groups and distinct personality/relationship data", () => {
  const career = createCareer("Morgan Lee", "WPR");
  assert.ok(career.playerRelationships && career.playerRelationships.length > 300);
  assert.ok(career.playerRelationships.some((link) => link.type === "Mentor"));
  assert.ok(career.playerRelationships.some((link) => link.type === "Friend"));
  assert.ok(career.playerRelationships.some((link) => link.type === "Rival"));
  assert.ok(career.players.every((player) => player.personality && player.leadership !== undefined && player.leadership >= 18 && player.leadership <= 98));
  for (const club of career.clubs) {
    assert.ok(career.players.some((player) => player.id === club.captainId && player.clubId === club.id));
    assert.ok(career.players.some((player) => player.id === club.viceCaptainId && player.clubId === club.id));
    assert.notEqual(club.captainId, club.viceCaptainId);
  }
});

test("professional standards combine distinct player habits, coaches and a selectable weekly culture", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const seniorSquad = getUserPlayers(career).filter((player) => player.age >= 16);
  assert.ok(seniorSquad.every((player) => player.professionalism !== undefined && player.professionalism >= 38 && player.professionalism <= 96));
  assert.ok(new Set(seniorSquad.map((player) => player.professionalism)).size >= 10, "squad players should have visibly distinct professional habits");
  assert.ok(career.clubs.every((club) => club.trainingCulture), "AI and user clubs receive a saved opening training culture");

  const balanced = setClubTrainingCulture(career, "Balanced week");
  const recovery = setClubTrainingCulture(career, "Recovery-first");
  const highPerformance = setClubTrainingCulture(career, "High-performance");
  const balancedReport = getClubProfessionalStandards(balanced);
  const recoveryReport = getClubProfessionalStandards(recovery);
  const highReport = getClubProfessionalStandards(highPerformance);
  assert.ok(recoveryReport.trainingMultiplier < balancedReport.trainingMultiplier);
  assert.ok(highReport.trainingMultiplier > balancedReport.trainingMultiplier);
  assert.ok(recoveryReport.injuryRiskModifier < balancedReport.injuryRiskModifier);
  assert.ok(highReport.injuryRiskModifier > balancedReport.injuryRiskModifier);
  assert.ok(recoveryReport.recoveryAdjustment > balancedReport.recoveryAdjustment);
  assert.ok(highReport.recoveryAdjustment < balancedReport.recoveryAdjustment);
  assert.ok(highReport.matchBonus > recoveryReport.matchBonus);
  assert.equal(setClubTrainingCulture(career, "Unknown" as never), career, "unknown plans are rejected without mutating the save");

  const coachingUpgrade = structuredClone(balanced);
  const headCoach = getClub(coachingUpgrade).staff?.find((member) => member.role === "First-Team Manager");
  assert.ok(headCoach);
  headCoach.ability = 100;
  assert.ok(getClubProfessionalStandards(coachingUpgrade).cultureScore > balancedReport.cultureScore, "the coaching staff has a saved effect on the club standard");

  const legacy = structuredClone(balanced);
  for (const club of legacy.clubs) delete club.trainingCulture;
  for (const player of legacy.players) delete player.professionalism;
  const migrated = normalizeCareer(legacy);
  assert.equal(getClub(migrated).trainingCulture, getClub(balanced).trainingCulture, "old saves get stable club culture defaults");
  assert.deepEqual(migrated.players.map((player) => [player.id, player.professionalism]), balanced.players.map((player) => [player.id, player.professionalism]), "player standards migrate deterministically");
  assert.equal(migrated.schemaVersion, 54);
});

test("captain and vice-captain appointments update the saved hierarchy", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const initial = getLeadershipDynamics(career);
  const nextCaptain = getUserPlayers(career).find((player) => player.id !== initial.captain?.id && player.id !== initial.viceCaptain?.id)!;
  const appointed = appointClubCaptain(career, nextCaptain.id);
  assert.equal(getClub(appointed).captainId, nextCaptain.id);
  assert.equal(getClub(appointed).viceCaptainId, initial.captain?.id);
  assert.ok(appointed.news[0].headline.includes("captain"));
  const nextVice = getUserPlayers(appointed).find((player) => player.id !== nextCaptain.id && player.id !== getClub(appointed).viceCaptainId)!;
  const viceAppointed = appointViceCaptain(appointed, nextVice.id);
  assert.equal(getClub(viceAppointed).viceCaptainId, nextVice.id);
  const underAgePlayer = career.players.find((player) => player.clubId === career.clubId && player.age < 16)!;
  assert.equal(appointClubCaptain(career, underAgePlayer.id), career);
});

test("dressing-room tension lowers match cohesion and adds to board pressure", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const baseline = getLeadershipDynamics(career);
  const tense = structuredClone(career);
  getClub(tense).dressingRoomTension = 90;
  const strained = getLeadershipDynamics(tense);
  assert.ok(strained.matchImpact < baseline.matchImpact);
  assert.ok(getBoardPressureSignals(tense).dressingRoom > getBoardPressureSignals(career).dressingRoom);
});

test("AI match results also move club dressing-room tension", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const played = playMatchday(career, 771);
  const aiDefeat = played.fixtures.find((fixture) => fixture.round === career.round && fixture.played && fixture.homeClubId !== career.clubId && fixture.awayClubId !== career.clubId && fixture.homeGoals !== fixture.awayGoals);
  assert.ok(aiDefeat);
  const loserId = aiDefeat.homeGoals! < aiDefeat.awayGoals! ? aiDefeat.homeClubId : aiDefeat.awayClubId;
  assert.ok((getClub(played, loserId).dressingRoomTension ?? 0) > (getClub(career, loserId).dressingRoomTension ?? 0));
});

test("leadership hierarchy and player relationships survive career save serialization", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const captain = getClub(career).captainId;
  const links = career.playerRelationships;
  const restored = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.equal(getClub(restored).captainId, captain);
  assert.deepEqual(restored.playerRelationships, links);
});

test("save migration repairs missing or departed dressing-room leaders", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const legacy = structuredClone(career);
  const club = getClub(legacy);
  const oldCaptain = club.captainId;
  legacy.players = legacy.players.filter((player) => player.id !== oldCaptain);
  delete club.viceCaptainId;
  delete club.dressingRoomTension;
  delete legacy.playerRelationships;
  for (const player of legacy.players) {
    delete player.personality;
    delete player.leadership;
  }
  const migrated = normalizeCareer(legacy);
  const restoredClub = getClub(migrated);
  assert.ok(restoredClub.captainId && restoredClub.captainId !== oldCaptain);
  assert.ok(restoredClub.viceCaptainId && restoredClub.viceCaptainId !== restoredClub.captainId);
  assert.ok((restoredClub.dressingRoomTension ?? 0) >= 20);
  assert.ok(migrated.playerRelationships && migrated.playerRelationships.length > 300);
  assert.ok(migrated.players.every((player) => player.personality && player.leadership !== undefined));
});

test("manager promises have clear audiences, limits and duplicate protection", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const boardPromise = makeManagerPromise(career, "League target");
  assert.equal(boardPromise.managerPromises?.[0].audience, "Board");
  assert.equal(boardPromise.managerPromises?.[0].target, getClub(career).targetPosition);
  assert.equal(makeManagerPromise(boardPromise, "League target"), boardPromise);
  const regularStarts = makeManagerPromise(boardPromise, "Regular starts", career.lineup[0]);
  assert.equal(regularStarts.managerPromises?.[0].audience, "Player");
  assert.equal(getPlayerRelationshipMemory(regularStarts, career.lineup[0]).events[0].outcome, "Made", "making a player promise creates a permanent dated interaction record");
  const winRun = makeManagerPromise(regularStarts, "Winning run");
  assert.equal(winRun.managerPromises?.filter((promise) => promise.status === "Active").length, 3);
  assert.equal(makeManagerPromise(winRun, "Winning run"), winRun);
});

test("player relationship memory records contract outcomes and survives save normalization", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const playerId = career.lineup[0];
  const player = career.players.find((item) => item.id === playerId)!;
  const demand = getContractDemand(career, playerId)!;
  const accepted = negotiatePlayerContract(career, playerId, demand);
  assert.equal(accepted.accepted, true, accepted.message);
  const acceptedMemory = getPlayerRelationshipMemory(accepted.career, playerId);
  assert.equal(acceptedMemory.events[0].outcome, "Accepted");
  assert.equal(acceptedMemory.events[0].interaction, "Contract");
  assert.equal(acceptedMemory.trust, 52);

  const renewedDemand = getContractDemand(accepted.career, playerId)!;
  const rejected = negotiatePlayerContract(accepted.career, playerId, { ...renewedDemand, weeklyWage: Math.floor(player.wage * 0.25), years: 1, squadRole: "Prospect", signingBonus: 0 });
  assert.equal(rejected.accepted, false);
  const rejectedMemory = getPlayerRelationshipMemory(rejected.career, playerId);
  assert.equal(rejectedMemory.events[0].outcome, "Rejected");
  assert.equal(rejectedMemory.trust, 49, "an unnecessarily poor meeting carries forward into future trust");
  const restored = normalizeCareer(JSON.parse(JSON.stringify(rejected.career)) as typeof career);
  assert.deepEqual(getPlayerRelationshipMemory(restored, playerId), rejectedMemory, "relationship history survives career save/load normalization");
});

test("kept and broken player promises become lasting relationship events", () => {
  const finishPromise = (progress: number) => {
    const career = createCareer("Morgan Lee", "WPR");
    const playerId = career.lineup[0];
    const promised = makeManagerPromise(career, "Regular starts", playerId);
    promised.managerPromises![0].progress = progress;
    for (const fixture of promised.fixtures.filter((item) => item.leagueId === getClub(promised).leagueId)) {
      fixture.played = true;
      fixture.homeGoals = 0;
      fixture.awayGoals = 0;
    }
    promised.round = getSeasonWeekCount(promised) + 1;
    return { career: beginNextSeason(promised), playerId };
  };

  const kept = finishPromise(8);
  assert.equal(getPlayerRelationshipMemory(kept.career, kept.playerId).events[0].outcome, "Kept");
  assert.equal(getPlayerRelationshipMemory(kept.career, kept.playerId).trust, 57);
  const broken = finishPromise(0);
  assert.equal(getPlayerRelationshipMemory(broken.career, broken.playerId).events[0].outcome, "Broken");
  assert.equal(getPlayerRelationshipMemory(broken.career, broken.playerId).trust, 38);
  const keptComparison = structuredClone(kept.career);
  const brokenComparison = structuredClone(broken.career);
  for (const comparison of [keptComparison, brokenComparison]) {
    const player = comparison.players.find((item) => item.id === kept.playerId)!;
    player.managerRapport = 58;
    player.morale = 60;
  }
  const sameOffer = getContractDemand(keptComparison, kept.playerId)!;
  const afterKeptPromise = negotiatePlayerContract(keptComparison, kept.playerId, sameOffer);
  const afterBrokenPromise = negotiatePlayerContract(brokenComparison, broken.playerId, sameOffer);
  assert.ok(afterKeptPromise.willingness > afterBrokenPromise.willingness, "past promise fulfilment raises willingness compared with a broken promise under otherwise equal conditions");
});

test("regular-start and winning-run promises track match results", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const playerId = career.lineup[0];
  const pledged = makeManagerPromise(makeManagerPromise(career, "Regular starts", playerId), "Winning run");
  const played = playMatchday(pledged, 4721);
  const regularStarts = played.managerPromises?.find((promise) => promise.kind === "Regular starts")!;
  const winRun = played.managerPromises?.find((promise) => promise.kind === "Winning run")!;
  assert.equal(regularStarts.progress, 1);
  assert.equal(regularStarts.status, "Active");
  const result = played.lastReport!.result.split("–").map(Number);
  assert.equal(winRun.progress, result[0] > result[1] ? 1 : 0);
});

test("a promise to meet the board target is resolved at season review", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const club = getClub(career);
  club.targetPosition = 1;
  const promised = makeManagerPromise(career, "League target");
  for (const fixture of promised.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    fixture.homeGoals = fixture.homeClubId === club.id ? 3 : 0;
    fixture.awayGoals = fixture.awayClubId === club.id ? 3 : 0;
  }
  promised.round = getSeasonWeekCount() + 1;
  const reviewed = beginNextSeason(promised);
  assert.equal(reviewed.managerPromises?.[0].status, "Kept");
  assert.ok(reviewed.news.some((item) => item.headline.includes("keeps a promise")));
});

test("missing a board promise has a real trust and pressure cost", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const club = getClub(career);
  club.targetPosition = 1;
  career.pressure = 30;
  const boardTrust = club.boardTrust;
  const promised = makeManagerPromise(career, "League target");
  for (const fixture of promised.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    fixture.homeGoals = fixture.awayClubId === club.id ? 3 : 0;
    fixture.awayGoals = fixture.homeClubId === club.id ? 3 : 0;
  }
  promised.round = getSeasonWeekCount() + 1;
  const reviewed = beginNextSeason(promised);
  assert.equal(reviewed.managerPromises?.[0].status, "Broken");
  assert.ok(getClub(reviewed).boardTrust < boardTrust);
  assert.ok((reviewed.pressure ?? 0) > 30);
  assert.ok(reviewed.news.some((item) => item.headline.includes("falls short")));
});

test("manager holidays are approved by the board, saved to the career and return on the requested day", () => {
  const career = createCareer("Morgan Lee", "WPR");
  assert.equal(career.calendarDate, "2026-07-01");
  const leave = requestManagerLeave(career, 7);
  assert.equal(leave.approved, true);
  assert.equal(leave.career.managerLeave?.status, "active");
  assert.equal(leave.career.managerLeave?.startDate, "2026-07-02");
  assert.equal(leave.career.managerLeave?.endDate, "2026-07-08");
  const returnEvent = advanceToNextCalendarEvent(leave.career, 45);
  assert.equal(returnEvent.event, "holiday-return");
  assert.equal(returnEvent.career.round, career.round, "the calendar can reach the return date without simulating a match");
  assert.equal(returnEvent.career.calendarDate, "2026-07-08");
  assert.equal(returnEvent.career.managerLeave?.status, "completed");
  const returnedEarly = endManagerLeaveEarly(leave.career);
  assert.equal(returnedEarly.managerLeave?.status, "completed");

  const refusingCareer = createCareer("Morgan Lee", "WPR");
  getClub(refusingCareer).boardTrust = 10;
  const refused = requestManagerLeave(refusingCareer, 14);
  assert.equal(refused.approved, false);
  assert.match(refused.message, /confidence/i);
  assert.ok(refused.career.news[0].headline.includes("declines"));
});

test("calendar advances one date at a time and pauses for tactics on matchday", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  const round = career.round;
  let current = career;
  let result = advanceCareerCalendarDay(current);
  while (result.event !== "matchday") {
    assert.equal(result.event, "day");
    assert.equal(result.advancedDays, 1);
    current = result.career;
    result = advanceCareerCalendarDay(current);
  }
  assert.equal(result.career.calendarDate, fixture.date);
  assert.equal(result.career.round, round);
  assert.equal(result.career.fixtures.find((item) => item.id === fixture.id)?.played, false, "reaching matchday does not silently simulate the user's result");
  const ready = advanceCareerCalendarDay(result.career);
  assert.equal(ready.event, "matchday");
  assert.equal(ready.advancedDays, 0);
  assert.equal(ready.career.round, round);
});

test("international windows save worldwide results, player call-ups, caps and goals", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  career.domesticCupFixtures = (career.domesticCupFixtures ?? []).map((fixture) => ({ ...fixture, played: true, homeGoals: 0, awayGoals: 0 }));
  career.continentalFixtures = (career.continentalFixtures ?? []).map((fixture) => ({ ...fixture, played: true, homeGoals: 0, awayGoals: 0 }));
  const scheduled = generateInternationalFixtures(career.season);
  assert.equal(scheduled.length, career.internationalFixtures?.length);
  assert.equal(new Set(scheduled.map((fixture) => fixture.window)).size, 4);
  const qualifierFixtures = scheduled.filter((fixture) => fixture.competition === "The Club Nations League");
  const friendlyFixtures = scheduled.filter((fixture) => fixture.competition === "International friendly");
  assert.ok(scheduled.length > 200, "the season should include competitions across the six world confederations");
  assert.ok(qualifierFixtures.length > 100, "national teams should have continental group fixtures");
  assert.ok(friendlyFixtures.length > 50, "the March window should retain international friendlies");
  assert.ok(scheduled.every((fixture) => new Date(`${fixture.date}T12:00:00Z`).getUTCDay() === 3), "international windows should take place midweek between club matchdays");
  assert.ok(qualifierFixtures.every((fixture) => Boolean(fixture.competitionGroup) && (fixture.competitionRound ?? 0) >= 1 && (fixture.competitionRound ?? 0) <= 3));
  assert.ok(friendlyFixtures.every((fixture) => fixture.window === "March"));
  assert.deepEqual([...new Set(qualifierFixtures.flatMap((fixture) => [fixture.homeCountry, fixture.awayCountry]))].sort(), WORLD_COUNTRIES.map((entry) => entry.country).sort());
  for (const date of new Set(scheduled.map((fixture) => fixture.date))) {
    const appearances = new Map<string, number>();
    for (const fixture of scheduled.filter((item) => item.date === date)) {
      appearances.set(fixture.homeCountry, (appearances.get(fixture.homeCountry) ?? 0) + 1);
      appearances.set(fixture.awayCountry, (appearances.get(fixture.awayCountry) ?? 0) + 1);
    }
    assert.ok([...appearances.values()].every((count) => count <= 1), "a nation should never be scheduled twice on the same international date");
  }
  const groups = getInternationalTables({ ...career, internationalFixtures: scheduled });
  assert.ok(groups.length >= 45, "each confederation should be split into Nations League groups");
  assert.ok(groups.every((group) => group.standings.length >= 3 && group.standings.length <= 4));
  assert.ok(groups.every((group) => group.standings.every((row) => row.played === 0 && row.points === 0)));

  const clubCountry = getClub(career).country ?? "England";
  const firstDate = scheduled.find((fixture) => fixture.homeCountry === clubCountry || fixture.awayCountry === clubCountry)!.date;
  for (const fixture of career.internationalFixtures ?? []) {
    if (fixture.date >= firstDate) continue;
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  const star = career.players.find((player) => player.clubId === career.clubId && player.age >= 18)!;
  star.nationality = clubCountry;
  star.overall = 99;
  star.position = "FWD";
  const before = career.internationalFixtures!.filter((fixture) => fixture.date === firstDate);
  assert.ok(getInternationalCallups(career, firstDate).find((entry) => entry.country === clubCountry)?.players.some((player) => player.id === star.id));

  const nextClubFixture = career.fixtures.filter((fixture) => fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId)
    .filter((fixture) => fixture.date > firstDate).sort((first, second) => first.date.localeCompare(second.date))[0]!;
  career.round = nextClubFixture.round;
  career.calendarDate = addCalendarDays(firstDate, -1);
  const progression = advanceCareerCalendarDay(career);
  assert.equal(progression.event, "international");
  assert.equal(progression.career.calendarDate, firstDate);
  assert.equal(progression.career.internationalFixtures?.filter((fixture) => fixture.date === firstDate && fixture.played).length, before.length);
  const updatedTables = getInternationalTables(progression.career);
  assert.ok(updatedTables.some((group) => group.standings.some((row) => row.played > 0)), "completed qualifier rounds should update group tables");
  assert.ok(updatedTables.flatMap((group) => group.standings).filter((row) => row.played > 0).every((row) => row.points === row.wins * 3 + row.draws && row.played === row.wins + row.draws + row.losses));
  const called = progression.career.players.find((player) => player.id === star.id)!;
  assert.equal(called.internationalCaps, 1);
  const careerGoalsRecorded = progression.career.internationalFixtures!.reduce((sum, fixture) => sum + [...(fixture.homeScorerIds ?? []), ...(fixture.awayScorerIds ?? [])].filter((id) => id === star.id).length, 0);
  assert.equal(called.internationalGoals, careerGoalsRecorded);
  assert.ok((called.condition ?? 100) < 100, "international duty should add saved workload");
  assert.ok(progression.career.news[0].headline.includes("players represent their countries"));

  for (const fixture of progression.career.fixtures) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  progression.career.round = getSeasonWeekCount(progression.career) + 1;
  const nextSeason = beginNextSeason(progression.career);
  assert.equal(nextSeason.season, 2);
  assert.equal(nextSeason.internationalArchive?.filter((fixture) => fixture.date === firstDate).length, before.length);
  assert.ok(nextSeason.internationalFixtures?.every((fixture) => fixture.season === 2), "season rollover should generate a fresh international calendar");
  assert.ok(nextSeason.internationalFixtures?.some((fixture) => fixture.competition === "The Club Nations League"));
});

test("calendar advancement settles an international window sharing a club match date", () => {
  const career = createCareer("Calendar regression", "WPR");
  const fixture = career.internationalFixtures!.find((item) => !item.played)!;
  const ready = {
    ...career, calendarDate: fixture.date, news: [], managerDailyBriefings: [],
    contractReviewDecisions: career.players.filter((player) => player.clubId === career.clubId)
      .map((player) => `contract:${career.season}:${player.id}`),
    clubs: career.clubs.map((club) => club.id === career.clubId ? { ...club, sponsorOffers: [] } : club),
  };
  const result = advanceToNextCalendarEvent(ready);
  assert.equal(result.event, "international");
  assert.ok(result.career.internationalFixtures!.filter((item) => item.date === fixture.date).every((item) => item.played));
  assert.equal(result.career.round, ready.round);
  assert.equal(career.internationalFixtures!.find((item) => item.id === fixture.id)!.played, false);
});

test("Nations League group leaders qualify for confederation semi-finals and finals", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const progressionDate = career.internationalFixtures!.map((fixture) => fixture.date).sort()[0];
  let finalsCareer = simulateInternationalWindow(career, progressionDate);
  const groupDates = [...new Set(finalsCareer.internationalFixtures!
    .filter((fixture) => fixture.competitionStage === "Group")
    .map((fixture) => fixture.date))].sort();
  for (const date of groupDates) {
    if (finalsCareer.internationalFixtures!.some((fixture) => fixture.competitionStage === "Group" && fixture.date === date && !fixture.played)) {
      finalsCareer = simulateInternationalWindow(finalsCareer, date);
    }
  }
  const groups = finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Group");
  assert.ok(groups.every((fixture) => fixture.played), "all three international group rounds should finish before qualification");

  let semifinals = finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Semi-final");
  const confederations = [...new Set(WORLD_COUNTRIES.map((entry) => entry.continent))];
  assert.equal(semifinals.length, confederations.length * 2);
  for (const confederation of confederations) {
    const matches = semifinals.filter((fixture) => fixture.confederation === confederation);
    assert.equal(new Set(matches.flatMap((fixture) => [fixture.homeCountry, fixture.awayCountry])).size, 4);
    const finalists = new Set(matches.flatMap((fixture) => [fixture.homeCountry, fixture.awayCountry]));
    assert.ok(!finalsCareer.internationalFixtures!.some((fixture) => fixture.window === "March" && fixture.competition === "International friendly" && [fixture.homeCountry, fixture.awayCountry].some((country) => finalists.has(country))), "qualifiers should not also be assigned a March friendly");
  }

  const semiDate = semifinals[0].date;
  finalsCareer = simulateInternationalWindow(finalsCareer, semiDate);
  semifinals = finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Semi-final");
  const finals = finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Final");
  const thirdPlace = finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Third-place");
  assert.equal(finals.length, confederations.length);
  assert.equal(thirdPlace.length, confederations.length);
  for (const confederation of confederations) {
    const matches = semifinals.filter((fixture) => fixture.confederation === confederation).sort((first, second) => first.id.localeCompare(second.id));
    const final = finals.find((fixture) => fixture.confederation === confederation)!;
    const bronze = thirdPlace.find((fixture) => fixture.confederation === confederation)!;
    assert.ok(matches.every((fixture) => fixture.winnerCountry), "knockout results should record the side that advances");
    assert.deepEqual([final.homeCountry, final.awayCountry], [matches[0].winnerCountry, matches[1].winnerCountry]);
    assert.ok(![final.homeCountry, final.awayCountry].some((country) => [bronze.homeCountry, bronze.awayCountry].includes(country)));
    assert.ok(matches.every((fixture) => fixture.homeGoals !== fixture.awayGoals || (fixture.homePenalties !== undefined && fixture.awayPenalties !== undefined && fixture.winnerCountry)), "tied knockout matches should settle on penalties");
  }

  finalsCareer = simulateInternationalWindow(finalsCareer, finals[0].date);
  assert.ok(finalsCareer.internationalFixtures!.filter((fixture) => fixture.competitionStage === "Final" || fixture.competitionStage === "Third-place").every((fixture) => fixture.played && fixture.winnerCountry));
});

test("pre-match team-talk impact responds to player rapport", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const lowRapport = structuredClone(career);
  const highRapport = structuredClone(career);
  for (const player of lowRapport.players.filter((item) => lowRapport.lineup.includes(item.id))) player.managerRapport = 35;
  for (const player of highRapport.players.filter((item) => highRapport.lineup.includes(item.id))) player.managerRapport = 88;
  assert.ok(getTeamTalkPerformanceAdjustment(lowRapport, "Demanding") < 0);
  assert.ok(getTeamTalkPerformanceAdjustment(highRapport, "Demanding") > 0);
  assert.ok(getTeamTalkPerformanceAdjustment(lowRapport, "Encouraging") > getTeamTalkPerformanceAdjustment(highRapport, "Encouraging"));
});

test("each matchday team-talk phase offers fifteen distinct statements and records the chosen message", () => {
  assert.equal(MANAGER_TEAM_TALK_OPTIONS.length, 15);
  assert.equal(new Set(MANAGER_TEAM_TALK_OPTIONS.map((option) => option.id)).size, 15);
  const phases = ["pre-match", "half-time", "post-match"] as const;
  for (const phase of phases) {
    const statements = MANAGER_TEAM_TALK_OPTIONS.map((option) => getTeamTalkStatement(option.id, phase));
    assert.equal(new Set(statements).size, 15, `${phase} statements should be distinct`);
  }

  const plan = { substitutions: [], secondHalfDirective: "Balanced" as const, teamTalk: "first-phase" as const };
  const matchCareer = createCareer("Team Talk Test", "WPR");
  matchCareer.pressure = 18;
  for (const player of matchCareer.players.filter((item) => item.clubId === matchCareer.clubId)) player.managerRapport = 58;
  const preMatchFocus = structuredClone(matchCareer);
  preMatchFocus.teamTalk = "first-phase";
  const preMatchSupport = structuredClone(matchCareer);
  preMatchSupport.teamTalk = "back-each-other";
  assert.ok(
    getClubMatchStrength(preMatchSupport, preMatchSupport.clubId, true) > getClubMatchStrength(preMatchFocus, preMatchFocus.clubId, true),
    "the pre-match message affects team strength before kickoff",
  );
  let career = startManagedMatch(matchCareer, plan, 15_054);
  career.activeMatch!.minute = 45;
  career = setManagedMatchTeamTalk(career, "first-phase");
  assert.equal(career.activeMatch?.halfTimeTalk, "first-phase");
  assert.ok(career.activeMatch?.events.some((event) => event.description.includes(getTeamTalkStatement("first-phase", "half-time"))));

  const atHalfTime = structuredClone(career);
  const focusTalk = structuredClone(atHalfTime);
  const supportiveTalk = setManagedMatchTeamTalk(structuredClone(atHalfTime), "back-each-other");
  const focusStrength = getClubMatchStrength(focusTalk, focusTalk.clubId, true);
  const supportiveStrength = getClubMatchStrength(supportiveTalk, supportiveTalk.clubId, true);
  assert.ok(supportiveStrength > focusStrength, "a supportive half-time message changes the live team's match strength relative to a focus message");
  const liveFixture = atHalfTime.fixtures.find((fixture) => fixture.id === atHalfTime.activeMatch!.fixtureId)!;
  const managedIsHome = liveFixture.homeClubId === atHalfTime.clubId;
  const opponentId = managedIsHome ? liveFixture.awayClubId : liveFixture.homeClubId;
  const opponentStrength = getClubMatchStrength(focusTalk, opponentId, !managedIsHome);
  const focusedSecondHalfChanceQuality = expectedMatchGoalsPer90(focusStrength, opponentStrength, managedIsHome ? 0.18 : 0);
  const supportiveSecondHalfChanceQuality = expectedMatchGoalsPer90(supportiveStrength, opponentStrength, managedIsHome ? 0.18 : 0);
  assert.ok(
    supportiveSecondHalfChanceQuality > focusedSecondHalfChanceQuality,
    "the half-time message changes the chance quality passed into live-match simulation",
  );

  career.activeMatch!.minute = 90;
  career.activeMatch!.stoppageMinutes = 0;
  const player = career.players.find((item) => item.clubId === career.clubId && item.age >= 16)!;
  const previousRapport = player.managerRapport ?? 58;
  const finishedTalk = setManagedMatchPostTalk(career, "back-each-other");
  assert.equal(finishedTalk.activeMatch?.postMatchTalk, "back-each-other");
  assert.equal(finishedTalk.players.find((item) => item.id === player.id)?.managerRapport, Math.min(100, previousRapport + 1));
  assert.ok(finishedTalk.activeMatch?.events.some((event) => event.description.includes(getTeamTalkStatement("back-each-other", "post-match"))));
});

test("the newsroom publishes a weekly league report and fortnightly labelled transfer speculation", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const weekly = advanceCareerDays(career, 7);
  const digest = weekly.news.find((item) => item.id === "weekly-desk-s1-w1");
  assert.ok(digest, "a report appears after the first in-game week");
  assert.equal(digest.source, "The Club World Desk");
  assert.ok(digest.relatedClubIds?.includes(career.clubId), "the weekly story links to the managed club");

  const fortnight = advanceCareerDays(career, 14);
  const rumour = fortnight.news.find((item) => item.id.startsWith("weekly-rumour-s1-w2-"));
  assert.ok(rumour, "the fortnightly newsroom adds a transfer whisper");
  assert.equal(rumour.editorial, "rumour");
  assert.ok((rumour.reliability ?? 100) < 90, "speculation is clearly less certain than a verified report");
  assert.match(rumour.body, /unconfirmed|speculation/i);
  assert.equal(advanceCareerDays(career, 14).news.find((item) => item.id === rumour.id)?.headline, rumour.headline, "the deterministic report survives saves and reloads");
});

test("news entity matching links every full player name without partial-name collisions", () => {
  const players = [
    { id: "p-munoz", name: "Álex Muñoz" },
    { id: "p-munoz-jr", name: "Alex Munoz Jr" },
    { id: "p-li", name: "Li" },
    { id: "p-other", name: "Sam Carter" },
  ];
  const story = {
    headline: "Álex Muñoz and Li star in the derby",
    body: "Alex Munoz scores before Sam Carter's late winner.",
    relatedPlayerIds: ["world-referenced-player", "p-munoz"],
  };
  assert.deepEqual(getNewsStoryPlayerIds(story, players), ["world-referenced-player", "p-munoz", "p-li", "p-other"]);
  assert.ok(!getNewsStoryPlayerIds({ headline: "Alex Munoz Jr shines", body: "", relatedPlayerIds: [] }, players).includes("p-munoz"), "a longer name does not create a false link to a shorter player name");
});

test("urgent matchday news interrupts approved leave and stops further calendar progression", () => {
  const career = createCareer("Morgan Lee", "WPR");
  const fixture = career.fixtures.find((item) => item.round === career.round && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  career.calendarDate = addCalendarDays(fixture.date, -7);
  career.pressure = 100;
  career.managerLeave = {
    startDate: fixture.date,
    endDate: addCalendarDays(fixture.date, 7),
    days: 7,
    status: "active",
    message: "Approved leave",
  };
  const progression = advanceToNextCalendarEvent(career, 4721);
  assert.equal(progression.event, "matchday");
  assert.equal(progression.career.calendarDate, fixture.date);
  assert.ok(progression.urgentNews.some((item) => item.urgent && item.headline.includes("leaves")));
  assert.equal(progression.career.managerLeave?.status, "interrupted");
  assert.equal(progression.career.unemployed, true);
});

test("manager career records season finishes, dismissal and a clean new appointment", () => {
  const career = createCareer("Casey Rowan", "WPR");
  const firstClub = getClub(career);
  firstClub.managerSackingPoint = 35;
  career.pressure = 34;
  assert.equal(career.managerCareerHistory?.length, 1);
  let dismissed: ReturnType<typeof createCareer> | undefined;
  for (let seed = 1; seed <= 100 && !dismissed; seed += 1) {
    const resolved = playMatchday(career, seed);
    if (resolved.unemployed) dismissed = resolved;
  }
  assert.ok(dismissed, "the poor result reaches the club's private board threshold");
  const previousAppointment = dismissed.managerCareerHistory?.find((appointment) => appointment.clubId === firstClub.id);
  assert.equal(previousAppointment?.endReason, "Dismissed");
  assert.equal(previousAppointment?.endSeason, dismissed.season);
  assert.equal(previousAppointment?.matches, 1);
  let worldCareer = dismissed;
  const dismissedRound = dismissed.round;
  for (let day = 0; day < 10 && worldCareer.round === dismissedRound; day += 1) {
    const progression = advanceCareerCalendarDay(worldCareer);
    assert.notEqual(progression.event, "unavailable", "an unemployed manager can keep advancing the football calendar");
    worldCareer = progression.career;
  }
  assert.ok(worldCareer.round > dismissedRound, "the AI world plays the next scheduled matchweek after dismissal");
  assert.equal(worldCareer.unemployed, true, "AI match results do not silently reappoint the dismissed manager");
  assert.equal(worldCareer.managerCareerHistory?.find((appointment) => appointment.clubId === firstClub.id)?.matches, 1, "the former club's later AI results do not count as matches managed by the dismissed manager");
  assert.ok(worldCareer.fixtures.filter((fixture) => fixture.round === dismissedRound).every((fixture) => fixture.played), "every league fixture in the world week is resolved under AI management");

  const nextClub = getManagerJobVacancies(worldCareer)[0]!;
  let interview = startJobInterview(reviewApplicationForTest(applyForManagerJob(worldCareer, nextClub.id)), nextClub.id);
  interview = completeInterviewWithStrongAnswers(interview);
  const appointed = applyForJob(interview, nextClub.id);
  assert.equal(appointed.clubId, nextClub.id);
  assert.equal(appointed.unemployed, false);
  assert.equal(appointed.managerCareerHistory?.length, 2);
  assert.equal(appointed.managerCareerHistory?.at(-1)?.endSeason, null);
  assert.equal(appointed.managerCareerHistory?.at(-1)?.clubId, nextClub.id);
  assert.equal(appointed.winlessRun, 0);
  const expectedNewClubPressure = Math.max(8, Math.min(40, 20 + (nextClub.reputation - appointed.managerReputation) * 0.25 + (62 - nextClub.boardTrust) * 0.18));
  assert.equal(appointed.pressure, expectedNewClubPressure, "the new board sets a fresh pressure level");
  assert.ok(appointed.lineup.every((playerId) => appointed.players.find((player) => player.id === playerId)?.clubId === nextClub.id));
  assert.ok(appointed.players.filter((player) => player.clubId === nextClub.id && player.age >= 16).every((player) => player.managerRapport !== 0));
});

test("unemployed careers can cross a season boundary without claiming the former club's results", () => {
  const career = createCareer("Casey Rowan", "WPR");
  const formerClub = getClub(career);
  formerClub.managerSackingPoint = 35;
  career.pressure = 34;
  let dismissed: ReturnType<typeof createCareer> | undefined;
  for (let seed = 1; seed <= 100 && !dismissed; seed += 1) {
    const resolved = playMatchday(career, seed);
    if (resolved.unemployed) dismissed = resolved;
  }
  assert.ok(dismissed, "the test career reaches dismissal");
  const managerRecord = dismissed.managerCareerHistory?.find((appointment) => appointment.clubId === formerClub.id)!;
  const matchesAtDismissal = managerRecord.matches;
  dismissed.round = getSeasonWeekCount(dismissed) + 1;
  const playersBefore = dismissed.players.length;

  const nextSeason = beginNextSeason(dismissed);

  assert.equal(nextSeason.season, dismissed.season + 1);
  assert.equal(nextSeason.round, 1);
  assert.equal(nextSeason.unemployed, true);
  assert.equal(nextSeason.managerCareerHistory?.find((appointment) => appointment.clubId === formerClub.id)?.matches, matchesAtDismissal, "the dismissed appointment is not credited with the AI-run season");
  assert.equal(nextSeason.managerCareerHistory?.find((appointment) => appointment.clubId === formerClub.id)?.seasons.length, managerRecord.seasons.length, "an unattended season is not added to the former manager's record");
  assert.ok(nextSeason.players.length > playersBefore, "club academies continue producing players while the manager is unemployed");
  assert.ok(nextSeason.fixtures.some((fixture) => fixture.round === 1 && !fixture.played), "a fresh world schedule is generated for the new season");
});

test("manager career season cards save the table finish and promotion outcome", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  const club = getClub(career);
  const league = getCurrentLeague(career);
  for (const fixture of career.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    fixture.homeGoals = fixture.homeClubId === club.id ? 2 : fixture.awayClubId === club.id ? 0 : 1;
    fixture.awayGoals = fixture.awayClubId === club.id ? 2 : fixture.homeClubId === club.id ? 0 : 1;
  }
  career.round = getSeasonWeekCount(career) + 1;
  const expected = getTable(career, club.leagueId).find((row) => row.clubId === club.id)!;
  const expectedPosition = getTable(career, club.leagueId).findIndex((row) => row.clubId === club.id) + 1;
  const reviewed = beginNextSeason(career);
  const appointment = reviewed.managerCareerHistory?.find((item) => item.clubId === career.clubId);
  const season = appointment?.seasons.find((item) => item.season === 1);
  assert.equal(reviewed.season, 2);
  assert.equal(reviewed.history[0]?.clubId, club.id, "season history keeps the stable club identity across future job moves");
  assert.equal(reviewed.history[0]?.leagueId, league.id);
  assert.equal(reviewed.history[0]?.leagueName, league.name);
  assert.equal(reviewed.history[0]?.draws, expected.draws);
  assert.equal(reviewed.history[0]?.losses, expected.losses);
  assert.equal(reviewed.history[0]?.goalsFor, expected.goalsFor);
  assert.equal(reviewed.history[0]?.goalsAgainst, expected.goalsAgainst);
  assert.equal(season?.recordTracked, true);
  assert.equal(season?.position, expectedPosition);
  assert.equal(season?.points, expected.points);
  assert.equal(season?.wins, expected.wins);
  assert.equal(season?.draws, expected.draws);
  assert.equal(season?.losses, expected.losses);
  assert.equal(season?.champion, expectedPosition === 1);
  assert.equal(season?.promoted, getClub(reviewed).leagueId !== club.leagueId && getCurrentLeague(reviewed).tier < getCurrentLeague(career).tier);
});

test("club archive aggregates permanent player records and keeps seasons, honours and transfers club-specific", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  career.preCareerHistorySeed = undefined;
  const club = getClub(career);
  const otherClub = career.clubs.find((item) => item.id !== club.id)!;
  const player = career.players.find((item) => item.clubId === club.id)!;
  player.clubHistory = [
    { clubId: club.id, clubName: club.name, country: club.country, fromSeason: 1, toSeason: 1, squadLevel: "First team", appearances: 10, goals: 3, assists: 1, cleanSheets: 2 },
    { clubId: club.id, clubName: club.name, country: club.country, fromSeason: 3, toSeason: null, squadLevel: "First team", appearances: 20, goals: 9, assists: 4, cleanSheets: 5 },
    { clubId: otherClub.id, clubName: otherClub.name, country: otherClub.country, fromSeason: 2, toSeason: 2, squadLevel: "First team", appearances: 80, goals: 40, assists: 20, cleanSheets: 0 },
  ];
  const league = getCurrentLeague(career);
  career.history = [
    { season: 3, club: club.name, clubId: club.id, leagueId: league.id, leagueName: league.name, position: 1, points: 81, wins: 25, draws: 6, losses: 7, goalsFor: 74, goalsAgainst: 31 },
    { season: 2, club: otherClub.name, clubId: otherClub.id, leagueId: league.id, leagueName: league.name, position: 4, points: 68, wins: 19, draws: 11, losses: 8, goalsFor: 61, goalsAgainst: 40 },
    { season: 1, club: club.name, position: 6, points: 58, wins: 15 },
  ];
  const signing = { id: "archive-signing", season: 3, playerId: player.id, playerName: player.name, fromClubId: otherClub.id, fromClubName: otherClub.name, toClubId: club.id, toClubName: club.name, fee: 4_500_000, date: "01 Jul" };
  const sale = { id: "archive-sale", season: 4, playerId: player.id, playerName: player.name, fromClubId: club.id, fromClubName: club.name, toClubId: otherClub.id, toClubName: otherClub.name, fee: 7_250_000, date: "15 Aug" };
  career.transferHistory = [signing, sale, { ...sale, id: "unrelated", fromClubId: otherClub.id, toClubId: otherClub.id }];
  career.awardHistory = [{ id: "archive-award", season: 3, award: "Player of the Season", leagueId: league.id, leagueName: league.name, playerId: player.id, playerName: player.name, clubId: club.id, clubName: club.name, appearances: 30, goals: 12, assists: 5, cleanSheets: 5, performanceScore: 89 }];

  const archive = getClubArchive(career);
  assert.equal(archive.trackedAppearances, 30);
  assert.equal(archive.trackedGoals, 12);
  assert.equal(archive.appearanceLeaders[0]?.playerId, player.id);
  assert.equal(archive.goalLeaders[0]?.goals, 12);
  assert.equal(archive.leagueTitlesLogged, 1);
  assert.deepEqual(archive.seasons.map((record) => record.season), [3, 1], "new records use club IDs, with a name fallback for older saves");
  assert.equal(archive.seasons[0]?.leagueName, league.name);
  assert.equal(archive.seasons[0]?.goalsAgainst, 31);
  assert.deepEqual(archive.transfers.map((record) => record.id).sort(), ["archive-sale", "archive-signing"]);
  assert.equal(archive.recordSigning?.fee, 4_500_000);
  assert.equal(archive.recordSale?.fee, 7_250_000);
  assert.equal(archive.honours[0]?.playerId, player.id);
  const olderRecord = getClubSeasonDocumentary(career, 1)!;
  assert.equal(olderRecord.record.wins, 15);
  assert.equal(olderRecord.record.draws, null, "older season archives do not fabricate missing match totals as zero");
  assert.match(olderRecord.summary, /not retained in this older save/);
});

test("club archive follows the manager's current club after an appointment change", () => {
  const career = createCareer("Jordan Ellis", "WPR");
  career.preCareerHistorySeed = undefined;
  const previousClub = getClub(career);
  const appointedClub = career.clubs.find((club) => club.id !== previousClub.id && club.leagueId === previousClub.leagueId)!;
  const league = getCurrentLeague(career);
  career.history = [
    { season: 1, club: previousClub.name, clubId: previousClub.id, leagueId: league.id, leagueName: league.name, position: 9, points: 50, wins: 14, draws: 8, losses: 16, goalsFor: 47, goalsAgainst: 52 },
    { season: 1, club: appointedClub.name, clubId: appointedClub.id, leagueId: league.id, leagueName: league.name, position: 3, points: 72, wins: 21, draws: 9, losses: 8, goalsFor: 63, goalsAgainst: 37 },
  ];
  career.clubId = appointedClub.id;

  const archive = getClubArchive(career, career.clubId);
  assert.equal(archive.club.id, appointedClub.id);
  assert.deepEqual(archive.seasons.map((record) => record.clubId), [appointedClub.id]);
  assert.ok(getClubSeasonDocumentary(career, 1, career.clubId)?.headline.startsWith(appointedClub.name));
});

test("legacy club directory and archive keep the career's saved identity when seed names change", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const savedClub = career.clubs.find((club) => club.id === "WPR")!;
  savedClub.name = "Westport Rovers";
  savedClub.shortName = "WPR";
  savedClub.city = "Westport";
  savedClub.region = "North West";
  savedClub.stadium.name = "Westport Ground";
  savedClub.stadium.capacity = 9_100;
  const historySeedClub = career.preCareerHistorySeed?.teams.find((team) => team.id === "WPR");
  assert.ok(historySeedClub);
  historySeedClub.name = "Westport Rovers";
  historySeedClub.region = "North West";

  const directory = getClubDirectoryProfile(career, "WPR")!;
  assert.equal(directory.name, "Westport Rovers");
  assert.equal(directory.city, "Westport");
  assert.equal(directory.capacity, 9_100);
  assert.deepEqual(directory.colors, savedClub.colors);
  assert.deepEqual(directory.badge, savedClub.badge);

  const archive = getClubArchive(career, "WPR");
  assert.equal(archive.club.name, "Westport Rovers");
  assert.equal(archive.club.stadium.name, "Westport Ground");
  assert.ok(archive.seasons.length > 0);
  assert.ok(archive.seasons.every((record) => record.club === "Westport Rovers"), "pre-career records must resolve through the saved historical club identity");
});

test("directory club archives never reuse another club's history milestones", () => {
  const career = createCareer("Archive Identity", "WPR");
  const fallbackClub = career.clubs.find((club) => club.id === career.clubId)!;
  fallbackClub.history = [{ year: 2001, title: "Fallback-only milestone", detail: "FALLBACK CLUB STORY MUST NOT LEAK" }];
  const directoryClub = CLUB_OPTIONS.find((club) => club.country !== fallbackClub.country)!;
  assert.ok(directoryClub, "the world directory includes clubs outside the active club's country");
  career.clubs = career.clubs.filter((club) => club.id !== directoryClub.id);

  const archive = getClubArchive(career, directoryClub.id);
  assert.equal(archive.club.id, directoryClub.id);
  assert.ok(archive.moments.length > 0, "the selected club receives its own founding or archived league milestones");
  assert.ok(archive.moments.some((moment) => moment.title === "Club founded"), "the founding record remains visible alongside decades of milestones");
  assert.ok(archive.moments.every((moment) => !moment.detail.includes("FALLBACK CLUB STORY MUST NOT LEAK")));
  assert.ok(archive.moments.every((moment) => moment.detail.includes(directoryClub.name)), "generated milestones identify the selected club");
});

test("season documentary uses only saved league records, reports, honours and transfer facts", () => {
  const career = createCareer("Jamie Taylor", "WPR");
  const club = getClub(career);
  const opponent = career.clubs.find((item) => item.id !== club.id && item.leagueId === club.leagueId)!;
  const scorer = career.players.find((player) => player.clubId === club.id && player.position === "FWD")!;
  const league = getCurrentLeague(career);
  career.history = [{ season: 1, club: club.name, clubId: club.id, leagueId: league.id, leagueName: league.name, position: 1, points: 81, wins: 25, draws: 6, losses: 7, goalsFor: 74, goalsAgainst: 31 }];
  const largestWin = { id: "season-film-win", season: 1, round: 12, leagueId: league.id, homeClubId: club.id, awayClubId: opponent.id, played: true, homeGoals: 4, awayGoals: 1, date: "19 Oct", events: [
    { id: "doc-goal-1", minute: 18, type: "goal" as const, clubId: club.id, playerId: scorer.id, playerName: scorer.name, description: `${scorer.name} scores.` },
    { id: "doc-goal-2", minute: 85, type: "goal" as const, clubId: club.id, playerId: scorer.id, playerName: scorer.name, description: `${scorer.name} scores late.` },
    { id: "doc-concede", minute: 61, type: "goal" as const, clubId: opponent.id, description: "The visitors score." },
  ] };
  const awayDraw = { id: "season-film-draw", season: 1, round: 19, leagueId: league.id, homeClubId: opponent.id, awayClubId: club.id, played: true, homeGoals: 2, awayGoals: 2, date: "07 Dec", events: [] };
  career.matchArchive = [largestWin, awayDraw];
  career.fixtures = [...career.fixtures, largestWin, awayDraw];
  career.awardHistory = [{ id: "season-film-award", season: 1, award: "Top Scorer", leagueId: league.id, leagueName: league.name, playerId: scorer.id, playerName: scorer.name, clubId: club.id, clubName: club.name, appearances: 33, goals: 21, assists: 7, cleanSheets: 0, performanceScore: 87 }];
  career.transferHistory = [{ id: "season-film-transfer", season: 1, playerId: scorer.id, playerName: scorer.name, fromClubId: opponent.id, fromClubName: opponent.name, toClubId: club.id, toClubName: club.name, fee: 2_500_000, date: "01 Jul" }];

  const documentary = getClubSeasonDocumentary(career, 1)!;
  assert.equal(documentary.headline, `${club.name} finished as champions`);
  assert.equal(documentary.points, 81);
  assert.deepEqual(documentary.record, { wins: 25, draws: 6, losses: 7, goalsFor: 74, goalsAgainst: 31, goalDifference: 43 });
  assert.equal(documentary.matchesRecorded, 2, "reports copied during rollover do not appear twice");
  assert.equal(documentary.leadingScorers[0]?.playerId, scorer.id);
  assert.equal(documentary.leadingScorers[0]?.goals, 2);
  assert.ok(documentary.highlights.some((item) => item.headline === "Largest recorded win" && item.detail.includes(opponent.name)));
  assert.ok(documentary.highlights.some((item) => item.headline === "Late goal · 85′" && item.playerId === scorer.id));
  assert.ok(documentary.highlights.some((item) => item.headline === "Top Scorer" && item.detail.includes("21 goals")));
  assert.ok(documentary.highlights.some((item) => item.headline === `${scorer.name} arrives` && item.detail.includes("£2,500,000")));
  assert.equal(getClubSeasonDocumentary(career, 2), null, "the archive does not invent a season that has no saved ledger entry");
});

test("the board renews an expiring manager contract after the target is met and trust remains high", () => {
  const career = createCareer("Avery Cole", "WPR");
  const club = getClub(career);
  club.targetPosition = career.clubs.filter((item) => item.leagueId === club.leagueId).length;
  club.boardTrust = 96;
  career.pressure = 10;
  const originalContract = career.managerContract!;
  originalContract.endSeason = career.season;
  originalContract.targetPosition = club.targetPosition;
  const originalWage = originalContract.weeklyWage;
  for (const fixture of career.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.round = getSeasonWeekCount(career) + 1;

  const reviewed = beginNextSeason(career);
  const contract = reviewed.managerContract!;
  const appointment = reviewed.managerCareerHistory?.find((item) => item.clubId === club.id)!;
  assert.equal(reviewed.unemployed, false);
  assert.equal(contract.startSeason, reviewed.season);
  assert.equal(contract.endSeason, reviewed.season + 1, "a renewal adds a two-season contract");
  assert.equal(contract.weeklyWage, Math.max(originalWage + 250, Math.round(originalWage * 1.08 / 250) * 250));
  assert.equal(contract.targetPosition, club.targetPosition);
  assert.deepEqual(appointment.contract, contract);
  assert.ok(reviewed.news.some((item) => item.headline.includes("renew") && item.body.includes("Weekly pay rises")));
});

test("a failed contract review ends the appointment and returns the manager to the job market", () => {
  const career = createCareer("Avery Cole", "WPR");
  const club = getClub(career);
  club.targetPosition = 1;
  club.boardTrust = 20;
  career.pressure = 100;
  career.managerContract!.targetPosition = 1;
  career.managerContract!.endSeason = career.season;
  for (const fixture of career.fixtures.filter((item) => item.leagueId === club.leagueId)) {
    fixture.played = true;
    if (fixture.homeClubId === club.id) {
      fixture.homeGoals = 0;
      fixture.awayGoals = 3;
    } else if (fixture.awayClubId === club.id) {
      fixture.homeGoals = 3;
      fixture.awayGoals = 0;
    } else {
      fixture.homeGoals = 1;
      fixture.awayGoals = 1;
    }
  }
  career.round = getSeasonWeekCount(career) + 1;

  const reviewed = beginNextSeason(career);
  const appointment = reviewed.managerCareerHistory?.find((item) => item.clubId === club.id)!;
  assert.equal(reviewed.season, 2, "the season closes before the board's contract decision takes effect");
  assert.equal(reviewed.unemployed, true);
  assert.equal(reviewed.managerContract, null);
  assert.equal(appointment.endSeason, 1, "the appointment records the season whose review ended the deal");
  assert.equal(appointment.endReason, "Contract Expired");
  assert.ok(reviewed.news.some((item) => item.urgent && item.headline.includes("do not renew")));
  const worldProgress = advanceCareerCalendarDay(reviewed);
  assert.notEqual(worldProgress.event, "unavailable", "the world calendar continues after a contract ends");
  assert.equal(worldProgress.career.unemployed, true, "advancing the world does not appoint the former manager automatically");
  assert.equal(worldProgress.advancedDays, 1);

  const nextClub = getManagerJobVacancies(worldProgress.career)[0]!;
  let interview = startJobInterview(reviewApplicationForTest(applyForManagerJob(worldProgress.career, nextClub.id)), nextClub.id);
  interview = completeInterviewWithStrongAnswers(interview);
  const appointed = applyForJob(interview, nextClub.id);
  assert.equal(appointed.unemployed, false);
  assert.equal(appointed.managerContract?.clubId, nextClub.id);
  assert.equal(appointed.managerCareerHistory?.at(-1)?.clubId, nextClub.id);
});

test("manager job applications cover the worldwide market and require ten interview answers", () => {
  const career = createCareer("Riley Hart", "WPR");
  career.unemployed = true;
  career.managerReputation = 100;
  const vacancies = getManagerJobVacancies(career);
  assert.ok(vacancies.length > 0, "an unemployed manager should see suitable openings");
  assert.ok(vacancies.some((club) => club.country === getClub(career).country), "the shortlist includes domestic posts");
  assert.ok(vacancies.some((club) => club.country !== getClub(career).country), "the shortlist includes international posts");
  assert.ok(vacancies.every(club => club.id !== career.clubId), "the current club is excluded");
  assert.equal(new Set(vacancies.map((club) => club.leagueId)).size, vacancies.length, "only one opening appears per league");
  assert.ok([...new Set(vacancies.map((club) => club.country))].every((country) => vacancies.filter((club) => club.country === country).length <= 2), "no country dominates the worldwide shortlist");
  const employed = { ...career, unemployed: false };
  const firstApplication = applyForManagerJob(employed, vacancies[0].id);
  assert.notEqual(firstApplication, employed, "employed managers can apply without leaving their club");
  const secondApplication = applyForManagerJob(firstApplication, vacancies[1].id);
  assert.equal(secondApplication.jobApplications?.length, 2);
  assert.equal(secondApplication.clubId, employed.clubId);
  assert.equal(applyForJob(career, vacancies[0].id), career, "a direct appointment without an interview is rejected");
  assert.equal(getJobInterviewQuestions(career).length, 10);
  assert.match(getJobInterviewQuestions(career)[0].prompt, new RegExp(getClub(career).name));

  const internationalPost = vacancies.find((club) => club.country !== getClub(career).country && reviewApplicationForTest(applyForManagerJob(career, club.id)).pendingJobInterview?.status === "shortlisted")!;
  assert.ok(internationalPost, "an international application can be shortlisted");
  let interview = startJobInterview(reviewApplicationForTest(applyForManagerJob(career, internationalPost.id)), internationalPost.id);
  const bestAnswer = () => { const q = getJobInterviewQuestions(interview)[interview.pendingJobInterview!.questionIndex]; return q.options.findIndex(o => o.score === Math.max(...q.options.map(a => a.score))); };
  for (let question = 0; question < 9; question += 1) interview = answerJobInterviewQuestion(interview, bestAnswer());
  assert.equal(interview.pendingJobInterview?.questionIndex, 9);
  assert.equal(interview.pendingJobInterview?.status, "in-progress");
  assert.equal(applyForJob(interview, internationalPost.id), interview, "the contract cannot be accepted before question ten");
  interview = answerJobInterviewQuestion(interview, bestAnswer());
  assert.equal(interview.pendingJobInterview?.status, "offered");
  assert.equal(interview.pendingJobInterview?.score, 100);
  const appointed = applyForJob(interview, internationalPost.id);
  assert.equal(appointed.unemployed, false);
  assert.equal(appointed.clubId, internationalPost.id);
  assert.ok(appointed.clubs.some((club) => club.id === internationalPost.id && club.country === internationalPost.country), "the new country is added to the playable career");
  assert.ok(appointed.players.some((player) => player.clubId === internationalPost.id), "the new club gets its own squad");
  assert.ok(appointed.fixtures.some((fixture) => fixture.homeClubId === internationalPost.id || fixture.awayClubId === internationalPost.id), "the new league has scheduled fixtures");
});

test("area scouting costs money, takes time and files player leads without revealing ratings", () => {
  const career = createCareer("Riley Hart", "WPR");
  const club = getClub(career);
  const originalBalance = club.balance;
  const cost = getAreaScoutingCost(career, "nation", "France");
  const assigned = startAreaScouting(career, "nation", "France");
  assert.notEqual(assigned, career);
  assert.equal(getClub(assigned).balance, originalBalance - cost);
  const assignment = assigned.areaScoutingAssignments?.[0];
  assert.ok(assignment);
  assert.equal(assignment.status, "In progress");
  assert.equal(getAreaScoutingDaysRemaining(assigned, assignment), getAreaScoutingDuration(assigned, "nation"));
  const completed = advanceCareerDays(assigned, getAreaScoutingDuration(assigned, "nation"));
  const report = completed.areaScoutingAssignments?.find((item) => item.id === assignment.id);
  assert.equal(report?.status, "Complete");
  assert.equal(assignment.status, "In progress", "area-scanning completion does not mutate the source assignment");
  assert.equal(assignment.resultPlayerIds.length, 0, "the source assignment keeps its original hidden findings");
  assert.equal(report?.resultPlayerIds.length, getAreaScoutingLeadLimit(assigned, assignment.scoutAbility ?? 50, assignment.scoutRegionalExpertise ?? 0));
  assert.ok(completed.news.some((item) => item.id === `area-scout-complete-${assignment.id}`));
  assert.ok(report?.resultPlayerIds.every((id) => !getScoutingReport(completed, id)), "area leads still require individual ratings assessments");
});

test("scouts can target an individual academy, geographic region and continent", () => {
  const career = createCareer("Riley Hart", "WPR");
  const club = getClub(career);
  const academyAssignment = startAreaScouting(career, "academy", club.id);
  assert.notEqual(academyAssignment, career);
  assert.equal(academyAssignment.areaScoutingAssignments?.[0].scope, "academy");
  const academyReport = advanceCareerDays(academyAssignment, getAreaScoutingDuration(academyAssignment, "academy"));
  const completedAcademy = academyReport.areaScoutingAssignments?.find((item) => item.scope === "academy");
  assert.equal(completedAcademy?.status, "Complete");
  assert.ok(completedAcademy?.resultPlayerIds.length);
  assert.ok(completedAcademy!.resultPlayerIds.every((id) => getWorldPlayerDetails(id)?.clubId === club.id && getWorldPlayerDetails(id)?.group === "Academy"));

  const regionId = `${club.country}::${club.region}`;
  const regional = startAreaScouting(career, "region", regionId);
  assert.notEqual(regional, career);
  assert.equal(regional.areaScoutingAssignments?.[0].targetLabel, `${club.region} · ${club.country}`);
  const country = WORLD_COUNTRIES.find((item) => item.country === club.country);
  const continental = startAreaScouting(career, "continent", country!.continent);
  assert.notEqual(continental, career);
  assert.equal(continental.areaScoutingAssignments?.[0].scope, "continent");
});

test("Head Scout experience changes area report speed and the number of player leads", () => {
  const createWithScoutAbility = (ability: number) => {
    const career = createCareer("Scouting Quality Test", "WPR");
    const club = getClub(career);
    const scout = [...(club.staff ?? []), ...(club.board ?? [])].find((person) => person.role === "Head Scout");
    assert.ok(scout, "the club should have a Head Scout in its staff pool");
    scout.ability = ability;
    club.responsibilities ??= { matchPreparation: null, firstTeamTraining: null, academyDevelopment: null, scouting: null, commercial: null, supporters: null };
    club.responsibilities.scouting = scout.id;
    return { career, scout };
  };
  const novice = createWithScoutAbility(20);
  const elite = createWithScoutAbility(100);
  const noviceCareer = startAreaScouting(novice.career, "continent", "Europe");
  const eliteCareer = startAreaScouting(elite.career, "continent", "Europe");
  const noviceAssignment = noviceCareer.areaScoutingAssignments?.[0];
  const eliteAssignment = eliteCareer.areaScoutingAssignments?.[0];
  assert.ok(noviceAssignment && eliteAssignment);
  assert.equal(noviceAssignment.scoutName, novice.scout.name);
  assert.equal(eliteAssignment.scoutAbility, 100);
  assert.ok(getAreaScoutingDuration(elite.career, "continent") < getAreaScoutingDuration(novice.career, "continent"));
  const noviceReport = advanceCareerDays(noviceCareer, getAreaScoutingDuration(novice.career, "continent"))
    .areaScoutingAssignments?.find((item) => item.id === noviceAssignment.id);
  const eliteReport = advanceCareerDays(eliteCareer, getAreaScoutingDuration(elite.career, "continent"))
    .areaScoutingAssignments?.find((item) => item.id === eliteAssignment.id);
  assert.ok(noviceReport && eliteReport);
  assert.ok(eliteReport.resultPlayerIds.length > noviceReport.resultPlayerIds.length);
  assert.equal(getAreaScoutingCrew(elite.career).name, elite.scout.name);
});

test("regional scout knowledge improves a matching assignment without rating disclosure", () => {
  const createScoutInArea = (region: string, nationality: string) => {
    const career = createCareer("Regional Scout Test", "WPR");
    const club = getClub(career);
    const scout = [...(club.staff ?? []), ...(club.board ?? [])].find((person) => person.role === "Head Scout");
    assert.ok(scout);
    scout.ability = 55;
    scout.region = region;
    scout.nationality = nationality;
    club.responsibilities ??= { matchPreparation: null, firstTeamTraining: null, academyDevelopment: null, scouting: null, commercial: null, supporters: null };
    club.responsibilities.scouting = scout.id;
    return { career, scout, club };
  };
  const local = createScoutInArea("North West", "English");
  const distant = createScoutInArea("East Asia", "Japanese");
  const targetId = `${local.club.country}::${local.club.region}`;
  const localFit = getAreaScoutingRegionalExpertise(local.career, "region", targetId);
  const distantFit = getAreaScoutingRegionalExpertise(distant.career, "region", targetId);
  assert.ok(localFit > distantFit);
  assert.ok(getAreaScoutingDuration(local.career, "region", localFit) < getAreaScoutingDuration(distant.career, "region", distantFit));
  assert.ok(getAreaScoutingLeadLimit(local.career, 55, localFit) > getAreaScoutingLeadLimit(distant.career, 55, distantFit));
  assert.ok(getAreaScoutingCost(local.career, "region", targetId) < getAreaScoutingCost(distant.career, "region", targetId), "local knowledge reduces the target's travel expense");
  const assigned = startAreaScouting(local.career, "region", targetId);
  const assignment = assigned.areaScoutingAssignments?.[0];
  assert.equal(assignment?.scoutRegionalExpertise, localFit);
  const completed = advanceCareerDays(assigned, getAreaScoutingDuration(local.career, "region", localFit));
  const report = completed.areaScoutingAssignments?.find((item) => item.id === assignment?.id);
  assert.equal(report?.status, "Complete");
  assert.equal(report?.resultPlayerIds.length, getAreaScoutingLeadLimit(local.career, assignment?.scoutAbility ?? 50, localFit));
  assert.ok(report?.resultPlayerIds.every((id) => !getScoutingReport(completed, id)));
});

test("area scouting can target tactical roles and preserves that brief in the report", () => {
  const career = createCareer("Tactical Scouting Test", "WPR");
  const brief = { position: "DEF" as const, role: "Ball-playing defender" as const, ageBand: "Foundation · 5–8" as const };
  const assigned = startAreaScouting(career, "nation", "France", brief);
  assert.notEqual(assigned, career);
  const assignment = assigned.areaScoutingAssignments?.[0];
  assert.equal(assignment?.playerPosition, "DEF");
  assert.equal(assignment?.tacticalRole, "Ball-playing defender");
  assert.equal(assignment?.ageBand, "Foundation · 5–8");
  assert.equal(startAreaScouting(assigned, "nation", "France", brief), assigned, "duplicate briefs cannot charge twice");
  assert.notEqual(startAreaScouting(assigned, "nation", "France", { position: "DEF", role: "Centre-back" }), assigned, "the same country can support a separate tactical brief");
  assert.notEqual(startAreaScouting(assigned, "nation", "France", { ...brief, ageBand: "Academy · 9–11" }), assigned, "the same role can be scouted in a different youth age band");
  assert.equal(startAreaScouting(career, "nation", "France", { position: "DEF", role: "Playmaker" }), career, "a role unavailable to the chosen position is rejected");

  const completed = advanceCareerDays(assigned, getAreaScoutingDuration(assigned, "nation"));
  const report = completed.areaScoutingAssignments?.find((item) => item.id === assignment?.id);
  assert.equal(report?.status, "Complete");
  assert.ok(report?.resultPlayerIds.length);
  const leads = report!.resultPlayerIds.map((id) => getWorldPlayerDetails(id)!);
  assert.ok(leads.every((player) => player.position === "DEF" && player.role === "Ball-playing defender" && player.age >= 5 && player.age <= 8));
  assert.ok(report?.resultPlayerIds.every((id) => !getScoutingReport(completed, id)), "tactical targeting does not reveal ability or potential");
  assert.match(completed.news.find((item) => item.id === `area-scout-complete-${assignment?.id}`)?.body ?? "", /Ball-playing defender/);
});

test("scouting shortlist is capped, toggleable and retained by career normalization", () => {
  const career = createCareer("Recruitment Shortlist Test", "WPR");
  const playerId = "world-00001";
  const added = toggleScoutingShortlist(career, playerId);
  assert.notEqual(added, career);
  assert.deepEqual(added.scoutingShortlistPlayerIds, [playerId]);
  assert.deepEqual(normalizeCareer({ ...added, players: added.players.slice(0, 16) }).scoutingShortlistPlayerIds, [playerId]);
  const removed = toggleScoutingShortlist(added, playerId);
  assert.deepEqual(removed.scoutingShortlistPlayerIds, []);
  assert.equal(toggleScoutingShortlist(career, "world-999999"), career, "unknown database IDs cannot enter the shortlist");
});

test("owner careers control manager appointments and dismissals without becoming a manager career", () => {
  let ownerCareer = createOwnershipCareer("Jordan Ellis", "WPR");
  const club = getClub(ownerCareer);
  const available = getOwnerStaffShortlist(ownerCareer, club.id, "First-Team Manager", true);
  assert.ok(available.length > 1);
  assert.equal(appointOwnerManager(ownerCareer, club.id, available[0].id), ownerCareer, "appointment cannot bypass the interview");
  ownerCareer = startOwnerManagerInterview(ownerCareer, club.id, available[0].id);
  assert.equal(ownerCareer.ownershipCareer?.managerInterview?.status, "in-progress");
  for (let index = 0; index < 3; index += 1) ownerCareer = advanceOwnerManagerInterview(ownerCareer);
  assert.equal(ownerCareer.ownershipCareer?.managerInterview?.status, "eligible");
  const appointed = appointOwnerManager(ownerCareer, club.id, available[0].id);
  assert.equal(getClub(appointed).staff?.find((person) => person.role === "First-Team Manager")?.id, available[0].id);
  assert.ok(appointed.ownershipCareer, "the owner remains in ownership mode after appointing a manager");
  const dismissed = dismissOwnerManager(appointed, club.id);
  assert.notEqual(dismissed, appointed);
  assert.ok(dismissed.ownershipCareer);
  assert.ok(dismissed.ownershipCareer?.history.some((event) => event.kind === "Dismissal"));
  let replacementInterview = startOwnerManagerInterview(dismissed, club.id, available[1].id);
  for (let index = 0; index < 3; index += 1) replacementInterview = advanceOwnerManagerInterview(replacementInterview);
  const replacement = appointOwnerManager(replacementInterview, club.id, available[1].id);
  assert.equal(getClub(replacement).staff?.find((person) => person.role === "First-Team Manager")?.id, available[1].id);
});

test("the manager inbox receives a dated daily operations bulletin", () => {
  const career = createCareer("Riley Hart", "WPR");
  const advanced = advanceCareerDays(career, 1);
  const daily = getManagerInbox(advanced).find((message) => message.id === `news:daily-office-${career.id}-${advanced.calendarDate}`);
  assert.ok(daily);
  assert.ok(["Training", "Player welfare", "Match analysis", "Scouting", "Press conference", "Contracts", "Club news"].includes(daily.category));
  assert.equal(daily.date, "02 Jul");
});

test("daily inbox briefings cover every day and surface persistent injuries and player concerns", () => {
  const career = createCareer("Daily Office Test", "WPR");
  const injured = career.players.find((player) => player.clubId === career.clubId && player.age >= 18)!;
  const unsettled = career.players.find((player) => player.clubId === career.clubId && player.age >= 18 && player.id !== injured.id)!;
  injured.injury = "ankle sprain";
  injured.injuryWeeksRemaining = 3;
  injured.morale = 70;
  injured.managerRapport = 70;
  unsettled.morale = 32;
  unsettled.managerRapport = 24;

  const advanced = advanceCareerDays(career, 4);
  const daily = getManagerInbox(advanced).filter((message) => message.id.startsWith("news:daily-office-"));
  assert.equal(daily.length, 4, "each elapsed game day has its own dated inbox item");
  assert.equal(new Set(daily.map((message) => message.date)).size, 4, "daily entries have distinct dates");
  assert.ok(daily.some((message) => message.category === "Player welfare" && message.references?.some((reference) => reference.kind === "player" && reference.id === injured.id)), "medical follow-up links to the injured player");
  assert.ok(daily.some((message) => message.category === "Player welfare" && message.references?.some((reference) => reference.kind === "player" && reference.id === unsettled.id)), "a player's role concern links to their dossier");
});

test("routine daily inbox notes roll into the newsroom while decisions stay in the inbox", () => {
  const career = createCareer("Monthly Inbox Test", "WPR");
  const advanced = advanceCareerDays(career, 35);
  const prefix = `daily-office-${career.id}-`;
  const daily = getManagerInbox(advanced).filter((message) => message.id.startsWith(`news:${prefix}`));
  assert.equal(daily.length, 7, "the manager inbox keeps only the latest seven routine briefings");
  assert.equal(new Set(daily.map((message) => message.id)).size, 7, "calendar replay does not duplicate recent briefings");
  assert.equal(advanced.managerDailyBriefings?.length, 35);
  assert.equal(getNewsroomArchive(advanced).filter((item) => item.id.startsWith(prefix)).length, 35, "older notes remain available in the newsroom archive");
  assert.ok(daily.some((message) => message.id.endsWith(advanced.calendarDate ?? "")), "the final game day has a fresh briefing");

  const overdueDecisionDate = addCalendarDays(advanced.calendarDate!, -14);
  advanced.news.unshift({
    id: `${prefix}${overdueDecisionDate}`,
    date: new Date(`${overdueDecisionDate}T12:00:00.000Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" }),
    headline: "A contract decision needs the manager",
    body: "Resolve the outstanding contract offer.",
    type: "club",
    inboxCategory: "Contracts",
    inboxRoute: "transfers",
    inboxPriority: "Action needed",
  });
  assert.ok(getManagerInbox(advanced).some((message) => message.id === `news:${prefix}${overdueDecisionDate}`), "older action-required items stay visible until resolved");
});

test("staff can take routine inbox briefings while urgent and decision messages remain with the manager", () => {
  const career = createCareer("Delegated Inbox Test", "WPR");
  career.news.unshift(
    { id: "routine-training-update", date: "02 Jul", headline: "Training schedule confirmed", body: "Coaches have filed their routine report.", type: "club", inboxCategory: "Training", inboxPriority: "Update" },
    { id: "training-decision", date: "02 Jul", headline: "Training plan needs approval", body: "A change requires the manager's decision.", type: "club", inboxCategory: "Training", inboxPriority: "Action needed" },
  );
  const routineId = "news:routine-training-update";
  const decisionId = "news:training-decision";
  assert.ok(getManagerInbox(career).some((message) => message.id === routineId));

  const delegated = setManagerInboxDelegation(career, "Training", true);
  assert.notEqual(delegated, career, "an assigned training lead can receive routine updates");
  assert.ok(delegated.delegatedInboxCategories?.includes("Training"));
  assert.ok(!getManagerInbox(delegated).some((message) => message.id === routineId), "routine update is filed with newsroom rather than the manager's inbox");
  assert.ok(getManagerInbox(delegated).some((message) => message.id === decisionId), "action-required items are never delegated away");
  assert.ok(normalizeCareer({ ...delegated, players: delegated.players.slice(0, 16) }).delegatedInboxCategories?.includes("Training"), "delegation survives save normalization");

  const withoutLead = setClubResponsibility(career, "firstTeamTraining", null);
  assert.equal(setManagerInboxDelegation(withoutLead, "Training", true), withoutLead, "delegation is refused without an eligible staff lead");
});

test("arriving on league matchday files the same-day tactical briefing before selection", () => {
  const career = createCareer("Matchday Briefing Test", "WPR");
  const fixture = career.fixtures.find((item) => item.round === 1 && item.competition !== "national-cup" && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  career.domesticCupFixtures = [];
  career.continentalFixtures = [];
  career.internationalFixtures = [];
  career.calendarDate = addCalendarDays(fixture.date, -1);
  for (const player of career.players.filter((item) => item.clubId === career.clubId && item.age >= 16)) {
    player.morale = 70;
    player.managerRapport = 70;
  }

  const arrival = advanceCareerCalendarDay(career);
  assert.equal(arrival.event, "matchday");
  assert.equal(arrival.advancedDays, 1);
  assert.equal(arrival.career.calendarDate, fixture.date);
  assert.equal(arrival.career.fixtures.find((item) => item.id === fixture.id)?.played, false, "the daily briefing does not simulate the managed match");
  const briefing = getManagerInbox(arrival.career).find((message) => message.id === `news:daily-office-${career.id}-${fixture.date}`);
  assert.equal(briefing?.category, "Match analysis");
  assert.ok(briefing?.references?.some((reference) => reference.kind === "club" && reference.id === (fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId)));
  const repeatedArrival = advanceCareerCalendarDay(arrival.career);
  assert.equal(repeatedArrival.event, "matchday");
  assert.equal(repeatedArrival.career.news.filter((item) => item.id === `daily-office-${career.id}-${fixture.date}`).length, 1, "reopening the same matchday does not duplicate the dated bulletin");
  const weeklyIds = repeatedArrival.career.news.filter((item) => item.id.startsWith(`weekly-desk-s${career.season}-`)).map((item) => item.id);
  assert.equal(new Set(weeklyIds).size, weeklyIds.length, "reprocessing the calendar does not repeat a weekly desk report");
});

test("pre-match briefings use scheduled fixtures and public results without exposing unscouted tactics", () => {
  const career = createCareer("Accurate Match Briefing", "WPR");
  const fixture = career.fixtures.find((item) => item.round === 1 && item.competition !== "national-cup" && (item.homeClubId === career.clubId || item.awayClubId === career.clubId))!;
  career.domesticCupFixtures = [];
  career.continentalFixtures = [];
  const opponentId = fixture.homeClubId === career.clubId ? fixture.awayClubId : fixture.homeClubId;
  const opponent = career.clubs.find((item) => item.id === opponentId)!;
  const otherClub = career.clubs.find((item) => item.id !== career.clubId && item.id !== opponentId)!;
  career.fixtures.unshift({
    ...fixture,
    id: "known-opponent-result",
    round: 0,
    homeClubId: opponentId,
    awayClubId: otherClub.id,
    date: addCalendarDays(fixture.date, -10),
    played: true,
    homeGoals: 2,
    awayGoals: 0,
  });
  const suspended = career.players.find((player) => player.clubId === career.clubId && player.age >= 18)!;
  suspended.suspensionMatchesRemaining = 1;
  for (const player of career.players.filter((item) => item.clubId === career.clubId && item.age >= 16)) {
    player.morale = 70;
    player.managerRapport = 70;
  }
  career.calendarDate = addCalendarDays(fixture.date, -4);

  const withoutReport = advanceCareerDays(career, 1);
  const firstBriefing = getManagerInbox(withoutReport).find((message) => message.id === `news:daily-office-${career.id}-${withoutReport.calendarDate}`);
  assert.equal(firstBriefing?.category, "Match analysis");
  assert.ok(firstBriefing?.body.includes(`${opponent.name}`));
  assert.ok(firstBriefing?.body.includes(`W 2–0 vs ${otherClub.name}`), "the briefing uses the opponent's recorded competitive result");
  assert.ok(firstBriefing?.body.includes("1 unavailable"));
  assert.ok(firstBriefing?.references?.some((reference) => reference.kind === "player" && reference.id === suspended.id));
  assert.ok(firstBriefing?.body.includes("No opposition scouting report has been filed"));
  assert.ok(!firstBriefing?.body.includes("4-3-3"), "opponent formation remains hidden before scouting completes");

  withoutReport.oppositionScoutingReports = [{
    id: "completed-opposition-report",
    fixtureId: fixture.id,
    opponentClubId: opponentId,
    managerId: career.id,
    clubId: career.clubId,
    commissionedDate: addCalendarDays(fixture.date, -8),
    completedDate: withoutReport.calendarDate!,
    opponentStyle: "Possession",
    opponentFormation: "4-3-3",
    opponentMentality: "Balanced",
    opponentForm: ["W"],
    opponentConfidence: 72,
    opponentSampleSize: 1,
    opponentPattern: "Build from the back",
    opponentStrength: "Central progression",
    opponentWeakness: "Space behind the full-backs",
    recommendedPlan: "Break the press",
  }];
  const withReport = advanceCareerDays(withoutReport, 1);
  const secondBriefing = getManagerInbox(withReport).find((message) => message.id === `news:daily-office-${career.id}-${withReport.calendarDate}`);
  assert.ok(secondBriefing?.body.includes("observed using possession in a 4-3-3"));
  assert.ok(secondBriefing?.body.includes("staff recommend break the press"));
});

test("pre-career history contains 30 reconciled seasons and moves every club between divisions", () => {
  const career = createCareer("History Regression", "WPR");
  const premierHistory = getLeagueSeasonHistory(career, "premier");
  const englandCups = getPreCareerCupHistory(career.preCareerHistorySeed, "England");
  const continentalHistory = getPreCareerContinentalHistory(career.preCareerHistorySeed);
  assert.equal(englandCups.length, 30, "England receives a national knockout cup in every archived season");
  for (const cup of englandCups) assertHistoricalCupReconciles(cup);
  assert.equal(continentalHistory.length, WORLD_COUNTRIES.reduce((sum, country, index, source) => index === source.findIndex((entry) => entry.continent === country.continent) ? sum + (country.continent === "Europe" ? 90 : 30) : sum, 0), "each confederation receives 30 seasons of its continental competitions");
  for (let season = 0; season >= -29; season--) {
    const europeanCups = continentalHistory.filter(competition => competition.continent === "Europe" && competition.season === season);
    assert.deepEqual(europeanCups.map(cup => cup.competition).sort(), ["The Club Champions Cup", "The Club Conference Cup", "The Club Continental Shield"].sort());
    const entrants = europeanCups.flatMap(cup => cup.entrants.map(entrant => entrant.clubId));
    assert.equal(new Set(entrants).size, entrants.length, "a club cannot qualify for two European tiers in one season");
  }
  for (const competition of continentalHistory) assertHistoricalContinentalReconciles(competition);
  const continentalAward = continentalHistory.find(cup => cup.awards?.length)?.awards?.[0];
  assert.ok(continentalAward);
  assert.ok(getClubArchive(career, continentalAward.clubId).honours.some(award => award.id === continentalAward.id), "continental player awards appear in club honours");
  assert.ok(getPreCareerPlayerSeason(career.preCareerHistorySeed, continentalAward.playerId)?.cupHistory.some(record => record.competition === continentalAward.competition && record.season === continentalAward.season), `continental appearances appear in the player dossier: ${continentalAward.playerId} ${continentalAward.clubId} ${continentalAward.season} ${continentalAward.competition}`);
  const cupWinner = englandCups[0];
  const cupWinnerArchive = getClubArchive(career, cupWinner.winnerClubId);
  assert.ok(cupWinnerArchive.cupHonours.some((honour) => honour.season === cupWinner.season && honour.result === "Winner"), "the cup trophy appears in the winner's club archive");
  assert.equal(cupWinnerArchive.cupHonours.find((honour) => honour.season === cupWinner.season && honour.result === "Winner")?.opponentClubId, cupWinner.runnerUpClubId, "the archive keeps the opponent identity for a direct club profile link");
  const cupDocumentary = getClubSeasonDocumentary(career, cupWinner.season, cupWinner.winnerClubId);
  assert.ok(cupDocumentary?.highlights.some((highlight) => highlight.headline.includes(`${cupWinner.competition} · winners`)), "the season documentary records the cup final and trophy");
  const nationalCupAward = englandCups[0].awards[0];
  assert.ok(nationalCupAward, "national cup records include individual competition awards");
  assert.ok(getClubArchive(career, nationalCupAward.clubId).honours.some((award) => award.id === nationalCupAward.id), "national cup awards are included in a club's honours ledger");
  const cupAwardDossier = getPreCareerPlayerSeason(career.preCareerHistorySeed, nationalCupAward.playerId);
  assert.ok(cupAwardDossier?.cupHistory.some((entry) => entry.season === nationalCupAward.season && entry.competition === nationalCupAward.competition), "a historic player's dossier contains the cup season contribution");
  const cupAwardDocumentary = getClubSeasonDocumentary(career, englandCups[0].season, nationalCupAward.clubId);
  assert.ok(cupAwardDocumentary?.highlights.some((highlight) => highlight.playerId === nationalCupAward.playerId && highlight.headline === nationalCupAward.award), "cup awards are linked from the club's season documentary to the player dossier");
  const continentalWinner = continentalHistory[0];
  const continentalWinnerArchive = getClubArchive(career, continentalWinner.winnerClubId);
  assert.ok(continentalWinnerArchive.cupHonours.some((honour) => honour.scope === "Continental" && honour.season === continentalWinner.season && honour.result === "Winner"), "the continental trophy appears in the winner's club archive");
  assert.equal(continentalWinnerArchive.cupHonours.find((honour) => honour.scope === "Continental" && honour.season === continentalWinner.season && honour.result === "Winner")?.opponentClubId, continentalWinner.runnerUpClubId, "continental honours retain the linked finalist identity too");
  assert.equal(continentalWinnerArchive.continentalTitlesLogged, continentalWinnerArchive.cupHonours.filter((honour) => honour.scope === "Continental" && honour.result === "Winner").length);
  const continentalDocumentary = getClubSeasonDocumentary(career, continentalWinner.season, continentalWinner.winnerClubId);
  assert.ok(continentalDocumentary?.highlights.some((highlight) => highlight.headline.includes(`${continentalWinner.competition} · winners`)), "the historic season film records the continental final");
  assert.equal(premierHistory.length, 30);
  const historicAward = premierHistory[0].playerAwards?.[0];
  assert.ok(historicAward, "the premier archive contains player honours derived from its season squads");
  assert.ok(getClubArchive(career, historicAward.clubId).honours.some((award) => award.id === historicAward.id), "club honours include the club's archived player awards");
  const historicManagerAward = premierHistory[0].managerAward;
  assert.ok(historicManagerAward, "the premier archive contains a Manager of the Season award");
  assert.equal(historicManagerAward.season, premierHistory[0].season);
  assert.deepEqual(getPreCareerLeagueHistory(career.preCareerHistorySeed, "premier")[0].managerAward, historicManagerAward, "generated managerial honours are deterministic for a saved history seed");
  assert.ok(getClubArchive(career, historicManagerAward.clubId).managerHonours.some((award) => award.id === historicManagerAward.id), "club archive histories include pre-career Manager of the Season honours");
  assert.ok(getClubSeasonDocumentary(career, historicManagerAward.season, historicManagerAward.clubId)?.highlights.some((highlight) => highlight.headline === "Manager of the Season"), "pre-career club documentaries surface their managerial award");
  assert.deepEqual(premierHistory.map((record) => record.season), Array.from({ length: 30 }, (_, index) => -index));
  assert.equal(premierHistory[0].table.length, 20);
  assert.equal(premierHistory[0].table[0].played, 38);
  assert.equal(premierHistory[0].results?.length, 380);
  const englishCareerRows = new Map<string, { player: HistoricalPlayerSeasonStat; season: number }[]>();
  for (const archive of getPreCareerCountryHistory(career.preCareerHistorySeed, "England")) {
    for (const player of archive.playerStats) englishCareerRows.set(player.id, [...(englishCareerRows.get(player.id) ?? []), { player, season: archive.season }]);
  }
  const transferredCareer = [...englishCareerRows.entries()].find(([, rows]) => new Set(rows.map(({ player }) => player.clubId)).size > 1);
  assert.ok(transferredCareer, "historic players move between clubs in their domestic career history");
  const [transferredPlayerId, transferredPlayerRows] = transferredCareer;
  const transferredDossier = getPreCareerPlayerSeason(career.preCareerHistorySeed, transferredPlayerId);
  assert.ok(transferredDossier, "a transferred historic player's dossier opens from the archive");
  assert.ok(new Set(transferredDossier.careerHistory.map((record) => record.clubId)).size > 1, "the dossier links the player's previous clubs");
  for (const [, rows] of englishCareerRows) {
    const chronology = [...rows].sort((first, second) => first.season - second.season);
    chronology.forEach(({ player }, index) => {
      assert.equal(player.careerSeasons, index + 1, "career season totals reconcile with each continuous historic appearance");
      if (index === 0) return;
      const prior = chronology[index - 1].player;
      assert.equal(player.careerAppearances, prior.careerAppearances + player.appearances);
      assert.equal(player.careerGoals, prior.careerGoals + player.goals);
      assert.equal(player.careerAssists, prior.careerAssists + player.assists);
      assert.equal(player.age, prior.age + 1, "historic players age forward across same-club and transfer seasons");
    });
  }
  assert.ok(transferredPlayerRows.length >= 2);
  const previousPremier = premierHistory.find((record) => record.season === -1)!;
  const previousPlayers = new Map((previousPremier.playerStats ?? []).map((player) => [player.id, player]));
  const returningPlayers = (premierHistory[0].playerStats ?? []).filter((player) => previousPlayers.has(player.id));
  assert.ok(returningPlayers.length > 0, "historic club squads retain players from year to year");
  for (const current of returningPlayers) {
    const previous = previousPlayers.get(current.id)!;
    assert.equal(current.name, previous.name, "a player keeps their name between historic seasons");
    assert.equal(current.age, previous.age + 1, "a returning player's age advances by one year");
    assert.equal(current.careerSeasons, previous.careerSeasons + 1, "linked career-season totals advance with the archive");
    assert.equal(current.careerAppearances, previous.careerAppearances + current.appearances);
    assert.equal(current.careerGoals, previous.careerGoals + current.goals);
    assert.equal(current.careerAssists, previous.careerAssists + current.assists);
  }
  for (const leagueId of [...ENGLISH_LEAGUES.map((league) => league.id), "historic-regional-north", "historic-regional-south"]) {
    const history = getLeagueSeasonHistory(career, leagueId);
    assert.equal(history.length, 30, `${leagueId} has 30 completed pre-career seasons`);
    const definition = [...ENGLISH_LEAGUES, ...HISTORICAL_REGIONAL_LEAGUES].find((league) => league.id === leagueId)!;
    for (const season of history) {
      assertLeagueArchiveReconciles(season);
      assertHistoricalPlayerArchiveReconciles(season);
      assert.equal(season.records?.champion?.clubId, season.table[0].clubId);
      assert.equal(season.results?.length, definition.clubs * definition.rounds / 2, `${leagueId} records every fixture`);
      assert.ok(season.results!.every((result) => result.length === 6 && Number.isInteger(result[5]) && result[5]! >= 0), `${leagueId} records a gate for every historic match`);
      const historicAttendance = season.results!.map((result) => result[5]!);
      assert.equal(season.records?.averageAttendance, Math.round(historicAttendance.reduce((sum, attendance) => sum + attendance, 0) / historicAttendance.length));
      assert.equal(season.records?.highestAttendance?.attendance, Math.max(...historicAttendance));
      assert.equal(season.records?.lowestAttendance?.attendance, Math.min(...historicAttendance));
      const goals = season.results!.reduce((sum, result) => sum + result[3] + result[4], 0);
      const goalsPerMatch = goals / season.results!.length;
      const maxPoints = Math.max(...season.table.map((entry) => entry.points));
      assert.ok(goalsPerMatch >= 2 && goalsPerMatch <= 4, `${leagueId} ${season.season} has a credible goals-per-match rate (${goalsPerMatch.toFixed(2)})`);
      assert.ok(maxPoints <= definition.rounds * 2.7, `${leagueId} ${season.season} avoids implausibly dominant league points totals (${maxPoints}/${definition.rounds})`);
      assert.ok(Math.max(...season.table.map((entry) => entry.wins)) <= definition.rounds * 0.85, `${leagueId} ${season.season} avoids near-perfect winning records`);
      assert.ok(Math.max(...season.table.map((entry) => entry.goalsFor ?? 0)) <= definition.rounds * 3.2, `${leagueId} ${season.season} avoids extreme team scoring totals`);
      assert.ok(season.playoffWinnerClubId === undefined || season.promotedClubIds.includes(season.playoffWinnerClubId));
      assert.ok(season.playoffResults === undefined || season.playoffResults.some((result) => result.winnerClubId === season.playoffWinnerClubId && result.stage === "Final"));
      for (const route of season.relegationRoutes ?? []) assert.ok(season.relegatedClubIds.includes(route.clubId));
    }
  }
  const clubArchive = getClubArchive(career, career.clubId);
  assert.equal(clubArchive.seasons.length, 30);
  const documentary = getClubSeasonDocumentary(career, 0);
  assert.ok(documentary);
  const seasonCupMatches = englandCups.find((cup) => cup.season === 0)?.matches.filter((match) => match.homeClubId === career.clubId || match.awayClubId === career.clubId).length ?? 0;
  const seasonContinentalMatches = continentalHistory.find((competition) => competition.season === 0)?.matches.filter((match) => match.homeClubId === career.clubId || match.awayClubId === career.clubId).length ?? 0;
  assert.equal(documentary.matchesRecorded, documentary.record.wins! + documentary.record.draws! + documentary.record.losses! + seasonCupMatches + seasonContinentalMatches);
  assert.ok(documentary.leadingScorers.length > 0, "pre-career club documentaries include recorded leading scorers");
  const scorer = getPreCareerPlayerSeason(career.preCareerHistorySeed, documentary.leadingScorers[0].playerId);
  assert.ok(scorer, "historic scorer ids open a season player dossier");
  assert.equal(scorer.goals, documentary.leadingScorers[0].goals);
  assert.ok(scorer.careerSeasons >= 1 && scorer.careerGoals >= scorer.goals, "historic dossier exposes accumulated career totals");
  assert.ok(documentary.summary.includes(`in the ${documentary.leagueName}`), "club history text uses its actual division for that year");
  const saved = normalizeCareer(career);
  assert.equal(saved.preCareerHistorySeed?.version, 1);
  assert.equal(saved.leagueHistory?.length, 0, "the deterministic baseline seed avoids copying the full history ledger into every save");
});

test("a worldwide career receives coherent pre-career history for its local pyramid", () => {
  const chosen = WORLD_CLUB_SEEDS.find((club) => club.country === "Japan")!;
  const career = createCareer("History Regression", chosen.short);
  const divisions = WORLD_LEAGUES.filter((league) => league.country === "Japan").sort((first, second) => first.tier - second.tier);
  assert.ok(divisions.length >= 2, "Japan has a seeded top and second tier");
  for (const league of divisions) {
    const history = getLeagueSeasonHistory(career, league.id);
    assert.equal(history.length, 30, `${league.name} has 30 pre-career seasons`);
    for (const season of history) {
      assertLeagueArchiveReconciles(season);
      assertHistoricalPlayerArchiveReconciles(season);
      assert.equal(season.table.length, league.clubs);
      assert.equal(season.table[0].played, league.rounds);
    }
  }
  const japanCups = getPreCareerCupHistory(career.preCareerHistorySeed, "Japan");
  assert.equal(japanCups.length, 30, "the selected country's historic cup is generated with its league archive");
  for (const cup of japanCups) assertHistoricalCupReconciles(cup);
  assert.equal(getClubArchive(career, chosen.short).seasons.length, 30);
});

test("world football archives generate a country's past seasons only when its league is opened", () => {
  const career = createCareer("Archive Explorer", "WPR");
  const league = WORLD_LEAGUES.find((item) => item.country !== "England" && item.tier === 1)!;
  assert.ok(!career.preCareerHistorySeed?.teams.some((team) => team.country === league.country), "an unopened foreign country is not copied into the save seed");
  const countryLeagues = WORLD_LEAGUES.filter((item) => item.country === league.country);
  assert.ok(countryLeagues.length >= 2, "the selected country exposes its full seeded pyramid");
  for (const definition of countryLeagues) {
    const history = getLeagueSeasonHistory(career, definition.id);
    assert.equal(history.length, 30, `${league.country} ${definition.name} receives 30 archived pre-career seasons when opened`);
    for (const season of history) {
      assertLeagueArchiveReconciles(season);
      assertHistoricalPlayerArchiveReconciles(season);
      assert.equal(season.table.length, definition.clubs);
      assert.equal(season.results?.length, definition.clubs * definition.rounds / 2);
    }
  }
  const countryCups = getPreCareerCupHistory(career.preCareerHistorySeed, league.country);
  assert.equal(countryCups.length, 30, `${league.country} receives a deterministic on-demand cup archive`);
  for (const cup of countryCups) assertHistoricalCupReconciles(cup);
  const outOfCareerClub = WORLD_CLUB_SEEDS.find((club) => club.country === league.country)!;
  const outOfCareerClubArchive = getClubArchive(career, outOfCareerClub.short);
  assert.equal(outOfCareerClubArchive.seasons.length, 30, "a world directory club can open its full historic archive without joining the career seed");
  const countryPlayerHistory = getPreCareerCountryHistory(career.preCareerHistorySeed, league.country);
  const historicClubScorer = countryPlayerHistory.flatMap((record) => record.playerStats)
    .filter((player) => player.clubId === outOfCareerClub.short && player.careerGoals > 0)
    .sort((first, second) => second.careerGoals - first.careerGoals || first.name.localeCompare(second.name))[0];
  assert.ok(historicClubScorer, "the on-demand club history has cumulative player records");
  assert.ok(outOfCareerClubArchive.goalLeaders.some((leader) => leader.playerId === historicClubScorer.id && leader.goals === historicClubScorer.careerGoals), "club all-time leaders include reconstructed historic careers");
  const outOfCareerDossier = getPreCareerPlayerSeason(career.preCareerHistorySeed, historicClubScorer.id);
  assert.ok(outOfCareerDossier && outOfCareerDossier.clubId === outOfCareerClub.short, "historic dossiers resolve for countries outside the selected career");
  assert.ok(getClubSeasonDocumentary(career, 0, outOfCareerClub.short), "unselected world clubs open a season documentary on demand");
  assert.ok(!career.preCareerHistorySeed?.teams.some((team) => team.country === league.country), "the on-demand archive remains absent from the compact saved career");
});

test("league season records reconcile leaders, consecutive form and the biggest scoreline", () => {
  const table = [
    { clubId: "a", club: "Amber City", position: 1, points: 7, goalsFor: 3 },
    { clubId: "b", club: "Briar Town", position: 2, points: 4, goalsFor: 4 },
    { clubId: "c", club: "Cinder Vale", position: 3, points: 3, goalsFor: 5 },
    { clubId: "d", club: "Dunley Rovers", position: 4, points: 1, goalsFor: 2 },
  ];
  const results: [number, number, number, number, number, number][] = [
    [1, 0, 1, 2, 0, 4_300], [1, 2, 3, 3, 1, 7_100],
    [2, 0, 2, 1, 0, 8_200], [2, 1, 3, 1, 1, 6_200],
    [3, 0, 3, 0, 0, 5_100], [3, 1, 2, 3, 2, 9_300],
  ];
  const records = deriveLeagueSeasonRecordBook(table, results);
  assert.deepEqual(records.champion, { clubId: "a", clubName: "Amber City", points: 7 });
  assert.deepEqual(records.highestPoints, { clubId: "a", clubName: "Amber City", points: 7 });
  assert.equal(records.runnerUp?.clubId, "b");
  assert.equal(records.lowestPoints?.clubId, "d");
  assert.deepEqual(records.mostGoals, { clubId: "c", clubName: "Cinder Vale", goals: 5 });
  assert.deepEqual(records.longestWinRun, { clubId: "a", clubName: "Amber City", matches: 2 });
  assert.deepEqual(records.longestUnbeatenRun, { clubId: "a", clubName: "Amber City", matches: 3 });
  assert.deepEqual(records.biggestVictory, { homeClubId: "c", homeClubName: "Cinder Vale", awayClubId: "d", awayClubName: "Dunley Rovers", homeGoals: 3, awayGoals: 1, round: 1 });
  assert.equal(records.averageAttendance, 6_700);
  assert.deepEqual(records.lowestAttendance, { homeClubId: "a", homeClubName: "Amber City", awayClubId: "b", awayClubName: "Briar Town", attendance: 4_300, round: 1 });
  assert.deepEqual(records.highestAttendance, { homeClubId: "b", homeClubName: "Briar Town", awayClubId: "c", awayClubName: "Cinder Vale", attendance: 9_300, round: 3 });
});

test("national cup rounds resolve as knockout ties without changing league standings or matchweek", () => {
  let career = createCareer("Cup Manager", "ASH118");
  const cup = career.domesticCup!;
  assert.equal(cup.country, "England");
  assert.ok(career.domesticCupFixtures!.length > 0, "a national first round is generated for the current season");
  const clubsInCup = new Set([...cup.byeClubIds, ...career.domesticCupFixtures!.flatMap((fixture) => [fixture.homeClubId, fixture.awayClubId])]);
  assert.equal(clubsInCup.size, career.clubs.filter((club) => club.country === cup.country).length, "every national club enters either a first round tie or a bye");
  const startingLeagueRound = career.round;
  const startingTable = getTable(career).map((row) => [row.clubId, row.played, row.points]);
  const restoredOpeningCup = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(restoredOpeningCup.domesticCup, career.domesticCup, "the draw, stage and byes survive a save/load round trip");
  assert.deepEqual(restoredOpeningCup.domesticCupFixtures, career.domesticCupFixtures, "unplayed ties and dates survive a save/load round trip");

  for (let round = 1; round <= cup.totalRounds; round += 1) {
    const before = career.domesticCupFixtures!.filter((fixture) => fixture.competitionRound === round);
    assert.ok(before.length > 0, `cup round ${round} has ties`);
    career = playMatchday(career, 820_000 + round, undefined, undefined, { competition: "national-cup", competitionRound: round });
    assert.ok(career.domesticCupFixtures!.filter((fixture) => fixture.competitionRound === round).every((fixture) => fixture.played), `cup round ${round} records every result`);
    const managedTie = career.domesticCupFixtures!.find((fixture) => fixture.competitionRound === round && [fixture.homeClubId, fixture.awayClubId].includes(career.clubId) && fixture.played);
    if (managedTie) {
      const participantId = (managedTie.homeClubId === career.clubId ? managedTie.homePlayerIds : managedTie.awayPlayerIds)?.[0];
      assert.ok(participantId && getDomesticCupPlayerHistory(career, participantId).some((record) => record.season === career.season), "an active cup participant's player dossier displays their season record");
    }
    assert.equal(career.round, startingLeagueRound, "cup games do not consume a league week");
    assert.deepEqual(getTable(career).map((row) => [row.clubId, row.played, row.points]), startingTable, "cup results never leak into the league table");
  }

  assert.equal(career.domesticCup!.complete, true);
  assert.ok(career.domesticCup!.winnerClubId);
  assert.ok(career.domesticCup!.runnerUpClubId);
  assert.equal(career.domesticCupHistory?.[0].winnerClubId, career.domesticCup!.winnerClubId);
  assert.equal(career.domesticCupHistory?.[0].matches?.length, career.domesticCupFixtures!.length, "the permanent archive retains every tie, not only the final");
  assert.ok(career.domesticCupHistory?.[0].matches?.every((fixture) => fixture.played), "every historical cup tie has a saved result");
  const cupRecord = career.domesticCupHistory![0];
  const cupFixtures = cupRecord.matches!;
  const cupPlayerStats = cupRecord.playerStats ?? [];
  assert.ok(cupPlayerStats.length > 0, "a completed playable cup saves player statistics");
  assert.equal(cupPlayerStats.reduce((sum, player) => sum + player.appearances, 0), cupFixtures.reduce((sum, fixture) => sum + (fixture.homePlayerIds?.length ?? 0) + (fixture.awayPlayerIds?.length ?? 0), 0), "cup player appearances reconcile with the participants in every tie");
  assert.equal(cupPlayerStats.reduce((sum, player) => sum + player.goals, 0), cupFixtures.flatMap((fixture) => fixture.events ?? []).filter((event) => event.type === "goal" && event.playerId).length, "cup player goals reconcile with the saved match events");
  assert.equal(cupPlayerStats.reduce((sum, player) => sum + player.assists, 0), cupFixtures.flatMap((fixture) => fixture.events ?? []).filter((event) => event.type === "goal" && event.assistPlayerId).length, "cup player assists reconcile with the saved match events");
  assert.ok(cupPlayerStats.every((player) => player.performanceScore >= 35 && player.performanceScore <= 99), "cup performance ratings remain within the displayed rating scale");
  assert.ok(cupRecord.awards?.some((award) => award.award === "National Cup Golden Boot"), "the active cup awards its top scorer");
  assert.ok(cupRecord.awards?.some((award) => award.award === "National Cup Player of the Tournament"), "the active cup awards its best multi-match performer");
  assert.ok(cupRecord.awards?.some((award) => award.award === "National Cup Goalkeeper of the Tournament"), "the active cup awards its goalkeeper");
  const activeCupAward = cupRecord.awards![0];
  assert.ok(career.awardHistory?.some((award) => award.id === activeCupAward.id), "cup awards enter the career honours ledger immediately");
  assert.ok(getClubArchive(career, activeCupAward.clubId).honours.some((award) => award.id === activeCupAward.id), "a cup winner's club archive exposes the individual award");
  const final = career.domesticCup!.final!;
  assert.equal(getCareerFixture(career, career.domesticCupFixtures!.find((fixture) => fixture.competitionRound === cup.totalRounds)!.id)?.homeGoals, final.homeGoals);
  assert.ok(career.news.some((item) => item.headline.includes("lift the")), "the winner receives a trophy news item");
  const completedCupSave = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.equal(completedCupSave.domesticCupHistory?.[0].winnerClubId, career.domesticCup!.winnerClubId, "the completed winner survives a save/load round trip");
  assert.deepEqual(completedCupSave.domesticCupHistory?.[0].playerStats, cupRecord.playerStats, "cup player statistics survive a save/load round trip");
  assert.deepEqual(completedCupSave.domesticCupHistory?.[0].awards, cupRecord.awards, "cup awards survive a save/load round trip");
  const archivedFinal = career.domesticCup!.matches!.find((fixture) => fixture.homeClubId === final.homeClubId && fixture.awayClubId === final.awayClubId && fixture.date === final.date)!;
  assert.equal(getCareerFixture(completedCupSave, archivedFinal.id)?.homeGoals, final.homeGoals, "historical cup finals remain openable after save/load");

  for (const fixture of career.fixtures) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.round = getSeasonWeekCount(career) + 1;
  const nextSeason = beginNextSeason(career);
  assert.equal(nextSeason.domesticCup?.season, career.season + 1, "a fresh national cup is generated at season rollover");
  assert.equal(nextSeason.domesticCupHistory?.[0].winnerClubId, career.domesticCup!.winnerClubId, "the previous cup winner remains in permanent history");
  assert.deepEqual(nextSeason.domesticCupHistory?.[0].playerStats, cupRecord.playerStats, "cup player records remain permanent at season rollover");
  assert.deepEqual(nextSeason.domesticCupHistory?.[0].awards, cupRecord.awards, "cup awards remain permanent at season rollover");
  assert.ok(nextSeason.matchArchive?.some((fixture) => fixture.competition === "national-cup" && [fixture.homeClubId, fixture.awayClubId].includes(career.clubId)), "the managed club's cup ties enter its permanent match archive");
});

test("the calendar pauses for a national cup tie between league matchdays", () => {
  let career = createCareer("Midweek Cup Manager", "ASH118");
  career.continentalFixtures = (career.continentalFixtures ?? []).map((fixture) => ({ ...fixture, played: true, homeGoals: 0, awayGoals: 0 }));
  const userTie = career.domesticCupFixtures!.find((fixture) => [fixture.homeClubId, fixture.awayClubId].includes(career.clubId))!;
  assert.ok(userTie, "this lower-ranked entrant receives a first-round tie");
  for (const fixture of career.fixtures) {
    if (fixture.round >= userTie.round) continue;
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.round = userTie.round;
  career.calendarDate = addCalendarDays(userTie.date, -1);
  career.internationalFixtures = career.internationalFixtures!.map((fixture) => ({ ...fixture, played: true }));
  const progression = advanceCareerCalendarDay(career);
  assert.equal(progression.event, "matchday");
  assert.equal(progression.advancedDays, 1);
  assert.equal(progression.career.calendarDate, userTie.date);
  assert.equal(progression.career.round, career.round, "reaching a cup date does not advance the league round");
  assert.equal(getCareerFixture(progression.career, userTie.id)?.played, false, "the user receives the tie before it is simulated");
});

test("the calendar pauses on the managed club's continental knockout date", () => {
  let career = createCareer("Continental Calendar Manager", "WPR");
  const europeanCup = career.continentalCompetitions!.find((competition) => competition.continent === "Europe")!;
  const managedEntrant = europeanCup.entrants.find((entrant) => career.clubs.some((club) => club.id === entrant.clubId));
  assert.ok(managedEntrant, "the active English pyramid contributes a club to the European field");
  career.clubId = managedEntrant.clubId;
  // The calendar correctly stops for unresolved contract decisions. Resolve
  // the managed club's opening reviews before setting up this matchday case.
  for (const player of career.players.filter((item) => item.clubId === career.clubId && item.age >= 16 && item.contractYears <= 1)) {
    career = resolveContractReview(career, player.id);
  }
  const userTie = career.continentalFixtures!.find((fixture) => [fixture.homeClubId, fixture.awayClubId].includes(career.clubId))!;
  assert.ok(userTie, "the qualified managed club receives a continental tie");
  career.continentalFixtures = (career.continentalFixtures ?? []).map((fixture) => fixture.date < userTie.date
    ? { ...fixture, played: true, homeGoals: 0, awayGoals: 0 }
    : fixture);
  career.domesticCupFixtures = (career.domesticCupFixtures ?? []).map((fixture) => ({ ...fixture, played: true, homeGoals: 0, awayGoals: 0 }));
  career.internationalFixtures = (career.internationalFixtures ?? []).map((fixture) => ({ ...fixture, played: true }));
  const nextLeagueFixture = career.fixtures.filter((fixture) => fixture.date > userTie.date && (fixture.homeClubId === career.clubId || fixture.awayClubId === career.clubId)).sort((first, second) => first.date.localeCompare(second.date))[0]!;
  career.round = nextLeagueFixture.round;
  for (const fixture of career.fixtures) {
    if (fixture.round >= career.round) continue;
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.calendarDate = addCalendarDays(userTie.date, -1);
  career = respondToPressConference(career, userTie.id, "Keep expectations measured");
  assert.equal(career.pressConferenceResponses?.[userTie.id], "Keep expectations measured",
    "the manager can answer a mandatory briefing for a continental fixture");
  const progression = advanceCareerCalendarDay(career);
  assert.equal(progression.event, "matchday");
  assert.equal(progression.advancedDays, 1);
  assert.equal(progression.career.calendarDate, userTie.date);
  assert.equal(progression.career.round, career.round, "reaching a continental tie does not advance the league round");
  assert.equal(getCareerFixture(progression.career, userTie.id)?.played, false, "the user gets the continental tie for team selection before simulation");
});

test("continental competitions generate, progress to champions and roll into the next season", () => {
  let career = createCareer("Continental Manager", "ASH118");
  const allCupCompetitions = career.continentalCompetitions ?? [];
  const competitions = allCupCompetitions.filter((competition) => !competition.scope || competition.scope === "continental");
  const competitionNames = new Set(competitions.map((competition) => competition.name));
  const managedClubQualified = competitions.some((competition) => competition.entrants.some((entrant) => entrant.clubId === career.clubId));
  assert.equal(competitions.length, new Set(WORLD_COUNTRIES.map((country) => country.continent)).size + 2, "Europe runs the Champions, Europa and Conference equivalents alongside one cup for each other confederation");
  assert.deepEqual(new Set(competitions.filter((competition) => competition.continent === "Europe").map((competition) => competition.name)), new Set(["The Club Champions Cup", "The Club Continental Shield", "The Club Conference Cup"]), "European competitions have distinct original names for all three tiers");
  assert.ok([...competitionNames].every((name) => name.startsWith("The Club ")), "competition names use the game's branding");
  assert.equal(allCupCompetitions.length, competitions.length + 3, "England also receives its senior League Cup, lower-league Trophy and Champions Shield");
  assert.equal(allCupCompetitions.find((competition) => competition.scope === "champions-shield")?.entrants.length, 2, "the opening Shield has two qualified clubs");
  const englishLeagueCup = allCupCompetitions.find((competition) => competition.scope === "league-cup");
  const lowerLeagueCup = allCupCompetitions.find((competition) => competition.scope === "lower-league-cup");
  assert.equal(englishLeagueCup?.name, "The Club League Cup");
  assert.equal(lowerLeagueCup?.name, "The Club Counties Shield");
  assert.ok(englishLeagueCup?.entrants.every((entrant) => leagueDefinition(entrant.leagueId).tier <= 2), "the senior League Cup draws from the top two divisions");
  assert.deepEqual(new Set(lowerLeagueCup?.entrants.map((entrant) => leagueDefinition(entrant.leagueId).tier)), new Set([3, 4, 5, 6]), "the opening lower-league Trophy field includes the available professional and non-league tiers");
  const progressedLeagueCup = playMatchday(career, 922_001, undefined, undefined, { competition: "continental-cup", competitionRound: 1, competitionName: englishLeagueCup!.name });
  assert.ok(progressedLeagueCup.continentalFixtures?.filter((fixture) => fixture.competitionName === englishLeagueCup!.name && fixture.competitionRound === 1).every((fixture) => fixture.played), "the senior League Cup resolves its own fixtures");
  assert.equal(progressedLeagueCup.continentalCompetitions?.find((competition) => competition.name === englishLeagueCup!.name)?.round, 2, "the senior League Cup advances independently");
  const progressedLowerCup = playMatchday(career, 922_002, undefined, undefined, { competition: "continental-cup", competitionRound: 1, competitionName: lowerLeagueCup!.name });
  assert.ok(progressedLowerCup.continentalFixtures?.filter((fixture) => fixture.competitionName === lowerLeagueCup!.name && fixture.competitionRound === 1).every((fixture) => fixture.played), "the lower-league Trophy resolves independently of continental fixtures");
  assert.ok(competitions.every((competition) => competition.entrants.length === 32), "each competition begins with a 32-club field");
  assert.equal(new Set(competitions.flatMap((competition) => competition.entrants.map((entrant) => entrant.clubId))).size, 32 * competitions.length, "clubs are not duplicated across confederations");
  assert.ok(competitions.every((competition) => competition.entrants.every((entrant) => entrant.qualificationSlot >= 1 && entrant.qualificationSlot <= 4 && ["League champion", "League position", "Club coefficient"].includes(entrant.qualificationRoute)), "each saved entrant has a bounded national slot and an explainable qualification route"));
  assert.ok(competitions.every((competition) => {
    const eligibleCountries = WORLD_COUNTRIES.filter((country) => country.continent === competition.continent).length;
    const representedCountries = new Set(competition.entrants.map((entrant) => entrant.country));
    const placesByCountry = new Map<string, number>();
    competition.entrants.forEach((entrant) => placesByCountry.set(entrant.country, (placesByCountry.get(entrant.country) ?? 0) + 1));
    return representedCountries.size === Math.min(32, eligibleCountries) && [...placesByCountry.values()].every((places) => places <= 4);
  }, "32 places are shared across confederations with geographic representation and a four-club country limit"));
  assert.ok((career.continentalFixtures ?? []).every((fixture) => fixture.competition === "continental-cup" && fixture.competitionRound === 1), "round-one fixtures use the continental match engine");
  assert.ok((career.continentalFixtures ?? []).some((fixture) => fixture.competitionName === englishLeagueCup?.name) && (career.continentalFixtures ?? []).some((fixture) => fixture.competitionName === lowerLeagueCup?.name), "both domestic cups enter the shared match calendar");
  const restoredOpeningSave = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(restoredOpeningSave.continentalCompetitions, career.continentalCompetitions, "qualification fields survive save/load");
  assert.deepEqual(restoredOpeningSave.continentalFixtures, career.continentalFixtures, "continental ties and dates survive save/load");
  const legacyQualificationSave = structuredClone(career);
  legacyQualificationSave.schemaVersion = 46;
  legacyQualificationSave.continentalCompetitions = legacyQualificationSave.continentalCompetitions!.map((record) => ({
    ...record,
    entrants: record.entrants.map((entrant) => {
      const legacyEntrant = { ...entrant } as Partial<typeof entrant>;
      delete legacyEntrant.qualificationRoute;
      delete legacyEntrant.qualificationSlot;
      return legacyEntrant as typeof entrant;
    }),
  }));
  const migratedQualificationSave = normalizeCareer(legacyQualificationSave);
  assert.ok(migratedQualificationSave.continentalCompetitions?.every((record) => record.entrants.every((entrant) => entrant.qualificationSlot > 0 && entrant.qualificationRoute)), "older live draws receive readable qualification route and slot details");
  const legacySave = structuredClone(career);
  legacySave.schemaVersion = 46;
  delete legacySave.continentalCompetitions;
  delete legacySave.continentalFixtures;
  delete legacySave.continentalHistory;
  const upgradedLegacySave = normalizeCareer(legacySave);
  assert.equal(upgradedLegacySave.schemaVersion, 56, "legacy careers are upgraded to the current saved schema version");
  assert.equal(upgradedLegacySave.continentalCompetitions?.length, allCupCompetitions.filter(competition => competition.scope !== "champions-shield").length, "an early legacy save receives continental and English cups without inventing a previous Shield qualification");
  assert.ok(upgradedLegacySave.continentalFixtures?.every((fixture) => !fixture.played), "the legacy migration keeps only future competition ties");

  const legacyCompetitionLabels = structuredClone(career);
  const legacyCompetitionNames: Record<string, string> = {
    "European Champions Cup": "The Club Champions Cup",
    "European League Trophy": "The Club Europa Trophy",
    "European Conference Trophy": "The Club Conference Trophy",
    "English League Cup": "The Club League Cup",
    "National League Trophy": "The Club Trophy",
  };
  legacyCompetitionLabels.continentalCompetitions = legacyCompetitionLabels.continentalCompetitions?.map((competition) => ({
    ...competition,
    name: legacyCompetitionNames[competition.name] ?? competition.name,
  }));
  legacyCompetitionLabels.continentalFixtures = legacyCompetitionLabels.continentalFixtures?.map((fixture) => ({
    ...fixture,
    competitionName: legacyCompetitionNames[fixture.competitionName ?? ""] ?? fixture.competitionName,
  }));
  const migratedCompetitionLabels = normalizeCareer(legacyCompetitionLabels);
  assert.deepEqual(migratedCompetitionLabels.continentalCompetitions?.map((competition) => competition.name), career.continentalCompetitions?.map((competition) => competition.name), "saved competition records migrate to current titles without duplicating prefixes");
  assert.deepEqual(migratedCompetitionLabels.continentalFixtures?.map((fixture) => fixture.competitionName), career.continentalFixtures?.map((fixture) => fixture.competitionName), "saved fixture records use the same readable competition identity");

  const leagueRound = career.round;
  const initialLeagueTable = getTable(career).map((row) => [row.clubId, row.played, row.points]);
  for (let round = 1; round <= 5; round += 1) {
    const roundFixtures = (career.continentalFixtures ?? []).filter((fixture) => competitionNames.has(fixture.competitionName ?? "") && fixture.competitionRound === round && !fixture.played);
    assert.equal(roundFixtures.length, competitions.length * (16 / 2 ** (round - 1)), `continental stage ${round} contains every continental tie`);
    career = playMatchday(career, 930_000 + round, undefined, undefined, { competition: "continental-cup", competitionRound: round });
    assert.ok((career.continentalFixtures ?? []).filter((fixture) => competitionNames.has(fixture.competitionName ?? "") && fixture.competitionRound === round).every((fixture) => fixture.played), `continental stage ${round} stores every result`);
    if (round === 1) {
      const foreignFixture = career.continentalFixtures!.find((fixture) => fixture.homePlayerIds?.length && fixture.awayPlayerIds?.length)!;
      assert.ok(foreignFixture.homePlayerIds!.length >= 11 && foreignFixture.awayPlayerIds!.length >= 11, "global tie reports include both real starting squads");
      const samplePlayer = career.players.find((player) => player.id === foreignFixture.homePlayerIds![0])!;
      assert.equal(samplePlayer.clubId, foreignFixture.homeClubId, "outside-career players keep their club identity in the save");
      const restoredRound = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
      assert.equal(restoredRound.players.find((player) => player.id === samplePlayer.id)?.clubId, samplePlayer.clubId, "global squad players survive normalization and reload");
      assert.equal(getCareerFixture(restoredRound, foreignFixture.id)?.homeGoals, foreignFixture.homeGoals, "played continental reports survive normalization and reload");
      career = restoredRound;
    }
    assert.equal(career.round, leagueRound, "continental football does not consume a domestic matchweek");
    assert.deepEqual(getTable(career).map((row) => [row.clubId, row.played, row.points]), initialLeagueTable, "continental results never enter domestic standings");
  }

  assert.equal(career.continentalCompetitions?.filter((competition) => competition.complete && (!competition.scope || competition.scope === "continental")).length, competitions.length, "the confederation competitions crown a winner");
  const continentalHistory = (career.continentalHistory ?? []).filter(competition => !competition.scope || competition.scope === "continental");
  assert.equal(continentalHistory.length, competitions.length, "every continental final enters the permanent archive");
  for (const record of continentalHistory) {
    assert.ok(record.winnerClubId && record.runnerUpClubId && record.final, "the final record identifies both clubs and the score");
    assert.equal(record.matches?.length, 31, "all five knockout rounds remain in the competition record");
    assert.ok(record.matches?.every((fixture) => fixture.played), "all archived ties have final scores");
    const archivedFinal = record.matches!.find((fixture) => fixture.competitionRound === 5)!;
    assert.equal(getCareerFixture(career, archivedFinal.id)?.homeGoals, archivedFinal.homeGoals, "historical continental finals remain openable");
    const matches = record.matches!;
    const playerStats = record.playerStats ?? [];
    assert.ok(playerStats.length > 0, "completed competitions preserve an individual player ledger");
    const participantCount = matches.reduce((total, fixture) => {
      const events = (fixture.events ?? []).filter((event) => event.clubId && (event.playerId || event.assistPlayerId));
      const participantsFor = (clubId: string, starting: string[] | undefined) => new Set([
        ...(starting ?? []),
        ...events.filter((event) => event.clubId === clubId).flatMap((event) => [event.playerId, event.assistPlayerId]).filter((id): id is string => Boolean(id)),
      ]);
      return total + participantsFor(fixture.homeClubId, fixture.homePlayerIds).size + participantsFor(fixture.awayClubId, fixture.awayPlayerIds).size;
    }, 0);
    assert.equal(playerStats.reduce((total, player) => total + player.appearances, 0), participantCount, "continental appearances reconcile with the saved lineups and on-pitch event participants");
    assert.equal(playerStats.reduce((total, player) => total + player.goals, 0), matches.flatMap((fixture) => fixture.events ?? []).filter((event) => event.type === "goal" && event.playerId).length, "continental goals reconcile with each archived match event");
    assert.equal(playerStats.reduce((total, player) => total + player.assists, 0), matches.flatMap((fixture) => fixture.events ?? []).filter((event) => event.type === "goal" && event.assistPlayerId).length, "continental assists reconcile with each archived match event");
    assert.ok(record.awards?.some((award) => award.award === "Continental Cup Golden Boot"), "each competition records its leading scorer");
    assert.ok(record.awards?.some((award) => award.award === "Continental Cup Player of the Tournament"), "each competition records its leading performer");
    assert.ok(record.awards?.some((award) => award.award === "Continental Cup Goalkeeper of the Tournament"), "each competition records its leading goalkeeper");
    const award = record.awards![0];
    assert.ok(career.awardHistory?.some((entry) => entry.id === award.id), "continental awards enter the career honours ledger");
    assert.ok(getClubArchive(career, award.clubId).honours.some((entry) => entry.id === award.id), "continental awards appear in the recipient club archive");
    const playerHistory = getContinentalCupPlayerHistory(career, playerStats[0].playerId);
    assert.ok(playerHistory.some((entry) => entry.competition === record.name && entry.season === record.season), "the dossier history resolves the archived competition stat line");
    assert.ok(getClubArchive(career, record.winnerClubId).cupHonours.some((honour) => honour.scope === "Continental" && honour.competition === record.name && honour.season === record.season && honour.result === "Winner"), "a new continental title appears in the club honours ledger");
  }

  const completedContinentalSave = normalizeCareer(JSON.parse(JSON.stringify(career)) as typeof career);
  assert.deepEqual(completedContinentalSave.continentalHistory?.map((record) => [record.playerStats, record.awards]), career.continentalHistory?.map((record) => [record.playerStats, record.awards]), "continental player records and awards survive save/load");
  const legacyCompletedSave = structuredClone(career);
  legacyCompletedSave.schemaVersion = 46;
  legacyCompletedSave.continentalHistory = legacyCompletedSave.continentalHistory!.map((record) => {
    const legacyRecord = { ...record };
    delete legacyRecord.playerStats;
    delete legacyRecord.awards;
    return legacyRecord;
  });
  legacyCompletedSave.continentalCompetitions = legacyCompletedSave.continentalCompetitions!.map((record) => {
    const legacyRecord = { ...record };
    delete legacyRecord.playerStats;
    delete legacyRecord.awards;
    return legacyRecord;
  });
  legacyCompletedSave.awardHistory = legacyCompletedSave.awardHistory!.filter((award) => !award.award.startsWith("Continental Cup "));
  const migratedCompletedSave = normalizeCareer(legacyCompletedSave);
  assert.equal(migratedCompletedSave.schemaVersion, 56, "finished tournament histories upgrade to the current player-record schema");
  assert.ok(migratedCompletedSave.continentalHistory?.filter(record => !record.scope || record.scope === "continental").every((record) => record.playerStats?.length && record.awards?.length), "legacy completed continental cups calculate their player tables and awards from archived fixtures");
  assert.ok(migratedCompletedSave.awardHistory?.some((award) => award.award === "Continental Cup Golden Boot"), "legacy cup awards migrate into the career honours ledger");

  for (const fixture of career.fixtures) {
    fixture.played = true;
    fixture.homeGoals = 0;
    fixture.awayGoals = 0;
  }
  career.round = getSeasonWeekCount(career) + 1;
  const nextSeason = beginNextSeason(career);
  assert.equal(nextSeason.continentalCompetitions?.length, allCupCompetitions.length, "a fresh set of continental and domestic competitions is created after rollover");
  assert.ok(nextSeason.continentalCompetitions?.every((competition) => competition.season === career.season + 1 && !competition.complete), "next season's qualification fields start in round one");
  assert.ok(nextSeason.continentalFixtures?.every((fixture) => fixture.season === career.season + 1 && fixture.competitionRound === 1), "the next season receives new continental fixtures");
  assert.equal(nextSeason.continentalHistory?.filter(competition => !competition.scope || competition.scope === "continental").length, competitions.length, "previous continental champions stay in the record book");
  assert.equal(nextSeason.matchArchive?.some((fixture) => fixture.competition === "continental-cup" && [fixture.homeClubId, fixture.awayClubId].includes(career.clubId)), managedClubQualified, "the managed club's continental ties enter its permanent match archive when qualified");
});

test("deadline desk advances deterministically, saves deal outcomes and uses finer closing-time steps", () => {
  const opening = createCareer("Deadline desk QA", "WPR");
  assert.deepEqual(getNextTransferDeadline(opening), { date: "2026-09-01", window: "Summer", country: "England", confirmed: true });

  const deadline = advanceCareerDays(opening, 62);
  assert.equal(deadline.calendarDate, "2026-09-01", "the regular calendar arrives at the league deadline date");
  assert.equal(getNextTransferDeadline(deadline).date, deadline.calendarDate, "the active deadline is shown on its local calendar date");

  const opened = advanceTransferDeadline(deadline, 60);
  assert.equal(opened.deadlineDay?.minute, 10 * 60, "the desk opens at 09:00 and an hour advance reaches 10:00");
  const closed = advanceTransferDeadline(deadline, 14 * 60);
  assert.equal(closed.deadlineDay?.minute, 23 * 60, "skipping resolves each hour and quarter-hour interval through 23:00");
  assert.equal(closed.deadlineDay?.closed, true, "the registration desk closes exactly at 23:00");
  assert.ok(closed.deadlineDay?.events.some((event) => event.id === "deadline-close:2026-09-01"), "the close is preserved as a final activity entry");
  for (const event of closed.deadlineDay?.events ?? []) {
    if (!event.id.startsWith("deadline-rumour:")) continue;
    assert.ok(event.status === "Rumour" && event.headline.startsWith("New interest reported") && event.body.includes("late enquiry")
      || event.status === "Failed" && event.headline.startsWith("Talks stall") && event.body.includes("do not align"),
      "deadline reports use the same outcome in their status, headline and body");
  }
  assert.equal(advanceTransferDeadline(closed, 60), closed, "closed deadlines cannot be processed or charged twice");
  assert.equal(getNextTransferDeadline(closed).date, "2027-02-01", "the next local registration deadline follows the completed summer window");

  const replay = advanceTransferDeadline(structuredClone(deadline), 14 * 60);
  assert.deepEqual(replay.deadlineDay, closed.deadlineDay, "delegated/skip processing produces the same stable activity feed on replay");
  assert.deepEqual(replay.transferHistory, closed.transferHistory, "AI deal records are idempotent across save/reload replay");
  assert.equal(new Set((closed.transferHistory ?? []).map((record) => record.id)).size, closed.transferHistory?.length, "deadline activity never duplicates a deal ledger identity");

  const reloaded = JSON.parse(JSON.stringify(closed)) as typeof closed;
  assert.deepEqual(reloaded.deadlineDay, closed.deadlineDay, "deal desk state survives the career save format");
});
