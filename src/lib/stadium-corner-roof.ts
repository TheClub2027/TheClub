import type { Roof, StadiumArchitecture } from "./game";
import type { StandProfile, StandSide } from "./stadium-designs";
import { stadiumCanopyHeight } from "./stadium-canopy";
import { interpolateCorner, type CornerDeckDimensions } from "./stadium-corner-joints";

export type CornerRoofEnd = { id: string; architecture?: StadiumArchitecture; side: StandSide; profile: StandProfile;
  roof: Roof; deck: CornerDeckDimensions; tiers: number; halfSpan: number; along: number; overhang: number };

/** Match both the roof skin and its elevation to the straight stand at each joint. */
export function getCornerRoofSection(first: CornerRoofEnd, second: CornerRoofEnd, tierCount: number,
  progress: number, radial: number) {
  const section = (end: CornerRoofEnd) => {
    const { deck } = end;
    const count = end.tiers;
    const inner = Math.max(9.5, 11.5 + Math.max(0, count - 2) * deck.tierRun - 1.5);
    const outer = end.roof === "Open sky" ? inner : 11.5 + (count - 1) * deck.tierRun + deck.run + Math.max(4.5, end.overhang);
    const baseHeight = 1.7 + (count - 1) * deck.tierRise + deck.rise + 4.8;
    return { radius: interpolateCorner(inner, outer, radial), height: stadiumCanopyHeight({
      profile: end.profile, roof: end.roof, along: end.along, halfSpan: end.halfSpan, radial, baseHeight,
      identity: { id: end.id, architecture: end.architecture, side: end.side },
    }) };
  };
  const a = section(first), b = section(second);
  return { radius: interpolateCorner(a.radius, b.radius, progress), height: interpolateCorner(a.height, b.height, progress)
    + Math.sin(progress * Math.PI) * Math.sin(radial * Math.PI) * .45 };
}
