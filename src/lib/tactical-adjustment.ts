import type { Career, TacticalPhasePlan } from "./game";
import { getManagedFormationSlots, getMatchFormationPoints, tacticalPhasePlanForStyle } from "./game";
import { PHASES } from "./phase-tactics";

type Setting = "pressingIntensity" | "defensiveLine" | "passingTempo" | "attackingWidth" | "defensiveCompactness";
const defaults: Record<Setting, number> = { pressingIntensity: 55, defensiveLine: 50, passingTempo: 50, attackingWidth: 50, defensiveCompactness: 55 };

// Keep manually positioned players relative to their tactical shape when team
// instructions change. The same geometry is used by the match engine.
function moveCustomShape(before: Career, after: Career): Career {
  if (!Object.keys(before.playerPositions ?? {}).length) return after;
  const byId = new Map(before.players.filter(p => p.clubId === before.clubId).map(p => [p.id, p]));
  const players = before.lineup.flatMap(id => byId.get(id) ? [byId.get(id)!] : []);
  const slots = getManagedFormationSlots(before, players);
  const positions = { ...before.playerPositions };
  const shape = (c: Career, phase: typeof PHASES[number]) => getMatchFormationPoints(c.formation, true, {
    phase, style: c.style, tacticalPhasePlan: c.tacticalPhasePlan ?? tacticalPhasePlanForStyle(c.style),
    pressingIntensity: c.pressingIntensity, defensiveLine: c.defensiveLine,
    attackingWidth: c.attackingWidth, defensiveCompactness: c.defensiveCompactness, tacticalFamiliarity: c.tacticalFamiliarity
  });
  for (const phase of PHASES) {
    const oldPoints = shape(before, phase), newPoints = shape(after, phase);
    for (const player of players) {
      const key = phase + "|" + player.id, point = positions[key], index = slots.get(player.id);
      if (!point || index === undefined || !oldPoints[index] || !newPoints[index]) continue;
      const old = oldPoints[index], next = newPoints[index];
      positions[key] = { x: Math.max(16, Math.min(424, point.x + (next.y - old.y) / 60 * 408)),
        y: Math.max(16, Math.min(664, point.y - (next.x - old.x) / 68 * 648)) };
    }
  }
  return { ...after, playerPositions: positions };
}

/** Small changes take little relearning. Continuous slider events accumulate by
 * distance travelled, so dragging ten points costs the same as ten one-point edits. */
export function adjustTacticalSetting(career: Career, field: Setting, value: number): Career {
  if (!Number.isFinite(value)) return career;
  const next = Math.max(0, Math.min(100, Math.round(value)));
  const previous = career[field] ?? defaults[field];
  if (next === previous) return career;
  const cost = Math.abs(next - previous) * .04;
  return moveCustomShape(career, { ...career, [field]: next, tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - cost), activeTacticalSystemId: null });
}

export function adjustTacticalPhase(career: Career, current: TacticalPhasePlan, key: keyof TacticalPhasePlan, value: TacticalPhasePlan[keyof TacticalPhasePlan]): Career {
  if (current[key] === value) return career;
  // Selecting a team approach sets a coherent starting point. Sliders remain
  // editable afterwards for managers who want a hybrid approach.
  const defaultsForPhase: Partial<Record<TacticalPhasePlan[keyof TacticalPhasePlan], Partial<Record<Setting, number>>>> = {
    "Low block": { pressingIntensity: 35, defensiveLine: 30, defensiveCompactness: 78 },
    "High press": { pressingIntensity: 80, defensiveLine: 70, defensiveCompactness: 55 },
    "Mid block": { pressingIntensity: 55, defensiveLine: 50, defensiveCompactness: 62 },
    "Protect the centre": { pressingIntensity: 45, defensiveLine: 42, defensiveCompactness: 80 },
    "Force play wide": { pressingIntensity: 60, defensiveLine: 52, defensiveCompactness: 70 },
    "Press on goal kicks": { pressingIntensity: 67, defensiveLine: 60 },
    "Patient build-up": { passingTempo: 40, attackingWidth: 55 },
    "Direct play": { passingTempo: 70 },
    "Quick combinations": { passingTempo: 65 },
    "Play through the press": { passingTempo: 48, attackingWidth: 52 },
    "Overload the flanks": { attackingWidth: 78 },
    "Switch play early": { attackingWidth: 70, passingTempo: 60 },
    "Counter-press": { pressingIntensity: 75 },
    "Counter-attack": { passingTempo: 72 },
    "Release quickly": { passingTempo: 68 },
    "Regroup": { pressingIntensity: 45 },
    "Hold shape": { defensiveCompactness: 70 },
    "Secure possession": { passingTempo: 38 }
  };
  return moveCustomShape(career, { ...career, ...defaultsForPhase[value], tacticalPhasePlan: { ...current, [key]: value },
    tacticalFamiliarity: Math.max(0, (career.tacticalFamiliarity ?? 55) - 1), activeTacticalSystemId: null });
}
