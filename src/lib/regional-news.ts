import type { NewsItem } from "./game";
import { competitionRegion } from "./competition-overview";

/** Select public stories using the clubs involved, keeping private inbox briefings out. */
export function regionalNews(news: readonly NewsItem[], region: string, season: number,
  clubCountries: ReadonlyMap<string, string>, currentSeason: number,
  competitionRegions: ReadonlyMap<string, string> = new Map(), country = "") {
  const start = `${2025 + season}-07-01`, end = `${2026 + season}-07-01`;
  return news.filter(item => {
    if (item.inboxCategory || item.source === "The Club · Internal") return false;
    const date = item.publishedAt?.slice(0, 10) ?? (/^\d{4}-\d{2}-\d{2}/.test(item.date) ? item.date.slice(0, 10) : undefined);
    // Legacy stories may have display dates only. Keep them in the current season.
    if (date ? date < start || date >= end : season !== currentSeason) return false;
    const countries = (item.relatedClubIds ?? []).map(id => clubCountries.get(id)).filter((c): c is string => Boolean(c));
    if (country && !countries.includes(country) && !item.source?.includes(country)) return false;
    const competitionRegionName = competitionRegions.get(item.source ?? "");
    const international = /world|continental|champions/i.test(item.source ?? "") || /^(world-|continental-)/.test(item.id);
    if (region === "World") return international || Boolean(competitionRegionName) || item.type === "award" || countries.length > 0;
    return competitionRegionName === region || countries.some(country => competitionRegion(country) === region);
  }).slice(0, 8);
}
