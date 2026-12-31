import type { Stadium } from "./game";
import { assessPitchWeather } from "./stadium-operations";

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const day = (date: string) => Date.parse(date + "T12:00:00Z") / 86400000;

/** Routine maintenance restores a surface gradually towards its maintained standard. */
export function recoverPitch(stadium: Stadium, from: string, to: string) {
  const elapsed = Math.max(0, Math.floor(day(to) - day(from)));
  const current = clamp(stadium.pitchCondition ?? 82, 0, 100);
  if (!Number.isFinite(elapsed) || !elapsed) return current;
  const staff = clamp(stadium.groundskeepingLevel ?? 1, 0, 5);
  const quality = clamp(stadium.pitchQuality ?? 2, 0, 5);
  const target = Math.min(98, 65 + quality * 4 + staff * 2);
  const rate = .08 + staff * .10 + quality * .025;
  return Math.min(target, current + elapsed * rate) < current ? current : Math.min(target, current + elapsed * rate);
}

/** Match use damages the surface; wet conditions increase damage. Heating helps frost. */
export function wearPitch(stadium: Stadium, date: string, country: string) {
  const { weather } = assessPitchWeather(stadium, date, country);
  const weatherWear = weather === "Heavy rain" ? 1.5 : weather === "Rain" ? .6
    : weather === "Frost" ? (stadium.underfloorHeating ? .15 : 1.2) : 0;
  const drainage = clamp(stadium.drainage ?? 50, 0, 100);
  const quality = clamp(stadium.pitchQuality ?? 2, 0, 5);
  const wear = (2.6 - quality * .18) + weatherWear * (1 - drainage / 160);
  return Math.max(35, (stadium.pitchCondition ?? 82) - wear);
}
