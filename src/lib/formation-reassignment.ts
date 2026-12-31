/** Maximise total positional suitability for the selected XI. The small
 * bitmask search is deterministic and keeps existing slots when scores tie. */
export function assignFormationLineup(
  current: readonly string[], slots: readonly string[],
  suitability: (playerId: string, position: string) => number
): string[] {
  if (current.length !== slots.length || current.length > 11 || new Set(current).size !== current.length) return [...current];
  const size = 1 << current.length;
  const scores = slots.map((slot, index) => current.map((id, oldIndex) => {
    const fit = suitability(id, slot);
    return (Number.isFinite(fit) ? fit : 0) * 100 + (index === oldIndex ? 1 : 0);
  }));
  const best = new Float64Array(size).fill(-Infinity);
  const choice = new Int16Array(size).fill(-1);
  const depth = new Uint8Array(size);
  best[0] = 0;
  for (let mask = 0; mask < size; mask++) {
    if (mask > 0) depth[mask] = depth[mask >> 1] + (mask & 1);
    const slot = depth[mask];
    if (slot >= slots.length || !Number.isFinite(best[mask])) continue;
    for (let player = 0; player < current.length; player++) {
      if (mask & (1 << player)) continue;
      const next = mask | (1 << player);
      const score = best[mask] + scores[slot][player];
      if (score > best[next]) { best[next] = score; choice[next] = player; }
    }
  }
  const result = [...current];
  let mask = size - 1;
  for (let slot = slots.length - 1; slot >= 0; slot--) {
    const player = choice[mask];
    if (player < 0) return [...current];
    result[slot] = current[player];
    mask ^= 1 << player;
  }
  return result;
}
