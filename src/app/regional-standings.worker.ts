import { backgroundCountryStandings } from "@/lib/world-season-simulation";

self.onmessage = (event: MessageEvent<{ country: string; season: number; round: number; overrides: Record<string, string> }>) => {
  try {
    const { country, season, round, overrides } = event.data;
    self.postMessage({ country, tables: backgroundCountryStandings(season, country, round, overrides).map(({ leagueId, round, rows }) => ({ leagueId, round, rows })) });
  } catch {
    self.postMessage({ country: event.data.country, tables: [], error: true });
  }
};
