import type { AreaScoutingAssignment, Career } from "./game";
import { mergeScoutingCoverageHistory } from "./scouting-coverage-history";
import { WORLD_COUNTRIES, WORLD_LEAGUES } from "./world-leagues";
import { ENGLISH_LEAGUES } from "./league-pyramid";

export type CoverageScope = "continent" | "nation" | "region";
export type ScoutingCoverage = { id: string; name: string; scope: CoverageScope; awareness: number; lastSurvey: string | null };

// Coverage is an estimate of the network's reach. Broad surveys cover a smaller
// share of each local market and knowledge decays as new players enter it.
export function getScoutingCoverage(career: Pick<Career, "areaScoutingAssignments" | "clubId" | "calendarDate" | "clubs"> & Partial<Pick<Career, "scoutingCoverageHistory">>): ScoutingCoverage[] {
  const today = career.calendarDate ?? "2026-07-01";
  const surveys = mergeScoutingCoverageHistory(career.scoutingCoverageHistory, career.areaScoutingAssignments).filter(a => a.clubId === career.clubId && a.availableDate <= today);
  const continents = [...new Set(WORLD_COUNTRIES.map(c => c.continent))].map(name => ({ id: name, name, scope: "continent" as const }));
  const nations = WORLD_COUNTRIES.map(c => ({ id: c.country, name: c.country, scope: "nation" as const }));
  const regions = [...new Map(career.clubs.map(c => [`${c.country}::${c.region}`, { id: `${c.country}::${c.region}`, name: `${c.region} · ${c.country}`, scope: "region" as const }])).values()];
  const countryByName = new Map(WORLD_COUNTRIES.map(c => [c.country, c.continent]));
  const leagueCountries = new Map([...ENGLISH_LEAGUES, ...WORLD_LEAGUES].map(l => [l.id, l.country]));
  const matches = (area: typeof continents[number] | typeof nations[number] | typeof regions[number], survey: Pick<AreaScoutingAssignment, "scope" | "targetId">) => {
    const country = area.scope === "region" ? area.id.split("::")[0] : area.scope === "nation" ? area.id : undefined;
    const continent = area.scope === "continent" ? area.id : country ? countryByName.get(country) : undefined;
    if (survey.scope === "continent") return survey.targetId === continent;
    if (survey.scope === "nation") return survey.targetId === country || (area.scope === "continent" && countryByName.get(survey.targetId) === continent);
    if (survey.scope === "league") {
      const leagueCountry = leagueCountries.get(survey.targetId);
      return Boolean(leagueCountry && (area.scope === "nation" && area.id === leagueCountry || area.scope === "continent" && countryByName.get(leagueCountry) === continent));
    }
    if (survey.scope === "region" || survey.scope === "programme") return survey.targetId === area.id || (area.scope === "nation" && survey.targetId.startsWith(`${area.id}::`)) || (area.scope === "continent" && countryByName.get(survey.targetId.split("::")[0]) === continent);
    return false;
  };
  return [...continents, ...nations, ...regions].map(area => {
    const relevant = surveys.filter(s => matches(area, s)).sort((a,b) => b.availableDate.localeCompare(a.availableDate));
    const awareness = relevant.reduce((best, survey) => {
      const years = Math.max(0, (Date.parse(today) - Date.parse(survey.availableDate)) / 31_557_600_000);
      const reach = survey.scope === "continent" ? 45 : survey.scope === "nation" || survey.scope === "league" ? 70 : 90;
      const breadth = area.scope === "continent" && survey.scope !== "continent" ? .25 : area.scope === "nation" && (survey.scope === "region" || survey.scope === "programme" || survey.scope === "league") ? .55 : 1;
      return Math.max(best, Math.round(reach * breadth * Math.pow(.75, years)));
    }, 0);
    return { ...area, awareness, lastSurvey: relevant[0]?.availableDate ?? null };
  }).sort((a,b) => a.scope.localeCompare(b.scope) || a.name.localeCompare(b.name));
}
