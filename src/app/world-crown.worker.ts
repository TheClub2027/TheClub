import { worldCrownAward, type WorldCrownJob } from "../lib/world-crown";
self.onmessage = (event: MessageEvent<WorldCrownJob>) => {
  try { self.postMessage({ award: worldCrownAward(event.data) ?? null }); }
  catch (error) { self.postMessage({ error: error instanceof Error ? error.message : "World Crown review failed" }); }
};
