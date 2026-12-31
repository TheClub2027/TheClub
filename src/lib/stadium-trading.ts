/** Split stadium trading between matchdays and year-round operations. */
export type StadiumTradingLine = { key: string; matchday: number; yearRound: number; operatingCost: number; matchdayCost: number };

export function splitStadiumTrading(lines: readonly { key: string; amount: number; yearRoundShare: number }[], homeMatches: number) {
  const matches = Math.max(0, Math.floor(homeMatches));
  const costShares: Record<string, number> = { "Car park": .22, Superstore: .57, Restaurants: .66, Hotel: .62,
    "Fan zone": .48, Museum: .38, "Transport hub": .42, "Stand businesses": .53, Advertising: .08, "Executive suites": .35 };
  const details: StadiumTradingLine[] = lines.map(({ key, amount, yearRoundShare }) => {
    const gross = Math.max(0, Math.round(amount));
    const share = Math.max(0, Math.min(1, yearRoundShare));
    const annual = Math.round(gross * matches * share);
    const matchday = Math.round(gross * (1 - share));
    return { key, matchday, yearRound: annual, operatingCost: Math.round(annual * (costShares[key] ?? .4)),
      matchdayCost: Math.round(matchday * (costShares[key] ?? .4)) };
  });
  return { details, matchday: details.reduce((n, line) => n + line.matchday, 0),
    yearRound: details.reduce((n, line) => n + line.yearRound, 0), operatingCost: details.reduce((n, line) => n + line.operatingCost, 0),
    matchdayCost: details.reduce((n, line) => n + line.matchdayCost, 0) };
}

/** Calendar accrual uses cumulative rounded amounts so daily and bulk advances agree. */
export function stadiumTradingAccrual(annual: number, from: string, to: string) {
  if (!Number.isFinite(annual) || annual <= 0 || to <= from) return 0;
  let cursor = Date.parse(from + "T00:00:00Z");
  const end = Date.parse(to + "T00:00:00Z");
  if (!Number.isFinite(cursor) || !Number.isFinite(end)) return 0;
  let total = 0;
  while (cursor < end) {
    const year = new Date(cursor).getUTCFullYear();
    const start = Date.UTC(year, 0, 1), next = Date.UTC(year + 1, 0, 1);
    const limit = Math.min(end, next);
    total += Math.round(annual * (limit - start) / (next - start)) - Math.round(annual * (cursor - start) / (next - start));
    cursor = limit;
  }
  return total;
}

/** Dated monthly ledger entries preserve the same totals as calendar accrual. */
export function stadiumTradingMonths(annual: number, from: string, to: string) {
  if (to <= from || !Number.isFinite(Date.parse(from)) || !Number.isFinite(Date.parse(to))) return [];
  const rows: { date: string; amount: number }[] = [];
  let cursor = from;
  while (cursor < to) {
    const date = new Date(cursor + "T00:00:00Z");
    const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1)).toISOString().slice(0, 10);
    const end = next < to ? next : to;
    const amount = stadiumTradingAccrual(annual, cursor, end);
    if (amount) rows.push({ date: new Date(Date.parse(end) - 86400000).toISOString().slice(0, 10), amount });
    cursor = end;
  }
  return rows;
}
