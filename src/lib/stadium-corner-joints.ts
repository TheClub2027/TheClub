import type { MatchedCornerTierBand } from "./stadium-designs";

export type CornerDeckDimensions = { rows: number; run: number; rise: number; tierRun: number; tierRise: number };
export const interpolateCorner = (a: number, b: number, t: number) => a + (b - a) * t;

/** Coordinates at either end use the exact dimensions of the adjoining stand. */
export function getCornerDeckSection(start: CornerDeckDimensions, end: CornerDeckDimensions, progress: number,
  tier: number, row: number, rows: number, edge = 0) {
  return {
    radius: 11.5 + tier * interpolateCorner(start.tierRun, end.tierRun, progress)
      + row / rows * interpolateCorner(start.run, end.run, progress) + edge,
    height: 1.5 + tier * interpolateCorner(start.tierRise, end.tierRise, progress)
      + row / rows * interpolateCorner(start.rise, end.rise, progress),
  };
}

/** The outside of the deck must follow the active tier at each angular step. */
export function cornerTierAt(bands: readonly MatchedCornerTierBand[], progress: number) {
  return (bands.find(band => progress < band.endProgress) ?? bands[bands.length - 1]).tierCount;
}
