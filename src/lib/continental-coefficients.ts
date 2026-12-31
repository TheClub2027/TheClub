export type CoefficientMatch = {
  homeClubId: string; awayClubId: string; homeGoals: number | null; awayGoals: number | null;
  competitionRound?: number; played?: boolean; winnerClubId?: string;
};
export type CoefficientCompetition = {
  season: number; name: string; continent: string; scope?: string;
  matches?: CoefficientMatch[]; winnerClubId?: string;
  entrants: { clubId: string; country?: string }[];
};
export type CoefficientRow = { country: string; total: number; seasons: { season: number; points: number; entrants: number }[] };

/** Allocate the game's four-place national quota using association performance. */
export function europeanQualificationSlots(fields: { country: string; clubs: unknown[]; strength: number }[], places: number) {
  const slots = new Map<string, number>();
  const ranked = [...fields].sort((a, b) => b.strength - a.strength || a.country.localeCompare(b.country));
  let allocated = 0;
  // Protect a champion's place for the leading associations before allocating extra places.
  for (const field of ranked.slice(0, Math.min(24, places))) {
    if (!field.clubs.length) continue;
    slots.set(field.country, 1);
    allocated++;
  }
  while (allocated < places) {
    const eligible = ranked.filter(field => (slots.get(field.country) ?? 0) < Math.min(4, field.clubs.length));
    if (!eligible.length) break;
    eligible.sort((a, b) => b.strength / ((slots.get(b.country) ?? 0) + 1) - a.strength / ((slots.get(a.country) ?? 0) + 1)
      || b.strength - a.strength || a.country.localeCompare(b.country));
    const best = eligible[0];
    slots.set(best.country, (slots.get(best.country) ?? 0) + 1);
    allocated++;
  }
  return slots;
}

/** Five-season association table from recorded results. Penalty shootouts count as draws. */
export function associationCoefficients(competitions: CoefficientCompetition[], countryForClub: (id: string) => string | undefined, season: number) {
  const unique = new Map<string, CoefficientCompetition>();
  for (const cup of competitions) {
    if (cup.continent !== "Europe" || (cup.scope && cup.scope !== "continental") || cup.season > season || cup.season <= season - 5) continue;
    unique.set(cup.season + ":" + cup.name, cup);
  }
  const seasons = new Map<number, Map<string, { points: number; clubs: Set<string> }>>();
  for (const cup of unique.values()) {
    const countries = seasons.get(cup.season) ?? new Map();
    seasons.set(cup.season, countries);
    const countryById = new Map(cup.entrants.map(e => [e.clubId, e.country ?? countryForClub(e.clubId)]));
    const row = (id: string) => {
      const country = countryById.get(id) ?? countryForClub(id);
      if (!country) return undefined;
      const value = countries.get(country) ?? { points: 0, clubs: new Set<string>() };
      countries.set(country, value);
      value.clubs.add(id);
      return value;
    };
    for (const entrant of cup.entrants) row(entrant.clubId);
    for (const match of cup.matches ?? []) {
      if (match.played === false || match.homeGoals === null || match.awayGoals === null) continue;
      const home = row(match.homeClubId), away = row(match.awayClubId);
      if (!home || !away) continue;
      home.points += match.homeGoals > match.awayGoals ? 2 : match.homeGoals === match.awayGoals ? 1 : 0;
      away.points += match.awayGoals > match.homeGoals ? 2 : match.homeGoals === match.awayGoals ? 1 : 0;
    }
    const bonus = /conference|frontier/i.test(cup.name) ? .5 : /league|continental shield/i.test(cup.name) ? 1 : 1.5;
    // The game uses a five-round knockout. Reaching rounds 2–5 earns a stage bonus.
    const reached = new Map<string, number>();
    for (const match of cup.matches ?? []) {
      if (match.played === false || match.homeGoals === null || match.awayGoals === null) continue;
      const round = match.competitionRound ?? 1;
      for (const id of [match.homeClubId, match.awayClubId]) reached.set(id, Math.max(reached.get(id) ?? 1, round));
    }
    for (const [id, round] of reached) { const entry = row(id); if (entry) entry.points += Math.max(0, Math.min(4, round - 1)) * bonus; }
    // Award the title once, including finals decided on penalties. An unfinished
    // competition never awards a championship bonus.
    if (cup.winnerClubId) {
      const champion = row(cup.winnerClubId);
      if (champion) champion.points += bonus;
    }
  }
  const rows = new Map<string, CoefficientRow>();
  for (const [year, countries] of seasons) for (const [country, entry] of countries) {
    const points = entry.points / Math.max(1, entry.clubs.size);
    const row = rows.get(country) ?? { country, total: 0, seasons: [] };
    row.total += points;
    row.seasons.push({ season: year, points, entrants: entry.clubs.size });
    rows.set(country, row);
  }
  return [...rows.values()].map(row => ({ ...row, seasons: row.seasons.sort((a,b) => b.season-a.season) }))
    .sort((a,b) => b.total-a.total || a.country.localeCompare(b.country));
}
