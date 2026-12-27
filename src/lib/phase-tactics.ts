import type { DetailedPosition } from "./game";

export const PHASES = ["In possession", "In transition", "Out of possession"] as const;
export type PitchPhase = typeof PHASES[number];
export const PHASE_INSTRUCTIONS = ["Balanced", "Hold position", "Get forward", "Stay wider", "Move inside", "Press aggressively", "Press less", "Take more risks", "Keep it simple", "Run in behind", "Track back"] as const;
export type PhaseInstruction = typeof PHASE_INSTRUCTIONS[number];
export type PhaseRole = { id: string; name: string; position: DetailedPosition; description: string; attack: number; defence: number; passing: number };
export const PHASE_ROLES = [
  { id:"GK", name:"Goalkeeper", position:"GK", description:"Protect the goal and distribute safely.", attack:0, defence:2, passing:0 },
  { id:"SK", name:"Sweeper keeper", position:"SGK", description:"Cover space behind the defensive line.", attack:1, defence:1, passing:2 },
  { id:"CB", name:"Centre back", position:"DC", description:"Maintain the line and challenge forwards.", attack:0, defence:3, passing:0 },
  { id:"SCB", name:"Sweeper centre back", position:"DC", description:"Cover behind the other centre backs.", attack:0, defence:3, passing:1 },
  { id:"CCB", name:"Cover centre back", position:"DC", description:"Drop off to protect space against runs.", attack:0, defence:4, passing:0 },
  { id:"BCB", name:"Ball-playing centre back", position:"DC", description:"Break lines with progressive passes.", attack:1, defence:2, passing:4 },
  { id:"LB", name:"Left back", position:"DL", description:"Defend the left channel.", attack:1, defence:3, passing:1 },
  { id:"RB", name:"Right back", position:"DR", description:"Defend the right channel.", attack:1, defence:3, passing:1 },
  { id:"LWB", name:"Left wing back", position:"DL", description:"Overlap and recover along the left flank.", attack:3, defence:2, passing:1 },
  { id:"RWB", name:"Right wing back", position:"DR", description:"Overlap and recover along the right flank.", attack:3, defence:2, passing:1 },
  { id:"WCB", name:"Wide centre back", position:"WCB", description:"Cover the outside of a back three.", attack:1, defence:3, passing:2 },
  { id:"DM", name:"Holding midfielder", position:"CDM", description:"Screen the defence and recycle possession.", attack:0, defence:3, passing:2 },
  { id:"CM", name:"Central midfielder", position:"CM", description:"Connect defence and attack.", attack:2, defence:2, passing:2 },
  { id:"AM", name:"Attacking midfielder", position:"CAM", description:"Find space between the lines.", attack:3, defence:0, passing:3 },
  { id:"LM", name:"Left midfielder", position:"LW", description:"Support the left flank from midfield.", attack:2, defence:2, passing:2 },
  { id:"RM", name:"Right midfielder", position:"RW", description:"Support the right flank from midfield.", attack:2, defence:2, passing:2 },
  { id:"LW", name:"Left winger", position:"LW", description:"Stretch the defence on the left.", attack:4, defence:0, passing:2 },
  { id:"RW", name:"Right winger", position:"RW", description:"Stretch the defence on the right.", attack:4, defence:0, passing:2 },
  { id:"LIF", name:"Left inside forward", position:"LF", description:"Cut inside from the left to threaten goal.", attack:4, defence:0, passing:1 },
  { id:"RIF", name:"Right inside forward", position:"RF", description:"Cut inside from the right to threaten goal.", attack:4, defence:0, passing:1 },
  { id:"ST", name:"Striker", position:"ST", description:"Lead the line and attack the box.", attack:4, defence:0, passing:0 },
  { id:"F9", name:"False nine", position:"F9", description:"Drop into midfield to link play.", attack:2, defence:0, passing:4 },
] as const satisfies readonly PhaseRole[];
export type PhaseRoleId = typeof PHASE_ROLES[number]["id"];
export type PhasePlayerPlan = { role: PhaseRoleId; instruction: PhaseInstruction; additionalInstructions?: PhaseInstruction[]; familiarity: number };
export type PhasePlayerPlans = Record<string, PhasePlayerPlan>;
export function phaseRole(id: string): PhaseRole { return PHASE_ROLES.find(r => r.id === id) ?? PHASE_ROLES[12]; }
export function pitchRoleAt(x: number, y: number, goalkeeper = false): PhaseRoleId {
  if (goalkeeper) return "GK";
  const side = x < 145 ? "left" : x > 295 ? "right" : "centre";
  if (y >= 515) return side === "left" ? "LB" : side === "right" ? "RB" : "CB";
  if (y >= 405) return side === "left" ? "LWB" : side === "right" ? "RWB" : "CB";
  if (y >= 300) return side === "left" ? "LM" : side === "right" ? "RM" : y > 350 ? "DM" : "CM";
  if (y >= 190) return side === "left" ? "LW" : side === "right" ? "RW" : "AM";
  return side === "left" ? "LIF" : side === "right" ? "RIF" : "ST";
}
export function defaultPhaseRole(position: string, x: number, y: number): PhaseRoleId {
  if (position === "GK") return "GK";
  if (position === "DEF") return x < 145 ? "LB" : x > 295 ? "RB" : "CB";
  if (position === "MID") return x < 145 ? "LM" : x > 295 ? "RM" : "CM";
  if (position === "FWD") return x < 145 ? "LW" : x > 295 ? "RW" : "ST";
  return pitchRoleAt(x, y);
}
export function normalizePhasePlans(value: unknown, allowed: ReadonlySet<string>): PhasePlayerPlans {
  if (!value || typeof value !== "object") return {};
  const result: PhasePlayerPlans = {};
  for (const [key, raw] of Object.entries(value)) {
    const [phase, id, extra] = key.split("|");
    if (extra || !PHASES.includes(phase as PitchPhase) || !allowed.has(id) || !raw || typeof raw !== "object") continue;
    const p = raw as Partial<PhasePlayerPlan>;
    if (!PHASE_ROLES.some(r => r.id === p.role) || !PHASE_INSTRUCTIONS.includes(p.instruction as PhaseInstruction)) continue;
    const additionalInstructions = Array.isArray(p.additionalInstructions) ? [...new Set(p.additionalInstructions.filter(i => PHASE_INSTRUCTIONS.includes(i) && i !== "Balanced" && i !== p.instruction))].slice(0, 2) : [];
    result[key] = { role: p.role!, instruction: p.instruction!, ...(additionalInstructions.length ? { additionalInstructions } : {}), familiarity: Number.isFinite(p.familiarity) ? Math.max(0, Math.min(100, p.familiarity!)) : 55 };
  }
  return result;
}
export function phasePlanImpact(plan: PhasePlayerPlan): number {
  const role = phaseRole(plan.role);
  const instructionBonus = plan.instruction === "Balanced" ? 0 : 0.12;
  const familiarity = (plan.familiarity - 55) / 45;
  return Math.max(-0.8, Math.min(0.8, familiarity * (0.3 + (role.attack + role.defence + role.passing) * 0.025) + instructionBonus));
}

export function rolePitchPoint(role: PhaseRoleId, previous: { x: number; y: number }): { x: number; y: number } {
  const left = role.startsWith("L");
  const right = role.startsWith("R");
  const x = left ? 85 : right ? 355 : Math.max(155, Math.min(285, previous.x));
  const y = role === "GK" || role === "SK" ? 610 : ["CB","SCB","CCB","BCB","LB","RB","WCB"].includes(role) ? 545 : ["LWB","RWB"].includes(role) ? 455 : role === "DM" ? 385 : ["CM","LM","RM"].includes(role) ? 335 : ["AM","LW","RW","F9"].includes(role) ? 245 : 140;
  return { x, y };
}
