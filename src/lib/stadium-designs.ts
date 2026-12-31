import type { Roof, StadiumArchitecture } from "./game";

export type StandSide = "north" | "east" | "south" | "west";
export type StandProfile = "terrace" | "cantilever" | "glass" | "bowl" | "corner" | "standing" | "truss" | "hospitality" | "crescent" | "heritage" | "retractable" | "asymmetric" | "giant-end" | "brick-pavilion" | "modular" | "split-level" | "open-bank" | "ribbon" | "terraced-amphitheatre" | "metal-shroud" | "cable-ring" | "sweeping-canopy" | "urban-grandstand" | "twin-span";

export const STAND_DESIGN_OPTIONS = [
  { id: "compact-terrace", name: "West End Terrace", detail: "Compact single-deck home end", cost: 1_800_000, sheet: 1, tile: 0, roof: "Open sky", preferredTiers: 1, profile: "terrace" },
  { id: "dual-deck-cantilever", name: "Cantilever Grandstand", detail: "Two decks · long unsupported canopy", cost: 2_650_000, sheet: 1, tile: 1, roof: "Cantilever", preferredTiers: 2, profile: "cantilever" },
  { id: "glass-gallery", name: "Glass Galleria", detail: "Layered seating · glazed concourse", cost: 3_250_000, sheet: 1, tile: 2, roof: "Glazed shell", preferredTiers: 2, profile: "glass" },
  { id: "deep-bowl-four-tier", name: "Four-Tier Bowl", detail: "Tall signature stand · continuous roof", cost: 4_200_000, sheet: 1, tile: 3, roof: "Continuous bowl", preferredTiers: 4, profile: "bowl" },
  { id: "curved-corner", name: "Curved Corner", detail: "Wraps the bowl without a hard gap", cost: 2_250_000, sheet: 1, tile: 4, roof: "Wave canopy", preferredTiers: 2, profile: "corner" },
  { id: "matched-bowl-corner", name: "Matched Bowl Link", detail: "Blends the neighbouring stands into one continuous corner", cost: 2_450_000, sheet: 1, tile: 4, roof: "Continuous bowl", preferredTiers: 2, profile: "corner" },
  { id: "rail-standing", name: "Safe-Standing Terrace", detail: "Rail seats · steep compact rake", cost: 1_750_000, sheet: 1, tile: 5, roof: "Cantilever", preferredTiers: 1, profile: "standing" },
  { id: "steel-truss", name: "Foundry Truss", detail: "Exposed steelwork · floating roof", cost: 2_500_000, sheet: 2, tile: 0, roof: "Lattice roof", preferredTiers: 2, profile: "truss" },
  { id: "executive-gallery", name: "Executive Gallery", detail: "Hospitality deck and glass suites", cost: 3_600_000, sheet: 2, tile: 1, roof: "Glazed shell", preferredTiers: 2, profile: "hospitality" },
  { id: "sweeping-bowl", name: "Crescent Bowl", detail: "Sweeping curved rake and roofline", cost: 3_700_000, sheet: 2, tile: 2, roof: "Continuous bowl", preferredTiers: 3, profile: "crescent" },
  { id: "heritage-pavilion", name: "Heritage Pavilion", detail: "Brickwork, balconies and a new roof", cost: 2_300_000, sheet: 2, tile: 3, roof: "Flat canopy", preferredTiers: 1, profile: "heritage" },
  { id: "retractable-shell", name: "Retractable Shell", detail: "Twin sliding roof leaves", cost: 4_800_000, sheet: 2, tile: 4, roof: "Retractable roof", preferredTiers: 3, profile: "retractable" },
  { id: "asymmetric-galleria", name: "Asymmetric Galleria", detail: "Glass corner with a sweeping canopy", cost: 4_100_000, sheet: 2, tile: 5, roof: "Wave canopy", preferredTiers: 2, profile: "asymmetric" },
  { id: "terrace-wall", name: "The Wall", detail: "One uninterrupted steep end · four-deck scale with no intermediate balcony", cost: 5_200_000, sheet: 1, tile: 3, roof: "Cantilever", preferredTiers: 1, profile: "giant-end" },
  { id: "arched-brick-pavilion", name: "Arched Brick Pavilion", detail: "Deep masonry frontage with arched openings", cost: 2_800_000, sheet: 2, tile: 3, roof: "Flat canopy", preferredTiers: 1, profile: "brick-pavilion" },
  { id: "modular-steel-deck", name: "Modular Steel Deck", detail: "Exposed frame with a fast, expandable bowl", cost: 1_950_000, sheet: 2, tile: 0, roof: "Lattice roof", preferredTiers: 1, profile: "modular" },
  { id: "split-level-grandstand", name: "Split-Level Grandstand", detail: "Two generous decks divided by a public concourse", cost: 3_400_000, sheet: 1, tile: 1, roof: "Continuous bowl", preferredTiers: 2, profile: "split-level" },
  { id: "open-bank-terrace", name: "Open Bank Terrace", detail: "Low-cost open stand with a broad shallow rake", cost: 1_500_000, sheet: 1, tile: 0, roof: "Open sky", preferredTiers: 1, profile: "open-bank" },
  { id: "ribbon-cantilever", name: "Ribbon Cantilever", detail: "Long floating roof with a sharp modern edge", cost: 3_400_000, sheet: 2, tile: 2, roof: "Cantilever", preferredTiers: 2, profile: "ribbon" },
  { id: "kop-terrace", name: "Kop Terrace", detail: "Steep standing end with a sheltered rail-seating bank", cost: 2_100_000, sheet: 1, tile: 0, roof: "Cantilever", preferredTiers: 1, profile: "standing" },
  { id: "continental-wall", name: "Continental Wall", detail: "Monumental uninterrupted end · open sightlines and deep rake", cost: 5_600_000, sheet: 2, tile: 3, roof: "Lattice roof", preferredTiers: 1, profile: "giant-end" },
  { id: "urban-brick-end", name: "Urban Brick End", detail: "Historic masonry frontage and compact covered seating", cost: 2_600_000, sheet: 1, tile: 1, roof: "Flat canopy", preferredTiers: 1, profile: "brick-pavilion" },
  { id: "cable-roof-bowl", name: "Civic Bowl", detail: "Continuous curved seating with a broad roof rim", cost: 4_500_000, sheet: 2, tile: 4, roof: "Continuous bowl", preferredTiers: 3, profile: "bowl" },
  { id: "skybox-terrace", name: "Skybox Terrace", detail: "Premium glazed gallery above a dedicated lower deck", cost: 3_900_000, sheet: 1, tile: 2, roof: "Glazed shell", preferredTiers: 2, profile: "hospitality" },
  { id: "railway-canopy", name: "Railway Canopy", detail: "Exposed lattice roof and industrial steel supports", cost: 2_850_000, sheet: 2, tile: 0, roof: "Lattice roof", preferredTiers: 1, profile: "truss" },
  { id: "northbank-open", name: "Northbank Open", detail: "Wide uncovered bank with a shallow continuous rake", cost: 1_650_000, sheet: 1, tile: 5, roof: "Open sky", preferredTiers: 1, profile: "open-bank" },
  { id: "riverside-arc", name: "Riverside Arc", detail: "Curved three-deck seating with a flowing roof edge", cost: 4_050_000, sheet: 2, tile: 2, roof: "Wave canopy", preferredTiers: 3, profile: "crescent" },
  { id: "mediterranean-terraces", name: "Mediterranean Terraces", detail: "Broad open decks · recessed concourses and a shallow upper canopy", cost: 4_650_000, sheet: 2, tile: 2, roof: "Continuous bowl", preferredTiers: 3, profile: "terraced-amphitheatre" },
  { id: "metal-ribbon-envelope", name: "Metal Ribbon Envelope", detail: "Sculpted metal fins · layered horizontal façade bands", cost: 5_800_000, sheet: 2, tile: 2, roof: "Cantilever", preferredTiers: 3, profile: "metal-shroud" },
  { id: "cable-ring-canopy", name: "Cable Ring Canopy", detail: "Radial cable supports · a broad tensioned roof rim", cost: 5_100_000, sheet: 2, tile: 4, roof: "Continuous bowl", preferredTiers: 2, profile: "cable-ring" },
  { id: "civic-sweep", name: "Civic Sweep", detail: "Arcing roofline · broad corner-facing seating rake", cost: 4_750_000, sheet: 2, tile: 2, roof: "Wave canopy", preferredTiers: 3, profile: "sweeping-canopy" },
  { id: "urban-grandstand", name: "Urban Grandstand", detail: "Brick street frontage · raised steel upper deck", cost: 3_850_000, sheet: 2, tile: 3, roof: "Cantilever", preferredTiers: 2, profile: "urban-grandstand" },
  { id: "twin-span-girder", name: "Twin Span Girder", detail: "Slender inward-sloping canopy · paired longitudinal steel girders", cost: 5_350_000, sheet: 2, tile: 4, roof: "Lattice roof", preferredTiers: 3, profile: "twin-span" },
] as const satisfies readonly { id: string; name: string; detail: string; cost: number; sheet: 1 | 2; tile: number; roof: Roof; preferredTiers: number; profile: StandProfile }[];

export const CORNER_STAND_DESIGN_OPTIONS = STAND_DESIGN_OPTIONS.filter((design) =>
  ["matched-bowl-corner", "curved-corner", "asymmetric-galleria", "glass-gallery", "sweeping-bowl", "heritage-pavilion", "arched-brick-pavilion"].includes(design.id),
);

export type MatchedCornerTierBand = { startProgress: number; endProgress: number; tierCount: number };

/** Straight decks end at the centre lines of their connected corner arcs. */
export function getConnectedStandBounds(side: StandSide, halfSpan: number, corners: Record<"northWest" | "northEast" | "southWest" | "southEast", boolean>) {
  const [negative, positive, join] = side === "north" ? [corners.northWest, corners.northEast, 48] as const
    : side === "south" ? [corners.southWest, corners.southEast, 48] as const
      : side === "east" ? [corners.northEast, corners.southEast, 30] as const
        : [corners.northWest, corners.southWest, 30] as const;
  return { min: negative ? -join : -halfSpan, max: positive ? join : halfSpan };
}

/**
 * Split a connected corner into the deck heights needed to meet each adjoining
 * stand. The fractional bounds preserve a clean 1→4 or 4→1 progression without
 * extending the tallest stand over the full corner.
 */
export function getMatchedCornerTierBands(firstTiers: number, secondTiers: number): MatchedCornerTierBand[] {
  const first = Math.max(1, Math.min(4, Math.round(Number.isFinite(firstTiers) ? firstTiers : 1)));
  const second = Math.max(1, Math.min(4, Math.round(Number.isFinite(secondTiers) ? secondTiers : 1)));
  if (first === second) return [{ startProgress: 0, endProgress: 1, tierCount: first }];

  const delta = second - first;
  const boundaries = [0, 1];
  for (let threshold = Math.min(first, second); threshold < Math.max(first, second); threshold += 1) {
    const progress = (threshold + 0.5 - first) / delta;
    if (progress > 0 && progress < 1) boundaries.push(progress);
  }
  boundaries.sort((left, right) => left - right);

  const bands: MatchedCornerTierBand[] = [];
  for (let index = 0; index < boundaries.length - 1; index += 1) {
    const startProgress = boundaries[index];
    const endProgress = boundaries[index + 1];
    const midpoint = (startProgress + endProgress) / 2;
    const tierCount = Math.max(1, Math.min(4, Math.round(first + delta * midpoint)));
    const previous = bands.at(-1);
    if (previous?.tierCount === tierCount) previous.endProgress = endProgress;
    else bands.push({ startProgress, endProgress, tierCount });
  }
  return bands;
}

export type StandDesignId = typeof STAND_DESIGN_OPTIONS[number]["id"];
export function getStandMaxTiers(id: StandDesignId) {
  return getStandDesign(id).profile === "giant-end" ? 1 : 4;
}

/** A wall has the rise of four normal decks, with no intermediate concourses. */
export function getStandRowCount(profile: StandProfile, baseRows: number) {
  return profile === "giant-end" ? Math.max(15, Math.round(baseRows * 4))
    : Math.max(5, Math.round(baseRows * STAND_STRUCTURES[profile].rowFactor));
}

/** Size the seating banks to the planned places, allowing for aisles. */
export function getPlannedStandRows(id: StandDesignId, baseRows: number, side: StandSide, groundCapacity: number, tiers: number, places?: number) {
  const profile = getStandDesign(id).profile;
  if (places === undefined) return getStandRowCount(profile, baseRows);
  const long = side === "north" || side === "south";
  const span = (long ? groundCapacity <= 10000 ? 108 : groundCapacity <= 16000 ? 116 : groundCapacity >= 45000 ? 140 : groundCapacity >= 30000 ? 132 : 122
    : groundCapacity <= 10000 ? 70 : groundCapacity <= 16000 ? 75 : groundCapacity >= 45000 ? 88 : groundCapacity >= 30000 ? 83 : 78)
    * STAND_STRUCTURES[profile].spanFactor;
  const seatsPerRow = Math.max(1, Math.floor((span - .3) / .94 * 27 / 28));
  return Math.max(1, Math.min(180, Math.ceil(places / (Math.max(1, tiers) * seatsPerRow))));
}
export type StandDesigns = Record<StandSide, StandDesignId>;
export type StandRoofs = Record<StandSide, Roof>;
export type ExecutiveBoxesBySide = Record<StandSide, number>;
export const STAND_STRUCTURES: Record<StandProfile, { rowFactor: number; treadDepth: number; riserHeight: number; spanFactor: number; overhang: number; curve: number; capacityFactor: number }> = {
  terrace: { rowFactor: 0.74, treadDepth: 1.1, riserHeight: 0.36, spanFactor: 0.94, overhang: 3.8, curve: 0, capacityFactor: 0.76 },
  cantilever: { rowFactor: 1.1, treadDepth: 0.92, riserHeight: 0.54, spanFactor: 1.08, overhang: 13, curve: 0, capacityFactor: 1.03 },
  glass: { rowFactor: 1.04, treadDepth: 0.96, riserHeight: 0.47, spanFactor: 1.06, overhang: 7, curve: 0, capacityFactor: 1 },
  bowl: { rowFactor: 1.22, treadDepth: 0.94, riserHeight: 0.52, spanFactor: 1.12, overhang: 7.5, curve: 0.08, capacityFactor: 1.18 },
  corner: { rowFactor: 0.92, treadDepth: 0.92, riserHeight: 0.5, spanFactor: 1.04, overhang: 6.2, curve: 0.22, capacityFactor: 0.92 },
  standing: { rowFactor: 1.08, treadDepth: 0.82, riserHeight: 0.6, spanFactor: 0.98, overhang: 8, curve: 0, capacityFactor: 1.04 },
  truss: { rowFactor: 0.96, treadDepth: 1, riserHeight: 0.49, spanFactor: 1.02, overhang: 10.5, curve: 0, capacityFactor: 0.98 },
  hospitality: { rowFactor: 0.98, treadDepth: 0.95, riserHeight: 0.49, spanFactor: 1.05, overhang: 8, curve: 0, capacityFactor: 1.02 },
  crescent: { rowFactor: 1.1, treadDepth: 1.02, riserHeight: 0.5, spanFactor: 1.12, overhang: 7.8, curve: 0.2, capacityFactor: 1.13 },
  heritage: { rowFactor: 0.78, treadDepth: 1.06, riserHeight: 0.4, spanFactor: 1.02, overhang: 4.4, curve: 0, capacityFactor: 0.78 },
  retractable: { rowFactor: 1.02, treadDepth: 0.98, riserHeight: 0.5, spanFactor: 1.04, overhang: 9, curve: 0, capacityFactor: 1.08 },
  asymmetric: { rowFactor: 1, treadDepth: 0.96, riserHeight: 0.47, spanFactor: 1.08, overhang: 11, curve: 0.12, capacityFactor: 1.15 },
  "giant-end": { rowFactor: 2.3, treadDepth: 0.76, riserHeight: 0.58, spanFactor: 1.12, overhang: 10, curve: 0, capacityFactor: 2.15 },
  "brick-pavilion": { rowFactor: 0.9, treadDepth: 1.04, riserHeight: 0.42, spanFactor: 1, overhang: 4.5, curve: 0, capacityFactor: 0.9 },
  modular: { rowFactor: 0.86, treadDepth: 0.9, riserHeight: 0.46, spanFactor: 0.92, overhang: 8, curve: 0, capacityFactor: 0.78 },
  "split-level": { rowFactor: 1.06, treadDepth: 0.96, riserHeight: 0.5, spanFactor: 1.04, overhang: 7, curve: 0, capacityFactor: 1.16 },
  "open-bank": { rowFactor: 0.68, treadDepth: 1.16, riserHeight: 0.34, spanFactor: 1, overhang: 0, curve: 0, capacityFactor: 0.74 },
  ribbon: { rowFactor: 0.94, treadDepth: 0.95, riserHeight: 0.48, spanFactor: 1.06, overhang: 15, curve: 0, capacityFactor: 1.02 },
  "terraced-amphitheatre": { rowFactor: 1.2, treadDepth: 1.08, riserHeight: 0.46, spanFactor: 1.13, overhang: 5.5, curve: 0.16, capacityFactor: 1.2 },
  "metal-shroud": { rowFactor: 1.13, treadDepth: 0.92, riserHeight: 0.55, spanFactor: 1.1, overhang: 13, curve: 0.09, capacityFactor: 1.17 },
  "cable-ring": { rowFactor: 1.08, treadDepth: 0.96, riserHeight: 0.51, spanFactor: 1.1, overhang: 14, curve: 0.13, capacityFactor: 1.1 },
  "sweeping-canopy": { rowFactor: 1.12, treadDepth: 1, riserHeight: 0.49, spanFactor: 1.12, overhang: 12, curve: 0.21, capacityFactor: 1.14 },
  "urban-grandstand": { rowFactor: 1.02, treadDepth: 0.94, riserHeight: 0.53, spanFactor: 1.01, overhang: 9, curve: 0, capacityFactor: 1.03 },
  "twin-span": { rowFactor: 1.08, treadDepth: 0.96, riserHeight: 0.49, spanFactor: 1.1, overhang: 12, curve: 0.07, capacityFactor: 1.1 },
};

export function standCapacityFactor(id: StandDesignId) {
  return STAND_STRUCTURES[getStandDesign(id).profile].capacityFactor;
}
export type StandFacade = "Brick & stone" | "Curtain glass" | "Ribbed metal" | "Exposed concrete" | "Open terrace";
export type StandFrontage = "None" | "Club superstore" | "Restaurant" | "Supporters bar" | "Club museum";
export type StandFacades = Record<StandSide, StandFacade>;
export type StandFrontages = Record<StandSide, StandFrontage>;
export type StandSeatColors = Record<StandSide, string>;
export type StandNames = Record<StandSide, string>;

const STAND_TIER_MULTIPLIER = [0, 1, 1.9, 3, 4.3] as const;

export function getStandBuildCost(id: StandDesignId, tiers: number, stadiumCapacity = 20_000) {
  const level = Math.max(1, Math.min(getStandMaxTiers(id), Math.round(tiers)));
  const sizeFactor = Math.max(0.55, Math.min(2.1, Math.sqrt(Math.max(5_000, stadiumCapacity) / 20_000)));
  const rawCost = getStandDesign(id).cost * sizeFactor * STAND_TIER_MULTIPLIER[level];
  return Math.max(1_200_000, Math.round(rawCost / 100_000) * 100_000);
}

export function getStandTierChangeCost(id: StandDesignId, fromTiers: number, toTiers: number, stadiumCapacity = 20_000) {
  const from = Math.max(1, Math.min(getStandMaxTiers(id), Math.round(fromTiers)));
  const to = Math.max(1, Math.min(getStandMaxTiers(id), Math.round(toTiers)));
  if (from === to) return 0;
  const sizeFactor = Math.max(0.55, Math.min(2.1, Math.sqrt(Math.max(5_000, stadiumCapacity) / 20_000)));
  const baseCost = getStandDesign(id).cost * sizeFactor;
  let total = 0;
  if (to > from) {
    for (let tier = from + 1; tier <= to; tier += 1) total += baseCost * (STAND_TIER_MULTIPLIER[tier] - STAND_TIER_MULTIPLIER[tier - 1]);
  } else {
    for (let tier = from; tier > to; tier -= 1) total += baseCost * (STAND_TIER_MULTIPLIER[tier] - STAND_TIER_MULTIPLIER[tier - 1]) * 0.15;
  }
  return Math.round(total / 100_000) * 100_000;
}

export const STAND_FACADES: StandFacade[] = ["Brick & stone", "Curtain glass", "Ribbed metal", "Exposed concrete", "Open terrace"];
export const STAND_FRONTAGES: StandFrontage[] = ["None", "Club superstore", "Restaurant", "Supporters bar", "Club museum"];

export function defaultStandFacades(designs: StandDesigns): StandFacades {
  return Object.fromEntries((Object.keys(designs) as StandSide[]).map((side) => {
    const profile = getStandDesign(designs[side]).profile;
    const facade: StandFacade = profile === "heritage" || profile === "brick-pavilion" || profile === "urban-grandstand" ? "Brick & stone" : profile === "glass" || profile === "hospitality" || profile === "asymmetric" || profile === "sweeping-canopy" ? "Curtain glass" : profile === "truss" || profile === "modular" || profile === "metal-shroud" || profile === "retractable" || profile === "twin-span" ? "Ribbed metal" : profile === "terrace" || profile === "open-bank" || profile === "standing" || profile === "terraced-amphitheatre" ? "Open terrace" : "Exposed concrete";
    return [side, facade];
  })) as StandFacades;
}

export function defaultStandFrontages(): StandFrontages {
  return { north: "None", east: "Club superstore", south: "Restaurant", west: "None" };
}

export function defaultStandSeatColors(color: string): StandSeatColors {
  return { north: color, east: color, south: color, west: color };
}

export function defaultStandNames(_stadiumName: string): StandNames {
  return { north: "North Stand", east: "East Stand", south: "South Stand", west: "West Stand" };
}

const ARCHITECTURE_DEFAULT: Record<StadiumArchitecture, StandDesignId> = {
  "Dockside steel": "steel-truss",
  "Clocktower brick": "heritage-pavilion",
  "Foundry arches": "deep-bowl-four-tier",
  "Riverside glass": "glass-gallery",
  "Hilltop terraces": "compact-terrace",
  "Railway truss": "steel-truss",
  "Garden bowl": "sweeping-bowl",
  "Civic colonnade": "dual-deck-cantilever",
  "Lakeside canopy": "asymmetric-galleria",
  "Market hall": "heritage-pavilion",
  "Beacon tower": "executive-gallery",
  "Southbank lattice": "retractable-shell",
};

function standSeed(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  // Mix the high and low bits before using the seed for adjacent compass
  // directions. Raw FNV low bits produce repeating stand combinations.
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  return (hash ^ (hash >>> 15)) >>> 0;
}

export function defaultStandDesigns(architecture?: StadiumArchitecture, clubId?: string): StandDesigns {
  const design = ARCHITECTURE_DEFAULT[architecture ?? "Civic colonnade"];
  if (!clubId) return { north: design, east: "executive-gallery", south: design, west: "heritage-pavilion" };
  const used = new Set<StandDesignId>([design]);
  const choose = (side: StandSide) => {
    const sideDesigns = STAND_DESIGN_OPTIONS.filter((option) => option.id !== "matched-bowl-corner");
    const start = standSeed(`${clubId}:${side}`) % sideDesigns.length;
    for (let offset = 0; offset < sideDesigns.length; offset += 1) {
      const candidate = sideDesigns[(start + offset) % sideDesigns.length].id;
      if (!used.has(candidate)) {
        used.add(candidate);
        return candidate;
      }
    }
    return design;
  };
  return { north: design, east: choose("east"), south: choose("south"), west: choose("west") };
}

export function defaultStandRoofs(roof: Roof): StandRoofs {
  return { north: roof, east: roof, south: roof, west: roof };
}

export function defaultExecutiveBoxes(boxes: number): ExecutiveBoxesBySide {
  const east = Math.ceil(Math.max(0, boxes) / 2);
  return { north: 0, east, south: 0, west: Math.max(0, boxes - east) };
}

export function getStandDesign(id: StandDesignId) {
  return STAND_DESIGN_OPTIONS.find((option) => option.id === id) ?? STAND_DESIGN_OPTIONS[0];
}
