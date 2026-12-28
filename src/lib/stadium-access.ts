import type { Stadium } from "./game";
import {
  FACILITY_DESIGNS, FACILITY_SITE_ORDER, campusPlotIsOwned, defaultFacilityPosition,
  getFacilityFootprint, getStadiumLandParcel, getStadiumSiteDimensions, normalizeFacilityPlan,
  type FacilitySiteFootprint, type StadiumFacilityKey, type StadiumLandSide
} from "./stadium-facilities";
import { defaultStandDesigns } from "./stadium-designs";

export const FACILITY_LEVEL_KEYS: Record<StadiumFacilityKey, keyof Stadium> = {
  carPark: "carParkLevel", superstore: "superstoreLevel", restaurant: "restaurantLevel", hotel: "hotelLevel",
  fanZone: "fanZoneLevel", museum: "museumLevel", transportHub: "transportHubLevel",
  trainingGround: "trainingCentreLevel", trainingPitches: "trainingPitchesLevel", academy: "academyCampusLevel",
  youthStadium: "youthStadiumLevel", medicalCentre: "medicalCentreLevel"
};
type Point = { x: number; z: number };
type Rect = { left: number; right: number; top: number; bottom: number };
const rect = (p: Point, w: number, d: number, margin = 0): Rect => ({
  left: p.x - w / 2 - margin, right: p.x + w / 2 + margin,
  top: p.z - d / 2 - margin, bottom: p.z + d / 2 + margin
});
const inside = (p: Point, r: Rect) => p.x >= r.left && p.x <= r.right && p.z >= r.top && p.z <= r.bottom;
const interior = (p: Point, r: Rect) => p.x > r.left + .001 && p.x < r.right - .001 && p.z > r.top + .001 && p.z < r.bottom - .001;
function clearSegment(a: Point, b: Point, obstacles: Rect[]) {
  if (a.x !== b.x && a.z !== b.z) return false;
  return !obstacles.some(r => a.x === b.x
    ? a.x > r.left + .001 && a.x < r.right - .001 && Math.max(a.z, b.z) > r.top + .001 && Math.min(a.z, b.z) < r.bottom - .001
    : a.z > r.top + .001 && a.z < r.bottom - .001 && Math.max(a.x, b.x) > r.left + .001 && Math.min(a.x, b.x) < r.right - .001);
}

/** Route along rectilinear corridors around buildings, with clearance for a walkway. */
export function routeCampusPath(start: Point, end: Point, obstacles: Rect[], bounds: Rect): Point[] | null {
  if (!inside(start, bounds) || !inside(end, bounds) || obstacles.some(r => interior(start, r) || interior(end, r))) return null;
  const xs = [...new Set([start.x, end.x, bounds.left, bounds.right, ...obstacles.flatMap(r => [r.left, r.right])])].filter(x => x >= bounds.left && x <= bounds.right).sort((a,b) => a-b);
  const zs = [...new Set([start.z, end.z, bounds.top, bounds.bottom, ...obstacles.flatMap(r => [r.top, r.bottom])])].filter(z => z >= bounds.top && z <= bounds.bottom).sort((a,b) => a-b);
  const nodes = xs.flatMap(x => zs.map(z => ({ x, z })));
  const index = (p: Point) => xs.indexOf(p.x) * zs.length + zs.indexOf(p.z);
  const first = index(start), last = index(end);
  const distance = new Map<number, number>([[first, 0]]), previous = new Map<number, number>(), visited = new Set<number>();
  // A* keeps the campus inspection responsive even with many facilities.
  const heap: { index: number; score: number; distance: number }[] = [];
  const heuristic = (p: Point) => Math.abs(p.x - end.x) + Math.abs(p.z - end.z);
  const push = (entry: typeof heap[number]) => {
    heap.push(entry);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent].score <= entry.score) break;
      heap[i] = heap[parent]; i = parent;
    }
    heap[i] = entry;
  };
  const pop = () => {
    const top = heap[0], tail = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let child = i * 2 + 1;
        if (child + 1 < heap.length && heap[child + 1].score < heap[child].score) child++;
        if (heap[child].score >= tail.score) break;
        heap[i] = heap[child]; i = child;
      }
      heap[i] = tail;
    }
    return top;
  };
  push({ index: first, score: heuristic(start), distance: 0 });
  while (true) {
    if (!heap.length) return null;
    const entry = pop(), current = entry.index, best = entry.distance;
    if (visited.has(current) || best !== distance.get(current)) continue;
    if (current === last) break;
    visited.add(current);
    const ix = Math.floor(current / zs.length), iz = current % zs.length;
    for (const [nx, nz] of [[ix-1,iz],[ix+1,iz],[ix,iz-1],[ix,iz+1]]) {
      if (nx < 0 || nx >= xs.length || nz < 0 || nz >= zs.length) continue;
      const next = nx * zs.length + nz, a = nodes[current], b = nodes[next];
      if (visited.has(next) || !clearSegment(a, b, obstacles)) continue;
      const d = best + Math.abs(a.x-b.x) + Math.abs(a.z-b.z);
      if (d < (distance.get(next) ?? Infinity)) { distance.set(next, d); previous.set(next, current); push({ index: next, distance: d, score: d + heuristic(b) }); }
    }
  }
  const path: Point[] = [];
  for (let i = last; ; i = previous.get(i)!) { path.push(nodes[i]); if (i === first) break; }
  path.reverse();
  return path.filter((p, i) => i === 0 || i === path.length-1 ||
    !((path[i-1].x === p.x && p.x === path[i+1].x) || (path[i-1].z === p.z && p.z === path[i+1].z)));
}

export function getCampusAccessPlan(stadium: Stadium) {
  const designs = stadium.standDesigns ?? defaultStandDesigns(stadium.architecture);
  const tiers = stadium.standTiers ?? { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers };
  const { x: innerX, z: innerZ } = getStadiumSiteDimensions(stadium.capacity, tiers, designs);
  const layouts = normalizeFacilityPlan(stadium.facilityPlan);
  const sites: FacilitySiteFootprint[] = FACILITY_SITE_ORDER.flatMap(key => {
    const raw = stadium[FACILITY_LEVEL_KEYS[key]];
    const legacy = key === "carPark" || key === "superstore" || key === "restaurant" || key === "hotel" ? stadium[key] : false;
    const level = typeof raw === "number" ? raw : legacy ? 1 : 0;
    if (level <= 0) return [];
    const layout = layouts[key], size = getFacilityFootprint(key, level, layout.size, stadium.capacity);
    const position = layout.position ?? defaultFacilityPosition(key, layout.location, size.width, size.depth, innerX, innerZ);
    return [{ key, ...position, ...size }];
  });
  const land = stadium.acquiredLand ?? [];
  const results = sites.map(site => {
    const owned = campusPlotIsOwned(site.x, site.z, site.width, site.depth, innerX, innerZ, land);
    const base = rect({x:0,z:0}, (innerX+65)*2, (innerZ+65)*2);
    const side = land.find(s => {
      const p = getStadiumLandParcel(innerX, innerZ, s);
      return Math.abs(site.x-p.centerX)+site.width/2 <= p.width/2 && Math.abs(site.z-p.centerZ)+site.depth/2 <= p.depth/2;
    }) as StadiumLandSide | undefined;
    let bounds = base, starts: Point[] = [
      {x: innerX+24,z:0},{x:-innerX-24,z:0},{x:0,z:innerZ+24},{x:0,z:-innerZ-24}
    ];
    if (!(site.x - site.width/2 >= base.left && site.x + site.width/2 <= base.right && site.z - site.depth/2 >= base.top && site.z + site.depth/2 <= base.bottom) && side) {
      const parcel = getStadiumLandParcel(innerX, innerZ, side);
      bounds = rect({x:parcel.centerX,z:parcel.centerZ}, parcel.width, parcel.depth);
      starts = [{x: parcel.centerX + (side === "east" ? -parcel.width/2 : side === "west" ? parcel.width/2 : 0),
        z: parcel.centerZ + (side === "north" ? parcel.depth/2 : side === "south" ? -parcel.depth/2 : 0)}];
    }
    const obstacles = sites.map(s => rect(s, s.width, s.depth, s.key === site.key ? 1.5 : 3));
    if (bounds === base) obstacles.push(rect({x:0,z:0}, innerX*2, innerZ*2, 2));
    const ends = [
      {x:site.x-site.width/2-3,z:site.z},{x:site.x+site.width/2+3,z:site.z},
      {x:site.x,z:site.z-site.depth/2-3},{x:site.x,z:site.z+site.depth/2+3}
    ];
    let path: Point[] | null = null, length = Infinity;
    if (owned) for (const start of starts) for (const end of ends) {
      const candidate = routeCampusPath(start, end, obstacles, bounds);
      if (!candidate) continue;
      const d = candidate.slice(1).reduce((sum, p, i) => sum + Math.abs(p.x-candidate[i].x) + Math.abs(p.z-candidate[i].z), 0);
      if (d < length) { path = candidate; length = d; }
    }
    return { ...site, label: FACILITY_DESIGNS[site.key].label, owned, path, length: Number.isFinite(length) ? Math.round(length) : null };
  });
  return { sites: results, connected: results.filter(s => s.path).length, total: results.length,
    disconnected: results.filter(s => !s.path).map(s => s.label) };
}
