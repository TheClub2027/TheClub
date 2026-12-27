import type { Career, Fixture, TransferRecord } from "./game";

export type TransferStory = {
  id: string; playerName: string; fee: number; rating: number; rank: number;
  salesIndex: number; season: number; clubId: string; destination: string;
};

export function describeTransferStory(story: TransferStory, transfers: readonly TransferRecord[], clubId: string) {
  const arrivals = transfers.slice(story.salesIndex + 1).filter(t => t.toClubId === clubId && t.movementKind !== "Loan return");
  const spend = arrivals.reduce((sum, t) => sum + t.fee, 0);
  return { arrivals, spend, headline: arrivals.length
    ? `How has reinvestment after ${story.playerName}'s departure changed the squad?`
    : `Why did you sell ${story.playerName} to ${story.destination}, and what will replace their contribution?` };
}

export function transferStoryForSale(career: Career, transfer: TransferRecord, rating: number): TransferStory | null {
  if (transfer.fromClubId !== career.clubId || transfer.movementKind === "Loan" || transfer.movementKind === "Loan return") return null;
  const peers = career.players.filter(p => p.clubId === career.clubId && p.squadLevel === "First team" && p.id !== transfer.playerId);
  const rank = 1 + peers.filter(p => p.overall > rating).length;
  if (rank > 3 && rating < (career.clubs.find(c => c.id === career.clubId)?.reputation ?? 55) + 8) return null;
  return { id: transfer.id, playerName: transfer.playerName, fee: transfer.fee, rating, rank,
    salesIndex: (career.transferHistory ?? []).findIndex(t => t.id === transfer.id), season: transfer.season,
    clubId: career.clubId, destination: transfer.toClubName };
}

export function recentTacticalEvidence(career: Pick<Career, "clubId" | "fixtures" | "style" | "tacticalPhasePlan">) {
  const matches = career.fixtures.filter(f => f.played && f.competition !== "friendly" && f.stats && (f.homeClubId === career.clubId || f.awayClubId === career.clubId))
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
  const possession = Math.round(avg("possession")), xga = Math.round(avg("xga")*10)/10;
  const losses = rows.filter(r=>r.result === "L").length;
  const vulnerable = rows.filter(r=>r.onBall === "Patient build-up" && r.xga >= 1.5).length;
  return { count:rows.length, possession, xga, conceded:Math.round(avg("conceded")*10)/10, losses, vulnerable,
    prompt: vulnerable >= 2 ? `Your patient build-up has coincided with ${vulnerable} games allowing at least 1.5 xG. What will you change when opponents press?`
      : losses >= 3 ? `The side have lost ${losses} of the last ${rows.length} matches. Which decisions are you taking responsibility for?`
      : career.style === "Possession" ? `Your side averaged ${possession}% possession across the last ${rows.length} matches. How are you turning control into chances?`
      : `Your side have conceded ${xga} expected goals per match recently. What does that tell you about the plan?` };
}

export function transferFollowUp(story: TransferStory, transfers: readonly TransferRecord[], clubId: string) {
  const { arrivals, spend } = describeTransferStory(story, transfers, clubId);
  return arrivals.length ? `Since selling ${story.playerName}, you have added ${arrivals.length} player${arrivals.length === 1 ? "" : "s"} for £${spend.toLocaleString("en-GB")}. How do those moves improve the squad?`
    : `You received £${story.fee.toLocaleString("en-GB")} for ${story.playerName}. How will you make the case to supporters if no replacement has arrived yet?`;
}
