import type { Roof, StandRoofs, StandTiers, StandDesigns } from "./game";
import { standCapacityFactor } from "./stadium-designs";

const SIDES = ["north", "east", "south", "west"] as const;

/** An indicative share of the main stands, weighted by their designed size.
 * Corner seating and exact roof overhangs are not included in this estimate. */
export function estimateMainStandRoofCoverage(tiers: StandTiers, designs: StandDesigns, roofs: StandRoofs) {
  let total = 0;
  let covered = 0;
  for (const side of SIDES) {
    const length = side === "north" || side === "south" ? 105 : 68;
    const weight = Math.max(0, tiers[side]) * length * standCapacityFactor(designs[side]);
    total += weight;
    if (roofs[side] !== ("Open sky" satisfies Roof)) covered += weight;
  }
  return total ? Math.round(covered / total * 100) : 0;
}

export function getPitchInspection(condition: number, drainage: number, heating: boolean) {
  return {
    condition: condition >= 85 ? "Excellent" : condition >= 65 ? "Good" : condition >= 45 ? "Needs attention" : "Poor",
    drainage: drainage >= 80 ? "High specification" : drainage >= 55 ? "Standard" : "Limited",
    heating: heating ? "Installed" : "Not installed",
    priority: condition < 65 ? "Review the playing surface" : drainage < 55 ? "Review drainage capacity" : "Maintain the current surface",
  };
}
