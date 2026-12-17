/** Weekly learning reflects attendance and coaching, with diminishing returns near mastery. */
export function tacticalLearningGain(current: number, tacticalAttendees: number, eligiblePlayers: number, coaching: number, recoveryWeek: boolean) {
  if (eligiblePlayers <= 0 || tacticalAttendees <= 0) return 0;
  const attendance = Math.max(0, Math.min(1, tacticalAttendees / eligiblePlayers));
  const coach = Math.max(0.65, Math.min(1.35, 1 + (coaching - 55) / 125));
  const mastery = Math.max(0.2, Math.min(1, (110 - current) / 55));
  return Math.min(Math.max(0, 100 - current), attendance * coach * mastery * (recoveryWeek ? 0.65 : 1.4));
}
