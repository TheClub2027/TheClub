import { phaseRole } from "./phase-tactics";
import { getPlayerRoleAssessment, getPlayerTrainingOptions, type Career, type Player, type PlayerAttributeKey } from "./game";

type Focus = "Technical" | "Tactical" | "Physical" | "Finishing" | "Goalkeeping" | "Balanced" | "Rest";
const targets: Record<Focus, PlayerAttributeKey[]> = {
  Technical: ["passing","dribbling","vision","crossing","composure"],
  Tactical: ["positioning","vision","composure","defending","tackling"],
  Physical: ["pace","physical","strength","stamina"],
  Finishing: ["shooting","finishing","composure"],
  Goalkeeping: ["handling","reactions","positioning","kicking","reflexes"],
  Balanced: [], Rest: []
};
export function recommendIndividualTraining(career: Pick<Career, "style" | "lineup" | "formation"> & Partial<Pick<Career, "phasePlayerPlans">>, player: Player) {
  const role = getPlayerRoleAssessment(player).role;
  const phasePlans = ["In possession", "In transition", "Out of possession"].flatMap(phase => { const plan = career.phasePlayerPlans?.[phase + "|" + player.id]; return plan && career.lineup.includes(player.id) ? [plan] : []; });
  const assigned = phasePlans[0] ? phaseRole(phasePlans[0].role) : null;
  const attrs = player.attributes;
  const priorities: Focus[] = player.position === "GK" ? ["Goalkeeping","Technical","Tactical"] :
    role === "Pressing forward" ? ["Physical","Tactical","Finishing"] :
    role === "Forward" || role === "Inside forward" || role === "Target forward" ? ["Finishing","Technical","Tactical"] :
    player.position === "DEF" ? ["Tactical","Technical","Physical"] :
    player.position === "MID" ? ["Technical","Tactical","Physical"] : ["Technical","Finishing","Physical"];
  const styleFocus: Focus = career.style === "Possession" ? "Technical" : career.style === "High press" ? "Physical" : "Tactical";
  const roleFocus: Focus | null = !assigned ? null : assigned.id === "GK" || assigned.id === "SK" ? "Goalkeeping" : assigned.passing >= 3 ? "Technical" : assigned.defence >= 3 ? "Tactical" : assigned.id === "ST" || assigned.id.endsWith("IF") ? "Finishing" : null;
  const pressing = phasePlans.some(p => p.instruction === "Press aggressively" || p.additionalInstructions?.includes("Press aggressively"));
  const roleName = assigned?.name ?? role;
  if ((player.condition ?? 100) < 60 || (player.injuryWeeksRemaining ?? 0) > 0) {
    return { focus: "Rest" as Focus, reason: "Recovery takes priority while fitness is low or injury is active.", attributes: [] as string[], priority: null as PlayerAttributeKey | null };
  }
  const candidates = [...new Set([...priorities, styleFocus, ...(roleFocus ? [roleFocus] : []), ...(pressing ? ["Physical" as Focus] : [])])].filter(f => getPlayerTrainingOptions(player).includes(f));
  const scored = candidates.map(focus => {
    const keys = targets[focus];
    const weakness = keys.reduce((n,k) => n + Math.max(0, 80 - (attrs?.[k] ?? player.overall)),0) / Math.max(1,keys.length);
    return { focus, score: weakness + (priorities.includes(focus) ? (3 - priorities.indexOf(focus)) * 3 : 0) + (focus === styleFocus ? 5 : 0) + (focus === roleFocus ? 7 : 0) + (pressing && focus === "Physical" ? 4 : 0) + (player.position === "GK" && focus === "Goalkeeping" ? 40 : 0) };
  }).sort((a,b) => b.score - a.score);
  const focus = scored[0]?.focus ?? "Balanced";
  const keys = targets[focus].slice().sort((a,b) => (attrs?.[a] ?? player.overall) - (attrs?.[b] ?? player.overall)).slice(0, 3);
  const names = keys.map(k => k.replace(/([A-Z])/g, " $1").toLowerCase());
  return { focus, attributes: names, priority: keys[0] ?? null, reason: "For a " + roleName.toLowerCase() + " in our " + career.style.toLowerCase() + " system, work on " + names.join(", ") + ". This targets relatively weaker attributes relevant to the role and team approach." };
}
