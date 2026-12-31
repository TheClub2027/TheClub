/** Local support grows over seasons as success and facilities attract new fans.
 * Building seats alone does not create supporters. */
export function localSupportGrowth(input: {
  reputation: number; confidence: number; metTarget: boolean; capacity: number;
  localFollowers: number; fanZone: number; transport: number;
}) {
  const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
  const utilisation = clamp(input.localFollowers / Math.max(1, input.capacity), 0, 2);
  const momentum = (input.metTarget ? .025 : -.008) + (input.confidence - 55) / 1800;
  const reach = (input.reputation - 50) / 2400 + Math.min(5, input.fanZone) * .002 + Math.min(5, input.transport) * .001;
  // Spare capacity allows a successful club to grow its match-going base faster.
  const expansion = input.metTarget ? Math.max(0, 1 - utilisation) * .045 : 0;
  return clamp(momentum + reach + expansion, -.035, .12);
}
