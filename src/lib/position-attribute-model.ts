import type { DetailedPosition, Player, PlayerAttributeKey, PlayerAttributeMap, PlayerAttributes, Position } from "./game";
import { POSITION_WEIGHTS } from "./squad-quality";

export const POSITION_ATTRIBUTE_VERSION = 2;
const KEYS: readonly PlayerAttributeKey[] = ["pace","shooting","passing","dribbling","defending","physical","vision","crossing","finishing","tackling","strength","stamina","reactions","handling","positioning","composure","kicking","jumping","commandOfArea","shotStopping","reflexes","communication"];

// Offsets describe the typical skill shape around a player's current ability.
const BIAS: Record<Position, Record<keyof PlayerAttributes, number>> = {
  GK: { pace:-9, shooting:-38, passing:-12, dribbling:-26, defending:-25, physical:-4, vision:-14, crossing:-31, finishing:-40, tackling:-28, strength:-3, stamina:-8, reactions:3, handling:2, positioning:1, composure:0, kicking:-3, jumping:0, commandOfArea:-2, shotStopping:2, reflexes:3, communication:-1 },
  DEF: { pace:-1, shooting:-23, passing:-5, dribbling:-13, defending:5, physical:3, vision:-9, crossing:-3, finishing:-26, tackling:6, strength:4, stamina:0, reactions:-2, handling:-37, positioning:4, composure:0, kicking:-14, jumping:3, commandOfArea:-40, shotStopping:-40, reflexes:-37, communication:-5 },
  MID: { pace:0, shooting:-5, passing:5, dribbling:2, defending:-5, physical:-2, vision:5, crossing:0, finishing:-8, tackling:-5, strength:-3, stamina:4, reactions:1, handling:-39, positioning:1, composure:2, kicking:-11, jumping:-6, commandOfArea:-42, shotStopping:-42, reflexes:-38, communication:-5 },
  FWD: { pace:4, shooting:5, passing:-6, dribbling:3, defending:-20, physical:0, vision:-6, crossing:-4, finishing:7, tackling:-20, strength:1, stamina:-3, reactions:1, handling:-40, positioning:3, composure:1, kicking:-15, jumping:0, commandOfArea:-43, shotStopping:-43, reflexes:-38, communication:-7 },
};


type RoleShape = Partial<Record<PlayerAttributeKey, number>>;
// Specialist strengths are centered against the position's weighted ability.
const ROLE_SHAPES: Partial<Record<DetailedPosition, RoleShape>> = {
  SGK: { kicking: 5, passing: 6, pace: 3, commandOfArea: -3 },
  DC: { defending: 3, tackling: 3, strength: 4, jumping: 4, pace: -3, crossing: -4 },
  DL: { pace: 4, crossing: 5, stamina: 4, dribbling: 3, strength: -3 },
  DR: { pace: 4, crossing: 5, stamina: 4, dribbling: 3, strength: -3 },
  WCB: { passing: 5, pace: 3, vision: 3, defending: 2, crossing: -3 },
  CDM: { tackling: 6, defending: 5, positioning: 5, passing: 2, finishing: -4 },
  CM: { passing: 4, stamina: 5, vision: 3, defending: 2 },
  CAM: { vision: 6, dribbling: 5, shooting: 4, passing: 3, defending: -5 },
  CAP: { vision: 7, passing: 6, composure: 4, dribbling: 3, defending: -5 },
  LW: { pace: 5, dribbling: 5, crossing: 6, finishing: -2 },
  RW: { pace: 5, dribbling: 5, crossing: 6, finishing: -2 },
  LF: { finishing: 5, dribbling: 5, pace: 3, crossing: -2 },
  RF: { finishing: 5, dribbling: 5, pace: 3, crossing: -2 },
  ST: { finishing: 4, shooting: 3, positioning: 4 },
  DST: { strength: 6, passing: 5, vision: 4, physical: 4, pace: -3 },
  Po: { finishing: 6, positioning: 6, reactions: 4, passing: -3 },
  F9: { passing: 6, vision: 6, dribbling: 4, positioning: 2, strength: -3 },
};

/** Use the saved natural position consistently for generation and development. */
export function naturalAttributeRole(player: Pick<Player, "position" | "detailedPositionProficiency" | "editorPositionOrder">): DetailedPosition | undefined {
  const allowed: Record<Position, readonly DetailedPosition[]> = {
    GK: ["GK", "SGK"], DEF: ["DC", "DL", "DR", "WCB"],
    MID: ["CM", "CDM", "CAM", "CAP"], FWD: ["ST", "LW", "RW", "LF", "RF", "DST", "Po", "F9"],
  };
  const roles = allowed[player.position];
  const edited = player.editorPositionOrder?.find(role => roles.includes(role));
  if (edited) return edited;
  let best: DetailedPosition | undefined;
  let score = -1;
  for (const role of roles) {
    const fit = player.detailedPositionProficiency?.[role];
    if (fit !== undefined && fit > score) { best = role; score = fit; }
  }
  return best;
}

function noise(seed: string) {
  let value = 2166136261;
  for (let i=0;i<seed.length;i++) value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  return (value >>> 0) / 4294967295;
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(value)));

/** Generate a stable, position-shaped profile, with the weighted core near the OVR. */
export function generatePositionAttributes(id: string, overall: number, position: Position, growth: PlayerAttributeMap = {}, role?: DetailedPosition): PlayerAttributes {
  const ability = clamp(overall, 1, 99);
  const weights = POSITION_WEIGHTS[position];
  const core = new Set(weights.map(([key]) => key));
  const attributes = {} as PlayerAttributes;
  const shape = role ? ROLE_SHAPES[role] : undefined;
  for (const key of KEYS) {
    const spread = core.has(key) ? 7 : 9;
    const variation = (noise(id + ":attribute:" + key) * 2 - 1) * spread;
    attributes[key] = clamp(ability + BIAS[position][key] + (shape?.[key] ?? 0) + variation, 1, 99);
  }
  // Center the weighted core, respecting the rating bounds at both extremes.
  for (let iteration=0;iteration<4;iteration++) {
    const average = weights.reduce((sum,[key,weight]) => sum + attributes[key]! * weight, 0);
    const difference = ability - average;
    if (Math.abs(difference) < .45) break;
    for (const [key] of weights) attributes[key] = clamp(attributes[key]! + difference, 1, 99);
  }
  for (const key of KEYS) attributes[key] = clamp(attributes[key]! + Math.max(0, Math.floor(growth[key] ?? 0)), 1, 99);
  return attributes;
}

/** Repair legacy generated profiles while retaining their individual variation and earned growth. */
export function rebalancePositionAttributes(attributes: PlayerAttributes, overall: number, position: Position): PlayerAttributes {
  const result = { ...attributes };
  const weights = POSITION_WEIGHTS[position];
  const core = new Set(weights.map(([key]) => key));
  for (const key of KEYS) {
    const bias = BIAS[position][key];
    const spread = core.has(key) ? 15 : 14;
    const low = clamp(overall + bias - spread, 1, 99);
    const high = clamp(overall + bias + spread, 1, 99);
    result[key] = clamp(Number.isFinite(result[key]) ? result[key]! : overall + bias, low, high);
  }
  // A small adjustment keeps core skills consistent with the saved overall.
  for (let iteration=0;iteration<4;iteration++) {
    const average = weights.reduce((sum,[key,weight]) => sum + result[key]! * weight, 0);
    const difference = overall - average;
    if (Math.abs(difference) < .45) break;
    for (const [key] of weights) result[key] = clamp(result[key]! + difference, 1, 99);
  }
  return result;
}
