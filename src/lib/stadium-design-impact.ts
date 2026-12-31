import type { Stadium, StandTiers, StandDesigns, CornerStands } from "./game";
import { getStandBuildCost, getStandTierChangeCost, standCapacityFactor, type StandSide } from "./stadium-designs";

export const IMPACT_SIDES: StandSide[] = ["north", "east", "south", "west"];
export type StandCapacities = Record<StandSide, number>;
const CORNERS = ["northWest", "northEast", "southWest", "southEast"] as const;
const CORNER_SIDES: Record<typeof CORNERS[number], [StandSide, StandSide]> = {
  northWest: ["north", "west"], northEast: ["north", "east"],
  southWest: ["south", "west"], southEast: ["south", "east"]
};
export const MAX_STAND_CAPACITY = 30_000;
const roundSeats = (n: number) => Math.max(0, Math.min(MAX_STAND_CAPACITY, Math.round(n / 100) * 100));
const tierSize = (n: number) => 1 + (Math.max(1, Math.min(4, Math.round(n))) - 1) * 1.05;

function cornerCount(stadium: Pick<Stadium, "cornerStands" | "corners">) {
  return CORNERS.filter(key => stadium.cornerStands?.[key] ?? stadium.corners).length;
}

/** Recover an exact allocation for old saves without changing their capacity. */
export function getStandCapacities(ground: Pick<Stadium, "capacity" | "tiers" | "standTiers" | "standCapacities" | "cornerStands" | "corners">, designs: StandDesigns): StandCapacities {
  if (ground.standCapacities) return { ...ground.standCapacities };
  const mainSeats = Math.round(ground.capacity / (1 + cornerCount(ground) * .025));
  const weights = IMPACT_SIDES.map(side => (side === "north" || side === "south" ? 105 : 68)
    * tierSize(ground.standTiers?.[side] ?? ground.tiers) * standCapacityFactor(designs[side]));
  const sum = weights.reduce((a, b) => a + b, 0);
  const result = Object.fromEntries(IMPACT_SIDES.map((side, i) => [side, Math.floor(mainSeats * weights[i] / sum)])) as StandCapacities;
  result.west += mainSeats - Object.values(result).reduce((a, b) => a + b, 0);
  return result;
}

/** Each extra deck adds usable rows across the stand's length. Existing capacity
 * is retained when a completed expansion becomes the next project's baseline. */
export function resizeStandCapacities(capacities: StandCapacities, oldTiers: StandTiers, newTiers: StandTiers, oldDesigns: StandDesigns, newDesigns: StandDesigns): StandCapacities {
  return Object.fromEntries(IMPACT_SIDES.map(side => [side,
    oldTiers[side] === newTiers[side] && oldDesigns[side] === newDesigns[side] ? capacities[side] :
      roundSeats((capacities[side] + (Math.max(1, Math.min(4, newTiers[side])) - Math.max(1, Math.min(4, oldTiers[side])))
        * (side === "north" || side === "south" ? 8000 : 5200))
        * standCapacityFactor(newDesigns[side]) / standCapacityFactor(oldDesigns[side]))
  ])) as StandCapacities;
}

export function projectedGroundCapacity(current: Stadium, draft: {
  standTiers: StandTiers; standDesigns: StandDesigns; cornerStands: CornerStands;
  standCapacities?: StandCapacities; seats: boolean; standing: boolean;
}, currentDesigns: StandDesigns, newGroundSides?: StandSide[]) {
  const base = getStandCapacities(current, currentDesigns);
  const sizes = draft.standCapacities ?? resizeStandCapacities(base,
    current.standTiers ?? { north: current.tiers, east: current.tiers, south: current.tiers, west: current.tiers },
    draft.standTiers, currentDesigns, draft.standDesigns);
  const sides = newGroundSides ?? IMPACT_SIDES;
  if (!sides.length) return 0;
  const main = sides.reduce((sum, side) => sum + Math.max(0, sizes[side]), 0);
  const corners = CORNERS.reduce((sum, key) => {
    const [a, b] = CORNER_SIDES[key];
    return sum + (draft.cornerStands[key] && sides.includes(a) && sides.includes(b) ? Math.round(Math.min(sizes[a], sizes[b]) * .05) : 0);
  }, 0);
  // Preserve the certified capacity of legacy grounds exactly until their bowl changes.
  if (!newGroundSides && (!draft.standCapacities || IMPACT_SIDES.every(side => draft.standCapacities![side] === base[side]))
    && IMPACT_SIDES.every(side => draft.standTiers[side] === (current.standTiers?.[side] ?? current.tiers) && draft.standDesigns[side] === currentDesigns[side])
    && CORNERS.every(key => draft.cornerStands[key] === (current.cornerStands?.[key] ?? current.corners))) return current.capacity;
  return Math.round((main + corners) / 100) * 100;
}

/** Structural work plus the incremental cost of constructing spectator places. */
export function stadiumSeatExpansionCost(before: number, after: number, standing: boolean) {
  return Math.max(0, after - before) * (standing ? 1400 : 2500);
}

/** Divide a whole-ground target between the four stands and any connected corners. */
export function allocateGroundTarget(target: number, corners: CornerStands): StandCapacities {
  const count = CORNERS.filter(key => corners[key]).length;
  const each = Math.max(0, Math.min(MAX_STAND_CAPACITY, Math.round(target / (4 + count * .05))));
  return { north: each, east: each, south: each, west: each };
}

/** Allocate additional places without exceeding the stand limits. Legacy stands
 * above the current limit can remain in service but cannot grow further. */
export function expandStandCapacities(current: StandCapacities, requested: number) {
  const sizes = { ...current };
  let remaining = Math.max(0, Math.floor(Number.isFinite(requested) ? requested : 0));
  while (remaining > 0) {
    const available = IMPACT_SIDES.filter(side => sizes[side] < MAX_STAND_CAPACITY);
    if (!available.length) break;
    const weight = available.reduce((sum, side) => sum + Math.max(1, current[side]), 0);
    const batch = remaining;
    for (const side of available) {
      const added = Math.min(MAX_STAND_CAPACITY - sizes[side], Math.max(1, Math.floor(batch * Math.max(1, current[side]) / weight)), remaining);
      sizes[side] += added;
      remaining -= added;
      if (!remaining) break;
    }
  }
  return sizes;
}

/** Include connected corner places in the adjacent stands' entry allocations. */
export function includeCornerPlaces(capacity: number, sizes: StandCapacities): StandCapacities {
  const result = { ...sizes };
  const remaining = Math.max(0, capacity - Object.values(result).reduce((a, b) => a + b, 0));
  const total = Object.values(result).reduce((a, b) => a + b, 0);
  let allocated = 0;
  for (const side of IMPACT_SIDES) {
    const extra = total ? Math.floor(remaining * sizes[side] / total) : 0;
    result[side] += extra;
    allocated += extra;
  }
  result.west += remaining - allocated;
  return result;
}

export function quoteStandStructure(current: Stadium, side: StandSide, design: StandDesigns[StandSide], tiers: number, currentDesigns: StandDesigns) {
  const previousTiers = current.standTiers?.[side] ?? current.tiers;
  return design === currentDesigns[side]
    ? getStandTierChangeCost(design, previousTiers, tiers, current.capacity)
    : getStandBuildCost(design, tiers, current.capacity);
}

export function estimateStandSeats(capacity: number, tiers: StandTiers, designs: StandDesigns): StandCapacities {
  const weights = IMPACT_SIDES.map(side => tierSize(tiers[side]) * (side === "north" || side === "south" ? 105 : 68) * standCapacityFactor(designs[side]));
  const total = weights.reduce((a, b) => a + b, 0);
  const result = Object.fromEntries(IMPACT_SIDES.map((side, i) => [side, Math.floor(capacity * weights[i] / total)])) as StandCapacities;
  result.west += capacity - Object.values(result).reduce((a, b) => a + b, 0);
  return result;
}
