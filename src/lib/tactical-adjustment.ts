import type { Career, TacticalPhasePlan } from "./game";

type Setting = "pressingIntensity" | "defensiveLine" | "passingTempo" | "attackingWidth" | "defensiveCompactness";
const defaults: Record<Setting, number> = { pressingIntensity: 55, defensiveLine: 50, passingTempo: 50, attackingWidth: 50, defensiveCompactness: 55 };

/** Small changes take little relearning. Continuous slider events accumulate by
 * distance travelled, so dragging ten points costs the same as ten one-point edits. */
export function adjustTacticalSetting(career: Career, field: Setting, value: number): Career {
  if (!Number.isFinite(value)) return career;
  const next = Math.max(0, Math.min(100, Math.round(value)));
  const previous = career[field] ?? defaults[field];
  if (next === previous) return career;
  const cost = Math.abs(next - previous) * .04;
  return { ...career, [field]: next, tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - cost), activeTacticalSystemId: null };
}

export function adjustTacticalPhase(career: Career, current: TacticalPhasePlan, key: keyof TacticalPhasePlan, value: TacticalPhasePlan[keyof TacticalPhasePlan]): Career {
  if (current[key] === value) return career;
  return { ...career, tacticalPhasePlan: { ...current, [key]: value },
    tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - 1), activeTacticalSystemId: null };
}
