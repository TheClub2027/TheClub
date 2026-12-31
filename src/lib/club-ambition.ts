export type ClubAmbition = "Win the League" | "Automatic Promotion" | "Reach the Play-Offs" | "Top 6" | "Top 10" | "Mid-Table" | "Avoid Relegation";
type AmbitionLeague = { clubs: number; automaticPromotion: number; promotionPlaces: number; playoffPlaces: number; relegationPlaces: number };
type AmbitionClub = { id: string; reputation: number };
export type ClubMandate = { title: ClubAmbition; target: number };

/** Set expectations relative to the other clubs in the same division. */
export function leagueClubAmbitions(clubs: readonly AmbitionClub[], league: AmbitionLeague): Map<string, ClubMandate> {
  const weight = (club: AmbitionClub) => {
    let hash = 2166136261;
    for (const ch of club.id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
    return club.reputation + ((hash >>> 0) % 101 - 50) / 25;
  };
  const ordered = [...clubs].sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id));
  const size = league.clubs;
  const automatic = league.automaticPromotion || league.promotionPlaces;
  const playoffs = league.playoffPlaces;
  return new Map(ordered.map((club, index) => {
    const rank = index + 1;
    let mandate: ClubMandate;
    if (rank === 1) mandate = { title: "Win the League", target: 1 };
    else if (automatic > 1 && rank <= automatic) mandate = { title: "Automatic Promotion", target: automatic };
    else if (playoffs > automatic && rank <= playoffs) mandate = { title: "Reach the Play-Offs", target: playoffs };
    else if (rank <= Math.min(6, Math.floor(size * .35))) mandate = { title: "Top 6", target: Math.min(6, size) };
    else if (rank <= Math.min(10, Math.floor(size * .55))) mandate = { title: "Top 10", target: Math.min(10, size) };
    else if (league.relegationPlaces && rank > size - league.relegationPlaces - 3)
      mandate = { title: "Avoid Relegation", target: Math.max(1, size - league.relegationPlaces) };
    else mandate = { title: "Mid-Table", target: Math.ceil(size / 2) };
    return [club.id, mandate];
  }));
}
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
  return target === 1 ? "Win the League" : target === Math.ceil(size/2) ? "Mid-Table" : target >= size-3 ? "Avoid Relegation" : `Finish in the Top ${target}`;
}

export function ambitionForTarget(target: number, size: number): ClubAmbition {
  return target === 1 ? "Win the League" : target === Math.ceil(size / 2) ? "Mid-Table" : target >= size - 3 ? "Avoid Relegation"
    : target <= 6 ? "Top 6" : target <= 10 ? "Top 10" : "Mid-Table";
}

/** Reassess the board objective when a club changes division. */
export function movedClubAmbition(id: string, reputation: number, size: number, automaticPromotion: number, playoffPlaces: number, movement: "promoted" | "relegated"): { title: ClubAmbition; target: number } {
  if (movement === "promoted") return reputation >= 65 ? { title: "Mid-Table", target: Math.ceil(size / 2) } : { title: "Avoid Relegation", target: Math.max(1, size - 3) };
  return initialClubAmbition(id, reputation + 8, size, automaticPromotion, playoffPlaces);
}
