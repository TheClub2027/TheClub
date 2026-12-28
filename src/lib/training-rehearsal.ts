import type { PitchPhase } from "./phase-tactics";
import type { TrainingDayPlan, TrainingFocus } from "./training-planner";

/** Weekly sessions are resolved together by the training simulation. */
export function rehearsalExposure(days: readonly TrainingDayPlan[], style: string) {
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
      result.system += (styleWeights[style]?.[focus] ?? 0) * load;
      for (const phase of phases) result.phases[phase] += (phaseWeights[phase][focus] ?? 0) * load;
    }
  }
  return result;
}
