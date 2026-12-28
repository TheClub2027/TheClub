import type { StandSide, StandRoofs } from "./stadium-designs";

export type RetractableRoofPosition = "Open" | "Closed";
export type RoofPanel = { minX: number; maxX: number; minZ: number; maxZ: number };

/** A bowl has one moving roof system even when several stands specify it. */
export function getRetractableRoofOwner(roofs: StandRoofs): StandSide | null {
  return (["south", "north", "east", "west"] as const).find(side => roofs[side] === "Retractable roof") ?? null;
}

/** The movable leaves span the bowl between the fixed stand canopies. */
export function getRetractableRoofPanels(side: StandSide, position: RetractableRoofPosition): RoofPanel[] {
  const longSide = side === "north" || side === "south";
  const along = longSide ? 59.5 : 41.5;
  const radial = longSide ? 41.5 : 59.5;
  const seam = 0.12;
  if (position === "Open") {
    return [-1, 1].map(sign => {
      // Park each full-size leaf beyond the pitch opening on its guide rails.
      const low = sign < 0 ? -2 * radial + seam : radial;
      const high = sign < 0 ? -radial : 2 * radial - seam;
      return longSide ? { minX: -along, maxX: along, minZ: low, maxZ: high } :
        { minX: low, maxX: high, minZ: -along, maxZ: along };
    });
  }
  return [-1, 1].map(direction => {
    const low = direction < 0 ? -radial : seam;
    const high = direction < 0 ? -seam : radial;
    return longSide ? { minX: -along, maxX: along, minZ: low, maxZ: high }
      : { minX: low, maxX: high, minZ: -along, maxZ: along };
  });
}

/** Translate the rigid leaves along the rails between parked and deployed bounds. */
export function getRetractableRoofMotion(side: StandSide, closedFraction: number): RoofPanel[] {
  const open = getRetractableRoofPanels(side, "Open");
  const closed = getRetractableRoofPanels(side, "Closed");
  const t = Math.max(0, Math.min(1, closedFraction));
  if (t === 0) return open;
  if (t === 1) return closed;
  return closed.map((panel, index) => Object.fromEntries((Object.keys(panel) as (keyof RoofPanel)[])
    .map(key => [key, open[index][key] + (panel[key] - open[index][key]) * t])) as RoofPanel);
}

/** Rigid sliding sections stack at the rim. Each section keeps its dimensions
 * throughout travel; the small vertical offsets clear adjacent panels. */
export function getRetractableRoofSlats(side: StandSide, closedFraction: number, sections = 4) {
  const count = Math.max(1, Math.min(8, Math.round(sections)));
  const t = Math.max(0, Math.min(1, closedFraction));
  // Deploy above the adjacent sections, then lower into the sealed position.
  const travel = Math.min(1, t / .9);
  const liftFraction = t <= .9 ? 1 : (1 - t) / .1;
  const longSide = side === "north" || side === "south";
  const radial = longSide ? 41.5 : 59.5;
  const closed = getRetractableRoofPanels(side, "Closed");
  return closed.flatMap((panel, half) => {
    const low = longSide ? panel.minZ : panel.minX;
    const high = longSide ? panel.maxZ : panel.maxX;
    const size = (high - low) / count;
    return Array.from({ length: count }, (_, index) => {
      const start = low + index * size;
      const parked = half === 0 ? -radial - size - (count - 1 - index) * .025 : radial + index * .025;
      const movingStart = parked + (start - parked) * travel;
      const bounds = longSide ? { ...panel, minZ: movingStart, maxZ: movingStart + size }
        : { ...panel, minX: movingStart, maxX: movingStart + size };
      return { bounds, lift: index * .46 * liftFraction };
    });
  });
}
