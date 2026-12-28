type Award = { award: string; playerId: string; clubId: string };
type Archive = { season: number; playerAwards?: readonly Award[] };

/** Count league awards once per season across active and background archives. */
export function transferPlayerSeasonAwards(
  playerId: string, clubId: string, fromSeason: number,
  awards: readonly (Award & { season: number })[], archives: readonly Archive[], throughSeason = Infinity,
) {
  const seasons = new Set<number>();
  const matches = (award: Award) => award.award === "Player of the Season" && award.playerId === playerId && award.clubId === clubId;
  for (const award of awards) if (award.season >= fromSeason && award.season <= throughSeason && matches(award)) seasons.add(award.season);
  for (const archive of archives) {
    if (archive.season >= fromSeason && archive.season <= throughSeason && archive.playerAwards?.some(matches)) seasons.add(archive.season);
  }
  return seasons.size;
}
