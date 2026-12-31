import { mediaHash } from "./media-personalities";
export type ScoutSpecialism = "Senior" | "Youth" | "Opposition";
export function scoutSpecialism(id: string): ScoutSpecialism {
  return (["Senior", "Youth", "Opposition"] as const)[mediaHash(id + ":specialism") % 3];
}
export function scoutSpecialismBonus(id: string, age: number, opposition = false) {
  const speciality = scoutSpecialism(id);
  return opposition ? speciality === "Opposition" ? 5 : 0 : speciality === "Youth" && age < 21 || speciality === "Senior" && age >= 21 ? 5 : 0;
}
