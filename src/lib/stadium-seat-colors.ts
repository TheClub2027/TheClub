import * as THREE from "three";

/**
 * Build the visible seat palette for one stand. Saved Three.js colours are in
 * linear space, so legacy grey detection checks the converted sRGB lightness;
 * otherwise ordinary mid-grey saves can slip through and look slate-blue.
 */
export function getStadiumSeatPalette(savedColor: string, clubPrimary: THREE.Color) {
  const savedSeat = new THREE.Color(savedColor);
  const savedSeatHsl = savedSeat.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
  const savedSeatSrgb = savedSeat.clone().convertLinearToSRGB();
  const srgbMaximum = Math.max(savedSeatSrgb.r, savedSeatSrgb.g, savedSeatSrgb.b);
  const srgbMinimum = Math.min(savedSeatSrgb.r, savedSeatSrgb.g, savedSeatSrgb.b);
  const srgbLightness = (srgbMaximum + srgbMinimum) / 2;
  const srgbSaturation = srgbMaximum === srgbMinimum ? 0
    : (srgbMaximum - srgbMinimum) / (1 - Math.abs(2 * srgbLightness - 1));
  const legacyGreySeat = srgbSaturation < 0.24 && srgbLightness > 0.28 && srgbLightness < 0.72;
  const standPrimary = legacyGreySeat
    ? clubPrimary.clone()
    : savedSeatHsl.s > 0.28 && savedSeatHsl.l < 0.82
      ? new THREE.Color().setHSL(savedSeatHsl.h, Math.max(0.72, savedSeatHsl.s), THREE.MathUtils.clamp(savedSeatHsl.l, 0.38, 0.61), THREE.SRGBColorSpace)
      : savedSeat.clone();

  return [
    standPrimary.clone().multiplyScalar(0.86),
    standPrimary.clone(),
    standPrimary.clone().lerp(new THREE.Color("#ffffff"), 0.05),
    standPrimary.clone().multiplyScalar(0.93),
  ];
}
