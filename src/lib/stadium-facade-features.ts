import type { StandFacade, StandProfile } from "./stadium-designs";

export type FacadeFeature = { x: number; y: number; z: number; width: number; height: number; depth: number; finish: "metal" | "glass" | "stone" | "concrete" | "accent" };

/** Details in the outward-facing stand coordinate system. Keep the ground-floor
 * entrance zone clear and stop at the ends of the actual connected stand. */
export function getStandFacadeFeatures(profile: StandProfile, facade: StandFacade, min: number, max: number, height: number): FacadeFeature[] {
  if (![min, max, height].every(Number.isFinite) || max - min < 8 || height < 4 || facade === "Open terrace") return [];
  const width = max - min;
  const features: FacadeFeature[] = [];
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, finish: FacadeFeature["finish"]) => {
    if (x - w / 2 < min || x + w / 2 > max || y - h / 2 < 3.8 || y + h / 2 > height + .35) return;
    features.push({ x, y, z, width: w, height: h, depth: d, finish });
  };
  // A metal envelope has close vertical fins and uninterrupted horizontal seams.
  if (profile === "metal-shroud" && facade === "Ribbed metal") {
    const bays = Math.max(1, Math.floor(width / 1.55));
    for (let i = 0; i < bays; i++) {
      const x = min + width * (i + .5) / bays;
      add(x, (height + 4) / 2, .58, .12, height - 4, .48, "metal");
    }
    for (let y = 4.3; y < height; y += 2.2) add((min + max) / 2, y, .43, width - .3, .13, .35, "metal");
  } else if (profile === "hospitality" || profile === "glass" || profile === "sweeping-canopy" || profile === "asymmetric") {
    // Glazed hospitality floors have deep mullions and projecting floor plates.
    const bays = Math.max(1, Math.floor(width / 4));
    for (let i = 0; i < bays; i++) {
      const x = min + width * (i + .5) / bays;
      add(x, (height + 4.2) / 2, .54, width / bays * .76, Math.max(.2, height - 4.4), .22, "glass");
      add(x - width / bays * .43, (height + 4.2) / 2, .68, .18, Math.max(.2, height - 4.4), .48, "metal");
    }
    for (let y = 4.2; y < height; y += 3) add((min + max) / 2, y, .66, width - .3, .22, .6, "stone");
  } else if (profile === "giant-end" || profile === "standing" || profile === "bowl" || profile === "terraced-amphitheatre") {
    // Deep concrete piers articulate the back of a steep end or continuous bowl.
    const bays = Math.max(1, Math.floor(width / 5.5));
    for (let i = 0; i <= bays; i++) {
      const x = min + .4 + (width - .8) * i / bays;
      add(x, (height + 4.2) / 2, .54, .45, Math.max(.2, height - 4.4), .8, "concrete");
    }
    for (let y = 4.4; y < height; y += 3.6) add((min + max) / 2, y, .47, width - .3, .22, .45, "stone");
  } else if (profile === "heritage" || profile === "brick-pavilion" || profile === "urban-grandstand") {
    const bays = Math.max(1, Math.floor(width / 4.8));
    for (let i = 0; i < bays; i++) {
      const x = min + width * (i + .5) / bays;
      add(x, height - .25, .52, width / bays * .88, .32, .55, "stone");
      if (height > 6) add(x, 5.15, .48, Math.min(2.2, width / bays * .6), 1.15, .2, "glass");
    }
  } else if (profile === "cable-ring" || profile === "twin-span" || profile === "truss" || profile === "retractable") {
    const bays = Math.max(1, Math.floor(width / 7));
    for (let i = 0; i <= bays; i++) {
      const x = min + .5 + (width - 1) * i / bays;
      add(x, (height + 4.2) / 2, .61, .28, Math.max(.2, height - 4.4), .7, "metal");
      add(x, height - .35, .74, .65, .4, .9, "metal");
    }
  }
  return features;
}
