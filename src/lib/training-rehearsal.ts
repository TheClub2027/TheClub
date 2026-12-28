import type { PitchPhase } from "./phase-tactics";
import type { TrainingDayPlan, TrainingFocus } from "./training-planner";
import type { TacticalPhasePlan } from "./game";

// Each instruction determines which sessions rehearse the current system.
// General shape work remains useful across all approaches.
const instructionWeights: Record<keyof TacticalPhasePlan, Record<string, Partial<Record<TrainingFocus, number>>>> = {
  onBall: {
    "Patient build-up": { Possession: 1, "Tactical shape": 1, "Attacking patterns": .5 },
    "Quick combinations": { Possession: .8, "Attacking patterns": 1, "Tactical shape": .7 },
    "Direct play": { "Attacking patterns": 1, Transition: .7, "Tactical shape": .7 },
    "Play through the press": { Possession: 1, "Tactical shape": 1, Transition: .5 },
    "Overload the flanks": { "Attacking patterns": 1, "Tactical shape": .9, Possession: .5 },
    "Switch play early": { "Attacking patterns": 1, Possession: .8, "Tactical shape": .7 },
  },
  transition: {
    "Counter-press": { Transition: 1, "Defensive shape": .9, Conditioning: .3 },
    "Counter-attack": { Transition: 1, "Attacking patterns": .8, "Tactical shape": .5 },
    Regroup: { "Defensive shape": 1, Transition: .8, "Tactical shape": .6 },
    "Hold shape": { "Tactical shape": 1, "Defensive shape": .8, Transition: .5 },
    "Release quickly": { Transition: 1, "Attacking patterns": .8, Possession: .4 },
    "Secure possession": { Possession: 1, Transition: .8, "Tactical shape": .6 },
  },
  offBall: {
    "High press": { "Defensive shape": 1, Transition: .8, Conditioning: .3, "Tactical shape": .8 },
    "Mid block": { "Defensive shape": 1, "Tactical shape": 1, Transition: .4 },
    "Low block": { "Defensive shape": 1, "Tactical shape": .9, Transition: .3 },
    "Press on goal kicks": { "Defensive shape": 1, "Tactical shape": .9, Transition: .6 },
    "Force play wide": { "Defensive shape": 1, "Tactical shape": 1, Transition: .4 },
    "Protect the centre": { "Defensive shape": 1, "Tactical shape": 1, Transition: .3 },
  },
};

const phaseInstructions: Record<PitchPhase, keyof TacticalPhasePlan> = {
  "In possession": "onBall", "In transition": "transition", "Out of possession": "offBall",
};

/** Suggest drills for the instruction currently selected in each phase. */
export function getPhaseTrainingFocus(plan: TacticalPhasePlan, phase: PitchPhase) {
  const key = phaseInstructions[phase];
  return Object.entries(instructionWeights[key][plan[key]] ?? {})
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([focus]) => focus as TrainingFocus);
}

/** Weekly sessions are resolved together by the training simulation. */
export function rehearsalExposure(days: readonly TrainingDayPlan[], style: string, plan?: TacticalPhasePlan) {
  const phaseWeights: Record<PitchPhase, Partial<Record<TrainingFocus, number>>> = {
    "In possession": { "Tactical shape": 1, Possession: 1, "Attacking patterns": .8, Transition: .3 },
    "In transition": { "Tactical shape": .8, Transition: 1, "Defensive shape": .4, "Attacking patterns": .4 },
    "Out of possession": { "Tactical shape": 1, "Defensive shape": 1, Transition: .6, Conditioning: .15 }
  };
  const styleWeights: Record<string, Partial<Record<TrainingFocus, number>>> = {
    Possession: { Possession: 1, "Tactical shape": 1, "Attacking patterns": .5 },
    "High press": { "Defensive shape": 1, "Tactical shape": 1, Transition: .8, Conditioning: .2 },
    "Counter attack": { Transition: 1, "Defensive shape": .7, "Attacking patterns": .6, "Tactical shape": 1 }
  };
  const phases: PitchPhase[] = ["In possession", "In transition", "Out of possession"];
  const result = { system: 0, activeSessions: 0, phases: { "In possession": 0, "In transition": 0, "Out of possession": 0 } };
  for (const day of days) {
    const load = day.load === "Light" ? .9 : day.load === "Intense" ? 1.05 : 1;
    for (const focus of [day.focus, day.afternoon]) {
      if (focus === "Matchday" || focus === "Recovery") continue;
      result.activeSessions += load;
      if (plan) {
        const weights = [instructionWeights.onBall[plan.onBall]?.[focus] ?? 0,
          instructionWeights.transition[plan.transition]?.[focus] ?? 0,
          instructionWeights.offBall[plan.offBall]?.[focus] ?? 0];
        result.system += weights.reduce((sum, weight) => sum + weight, 0) / 3 * load;
      } else result.system += (styleWeights[style]?.[focus] ?? 0) * load;
      for (const phase of phases) {
        const key = phaseInstructions[phase];
        const weight = plan ? instructionWeights[key][plan[key]]?.[focus] ?? 0 : phaseWeights[phase][focus] ?? 0;
        result.phases[phase] += weight * load;
      }
    }
  }
  return result;
}
