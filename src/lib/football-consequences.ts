import type { Career, Fixture, TransferRecord, Position, DetailedPosition, Player } from "./game";

export type TransferStory = {
  id: string; playerName: string; fee: number; rating: number; rank: number;
  salesIndex: number; season: number; clubId: string; destination: string;
  position?: Position; detailedPosition?: DetailedPosition; createdDate?: string; reviewPublished?: boolean; priorSameDayFixtureIds?: string[];
};

export function describeTransferStory(story: TransferStory, transfers: readonly TransferRecord[], clubId: string) {
  const saleIndex = transfers.findIndex(t => t.id === story.id);
  const arrivals = (saleIndex < 0 ? [] : transfers.slice(saleIndex + 1)).filter(t => t.toClubId === clubId && t.season === story.season && t.movementKind !== "Loan return");
  const spend = arrivals.reduce((sum, t) => sum + t.fee, 0);
  return { arrivals, spend, headline: arrivals.length
    ? `How has reinvestment after ${story.playerName}'s departure changed the squad?`
    : `Why did you sell ${story.playerName} to ${story.destination}, and what will replace their contribution?` };
}

export function transferStoryForSale(career: Career, transfer: TransferRecord, rating: number, detailedPosition?: DetailedPosition): TransferStory | null {
  if (transfer.fromClubId !== career.clubId || transfer.movementKind === "Loan" || transfer.movementKind === "Loan return") return null;
  const peers = career.players.filter(p => p.clubId === career.clubId && p.squadLevel === "First team" && p.id !== transfer.playerId);
  const rank = 1 + peers.filter(p => p.overall > rating).length;
  if (rank > 3 && rating < (career.clubs.find(c => c.id === career.clubId)?.reputation ?? 55) + 8) return null;
  return { id: transfer.id, playerName: transfer.playerName, fee: transfer.fee, rating, rank,
    salesIndex: (career.transferHistory ?? []).findIndex(t => t.id === transfer.id), season: transfer.season,
    clubId: career.clubId, destination: transfer.toClubName,
    position: career.players.find(p => p.id === transfer.playerId)?.position, detailedPosition, createdDate: career.calendarDate,
    priorSameDayFixtureIds: [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
      .filter(f => f.played && f.date === career.calendarDate && (f.homeClubId === career.clubId || f.awayClubId === career.clubId)).map(f => f.id) };
}

/** Evidence for a recruitment review. A signing in another position does not replace the outgoing player. */
export function assessTransferReinvestment(story: TransferStory, career: Pick<Career, "transferHistory" | "players" | "style">,
  resolvePositions?: (player: Player) => { position: DetailedPosition; proficiency: number }[]) {
  const { arrivals, spend } = describeTransferStory(story, career.transferHistory ?? [], story.clubId);
  const players = arrivals.flatMap(t => {
    const player = career.players.find(p => p.id === t.playerId);
    return player ? [{ player, loan: t.movementKind === "Loan" }] : [];
  });
  const families: Partial<Record<DetailedPosition, readonly DetailedPosition[]>> = {
    GK: ["GK", "SGK"], SGK: ["GK", "SGK"], DC: ["DC", "WCB"], WCB: ["DC", "WCB"],
    DL: ["DL"], DR: ["DR"], CDM: ["CDM"], CM: ["CM"], CAM: ["CAM", "CAP"], CAP: ["CAM", "CAP"],
    LW: ["LW", "LF"], LF: ["LW", "LF"], RW: ["RW", "RF"], RF: ["RW", "RF"],
    ST: ["ST", "DST", "Po", "F9"], DST: ["ST", "DST", "Po", "F9"], Po: ["ST", "DST", "Po", "F9"], F9: ["ST", "DST", "Po", "F9"],
  };
  const replacements = players.filter(({ player }) => {
    const positions = resolvePositions?.(player) ?? Object.entries(player.detailedPositionProficiency ?? {})
      .map(([position, proficiency]) => ({ position: position as DetailedPosition, proficiency: proficiency ?? 0 }));
    if (story.detailedPosition && positions.length) {
      const compatible = families[story.detailedPosition] ?? [story.detailedPosition];
      return positions.some(p => compatible.includes(p.position) && p.proficiency >= 65);
    }
    return story.position && (player.position === story.position || player.preferredPositions?.includes(story.position));
  });
  const best = [...replacements].sort((a,b) => Number(!b.loan && b.player.overall >= story.rating) - Number(!a.loan && a.player.overall >= story.rating)
    || b.player.overall - a.player.overall)[0];
  const fitKeys = career.style === "Possession" ? ["passing", "vision", "composure"] as const
    : career.style === "High press" ? ["stamina", "tackling", "positioning"] as const
    : ["pace", "passing", "positioning"] as const;
  const fit = best?.player.attributes ? Math.round(fitKeys.reduce((sum,k) => sum + best.player.attributes![k], 0) / fitKeys.length) : undefined;
  const verdict = !arrivals.length ? "pending" : !best ? "uncovered" : best.player.overall >= story.rating && !best.loan ? "replaced" : "partial";
  return { arrivals, spend, replacements, best, fit, verdict };
}

/** Review only matches played after the sale, using recorded results. */
export function transferPerformanceReview(story: TransferStory, fixtures: readonly Fixture[]) {
  if (!story.createdDate) return null;
  const matches = fixtures.filter(f => f.played && f.competition !== "friendly" && f.date >= story.createdDate!
    && !story.priorSameDayFixtureIds?.includes(f.id)
    && f.homeGoals !== null && f.awayGoals !== null && (f.homeClubId === story.clubId || f.awayClubId === story.clubId))
    .sort((a,b) => a.date.localeCompare(b.date) || a.round-b.round).slice(0, 5);
  if (matches.length < 3) return null;
  let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
  for (const f of matches) {
    const home = f.homeClubId === story.clubId;
    const scored = (home ? f.homeGoals : f.awayGoals)!;
    const conceded = (home ? f.awayGoals : f.homeGoals)!;
    goalsFor += scored; goalsAgainst += conceded;
    if (scored > conceded) wins++; else if (scored === conceded) draws++; else losses++;
  }
  return { count: matches.length, wins, draws, losses, goalsFor, goalsAgainst };
}

export function recentTacticalEvidence(career: Pick<Career, "clubId" | "fixtures" | "style" | "tacticalPhasePlan" | "domesticCupFixtures" | "continentalFixtures">) {
  const matches = [...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])].filter(f => f.played && f.competition !== "friendly" && f.stats && (f.homeClubId === career.clubId || f.awayClubId === career.clubId))
    .sort((a,b) => b.date.localeCompare(a.date) || b.round-a.round).slice(0,5);
  const rows = matches.map((f: Fixture) => {
    const home = f.homeClubId === career.clubId;
    const own = home ? f.stats!.home : f.stats!.away;
    const other = home ? f.stats!.away : f.stats!.home;
    return { date:f.date, possession:own.possession, xg:own.expectedGoals, xga:other.expectedGoals,
      conceded: (home ? f.awayGoals : f.homeGoals) ?? 0, result: (home ? f.homeGoals! : f.awayGoals!) > (home ? f.awayGoals! : f.homeGoals!) ? "W" : (home ? f.homeGoals! : f.awayGoals!) < (home ? f.awayGoals! : f.homeGoals!) ? "L" : "D",
      style: (home ? f.homeTacticalSnapshot : f.awayTacticalSnapshot)?.style,
      onBall: (home ? f.homeTacticalSnapshot : f.awayTacticalSnapshot)?.tacticalPhasePlan?.onBall };
  });
  if (!rows.length) return null;
  const avg = (key: "possession" | "xg" | "xga" | "conceded") => rows.reduce((n,r)=>n+r[key],0)/rows.length;
  const possession = Math.round(avg("possession")), xga = Math.round(avg("xga")*10)/10, xg = Math.round(avg("xg")*10)/10;
  const losses = rows.filter(r=>r.result === "L").length;
  const vulnerable = rows.filter(r=>r.onBall === "Patient build-up" && r.xga >= 1.5).length;
  return { count:rows.length, possession, xg, xga, conceded:Math.round(avg("conceded")*10)/10, losses, vulnerable,
    prompt: vulnerable >= 2 ? `Your patient build-up has coincided with ${vulnerable} games allowing at least 1.5 xG. What will you change when opponents press?`
      : losses >= 3 ? `The side have lost ${losses} of the last ${rows.length} matches. Which decisions are you taking responsibility for?`
      : career.style === "Possession" && possession >= 55 && xg < 1.2 ? `You have averaged ${possession}% possession but only ${xg} xG per match. How will you create more from that control?`
      : career.style === "Possession" ? `Your side averaged ${possession}% possession across the last ${rows.length} matches. How are you turning control into chances?`
      : `Your side have conceded ${xga} expected goals per match recently. What does that tell you about the plan?` };
}

export function transferFollowUp(story: TransferStory, transfers: readonly TransferRecord[], clubId: string) {
  const { arrivals, spend } = describeTransferStory(story, transfers, clubId);
  return arrivals.length ? `Since selling ${story.playerName}, you have added ${arrivals.length} player${arrivals.length === 1 ? "" : "s"} for £${spend.toLocaleString("en-GB")}. How do those moves improve the squad?`
    : `You received £${story.fee.toLocaleString("en-GB")} for ${story.playerName}. How will you make the case to supporters if no replacement has arrived yet?`;
}
