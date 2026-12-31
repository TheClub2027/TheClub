import type { StandSide } from "./stadium-designs";

export type NewGroundLayout = { pitch: { x: number; z: number; rotation: number } | null; stands: Record<StandSide, boolean> };
export const GROUND_SIDES: StandSide[] = ["north", "east", "south", "west"];
export function emptyGroundLayout(): NewGroundLayout {
  return { pitch: null, stands: { north: false, east: false, south: false, west: false } };
}
// Coordinates are metres within the cleared plot. Reserve room for the bowl.
export function groundPitchPosition(x: number, z: number) {
  return { x: Math.round(Math.max(-30, Math.min(30, x))), z: Math.round(Math.max(-18, Math.min(18, z))), rotation: 0 };
}
export function groundStandPosition(side: StandSide, depth = 15) {
  if (side === "north") return { x: 0, z: -40 - depth / 2, width: 106, depth };
  if (side === "south") return { x: 0, z: 40 + depth / 2, width: 106, depth };
  return { x: (side === "east" ? 1 : -1) * (59 + depth / 2), z: 0, width: depth, depth: 72 };
}
export function groundIsBuildable(layout: NewGroundLayout) {
  return Boolean(layout.pitch && GROUND_SIDES.every(side => layout.stands[side]));
}
