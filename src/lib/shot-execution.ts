/** Vary the quality of created chances while preserving their mean. A separate
 * seeded draw keeps chance quality independent of the shot outcome. */
export function getCreatedChanceXg(average: number, draw: number) {
  const factor = draw < .2 ? .3 : draw < .6 ? .7 : draw < .9 ? 1.35 : 2.55;
  return Math.max(0, Math.min(.9, average * factor));
}

/** Evaluate the shooting angle in metres, independently of the shooter and
 * goalkeeper. The reference is a central effort from 16 metres. */
export function getShotLocationXgMultiplier(x: number, y: number, direction: 1 | -1) {
  const bounded = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  const distance = Math.max(1, (direction > 0 ? 100 - bounded(x, 0, 100) : bounded(x, 0, 100)) * 1.05);
  const lateral = (bounded(y, 0, 64) - 32) * 1.0625;
  const halfGoal = 7.32 / 2;
  const angle = Math.atan2(2 * halfGoal * distance, distance * distance + lateral * lateral - halfGoal * halfGoal);
  const reference = 2 * Math.atan(halfGoal / 16);
  return bounded(angle / reference, .3, 1.7);
}

/** A nearby defender reduces the space available to strike the ball. */
export function getLocatedShotXg(baseXg: number, x: number, y: number, direction: 1 | -1, defenderDistance: number) {
  const pressure = Math.max(.82, Math.min(1, .82 + Math.max(0, defenderDistance) * .018));
  // Chance creation already accounts for team strength and tactics. Limit the
  // spatial adjustment so a single sampled location cannot overwhelm that model.
  const location = Math.max(.55, Math.min(1.45, getShotLocationXgMultiplier(x, y, direction)));
  return Math.max(0, Math.min(.9, baseXg * location * pressure));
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

/** Placement changes the difficulty for the keeper. Normalize the uniform
 * goal-mouth draw so that it preserves the average conversion rate. */
export function getPlacedShotConversionChance(baseChance: number, goalY: number) {
  const placement = Math.max(0, Math.min(1, Math.abs((Number.isFinite(goalY) ? goalY : 50) - 50) / 6));
  const meanPlacement = (100 * 7.32 / 68 / 2) / 12;
  return Math.max(0, Math.min(1, baseChance * (.75 + placement * 1.1) / (.75 + meanPlacement * 1.1)));
}
