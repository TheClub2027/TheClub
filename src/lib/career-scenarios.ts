import type { Career } from "./game";
import { getClub, getClubFinancialForecast, getClubSackingPoint, getCalendarDate, getTable } from "./game";

export type ScenarioInputs = { weeklyWageChange: number; transferSpend: number; attendanceChange: number; pointsChange: number };

/** Transparent planning assumptions. This does not alter the simulation or guarantee outcomes. */
export function projectCareerScenario(career: Career, input: ScenarioInputs) {
  const club = getClub(career);
  const baseline = getClubFinancialForecast(career, club.id, 1)[0];
  const finite = (n: number, low: number, high: number) => Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : 0;
  const wage = finite(input.weeklyWageChange, -1_000_000, 1_000_000) * 52;
  const spend = finite(input.transferSpend, 0, 1_000_000_000);
  const attendance = finite(input.attendanceChange, -30, 30) / 100;
  const points = finite(input.pointsChange, -15, 15);
  const gate = (baseline.incomeBreakdown.tickets + baseline.incomeBreakdown.programmes + baseline.incomeBreakdown.catering + baseline.incomeBreakdown.merchandise) * attendance;
  const netChange = Math.round(gate - wage - spend);
  const table = getTable(career, club.leagueId);
  const row = table.find(r => r.clubId === club.id);
  const projectedPoints = Math.max(0, (row?.points ?? 0) + Math.round(points));
  const projectedPosition = 1 + table.filter(r => r.clubId !== club.id && (r.points > projectedPoints || r.points === projectedPoints && r.goalsFor - r.goalsAgainst > (row?.goalsFor ?? 0) - (row?.goalsAgainst ?? 0))).length;
  return { date: getCalendarDate(career), baselineNet: baseline.net, projectedNet: baseline.net + netChange,
    closingBalance: baseline.closingBalance + netChange, netChange, wageCost: Math.round(wage), gateChange: Math.round(gate),
    transferSpend: spend, pointsChange: points, pressureThreshold: getClubSackingPoint(club), pressure: career.pressure ?? 18,
    affordable: spend <= club.transferBudget, remainingBudget: Math.max(0, club.transferBudget - spend), projectedPoints, projectedPosition };
}

export function getSeasonStorylines(career: Career) {
  const club = getClub(career);
  const stories: { title: string; detail: string; source: string }[] = [];
  const active = (career.managerPromises ?? []).filter(p => p.status === "Active" && p.season === career.season);
  for (const p of active) stories.push({ title: `${p.kind} Promise`, detail: `Progress ${p.progress} / ${p.target}. Review before round ${p.deadlineRound}.`, source: p.audience });
  const concerns = (career.playerWelfareEvents ?? []).filter(e => e.clubId === club.id && e.status === "Pending");
  for (const e of concerns) stories.push({ title: e.kind, detail: `${career.players.find(p => p.id === e.playerId)?.name ?? "A player"} has requested a welfare conversation.`, source: "Player Welfare" });
  if ((career.winlessRun ?? 0) >= 3) stories.push({ title: "Run of Results", detail: `${career.winlessRun} matches without a win are shaping the club's outlook.`, source: "Results" });
  const latest = (career.transferHistory ?? []).filter(t => t.toClubId === club.id || t.fromClubId === club.id).slice(0, 3);
  for (const t of latest) stories.push({ title: t.toClubId === club.id ? "New Arrival" : "Player Departure", detail: `${t.playerName} · ${t.fromClubName} to ${t.toClubName}`, source: "Transfer Record" });
  const played = [...new Map([...(career.matchArchive ?? []), ...career.fixtures, ...(career.domesticCupFixtures ?? []), ...(career.continentalFixtures ?? [])]
    .filter(f => f.played && f.homeGoals !== null && f.awayGoals !== null && (f.homeClubId === club.id || f.awayClubId === club.id))
    .map(f => [f.id,f])).values()].sort((a,b) => b.date.localeCompare(a.date)).slice(0,5);
  if (played.length >= 3) {
    let wins = 0, draws = 0, losses = 0, goals = 0, conceded = 0;
    for (const f of played) {
      const home = f.homeClubId === club.id;
      const scored = (home ? f.homeGoals : f.awayGoals)!;
      const against = (home ? f.awayGoals : f.homeGoals)!;
      goals += scored; conceded += against;
      if (scored > against) wins++; else if (scored === against) draws++; else losses++;
    }
    stories.push({ title:"Recent Form", detail:`${wins} wins, ${draws} draws and ${losses} losses in the last ${played.length} matches. ${goals} scored and ${conceded} conceded.`, source:"Match Records" });
  }
  const expiring = career.players.filter(p => p.clubId === club.id && !p.retired && p.age >= 18 && p.contractYears <= 1);
  if (expiring.length) stories.push({ title:"Contract Planning", detail:`${expiring.length} senior players have one season or less remaining on their contracts.`, source:"Squad Records" });
  return stories;
}
