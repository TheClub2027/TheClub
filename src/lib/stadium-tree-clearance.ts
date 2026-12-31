/** Four separate access streets terminate at the pedestrian plaza. */
export function getStadiumApproachStreets(innerX: number, innerZ: number): StadiumFootprint[] {
  const length = 81;
  return [-1, 1].flatMap(side => [
    { x: 0, z: side * (innerZ + 24 + length / 2), width: 13, depth: length },
    { x: side * (innerX + 24 + length / 2), z: 0, width: length, depth: 13 },
  ]);
}

/** Keep planting clear of the plaza and the actual straight approach streets. */
export function isStadiumTreeClearOfRoads(x: number, z: number, innerX: number, innerZ: number, scale = 1) {
  return clearOfStadiumStreets(x, z, scale, [
    { x: 0, z: 0, width: (innerX + 24) * 2, depth: (innerZ + 24) * 2 },
    ...getStadiumApproachStreets(innerX, innerZ),
  ]);
}

export function stadiumFootprintClearsPlazaAndApproaches(footprint: StadiumFootprint, innerX: number, innerZ: number) {
  return stadiumFootprintClearsStreets(footprint, [
    { x: 0, z: 0, width: (innerX + 24) * 2, depth: (innerZ + 24) * 2 },
    ...getStadiumApproachStreets(innerX, innerZ),
  ], 1);
}

/** Canopies and trunks must clear the entire street footprint, including junctions. */
export function clearOfStadiumStreets(x: number, z: number, scale: number,
  streets: readonly { x: number; z: number; width: number; depth: number }[]) {
  const clearance = 1.2 + Math.max(0, scale) * 2.7;
  return streets.every(street => {
    const dx = Math.max(0, Math.abs(x - street.x) - street.width / 2);
    const dz = Math.max(0, Math.abs(z - street.z) - street.depth / 2);
    return Math.hypot(dx, dz) > clearance;
  });
}

/** Buildings need their whole footprint clear of new access roads. */
export function stadiumFootprintClearsStreets(
  footprint: { x: number; z: number; width: number; depth: number },
  streets: readonly { x: number; z: number; width: number; depth: number }[],
  setback = 2,
) {
  return streets.every(street =>
    Math.abs(footprint.x - street.x) >= (footprint.width + street.width) / 2 + setback ||
    Math.abs(footprint.z - street.z) >= (footprint.depth + street.depth) / 2 + setback);
}

/** Reject buildings whose footprint crosses the stadium's elliptical loop road. */
export function stadiumFootprintClearsLoop(
  footprint: { x: number; z: number; width: number; depth: number }, innerX: number, innerZ: number,
) {
  const nearX = Math.max(0, Math.abs(footprint.x) - footprint.width / 2 - 1);
  const nearZ = Math.max(0, Math.abs(footprint.z) - footprint.depth / 2 - 1);
  const farX = Math.abs(footprint.x) + footprint.width / 2 + 1;
  const farZ = Math.abs(footprint.z) + footprint.depth / 2 + 1;
  const outside = (nearX / (innerX + 63)) ** 2 + (nearZ / (innerZ + 57)) ** 2 >= 1;
  const inside = (farX / (innerX + 43)) ** 2 + (farZ / (innerZ + 39)) ** 2 <= 1;
  return outside || inside;
}

export type StadiumFootprint = { x: number; z: number; width: number; depth: number };

/** Resolve district lots after roads, waterways and railway reservations are known. */
export function planStadiumDistrictLots<T extends { landmark: boolean; footprint: StadiumFootprint }>(
  candidates: readonly T[], roads: readonly StadiumFootprint[], reserved: readonly StadiumFootprint[], innerX: number, innerZ: number,
): T[] {
  const accepted: T[] = [];
  const occupied: StadiumFootprint[] = [...roads, ...reserved];
  for (const candidate of [...candidates.filter(item => item.landmark), ...candidates.filter(item => !item.landmark)]) {
    if (!stadiumFootprintClearsPlazaAndApproaches(candidate.footprint, innerX, innerZ)
      || !stadiumFootprintClearsStreets(candidate.footprint, occupied, 1)) continue;
    accepted.push(candidate);
    occupied.push(candidate.footprint);
  }
  return accepted;
}

export function clearOfScreenRoads(x: number, y: number, radius: number,
  roads: readonly (readonly [number, number, number, number])[]) {
  return roads.every(([ax, ay, bx, by]) => {
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) > radius;
  });
}

/** Shared by the illustrated loading and unavailable views. Widths are half widths. */
export const STADIUM_ILLUSTRATED_ROADS = [
  [-30, 469, 345, 285, 16.5], [-18, 532, 406, 324, 16.5],
  [600, 600, 1040, 387, 16.5], [-80, 287, 1040, 536, 16.5],
  [0, 278, 1000, 278, 9], [92, 158, 92, 560, 6], [908, 158, 908, 560, 6],
] as const;

export function clearOfIllustratedStadiumRoads(x: number, y: number, canopyRadius: number) {
  return STADIUM_ILLUSTRATED_ROADS.every(([ax, ay, bx, by, halfWidth]) =>
    clearOfScreenRoads(x, y, canopyRadius + halfWidth + 2, [[ax, ay, bx, by]]));
}
