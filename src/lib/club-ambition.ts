export type ClubAmbition = "Win the League" | "Automatic Promotion" | "Reach the Play-Offs" | "Top 6" | "Top 10" | "Mid-Table" | "Avoid Relegation";
export function initialClubAmbition(id: string, reputation: number, size: number, promotionPlaces = 0, playoffPlaces = 0): { title: ClubAmbition; target:number } {
  let hash = 2166136261;
  for (const ch of id) hash = Math.imul(hash ^ ch.charCodeAt(0),16777619);
  const strength = reputation + ((hash >>> 0) % 13) - 6;
  if (strength >= 78) return { title:"Win the League",target:1 };
  if (strength >= 69 && promotionPlaces > 0) return { title:"Automatic Promotion",target:promotionPlaces };
  if (strength >= 62) return { title:promotionPlaces > 0 ? "Reach the Play-Offs" : "Top 6",target:Math.min(size, promotionPlaces > 0 ? Math.max(promotionPlaces, playoffPlaces || 6) : 6) };
  if (strength >= 55) return { title:"Top 6",target:Math.min(size,6) };
  if (strength >= 48) return { title:"Top 10",target:Math.min(size,10) };
  if (strength >= 38) return { title:"Mid-Table",target:Math.ceil(size/2) };
  return { title:"Avoid Relegation",target:Math.max(1,size-3) };
}
export function describeClubTarget(target:number, size:number) {
  return target === 1 ? "Win the League" : target >= size-3 ? "Avoid Relegation" : target === Math.ceil(size/2) ? "Mid-Table" : `Finish in the Top ${target}`;
}

export function ambitionForTarget(target: number, size: number): ClubAmbition {
  return target === 1 ? "Win the League" : target >= size - 3 ? "Avoid Relegation"
    : target <= 6 ? "Top 6" : target <= 10 ? "Top 10" : "Mid-Table";
}

/** Reassess the board objective when a club changes division. */
export function movedClubAmbition(id: string, reputation: number, size: number, automaticPromotion: number, playoffPlaces: number, movement: "promoted" | "relegated"): { title: ClubAmbition; target: number } {
  if (movement === "promoted") return reputation >= 65 ? { title: "Mid-Table", target: Math.ceil(size / 2) } : { title: "Avoid Relegation", target: Math.max(1, size - 3) };
  return initialClubAmbition(id, reputation + 8, size, automaticPromotion, playoffPlaces);
}
