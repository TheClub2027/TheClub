import { expectedGoalsPer90, HOME_MATCH_ADVANTAGE, sampleMatchPoisson } from "./match-scoring";
import { getBackgroundRosterMarket, selectBackgroundLineup, backgroundFixtureKey, getBackgroundLeagueLineup, getBackgroundSubstitutions, backgroundPlayersAtMinute, backgroundGoalMinutes } from "./background-roster-market";
import type { LeagueDefinition, LeagueId } from "./league-pyramid";
import { ENGLISH_CLUB_SEEDS, ENGLISH_LEAGUES } from "./league-pyramid";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, type WorldContinent } from "./world-leagues";
import { deriveLeagueSeasonRecordBook, type LeagueSeasonRecordBook } from "./league-records";
import { getWorldPlayerName } from "./player-names";

export type HistoricalClubSeed = {
  id: string;
  name: string;
  leagueId: LeagueId;
  country: string;
  region: string;
  reputation: number;
  stadiumCapacity?: number;
};

export type PreCareerHistorySeed = {
  version: 1;
  teams: HistoricalClubSeed[];
};

export type HistoricalPlayoffResult = {
  stage: "Quarter-final" | "Semi-final" | "Final";
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  winnerClubId: string;
};

export type HistoricalPlayerPosition = "GK" | "DEF" | "MID" | "FWD";

export type HistoricalPlayerSeasonStat = {
  id: string;
  name: string;
  clubId: string;
  clubName: string;
  country: string;
  position: HistoricalPlayerPosition;
  shirtNumber: number;
  age: number;
  ability?: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  performanceScore: number;
  careerSeasons: number;
  careerAppearances: number;
  careerGoals: number;
  careerAssists: number;
  careerCleanSheets: number;
};

/** Match index, side (0 home / 1 away), scorer shirt, assisting shirt (0 if unassisted). */
export type HistoricalPlayerMatchStat = [number, 0 | 1, number, number];

export type HistoricalPlayerAward = {
  id: string;
  award: "Golden Boot" | "Player of the Season" | "Young Player of the Season" | "Goalkeeper of the Season";
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  shirtNumber: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  performanceScore: number;
};

export type HistoricalManagerAward = {
  id: string;
  season: number;
  award: "Manager of the Season";
  managerId: string;
  managerName: string;
  clubId: string;
  clubName: string;
  leagueId: LeagueId;
  leagueName: string;
  position: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  performanceScore: number;
};

export type HistoricalTeamOfSeasonPlayer = {
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  position: HistoricalPlayerPosition;
  shirtNumber?: number;
  age: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  performanceScore: number;
  teamOrder: number;
};

export type TeamOfSeasonCandidate = Omit<HistoricalTeamOfSeasonPlayer, "teamOrder">;

const TEAM_OF_SEASON_SHAPE: readonly { position: HistoricalPlayerPosition; count: number }[] = [
  { position: "GK", count: 1 },
  { position: "DEF", count: 4 },
  { position: "MID", count: 3 },
  { position: "FWD", count: 3 },
];

export function selectTeamOfSeason(players: TeamOfSeasonCandidate[], minimumAppearances: number): HistoricalTeamOfSeasonPlayer[] {
  const compare = (first: TeamOfSeasonCandidate, second: TeamOfSeasonCandidate) =>
    second.performanceScore - first.performanceScore
      || second.goals - first.goals
      || second.assists - first.assists
      || first.playerName.localeCompare(second.playerName)
      || first.playerId.localeCompare(second.playerId);
  const eligible = players.filter((player) => player.appearances >= minimumAppearances);
  const usedPlayers = new Set<string>();
  const selected: HistoricalTeamOfSeasonPlayer[] = [];
  for (const { position, count } of TEAM_OF_SEASON_SHAPE) {
    const positionalCandidates = eligible.filter((player) => player.position === position && !usedPlayers.has(player.playerId)).sort(compare);
    if (positionalCandidates.length < count) return [];
    for (const player of positionalCandidates.slice(0, count)) {
      usedPlayers.add(player.playerId);
      selected.push({ ...player, teamOrder: selected.length + 1 });
    }
  }
  return selected;
}

export type HistoricalCupTie = {
  round: number;
  roundName: string;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  winnerClubId: string;
  homePenalties?: number;
  awayPenalties?: number;
};

export type HistoricalCupSeason = {
  season: number;
  country: string;
  competition: string;
  entrants: { clubId: string; clubName: string; leagueId: LeagueId }[];
  matches: HistoricalCupTie[];
  playerStats: HistoricalCupPlayerStat[];
  awards: HistoricalCupAward[];
  winnerClubId: string;
  winnerClubName: string;
  runnerUpClubId: string;
  runnerUpClubName: string;
  final: HistoricalCupTie;
};

export type HistoricalCupPlayerStat = {
  season: number;
  yearLabel: string;
  competition: string;
  country: string;
  playerId: string;
  playerName: string;
  clubId: string;
  clubName: string;
  leagueId: LeagueId;
  leagueName: string;
  position: HistoricalPlayerPosition;
  shirtNumber: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  performanceScore: number;
};

export type HistoricalCupAward = HistoricalCupPlayerStat & {
  id: string;
  award: "National Cup Golden Boot" | "National Cup Player of the Tournament" | "National Cup Goalkeeper of the Tournament" | "Continental Cup Golden Boot" | "Continental Cup Player of the Tournament" | "Continental Cup Goalkeeper of the Tournament";
};

export type HistoricalContinentalSeason = {
  season: number;
  continent: WorldContinent;
  competition: string;
  format: "32-club knockout";
  entrants: { clubId: string; clubName: string; country: string; leagueId: LeagueId; entryRoute: "National champion" | "Continental ranking" }[];
  matches: HistoricalCupTie[];
  winnerClubId: string;
  winnerClubName: string;
  runnerUpClubId: string;
  runnerUpClubName: string;
  final: HistoricalCupTie;
  playerStats?: HistoricalCupPlayerStat[];
  awards?: HistoricalCupAward[];
};

export type PreCareerPlayerSeason = HistoricalPlayerSeasonStat & {
  season: number;
  yearLabel: string;
  leagueId: LeagueId;
  leagueName: string;
  careerHistory: HistoricalPlayerCareerSeason[];
  cupHistory: HistoricalCupPlayerStat[];
};

export type HistoricalPlayerCareerSeason = {
  season: number;
  yearLabel: string;
  clubId: string;
  clubName: string;
  country: string;
  leagueId: LeagueId;
  leagueName: string;
  age: number;
  appearances: number;
  goals: number;
  assists: number;
  cleanSheets: number;
};

export type PreCareerLeagueArchive = {
  season: number;
  leagueId: LeagueId;
  leagueName: string;
  country: string;
  preCareer: true;
  table: {
    season: number;
    club: string;
    clubId: string;
    leagueId: LeagueId;
    leagueName: string;
    position: number;
    points: number;
    wins: number;
    draws: number;
    losses: number;
    played: number;
    goalsFor: number;
    goalsAgainst: number;
    promoted: boolean;
    relegated: boolean;
  }[];
  results: [number, number, number, number, number, number?][];
  playerStats: HistoricalPlayerSeasonStat[];
  playerMatchStats: HistoricalPlayerMatchStat[];
  playerAwards: HistoricalPlayerAward[];
  managerAward?: HistoricalManagerAward;
  teamOfSeason: HistoricalTeamOfSeasonPlayer[];
  records: LeagueSeasonRecordBook;
  promotedClubIds: string[];
  relegatedClubIds: string[];
  relegationRoutes: { clubId: string; leagueId: LeagueId }[];
  playoffWinnerClubId?: string;
  playoffResults?: HistoricalPlayoffResult[];
};

export type HistoricalClubImpact = {
  clubId: string;
  reputationChange: number;
  seasons: number;
  titles: number;
  cupTitles: number;
  continentalTitles: number;
  promotions: number;
  relegations: number;
  averageFinish: number;
  historicRivals: string[];
};

export const HISTORICAL_REGIONAL_LEAGUES: LeagueDefinition[] = [
  { id: "historic-regional-north", name: "Regional Premier · North", country: "England", tier: 7, clubs: 24, rounds: 46, region: "North", promotionPlaces: 4, relegationPlaces: 0, automaticPromotion: 4, playoffPlaces: 0, playoffLabel: "Top four promoted" },
  { id: "historic-regional-south", name: "Regional Premier · South", country: "England", tier: 7, clubs: 24, rounds: 46, region: "South", promotionPlaces: 4, relegationPlaces: 0, automaticPromotion: 4, playoffPlaces: 0, playoffLabel: "Top four promoted" },
];

const REGIONAL_CITIES: Record<string, string[]> = {
  "historic-regional-north": ["Ainsworth", "Bramley", "Crosby", "Denton", "Elland", "Farnworth", "Glossop", "Heaton", "Ilkley", "Jarrow", "Kendal", "Liversedge", "Matlock", "Neston", "Ossett", "Pudsey", "Rothwell", "Slaithwaite", "Tadcaster", "Ulverston", "Wetherby", "Yeadon", "Bacup", "Keswick"],
  "historic-regional-south": ["Alton", "Bexhill", "Chesham", "Dorking", "Emsworth", "Faversham", "Godalming", "Haslemere", "Ickenham", "Lewes", "Midhurst", "Newhaven", "Oxted", "Petworth", "Romsey", "Seaford", "Thame", "Uckfield", "Ventnor", "Wimborne", "Yateley", "Arundel", "Marlow", "Wareham"],
};
const REGIONAL_SUFFIXES = ["Athletic", "Town", "Rovers", "United", "City", "Albion", "Borough", "Wanderers", "County", "Harbour", "Rangers", "Vale", "Railway", "Phoenix", "Sporting", "Stadium", "Victoria", "Excelsior", "Olympic", "Dynamo", "Mariners", "Works", "Thistle", "Comets"];
const HISTORIC_ROSTER_POSITIONS: HistoricalPlayerPosition[] = ["GK", "DEF", "DEF", "DEF", "DEF", "MID", "MID", "MID", "MID", "FWD", "FWD", "GK", "DEF", "MID", "FWD", "DEF", "MID", "FWD"];
const HISTORICAL_ROSTER_SIZE = HISTORIC_ROSTER_POSITIONS.length;
const HISTORICAL_CLUB_IDS = [...new Set([
  ...ENGLISH_CLUB_SEEDS.map((club) => club.short),
  ...WORLD_CLUB_SEEDS.map((club) => club.short),
  ...Object.keys(REGIONAL_CITIES).flatMap((leagueId) => Array.from({ length: 24 }, (_, index) => `${leagueId}-${String(index + 1).padStart(2, "0")}`)),
])].sort((first, second) => first.localeCompare(second));
const HISTORICAL_CLUB_INDEX = new Map(HISTORICAL_CLUB_IDS.map((clubId, index) => [clubId, index]));
const HISTORICAL_PLAYER_NAME_INDEX_BASE = 1_000_000;
const HISTORICAL_CLUB_COUNTRY = new Map([
  ...ENGLISH_CLUB_SEEDS.map((club) => [club.short, "England"] as const),
  ...WORLD_CLUB_SEEDS.map((club) => [club.short, club.country] as const),
  ...Object.keys(REGIONAL_CITIES).flatMap((leagueId) => Array.from({ length: 24 }, (_, index) => [`${leagueId}-${String(index + 1).padStart(2, "0")}`, "England"] as const)),
]);

type HistoryFixture = { round: number; homeId: string; awayId: string; season: number; leagueId: LeagueId };
type HistoryMatch = HistoryFixture & { homeGoals: number; awayGoals: number };
type HistoryRow = { clubId: string; played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; points: number };
type MovementEdge = { upper: LeagueId; lower: LeagueId; places: number };

const historyCache = new Map<string, { archives: PreCareerLeagueArchive[]; cups: HistoricalCupSeason[]; continentals: HistoricalContinentalSeason[]; impacts: HistoricalClubImpact[] }>();

function hash(value: string) {
  let result = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16_777_619);
  }
  return result >>> 0;
}

function random(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let current = value;
    current = Math.imul(current ^ (current >>> 15), current | 1);
    current ^= current + Math.imul(current ^ (current >>> 7), current | 61);
    return ((current ^ (current >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function sortedIds(teams: Map<string, HistoricalClubSeed>, ids: Iterable<string>) {
  return [...new Set(ids)].filter((id) => teams.has(id)).sort((first, second) => first.localeCompare(second));
}

function historicalPlayerNameIndex(season: number, clubId: string, shirtNumber: number) {
  const seasonIndex = Math.max(0, -season);
  const clubIndex = HISTORICAL_CLUB_INDEX.get(clubId) ?? (HISTORICAL_CLUB_IDS.length + hash(clubId));
  return HISTORICAL_PLAYER_NAME_INDEX_BASE + (seasonIndex * HISTORICAL_CLUB_IDS.length + clubIndex) * HISTORICAL_ROSTER_SIZE + shirtNumber - 1;
}

function baselineKey(seed: PreCareerHistorySeed) {
  return `${seed.version}|${seed.teams.map((team) => `${team.id}:${team.name}:${team.leagueId}:${team.reputation}:${team.region}:${team.stadiumCapacity ?? ""}`).sort().join("|")}`;
}

function historicalCapacity(team: HistoricalClubSeed, league: LeagueDefinition, season: number) {
  const tierCapacity = [28_000, 17_000, 11_000, 8_000, 5_800, 4_200, 3_200][Math.max(0, Math.min(6, league.tier - 1))];
  const currentCapacity = Math.max(1_200, Math.min(200_000, Math.round(team.stadiumCapacity ?? tierCapacity + team.reputation * 34)));
  const eraProgress = Math.max(0, Math.min(1, (season + 29) / 29));
  return Math.max(1_000, Math.round(currentCapacity * (0.64 + eraProgress * 0.36)));
}

function historicalMatchAttendance(league: LeagueDefinition, season: number, round: number, home: HistoricalClubSeed, away: HistoricalClubSeed) {
  const capacity = historicalCapacity(home, league, season);
  const regionalMatch = home.region === away.region ? 0.035 : 0;
  const lateSeason = round >= league.rounds - 3 ? 0.025 : 0;
  const opponentInterest = Math.max(-0.035, Math.min(0.07, (away.reputation - home.reputation) * 0.0012));
  const baseFill = 0.48 + Math.max(0, Math.min(100, home.reputation)) * 0.0032;
  const variation = 0.92 + (hash(`${league.id}:${season}:${round}:${home.id}:${away.id}:attendance`) % 17) / 100;
  return Math.max(0, Math.min(capacity, Math.round(capacity * Math.max(0.35, Math.min(0.97, baseFill + regionalMatch + lateSeason + opponentInterest)) * variation)));
}

function makeRegionalTeams(teams: Map<string, HistoricalClubSeed>, leagueId: LeagueId) {
  const cities = REGIONAL_CITIES[leagueId] ?? [];
  const country = "England";
  const region = leagueId.endsWith("north") ? "North" : "South";
  for (let index = 0; index < 24; index += 1) {
    const id = `${leagueId}-${String(index + 1).padStart(2, "0")}`;
    const city = cities[index];
    const reputation = 28 + (hash(id) % 13);
    const tierCapacity = leagueId.includes("north") || leagueId.includes("south") ? 4_200 : 3_200;
    teams.set(id, { id, name: `${city} ${REGIONAL_SUFFIXES[(index * 7 + (region === "South" ? 5 : 0)) % REGIONAL_SUFFIXES.length]}`, leagueId, country, region, reputation, stadiumCapacity: tierCapacity + reputation * 34 });
  }
}

function movementEdges(definitions: LeagueDefinition[], activeLeagueIds: Set<string>) {
  const edges: MovementEdge[] = [];
  const add = (upper: string, lower: string, places: number) => {
    if (places > 0 && activeLeagueIds.has(upper) && activeLeagueIds.has(lower)) edges.push({ upper, lower, places });
  };
  const englishPath = ["premier", "championship", "league-one", "league-two", "national"];
  for (let index = 0; index < englishPath.length - 1; index += 1) {
    const upper = definitions.find((league) => league.id === englishPath[index]);
    const lower = definitions.find((league) => league.id === englishPath[index + 1]);
    add(englishPath[index], englishPath[index + 1], Math.min(upper?.relegationPlaces ?? 0, lower?.promotionPlaces ?? 0));
  }
  const nationalNorth = definitions.find((league) => league.id === "national-north");
  const nationalSouth = definitions.find((league) => league.id === "national-south");
  const national = definitions.find((league) => league.id === "national");
  add("national", "national-north", Math.min(Math.ceil((national?.relegationPlaces ?? 0) / 2), nationalNorth?.promotionPlaces ?? 0));
  add("national", "national-south", Math.min(Math.floor((national?.relegationPlaces ?? 0) / 2), nationalSouth?.promotionPlaces ?? 0));
  for (const leagueId of ["national-north", "national-south"]) {
    const regional = `historic-regional-${leagueId.endsWith("north") ? "north" : "south"}`;
    const upper = definitions.find((league) => league.id === leagueId);
    const lower = definitions.find((league) => league.id === regional);
    add(leagueId, regional, Math.min(upper?.relegationPlaces ?? 0, lower?.promotionPlaces ?? 0));
  }
  const worldTopLeagues = definitions.filter((league) => league.id.startsWith("world-") && league.tier === 1);
  for (const top of worldTopLeagues) {
    const second = definitions.find((league) => league.country === top.country && league.tier === 2);
    if (second) add(top.id, second.id, Math.min(top.relegationPlaces, second.promotionPlaces));
  }
  return edges;
}

function chooseIncomingIds(ids: string[], count: number, teams: Map<string, HistoricalClubSeed>, key: string, strongest: boolean) {
  return [...ids].sort((first, second) => {
    const powerDifference = (teams.get(second)?.reputation ?? 35) - (teams.get(first)?.reputation ?? 35);
    const orderedDifference = strongest ? powerDifference : -powerDifference;
    return orderedDifference || hash(`${key}:${first}`) - hash(`${key}:${second}`) || first.localeCompare(second);
  }).slice(0, count);
}

function allocateCurrentMovers(membership: Map<LeagueId, string[]>, edges: MovementEdge[], teams: Map<string, HistoricalClubSeed>, year: number) {
  const fromBelow = new Map<LeagueId, string[]>();
  const fromAbove = new Map<LeagueId, string[]>();
  for (const edge of edges) {
    fromBelow.set(edge.upper, [...(fromBelow.get(edge.upper) ?? []), ...Array.from({ length: edge.places }, () => "")]);
    fromAbove.set(edge.lower, [...(fromAbove.get(edge.lower) ?? []), ...Array.from({ length: edge.places }, () => "")]);
  }
  const promotedEntrants = new Map<LeagueId, string[]>();
  const relegatedEntrants = new Map<LeagueId, string[]>();
  for (const [leagueId, ids] of membership) {
    const highCount = (fromAbove.get(leagueId) ?? []).length;
    const lowCount = (fromBelow.get(leagueId) ?? []).length;
    const key = `${year}:${leagueId}:inbound`;
    const relegated = chooseIncomingIds(ids, highCount, teams, `${key}:down`, false);
    const remaining = ids.filter((id) => !relegated.includes(id));
    const promoted = chooseIncomingIds(remaining, lowCount, teams, `${key}:up`, true);
    if (relegated.length !== highCount || promoted.length !== lowCount || new Set([...relegated, ...promoted]).size !== relegated.length + promoted.length) {
      throw new Error(`Historical baseline cannot allocate distinct promotion and relegation entrants in ${leagueId}.`);
    }
    relegatedEntrants.set(leagueId, relegated);
    promotedEntrants.set(leagueId, promoted);
  }
  return { promotedEntrants, relegatedEntrants };
}

function formScore(team: HistoricalClubSeed, league: LeagueDefinition, season: number) {
  const seeded = random(hash(`${team.id}:${league.id}:${season}:season-form`));
  const cyclical = Math.sin((season + hash(team.id) % 13) / 3.4) * 4;
  return team.reputation * 0.34 + cyclical + (seeded() - 0.5) * 20 - (league.tier - 1) * 0.6;
}

function arrangeTableIds(league: LeagueDefinition, ids: string[], promotedIds: string[], relegatedIds: string[], teams: Map<string, HistoricalClubSeed>, season: number) {
  const promoted = sortedIds(teams, promotedIds);
  const relegated = sortedIds(teams, relegatedIds);
  if (promoted.length !== league.promotionPlaces || relegated.length !== league.relegationPlaces || promoted.some((id) => relegated.includes(id))) {
    throw new Error(`Historical movement does not match the ${league.name} format.`);
  }
  const score = (id: string) => formScore(teams.get(id)!, league, season);
  const promotionByQuality = [...promoted].sort((first, second) => score(second) - score(first) || first.localeCompare(second));
  const autoCount = Math.min(league.automaticPromotion, promotionByQuality.length);
  const automatic = promotionByQuality.slice(0, autoCount);
  const playoffPromotions = promotionByQuality.slice(autoCount);
  const safeIds = ids.filter((id) => teams.has(id) && !promoted.includes(id) && !relegated.includes(id));
  const safeByQuality = safeIds.sort((first, second) => score(second) - score(first) || first.localeCompare(second));
  const relegatedByWeakness = [...relegated].sort((first, second) => score(first) - score(second) || first.localeCompare(second));
  return [...automatic, ...playoffPromotions, ...safeByQuality, ...relegatedByWeakness];
}

function makeRoundFixtures(ids: string[], league: LeagueDefinition, season: number): HistoryFixture[] {
  if (ids.length < 2 || ids.length % 2 !== 0) throw new Error(`${league.name} needs an even number of clubs in its history seed.`);
  const rotation = [...ids];
  const baseRounds: { home: string; away: string }[][] = [];
  for (let round = 0; round < ids.length - 1; round += 1) {
    const games: { home: string; away: string }[] = [];
    for (let index = 0; index < ids.length / 2; index += 1) {
      const first = rotation[index];
      const second = rotation[rotation.length - 1 - index];
      games.push((round + index) % 2 === 1 ? { home: second, away: first } : { home: first, away: second });
    }
    baseRounds.push(games);
    rotation.splice(1, 0, rotation.pop()!);
  }
  return Array.from({ length: league.rounds }, (_, round) => baseRounds[round % baseRounds.length].map((game) => {
    const returnLeg = Math.floor(round / baseRounds.length) % 2 === 1;
    return {
      round: round + 1,
      homeId: returnLeg ? game.away : game.home,
      awayId: returnLeg ? game.home : game.away,
      season,
      leagueId: league.id,
    };
  })).flat();
}

function matchGoals(homePower: number, awayPower: number, fixture: HistoryFixture, leagueId: string, attempt = 0) {
  const seeded = random(hash([leagueId, fixture.season, fixture.round, fixture.homeId, fixture.awayId, "score", attempt].join(":")));
  // Historical form ratings use a narrower scale than playable squad ratings.
  const homeRating = homePower * 0.24;
  const awayRating = awayPower * 0.24;
  return {
    homeGoals: sampleMatchPoisson(expectedGoalsPer90(homeRating, awayRating, HOME_MATCH_ADVANTAGE), seeded),
    awayGoals: sampleMatchPoisson(expectedGoalsPer90(awayRating, homeRating, 0), seeded),
  };
}
function buildTableRows(ids: string[], matches: HistoryMatch[], teams: Map<string, HistoricalClubSeed>) {
  const rows = new Map<string, HistoryRow>(ids.map((clubId) => [clubId, { clubId, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]));
  for (const match of matches) {
    const home = rows.get(match.homeId)!;
    const away = rows.get(match.awayId)!;
    home.played += 1;
    away.played += 1;
    home.goalsFor += match.homeGoals;
    home.goalsAgainst += match.awayGoals;
    away.goalsFor += match.awayGoals;
    away.goalsAgainst += match.homeGoals;
    if (match.homeGoals > match.awayGoals) {
      home.wins += 1;
      away.losses += 1;
      home.points += 3;
    } else if (match.homeGoals < match.awayGoals) {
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
  return [...rows.values()].sort((first, second) => second.points - first.points || (second.goalsFor - second.goalsAgainst) - (first.goalsFor - first.goalsAgainst) || second.goalsFor - first.goalsFor || teams.get(first.clubId)!.name.localeCompare(teams.get(second.clubId)!.name));
}

type MutableHistoricalPlayer = HistoricalPlayerSeasonStat;

function chooseHistoricalPlayer(players: MutableHistoricalPlayer[], roll: () => number, kind: "scorer" | "assister", excludeShirt?: number, weightByAppearances = false) {
  const weightFor = (position: HistoricalPlayerPosition) => kind === "scorer"
    ? position === "GK" ? 0.005 : position === "DEF" ? 0.035 : position === "MID" ? 0.12 : 0.19
    : position === "GK" ? 0.002 : position === "DEF" ? 0.04 : position === "MID" ? 0.13 : 0.12;
  const available = players.filter((player) => player.shirtNumber !== excludeShirt);
  const weight = (player: MutableHistoricalPlayer) => weightFor(player.position) * (player.ability === undefined ? 1 : Math.max(.65, Math.min(1.4, 1 + (player.ability - 60) / 80))) * (weightByAppearances ? player.appearances : 1);
  const totalWeight = available.reduce((sum, player) => sum + weight(player), 0);
  let threshold = roll() * totalWeight;
  for (const player of available) {
    threshold -= weight(player);
    if (threshold < 0) return player;
  }
  return available.at(-1)!;
}

function createHistoricalPlayerRecords(
  league: LeagueDefinition,
  season: number,
  table: PreCareerLeagueArchive["table"],
  results: PreCareerLeagueArchive["results"],
  teams: Map<string, HistoricalClubSeed>,
  background = false,
  backgroundIdentities?: ReturnType<typeof getBackgroundRosterMarket>["slots"],
  useSquadAbility = false,
  starters?: ReadonlySet<string>,
  matchMarket?: ReturnType<typeof getBackgroundRosterMarket>,
  useRecovery = false,
  useSubstitutions = false,
  minuteLoad = false,
  calendarDays = false,
  dynamicMarket?: ReturnType<typeof getBackgroundRosterMarket>,
) {
  const playersByClub = new Map<string, MutableHistoricalPlayer[]>();
  const playerStats: MutableHistoricalPlayer[] = [];
  for (const entry of table) {
    const team = teams.get(entry.clubId)!;
    const rosterSlots = dynamicMarket?.rosters.get(entry.clubId)?.map(slot => ({ position: slot.position, shirtNumber: slot.shirt }))
      ?? HISTORIC_ROSTER_POSITIONS.map((position, index) => ({ position, shirtNumber: index + 1 }));
    const roster = rosterSlots.map(({ position, shirtNumber }) => {
      const nameIndex = historicalPlayerNameIndex(season, entry.clubId, shirtNumber);
      const identityRandom = random(hash(`${season}:${league.id}:${entry.clubId}:${shirtNumber}:history-player`));
      const appearanceRandom = random(hash(`${season}:${league.id}:${entry.clubId}:${shirtNumber}:appearances`));
      const isStarter = starters ? starters.has(`${entry.clubId}:${shirtNumber}`) : shirtNumber <= 11;
      const appearanceCount = isStarter
        ? Math.max(Math.ceil(league.rounds * 0.72), league.rounds - Math.floor(appearanceRandom() * Math.max(2, league.rounds * 0.16)))
        : (starters || shirtNumber <= 16)
          ? Math.floor(league.rounds * (0.2 + appearanceRandom() * 0.3))
          : Math.floor(league.rounds * (0.12 + appearanceRandom() * 0.16));
      const offset = hash(`${entry.clubId}:${shirtNumber}:career-offset`) % 15;
      const cycle = Math.floor((season + offset) / 15);
      const backgroundId = `world-history-player-${entry.clubId}-${shirtNumber}-${cycle}`;
      const identity = backgroundIdentities?.get(`${entry.clubId}:${shirtNumber}`);
      return {
        id: background ? identity?.id ?? backgroundId : `history-player-${nameIndex}`,
        name: identity?.name ?? getWorldPlayerName(background ? 1_000_000 + hash(backgroundId) : nameIndex, team.country),
        clubId: entry.clubId,
        clubName: entry.club,
        country: team.country,
        position,
        shirtNumber,
        age: identity?.age ?? (background ? 18 + ((season + hash(`${entry.clubId}:${shirtNumber}:career-offset`) % 15 + 15) % 15) : shirtNumber === 8 ? 18 + Math.floor(identityRandom() * 4) : 18 + Math.floor(identityRandom() * 18)),
        ...(useSquadAbility && identity ? { ability: identity.ability } : {}),
        appearances: matchMarket ? 0 : Math.min(league.rounds, Math.max(0, appearanceCount)),
        goals: 0,
        assists: 0,
        cleanSheets: 0,
        performanceScore: 0,
        careerSeasons: 0,
        careerAppearances: 0,
        careerGoals: 0,
        careerAssists: 0,
        careerCleanSheets: 0,
      } satisfies MutableHistoricalPlayer;
    });
    playersByClub.set(entry.clubId, roster);
    playerStats.push(...roster);
  }

  const playerMatchStats: HistoricalPlayerMatchStat[] = [];
  const teamCleanSheets = new Map<string, number>();
  for (const [, homeIndex, awayIndex, homeGoals, awayGoals] of results) {
    if (awayGoals === 0) teamCleanSheets.set(table[homeIndex].clubId, (teamCleanSheets.get(table[homeIndex].clubId) ?? 0) + 1);
    if (homeGoals === 0) teamCleanSheets.set(table[awayIndex].clubId, (teamCleanSheets.get(table[awayIndex].clubId) ?? 0) + 1);
  }
  for (const [matchIndex, result] of results.entries()) {
    const [round, homeIndex, awayIndex, homeGoals, awayGoals] = result;
    const homeRoster = playersByClub.get(table[homeIndex].clubId)!;
    const awayRoster = playersByClub.get(table[awayIndex].clubId)!;
    const homeClubId = table[homeIndex].clubId, awayClubId = table[awayIndex].clubId;
    const homeMinutes = useSubstitutions ? backgroundGoalMinutes(season, league.id, round, homeClubId, homeGoals) : [];
    const awayMinutes = useSubstitutions ? backgroundGoalMinutes(season, league.id, round, awayClubId, awayGoals) : [];
    const scoreSide = (roster: MutableHistoricalPlayer[], side: 0 | 1, goalCount: number, clubId: string) => {
      let participants = roster;
      let lineup: ReadonlySet<string> | undefined;
      let changes: ReturnType<typeof getBackgroundSubstitutions> = [];
      if (matchMarket) {
        lineup = (useRecovery ? getBackgroundLeagueLineup(matchMarket, clubId, league.id, round, minuteLoad, calendarDays) : selectBackgroundLineup(matchMarket, clubId, backgroundFixtureKey(league.id, round))).selected;
        if (useSubstitutions) changes = getBackgroundSubstitutions(matchMarket, clubId, league.id, round, minuteLoad, calendarDays);
        const involved = new Set([...lineup, ...changes.map(change => change.in)]);
        participants = roster.filter(player => involved.has(clubId + ":" + player.shirtNumber));
        for (const player of participants) {
          player.appearances++;
          if (player.position !== "GK" && player.position !== "DEF") continue;
          const key = clubId + ":" + player.shirtNumber;
          const start = lineup.has(key) ? 0 : changes.find(change => change.in === key)?.minute ?? 0;
          const end = changes.find(change => change.out === key)?.minute ?? 91;
          const conceded = side === 0 ? awayGoals : homeGoals;
          const concededWhilePlaying = useSubstitutions ? (side === 0 ? awayMinutes : homeMinutes).some(minute => minute >= start && minute < end) : conceded > 0;
          if (!concededWhilePlaying) player.cleanSheets++;
        }
      }
      const matchRandom = random(hash([league.id, season, round, clubId, side, "player-events"].join(":")));
      for (let goal = 0; goal < goalCount; goal += 1) {
        let onPitch = participants;
        if (useSubstitutions && lineup) {
          const active = backgroundPlayersAtMinute(lineup, changes, (side === 0 ? homeMinutes : awayMinutes)[goal]);
          onPitch = participants.filter(player => active.has(clubId + ":" + player.shirtNumber));
        }
        const scorer = chooseHistoricalPlayer(onPitch, matchRandom, "scorer", undefined, !!starters && !matchMarket);
        scorer.goals += 1;
        let assistingShirt = 0;
        if (matchRandom() < 0.84) {
          const assister = chooseHistoricalPlayer(onPitch, matchRandom, "assister", scorer.shirtNumber, !!starters && !matchMarket);
          assister.assists += 1;
          assistingShirt = assister.shirtNumber;
        }
        playerMatchStats.push([matchIndex, side, scorer.shirtNumber, assistingShirt]);
      }
    };
    scoreSide(homeRoster, 0, homeGoals, table[homeIndex].clubId);
    scoreSide(awayRoster, 1, awayGoals, table[awayIndex].clubId);
  }

  for (const player of playerStats) {
    if (!matchMarket && (player.position === "GK" || player.position === "DEF")) player.cleanSheets = Math.round((teamCleanSheets.get(player.clubId) ?? 0) * player.appearances / league.rounds);
    const ratingRandom = random(hash(`${player.id}:${league.id}:season-rating`));
    const clubReputation = teams.get(player.clubId)?.reputation ?? 40;
    player.performanceScore = Math.max(35, Math.min(99, Math.round(
      45 + player.appearances / league.rounds * 19 + player.goals * 0.45 + player.assists * 0.28
      + player.cleanSheets * 0.07 + (clubReputation - 50) * 0.1 + (player.ability === undefined ? 0 : (player.ability - 60) * 0.12) + ratingRandom() * 11,
    )));
  }

  const awardWinners: { award: HistoricalPlayerAward["award"]; player: MutableHistoricalPlayer }[] = [];
  const addAwardLeader = (award: HistoricalPlayerAward["award"], candidates: MutableHistoricalPlayer[], compare: (first: MutableHistoricalPlayer, second: MutableHistoricalPlayer) => number) => {
    const ordered = [...candidates].sort((first, second) => compare(second, first) || first.name.localeCompare(second.name));
    const best = ordered[0];
    if (!best) return;
    for (const player of ordered) {
      if (compare(player, best) !== 0) break;
      awardWinners.push({ award, player });
    }
  };
  const eligible = playerStats.filter((player) => player.appearances >= league.rounds * 0.35);
  addAwardLeader("Golden Boot", playerStats.filter((player) => player.goals > 0), (first, second) => first.goals - second.goals);
  addAwardLeader("Player of the Season", eligible, (first, second) => first.performanceScore - second.performanceScore);
  addAwardLeader("Young Player of the Season", eligible.filter((player) => player.age <= 21), (first, second) => first.performanceScore - second.performanceScore);
  addAwardLeader("Goalkeeper of the Season", eligible.filter((player) => player.position === "GK"), (first, second) => first.cleanSheets * 100 + first.performanceScore - second.cleanSheets * 100 - second.performanceScore);
  const playerAwards: HistoricalPlayerAward[] = awardWinners.map(({ award, player }) => ({
    id: `${season}:${league.id}:${award}:${player.id}`,
    award,
    playerId: player.id,
    playerName: player.name,
    clubId: player.clubId,
    clubName: player.clubName,
    shirtNumber: player.shirtNumber,
    appearances: player.appearances,
    goals: player.goals,
    assists: player.assists,
    cleanSheets: player.cleanSheets,
    performanceScore: player.performanceScore,
  }));
  const teamOfSeason = selectTeamOfSeason(playerStats.map((player) => ({
    playerId: player.id,
    playerName: player.name,
    clubId: player.clubId,
    clubName: player.clubName,
    position: player.position,
    shirtNumber: player.shirtNumber,
    age: player.age,
    appearances: player.appearances,
    goals: player.goals,
    assists: player.assists,
    cleanSheets: player.cleanSheets,
    performanceScore: player.performanceScore,
  })), league.rounds * 0.1);
  return { playerStats, playerMatchStats, playerAwards, teamOfSeason };
}

/** Derive player totals and awards from a recorded background scoreline ledger.
 * Stable roster identities span consecutive seasons and rotate at retirement. */
export function deriveBackgroundPlayerRecords(league: LeagueDefinition, season: number,
  table: PreCareerLeagueArchive["table"], results: PreCareerLeagueArchive["results"], useMarket = true, useSquadAbility = false, useSelectedStarters = false, useMatchRotation = false, useRecovery = false, useSubstitutions = false, minuteLoad = false, calendarDays = false, marketVersion = 10) {
  const reputationById = new Map(WORLD_CLUB_SEEDS.map((club) => [club.short, club.reputation]));
  const teams = new Map(table.map((row) => [row.clubId, {
    id: row.clubId, name: row.club, leagueId: league.id, country: league.country,
    region: league.region, reputation: reputationById.get(row.clubId) ?? 50,
  } satisfies HistoricalClubSeed]));
  const market = useMarket ? getBackgroundRosterMarket(league.country, season, marketVersion) : undefined;
  return createHistoricalPlayerRecords(league, season, table, results, teams, true, market?.slots, useSquadAbility, useSelectedStarters ? market?.starters : undefined, useMatchRotation ? market : undefined, useRecovery, useSubstitutions, minuteLoad, calendarDays, marketVersion >= 10 ? market : undefined);
}

function simulateLeague(league: LeagueDefinition, ids: string[], promotedIds: string[], relegatedIds: string[], relegationRoutes: { clubId: string; leagueId: LeagueId }[], teams: Map<string, HistoricalClubSeed>, season: number): PreCareerLeagueArchive {
  const expectedOrder = arrangeTableIds(league, ids, promotedIds, relegatedIds, teams, season);
  const expectedRank = new Map(expectedOrder.map((clubId, index) => [clubId, index]));
  const fixtures = makeRoundFixtures(expectedOrder, league, season);
  const promotedSet = new Set(promotedIds);
  const relegatedSet = new Set(relegatedIds);
  let tableRows: HistoryRow[] = [];
  let matches: HistoryMatch[] = [];
  const autoCount = Math.min(league.automaticPromotion, promotedIds.length);
  const movementFits = (table: HistoryRow[]) => {
    const places = new Map(table.map((row, index) => [row.clubId, index + 1]));
    return table.slice(0, autoCount).every((row) => promotedSet.has(row.clubId))
      && promotedIds.every((id) => (places.get(id) ?? Number.MAX_SAFE_INTEGER) <= autoCount + league.playoffPlaces)
      && relegatedIds.every((id) => (places.get(id) ?? 0) > table.length - league.relegationPlaces);
  };
  const basePower = new Map(expectedOrder.map(id => [id, formScore(teams.get(id)!, league, season)]));
  // Sample whole seasons conditional on the membership of the following year.
  // Every accepted score is a genuine draw from the scoring model.
  for (let attempt = 0; attempt < 512; attempt++) {
    const strength = Math.min(4, Math.floor(attempt / 8) / 2);
    const power = new Map(expectedOrder.map((id) => {
      const rank = expectedRank.get(id)!;
      const rankShape = ((expectedOrder.length - 1) / 2 - rank) * (0.45 + strength * 0.20);
      return [id, basePower.get(id)! + rankShape
        + (promotedSet.has(id) ? 10 + strength * 15 : relegatedSet.has(id) ? -15 - strength * 20 : 0)] as const;
    }));
    matches = fixtures.map((fixture) => ({ ...fixture, ...matchGoals(power.get(fixture.homeId)!, power.get(fixture.awayId)!, fixture, league.id, attempt) }));
    tableRows = buildTableRows(expectedOrder, matches, teams);
    if (movementFits(tableRows)) break;
  }
  if (!movementFits(tableRows)) throw new Error("Unable to sample a coherent historical season for " + league.name + " in " + season);
  const table = tableRows.map((row, index) => ({
    season,
    club: teams.get(row.clubId)!.name,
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
    promoted: promotedIds.includes(row.clubId),
    relegated: relegatedIds.includes(row.clubId),
  }));
  const tableIndex = new Map(table.map((row, index) => [row.clubId, index]));
  const results = matches.map((match) => {
    const home = teams.get(match.homeId)!;
    const away = teams.get(match.awayId)!;
    return [match.round, tableIndex.get(match.homeId)!, tableIndex.get(match.awayId)!, match.homeGoals, match.awayGoals, historicalMatchAttendance(league, season, match.round, home, away)] as [number, number, number, number, number, number];
  })
    .sort((first, second) => first[0] - second[0] || first[1] - second[1] || first[2] - second[2]);
  const playoffWinnerClubId = league.playoffPlaces > 0 ? promotedIds.filter((id) => (tableIndex.get(id) ?? Number.MAX_SAFE_INTEGER) >= league.automaticPromotion && (tableIndex.get(id) ?? Number.MAX_SAFE_INTEGER) < league.automaticPromotion + league.playoffPlaces).sort((first, second) => tableIndex.get(first)! - tableIndex.get(second)!)[0] : undefined;
  if (league.promotionPlaces > league.automaticPromotion && !playoffWinnerClubId) throw new Error(`No promoted club qualified for the ${league.name} play-offs.`);
  const playoffResults = playoffWinnerClubId ? makePlayoffResults(table.map((row) => row.clubId), league.automaticPromotion, league.playoffPlaces, playoffWinnerClubId, season, league.id) : undefined;
  const records = deriveLeagueSeasonRecordBook(table, results);
  const playerRecords = createHistoricalPlayerRecords(league, season, table, results, teams);
  const managerCandidate = table.map((row) => {
    const club = teams.get(row.clubId)!;
    const expectedPosition = (expectedRank.get(row.clubId) ?? table.length - 1) + 1;
    const goalDifference = row.goalsFor - row.goalsAgainst;
    const score = row.points + goalDifference * 0.18 + (expectedPosition - row.position) * 3.2 + (club.reputation - 50) * 0.08;
    return { row, club, score };
  }).sort((first, second) => second.score - first.score
    || second.row.points - first.row.points
    || (second.row.goalsFor - second.row.goalsAgainst) - (first.row.goalsFor - first.row.goalsAgainst)
    || first.club.id.localeCompare(second.club.id))[0];
  if (!managerCandidate) throw new Error(`Could not select a Manager of the Season for ${league.name}.`);
  const managerTermLength = 3 + hash(`${managerCandidate.club.id}:historic-manager-tenure`) % 4;
  const managerTermOffset = hash(`${managerCandidate.club.id}:historic-manager-offset`) % managerTermLength;
  const managerTermStart = Math.floor((season + managerTermOffset) / managerTermLength) * managerTermLength - managerTermOffset;
  const managerId = `historic-manager-${managerCandidate.club.id}-${managerTermStart}`;
  const managerName = getWorldPlayerName(HISTORICAL_PLAYER_NAME_INDEX_BASE + 1_000_000 + hash(managerId), managerCandidate.club.country);
  const managerAward: HistoricalManagerAward = {
    id: `${season}:${league.id}:manager-of-the-season:${managerId}`,
    season,
    award: "Manager of the Season",
    managerId,
    managerName,
    clubId: managerCandidate.club.id,
    clubName: managerCandidate.club.name,
    leagueId: league.id,
    leagueName: league.name,
    position: managerCandidate.row.position,
    points: managerCandidate.row.points,
    wins: managerCandidate.row.wins,
    draws: managerCandidate.row.draws,
    losses: managerCandidate.row.losses,
    performanceScore: Math.round(managerCandidate.score),
  };
  return {
    season,
    leagueId: league.id,
    leagueName: league.name,
    country: league.country,
    preCareer: true,
    table,
    results,
    ...playerRecords,
    managerAward,
    records,
    promotedClubIds: [...promotedIds],
    relegatedClubIds: [...relegatedIds],
    relegationRoutes: [...relegationRoutes],
    ...(playoffWinnerClubId ? { playoffWinnerClubId } : {}),
    ...(playoffResults ? { playoffResults } : {}),
  };
}

function makePlayoffResults(ordered: string[], automaticPlaces: number, playoffPlaces: number, desiredWinner: string, season: number, leagueId: string): HistoricalPlayoffResult[] {
  const seededQualifiers = ordered.slice(automaticPlaces, automaticPlaces + playoffPlaces);
  if (!seededQualifiers.includes(desiredWinner)) throw new Error(`The historical playoff winner is not a qualifying club in ${leagueId}.`);
  const qualifiers = [desiredWinner, ...seededQualifiers.filter((id) => id !== desiredWinner)];
  const results: HistoricalPlayoffResult[] = [];
  const advance = (homeClubId: string, awayClubId: string, stage: HistoricalPlayoffResult["stage"], winnerClubId: string) => {
    const seeded = random(hash(`${season}:${leagueId}:${stage}:${homeClubId}:${awayClubId}`));
    const winnerGoals = 1 + Math.floor(seeded() * 3);
    const loserGoals = Math.max(0, winnerGoals - 1 - Math.floor(seeded() * 2));
    results.push({ stage, homeClubId, awayClubId, homeGoals: winnerClubId === homeClubId ? winnerGoals : loserGoals, awayGoals: winnerClubId === awayClubId ? winnerGoals : loserGoals, winnerClubId });
    return winnerClubId;
  };
  const seededWinner = (first: string, second: string) => {
    if (first === desiredWinner || second === desiredWinner) return desiredWinner;
    return hash(`${season}:${leagueId}:${first}:${second}:playoff`) % 2 ? first : second;
  };
  if (qualifiers.length >= 6) {
    const quarterA = advance(qualifiers[0], qualifiers[5], "Quarter-final", desiredWinner);
    const quarterB = advance(qualifiers[1], qualifiers[4], "Quarter-final", seededWinner(qualifiers[1], qualifiers[4]));
    const semiA = advance(qualifiers[3], quarterA, "Semi-final", desiredWinner);
    const semiB = advance(qualifiers[2], quarterB, "Semi-final", seededWinner(qualifiers[2], quarterB));
    advance(semiB, semiA, "Final", desiredWinner);
  } else if (qualifiers.length >= 4) {
    const semiA = advance(qualifiers[0], qualifiers[3], "Semi-final", desiredWinner);
    const semiB = advance(qualifiers[1], qualifiers[2], "Semi-final", seededWinner(qualifiers[1], qualifiers[2]));
    advance(semiB, semiA, "Final", desiredWinner);
  } else if (qualifiers.length === 2) {
    advance(qualifiers[1], qualifiers[0], "Final", desiredWinner);
  }
  return results;
}

function historicalCupName(country: string) {
  const names: Record<string, string> = {
    England: "National Challenge Cup",
    France: "Coupe Nationale",
    Germany: "Nationalpokal",
    Italy: "Coppa Nazionale",
    Spain: "Copa Nacional",
    Portugal: "Taça Nacional",
    Brazil: "Copa Nacional",
    Argentina: "Copa Federal",
    Japan: "National Cup",
  };
  return names[country] ?? `${country} National Cup`;
}

function cupRoundName(participants: number, qualifying: boolean) {
  if (qualifying) return "Qualifying round";
  if (participants === 2) return "Final";
  if (participants === 4) return "Semi-final";
  if (participants === 8) return "Quarter-final";
  if (participants === 16) return "Round of 16";
  return `Round of ${participants}`;
}

function simulateHistoricalCup(
  country: string,
  season: number,
  membership: Map<LeagueId, string[]>,
  leagues: LeagueDefinition[],
  teams: Map<string, HistoricalClubSeed>,
  seasonArchives: PreCareerLeagueArchive[],
): HistoricalCupSeason | null {
  const leagueById = new Map(leagues.map((league) => [league.id, league]));
  const eligibleLeagues = leagues.filter((league) => league.country === country && league.tier <= (country === "England" ? 4 : 2));
  const entrantIds = [...new Set(eligibleLeagues.flatMap((league) => membership.get(league.id) ?? []))]
    .filter((id) => teams.get(id)?.country === country);
  if (entrantIds.length < 8) return null;
  const entrantLeague = new Map(entrantIds.map((id) => [id, teams.get(id)!.leagueId]));
  const entrantPower = new Map(entrantIds.map((id) => {
    const team = teams.get(id)!;
    const league = leagueById.get(team.leagueId)!;
    const form = formScore(team, league, season);
    const cupVariation = random(hash(`${country}:${season}:${id}:cup-form`))() * 14 - 7;
    return [id, form + cupVariation] as const;
  }));
  const entrants = entrantIds.map((clubId) => ({ clubId, clubName: teams.get(clubId)!.name, leagueId: entrantLeague.get(clubId)! }));
  let remaining = [...entrantIds];
  const matches: HistoricalCupTie[] = [];
  let round = 0;
  while (remaining.length > 1) {
    round += 1;
    const previousCount = remaining.length;
    const lowerPower = 2 ** Math.floor(Math.log2(previousCount));
    const qualifying = lowerPower !== previousCount;
    const matchCount = qualifying ? previousCount - lowerPower : previousCount / 2;
    let byes: string[] = [];
    let drawn = remaining;
    if (qualifying) {
      const byeCount = previousCount - matchCount * 2;
      const seeded = [...remaining].sort((first, second) => entrantPower.get(second)! - entrantPower.get(first)! || first.localeCompare(second));
      byes = seeded.slice(0, byeCount);
      const byeSet = new Set(byes);
      drawn = remaining.filter((id) => !byeSet.has(id));
    }
    const draw = random(hash(`${country}:${season}:national-cup:draw:${round}`));
    for (let index = drawn.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(draw() * (index + 1));
      [drawn[index], drawn[swap]] = [drawn[swap], drawn[index]];
    }
    const winners = [...byes];
    const roundName = cupRoundName(previousCount, qualifying);
    for (let index = 0; index < drawn.length; index += 2) {
      const [first, second] = [drawn[index], drawn[index + 1]];
      const reverseHome = draw() < 0.5;
      const homeClubId = reverseHome ? second : first;
      const awayClubId = reverseHome ? first : second;
      const fixture: HistoryFixture = { season, round, homeId: homeClubId, awayId: awayClubId, leagueId: `historic-cup-${country}` };
      const { homeGoals, awayGoals } = matchGoals(entrantPower.get(homeClubId)!, entrantPower.get(awayClubId)!, fixture, fixture.leagueId);
      let winnerClubId = homeGoals > awayGoals ? homeClubId : awayGoals > homeGoals ? awayClubId : "";
      let homePenalties: number | undefined;
      let awayPenalties: number | undefined;
      if (!winnerClubId) {
        const penaltyRoll = random(hash(`${country}:${season}:national-cup:${round}:${homeClubId}:${awayClubId}:pens`));
        const homeWins = penaltyRoll() < 1 / (1 + Math.exp(-(entrantPower.get(homeClubId)! - entrantPower.get(awayClubId)!) / 18));
        const losingScore = 2 + Math.floor(penaltyRoll() * 3);
        const winningScore = losingScore + 1 + Math.floor(penaltyRoll() * 2);
        homePenalties = homeWins ? winningScore : losingScore;
        awayPenalties = homeWins ? losingScore : winningScore;
        winnerClubId = homeWins ? homeClubId : awayClubId;
      }
      matches.push({ round, roundName, homeClubId, awayClubId, homeGoals, awayGoals, winnerClubId, ...(homePenalties !== undefined ? { homePenalties, awayPenalties } : {}) });
      winners.push(winnerClubId);
    }
    remaining = winners.sort((first, second) => hash(`${country}:${season}:${round}:next:${first}`) - hash(`${country}:${season}:${round}:next:${second}`) || first.localeCompare(second));
  }
  const final = matches.find((match) => match.roundName === "Final");
  if (!final) return null;
  const runnerUpClubId = final.homeClubId === final.winnerClubId ? final.awayClubId : final.homeClubId;
  const competition = historicalCupName(country);
  const playerStats = simulateHistoricalCupPlayerStats(season, country, competition, entrants, matches, seasonArchives);
  const cup = {
    season,
    country,
    competition,
    entrants,
    matches,
    playerStats,
    awards: [] as HistoricalCupAward[],
    winnerClubId: final.winnerClubId,
    winnerClubName: teams.get(final.winnerClubId)!.name,
    runnerUpClubId,
    runnerUpClubName: teams.get(runnerUpClubId)!.name,
    final,
  };
  cup.awards = selectHistoricalCupAwards(cup);
  return cup;
}

function simulateHistoricalCupPlayerStats(
  season: number,
  country: string,
  competition: string,
  entrants: Array<HistoricalCupSeason["entrants"][number] & { country?: string }>,
  matches: HistoricalCupTie[],
  seasonArchives: PreCareerLeagueArchive[],
): HistoricalCupPlayerStat[] {
  type MutableCupStat = HistoricalCupPlayerStat & { performanceTotal: number };
  const rosters = new Map<string, HistoricalPlayerSeasonStat[]>();
  const leagueNames = new Map(seasonArchives.map(archive => [archive.leagueId, archive.leagueName]));
  const entrantById = new Map<string, (typeof entrants)[number]>(entrants.map(entrant => [entrant.clubId, entrant]));
  for (const archive of seasonArchives) {
    for (const player of archive.playerStats) if (entrantById.has(player.clubId)) {
      rosters.set(player.clubId, [...(rosters.get(player.clubId) ?? []), player]);
    }
  }
  // Continental entrants may come from countries whose full archives are loaded
  // on demand. Use the same historical identity scheme as their league rosters.
  for (const entrant of entrants) {
    if (rosters.has(entrant.clubId)) continue;
    const roster = HISTORIC_ROSTER_POSITIONS.map((position, index) => {
      const nameIndex = historicalPlayerNameIndex(season, entrant.clubId, index + 1);
      return { id: `history-player-${nameIndex}`, name: getWorldPlayerName(nameIndex, entrant.country ?? country),
        clubId: entrant.clubId, clubName: entrant.clubName, country: entrant.country ?? country, position, shirtNumber: index + 1,
        age: 25, appearances: 0, goals: 0, assists: 0, cleanSheets: 0, performanceScore: 0,
        careerSeasons: 0, careerAppearances: 0, careerGoals: 0, careerAssists: 0, careerCleanSheets: 0 } satisfies HistoricalPlayerSeasonStat;
    });
    rosters.set(entrant.clubId, roster);
  }
  const stats = new Map<string, MutableCupStat>();
  const addAppearance = (player: HistoricalPlayerSeasonStat, club: (typeof entrants)[number], cleanSheet: boolean, resultBonus: number) => {
    const key = `${club.clubId}:${player.shirtNumber}`;
    const stat = stats.get(key) ?? {
      season,
      yearLabel: `${2025 + season}/${String(2026 + season).slice(-2)}`,
      competition,
      country: club.country ?? country,
      playerId: player.id,
      playerName: player.name,
      clubId: club.clubId,
      clubName: club.clubName,
      leagueId: club.leagueId,
      leagueName: leagueNames.get(club.leagueId) ?? String(club.leagueId),
      position: player.position,
      shirtNumber: player.shirtNumber,
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      performanceScore: 0,
      performanceTotal: 0,
    } satisfies MutableCupStat;
    stat.appearances += 1;
    if (cleanSheet && (player.position === "GK" || player.position === "DEF")) stat.cleanSheets += 1;
    stat.performanceTotal += 6.05 + resultBonus + (cleanSheet && (player.position === "GK" || player.position === "DEF") ? 0.18 : 0);
    stats.set(key, stat);
  };
  for (const [matchIndex, tie] of matches.entries()) {
    const homeRoster = (rosters.get(tie.homeClubId) ?? []).filter((player) => player.shirtNumber <= 11);
    const awayRoster = (rosters.get(tie.awayClubId) ?? []).filter((player) => player.shirtNumber <= 11);
    const homeClub = entrantById.get(tie.homeClubId)!;
    const awayClub = entrantById.get(tie.awayClubId)!;
    const resultBonus = 0.38;
    for (const player of homeRoster) addAppearance(player, homeClub, tie.awayGoals === 0, tie.winnerClubId === tie.homeClubId ? resultBonus : -0.12);
    for (const player of awayRoster) addAppearance(player, awayClub, tie.homeGoals === 0, tie.winnerClubId === tie.awayClubId ? resultBonus : -0.12);
    const scoreSide = (roster: HistoricalPlayerSeasonStat[], club: HistoricalCupSeason["entrants"][number], goals: number) => {
      if (!roster.length) return;
      const roll = random(hash(`${country}:${season}:${competition}:${matchIndex}:${club.clubId}:cup-player-events`));
      for (let goal = 0; goal < goals; goal += 1) {
        const scorer = chooseHistoricalPlayer(roster, roll, "scorer");
        const scorerStat = stats.get(`${club.clubId}:${scorer.shirtNumber}`);
        if (scorerStat) {
          scorerStat.goals += 1;
          scorerStat.performanceTotal += 0.62;
        }
        if (roll() < 0.84) {
          const assister = chooseHistoricalPlayer(roster, roll, "assister", scorer.shirtNumber);
          const assisterStat = stats.get(`${club.clubId}:${assister.shirtNumber}`);
          if (assisterStat) {
            assisterStat.assists += 1;
            assisterStat.performanceTotal += 0.28;
          }
        }
      }
    };
    scoreSide(homeRoster, homeClub, tie.homeGoals);
    scoreSide(awayRoster, awayClub, tie.awayGoals);
  }
  return [...stats.values()].map(({ performanceTotal, ...stat }) => ({
    ...stat,
    performanceScore: Math.max(35, Math.min(99, Math.round(performanceTotal / Math.max(1, stat.appearances) * 10))),
  }));
}

function selectHistoricalCupAwards(cup: Pick<HistoricalCupSeason, "season" | "country" | "playerStats">, continentalName?: string): HistoricalCupAward[] {
  const awards: HistoricalCupAward[] = [];
  const addTiedLeaders = (
    award: HistoricalCupAward["award"],
    candidates: HistoricalCupPlayerStat[],
    compare: (first: HistoricalCupPlayerStat, second: HistoricalCupPlayerStat) => number,
  ) => {
    const ordered = [...candidates].sort((first, second) => compare(second, first) || first.playerName.localeCompare(second.playerName) || first.playerId.localeCompare(second.playerId));
    const best = ordered[0];
    if (!best) return;
    for (const player of ordered) {
      if (compare(player, best) !== 0) break;
      awards.push({ ...player, id: `${cup.season}:${continentalName ?? cup.country}:${award}:${player.playerId}`, award });
    }
  };
  addTiedLeaders(continentalName ? "Continental Cup Golden Boot" : "National Cup Golden Boot", cup.playerStats.filter((player) => player.goals > 0), (first, second) => first.goals - second.goals);
  addTiedLeaders(continentalName ? "Continental Cup Player of the Tournament" : "National Cup Player of the Tournament", cup.playerStats.filter((player) => player.appearances >= 2), (first, second) => first.performanceScore - second.performanceScore);
  addTiedLeaders(continentalName ? "Continental Cup Goalkeeper of the Tournament" : "National Cup Goalkeeper of the Tournament", cup.playerStats.filter((player) => player.position === "GK"), (first, second) => first.cleanSheets * 100 + first.performanceScore - second.cleanSheets * 100 - second.performanceScore);
  return awards;
}

function continentalCompetitionName(continent: WorldContinent, europeanTier = 0) {
  if (continent === "Europe" && europeanTier === 1) return "The Club Continental Shield";
  if (continent === "Europe" && europeanTier === 2) return "The Club Conference Cup";
  const names: Record<WorldContinent, string> = {
    Europe: "The Club Champions Cup",
    Asia: "The Club Asian Champions Cup",
    Africa: "The Club African Champions Cup",
    "North America": "The Club Northern Champions Cup",
    "South America": "The Club Southern Champions Cup",
    Oceania: "The Club Pacific Champions Cup",
  };
  return names[continent];
}

function simulateHistoricalContinentalCup(
  continent: WorldContinent,
  season: number,
  leagueArchives: PreCareerLeagueArchive[],
  leagues: LeagueDefinition[],
  allTeams: Map<string, HistoricalClubSeed>,
  europeanTier = 0,
  excludedClubIds: ReadonlySet<string> = new Set(),
): HistoricalContinentalSeason {
  const allLeagueDefinitions = new Map([...ENGLISH_LEAGUES, ...WORLD_LEAGUES].map((league) => [league.id, league]));
  const topLeagueByCountry = new Map<string, LeagueDefinition>();
  for (const league of [...ENGLISH_LEAGUES, ...WORLD_LEAGUES].filter((item) => item.tier === 1)) topLeagueByCountry.set(league.country, league);
  const activeTopLeagueByCountry = new Map(leagues.filter((league) => league.tier === 1 && league.country).map((league) => [league.country, league]));
  const champions = new Map<string, string>();
  for (const archive of leagueArchives) {
    const definition = allLeagueDefinitions.get(archive.leagueId);
    if (definition?.tier === 1 && archive.table[0]) champions.set(archive.country, archive.table[0].clubId);
  }

  const countryPools = new Map<string, { team: HistoricalClubSeed; power: number }[]>();
  const continentCountries = WORLD_COUNTRIES.filter((entry) => entry.continent === continent).map((entry) => entry.country);
  for (const country of continentCountries) {
    const topLeague = topLeagueByCountry.get(country);
    if (!topLeague) continue;
    const activeTopLeague = activeTopLeagueByCountry.get(country);
    const activeArchive = activeTopLeague ? leagueArchives.find((archive) => archive.leagueId === activeTopLeague.id) : undefined;
    const activeClubIds = activeArchive?.table.map((row) => row.clubId);
    const candidateTeams = activeClubIds
      ? activeClubIds.flatMap((id) => {
        const source = allTeams.get(id);
        return source ? [{ ...source, leagueId: topLeague.id }] : [];
      })
      : [...allTeams.values()].filter((team) => team.country === country && team.leagueId === topLeague.id);
    const candidates = candidateTeams.filter(team => !excludedClubIds.has(team.id)).map((team) => ({ team, power: formScore(team, topLeague, season) }))
      .sort((first, second) => second.power - first.power || first.team.id.localeCompare(second.team.id));
    if (candidates.length) countryPools.set(country, candidates);
  }

  const representativeByCountry = [...countryPools.entries()].flatMap(([country, candidates]) => {
    const championId = champions.get(country);
    const nationalChampion = championId ? candidates.find((entry) => entry.team.id === championId) : undefined;
    const representative = nationalChampion ?? candidates[0];
    return representative ? [{ ...representative, entryRoute: nationalChampion ? "National champion" as const : "Continental ranking" as const }] : [];
  }).sort((first, second) => second.power - first.power || first.team.id.localeCompare(second.team.id));
  const selected = representativeByCountry.slice(0, 32);
  const selectedIds = new Set(selected.map((entry) => entry.team.id));
  const remainingRanked = [...countryPools.values()].flat().filter((entry) => !selectedIds.has(entry.team.id))
    .sort((first, second) => second.power - first.power || first.team.id.localeCompare(second.team.id));
  for (const entry of remainingRanked) {
    if (selected.length >= 32) break;
    selected.push({ ...entry, entryRoute: "Continental ranking" });
  }
  if (selected.length !== 32) throw new Error(`${continent} historical continental cup needs 32 seeded clubs, found ${selected.length}.`);

  const powerByClub = new Map([...countryPools.values()].flat().map((entry) => [entry.team.id, entry.power]));
  const entrants = selected.map(({ team, entryRoute }) => ({ clubId: team.id, clubName: team.name, country: team.country, leagueId: team.leagueId, entryRoute }));
  let remaining = selected.map((entry) => entry.team.id);
  const matches: HistoricalCupTie[] = [];
  let round = 0;
  while (remaining.length > 1) {
    round += 1;
    const shuffled = [...remaining];
    const draw = random(hash(`${continent}:${season}:continental-crown:${europeanTier}:draw:${round}`));
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(draw() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    const winners: string[] = [];
    const roundName = cupRoundName(remaining.length, false);
    for (let index = 0; index < shuffled.length; index += 2) {
      const flipHome = draw() < 0.5;
      const homeClubId = flipHome ? shuffled[index + 1] : shuffled[index];
      const awayClubId = flipHome ? shuffled[index] : shuffled[index + 1];
      const fixture: HistoryFixture = { season, round, homeId: homeClubId, awayId: awayClubId, leagueId: `historic-continental-${continent.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` };
      const { homeGoals, awayGoals } = matchGoals(powerByClub.get(homeClubId) ?? 30, powerByClub.get(awayClubId) ?? 30, fixture, fixture.leagueId);
      let winnerClubId = homeGoals > awayGoals ? homeClubId : awayGoals > homeGoals ? awayClubId : "";
      let homePenalties: number | undefined;
      let awayPenalties: number | undefined;
      if (!winnerClubId) {
        const penaltyRoll = random(hash(`${continent}:${season}:continental-crown:${europeanTier}:${round}:${homeClubId}:${awayClubId}:pens`));
        const homeWins = penaltyRoll() < 1 / (1 + Math.exp(-((powerByClub.get(homeClubId) ?? 30) - (powerByClub.get(awayClubId) ?? 30)) / 18));
        const losingScore = 2 + Math.floor(penaltyRoll() * 3);
        const winningScore = losingScore + 1 + Math.floor(penaltyRoll() * 2);
        homePenalties = homeWins ? winningScore : losingScore;
        awayPenalties = homeWins ? losingScore : winningScore;
        winnerClubId = homeWins ? homeClubId : awayClubId;
      }
      matches.push({ round, roundName, homeClubId, awayClubId, homeGoals, awayGoals, winnerClubId, ...(homePenalties !== undefined ? { homePenalties, awayPenalties } : {}) });
      winners.push(winnerClubId);
    }
    remaining = winners;
  }
  const final = matches.at(-1)!;
  const winnerClubId = final.winnerClubId;
  const runnerUpClubId = final.homeClubId === winnerClubId ? final.awayClubId : final.homeClubId;
  const teamById = new Map([...allTeams, ...selected.map((entry) => [entry.team.id, entry.team] as const)]);
  const competition = continentalCompetitionName(continent, europeanTier);
  const playerStats = simulateHistoricalCupPlayerStats(season, continent, competition, entrants, matches, leagueArchives);
  return {
    season,
    continent,
    competition,
    format: "32-club knockout",
    entrants,
    matches,
    winnerClubId,
    winnerClubName: teamById.get(winnerClubId)!.name,
    runnerUpClubId,
    runnerUpClubName: teamById.get(runnerUpClubId)!.name,
    final,
    playerStats,
    awards: selectHistoricalCupAwards({ season, country: continent, playerStats }, competition),
  };
}

function archiveMovementMatches(previous: Map<LeagueId, string[]>, next: Map<LeagueId, string[]>, records: PreCareerLeagueArchive[], edges: MovementEdge[]) {
  const byLeague = new Map(records.map((record) => [record.leagueId, record]));
  const moved = new Map<LeagueId, string[]>();
  for (const [leagueId, ids] of previous) moved.set(leagueId, [...ids]);
  for (const edge of edges) {
    const up = byLeague.get(edge.lower)?.promotedClubIds ?? [];
    const down = byLeague.get(edge.upper)?.relegationRoutes.filter((route) => route.leagueId === edge.lower).map((route) => route.clubId) ?? [];
    if (up.length !== edge.places || down.length !== edge.places || new Set([...up, ...down]).size !== up.length + down.length) return `movement count mismatch at ${edge.upper}/${edge.lower}: ${up.length} up and ${down.length} down; expected ${edge.places}`;
    moved.set(edge.lower, (moved.get(edge.lower) ?? []).filter((id) => !up.includes(id)).concat(down));
    moved.set(edge.upper, (moved.get(edge.upper) ?? []).filter((id) => !down.includes(id)).concat(up));
  }
  return [...next].map(([leagueId]) => {
    const expected = [...(next.get(leagueId) ?? [])].sort((first, second) => first.localeCompare(second));
    const actual = [...(moved.get(leagueId) ?? [])].sort((first, second) => first.localeCompare(second));
    return JSON.stringify(actual) === JSON.stringify(expected) ? null : `membership mismatch in ${leagueId}: expected ${expected.length}, got ${actual.length} (missing ${expected.filter((id) => !actual.includes(id)).join(",")}; extra ${actual.filter((id) => !expected.includes(id)).join(",")})`;
  }).find((problem) => problem !== null) ?? null;
}

function summarize(archives: PreCareerLeagueArchive[], cups: HistoricalCupSeason[], continentals: HistoricalContinentalSeason[], seed: PreCareerHistorySeed): HistoricalClubImpact[] {
  const profile = new Map<string, { seasons: number; positionScore: number; titles: number; cupTitles: number; continentalTitles: number; promotions: number; relegations: number; closeRivals: Map<string, number> }>();
  for (const record of archives) {
    const size = record.table.length;
    for (const row of record.table) {
      const current = profile.get(row.clubId) ?? { seasons: 0, positionScore: 0, titles: 0, cupTitles: 0, continentalTitles: 0, promotions: 0, relegations: 0, closeRivals: new Map<string, number>() };
      current.seasons += 1;
      current.positionScore += size > 1 ? (size - row.position) / (size - 1) : 0.5;
      current.titles += row.position === 1 ? 1 : 0;
      current.promotions += row.promoted ? 1 : 0;
      current.relegations += row.relegated ? 1 : 0;
      profile.set(row.clubId, current);
    }
    const final = record.playoffResults?.at(-1);
    if (final) {
      const first = profile.get(final.homeClubId);
      const second = profile.get(final.awayClubId);
      if (first) first.closeRivals.set(final.awayClubId, (first.closeRivals.get(final.awayClubId) ?? 0) + 3);
      if (second) second.closeRivals.set(final.homeClubId, (second.closeRivals.get(final.homeClubId) ?? 0) + 3);
    }
    const byPosition = [...record.table].sort((first, second) => first.position - second.position);
    for (let index = 0; index < byPosition.length; index += 1) for (let distance = 1; distance <= 2; distance += 1) {
      const rival = byPosition[index + distance];
      if (!rival) continue;
      const row = profile.get(byPosition[index].clubId);
      const other = profile.get(rival.clubId);
      if (row) row.closeRivals.set(rival.clubId, (row.closeRivals.get(rival.clubId) ?? 0) + 1);
      if (other) other.closeRivals.set(byPosition[index].clubId, (other.closeRivals.get(byPosition[index].clubId) ?? 0) + 1);
    }
  }
  for (const cup of cups) {
    const winner = profile.get(cup.winnerClubId);
    if (winner) winner.cupTitles += 1;
    const first = profile.get(cup.final.homeClubId);
    const second = profile.get(cup.final.awayClubId);
    if (first) first.closeRivals.set(cup.final.awayClubId, (first.closeRivals.get(cup.final.awayClubId) ?? 0) + 3);
    if (second) second.closeRivals.set(cup.final.homeClubId, (second.closeRivals.get(cup.final.homeClubId) ?? 0) + 3);
  }
  for (const competition of continentals) {
    const winner = profile.get(competition.winnerClubId);
    if (winner) winner.continentalTitles += 1;
    const first = profile.get(competition.final.homeClubId);
    const second = profile.get(competition.final.awayClubId);
    if (first) first.closeRivals.set(competition.final.awayClubId, (first.closeRivals.get(competition.final.awayClubId) ?? 0) + 4);
    if (second) second.closeRivals.set(competition.final.homeClubId, (second.closeRivals.get(competition.final.homeClubId) ?? 0) + 4);
  }
  const source = new Map(seed.teams.map((team) => [team.id, team]));
  return [...profile.entries()].flatMap(([clubId, values]) => {
    const team = source.get(clubId);
    if (!team) return [];
    const averageFinish = values.seasons ? values.positionScore / values.seasons : 0.5;
    const reputationChange = Math.max(-6, Math.min(8, Math.round((averageFinish - 0.5) * 10 + values.titles * 0.16 + values.cupTitles * 0.22 + values.continentalTitles * 0.3 + values.promotions * 0.12 - values.relegations * 0.16)));
    const historicRivals = [...values.closeRivals.entries()].sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0])).slice(0, 2).map(([id]) => id);
    return [{ clubId, reputationChange, seasons: values.seasons, titles: values.titles, cupTitles: values.cupTitles, continentalTitles: values.continentalTitles, promotions: values.promotions, relegations: values.relegations, averageFinish, historicRivals }];
  });
}

function stitchHistoricalPlayerCareers(archives: PreCareerLeagueArchive[]) {
  const previousByClubShirt = new Map<string, HistoricalPlayerSeasonStat>();
  const totalsByPlayer = new Map<string, { seasons: number; appearances: number; goals: number; assists: number; cleanSheets: number }>();
  const countryByClub = new Map(archives.flatMap((archive) => archive.table.map((row) => [row.clubId, archive.country] as const)));
  const seasons = [...new Set(archives.map((archive) => archive.season))].sort((first, second) => first - second);
  for (const season of seasons) {
    const currentByClubShirt = new Map<string, HistoricalPlayerSeasonStat>();
    const usedThisSeason = new Set<string>();
    const seasonArchives = archives.filter((archive) => archive.season === season);
    const slots = seasonArchives.flatMap((archive) => archive.playerStats.map((player) => ({ archive, player, slot: `${player.clubId}:${player.shirtNumber}`, previous: previousByClubShirt.get(`${player.clubId}:${player.shirtNumber}`) })));
    const retained = new Set<string>();
    const transferred = new Set<string>();
    for (const { player, slot, previous } of slots) {
      if (!previous || previous.age >= 40) continue;
      const agePenalty = Math.max(0, previous.age - 31) * 0.08;
      const retention = (player.shirtNumber <= 11 ? 0.78 : 0.57) - agePenalty;
      if (random(hash(`${previous.id}:${season}:historic-retention`))() >= retention || usedThisSeason.has(previous.id)) continue;
      player.id = previous.id;
      player.name = previous.name;
      player.age = previous.age + 1;
      player.country = previous.country;
      retained.add(slot);
      usedThisSeason.add(previous.id);
    }

    const transferPoolByCountryPosition = new Map<string, HistoricalPlayerSeasonStat[]>();
    for (const previous of previousByClubShirt.values()) {
      if (usedThisSeason.has(previous.id) || previous.age > 35) continue;
      const country = countryByClub.get(previous.clubId);
      if (!country) continue;
      const key = `${country}:${previous.position}`;
      transferPoolByCountryPosition.set(key, [...(transferPoolByCountryPosition.get(key) ?? []), previous]);
    }
    for (const [key, players] of transferPoolByCountryPosition) {
      transferPoolByCountryPosition.set(key, [...players].sort((first, second) => hash(`${first.id}:${season}:historic-market-order`) - hash(`${second.id}:${season}:historic-market-order`)));
    }

    const archivePlayersBySlot = new Map<PreCareerLeagueArchive, Map<string, HistoricalPlayerSeasonStat>>();
    for (const { archive, player, slot, previous } of slots) {
      if (!retained.has(slot)) {
        const pool = transferPoolByCountryPosition.get(`${archive.country}:${player.position}`) ?? [];
        const wantsMove = random(hash(`${player.id}:${season}:historic-transfer-interest`))() < 0.22;
        if (wantsMove && pool.length) {
          const start = hash(`${player.id}:${season}:historic-transfer-target`) % pool.length;
          for (let offset = 0; offset < pool.length; offset += 1) {
            const candidate = pool[(start + offset) % pool.length];
            if (candidate.clubId === player.clubId || usedThisSeason.has(candidate.id) || countryByClub.get(candidate.clubId) !== archive.country) continue;
            player.id = candidate.id;
            player.name = candidate.name;
            player.age = candidate.age + 1;
            player.country = candidate.country;
            transferred.add(slot);
            usedThisSeason.add(candidate.id);
            break;
          }
        }
        if (player.id === previous?.id || !usedThisSeason.has(player.id)) {
          const debutAge = 17 + (hash(`${player.id}:${season}:historic-debut-age`) % 14);
          player.age = debutAge;
        }
      }
      if (usedThisSeason.has(player.id) && !retained.has(slot) && previous?.id === player.id) {
        throw new Error(`Historic player ${player.id} remained at the same club without a valid retention in season ${season}.`);
      }
      if (usedThisSeason.has(player.id) && retained.has(slot) && previous?.id !== player.id) {
        throw new Error(`Historic player ${player.id} was retained into a different club slot in season ${season}.`);
      }
      const idWasReserved = retained.has(slot) || transferred.has(slot);
      if (idWasReserved) {
        if (!usedThisSeason.has(player.id)) throw new Error(`Historic player ${player.id} was not reserved for season ${season}.`);
      } else {
        if (usedThisSeason.has(player.id)) throw new Error(`Historic player ${player.id} appears twice in season ${season}.`);
        usedThisSeason.add(player.id);
      }
      const totals = totalsByPlayer.get(player.id) ?? { seasons: 0, appearances: 0, goals: 0, assists: 0, cleanSheets: 0 };
      totals.seasons += 1;
      totals.appearances += player.appearances;
      totals.goals += player.goals;
      totals.assists += player.assists;
      totals.cleanSheets += player.cleanSheets;
      totalsByPlayer.set(player.id, totals);
      player.careerSeasons = totals.seasons;
      player.careerAppearances = totals.appearances;
      player.careerGoals = totals.goals;
      player.careerAssists = totals.assists;
      player.careerCleanSheets = totals.cleanSheets;
      currentByClubShirt.set(slot, player);
      const archivePlayersByClubShirt = archivePlayersBySlot.get(archive) ?? new Map<string, HistoricalPlayerSeasonStat>();
      archivePlayersByClubShirt.set(slot, player);
      archivePlayersBySlot.set(archive, archivePlayersByClubShirt);
    }
    for (const archive of seasonArchives) {
      const archivePlayersByClubShirt = archivePlayersBySlot.get(archive) ?? new Map<string, HistoricalPlayerSeasonStat>();
      archive.playerAwards = archive.playerAwards.map((award) => {
        const player = archivePlayersByClubShirt.get(`${award.clubId}:${award.shirtNumber}`);
        return player ? { ...award, playerId: player.id, playerName: player.name, goals: player.goals, assists: player.assists, cleanSheets: player.cleanSheets, performanceScore: player.performanceScore } : award;
      });
    }
    for (const [slot, player] of currentByClubShirt) previousByClubShirt.set(slot, player);
  }
}

function stitchHistoricalCupPlayerRecords(cups: HistoricalCupSeason[], archives: PreCareerLeagueArchive[], continentals: HistoricalContinentalSeason[]) {
  const playersBySeason = new Map<number, Map<string, HistoricalPlayerSeasonStat>>();
  for (const archive of archives) {
    const players = playersBySeason.get(archive.season) ?? new Map<string, HistoricalPlayerSeasonStat>();
    for (const player of archive.playerStats) players.set(`${player.clubId}:${player.shirtNumber}`, player);
    playersBySeason.set(archive.season, players);
  }
  for (const cup of [...cups, ...continentals]) {
    const playersByClubShirt = playersBySeason.get(cup.season)!;
    cup.playerStats = (cup.playerStats ?? []).map((record) => {
      const player = playersByClubShirt.get(`${record.clubId}:${record.shirtNumber}`);
      if (!player) return record;
      return { ...record, playerId: player.id, playerName: player.name, position: player.position };
    });
    cup.awards = selectHistoricalCupAwards({ season: cup.season, country: "country" in cup ? cup.country : cup.continent, playerStats: cup.playerStats }, "continent" in cup ? cup.competition : undefined);
  }
}

function stitchHistoricalTeamOfSeasonPlayers(archives: PreCareerLeagueArchive[]) {
  for (const archive of archives) {
    const playersByClubShirt = new Map(archive.playerStats.map((player) => [player.clubId + ":" + player.shirtNumber, player] as const));
    archive.teamOfSeason = archive.teamOfSeason.flatMap((selected) => {
      if (selected.shirtNumber === undefined) return [selected];
      const player = playersByClubShirt.get(selected.clubId + ":" + selected.shirtNumber);
      return player ? [{
        ...selected,
        playerId: player.id,
        playerName: player.name,
        age: player.age,
        appearances: player.appearances,
        goals: player.goals,
        assists: player.assists,
        cleanSheets: player.cleanSheets,
        performanceScore: player.performanceScore,
      }] : [];
    });
  }
}

function generate(seed: PreCareerHistorySeed): { archives: PreCareerLeagueArchive[]; cups: HistoricalCupSeason[]; continentals: HistoricalContinentalSeason[]; impacts: HistoricalClubImpact[] } {
  const teams = new Map(seed.teams.map((team) => [team.id, { ...team }]));
  const allTeams = new Map<string, HistoricalClubSeed>();
  for (const club of ENGLISH_CLUB_SEEDS) allTeams.set(club.short, { id: club.short, name: club.name, leagueId: club.leagueId, country: "England", region: club.region, reputation: club.reputation });
  for (const club of WORLD_CLUB_SEEDS) allTeams.set(club.short, { id: club.short, name: club.name, leagueId: club.leagueId, country: club.country, region: club.region, reputation: club.reputation });
  for (const [id, team] of teams) allTeams.set(id, team);
  const seededLeagues = new Set(seed.teams.map((team) => team.leagueId));
  const includesEngland = seed.teams.some((team) => team.country === "England");
  const definitions = [...(includesEngland ? ENGLISH_LEAGUES : []), ...WORLD_LEAGUES.filter((league) => seededLeagues.has(league.id))];
  if (includesEngland) {
    for (const league of HISTORICAL_REGIONAL_LEAGUES) {
      definitions.push(league);
      makeRegionalTeams(teams, league.id);
    }
  }
  const activeLeagueIds = new Set(definitions.filter((league) => league.country === "England" || seededLeagues.has(league.id)).map((league) => league.id));
  const leagues = definitions.filter((league) => activeLeagueIds.has(league.id));
  const edges = movementEdges(leagues, activeLeagueIds);
  const countries = [...new Set(seed.teams.map((team) => team.country))].sort((first, second) => first.localeCompare(second));
  const membership = new Map<LeagueId, string[]>();
  for (const league of leagues) {
    const ids = league.id.startsWith("historic-regional-")
      ? [...teams.values()].filter((team) => team.leagueId === league.id).map((team) => team.id)
      : seed.teams.filter((team) => team.leagueId === league.id).map((team) => team.id);
    if (ids.length !== league.clubs) throw new Error(`Historical seed has ${ids.length}/${league.clubs} clubs in ${league.name}.`);
    membership.set(league.id, sortedIds(teams, ids));
  }
  const archives: PreCareerLeagueArchive[] = [];
  const cups: HistoricalCupSeason[] = [];
  const continentals: HistoricalContinentalSeason[] = [];
  for (let yearBack = 0; yearBack < 30; yearBack += 1) {
    const season = -yearBack;
    const next = new Map([...membership.entries()].map(([leagueId, ids]) => [leagueId, [...ids]]));
    const incoming = allocateCurrentMovers(next, edges, teams, season);
    const previous = new Map([...next.entries()].map(([leagueId, ids]) => [leagueId, [...ids]]));
    const promotedFuture = new Map<LeagueId, string[]>();
    const relegatedFuture = new Map<LeagueId, string[]>();
    const relegationRoutes = new Map<LeagueId, { clubId: string; leagueId: LeagueId }[]>();
    const promotedOffsets = new Map<LeagueId, number>();
    for (const edge of edges) {
      const candidates = incoming.promotedEntrants.get(edge.upper) ?? [];
      const offset = promotedOffsets.get(edge.upper) ?? 0;
      const promotedIds = candidates.slice(offset, offset + edge.places);
      promotedOffsets.set(edge.upper, offset + edge.places);
      const relegatedIds = incoming.relegatedEntrants.get(edge.lower) ?? [];
      promotedFuture.set(edge.lower, [...(promotedFuture.get(edge.lower) ?? []), ...promotedIds]);
      relegatedFuture.set(edge.upper, [...(relegatedFuture.get(edge.upper) ?? []), ...relegatedIds]);
      relegationRoutes.set(edge.upper, [...(relegationRoutes.get(edge.upper) ?? []), ...relegatedIds.map((clubId) => ({ clubId, leagueId: edge.lower }))]);
      previous.set(edge.upper, (previous.get(edge.upper) ?? []).filter((id) => !promotedIds.includes(id)).concat(relegatedIds));
      previous.set(edge.lower, (previous.get(edge.lower) ?? []).filter((id) => !relegatedIds.includes(id)).concat(promotedIds));
    }
    for (const league of leagues) {
      const ids = sortedIds(teams, previous.get(league.id) ?? []);
      if (ids.length !== league.clubs) throw new Error(`Historical movement changed ${league.name} to ${ids.length} clubs.`);
      previous.set(league.id, ids);
    }
    const seasonArchives = leagues.map((league) => simulateLeague(league, previous.get(league.id) ?? [], promotedFuture.get(league.id) ?? [], relegatedFuture.get(league.id) ?? [], relegationRoutes.get(league.id) ?? [], teams, season));
    const movementProblem = archiveMovementMatches(previous, next, seasonArchives, edges);
    if (movementProblem) throw new Error(`Historical promotion/relegation ledger does not reconcile for season ${season}: ${movementProblem}.`);
    archives.push(...seasonArchives);
    for (const country of countries) {
      const cup = simulateHistoricalCup(country, season, previous, leagues, teams, seasonArchives);
      if (cup) cups.push(cup);
    }
    for (const continent of [...new Set(WORLD_COUNTRIES.map((country) => country.continent))]) {
      const qualified = new Set<string>();
      for (let tier = 0; tier < (continent === "Europe" ? 3 : 1); tier++) {
        const competition = simulateHistoricalContinentalCup(continent, season, seasonArchives, leagues, allTeams, tier, qualified);
        continentals.push(competition);
        competition.entrants.forEach(entrant => qualified.add(entrant.clubId));
      }
    }
    membership.clear();
    for (const [leagueId, ids] of previous) membership.set(leagueId, ids);
  }
  stitchHistoricalPlayerCareers(archives);
  stitchHistoricalTeamOfSeasonPlayers(archives);
  stitchHistoricalCupPlayerRecords(cups, archives, continentals);
  return { archives, cups, continentals, impacts: summarize(archives, cups, continentals, seed) };
}

export function getPreCareerLeagueHistory(seed: PreCareerHistorySeed | undefined, leagueId?: LeagueId) {
  if (!seed || seed.version !== 1 || !Array.isArray(seed.teams) || seed.teams.length < 2) return [];
  let selectedSeed = seed;
  if (leagueId && !seed.teams.some((team) => team.leagueId === leagueId)) {
    const definition = WORLD_LEAGUES.find((league) => league.id === leagueId) ?? HISTORICAL_REGIONAL_LEAGUES.find((league) => league.id === leagueId);
    if (!definition) return [];
    const fallback = staticCountryHistorySeed(definition.country);
    if (!fallback) return [];
    selectedSeed = fallback;
  }
  const key = baselineKey(selectedSeed);
  let generated = historyCache.get(key);
  if (!generated) {
    generated = generate(selectedSeed);
    historyCache.set(key, generated);
  }
  return leagueId ? generated.archives.filter((record) => record.leagueId === leagueId) : generated.archives;
}

export function getPreCareerCountryHistory(seed: PreCareerHistorySeed | undefined, country: string) {
  if (!seed || seed.version !== 1 || !Array.isArray(seed.teams) || seed.teams.length < 2) return [];
  let selectedSeed = seed;
  if (!seed.teams.some((team) => team.country === country)) {
    const fallback = staticCountryHistorySeed(country);
    if (!fallback) return [];
    selectedSeed = fallback;
  }
  const key = baselineKey(selectedSeed);
  let generated = historyCache.get(key);
  if (!generated) {
    generated = generate(selectedSeed);
    historyCache.set(key, generated);
  }
  return generated.archives.filter((record) => record.country === country).sort((first, second) => second.season - first.season || first.leagueId.localeCompare(second.leagueId));
}

export function getPreCareerCupHistory(seed: PreCareerHistorySeed | undefined, country?: string) {
  if (!seed || seed.version !== 1 || !Array.isArray(seed.teams) || seed.teams.length < 2) return [];
  let selectedSeed = seed;
  if (country && !seed.teams.some((team) => team.country === country)) {
    const fallback = staticCountryHistorySeed(country);
    if (!fallback) return [];
    selectedSeed = fallback;
  }
  const key = baselineKey(selectedSeed);
  let generated = historyCache.get(key);
  if (!generated) {
    generated = generate(selectedSeed);
    historyCache.set(key, generated);
  }
  const history = country ? generated.cups.filter((record) => record.country === country) : generated.cups;
  return [...history].sort((first, second) => second.season - first.season || first.country.localeCompare(second.country));
}

/** Derive the season opener from the preceding season's actual league and cup ledgers. */
export function getHistoricalChampionsShield(
  season: number, league: Pick<PreCareerLeagueArchive, "table">,
  cup: Pick<HistoricalCupSeason, "winnerClubId"> | undefined,
  teams: ReadonlyMap<string, HistoricalClubSeed>,
): HistoricalCupTie | null {
  const champion = league.table[0]?.clubId;
  const challenger = cup?.winnerClubId && cup.winnerClubId !== champion ? cup.winnerClubId : league.table[1]?.clubId;
  if (!champion || !challenger || champion === challenger) return null;
  const home = teams.get(champion), away = teams.get(challenger);
  if (!home || !away) return null;
  const fixture: HistoryFixture = { season, round: 1, homeId: champion, awayId: challenger, leagueId: "historic-champions-shield" };
  const { homeGoals, awayGoals } = matchGoals(home.reputation * .34, away.reputation * .34, fixture, fixture.leagueId);
  let winnerClubId = homeGoals > awayGoals ? champion : awayGoals > homeGoals ? challenger : "";
  if (winnerClubId) return { round: 1, roundName: "Final", homeClubId: champion, awayClubId: challenger, homeGoals, awayGoals, winnerClubId };
  const roll = random(hash(["champions-shield", season, champion, challenger, "pens"].join(":")));
  const homeWins = roll() < 1 / (1 + Math.exp(-(home.reputation - away.reputation) / 18));
  const losing = 2 + Math.floor(roll() * 3), winning = losing + 1 + Math.floor(roll() * 2);
  winnerClubId = homeWins ? champion : challenger;
  return { round: 1, roundName: "Final", homeClubId: champion, awayClubId: challenger, homeGoals, awayGoals, winnerClubId,
    homePenalties: homeWins ? winning : losing, awayPenalties: homeWins ? losing : winning };
}
export function getPreCareerChampionsShields(seed: PreCareerHistorySeed | undefined) {
  if (!seed || seed.version !== 1) return [];
  const archives = getPreCareerCountryHistory(seed, "England").filter(item => item.leagueId === "premier");
  const cups = getPreCareerCupHistory(seed, "England");
  const teams = new Map<string, HistoricalClubSeed>([
    ...ENGLISH_CLUB_SEEDS.map(club => [club.short, { id: club.short, name: club.name, leagueId: club.leagueId, country: "England", region: club.region, reputation: club.reputation }] as const),
    ...seed.teams.map(club => [club.id, club] as const),
  ]);
  // Historical regional clubs can earn promotion into the top division.
  // Resolve their identity from the same archived table used for qualification.
  for (const archive of getPreCareerCountryHistory(seed, "England")) {
    for (const row of archive.table) if (!teams.has(row.clubId)) teams.set(row.clubId, {
      id: row.clubId, name: row.club, leagueId: archive.leagueId, country: archive.country,
      region: "National", reputation: Math.max(25, 58 - row.position)
    });
  }
  return archives.flatMap(archive =>{
    const final = getHistoricalChampionsShield(archive.season + 1, archive, cups.find(cup => cup.season === archive.season), teams);
    if (!final) return [];
    const runnerUpClubId = final.winnerClubId === final.homeClubId ? final.awayClubId : final.homeClubId;
    return [{ season: archive.season + 1, competition: "The Club Champions Shield", final, winnerClubId: final.winnerClubId, runnerUpClubId,
      winnerClubName: teams.get(final.winnerClubId)!.name, runnerUpClubName: teams.get(runnerUpClubId)!.name }];
  });
}

export function getPreCareerContinentalHistory(seed: PreCareerHistorySeed | undefined, continent?: WorldContinent) {
  if (!seed || seed.version !== 1 || !Array.isArray(seed.teams) || seed.teams.length < 2) return [];
  const key = baselineKey(seed);
  let generated = historyCache.get(key);
  if (!generated) {
    generated = generate(seed);
    historyCache.set(key, generated);
  }
  const history = continent ? generated.continentals.filter((record) => record.continent === continent) : generated.continentals;
  return [...history].sort((first, second) => second.season - first.season || first.continent.localeCompare(second.continent));
}

export function getPreCareerPlayerSeason(seed: PreCareerHistorySeed | undefined, playerId: string): PreCareerPlayerSeason | null {
  if (!playerId.startsWith("history-player-")) return null;
  const dossierFrom = (archives: PreCareerLeagueArchive[]) => {
    const seasons = archives.flatMap((archive) => {
      const player = archive.playerStats.find((entry) => entry.id === playerId);
      if (!player) return [];
      const year = 2026 + archive.season - 1;
      return [{ player, archive, season: archive.season, yearLabel: `${year}/${String(year + 1).slice(-2)}`, leagueId: archive.leagueId, leagueName: archive.leagueName }];
    }).sort((first, second) => first.season - second.season);
    const latest = seasons.at(-1);
    if (!latest) return null;
    const careerHistory = seasons.map(({ player, archive, season, yearLabel, leagueId, leagueName }) => ({
      season,
      yearLabel,
      clubId: player.clubId,
      clubName: player.clubName,
      country: archive.country,
      leagueId,
      leagueName,
      age: player.age,
      appearances: player.appearances,
      goals: player.goals,
      assists: player.assists,
      cleanSheets: player.cleanSheets,
    }));
    const cupHistory = [...getPreCareerCupHistory(seed, latest.archive.country), ...getPreCareerContinentalHistory(seed)]
      .flatMap((cup) => (cup.playerStats ?? []).filter((player) => player.playerId === playerId))
      .sort((first, second) => second.season - first.season || first.competition.localeCompare(second.competition));
    return { ...latest.player, season: latest.season, yearLabel: latest.yearLabel, leagueId: latest.leagueId, leagueName: latest.leagueName, careerHistory, cupHistory };
  };
  const local = dossierFrom(getPreCareerLeagueHistory(seed));
  if (local) return local;
  const nameIndex = Number(playerId.slice("history-player-".length));
  if (!Number.isInteger(nameIndex) || nameIndex < HISTORICAL_PLAYER_NAME_INDEX_BASE) return null;
  const indexAcrossRoster = Math.floor((nameIndex - HISTORICAL_PLAYER_NAME_INDEX_BASE) / HISTORICAL_ROSTER_SIZE);
  const clubIndex = indexAcrossRoster % HISTORICAL_CLUB_IDS.length;
  const country = HISTORICAL_CLUB_COUNTRY.get(HISTORICAL_CLUB_IDS[clubIndex]);
  if (!country) return null;
  const dossier = dossierFrom(getPreCareerCountryHistory(seed, country));
  const continentalRecords = getPreCareerContinentalHistory(seed)
    .flatMap(cup => (cup.playerStats ?? []).filter(player => player.playerId === playerId));
  const latestCup = continentalRecords[0];
  if (!dossier && !latestCup) return null;
  // Some continental entrants belong to countries whose league history is loaded
  // independently. Their cup identity remains available in the continental ledger.
  const base = dossier ?? {
    id: latestCup!.playerId, name: latestCup!.playerName, clubId: latestCup!.clubId, clubName: latestCup!.clubName,
    country: latestCup!.country, position: latestCup!.position, shirtNumber: latestCup!.shirtNumber, age: 25,
    appearances: 0, goals: 0, assists: 0, cleanSheets: 0, performanceScore: 0,
    careerSeasons: 0, careerAppearances: 0, careerGoals: 0, careerAssists: 0, careerCleanSheets: 0,
    season: latestCup!.season, yearLabel: latestCup!.yearLabel, leagueId: latestCup!.leagueId,
    leagueName: latestCup!.leagueName, careerHistory: [], cupHistory: [],
  } satisfies PreCareerPlayerSeason;
  const cupHistory = [...base.cupHistory, ...continentalRecords];
  return { ...base, cupHistory: [...new Map(cupHistory.map(record => [`${record.season}:${record.competition}`, record])).values()]
    .sort((first, second) => second.season - first.season || first.competition.localeCompare(second.competition)) };
}

export function getPreCareerClubImpacts(seed: PreCareerHistorySeed | undefined) {
  if (!seed || seed.version !== 1 || !Array.isArray(seed.teams) || seed.teams.length < 2) return [];
  const key = baselineKey(seed);
  let generated = historyCache.get(key);
  if (!generated) {
    generated = generate(seed);
    historyCache.set(key, generated);
  }
  return generated.impacts;
}

export function getHistoricalLeagueDefinition(id: string) {
  return HISTORICAL_REGIONAL_LEAGUES.find((league) => league.id === id);
}

export function getPreCareerHistorySeed(teams: HistoricalClubSeed[]): PreCareerHistorySeed {
  return { version: 1, teams: teams.map((team) => ({
    ...team,
    name: team.name.slice(0, 100),
    reputation: Math.max(1, Math.min(100, Math.round(team.reputation))),
    ...(Number.isFinite(team.stadiumCapacity) ? { stadiumCapacity: Math.max(1_000, Math.min(200_000, Math.round(team.stadiumCapacity!))) } : {}),
  })) };
}

function staticCountryHistorySeed(country: string): PreCareerHistorySeed | null {
  if (country === "England") {
    return getPreCareerHistorySeed(ENGLISH_CLUB_SEEDS.map((club): HistoricalClubSeed => ({
      id: club.short,
      name: club.name,
      leagueId: club.leagueId,
      country,
      region: club.region,
      reputation: club.reputation,
      stadiumCapacity: club.capacity,
    })));
  }
  const teams = WORLD_CLUB_SEEDS.filter((club) => club.country === country).map((club): HistoricalClubSeed => ({
    id: club.short,
    name: club.name,
    leagueId: club.leagueId,
    country,
    region: club.region,
    reputation: club.reputation,
    stadiumCapacity: club.capacity,
  }));
  return teams.length ? getPreCareerHistorySeed(teams) : null;
}
