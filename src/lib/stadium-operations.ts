import { getStadiumEntryPlan } from "./stadium-entry";
import { getStadiumWorkSchedule } from "./stadium-construction-plan";
import type { Stadium } from "./game";
import { defaultStandDesigns, defaultStandRoofs } from "./stadium-designs";
import { estimateMainStandRoofCoverage } from "./stadium-inspection";

export type MatchdayConditions = { constructionClosedSeats: number; entry: ReturnType<typeof getStadiumEntryPlan>; weather: "Dry" | "Rain" | "Heavy rain" | "Frost"; surface: number; accessCapacity: number; safeCapacity: number; coveredShare: number; operatingRisk: number; notes: string[] };
function hash(value: string) {
  let h = 2166136261;
  for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 4294967296;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** Existing stands can lose seats temporarily during redevelopment. A replacement
 * ground is built on a separate plot and leaves the current venue available. */
export function constructionSeatClosures(stadium: Stadium) {
  return getStadiumWorkSchedule(stadium)?.closedSeats ?? 0;
}

/** Surface conditions are shared by match simulation and the matchday forecast. */
export function assessPitchWeather(stadium: Stadium, date: string, country = "England") {
  const month = Number(date.slice(5, 7)) || 7;
  const southern = /^(Australia|New Zealand|Brazil|Argentina|Chile|Uruguay|Paraguay|South Africa|Peru)$/i.test(country);
  const winter = southern ? month >= 6 && month <= 8 : month >= 11 || month <= 3;
  const roll = hash(stadium.name + ":" + date + ":weather");
  const weather: MatchdayConditions["weather"] = winter && roll < .10 ? "Frost" : roll < (winter ? .29 : .12) ? "Heavy rain"
    : roll < (winter ? .62 : .37) ? "Rain" : "Dry";
  const rainLoad = weather === "Heavy rain" ? 22 : weather === "Rain" ? 10 : weather === "Frost" ? 16 : 0;
  const surface = Math.round(clamp((stadium.pitchCondition ?? 82) - rainLoad * (weather === "Frost"
    ? (stadium.underfloorHeating ? .2 : 1) : 1 - (stadium.drainage ?? 50) / 140), 0, 100));
  return { weather, surface, rainLoad };
}

/** Deterministic local conditions for a dated fixture. Forecasts and settlement share the same inputs. */
export function assessMatchdayConditions(stadium: Stadium, date: string, country = "England", expectedAttendance?: number): MatchdayConditions {
  const { weather, surface, rainLoad } = assessPitchWeather(stadium, date, country);
  const tiers = stadium.standTiers ?? { north: stadium.tiers, east: stadium.tiers, south: stadium.tiers, west: stadium.tiers };
  const roofs = stadium.standRoofs ?? { north: stadium.roof, east: stadium.roof, south: stadium.roof, west: stadium.roof };
  const coveredShare = estimateMainStandRoofCoverage(tiers, stadium.standDesigns ?? defaultStandDesigns(stadium.architecture), roofs) / 100;
  const access = clamp(.78 + (stadium.siteRoadLevel ?? 0) * .055 + (stadium.transportHubLevel ?? 0) * .045
    + (stadium.carParkLevel ?? Number(Boolean(stadium.carPark))) * .015, .72, 1);
  const safety = clamp(.82 + (stadium.securityLevel ?? 1) * .045 + (stadium.concourseLevel ?? 0) * .025, .78, 1);
  const entry = getStadiumEntryPlan(stadium, expectedAttendance);
  const accessCapacity = Math.min(Math.floor(stadium.capacity * access), entry.entryLimit);
  const constructionClosedSeats = constructionSeatClosures(stadium);
  const safeCapacity = Math.max(0, Math.floor(stadium.capacity * safety) - constructionClosedSeats);
  const operatingRisk = Math.round(clamp((100 - surface) * .6 + (1 - access) * 65 + rainLoad * .4, 0, 100));
  const notes = [
    ...(constructionClosedSeats > 0 ? ["Construction restricts seating in affected stands"] : []),
    ...(surface < 65 ? ["Surface requires a pre-match inspection"] : []),
    ...(entry.entryLimit < entry.totalSeats ? [`${entry.bottleneck} may limit peak entry`] : []),
    ...(accessCapacity < stadium.capacity * .9 ? ["Transport access may limit entry"] : []),
    ...(weather !== "Dry" && coveredShare < .75 ? ["Uncovered seating may reduce demand"] : []),
  ];
  return { weather, surface, accessCapacity, safeCapacity, coveredShare, operatingRisk, notes, constructionClosedSeats, entry };
}
export function matchdayCapacity(conditions: MatchdayConditions) {
  return Math.min(conditions.accessCapacity, conditions.safeCapacity);
}

/** Poor surfaces make short passing and sustained pressing harder for both sides. */
export function pitchExecutionAdjustment(stadium: Stadium, date: string, style: string, country?: string) {
  const surface = assessPitchWeather(stadium, date, country).surface;
  const difficulty = clamp((82 - surface) / 35, 0, 1);
  return -difficulty * (style === "Possession" ? .9 : style === "High press" ? .65 : .35);
}
