export function ordinalPosition(position: number) {
  const lastTwo = position % 100;
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[position % 10] ?? "th";
  return `${position}${suffix}`;
}

export function competitionReportContext(fixture: {
  competition?: string; competitionPhase?: string; competitionLeg?: number; competitionName?: string; winnerClubId?: string;
  homeClubId: string; awayClubId: string; homeGoals: number | null; awayGoals: number | null;
  homePenalties?: number; awayPenalties?: number;
}, clubId: string) {
  if (fixture.competition !== "national-cup" && fixture.competition !== "continental-cup") return null;
  const name = fixture.competitionName ?? "the cup";
  const winner = fixture.winnerClubId;
  const decided = Boolean(winner && (winner === fixture.homeClubId || winner === fixture.awayClubId));
  const penalties = fixture.homePenalties !== undefined && fixture.awayPenalties !== undefined;
  const score = penalties ? ` on penalties (${fixture.homePenalties}–${fixture.awayPenalties})` : "";
  if (decided) return winner === clubId
    ? { headline: `advance in ${name}`, detail: `The club advances in ${name}${score}.` }
    : { headline: `exit ${name}`, detail: `The club is eliminated from ${name}${score}.` };
  if (fixture.competitionPhase === "league") return { headline: `complete their ${name} league fixture`, detail: `The result counts towards the ${name} league standings.` };
  if (fixture.competitionLeg === 1) return { headline: `complete the first leg in ${name}`, detail: `The first leg of the ${name} tie is complete; the return leg remains.` };
  return { headline: `complete their ${name} fixture`, detail: `The result is recorded in ${name}; the tie is not yet decided.` };
}
