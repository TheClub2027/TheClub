import type { TrainingEvidence } from "./analytics-centre";
import type { PlayerAttributeKey } from "./game";

export function summarizeTrainingEvidence(history: readonly TrainingEvidence[], clubId: string, date: string) {
  const eligible = history.filter(row => row.clubId === clubId && row.date <= date);
  const latestDate = eligible.reduce<string | null>((latest, row) => !latest || row.date > latest ? row.date : latest, null);
  if (!latestDate) return null;
  const rows = eligible.filter(row => row.date === latestDate);
  const players = new Map<string, TrainingEvidence>();
  for (const row of rows) players.set(row.playerId, row);
  const unique = [...players.values()];
  const changes = new Map<PlayerAttributeKey, number>();
  for (const row of unique) {
    for (const [key, value] of Object.entries(row.changes) as [PlayerAttributeKey, number][]) {
      if (value) changes.set(key, (changes.get(key) ?? 0) + value);
    }
  }
  const gains = [...changes].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    date: latestDate,
    players: unique.length,
    overallChange: unique.reduce((sum, row) => sum + row.endOverall - row.startOverall, 0),
    improvedPlayers: unique.filter(row => row.endOverall > row.startOverall).length,
    gains,
  };
}

/** Daily coaching reports must not present an older assessment as yesterday's. */
export function summarizeTrainingDay(history: readonly TrainingEvidence[], clubId: string, date: string) {
  return summarizeTrainingEvidence(history.filter(row => row.date === date), clubId, date);
}

export function trainingEvidenceSummary(report: ReturnType<typeof summarizeTrainingEvidence>) {
  if (!report) return "No development assessment has been recorded yet.";
  const points = report.overallChange;
  const attributes = report.gains.slice(0, 3).map(([key, value]) => key.replace(/([A-Z])/g, " $1").toLowerCase() + " +" + value).join(", ");
  return "Latest assessment (" + report.date + "): " + report.players + " players assessed, " +
    report.improvedPlayers + " improved, " + (points >= 0 ? "+" : "") + points + " combined overall points." +
    (attributes ? " Recorded attribute gains: " + attributes + "." : " No attribute gains recorded.");
}

export function yesterdayTrainingSummary(report: ReturnType<typeof summarizeTrainingEvidence>) {
  return report ? trainingEvidenceSummary(report) : "No development assessment was recorded for yesterday.";
}
