import { EMPTY_STATISTICS_FILTER, matchesRecruitmentStatistics } from "./recruitment-statistics";
import type { Career, NewsItem } from "./game";
import { getWorldPlayerDetails } from "./world-database";
import { WORLD_COUNTRIES } from "./world-leagues";

export function updateRecruitmentAlerts(career: Career, date: string): NewsItem[] {
  const notices: NewsItem[] = [];
  const seen = new Set(career.recruitmentAlertMatches ?? []);
  for (const search of career.savedPlayerSearches ?? []) {
    if (search.filters.alerts !== "on") continue;
    const f = search.filters;
    const reports = (career.scoutingReports ?? []).filter(r => (r.managerId === career.id || r.clubId === career.clubId) && (!r.availableDate || r.availableDate <= date));
    const latest = new Map(reports.map(r => [r.playerId, r]));
    for (const [id, report] of latest) {
      const player = career.players.find(p => p.id === id) ?? getWorldPlayerDetails(id);
      if (!player || player.retired || player.clubId === career.clubId || career.retiredPlayerIds?.includes(id)) continue;
      if (f.query && !player.name.toLowerCase().includes(f.query.toLowerCase())) continue;
      if (f.clubNameFilter && !("clubName" in player && String(player.clubName).toLowerCase().includes(f.clubNameFilter.toLowerCase()))) continue;
      if (f.countryFilter && f.countryFilter !== "All countries" && (!("country" in player) || player.country !== f.countryFilter)) continue;
      if (f.continentFilter && f.continentFilter !== "All continents" && (!("country" in player) || WORLD_COUNTRIES.find(c => c.country === player.country)?.continent !== f.continentFilter)) continue;
      if (f.regionFilter && f.regionFilter !== "All regions" && (!("region" in player) || player.region !== f.regionFilter)) continue;
      if (f.positionFilter && f.positionFilter !== "Any" && !(player.detailedPositionProficiency?.[f.positionFilter as keyof typeof player.detailedPositionProficiency] ?? 0)) continue;
      if (f.competentFilter && f.competentFilter !== "Any" && !(player.detailedPositionProficiency?.[f.competentFilter as keyof typeof player.detailedPositionProficiency] ?? 0)) continue;
      if (f.exactAge && player.age !== Number(f.exactAge)) continue;
      const ageBand = f.ageFilter;
      if (ageBand === "Under 18" && player.age >= 18 || ageBand === "18–21" && (player.age < 18 || player.age > 21) || ageBand === "22–26" && (player.age < 22 || player.age > 26) || ageBand === "27+" && player.age < 27) continue;
      const ability = f.abilityFilter?.match(/^(\d+)–(\d+)/);
      if (ability && (report.currentAbility < Number(ability[1]) || report.currentAbility > Number(ability[2]))) continue;
      const values: Record<string, [number,number]> = { "Under £250k": [0,250000], "£250k–£1m": [250000,1000000], "£1m–£5m": [1000000,5000000], "£5m–£20m": [5000000,20000000], "£20m+": [20000000,Infinity] };
      const range = values[f.valueFilter]; if (range && (report.marketValue < range[0] || report.marketValue >= range[1])) continue;
      if (f.leagueFilter && f.leagueFilter !== "All leagues" && !f.leagueFilter.endsWith("::" + ("leagueName" in player ? player.leagueName : ""))) continue;
      if (f.statusFilter && f.statusFilter !== "Any status") {
        const status = "marketStatus" in player ? player.marketStatus : !player.clubId ? "Free agent" : player.contractYears <= 0 ? "Expired contract" : player.contractYears === 1 ? "Expiring contract" : player.transferListed ? "Transfer listed" : player.loanListed ? "Loan listed" : "Available";
        if (status !== f.statusFilter) continue;
      }
      let stats = EMPTY_STATISTICS_FILTER;
      try { stats = { ...stats, ...JSON.parse(f.statistics || "{}") }; } catch { continue; }
      if (!matchesRecruitmentStatistics(player, stats, true, report.estimatedWeeklyWage, report.marketValue)) continue;
      const key = search.name + ":" + id;
      if (seen.has(key)) continue;
      seen.add(key);
      notices.push({ id: "recruitment-alert:" + key, date, type: "club", inboxCategory: "Scouting", inboxRoute: "transfers",
        headline: player.name + " matches " + search.name, body: "A completed scouting report matches your saved search. Review the player in recruitment.", relatedPlayerIds: [id], relatedClubIds: [career.clubId] });
    }
  }
  career.recruitmentAlertMatches = [...seen].slice(-5000);
  return notices;
}
