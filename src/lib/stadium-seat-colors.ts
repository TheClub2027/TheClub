import * as THREE from "three";

/**
 * Build the visible seat palette for one stand. Keep a selected colour intact
 * so a red stand stays red under scene lighting. Only legacy mid-grey saves
 * are migrated to the club palette; intentional dark and light neutrals stay
 * neutral.
 */
export function getStadiumSeatPalette(savedColor: string, clubPrimary: THREE.Color) {
  const savedSeat = new THREE.Color(savedColor);
  const savedSeatSrgb = savedSeat.clone().convertLinearToSRGB();
  const srgbMaximum = Math.max(savedSeatSrgb.r, savedSeatSrgb.g, savedSeatSrgb.b);
  const srgbMinimum = Math.min(savedSeatSrgb.r, savedSeatSrgb.g, savedSeatSrgb.b);
  const srgbLightness = (srgbMaximum + srgbMinimum) / 2;
  const srgbSaturation = srgbMaximum === srgbMinimum ? 0
    : (srgbMaximum - srgbMinimum) / (1 - Math.abs(2 * srgbLightness - 1));
  const legacyGreySeat = srgbSaturation < 0.24 && srgbLightness > 0.28 && srgbLightness < 0.72;
  const standPrimary = legacyGreySeat ? clubPrimary.clone() : savedSeat.clone();

  return [
    standPrimary.clone().multiplyScalar(0.72),
    standPrimary.clone(),
    standPrimary.clone().lerp(new THREE.Color("#ffffff"), 0.12),
    standPrimary.clone().multiplyScalar(0.88),
  ];
}
