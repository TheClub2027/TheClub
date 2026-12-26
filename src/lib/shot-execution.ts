/** Vary the quality of created chances while preserving their mean. A separate
 * seeded draw keeps chance quality independent of the shot outcome. */
export function getCreatedChanceXg(average: number, draw: number) {
  const factor = draw < .2 ? .3 : draw < .6 ? .7 : draw < .9 ? 1.35 : 2.55;
  return Math.max(0, Math.min(.9, average * factor));
}

/** Adjust conversion for the players taking and facing an attempt. The recorded
 * chance value stays independent of the outcome and player finishing skill. */
export function getShotConversionChance(xg: number, finishing: number, composure: number, keeping: number, condition: number) {
  const bounded = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  const skill = (bounded(finishing, 0, 100) - 55) * .006
    + (bounded(composure, 0, 100) - 55) * .003
    - (bounded(keeping, 0, 100) - 55) * .006
    - (100 - bounded(condition, 0, 100)) * .002;
  const base = bounded(xg, 0, 1);
  return bounded(base * Math.exp(skill), 0, Math.min(1, base * 1.7));
}
