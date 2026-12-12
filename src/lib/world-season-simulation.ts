import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, type WorldClubSeed } from "./world-leagues";

export type BackgroundLeagueTableRow = {
  clubId: string;
  clubName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
};

export type BackgroundNationalCupFinal = {
  competition: string;
  championClubId: string;
  runnerUpClubId: string;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  homePenalties?: number;
  awayPenalties?: number;
};

/** Ordered, compact league archive row: club id, W, D, L, GF and GA. */
export type BackgroundLeagueTableArchive = {
  leagueId: string;
  rows: Array<[string, number, number, number, number, number]>;
};

/** Compact per-country season result retained with a career save. */
export type WorldLeagueSeasonSummary = {
  season: number;
  countryIndex: number;
  champions: [string, string];
  promotedClubIds: string[];
  relegatedClubIds: string[];
  /** Optional so careers created before table archiving continue to load. */
  tables?: [BackgroundLeagueTableArchive, BackgroundLeagueTableArchive];
  nationalCup?: BackgroundNationalCupFinal;
};

export type WorldCountrySeasonResult = {
  summary: WorldLeagueSeasonSummary;
  overrides: Record<string, string>;
  tables: { top: BackgroundLeagueTableRow[]; second: BackgroundLeagueTableRow[] };
  matches: number;
};

const SEEDS_BY_ID = new Map(WORLD_CLUB_SEEDS.map((club) => [club.short, club]));
const LEAGUES_BY_ID = new Map(WORLD_LEAGUES.map((league) => [league.id, league]));
const LEAGUES_BY_COUNTRY = new Map(WORLD_LEAGUES.reduce((countries, league) => {
  const entries = countries.get(league.country) ?? [];
  entries.push(league);
  countries.set(league.country, entries);
  return countries;
}, new Map<string, typeof WORLD_LEAGUES>()));

function hash(value: string) {
  let result = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16_777_619);
  }
  return result >>> 0;
}

function randomFrom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function poisson(lambda: number, random: () => number) {
  const threshold = Math.exp(-lambda);
  let product = 1;
  let goals = 0;
  do {
    goals += 1;
    product *= Math.max(Number.MIN_VALUE, random());
  } while (product > threshold && goals < 13);
  return goals - 1;
}

function matchGoals(home: WorldClubSeed, away: WorldClubSeed, leagueId: string, homeTier: number, awayTier: number, season: number, round: number, leg: number) {
  const homeStrength = home.reputation + (homeTier === 1 ? 3 : -3);
  const awayStrength = away.reputation + (awayTier === 1 ? 3 : -3);
  const homeLambda = Math.max(0.24, Math.min(3.5, 1.3 + (homeStrength - awayStrength) * 0.05 + 0.16));
  const awayLambda = Math.max(0.24, Math.min(3.5, 1.3 + (awayStrength - homeStrength) * 0.05));
  const random = randomFrom(hash(`${season}:${leagueId}:${round}:${leg}:${home.short}:${away.short}`));
  return [poisson(homeLambda, random), poisson(awayLambda, random)] as const;
}

function shootoutWinner(home: WorldClubSeed, away: WorldClubSeed, season: number, country: string, round: number) {
  const random = randomFrom(hash(`${season}:${country}:national-cup:${round}:${home.short}:${away.short}:penalties`));
  let homePenalties = 0;
  let awayPenalties = 0;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (random() >= 0.24) homePenalties += 1;
    if (random() >= 0.24) awayPenalties += 1;
  }
  let suddenDeath = 0;
  while (homePenalties === awayPenalties && suddenDeath < 12) {
    if (random() >= 0.24) homePenalties += 1;
    if (random() >= 0.24) awayPenalties += 1;
    suddenDeath += 1;
  }
  if (homePenalties === awayPenalties) {
    if (home.short.localeCompare(away.short) < 0) homePenalties += 1;
    else awayPenalties += 1;
  }
  return { winner: homePenalties > awayPenalties ? home : away, homePenalties, awayPenalties };
}

function simulateNationalCup(season: number, country: string, clubs: WorldClubSeed[], overrides: Record<string, string>) {
  let entrants = [...clubs].sort((first, second) => {
    const firstTier = LEAGUES_BY_ID.get(assignmentFor(first, overrides))?.tier ?? 9;
    const secondTier = LEAGUES_BY_ID.get(assignmentFor(second, overrides))?.tier ?? 9;
    return firstTier - secondTier || second.reputation - first.reputation || first.name.localeCompare(second.name) || first.short.localeCompare(second.short);
  });
  if (entrants.length < 2) return { matches: 0, final: undefined };
  const competition = `${country} National Cup`;
  let round = 1;
  let final: BackgroundNationalCupFinal | undefined;
  let matches = 0;
  while (entrants.length > 1) {
    const bracketSize = 2 ** Math.floor(Math.log2(entrants.length));
    const byeCount = (entrants.length & (entrants.length - 1)) === 0 ? 0 : Math.max(0, 2 * bracketSize - entrants.length);
    const byes = entrants.slice(0, byeCount);
    const draw = entrants.slice(byeCount).sort((first, second) => hash(`${season}:${country}:${round}:${first.short}`) - hash(`${season}:${country}:${round}:${second.short}`) || first.short.localeCompare(second.short));
    const winners = [...byes];
    for (let index = 0; index + 1 < draw.length; index += 2) {
      let home = draw[index];
      let away = draw[index + 1];
      if (hash(`${season}:${country}:national-cup:${round}:${home.short}:${away.short}:venue`) % 2) [home, away] = [away, home];
      const homeTier = LEAGUES_BY_ID.get(assignmentFor(home, overrides))?.tier ?? 1;
      const awayTier = LEAGUES_BY_ID.get(assignmentFor(away, overrides))?.tier ?? 1;
      const [homeGoals, awayGoals] = matchGoals(home, away, `national-cup-${country}`, homeTier, awayTier, season, round, 1);
      const penalties = homeGoals === awayGoals ? shootoutWinner(home, away, season, country, round) : null;
      const winner = penalties ? penalties.winner : homeGoals > awayGoals ? home : away;
      winners.push(winner);
      matches += 1;
      if (entrants.length === 2) {
        final = {
          competition,
          championClubId: winner.short,
          runnerUpClubId: winner.short === home.short ? away.short : home.short,
          homeClubId: home.short,
          awayClubId: away.short,
          homeGoals,
          awayGoals,
          ...(penalties ? { homePenalties: penalties.homePenalties, awayPenalties: penalties.awayPenalties } : {}),
        };
      }
    }
    entrants = winners.sort((first, second) => first.short.localeCompare(second.short));
    round += 1;
  }
  return { matches, final };
}

function addResult(home: BackgroundLeagueTableRow, away: BackgroundLeagueTableRow, homeGoals: number, awayGoals: number) {
  home.played += 1;
  away.played += 1;
  home.goalsFor += homeGoals;
  home.goalsAgainst += awayGoals;
  away.goalsFor += awayGoals;
  away.goalsAgainst += homeGoals;
  if (homeGoals > awayGoals) {
    home.wins += 1;
    away.losses += 1;
    home.points += 3;
  } else if (homeGoals < awayGoals) {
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

function makeTable(seeds: WorldClubSeed[], leagueId: string, tier: number, season: number) {
  const clubs = [...seeds].sort((first, second) => first.short.localeCompare(second.short));
  const standings = new Map(clubs.map((club) => [club.short, {
    clubId: club.short,
    clubName: club.name,
    played: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
  } satisfies BackgroundLeagueTableRow]));
  if (clubs.length < 2) return [];

  const rotation: (WorldClubSeed | null)[] = [...clubs];
  if (rotation.length % 2) rotation.push(null);
  const rounds = rotation.length - 1;
  for (let round = 1; round <= rounds; round += 1) {
    for (let index = 0; index < rotation.length / 2; index += 1) {
      const first = rotation[index];
      const second = rotation[rotation.length - 1 - index];
      if (!first || !second) continue;
      const flipHome = (round + index) % 2 === 0;
      const [home, away] = flipHome ? [first, second] : [second, first];
      const homeRow = standings.get(home.short)!;
      const awayRow = standings.get(away.short)!;
      const [homeGoals, awayGoals] = matchGoals(home, away, leagueId, tier, tier, season, round, 1);
      addResult(homeRow, awayRow, homeGoals, awayGoals);
      const [returnHomeGoals, returnAwayGoals] = matchGoals(away, home, leagueId, tier, tier, season, round, 2);
      addResult(awayRow, homeRow, returnHomeGoals, returnAwayGoals);
    }
    rotation.splice(1, 0, rotation.pop()!);
  }

  const table = [...standings.values()].sort((first, second) => second.points - first.points
    || (second.goalsFor - second.goalsAgainst) - (first.goalsFor - first.goalsAgainst)
    || second.goalsFor - first.goalsFor
    || first.clubName.localeCompare(second.clubName));
  return table;
}

function assignmentFor(club: WorldClubSeed, overrides: Record<string, string>) {
  const override = overrides[club.short];
  return override && LEAGUES_BY_ID.get(override)?.country === club.country ? override : club.leagueId;
}

/** Simulates both domestic divisions for one country without building persistent match fixtures. */
export function simulateWorldCountrySeason(season: number, country: string, currentOverrides: Record<string, string> = {}): WorldCountrySeasonResult | null {
  const countryIndex = WORLD_COUNTRIES.findIndex((entry) => entry.country === country);
  const [topLeague, secondLeague] = LEAGUES_BY_COUNTRY.get(country) ?? [];
  if (countryIndex < 0 || !topLeague || !secondLeague) return null;

  const overrides = { ...currentOverrides };
  const countryClubs = WORLD_CLUB_SEEDS.filter((club) => club.country === country);
  const topClubs = countryClubs.filter((club) => assignmentFor(club, overrides) === topLeague.id);
  const secondClubs = countryClubs.filter((club) => assignmentFor(club, overrides) === secondLeague.id);
  if (topClubs.length !== topLeague.clubs || secondClubs.length !== secondLeague.clubs) return null;

  const topTable = makeTable(topClubs, topLeague.id, 1, season);
  const secondTable = makeTable(secondClubs, secondLeague.id, 2, season);
  const nationalCup = simulateNationalCup(season, country, countryClubs, overrides);
  const movementCount = Math.min(topLeague.relegationPlaces, secondLeague.promotionPlaces);
  const relegatedClubIds = movementCount ? topTable.slice(-movementCount).map((row) => row.clubId) : [];
  const promotedClubIds = movementCount ? secondTable.slice(0, movementCount).map((row) => row.clubId) : [];
  const setLeague = (clubId: string, leagueId: string) => {
    const seed = SEEDS_BY_ID.get(clubId);
    if (!seed || seed.country !== country || seed.leagueId === leagueId) delete overrides[clubId];
    else overrides[clubId] = leagueId;
  };
  for (const clubId of relegatedClubIds) setLeague(clubId, secondLeague.id);
  for (const clubId of promotedClubIds) setLeague(clubId, topLeague.id);

  const matches = (topTable.length * (topTable.length - 1)) + (secondTable.length * (secondTable.length - 1));
  return {
    summary: {
      season,
      countryIndex,
      champions: [topTable[0].clubId, secondTable[0].clubId],
      promotedClubIds,
      relegatedClubIds,
      tables: [
        { leagueId: topLeague.id, rows: topTable.map((row) => [row.clubId, row.wins, row.draws, row.losses, row.goalsFor, row.goalsAgainst] as [string, number, number, number, number, number]) },
        { leagueId: secondLeague.id, rows: secondTable.map((row) => [row.clubId, row.wins, row.draws, row.losses, row.goalsFor, row.goalsAgainst] as [string, number, number, number, number, number]) },
      ],
      ...(nationalCup.final ? { nationalCup: nationalCup.final } : {}),
    },
    overrides,
    tables: { top: topTable, second: secondTable },
    matches: matches + nationalCup.matches,
  };
}

/** Rolls all non-active country leagues forward in the background once per season. */
export function simulateBackgroundWorldSeason(season: number, activeCountries: ReadonlySet<string>, currentOverrides: Record<string, string> = {}) {
  const overrides = { ...currentOverrides };
  const summaries: WorldLeagueSeasonSummary[] = [];
  let matches = 0;
  for (const { country } of WORLD_COUNTRIES) {
    if (country === "England" || activeCountries.has(country)) continue;
    const result = simulateWorldCountrySeason(season, country, overrides);
    if (!result) continue;
    Object.keys(overrides).forEach((clubId) => { if (!(clubId in result.overrides)) delete overrides[clubId]; });
    Object.assign(overrides, result.overrides);
    summaries.push(result.summary);
    matches += result.matches;
  }
  return { overrides, summaries, matches };
}

export function worldLeagueIdForClub(clubId: string, overrides: Record<string, string> = {}) {
  const seed = SEEDS_BY_ID.get(clubId);
  if (!seed) return undefined;
  const leagueId = overrides[clubId];
  return leagueId && LEAGUES_BY_ID.get(leagueId)?.country === seed.country ? leagueId : seed.leagueId;
}

export function isWorldLeagueId(value: string) {
  return WORLD_LEAGUES.some((league) => league.id === value);
}

