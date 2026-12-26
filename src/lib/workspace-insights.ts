import { getCalendarDate, getClub, getClubFinancialForecast, getClubWeeklyPayroll, getNextFixture, getStaffPayrollCapacity, type Career } from "./game";
import { calculateSquadQuality } from "./squad-quality";
import { getSquadNeeds, registrationContext } from "./season-planning";
import { getScoutingCoverage } from "./scouting-coverage";
import { getDecisionQueue } from "./decision-intelligence";

export type InsightRoute = "overview" | "inbox" | "newsroom" | "archive" | "world" | "ownership" | "squad" | "tactics" | "training" | "medical" | "analytics" | "season-desk" | "fixtures" | "international" | "calendar" | "table" | "transfers" | "scouting" | "staff-database" | "people" | "staff" | "board" | "stadium" | "succession" | "finance" | "commercial" | "clubhouse" | "academy" | "editor" | "jobs" | "manager-career" | "intelligence" | "management-desk" | "manager-studio" | "settings" | "help";
type Insight = { label: string; value: string; detail: string; route?: InsightRoute; action?: string };
export type WorkspaceInsight = { title: string; metrics: Insight[] };
const pounds = (n: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(n);

/** Context for the active workspace only. All figures come from the current save. */
export function getWorkspaceInsight(c: Career, view: string): WorkspaceInsight | null {
  const club = getClub(c);
  const senior = () => c.players.filter(p => p.clubId === club.id && !p.retired && p.age >= 16 && (!p.squadLevel || p.squadLevel === "First team"));
  const metric = (label: string, value: string | number, detail: string, route?: InsightRoute, action?: string): Insight => ({ label, value: String(value), detail, route, action });
  const next = () => {
    const f = getNextFixture(c);
    const opponent = f && c.clubs.find(x => x.id === (f.homeClubId === club.id ? f.awayClubId : f.homeClubId));
    return metric("Next fixture", opponent?.name ?? (f ? "Unknown opponent" : "None scheduled"), f ? `${f.date} · ${f.homeClubId === club.id ? "Home" : "Away"}` : "No upcoming fixture found.", "fixtures", "Open fixtures");
  };
  const squad = () => {
    const players = senior(), q = calculateSquadQuality(players, c.lineup);
    return [metric("Starting XI", q.startingXI, "Ability-weighted selection estimate.", "tactics", "Review tactics"),
      metric("Depth", q.depth, "Average ability of the next seven squad options.", "succession", "Review succession"),
      metric("Availability", q.availability + "%", "Share of assessed players without injury or suspension.", "medical", "Open medical")];
  };
  if (c.ownershipCareer && view !== "ownership" && view !== "finance" && view !== "stadium" && view !== "board" && view !== "commercial") return null;
  if (c.unemployed && !c.ownershipCareer && !["jobs", "manager-career", "calendar", "settings", "help", "newsroom", "world"].includes(view)) return null;
  switch (view) {
    case "overview": return { title: "Club briefing", metrics: [next(), ...squad().slice(0, 2)] };
    case "squad": {
      const players = senior();
      const expiring = players.filter(p => p.contractYears <= 1);
      return { title: "Squad briefing", metrics: [squad()[0], squad()[2],
        metric("Contract watch", expiring.length, expiring.length ? expiring.slice(0, 4).map(p => p.name).join(", ") + (expiring.length > 4 ? " and others" : "") : "No senior contracts with one year or less remaining.", "succession", "Review succession")] };
    }
    case "tactics": {
      const selected = new Set(c.lineup);
      const players = senior().filter(p => selected.has(p.id));
      const unavailable = players.filter(p => (p.injuryWeeksRemaining ?? 0) > 0 || (p.suspensionMatchesRemaining ?? 0) > 0);
      return { title: "Match plan briefing", metrics: [
        metric("Formation", c.formation, c.style + " · " + c.mentality),
        metric("Selected", players.length + "/11", unavailable.length ? unavailable.length + " selected players are unavailable." : "No selected players are recorded as injured or suspended.", "medical", "Review availability"),
        next() ] };
    }
    case "succession": {
      const needs = getSquadNeeds(c);
      const risk = needs.filter(n => n.priority !== "Covered");
      return { title: "Succession briefing", metrics: [
        metric("Position groups", needs.length, needs.map(n => n.position + " " + n.count).join(" · ")),
        metric("Groups to review", risk.length, risk.length ? risk.map(n => n.position + ": " + n.priority).join(" · ") : "No empty groups or majority-expiring contracts."),
        metric("Saved targets", (c.successionTargetsByClub?.[club.id] ?? []).length, "Targets saved for the current club.", "scouting", "Open scouting") ] };
    }
    case "training": case "medical": {
      const players = senior();
      const injured = players.filter(p => (p.injuryWeeksRemaining ?? 0) > 0).length;
      const tired = players.filter(p => (p.condition ?? 100) < 75).length;
      const rated = players.filter(p => p.condition != null);
      return { title: "Player care briefing", metrics: [
        metric("Injured", injured, "Senior players with recovery time remaining.", "medical", "Review injuries"),
        metric("Low condition", tired, "Senior players below 75 condition.", "training", "Review workload"),
        metric("Mean condition", rated.length ? Math.round(rated.reduce((n,p) => n + p.condition!,0) / rated.length) + "%" : "Unavailable", "Based on recorded senior conditions.") ] };
    }
    case "transfers": case "scouting": {
      const needs = getSquadNeeds(c);
      const reports = (c.scoutingReports ?? []).filter(r => (r.clubId === club.id || r.managerId === c.id) && (!r.availableDate || r.availableDate <= getCalendarDate(c)));
      const critical = needs.filter(n => n.priority === "Critical");
      const coverage = view === "scouting" ? getScoutingCoverage(c).filter(x => x.scope === "nation" && x.awareness > 0).length : 0;
      return { title: "Recruitment briefing", metrics: [
        metric("Transfer funds", pounds(club.transferBudget), "Current available transfer allocation.", "finance", "Open finances"),
        metric("Reports available", new Set(reports.map(r => r.playerId)).size, "Unique players with completed club or manager reports.", "scouting", "Open scouting"),
        view === "scouting" ? metric("Nations covered", coverage, "Nations with nonzero recorded awareness.") :
          metric("Uncovered groups", critical.length, critical.length ? critical.map(n => n.position).join(", ") : "Every broad position group has a senior player.", "succession", "Review needs") ] };
    }
    case "finance": case "commercial": {
      const f = getClubFinancialForecast(c, club.id, 1)[0], payroll = getClubWeeklyPayroll(c, club.id);
      return { title: "Financial briefing", metrics: [
        metric("Cash balance", pounds(club.balance), "Current club cash balance."),
        metric("Annual forecast", pounds(f.net), "Projected operating net under current assumptions.", "finance", "Review forecast"),
        metric("Weekly payroll", pounds(payroll.total), "Includes players, loans and management commitments.", "staff", "Review staff") ] };
    }
    case "staff": case "people": case "staff-database": {
      const payroll = getStaffPayrollCapacity(club);
      return { title: "Staff briefing", metrics: [
        metric("Staff payroll", pounds(payroll.committed), "Weekly staff and board commitments."),
        metric("Headroom", pounds(payroll.remaining), "Remaining weekly staff allowance.", "board", "Open board"),
        metric("Staff members", (club.staff ?? []).length, "Current club staff appointments.", "staff", "Open club staff") ] };
    }
    case "academy": {
      const youth = c.players.filter(p => p.clubId === club.id && !p.retired && (p.squadLevel === "U18" || p.squadLevel === "U16" || p.squadLevel === "Academy" || p.squadLevel === "Foundation" || p.squadLevel === "Reserves"));
      const academy = youth.filter(p => p.squadLevel !== "Reserves");
      return { title: "Development briefing", metrics: [
        metric("Academy players", academy.length, "Foundation and age-group players at the club.", "succession", "Review pathways"),
        metric("Academy level", club.academyLevel + "/20", "Current academy programme level.", "stadium", "Open facilities"),
        metric("Training level", club.trainingLevel + "/20", "Current training programme level.", "training", "Open training") ] };
    }
    case "stadium": return { title: "Ground briefing", metrics: [
      metric("Capacity", club.stadium.capacity.toLocaleString("en-GB"), club.stadium.name),
      metric("Pitch condition", (club.stadium.pitchCondition ?? "Unknown") + (club.stadium.pitchCondition == null ? "" : "%"), "Recorded playing surface condition."),
      metric("Projects", club.stadium.project ? "In progress" : "None active", club.stadium.project?.name ?? "No active stadium project.", "board", "Open board") ] };
    case "fixtures": case "season-desk": case "calendar": {
      const upcoming = [...c.fixtures, ...(c.domesticCupFixtures ?? []), ...(c.continentalFixtures ?? [])]
        .filter(f => !f.played && f.season === c.season && (f.homeClubId === club.id || f.awayClubId === club.id))
        .sort((a,b) => a.date.localeCompare(b.date));
      const gap = upcoming.length >= 2 ? Math.round((Date.parse(upcoming[1].date) - Date.parse(upcoming[0].date)) / 86400000) - 1 : null;
      return { title: "Schedule briefing", metrics: [next(),
        metric("Next turnaround", gap === null ? "Unavailable" : Math.max(0,gap) + " days", "Full days between the next two scheduled fixtures.", "training", "Review workload"),
        metric("League round", c.round, "Current season round.", "table", "Open league table") ] };
    }
    case "table": {
      const played = c.fixtures.filter(f => f.played && f.leagueId === club.leagueId && f.competition !== "national-cup").length;
      return { title: "Competition briefing", metrics: [metric("League fixtures played", played, "Across the current league."),
        metric("Board ambition", club.ambition ?? "Unspecified", "Current club objective.", "board", "Review board"), next()] };
    }
    case "inbox": case "manager-studio": case "management-desk": case "intelligence": {
      const queue = getDecisionQueue(c);
      return { title: "Decision briefing", metrics: [metric("Required", queue.filter(q => q.required).length, "Responses needed before advancing.", "inbox", "Open inbox"),
        metric("Other alerts", queue.filter(q => !q.required).length, "Unread updates and current club risks.", "inbox", "Review messages"),
        metric("Board confidence", club.boardTrust + "%", "Current board confidence.", "board", "Open board") ] };
    }
    case "board": return { title: "Board briefing", metrics: [
      metric("Ambition", club.ambition ?? "Unspecified", "Current board objective."),
      metric("Confidence", club.boardTrust + "/100", "Current board confidence."),
      metric("Open projects", club.project?.status === "Active" ? 1 : 0, club.project?.title ?? "No active club project.", "stadium", "Review facilities") ] };
    case "analytics": return { title: "Analysis briefing", metrics: [
      metric("Recorded matches", new Set([...(c.matchArchive ?? []), ...c.fixtures].filter(f => f.played && (f.homeClubId === club.id || f.awayClubId === club.id) && f.events?.length).map(f => f.id)).size, "Matches with recorded event detail."),
      ...squad().slice(0, 1), next() ] };
    case "ownership": return { title: "Ownership briefing", metrics: [
      metric("Owned clubs", c.ownershipCareer?.ownedClubIds.length ?? 0, "Clubs in the ownership portfolio."),
      metric("Available capital", pounds(c.ownershipCareer?.capital ?? 0), "Owner capital available for investment."),
      metric("Portfolio cash", pounds((c.ownershipCareer?.ownedClubIds ?? []).reduce((n,id) => n + (c.clubs.find(x => x.id === id)?.balance ?? 0), 0)), "Combined cash balances of clubs in the portfolio.", "finance", "Review finances") ] };
    case "clubhouse": return { title: "Kit briefing", metrics: [
      metric("Home colours", club.colors.join(" / "), "Primary and secondary club colours."),
      metric("Design status", c.kitDesignReady ? "Confirmed" : "Review", "Current kit collection confirmation."),
      metric("Season", c.season, "Current career season.") ] };
    case "archive": return { title: "Archive briefing", metrics: [
      metric("Club", club.name, "Managed club record.", "world", "Open club directory"),
      metric("Season records", c.history.length, "Season entries retained in this career."),
      metric("Career matches", new Set([...(c.matchArchive ?? []), ...c.fixtures].filter(f => f.played && (f.homeClubId === club.id || f.awayClubId === club.id)).map(f => f.id)).size, "Recorded matches for the managed club.", "analytics", "Open analysis") ] };
    case "manager-career": {
      const appointments = c.managerCareerHistory ?? [];
      return { title: "Career briefing", metrics: [
        metric("Appointments", appointments.length, "Recorded managerial appointments.", "jobs", "Open job market"),
        metric("Matches managed", appointments.reduce((n,a) => n + a.matches,0), "Across recorded appointments."),
        metric("Wins", appointments.reduce((n,a) => n + a.wins,0), "Across recorded appointments.") ] };
    }
    case "jobs": return { title: "Manager market briefing", metrics: [
      metric("Status", c.unemployed ? "Available" : "Employed", "Current managerial employment status.", "manager-career", "Review career"),
      metric("Reputation", c.managerReputation + "/100", "Current manager reputation used in job assessments."),
      metric("Applications", (c.jobApplications ?? []).length, "Recorded applications across the career.") ] };
    case "world": return { title: "Club directory briefing", metrics: [
      metric("Career clubs", c.clubs.length, "Clubs materialised in this career; the worldwide directory also includes other clubs."),
      metric("Managed club", club.name, "Your current club appointment.", "archive", "Open club archive"),
      metric("Country", club.country, "Current club's domestic association.") ] };
    case "international": return { title: "International briefing", metrics: [
      metric("Season", c.season, "Current career season."), next(),
      metric("Club country", club.country, "Domestic association of the current club.", "table", "Open league table") ] };
    case "newsroom": return { title: "Media briefing", metrics: [
      metric("Saved stories", c.news.length, "Stories currently retained in the newsroom."),
      metric("Club stories", c.news.filter(n => n.headline.includes(club.name)).length, "Headlines explicitly naming the club."),
      next() ] };
    default: return null;
  }
}
