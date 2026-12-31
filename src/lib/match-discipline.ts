/** Resolve the sanction for a foul. A booked player can receive a second
 * caution or a straight red; the two dismissals retain their distinct causes. */
export function getFoulSanction(input: {
  roll: number; booked: boolean; tackling: number; composure: number; minute: number;
}) {
  const bound = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  const risk = bound(1 + (55 - bound(input.tackling, 0, 100)) * .006
    + (55 - bound(input.composure, 0, 100)) * .004 + Math.max(0, bound(input.minute, 0, 100) - 75) * .002, .55, 1.65);
  const straightRed = .005 * risk;
  const caution = (input.booked ? .08 : .15) * risk;
  const roll = bound(input.roll, 0, 1);
  if (roll < straightRed) return { type: "red-card" as const, dismissalType: "straight-red" as const };
  if (roll < straightRed + caution) return input.booked
    ? { type: "red-card" as const, dismissalType: "second-yellow" as const }
    : { type: "yellow-card" as const };
  return null;
}
