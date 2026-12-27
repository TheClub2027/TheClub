import { getClub, getMatchPreparation, getCalendarDate, getClubProjectProgress, getTable, type Career } from "./game";
import { getAnalyticsFixtures } from "./analytics-centre";
import { getSeasonPlan, getSquadNeeds } from "./season-planning";
import { getDecisionQueue, getFinancialVariance } from "./decision-intelligence";
import { getMedicalInsights } from "./medical-insights";
import type { InsightRoute } from "./workspace-insights";
import { scoutingReportAge } from "./scouting-report-age";
import { getClubResponsibilities } from "./game";

export type EvidenceRow = { title: string; detail: string; value?: string; playerId?: string };
export type WorkspaceEvidence = { title: string; rows: EvidenceRow[]; empty: string };
const money = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);

/** Drill-downs use saved records and keep unknown data explicit. */
export function getWorkspaceEvidence(c: Career, view: InsightRoute): WorkspaceEvidence | null {
  const club = getClub(c);
  const result = (title: string, rows: EvidenceRow[], empty: string): WorkspaceEvidence => ({ title, rows: rows.slice(0, 5), empty });
  switch (view) {
    case "squad": case "succession": return result("Squad requirements",
      getSquadNeeds(c).map(n => ({ title: n.position, detail: n.expiring + " contracts near expiry · " + n.young + " young prospects", value: n.count + " players" })),
      "No senior squad records.");
    case "tactics": case "analytics": {
      const matches = getAnalyticsFixtures(c).filter(f => f.homeGoals !== null && f.awayGoals !== null);
      return result("Recent results", matches.map(f => {
        const home = f.homeClubId === club.id;
        const gf = home ? f.homeGoals! : f.awayGoals!, ga = home ? f.awayGoals! : f.homeGoals!;
        return { title: getClub(c, home ? f.awayClubId : f.homeClubId).name, detail: f.date + " · " + (home ? "Home" : "Away"), value: gf + "–" + ga };
      }), "No completed matches with recorded scores yet.");
    }
    case "training": case "medical": {
      const m = getMedicalInsights(c);
      const rows = [...m.injured.map(p => ({ title: p.name, detail: p.injury ?? "Injury", value: "Est. " + (m.returnDate(p) ?? "unknown"), playerId: p.id })),
        ...m.recovering.map(p => ({ title: p.name, detail: "Fitness monitoring", value: p.condition + "%", playerId: p.id }))];
      return result("Player care watchlist", rows, "No injuries or low-condition records currently flagged.");
    }
    case "finance": case "commercial": {
      const f = getFinancialVariance(c);
      return result("Forecast cost drivers", f.costDrivers.filter(d => d.amount > 0).map(d => ({ title: d.label.replace(/([a-z])([A-Z])/g, "$1 $2"), detail: "Annual forecast", value: money(d.amount) })),
        "No forecast cost drivers available.");
    }
    case "fixtures": case "season-desk": case "calendar": return result("Upcoming schedule",
      getSeasonPlan(c).fixtures.map(f => ({ title: f.opponent, detail: f.date + " · " + (f.home ? "Home" : "Away") + " · " + f.workloadAdvice, value: f.kickoffTime ?? "Time TBC" })),
      "No upcoming club fixtures are scheduled.");
    case "academy": return result("Development watch", c.players.filter(p => p.clubId === club.id && !p.retired && p.squadLevel && p.squadLevel !== "First team")
      .sort((a,b) => a.age - b.age || a.name.localeCompare(b.name))
      .map(p => ({ title: p.name, detail: p.squadLevel + " · " + p.position + " · Age " + p.age, value: "Development squad", playerId: p.id })),
      "No development squad records available.");
    case "manager-career": return result("Appointment history", (c.managerCareerHistory ?? []).slice().reverse().map(a => ({
      title: a.clubName, detail: "Season " + a.startSeason + " · " + (a.endSeason ? "Ended " + a.endSeason : "Current appointment"),
      value: a.wins + "W " + a.draws + "D " + a.losses + "L" })), "No appointments recorded yet.");
    case "people": {
      const areas = getClubResponsibilities(c);
      return result("Responsibility coverage", areas.map(a => ({ title: a.title, detail: a.assigned?.name ?? "Unassigned", value: a.assigned ? a.effectiveAbility + "/100" : "Needs cover" })), "No responsibilities recorded.");
    }
    case "staff": case "staff-database": return result("Club staff contracts", (club.staff ?? []).filter(p => p.role !== "First-Team Manager")
      .slice().sort((a,b) => (a.contractYears ?? 0) - (b.contractYears ?? 0)).map(p => ({ title: p.name, detail: p.role, value: p.contractYears == null ? "Unknown" : p.contractYears + " years" })),
      "No staff appointments recorded.");
    case "overview": return result("Senior contract watch", c.players.filter(p => p.clubId === club.id && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team")).filter(p => p.contractYears <= 1).map(p => ({
      title: p.name, detail: p.position, value: p.contractYears + " years", playerId: p.id })), "No senior contracts with one year or less remaining.");
    case "newsroom": return result("Latest club coverage", c.news.filter(n => n.relatedClubIds?.includes(club.id) || n.headline.includes(club.name))
      .map(n => ({ title: n.headline, detail: n.date, value: n.editorial === "rumour" ? "Rumour" : n.type })),
      "No saved headlines explicitly linked to this club.");
    case "board": return result("Board commitments", [
      ...(club.project ? [{ title: club.project.title, detail: club.project.status, value: getClubProjectProgress(club.project) + "%" }] : []),
      ...(club.managerBoardRequests ?? []).slice().reverse().map(r => ({ title: r.kind + " request", detail: r.date + (r.reason ? " · " + r.reason : ""), value: r.status })),
    ], "No active project or recorded requests.");
    case "scouting": case "transfers": return result("Completed scouting reports",
      (c.scoutingReports ?? []).filter(r => (r.clubId === club.id || r.managerId === c.id) && (!r.availableDate || r.availableDate <= getCalendarDate(c)))
        .slice().sort((a,b) => b.season - a.season || b.round - a.round)
        .flatMap(r => {
          const player = c.players.find(p => p.id === r.playerId);
          return player ? [{ title: player.name, detail: player.position + " · " + scoutingReportAge(r.availableDate, getCalendarDate(c)).label, value: r.currentAbility + "/100" }] : [];
        }), "No completed player reports are available.");
    case "stadium": return result("Ground project", club.stadium.project
      ? [{ title: club.stadium.project.name, detail: "Matchdays remaining", value: String(club.stadium.project.weeksLeft) }]
      : [], "No stadium construction project is active.");
    case "manager-studio": case "management-desk": case "intelligence": {
      const outcomes = (c.decisionOutcomes ?? []).filter(d => d.clubId === club.id).slice().reverse();
      if (outcomes.length) return result("Decision follow-ups", outcomes.map(d => ({ title: d.subject, detail: d.reviewed ?? d.immediate, value: d.reviewed ? "Reviewed" : "Due " + d.reviewDate })), "No decisions recorded.");
      const prep = getMatchPreparation(c);
      return result("Preparation evidence", prep?.report ? [
        { title: prep.opponent.name, detail: "Scouting report confidence", value: prep.opponentConfidence + "%" },
        { title: "Expected formation", detail: "Opposition report", value: prep.opponentFormation ?? "Unknown" },
        { title: "Expected style", detail: "Opposition report", value: prep.opponentStyle ?? "Unknown" },
      ] : [], "Commission an opposition report to reveal preparation evidence.");
    }
    case "inbox": return result("Decision priorities", getDecisionQueue(c).map(q => ({
      title: q.title, detail: q.owner + " · " + q.consequence, value: q.required ? "Required" : q.priority
    })), "No current decisions or alerts.");
    case "table": {
      const table = getTable(c);
      const played = table.some(r => r.played > 0);
      return result("League standings", played ? table.map((r,i) => ({
        title: r.club, detail: r.played + " played · " + r.wins + "W " + r.draws + "D " + r.losses + "L", value: (i + 1) + " · " + r.points + " pts"
      })) : [], "The league has not started. Standings will appear after the first results.");
    }
    case "ownership": return result("Portfolio commitments", (c.ownershipCareer?.ownedClubIds ?? []).flatMap(id => {
      const owned = c.clubs.find(x => x.id === id);
      return owned ? [{ title: owned.name, detail: owned.country + " · " + owned.stadium.name, value: money(owned.balance) }] : [];
    }), "No clubs are recorded in the ownership portfolio.");
    case "jobs": return result("Recent applications", (c.jobApplications ?? []).slice().reverse().map(a => ({
      title: c.clubs.find(x => x.id === a.clubId)?.name ?? a.clubId, detail: "Season " + a.season + " · Round " + a.round, value: a.status
    })), "No job applications recorded.");
    case "world": return result("Current club record", [
      { title: club.name, detail: club.city + " · " + club.country, value: club.reputation + "/100 reputation" },
      { title: club.stadium.name, detail: club.stadium.architecture ?? "Ground architecture", value: club.stadium.capacity.toLocaleString("en-GB") + " capacity" },
    ], "No club record available.");
    default: return null;
  }
}
