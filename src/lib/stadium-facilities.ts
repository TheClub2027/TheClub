import { getStandDesign, getPlannedStandRows, getStandMaxTiers, STAND_STRUCTURES, type StandDesigns, type StandSide } from "./stadium-designs";
export type StadiumFacilityKey = "carPark" | "superstore" | "restaurant" | "hotel" | "fanZone" | "museum" | "transportHub" | "trainingGround" | "trainingPitches" | "academy" | "youthStadium" | "medicalCentre";
export type FacilitySize = "Compact" | "Standard" | "Flagship";
export type FacilityLocation = "north" | "east" | "south" | "west";
export type StadiumLandSide = "north" | "east" | "south" | "west";
export const STADIUM_LAND_SIDES = [
  { id: "north", label: "North", district: "North approach" },
  { id: "east", label: "East", district: "East precinct" },
  { id: "south", label: "South", district: "South approach" },
  { id: "west", label: "West", district: "West precinct" },
] as const satisfies { id: StadiumLandSide; label: string; district: string }[];
export type FacilityLayout = { style: string; size: FacilitySize; location: FacilityLocation; position?: { x: number; z: number } };
export type StadiumFacilityPlan = Record<StadiumFacilityKey, FacilityLayout>;
export type FacilitySiteFootprint = { key: StadiumFacilityKey; x: number; z: number; width: number; depth: number };

export function facilitySiteHasCollision(candidate: FacilitySiteFootprint, existing: FacilitySiteFootprint[], clearance = 3) {
  return existing.some((site) => site.key !== candidate.key && Math.abs(candidate.x - site.x) < (candidate.width + site.width) / 2 + clearance && Math.abs(candidate.z - site.z) < (candidate.depth + site.depth) / 2 + clearance);
}

const SITE_LAND_COSTS: Record<string, number> = {
  "Dense terraces": 1_750_000,
  "Railway quarter": 1_550_000,
  "Waterside quay": 2_250_000,
  "Industrial fringe": 1_050_000,
  Parkland: 1_250_000,
  "Hillside green": 1_150_000,
  "Suburban campus": 1_300_000,
  "Market streets": 1_950_000,
  "Harbour edge": 2_650_000,
  "Riverside mills": 1_850_000,
};

export type StadiumLandParcel = { centerX: number; centerZ: number; width: number; depth: number };
// Keep the development sites beyond every generated house row, landmark,
// public road and waterfront edge. The full parcel accommodates the largest
// four-tier stand plan with a clear perimeter. Acquiring a plot therefore
// reserves genuinely vacant land; it never requires clearing a building.
export const STADIUM_LAND_PARCEL_OFFSET = 520;
export const STADIUM_LAND_PARCEL_LONG = 360;
export const STADIUM_LAND_PARCEL_SHORT = 340;
export const STADIUM_LAND_PARCEL_REACH = STADIUM_LAND_PARCEL_OFFSET + STADIUM_LAND_PARCEL_SHORT / 2 + 36;

export function getStadiumLandParcel(siteInnerX: number, siteInnerZ: number, side: StadiumLandSide): StadiumLandParcel {
  if (side === "north") return { centerX: 0, centerZ: -(siteInnerZ + STADIUM_LAND_PARCEL_OFFSET), width: STADIUM_LAND_PARCEL_LONG, depth: STADIUM_LAND_PARCEL_SHORT };
  if (side === "south") return { centerX: 0, centerZ: siteInnerZ + STADIUM_LAND_PARCEL_OFFSET, width: STADIUM_LAND_PARCEL_LONG, depth: STADIUM_LAND_PARCEL_SHORT };
  if (side === "east") return { centerX: siteInnerX + STADIUM_LAND_PARCEL_OFFSET, centerZ: 0, width: STADIUM_LAND_PARCEL_SHORT, depth: STADIUM_LAND_PARCEL_LONG };
  return { centerX: -(siteInnerX + STADIUM_LAND_PARCEL_OFFSET), centerZ: 0, width: STADIUM_LAND_PARCEL_SHORT, depth: STADIUM_LAND_PARCEL_LONG };
}

export type StadiumLandAccessRoad = { x: number; z: number; width: number; depth: number };

/**
 * Connect a vacant development parcel to the stadium's outer road loop. Routes
 * run beyond the existing housing rows and join the loop at its east or west
 * side, rather than cutting a straight path through the neighborhood.
 */
export function getStadiumLandAccessRoads(siteInnerX: number, siteInnerZ: number, side: StadiumLandSide): StadiumLandAccessRoad[] {
  const parcel = getStadiumLandParcel(siteInnerX, siteInnerZ, side);
  const roadWidth = 7.2;
  const eastRoadX = siteInnerX + 220;
  const westRoadX = -(siteInnerX + 220);
  const eastCampusRoadX = siteInnerX + 91;
  const westCampusRoadX = -(siteInnerX + 91);
  const northRoadZ = -(siteInnerZ + 115);
  const southRoadZ = siteInnerZ + 88;
  if (side === "north" || side === "south") {
    const innerEdge = side === "north" ? parcel.centerZ + parcel.depth / 2 : parcel.centerZ - parcel.depth / 2;
    const approachZ = innerEdge + (side === "north" ? 4 : -4);
    const streetX = eastRoadX;
    const streetZ = side === "north" ? northRoadZ : southRoadZ;
    return [
      { x: streetX, z: (streetZ + approachZ) / 2, width: roadWidth, depth: Math.abs(approachZ - streetZ) },
      { x: (eastCampusRoadX + streetX) / 2, z: streetZ, width: streetX - eastCampusRoadX, depth: roadWidth },
    ];
  }

  const innerEdge = side === "east" ? parcel.centerX - parcel.width / 2 : parcel.centerX + parcel.width / 2;
  const approachX = innerEdge + (side === "east" ? -4 : 4);
  const outerRoadX = side === "east" ? eastRoadX : westRoadX;
  const campusRoadX = side === "east" ? eastCampusRoadX : westCampusRoadX;
  return [
    { x: (outerRoadX + approachX) / 2, z: 0, width: Math.abs(approachX - outerRoadX), depth: roadWidth },
    { x: outerRoadX, z: northRoadZ / 2, width: roadWidth, depth: Math.abs(northRoadZ) },
    { x: (campusRoadX + outerRoadX) / 2, z: northRoadZ, width: Math.abs(outerRoadX - campusRoadX), depth: roadWidth },
  ];
}

export function siteParcelAcquisitionCost(siteSetting: string | undefined, side: StadiumLandSide, capacity: number) {
  const base = SITE_LAND_COSTS[siteSetting ?? ""] ?? 1_400_000;
  const groundScale = Math.max(0.72, Math.min(2.05, Math.sqrt(Math.max(5_000, capacity) / 10_000)));
  const sideScale = side === "east" || side === "west" ? 1.08 : 0.96;
  return Math.round(base * groundScale * sideScale / 10_000) * 10_000;
}

export function campusPlotIsOwned(
  x: number,
  z: number,
  width: number,
  depth: number,
  siteInnerX: number,
  siteInnerZ: number,
  acquiredLand: StadiumLandSide[] = [],
) {
  const baseLimitX = siteInnerX + 65;
  const baseLimitZ = siteInnerZ + 65;
  if (Math.abs(x) + width / 2 <= baseLimitX && Math.abs(z) + depth / 2 <= baseLimitZ) return true;

  return acquiredLand.some((side) => {
    const plot = getStadiumLandParcel(siteInnerX, siteInnerZ, side);
    return Math.abs(x - plot.centerX) + width / 2 <= plot.width / 2 && Math.abs(z - plot.centerZ) + depth / 2 <= plot.depth / 2;
  });
}

export const FACILITY_DESIGNS: Record<StadiumFacilityKey, { label: string; styles: string[]; defaultStyle: string; defaultLocation: FacilityLocation }> = {
  carPark: { label: "Car park", styles: ["Gravel terrace", "Marked asphalt", "Open parking deck", "Solar canopy"], defaultStyle: "Gravel terrace", defaultLocation: "east" },
  superstore: { label: "Superstore", styles: ["Heritage brick", "Flagship glass", "Market hall"], defaultStyle: "Heritage brick", defaultLocation: "west" },
  restaurant: { label: "Restaurant", styles: ["Clubhouse grill", "Garden courtyard", "Glass dining room"], defaultStyle: "Clubhouse grill", defaultLocation: "north" },
  hotel: { label: "Hotel", styles: ["Boutique brick", "City glass tower", "Garden hotel"], defaultStyle: "Boutique brick", defaultLocation: "south" },
  fanZone: { label: "Fan zone", styles: ["Covered terrace", "Family garden", "Street food court"], defaultStyle: "Covered terrace", defaultLocation: "north" },
  museum: { label: "Museum", styles: ["Heritage pavilion", "Interactive gallery", "Club archive"], defaultStyle: "Heritage pavilion", defaultLocation: "west" },
  transportHub: { label: "Transport hub", styles: ["Coach terminal", "Rail plaza", "Mobility interchange"], defaultStyle: "Coach terminal", defaultLocation: "east" },
  trainingGround: { label: "Training centre", styles: ["Performance centre", "Brick pavilion", "Glass performance lab"], defaultStyle: "Performance centre", defaultLocation: "west" },
  trainingPitches: { label: "Training pitches", styles: ["Natural grass complex", "Hybrid training park", "All-weather campus"], defaultStyle: "Natural grass complex", defaultLocation: "north" },
  academy: { label: "Academy campus", styles: ["Academy lodge", "Learning campus", "Player pathway centre"], defaultStyle: "Academy lodge", defaultLocation: "east" },
  medicalCentre: { label: "Medical centre", styles: ["Sports clinic", "Rehabilitation centre", "Performance hospital"], defaultStyle: "Sports clinic", defaultLocation: "south" },
  youthStadium: { label: "Youth stadium", styles: ["Community bowl", "Academy terrace", "Covered youth arena"], defaultStyle: "Community bowl", defaultLocation: "south" },
};

export const FACILITY_SIZES: FacilitySize[] = ["Compact", "Standard", "Flagship"];
export const FACILITY_LOCATIONS: { id: FacilityLocation; label: string }[] = [
  { id: "north", label: "North approach" }, { id: "east", label: "East precinct" },
  { id: "south", label: "South approach" }, { id: "west", label: "West precinct" },
];

const DEFAULT_SIZE: FacilitySize = "Standard";
const SIZE_FACTOR: Record<FacilitySize, number> = { Compact: 0.72, Standard: 1, Flagship: 1.65 };
const PREMIUM_STYLES = new Set(["Flagship glass", "Glass dining room", "City glass tower", "Interactive gallery", "Solar canopy", "Mobility interchange", "Glass performance lab", "Hybrid training park", "Learning campus", "Covered youth arena", "Performance hospital"]);
const VALUE_STYLES = new Set(["Gravel terrace", "Heritage brick", "Clubhouse grill", "Covered terrace", "Coach terminal", "Natural grass complex", "Academy lodge", "Community bowl"]);
const REVENUE_STYLES = new Set(["Flagship glass", "Market hall", "Glass dining room", "City glass tower", "Street food court", "Interactive gallery", "Mobility interchange"]);

export function defaultFacilityPlan(): StadiumFacilityPlan {
  return Object.fromEntries(Object.entries(FACILITY_DESIGNS).map(([key, definition]) => [key, { style: definition.defaultStyle, size: DEFAULT_SIZE, location: definition.defaultLocation }])) as StadiumFacilityPlan;
}

export function normalizeFacilityPlan(plan?: Partial<StadiumFacilityPlan>): StadiumFacilityPlan {
  const defaults = defaultFacilityPlan();
  for (const key of Object.keys(FACILITY_DESIGNS) as StadiumFacilityKey[]) {
    const candidate = plan?.[key];
    if (!candidate) continue;
    defaults[key] = {
      style: FACILITY_DESIGNS[key].styles.includes(candidate.style) ? candidate.style : defaults[key].style,
      size: FACILITY_SIZES.includes(candidate.size) ? candidate.size : defaults[key].size,
      location: FACILITY_LOCATIONS.some((location) => location.id === candidate.location) ? candidate.location : defaults[key].location,
      ...(candidate.position && Number.isFinite(candidate.position.x) && Number.isFinite(candidate.position.z)
        ? { position: { x: Math.max(-1200, Math.min(1200, candidate.position.x)), z: Math.max(-1200, Math.min(1200, candidate.position.z)) } }
        : {}),
    };
  }
  return defaults;
}

export function facilitySizeFactor(size: FacilitySize) {
  return SIZE_FACTOR[size];
}

export function facilityBuildFactor(layout: FacilityLayout) {
  const stylePremium = PREMIUM_STYLES.has(layout.style) ? 0.24 : VALUE_STYLES.has(layout.style) ? -0.06 : 0.08;
  return SIZE_FACTOR[layout.size] * (1 + stylePremium);
}

export function facilityRevenueFactor(layout: FacilityLayout) {
  return SIZE_FACTOR[layout.size] * (REVENUE_STYLES.has(layout.style) ? 1.12 : 1);
}

export function facilityLayoutChangeCost(baseCost: number, previous: FacilityLayout, next: FacilityLayout) {
  const moved = Math.hypot((previous.position?.x ?? 0) - (next.position?.x ?? 0), (previous.position?.z ?? 0) - (next.position?.z ?? 0)) > 1;
  if (previous.style === next.style && previous.size === next.size && previous.location === next.location && !moved) return 0;
  const sizeRefit = Math.abs(SIZE_FACTOR[next.size] - SIZE_FACTOR[previous.size]) * 0.55;
  const styleRefit = previous.style === next.style ? 0 : 0.2 + (PREMIUM_STYLES.has(next.style) ? 0.12 : 0);
  const siteRefit = (previous.location === next.location && !moved) ? 0 : moved ? 0.22 : 0.14;
  return Math.round(baseCost * (0.12 + sizeRefit + styleRefit + siteRefit));
}

/** Shared with the 3D scene so a purchased plot always matches its preview. */
export function getStadiumSiteDimensions(capacity: number, tiers: Record<StandSide, number>, designs: StandDesigns, places?: Record<StandSide, number>) {
  const compact = capacity <= 10_000;
  const rows = compact ? 6 : capacity <= 16_000 ? 7 : capacity >= 45_000 ? 13 : capacity >= 30_000 ? 11 : 9;
  const extent = (side: StandSide) => {
    const profile = getStandDesign(designs[side]).profile;
    const structure = STAND_STRUCTURES[profile];
    const sideRows = getPlannedStandRows(designs[side], rows, side, capacity, tiers[side], places?.[side]);
    const run = sideRows * structure.treadDepth + (compact ? 2.5 : capacity >= 30_000 ? 4.5 : 3.8);
    return (side === "north" || side === "south" ? 41.5 : 59.5) + (Math.min(getStandMaxTiers(designs[side]), tiers[side]) - 1) * run + sideRows * structure.treadDepth + 11;
  };
  return { x: Math.max(76, extent("east"), extent("west")), z: Math.max(57, extent("north"), extent("south")) };
}

export function findStadiumParcelPosition(side: StadiumLandSide, innerX: number, innerZ: number, width: number, depth: number, occupied: FacilitySiteFootprint[], key: StadiumFacilityKey) {
  const plot = getStadiumLandParcel(innerX, innerZ, side);
  for (let ring = 0; ring <= 12; ring++) {
    for (let dx = -ring; dx <= ring; dx++) for (let dz = -ring; dz <= ring; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
      const x = Math.round(plot.centerX + dx * 12), z = Math.round(plot.centerZ + dz * 12);
      if (Math.abs(x - plot.centerX) + width / 2 + 8 > plot.width / 2 || Math.abs(z - plot.centerZ) + depth / 2 + 8 > plot.depth / 2) continue;
      if (!facilitySiteHasCollision({ key, x, z, width, depth }, occupied, 8)) return { x, z };
    }
  }
  return null;
}

export const FACILITY_BASE_DIMENSIONS: Record<StadiumFacilityKey, { width: number; depth: number }> = {
  carPark: { width: 48, depth: 34 }, superstore: { width: 20, depth: 14 }, restaurant: { width: 21, depth: 15 }, hotel: { width: 25, depth: 16 }, fanZone: { width: 23, depth: 15 }, museum: { width: 21, depth: 13 }, transportHub: { width: 23, depth: 14 }, trainingGround: { width: 30, depth: 20 }, trainingPitches: { width: 68, depth: 47 }, academy: { width: 26, depth: 18 }, youthStadium: { width: 58, depth: 44 }, medicalCentre: { width: 25, depth: 18 }
};

export function getFacilityFootprint(key: StadiumFacilityKey, level: number, size: FacilitySize, capacity: number) {
  const scale = Math.max(0.78, Math.min(1, 0.66 + Math.sqrt(Math.max(0.42, Math.min(1.8, capacity / 24600))) * 0.34)) * facilitySizeFactor(size);
  if (key === "carPark") return { width: (capacity >= 18000 ? 48 : 32) * scale + level * 2.5, depth: (capacity >= 18000 ? 34 : 24) * scale + level * 1.5 };
  const base = FACILITY_BASE_DIMENSIONS[key];
  return { width: (base.width + level * 1.5) * scale, depth: base.depth * scale };
}

export function validateStadiumFacilityPlots(capacity: number, innerX: number, innerZ: number, land: StadiumLandSide[], sites: FacilitySiteFootprint[]) {
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i];
    if (!campusPlotIsOwned(site.x, site.z, site.width, site.depth, innerX, innerZ, land)) return FACILITY_DESIGNS[site.key].label + " extends beyond club land.";
    if (facilitySiteHasCollision(site, sites.slice(0, i), 3)) return FACILITY_DESIGNS[site.key].label + " overlaps another facility.";
  }
  return null;
}

export const FACILITY_SITE_ORDER: StadiumFacilityKey[] = ["superstore", "restaurant", "hotel", "fanZone", "museum", "transportHub", "carPark", "trainingGround", "trainingPitches", "academy", "youthStadium", "medicalCentre"];
export function defaultFacilityPosition(key: StadiumFacilityKey, location: FacilityLocation, width: number, depth: number, innerX: number, innerZ: number) {
  const index = FACILITY_SITE_ORDER.indexOf(key) - 3;
  const edgeX = innerX + 36, edgeZ = innerZ + 36;
  const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
  let x = location === "east" ? edgeX : location === "west" ? -edgeX : clamp(index * 26, edgeX);
  let z = location === "north" ? -edgeZ : location === "south" ? edgeZ : clamp(index * 22, edgeZ);
  if (Math.abs(x) < innerX && Math.abs(z) < innerZ) {
    if (innerX - Math.abs(x) < innerZ - Math.abs(z)) x = Math.sign(x || 1) * (innerX + width / 2 + 8);
    else z = Math.sign(z || 1) * (innerZ + depth / 2 + 8);
  }
  return { x, z };
}
