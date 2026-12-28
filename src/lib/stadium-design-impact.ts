import type { Stadium, StandTiers, StandDesigns, CornerStands } from "./game";
import { getStandBuildCost, getStandTierChangeCost, standCapacityFactor, type StandSide } from "./stadium-designs";

export const IMPACT_SIDES: StandSide[] = ["north", "east", "south", "west"];
const CORNERS = ["northWest", "northEast", "southWest", "southEast"] as const;

/** The same capacity calculation is used by the editor and the submitted blueprint. */
export function projectedGroundCapacity(current: Stadium, draft: {
  standTiers: StandTiers; standDesigns: StandDesigns; cornerStands: CornerStands;
  seats: boolean; standing: boolean;
}, currentDesigns: StandDesigns, newGroundSides?: StandSide[]) {
  if (newGroundSides) {
    if (!newGroundSides.length) return 0;
    const design = newGroundSides.reduce((sum, side) => sum + standCapacityFactor(draft.standDesigns[side]), 0) / 4;
    const tiers = newGroundSides.reduce((sum, side) => sum + Math.max(0, draft.standTiers[side] - 1), 0) * .047;
    const corners = CORNERS.reduce((sum, side) => sum + Number(draft.cornerStands[side]), 0) * .014;
    return Math.round(12_000 * design * (1 + tiers + corners + (!draft.seats ? .075 : 0) + (draft.standing ? .035 : 0)) / 100) * 100;
  }
  const design = IMPACT_SIDES.reduce((sum, side) => sum + standCapacityFactor(draft.standDesigns[side]) - standCapacityFactor(currentDesigns[side]), 0) / 4;
  const tiers = IMPACT_SIDES.reduce((sum, side) => sum + draft.standTiers[side] - (current.standTiers?.[side] ?? current.tiers), 0) * .047;
  const corners = CORNERS.reduce((sum, side) => sum + Number(draft.cornerStands[side]) - Number(current.cornerStands?.[side] ?? current.corners), 0) * .014;
  const seats = draft.seats === current.seats ? 0 : draft.seats ? -.055 : .075;
  const standing = draft.standing === current.standing ? 0 : draft.standing ? .035 : -.025;
  return Math.max(5000, Math.round(current.capacity * (1 + design + tiers + corners + seats + standing) / 100) * 100);
}

/** Structural cost uses the same rate card as the full project quote. */
export function quoteStandStructure(current: Stadium, side: StandSide, design: StandDesigns[StandSide], tiers: number, currentDesigns: StandDesigns) {
  const previousTiers = current.standTiers?.[side] ?? current.tiers;
  return design === currentDesigns[side]
    ? getStandTierChangeCost(design, previousTiers, tiers, current.capacity)
    : getStandBuildCost(design, tiers, current.capacity);
}

/** Indicative distribution for comparing stands, not a certified seat count. */
export function estimateStandSeats(capacity: number, tiers: StandTiers, designs: StandDesigns) {
  const weights = IMPACT_SIDES.map(side => Math.max(0, tiers[side]) * (side === "north" || side === "south" ? 105 : 68) * standCapacityFactor(designs[side]));
  const total = weights.reduce((a, b) => a + b, 0);
  return Object.fromEntries(IMPACT_SIDES.map((side, i) => [side, total ? Math.round(capacity * weights[i] / total) : 0])) as Record<StandSide, number>;
}
