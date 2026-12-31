import { backgroundCompetitionLeaders } from "../lib/competition-archive-leaders";
import type { WorldLeagueSeasonSummary } from "../lib/world-season-simulation";
self.onmessage = (event: MessageEvent<WorldLeagueSeasonSummary[]>) => {
  try { self.postMessage({ leaders: backgroundCompetitionLeaders(event.data) }); }
  catch { self.postMessage({ error: "Archived leaderboards could not be reconstructed." }); }
};
