/** Condition lost during a match, using the same load for live and final state. */
export function getMatchConditionLoad(minutes: number, stamina: number, pressingIntensity: number, pressingWorkload: number) {
  const boundedStamina = Math.max(0, Math.min(100, stamina));
  const boundedPress = Math.max(0, Math.min(100, pressingIntensity));
  return Math.max(0, minutes) / 90 * (20 + boundedPress * 0.045 * Math.max(0, pressingWorkload)) * (1.08 - boundedStamina * 0.0016);
}
