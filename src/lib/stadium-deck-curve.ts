import { STAND_STRUCTURES, type StandProfile } from "./stadium-designs";

/** Bow intermediate rows while keeping the front, rear and corner joints fixed.
 * Limit the displacement so adjacent rows remain ordered on compact stands. */
export function stadiumDeckBow(profile: StandProfile, along: number, bounds: { min: number; max: number },
  rowFraction: number, run: number) {
  const u = Math.max(-1, Math.min(1, 2 * (along - bounds.min) / Math.max(1, bounds.max - bounds.min) - 1));
  const t = Math.max(0, Math.min(1, rowFraction));
  return Math.min(run * .18, STAND_STRUCTURES[profile].curve * 16) * (1 - u * u) * Math.sin(Math.PI * t);
}

/** Derivative of the row in plan, used to orient seats along its tangent. */
export function stadiumDeckTangent(profile: StandProfile, along: number, bounds: { min: number; max: number },
  rowFraction: number, run: number) {
  const width = Math.max(1, bounds.max - bounds.min);
  const u = Math.max(-1, Math.min(1, 2 * (along - bounds.min) / width - 1));
  const t = Math.max(0, Math.min(1, rowFraction));
  if (u === 0 || t === 0 || t === 1 || STAND_STRUCTURES[profile].curve === 0) return 0;
  return Math.atan(-4 * u / width * Math.min(run * .18, STAND_STRUCTURES[profile].curve * 16) * Math.sin(Math.PI * t));
}
