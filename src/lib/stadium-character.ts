import type { StadiumArchitecture } from "./game";
import type { StandProfile, StandSide } from "./stadium-designs";

export function stadiumCharacterSeed(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  return (hash ^ (hash >>> 15)) >>> 0;
}

export type StadiumCharacter = {
  bayWidth: number;
  frame: "masonry" | "steel" | "glass" | "concrete" | "timber";
  roofDetail: "arch" | "mast" | "fin" | "portal" | "none";
  trim: string;
  glazing: string;
  seed: number;
  seatPattern: number;
};

/** Stable per-ground, per-side details. The saved stand design remains authoritative. */
export function getStadiumCharacter(id: string, architecture: StadiumArchitecture | undefined, side: StandSide, profile: StandProfile): StadiumCharacter {
  const seed = stadiumCharacterSeed(`${id}:${side}:${architecture ?? "Civic colonnade"}`);
  const family: Record<StadiumArchitecture, StadiumCharacter["frame"]> = {
    "Dockside steel": "steel", "Clocktower brick": "masonry", "Foundry arches": "masonry",
    "Riverside glass": "glass", "Hilltop terraces": "concrete", "Railway truss": "steel",
    "Garden bowl": "timber", "Civic colonnade": "concrete", "Lakeside canopy": "timber",
    "Market hall": "masonry", "Beacon tower": "concrete", "Southbank lattice": "steel",
  };
  const architectureFrame = family[architecture ?? "Civic colonnade"] ?? "concrete";
  const frame = profile === "heritage" || profile === "brick-pavilion" || profile === "urban-grandstand" ? "masonry"
    : profile === "glass" || profile === "hospitality" || profile === "asymmetric" ? "glass"
      : profile === "truss" || profile === "modular" ? "steel" : architectureFrame;
  const roofDetail = profile === "terrace" || profile === "open-bank" ? "none"
    : frame === "masonry" ? "arch" : frame === "steel" ? (seed % 2 ? "portal" : "mast")
      : frame === "glass" ? "fin" : frame === "timber" ? "arch" : seed % 2 ? "portal" : "fin";
  const trims = { masonry: ["#c5aa85", "#aa9277"], steel: ["#879b99", "#a3a89d"],
    glass: ["#a6b7b3", "#819c9c"], concrete: ["#b8b2a1", "#a39e92"], timber: ["#a48b68", "#b49a76"] };
  return { frame, roofDetail, bayWidth: 5.6 + (seed % 17) * 0.19,
    trim: trims[frame][(seed >>> 4) % 2], glazing: ["#627f80", "#506c73", "#75908b"][(seed >>> 7) % 3],
    seed, seatPattern: (seed >>> 12) % 4 };
}

/** Accent blocks follow aisles and rows, keeping the chosen seat colour dominant. */
export function stadiumSeatAccent(character: StadiumCharacter, column: number, row: number, tier: number): boolean {
  const section = Math.floor(column / 24);
  if (character.seatPattern === 0) return (section + tier) % 7 === 4;
  if (character.seatPattern === 1) return row % 7 === 5 && section % 3 === 1;
  if (character.seatPattern === 2) return Math.abs((column % 24) - 11.5) < 1 && row % 4 < 2;
  return (section + tier) % 5 === 2 && row % 5 < 2;
}
