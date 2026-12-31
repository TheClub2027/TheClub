import { backgroundWorldHonours, chooseWorldCrown, compactWorldHonours, worldCrownAward, type WorldCrownJob } from "../lib/world-crown";
self.onmessage = (event: MessageEvent<WorldCrownJob>) => {
  try {
    const honours = compactWorldHonours(event.data.summaries.flatMap(backgroundWorldHonours));
    const winner = chooseWorldCrown([...honours, ...(event.data.activeWinner ? [event.data.activeWinner] : [])]);
    const award = worldCrownAward({ season: event.data.season, summaries: [], activeWinner: winner });
    self.postMessage({ honours, award: award ?? null });
  }
  catch (error) { self.postMessage({ error: error instanceof Error ? error.message : "World Crown review failed" }); }
};
