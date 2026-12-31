/** Global rating bands use deterministic selection so exceptional talent stays rare. */
export const RATING_BANDS = [
  { min: 96, max: 99, places: 2, label: "Rare" },
  { min: 91, max: 95, places: 8, label: "Elite" },
  { min: 86, max: 90, places: 100, label: "World Class" },
] as const;

export function ratingBand(value: number) {
  return value >= 96 ? "Rare" : value >= 91 ? "Elite" : value >= 86 ? "World Class"
    : value >= 80 ? "Quality" : value >= 70 ? "Good" : value >= 40 ? "Average" : "Developing";
}

export function ratingHash(index: number, salt: number) {
  let x = Math.imul(index + 1, 0x45d9f3b) ^ Math.imul(salt + 17, 0x27d4eb2d);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (x ^ (x >>> 16)) >>> 0;
}

export function allocateRatingBands(candidates: { index: number; priority: number }[], salt: number) {
  const ranked = [...candidates].sort((a, b) => b.priority - a.priority || a.index - b.index);
  const result = new Map<number, number>();
  let offset = 0;
  for (const band of RATING_BANDS) {
    for (const candidate of ranked.slice(offset, offset + band.places)) {
      result.set(candidate.index, band.min + ratingHash(candidate.index, salt) % (band.max - band.min + 1));
    }
    offset += band.places;
  }
  return result;
}

/** Career squads are a smaller subset of the world. Rare exceptions are deliberately scarce. */
export function careerExceptionalRating(id: string) {
  let seed = 2166136261;
  for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  const index = seed >>> 0;
  const roll = ratingHash(index, 901) % 100000;
  if (roll < 5) return 96 + ratingHash(index, 903) % 4;
  if (roll < 40) return 91 + ratingHash(index, 905) % 5;
  if (roll < 500) return 86 + ratingHash(index, 907) % 5;
  return 0;
}

/** Quality ratings form a wider pool below the exceptional bands. */
export function allocateQualityRatings(candidates: { index: number; priority: number }[], excluded: ReadonlyMap<number, number>, places: number, salt: number) {
  return new Map(candidates.filter(c => !excluded.has(c.index)).sort((a,b) => b.priority-a.priority || a.index-b.index)
    .slice(0, places).map(c => [c.index, 80 + ratingHash(c.index, salt) % 6]));
}
