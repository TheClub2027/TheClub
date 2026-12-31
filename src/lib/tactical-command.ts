import type { Career, FootballStyle, TacticalPhasePlan } from "./game";
import { PHASES, phaseRole } from "./phase-tactics";

export const COMMAND_SECTIONS = ["combined","on-ball","transition","off-ball","prep","philosophy","opposition","set-pieces","partnerships","scout-report","player-roles","match-plans","analysis","rules","overview"] as const;
export type CommandSection = typeof COMMAND_SECTIONS[number];
export const IDENTITIES = {
  Control: { name:"Controlled circulation", style:"Possession", summary:"Create passing options, move the opposition and protect the centre.", settings:[48,45,42,56,65], phases:{onBall:"Patient build-up",transition:"Secure possession",offBall:"Protect the centre"} },
  Hunt: { name:"Front-foot pressing", style:"High press", summary:"Win the ball high and attack before the defence resets.", settings:[78,68,62,55,48], phases:{onBall:"Quick combinations",transition:"Counter-press",offBall:"High press"} },
  Break: { name:"Vertical counterplay", style:"Counter attack", summary:"Stay compact, invite pressure and release runners into space.", settings:[38,34,70,58,72], phases:{onBall:"Direct play",transition:"Counter-attack",offBall:"Low block"} },
  Width: { name:"Wide overloads", style:"Possession", summary:"Stretch the block, overlap and switch the point of attack.", settings:[57,53,58,78,49], phases:{onBall:"Overload the flanks",transition:"Release quickly",offBall:"Force play wide"} },
  Compact: { name:"Compact mid-block", style:"Counter attack", summary:"Protect central space and release runners when the ball is won.", settings:[43,40,55,43,82], phases:{onBall:"Direct play",transition:"Regroup",offBall:"Mid block"} },
  Escape: { name:"Press-resistant build-up", style:"Possession", summary:"Use short options when available and bypass pressure with a direct outlet.", settings:[50,48,58,64,62], phases:{onBall:"Play through the press",transition:"Secure possession",offBall:"Protect the centre"} },
  Direct: { name:"Direct territorial play", style:"Counter attack", summary:"Gain territory early and organise support around the second ball.", settings:[55,55,75,65,58], phases:{onBall:"Direct play",transition:"Release quickly",offBall:"Mid block"} }
} as const satisfies Record<string,{name:string;style:FootballStyle;summary:string;settings:readonly number[];phases:TacticalPhasePlan}>;
export type IdentityId = keyof typeof IDENTITIES;
export const DRILLS = {
  Build: { name:"Build-up patterns", phase:"In possession", focus:"Passing options under pressure", load:2, target:"Break the press" },
  Hunt: { name:"Press triggers", phase:"Out of possession", focus:"Coordinated pressure and cover", load:3, target:"Press their build-up" },
  Rest: { name:"Rest defence", phase:"Out of possession", focus:"Protect the space behind attacks", load:2, target:"Protect against counters" },
  Release: { name:"Transition runs", phase:"In transition", focus:"First pass and supporting runs", load:3, target:"Protect against counters" },
  Shape: { name:"Shape rehearsal", phase:"In transition", focus:"Recover the unit after a turnover", load:1, target:"Protect against counters" },
  Wide: { name:"Wide combinations", phase:"In possession", focus:"Overlap and switch play", load:2, target:"Break the press" }
} as const;
export type DrillId = keyof typeof DRILLS;
export type TacticalCharter = { identity: IdentityId; priority: "Balanced" | "Chance creation" | "Defensive security"; };
export type CommandRehearsal = { fixtureId: string; drills: DrillId[] };
export function normalizeCharter(value: unknown): TacticalCharter | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as TacticalCharter;
  if (!Object.hasOwn(IDENTITIES, v.identity)) return undefined;
  return { identity:v.identity, priority:["Balanced","Chance creation","Defensive security"].includes(v.priority) ? v.priority : "Balanced" };
}
export function normalizeRehearsal(value: unknown): CommandRehearsal | undefined {
  if (!value || typeof value !== "object") return undefined;
  const v = value as CommandRehearsal;
  if (typeof v.fixtureId !== "string" || !v.fixtureId || !Array.isArray(v.drills)) return undefined;
  return { fixtureId:v.fixtureId, drills:[...new Set(v.drills.filter(d => Object.hasOwn(DRILLS,d)))].slice(0,2) };
}
export function applyCommandIdentity(career: Career, identity: IdentityId): Career {
  if (!Object.hasOwn(IDENTITIES,identity) || career.activeMatch || career.unemployed || career.ownershipCareer) return career;
  const preset = IDENTITIES[identity];
  const [pressingIntensity, defensiveLine, passingTempo, attackingWidth, defensiveCompactness] = preset.settings;
  return { ...career, tacticalCharter:{ identity, priority:career.tacticalCharter?.priority ?? "Balanced" },
    style:preset.style, tacticalPhasePlan:{...preset.phases}, pressingIntensity, defensiveLine, passingTempo, attackingWidth, defensiveCompactness,
    tacticalFamiliarity:Math.max(0,(career.tacticalFamiliarity ?? 55)- (career.style === preset.style ? 2 : 5)), activeTacticalSystemId:null };
}
export function commandAssessment(career: Career, fixtureId?: string, recommended?: string | null, days = 7, selectedPlayers?: Career["players"]) {
  const charter = normalizeCharter(career.tacticalCharter);
  const preset = charter ? IDENTITIES[charter.identity] : null;
  const plan = career.tacticalPhasePlan ?? (career.style === "High press" ? IDENTITIES.Hunt.phases : career.style === "Counter attack" ? IDENTITIES.Break.phases : {onBall:"Patient build-up",transition:"Regroup",offBall:"Mid block"});
  const sliders = [career.pressingIntensity ?? 55, career.defensiveLine ?? 50, career.passingTempo ?? 50, career.attackingWidth ?? 50, career.defensiveCompactness ?? 55];
  const phaseKeys = ["onBall","transition","offBall"] as const;
  const aligned = preset ? phaseKeys.filter(k => plan?.[k] === preset.phases[k]).length : 0;
  const distance = preset ? sliders.reduce((sum,v,i) => sum + Math.abs(v-preset.settings[i]),0)/5 : 0;
  const alignment = preset ? Math.round(Math.max(0,Math.min(100, 55 + aligned*15 - distance*.7))) : null;
  const ids = new Set(career.lineup);
  const selected = new Map((selectedPlayers ?? career.players.filter(p => ids.has(p.id))).map(p => [p.id,p]));
  const roles = career.lineup.flatMap(id => {
    const p = selected.get(id);
    if (!p) return [];
    const plans = PHASES.flatMap(phase => career.phasePlayerPlans?.[phase+"|"+id] ? [career.phasePlayerPlans[phase+"|"+id]] : []);
    const familiarity = plans.length ? plans.reduce((s,p) => s+p.familiarity,0)/plans.length : p.roleFamiliarity ?? 55;
    return [{id, name:p.name, position:p.position, familiarity:Math.round(familiarity), assigned:plans.length, roles:plans.map(p => phaseRole(p.role).id)}];
  });
  const familiarity = roles.length ? Math.round(roles.reduce((s,p)=>s+p.familiarity,0)/roles.length) : 0;
  const rehearsal = career.commandRehearsal?.fixtureId === fixtureId ? normalizeRehearsal(career.commandRehearsal) : undefined;
  const drills = rehearsal?.drills ?? [];
  const load = drills.reduce((s,d)=>s+DRILLS[d].load,0);
  const condition = roles.length ? roles.reduce((s,p)=>s+(selected.get(p.id)?.condition ?? 100),0)/roles.length : 100;
  const ready = Math.max(0,Math.min(100,Math.round(familiarity*.55 + (career.tacticalFamiliarity ?? 55)*.3 + condition*.15)));
  const targeted = Boolean(recommended && drills.some(d=>DRILLS[d].target === recommended));
  const rehearsalImpact = drills.length ? Math.max(-.4, Math.min(.65, (targeted ? .32 : .12) * Math.min(1,Math.max(0,days)/2 + .5) - Math.max(0,load-4)*.06 - Math.max(0,80-condition)*.008)) : 0;
  const identityImpact = alignment === null ? 0 : (alignment-65)*.006;
  const priorityImpact = charter?.priority === "Chance creation" ? (sliders[2]+sliders[3]-100)*.0015
    : charter?.priority === "Defensive security" ? (sliders[4]-sliders[1]+15)*.002 : 0;
  const warnings: string[] = [];
  if (sliders[0] >= 70 && condition < 82) warnings.push("High pressure increases fatigue for this XI.");
  if (sliders[1] >= 70 && sliders[4] < 45) warnings.push("A high line with loose spacing exposes central channels.");
  if (plan?.transition === "Counter-press" && sliders[0] < 60) warnings.push("Counter-press needs more pressing intensity.");
  if (plan?.onBall === "Overload the flanks" && sliders[3] < 55) warnings.push("Wide overloads need greater attacking width.");
  if (roles.some(p => p.familiarity < 45)) warnings.push("Some players need more time to learn their roles.");
  return {warnings, charter, alignment, roles, familiarity, ready, condition:Math.round(condition), drills, load, targeted, rehearsalImpact, identityImpact, priorityImpact,
    phaseCoverage:PHASES.map(phase=>({phase,count:roles.filter(p=>Boolean(career.phasePlayerPlans?.[phase+"|"+p.id])).length}))};
}
export function commandPriorityEffects(career: Career) {
  const priority = normalizeCharter(career.tacticalCharter)?.priority ?? "Balanced";
  return { shot: priority === "Chance creation" ? 0.025 : priority === "Defensive security" ? -0.015 : 0,
    press: priority === "Defensive security" ? 0.06 : 0, risk: priority === "Chance creation" ? 0.025 : priority === "Defensive security" ? -0.015 : 0 };
}
export function setCommandRehearsal(career: Career, fixtureId: string, drills: DrillId[]): Career {
  if (!fixtureId || career.activeMatch || career.unemployed || career.ownershipCareer) return career;
  const normalized = normalizeRehearsal({fixtureId,drills});
  return normalized ? {...career, commandRehearsal:normalized} : career;
}
