export type OppositionEvidenceMatch = {
  home: boolean;
  style?: string;
  formation?: string;
  possession?: number;
  shots?: number;
  shotsOnTarget?: number;
  expectedGoals?: number;
  expectedGoalsAgainst?: number;
};

export function summarizeOppositionEvidence(matches: readonly OppositionEvidenceMatch[]) {
  const stats = matches.filter(match => match.possession !== undefined);
  const mean = (select: (match: OppositionEvidenceMatch) => number | undefined, pool = stats) => {
    const values = pool.map(select).filter((value): value is number => value !== undefined && Number.isFinite(value));
    return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 100) / 100 : null;
  };
  const setups = matches.filter(match => match.style && match.formation);
  const counts = new Map<string, number>();
  for (const match of setups) {
    const key = match.style + "|" + match.formation;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const repeated = Math.max(0, ...counts.values());
  const consistency = setups.length ? repeated / setups.length : 0;
  const split = (home: boolean) => {
    const pool = stats.filter(match => match.home === home);
    return { matches: pool.length, possession: mean(m => m.possession, pool), shots: mean(m => m.shots, pool),
      xG: mean(m => m.expectedGoals, pool), xGA: mean(m => m.expectedGoalsAgainst, pool) };
  };
  const xG = mean(m => m.expectedGoals), xGA = mean(m => m.expectedGoalsAgainst);
  const caveats: string[] = [];
  if (stats.length < 3) caveats.push("Limited match statistics");
  if (setups.length < 3) caveats.push("Limited tactical footage");
  if (setups.length >= 2 && consistency < .6) caveats.push("Frequent tactical changes");
  return { matches: matches.length, statsMatches: stats.length, tacticalMatches: setups.length,
    consistency: Math.round(consistency * 100), xG, xGA, home: split(true), away: split(false), caveats };
}
export type OppositionEvidence = ReturnType<typeof summarizeOppositionEvidence>;
