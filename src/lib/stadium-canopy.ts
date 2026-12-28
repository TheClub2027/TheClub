import type { Roof, StadiumArchitecture } from "./game";
import { STAND_STRUCTURES, type StandProfile, type StandSide } from "./stadium-designs";
import { stadiumCharacterSeed } from "./stadium-character";
import { stadiumAgeProfile } from "./stadium-age-profile";

/** Camera positions face the main frontage while retaining a view into the bowl. */
export function stadiumFacilitiesCamera(side: StandSide, view: "Aerial" | "Pitch"): [number, number, number] {
  const [along, height, radius] = view === "Aerial" ? [105, 165, 165]
    : [18, 24, side === "north" || side === "south" ? 34 : 52];
  if (side === "north") return [along, height, -radius];
  if (side === "east") return [radius, height, along];
  if (side === "west") return [-radius, height, along];
  return [along, height, radius];
}

/** Bow the roof in plan while keeping both corner joints on their deck bounds. */
export function stadiumCanopyRadius(profile: StandProfile, along: number, bounds: { min: number; max: number },
  inner: number, outer: number, radial: number) {
  const t = Math.max(0, Math.min(1, radial));
  const u = Math.max(-1, Math.min(1, 2 * (along - bounds.min) / Math.max(1, bounds.max - bounds.min) - 1));
  const bow = STAND_STRUCTURES[profile].curve * 12 * (1 - u * u) * (0.65 + 0.35 * t);
  return inner + (outer - inner) * t + bow;
}

/** Height of a point on the canopy, shared by its skin and supporting steelwork. */
export function stadiumCanopyHeight(options: {
  profile: StandProfile; roof: Roof; along: number; halfSpan: number; radial: number; baseHeight: number;
  identity?: { id: string; architecture?: StadiumArchitecture; side: StandSide };
}) {
  const { profile, roof, along, halfSpan, baseHeight } = options;
  const u = Math.max(-1, Math.min(1, along / Math.max(1, halfSpan)));
  const r = Math.max(0, Math.min(1, options.radial));
  const crown = 1 - u * u;
  const slope = roof === "Cantilever" ? 4.2 : 3.1;
  let shape = crown * .9;
  if (roof === "Continuous bowl" || profile === "bowl" || profile === "crescent")
    shape += Math.sin(r * Math.PI) * (profile === "crescent" ? 3.7 : 2.4) + crown * 1.1;
  if (roof === "Wave canopy" || profile === "asymmetric")
    shape += Math.sin((u + 1) * Math.PI + r * 1.4) * 2.4 + u * 1.3;
  if (profile === "ribbon") shape += crown * 1.7 - r * 1.2;
  if (profile === "giant-end") shape += crown * 2.3;
  if (profile === "heritage" || profile === "brick-pavilion")
    // Repeated shallow gables sit over the masonry bays.
    shape += Math.sin(r * Math.PI) * 1.4 + (1 - Math.abs(Math.sin((u + 1) * Math.PI * 3))) * 1.8;
  if (profile === "truss" || profile === "modular")
    shape += Math.abs(u) * .55 + Math.sin((u + 1) * Math.PI * 4) * .65;
  if (profile === "split-level") shape += Math.cos(u * Math.PI * 2) * .85;
  if (profile === "glass" || profile === "hospitality") shape += r * crown * 1.2;
  if (profile === "terraced-amphitheatre") shape += crown * 0.7 + Math.sin(r * Math.PI) * 0.8;
  if (profile === "metal-shroud") shape += 2.1 * crown + 1.6 * Math.sin(r * Math.PI) - r * 0.7;
  if (profile === "cable-ring") {
    // The membrane rises and falls around the bowl, with shallow scallops
    // between radial frames. Both edges share the same wave as the skin.
    shape += 3.2 * Math.sin(r * Math.PI) + crown * 0.8
      + 2.6 * Math.cos((u + 1) * Math.PI) + .65 * Math.sin((u + 1) * Math.PI * 6) * Math.sin(r * Math.PI);
  }
  if (profile === "sweeping-canopy") shape += 3.8 * crown + 1.8 * u + Math.sin(r * Math.PI) * 1.4;
  if (profile === "urban-grandstand") shape += (1 - Math.abs(Math.sin((u + 1) * Math.PI * 2))) * 1.1;
  if (profile === "twin-span") shape += crown * 2.5 + Math.sin(r * Math.PI) * 1.1;
  // A shallow, ground-specific structural profile distinguishes the silhouette
  // while keeping the selected roof and its front and rear edges authoritative.
  if (options.identity && roof !== "Open sky") {
    const { id, architecture, side } = options.identity;
    const seed = stadiumCharacterSeed(`${id}:canopy:${side}`);
    const arch = Math.sin(r * Math.PI);
    const amplitude = 0.55 + (seed % 7) * 0.12;
    const family = architecture ?? "Civic colonnade";
    if (family === "Dockside steel" || family === "Railway truss" || family === "Southbank lattice") {
      const bays = family === "Railway truss" ? 5 : family === "Dockside steel" ? 4 : 3;
      shape += arch * amplitude * (0.5 + 0.5 * Math.cos((u + 1) * Math.PI * bays));
    } else if (family === "Clocktower brick" || family === "Foundry arches" || family === "Market hall") {
      shape += arch * amplitude * (1 - Math.abs(Math.sin((u + 1) * Math.PI * (3 + seed % 3))));
    } else if (family === "Riverside glass" || family === "Lakeside canopy" || family === "Beacon tower") {
      shape += arch * amplitude * crown * (1 + 0.5 * u * (seed % 2 ? 1 : -1));
    } else {
      shape += arch * amplitude * crown * (0.65 + 0.35 * Math.cos(u * Math.PI * (1 + seed % 2)));
    }
  }
  return baseHeight + shape - r * slope;
}

/** Material finishes reflect the ground's construction era and architectural family. */
export function stadiumRoofFinish(id: string, architecture: StadiumArchitecture | undefined, side: StandSide, roof: Roof, openedYear?: number, reputation?: number) {
  const seed = stadiumCharacterSeed(id + ":roof-finish:" + side);
  const { wear, modern } = stadiumAgeProfile(id, openedYear, reputation);
  const families: Record<StadiumArchitecture, string> = {
    "Dockside steel": "#53666d", "Clocktower brick": "#746655", "Foundry arches": "#665d53",
    "Riverside glass": "#73979c", "Hilltop terraces": "#77776b", "Railway truss": "#56666b",
    "Garden bowl": "#596e61", "Civic colonnade": "#707670", "Lakeside canopy": "#64817f",
    "Market hall": "#786b59", "Beacon tower": "#637982", "Southbank lattice": "#536779",
  };
  const color = roof === "Glazed shell" ? "#83a4a5" : families[architecture ?? "Civic colonnade"];
  return { color, roughness: roof === "Glazed shell" ? .28 : modern ? .38 : .49 + wear * .06,
    metalness: roof === "Glazed shell" ? .24 : .2, panelOffset: (seed % 8) / 8 };
}
