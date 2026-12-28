import type { Roof, StadiumArchitecture } from "./game";
import { getStadiumCharacter } from "./stadium-character";
import type { StandProfile, StandSide } from "./stadium-designs";

export type RoofStructure = "open" | "portal" | "lattice" | "arch" | "cable" | "tension-ring" | "fin" | "twin-span";

/** Select the load-bearing system before generating its members. */
export function getRoofStructure(id: string, architecture: StadiumArchitecture | undefined, side: StandSide,
  profile: StandProfile, roof: Roof): RoofStructure {
  if (roof === "Open sky") return "open";
  if (roof === "Retractable roof") return "fin";
  if (profile === "twin-span") return "twin-span";
  if (profile === "cable-ring") return "tension-ring";
  if (profile === "metal-shroud" || profile === "sweeping-canopy") return "fin";
  if (profile === "urban-grandstand") return "lattice";
  if (roof === "Lattice roof" || profile === "truss" || profile === "modular") return "lattice";
  if (profile === "heritage" || profile === "brick-pavilion") return "arch";
  if (roof === "Glazed shell" || profile === "glass" || profile === "hospitality") return "fin";
  const detail = getStadiumCharacter(id, architecture, side, profile).roofDetail;
  return detail === "mast" ? "cable" : detail === "arch" ? "arch" : detail === "fin" ? "fin" : "portal";
}

/** Members in along-stand offset, radial position and height relative to roof.
 * Radial 0 is the pitch edge and 1 the rear edge. */
export type RoofJoint = readonly [alongOffset: number, radial: number, heightOffset: number];
export type RoofMember = readonly [RoofJoint, RoofJoint, number];
export function roofStructureMembers(kind: RoofStructure): readonly RoofMember[] {
  const inner: RoofJoint = [0, 0, -.15], outer: RoofJoint = [0, 1, -.15];
  const heel: RoofJoint = [0, 1, -3];
  if (kind === "open") return [];
  // The main girders run along the stand; these members brace them radially.
  if (kind === "twin-span") return [[heel, outer, .32], [outer, inner, .18], [heel, inner, .11]];
  // A tensioned membrane uses inner and outer rings with radial cables.
  // Its rear compression supports stay outside the seating sightline.
  if (kind === "tension-ring") return [[heel, outer, .3], [outer, inner, .12],
    [[0, 1, -1.4], [0, .55, .2], .08], [[0, .55, .2], inner, .08]];
  if (kind === "cable") {
    const mast: RoofJoint = [0, 1, 5];
    return [[heel, outer, .32], [outer, mast, .22], [mast, inner, .075], [outer, inner, .16]];
  }
  if (kind === "lattice") {
    const midTop: RoofJoint = [0, .5, -.2], midLow: RoofJoint = [0, .5, -2.3];
    const lowInner: RoofJoint = [0, 0, -.8];
    return [[outer, midTop, .19], [midTop, inner, .19], [heel, midLow, .16], [midLow, lowInner, .14],
      [heel, midTop, .11], [midTop, midLow, .11], [midLow, inner, .11]];
  }
  if (kind === "arch") {
    const crown: RoofJoint = [0, .5, 1.1];
    return [[heel, outer, .29], [outer, crown, .2], [crown, inner, .2], [heel, crown, .12]];
  }
  if (kind === "fin") {
    const fin: RoofJoint = [0, .62, 1.05];
    return [[heel, outer, .28], [outer, fin, .16], [fin, inner, .16], [outer, inner, .15]];
  }
  return [[heel, outer, .36], [outer, inner, .21], [heel, inner, .13]];
}
