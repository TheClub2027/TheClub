export type OppositionInstruction = {
  markerId?: string;
  press: boolean;
  forceFoot: "Either" | "Left" | "Right";
};

export type OppositionInstructions = Record<string, OppositionInstruction>;
export type OppositionInstructionsByClub = Record<string, OppositionInstructions>;

export function normalizeOppositionInstructions(value: unknown): OppositionInstructionsByClub {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).flatMap(([clubId, entries]) => {
    if (!entries || typeof entries !== "object" || Array.isArray(entries)) return [];
    const instructions = Object.fromEntries(Object.entries(entries).flatMap(([playerId, raw]) => {
      if (!raw || typeof raw !== "object") return [];
      const item = raw as Partial<OppositionInstruction>;
      const markerId = typeof item.markerId === "string" && item.markerId ? item.markerId : undefined;
      const press = item.press === true;
      const forceFoot: OppositionInstruction["forceFoot"] = item.forceFoot === "Left" || item.forceFoot === "Right" ? item.forceFoot : "Either";
      return markerId || press || forceFoot !== "Either" ? [[playerId, { markerId, press, forceFoot }]] : [];
    }));
    return Object.keys(instructions).length ? [[clubId, instructions]] : [];
  }));
}

/** Adjust a defender's shape towards their assigned opponent, while retaining cover. */
export function getManMarkingPoint(
  base: { x: number; y: number }, target: { x: number; y: number }, attackingDirection: number,
  forceFoot: OppositionInstruction["forceFoot"] = "Either",
) {
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
  return {
    x: clamp(base.x * 0.28 + (target.x + attackingDirection * 2) * 0.72, 2, 98),
    y: clamp(base.y * 0.28 + target.y * 0.72 + (forceFoot === "Left" ? -attackingDirection * 1.2 : forceFoot === "Right" ? attackingDirection * 1.2 : 0), 2, 62),
  };
}

/** Targeted pressure is most effective when the chosen defender can reach the action. */
export function getOppositionInstructionPressure(
  instruction: OppositionInstruction | undefined, markerDistance: number, preferredFoot?: string,
) {
  if (!instruction) return 1;
  const proximity = Math.max(0, Math.min(1, 1 - markerDistance / 25));
  const press = instruction.press ? 1 + 0.3 * proximity : 1;
  const foot = instruction.forceFoot !== "Either" && preferredFoot && preferredFoot !== "Both"
    ? instruction.forceFoot !== preferredFoot ? 1.12 : 0.94 : 1;
  return press * (1 + (foot - 1) * proximity);
}
