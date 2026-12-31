import { getStandDesign, getStandMaxTiers, type StandDesigns, type StandDesignId, type StandSide } from "./stadium-designs";
import { stadiumCharacterSeed } from "./stadium-character";
import { getMainStadiumStand } from "./stadium-main-stand";
import type { CornerStands, Roof, StadiumArchitecture, StandTiers } from "./game";
import type { StandRoofs } from "./stadium-designs";

export type StadiumFamily = {
  name: string;
  designs: Record<StandSide, StandDesignId>;
  tiers: StandTiers;
  corners: CornerStands;
  signatureSides?: readonly StandSide[];
};

const FAMILY_ARCHITECTURE: Record<string, StadiumArchitecture> = {
  "Mediterranean terraces": "Civic colonnade", "Metal envelope": "Southbank lattice",
  "Cable canopy": "Dockside steel", "Civic sweep": "Riverside glass",
  "Urban expansion": "Railway truss", "Historic ground": "Foundry arches", "Steep home end": "Dockside steel",
  "Silver arena": "Southbank lattice", "Open amphitheatre": "Civic colonnade",
  "Twin roof span": "Riverside glass", "Asymmetric kop": "Railway truss",
  "Enclosed grandstand": "Dockside steel",
  "Mediterranean tiered bowl": "Civic colonnade", "Silver retractable arena": "Southbank lattice",
  "Wave roof amphitheatre": "Riverside glass", "Historic expanded theatre": "Railway truss",
  "Elliptical steel canopy": "Dockside steel", "Brick urban enclosure": "Foundry arches",
  "Supporter wall and gallery": "Market hall",
  "North London single-tier arena": "Riverside glass", "Industrial standing wall": "Railway truss",
  "Four-stand urban ground": "Foundry arches",
};

// Architectural families inspired by open terraces, metal-clad arenas, cable
// roofs, urban grounds and asymmetric historic expansions. Each is a whole plan.
export const STADIUM_FAMILIES: readonly StadiumFamily[] = [
  { name: "Mediterranean terraces", designs: { north: "mediterranean-terraces", east: "mediterranean-terraces", south: "split-level-grandstand", west: "mediterranean-terraces" }, tiers: { north: 3, east: 3, south: 3, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true } },
  { name: "Metal envelope", designs: { north: "metal-ribbon-envelope", east: "metal-ribbon-envelope", south: "metal-ribbon-envelope", west: "metal-ribbon-envelope" }, tiers: { north: 3, east: 3, south: 3, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true } },
  { name: "Cable canopy", designs: { north: "cable-ring-canopy", east: "cable-ring-canopy", south: "cable-ring-canopy", west: "cable-ring-canopy" }, tiers: { north: 2, east: 2, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true } },
  { name: "Civic sweep", designs: { north: "civic-sweep", east: "riverside-arc", south: "skybox-terrace", west: "civic-sweep" } as Record<StandSide, StandDesignId>, tiers: { north: 3, east: 3, south: 2, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true } },
  { name: "Urban expansion", designs: { north: "continental-wall", east: "urban-grandstand", south: "split-level-grandstand", west: "urban-brick-end" }, tiers: { north: 1, east: 2, south: 3, west: 2 }, corners: { northWest: false, northEast: true, southWest: true, southEast: true } },
  { name: "Historic ground", designs: { north: "kop-terrace", east: "urban-grandstand", south: "heritage-pavilion", west: "split-level-grandstand" }, tiers: { north: 1, east: 2, south: 2, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true } },
  { name: "Steep home end", designs: { north: "terrace-wall", east: "dual-deck-cantilever", south: "executive-gallery", west: "dual-deck-cantilever" }, tiers: { north: 1, east: 2, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true } },
  // Keep the defining stands fixed while varying the supporting architecture.
  { name: "Silver arena", designs: { north: "metal-ribbon-envelope", east: "glass-gallery", south: "skybox-terrace", west: "ribbon-cantilever" }, tiers: { north: 3, east: 3, south: 4, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "Open amphitheatre", designs: { north: "mediterranean-terraces", east: "split-level-grandstand", south: "sweeping-bowl", west: "skybox-terrace" }, tiers: { north: 3, east: 3, south: 3, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "Twin roof span", designs: { north: "twin-span-girder", east: "glass-gallery", south: "cable-roof-bowl", west: "skybox-terrace" }, tiers: { north: 3, east: 2, south: 3, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "Asymmetric kop", designs: { north: "continental-wall", east: "urban-grandstand", south: "split-level-grandstand", west: "heritage-pavilion" }, tiers: { north: 1, east: 2, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "Enclosed grandstand", designs: { north: "terrace-wall", east: "dual-deck-cantilever", south: "executive-gallery", west: "urban-grandstand" }, tiers: { north: 1, east: 2, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "Mediterranean tiered bowl", designs: { north: "mediterranean-terraces", east: "riverside-arc", south: "split-level-grandstand", west: "skybox-terrace" }, tiers: { north: 3, east: 3, south: 3, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "east"] },
  { name: "Silver retractable arena", designs: { north: "metal-ribbon-envelope", east: "retractable-shell", south: "skybox-terrace", west: "ribbon-cantilever" }, tiers: { north: 3, east: 3, south: 4, west: 3 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "east"] },
  { name: "Wave roof amphitheatre", designs: { north: "civic-sweep", east: "cable-ring-canopy", south: "riverside-arc", west: "skybox-terrace" }, tiers: { north: 3, east: 2, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "east"] },
  { name: "Historic expanded theatre", designs: { north: "urban-grandstand", east: "split-level-grandstand", south: "dual-deck-cantilever", west: "urban-brick-end" }, tiers: { north: 3, east: 2, south: 2, west: 1 }, corners: { northWest: true, northEast: true, southWest: false, southEast: true }, signatureSides: ["north", "west"] },
  { name: "Elliptical steel canopy", designs: { north: "twin-span-girder", east: "sweeping-bowl", south: "glass-gallery", west: "cable-roof-bowl" }, tiers: { north: 3, east: 2, south: 2, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["north", "east"] },
  { name: "Brick urban enclosure", designs: { north: "arched-brick-pavilion", east: "skybox-terrace", south: "urban-grandstand", west: "urban-brick-end" }, tiers: { north: 1, east: 3, south: 3, west: 2 }, corners: { northWest: true, northEast: false, southWest: true, southEast: true }, signatureSides: ["south", "west"] },
  { name: "Supporter wall and gallery", designs: { north: "continental-wall", east: "railway-canopy", south: "executive-gallery", west: "ribbon-cantilever" }, tiers: { north: 1, east: 2, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true }, signatureSides: ["north", "south"] },
  { name: "North London single-tier arena", designs: { north: "glass-gallery", east: "terrace-wall", south: "skybox-terrace", west: "ribbon-cantilever" }, tiers: { north: 3, east: 1, south: 3, west: 2 }, corners: { northWest: true, northEast: true, southWest: true, southEast: true }, signatureSides: ["east", "south"] },
  { name: "Industrial standing wall", designs: { north: "railway-canopy", east: "continental-wall", south: "urban-grandstand", west: "steel-truss" }, tiers: { north: 2, east: 1, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: false, southEast: false }, signatureSides: ["east", "south"] },
  { name: "Four-stand urban ground", designs: { north: "split-level-grandstand", east: "kop-terrace", south: "executive-gallery", west: "urban-grandstand" }, tiers: { north: 2, east: 1, south: 3, west: 2 }, corners: { northWest: false, northEast: false, southWest: true, southEast: true }, signatureSides: ["east", "south"] },
];

export const STADIUM_FAMILY_DESCRIPTIONS: Record<string, string> = {
  "Mediterranean terraces": "Broad open decks with a shallow roof and continuous seating.",
  "Metal envelope": "A modern metal frontage with layered roof edges.",
  "Cable canopy": "A curved roof rim supported by radial cable frames.",
  "Civic sweep": "Flowing rooflines and glazed hospitality frontage.",
  "Urban expansion": "An uneven ground with a steep end and rebuilt main stand.",
  "Historic ground": "Separate stands, masonry frontage and a traditional home end.",
  "Steep home end": "An uninterrupted steep end opposite the main stand.",
  "Silver arena": "Metal-clad stands and a taller hospitality frontage.",
  "Open amphitheatre": "Open terraces and a curved main stand around the pitch.",
  "Twin roof span": "Paired steel roof girders with a lightweight canopy.",
  "Asymmetric kop": "A steep home end, historic side and taller main stand.",
  "Enclosed grandstand": "A deep home end with contrasting side stands.",
  "Mediterranean tiered bowl": "Camp Nou-inspired open terraces with three broad decks and a glazed main gallery.",
  "Silver retractable arena": "Bernabéu-inspired metal cladding, a retractable roof and tall hospitality frontage.",
  "Wave roof amphitheatre": "Metropolitano-inspired tensioned canopy and a flowing roofline above the bowl.",
  "Historic expanded theatre": "Old Trafford-inspired uneven stand heights and a large rebuilt main stand.",
  "Elliptical steel canopy": "Emirates-inspired curved seating and prominent steel roof girders.",
  "Brick urban enclosure": "Stamford Bridge-inspired contrasting street frontages and enclosed ends.",
  "Supporter wall and gallery": "An uninterrupted steep home end opposite a taller gallery, inspired by Anfield’s Kop and the single-deck walls at Spurs and Dortmund.",
  "North London single-tier arena": "Tottenham-inspired continuous home end, glazed side galleries and a modern enclosed bowl.",
  "Industrial standing wall": "Dortmund-inspired steep standing end, exposed steel side stands and open corner gaps.",
  "Four-stand urban ground": "Anfield-inspired compact Kop, separate street-facing stands and a taller main gallery.",
};

/** Recognise a complete blueprint after handover or reload. Individual edits
 * retain their own ground character until they match a complete plan again. */
export function identifyStadiumFamily(id: string, designs: Record<StandSide, StandDesignId>, architecture?: StadiumArchitecture) {
  return STADIUM_FAMILIES.find(family => {
    const plan = getStadiumFamilyPlan(id, family.name);
    return plan && (!architecture || plan.architecture === architecture) && (["north", "east", "south", "west"] as const).every(side => plan.designs[side] === designs[side]);
  })?.name ?? null;
}

// Related designs keep a common architectural language while allowing each
// ground to show its own history of additions and adaptations.
const FAMILY_VARIANTS: Record<string, readonly StandDesignId[]> = {
  "North London single-tier arena": ["terrace-wall", "glass-gallery", "skybox-terrace", "ribbon-cantilever", "executive-gallery", "civic-sweep"],
  "Industrial standing wall": ["continental-wall", "railway-canopy", "urban-grandstand", "steel-truss", "split-level-grandstand", "modular-steel-deck"],
  "Four-stand urban ground": ["kop-terrace", "urban-grandstand", "executive-gallery", "split-level-grandstand", "heritage-pavilion", "urban-brick-end"],
  "Mediterranean tiered bowl": ["mediterranean-terraces", "riverside-arc", "split-level-grandstand", "skybox-terrace", "glass-gallery"],
  "Silver retractable arena": ["metal-ribbon-envelope", "retractable-shell", "skybox-terrace", "ribbon-cantilever", "glass-gallery", "asymmetric-galleria"],
  "Wave roof amphitheatre": ["civic-sweep", "cable-ring-canopy", "riverside-arc", "skybox-terrace", "glass-gallery", "sweeping-bowl"],
  "Historic expanded theatre": ["urban-grandstand", "split-level-grandstand", "dual-deck-cantilever", "urban-brick-end", "heritage-pavilion", "steel-truss"],
  "Elliptical steel canopy": ["twin-span-girder", "sweeping-bowl", "glass-gallery", "cable-roof-bowl", "ribbon-cantilever", "cable-ring-canopy"],
  "Brick urban enclosure": ["arched-brick-pavilion", "skybox-terrace", "urban-grandstand", "urban-brick-end", "heritage-pavilion", "split-level-grandstand"],
  "Supporter wall and gallery": ["continental-wall", "railway-canopy", "executive-gallery", "ribbon-cantilever", "urban-grandstand"],
  "Mediterranean terraces": ["mediterranean-terraces", "sweeping-bowl", "split-level-grandstand", "cable-roof-bowl", "riverside-arc", "civic-sweep", "deep-bowl-four-tier"],
  "Metal envelope": ["metal-ribbon-envelope", "ribbon-cantilever", "glass-gallery", "retractable-shell", "asymmetric-galleria", "skybox-terrace", "cable-ring-canopy"],
  "Cable canopy": ["cable-ring-canopy", "cable-roof-bowl", "steel-truss", "railway-canopy", "ribbon-cantilever", "civic-sweep", "dual-deck-cantilever"],
  "Civic sweep": ["civic-sweep", "riverside-arc", "skybox-terrace", "sweeping-bowl", "glass-gallery", "split-level-grandstand", "asymmetric-galleria"],
  "Urban expansion": ["continental-wall", "urban-grandstand", "split-level-grandstand", "urban-brick-end", "heritage-pavilion", "steel-truss", "dual-deck-cantilever"],
  "Historic ground": ["kop-terrace", "urban-grandstand", "heritage-pavilion", "split-level-grandstand", "arched-brick-pavilion", "railway-canopy", "compact-terrace"],
  "Steep home end": ["terrace-wall", "dual-deck-cantilever", "executive-gallery", "urban-grandstand", "steel-truss", "split-level-grandstand", "heritage-pavilion"],
  "Silver arena": ["metal-ribbon-envelope", "ribbon-cantilever", "glass-gallery", "skybox-terrace", "asymmetric-galleria", "cable-ring-canopy"],
  "Open amphitheatre": ["mediterranean-terraces", "sweeping-bowl", "split-level-grandstand", "riverside-arc", "civic-sweep", "deep-bowl-four-tier"],
  "Twin roof span": ["twin-span-girder", "cable-ring-canopy", "cable-roof-bowl", "steel-truss", "railway-canopy", "ribbon-cantilever", "civic-sweep"],
  "Asymmetric kop": ["continental-wall", "urban-grandstand", "split-level-grandstand", "urban-brick-end", "heritage-pavilion", "steel-truss"],
  "Enclosed grandstand": ["terrace-wall", "dual-deck-cantilever", "executive-gallery", "urban-grandstand", "steel-truss", "split-level-grandstand", "heritage-pavilion"],
};

// Whole-ground roof systems are part of the blueprint. A moving pitch cover
// has one owner; the other stands retain their fixed perimeter canopies.
export const SIGNATURE_ROOFS: Record<string, Partial<StandRoofs>> = {
  "Mediterranean tiered bowl": { north: "Flat canopy", east: "Wave canopy", south: "Cantilever", west: "Glazed shell" },
  "Silver retractable arena": { north: "Cantilever", east: "Retractable roof", south: "Glazed shell", west: "Cantilever" },
  "Wave roof amphitheatre": { north: "Wave canopy", east: "Continuous bowl", south: "Wave canopy", west: "Continuous bowl" },
  "Historic expanded theatre": { north: "Cantilever", east: "Cantilever", south: "Cantilever", west: "Flat canopy" },
  "Elliptical steel canopy": { north: "Lattice roof", east: "Lattice roof", south: "Lattice roof", west: "Lattice roof" },
  "Brick urban enclosure": { north: "Flat canopy", east: "Glazed shell", south: "Cantilever", west: "Flat canopy" },
  "North London single-tier arena": { north: "Glazed shell", east: "Cantilever", south: "Cantilever", west: "Cantilever" },
  "Industrial standing wall": { north: "Lattice roof", east: "Lattice roof", south: "Cantilever", west: "Lattice roof" },
  "Four-stand urban ground": { north: "Cantilever", east: "Cantilever", south: "Cantilever", west: "Flat canopy" },
};

/** Generate a coherent original ground. Saved designs remain authoritative. */
export function getStadiumArchitecturePlan(id: string, stature: "community" | "local" | "regional" | "established" | "major", tierLimit: number) {
  if (stature !== "major" && stature !== "established") return null;
  const choices = stature === "major" ? STADIUM_FAMILIES : STADIUM_FAMILIES.filter(family =>
    ["Urban expansion", "Historic ground", "Steep home end", "Asymmetric kop"].includes(family.name));
  const family = choices[stadiumCharacterSeed(`${id}:architectural-family`) % choices.length];
  return getStadiumFamilyPlan(id, family.name, tierLimit);
}

/** A selectable redevelopment blueprint. Generation and the builder share it. */
export function getStadiumFamilyPlan(id: string, name: string, tierLimit = 4) {
  const family = STADIUM_FAMILIES.find(item => item.name === name);
  if (!family) return null;
  const designs = { ...family.designs };
  const sides: StandSide[] = ["north", "east", "south", "west"];
  const variants = FAMILY_VARIANTS[family.name];
  const fixed = new Set<StandSide>(family.signatureSides ?? ["north"]);
  const used = new Set<StandDesignId>([...fixed].map(side => designs[side]));
  for (const side of sides.filter(side => !fixed.has(side))) {
    // Most additions follow the original architectural family. Occasionally a
    // later extension uses a compatible stand from another building era.
    const seed = stadiumCharacterSeed(`${id}:${family.name}:extension:${side}`);
    const extensions: readonly StandDesignId[] = ["dual-deck-cantilever", "glass-gallery", "steel-truss", "executive-gallery", "heritage-pavilion", "split-level-grandstand", "ribbon-cantilever", "skybox-terrace", "railway-canopy", "urban-grandstand", "asymmetric-galleria", "riverside-arc"];
    const pool = [...new Set((seed % 4 === 0 ? [...variants, ...extensions] : [...variants]).filter(candidate => !used.has(candidate)))];
    const candidate = pool[(seed >>> 2) % pool.length];
    if (candidate) {
      designs[side] = candidate;
      used.add(candidate);
    }
  }
  const tiers = Object.fromEntries((Object.keys(designs) as StandSide[]).map(side => [side,
    Math.max(1, Math.min(family.tiers[side], Math.max(1, Math.floor(tierLimit)), getStandMaxTiers(designs[side])))])) as StandTiers;
  const roofs = Object.fromEntries((Object.keys(designs) as StandSide[]).map(side =>
    [side, SIGNATURE_ROOFS[family.name]?.[side] ?? getStandDesign(designs[side]).roof])) as StandRoofs;
  // A retractable shell may appear as a supporting variant. The pitch cover
  // belongs to one system only, so additional shells use fixed glazing.
  let movingRoofAssigned = false;
  for (const side of ["south", "north", "east", "west"] as const) {
    if (roofs[side] !== "Retractable roof") continue;
    if (movingRoofAssigned) roofs[side] = "Glazed shell";
    movingRoofAssigned = true;
  }
  const roof: Roof = roofs[getMainStadiumStand(tiers)];
  return { name: family.name, architecture: FAMILY_ARCHITECTURE[family.name], designs, tiers, corners: { ...family.corners }, roof, roofs };
}
