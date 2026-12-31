import { backgroundRegionalLeaders, backgroundRegionalAwards } from "@/lib/regional-live-leaders";
import { backgroundCountryCups } from "@/lib/world-season-simulation";
import { archivedRegionalLeagueLeaders } from "@/lib/competition-archive-leaders";
import type { WorldLeagueSeasonSummary } from "@/lib/world-season-simulation";
import type { AIManagerChange } from "@/lib/game";
self.onmessage = (event: MessageEvent<{ country: string; season: number; round: number; overrides: Record<string, string>; leagueId?: string; beforeMonth?: string; summary?: WorldLeagueSeasonSummary; changes?: AIManagerChange[]; mode?: "leaders" | "awards" | "cups" | "archive" }>) => {
  try {
    const { country, season, round, overrides } = event.data;
    self.postMessage(event.data.mode === "archive" && event.data.summary && event.data.leagueId ? { leaders: archivedRegionalLeagueLeaders(event.data.summary, event.data.leagueId) }
      : event.data.mode === "cups" ? { cups: backgroundCountryCups(season, country, round, overrides) }
      : event.data.mode === "awards" && event.data.leagueId ? backgroundRegionalAwards(season, country, round, overrides, event.data.leagueId, event.data.beforeMonth ?? "", event.data.changes)
      : { leaders: backgroundRegionalLeaders(season, country, round, overrides, event.data.leagueId) });
  } catch { self.postMessage({ leaders: [], error: true }); }
};
