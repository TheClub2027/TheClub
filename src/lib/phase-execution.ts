import { PHASES, phaseRole } from "./phase-tactics";
import type { Career, Player, DetailedPosition } from "./game";

export function phaseExecutionImpact(career: Career, players: readonly Player[], positionFit?: (player: Player, position: DetailedPosition) => number): number {
  if (!players.length) return 0;
  let total = 0;
  for (const player of players) {
    let playerImpact = 0;
    for (const phase of PHASES) {
      const plan = career.phasePlayerPlans?.[phase + "|" + player.id];
      if (!plan) continue;
      const role = phaseRole(plan.role);
      const a = player.attributes;
      const technical = a ? (a.passing + a.vision) / 2 : player.overall;
      const defending = a ? (a.defending + a.tackling) / 2 : player.overall;
      const attacking = a ? (a.pace + a.dribbling + a.finishing) / 3 : player.overall;
      const goalkeeping = a ? ((a.shotStopping ?? a.reactions) + (a.handling ?? a.reactions) + a.positioning) / 3 : player.overall;
      const specialist = a ? plan.role === "SCB" ? (a.reactions + a.positioning + a.pace + a.defending) / 4
        : plan.role === "CCB" ? (a.positioning * 2 + a.reactions + a.tackling) / 4
        : plan.role === "BCB" ? (a.passing * 2 + a.vision + a.composure + a.defending) / 5
        : plan.role === "LWB" || plan.role === "RWB" ? (a.crossing + a.physical + a.pace + a.defending) / 4
        : plan.role === "LIF" || plan.role === "RIF" ? (a.finishing + a.dribbling + a.positioning) / 3
        : plan.role === "F9" ? (a.passing + a.vision + a.composure) / 3 : null : null;
      const keeper = role.position === "GK" || role.position === "SGK";
      const weights = role.attack + role.defence + role.passing;
      const baseSkill = keeper ? (role.position === "SGK" ? (goalkeeping * 2 + technical) / 3 : goalkeeping) : (attacking * role.attack + defending * role.defence + technical * role.passing) / weights;
      const skill = specialist === null ? baseSkill : baseSkill * 0.35 + specialist * 0.65;
      const fit = positionFit?.(player, role.position) ?? player.detailedPositionProficiency?.[role.position] ?? (player.position === "GK" ? (role.position === "GK" || role.position === "SGK" ? 90 : 18) : player.overall > 0 ? 55 : 50);
      const instructions = [plan.instruction, ...(plan.additionalInstructions ?? [])].filter(i => i !== "Balanced");
      const instructionEffects = instructions.reduce((sum, instruction) => {
      const instructionSkill = instruction === "Press aggressively" || instruction === "Track back" ? defending
        : instruction === "Take more risks" || instruction === "Keep it simple" ? technical
        : instruction === "Get forward" || instruction === "Run in behind" ? attacking : (skill + fit) / 2;
      return sum + (instructionSkill - 60) * 0.009;
      }, 0);
      const phaseWeight = phase === "In transition" ? 0.25 : phase === "In possession" ? 0.4 : 0.35;
      playerImpact += phaseWeight * ((skill - 60) * 0.018 + (fit - 55) * 0.012
        + (plan.familiarity - 55) * 0.018 + instructionEffects);
    }
    total += Math.max(-1.5, Math.min(1.5, playerImpact));
  }
  return total / players.length;
}
