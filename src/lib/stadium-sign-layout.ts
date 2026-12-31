import { mountedCrestSize } from "./club-heraldry";
import type { StandSide } from "./stadium-designs";

/** Fit the nameplate and optional crest inside the straight frontage, even when
 * a connected corner shortens one or both ends of the stand. */
export function getStadiumSignLayout(side: StandSide, bounds: { min: number; max: number }, height: number, withCrest: boolean) {
  const direction = side === "north" || side === "east" ? -1 : 1;
  const span = Math.max(0, bounds.max - bounds.min);
  const crest = withCrest ? mountedCrestSize(height, span) : { width: 0, height: 0 };
  const gap = withCrest ? Math.min(.55, span * .02) : 0;
  const signWidth = Math.max(0, Math.min(26, span * .90));
  const center = (bounds.min + bounds.max) / 2;
  const nameWidth = Math.max(0, signWidth - crest.width - gap);
  const nameCenter = center + direction * (crest.width + gap) / 2;
  const crestCenter = center - direction * (signWidth / 2 - crest.width / 2);
  return { direction, crest, nameWidth, nameCenter, crestCenter, min: center - signWidth / 2, max: center + signWidth / 2 };
}
