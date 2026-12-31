import { createLiveSimulationState, getLivePlaybackAction, interpolateLiveSimulation, LIVE_MATCH_ACTION_SECONDS, LIVE_MATCH_SEQUENCE_SECONDS, LIVE_SIMULATION_STEP_SECONDS, stepLiveSimulation, type LiveSimulationPlayer, type LiveSimulationState } from "./live-match-simulation";
import type { BroadcastActionMotion } from "./stadium-broadcast";

/** Build a short, deterministic replay from the same actions used by commentary.
 * Sampling this clock also makes pause, speed changes and seeking agree. */
export function buildMatchRadarReplay(players: LiveSimulationPlayer[], actions: BroadcastActionMotion[], previous?: LiveSimulationState) {
  const first = actions[0];
  const restart = Boolean(first && (first.isPenalty || ["kickoff", "corner", "throw-in", "free-kick", "goal-kick"].includes(first.type)));
  let state = createLiveSimulationState(players, first ? { x: first.x, y: first.y } : undefined, previous, restart);
  const frames: LiveSimulationState[] = [state];
  const steps = Math.ceil(LIVE_MATCH_SEQUENCE_SECONDS / LIVE_SIMULATION_STEP_SECONDS);
  for (let i = 1; i <= steps; i++) {
    const elapsed = i * LIVE_SIMULATION_STEP_SECONDS;
    const { action, progress } = getLivePlaybackAction(actions, Math.min(1, elapsed / LIVE_MATCH_ACTION_SECONDS));
    const settle = Math.max(0, Math.min(1, (elapsed - LIVE_MATCH_ACTION_SECONDS) / (LIVE_MATCH_SEQUENCE_SECONDS - LIVE_MATCH_ACTION_SECONDS)));
    state = stepLiveSimulation(state, players, action, progress, LIVE_SIMULATION_STEP_SECONDS, settle);
    frames.push(state);
  }
  return frames;
}

export function sampleMatchRadarReplay(frames: readonly LiveSimulationState[], progress: number) {
  const position = Math.max(0, Math.min(1, progress)) * Math.max(0, frames.length - 1);
  const index = Math.floor(position);
  return interpolateLiveSimulation(frames[index], frames[Math.min(index + 1, frames.length - 1)], position - index);
}
