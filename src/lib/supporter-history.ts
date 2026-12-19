export type SupporterSnapshot = {
  date: string;
  season: number;
  manager: number;
  ownership: number;
  confidence: number;
  followers: number;
  loyalty: number;
  attendance: number;
  seasonEnd?: boolean;
  monthlyArchive?: boolean;
};

export type SupporterTrendPeriod = "Weekly" | "Monthly" | "Seasonal";

function weekKey(date: string) {
  return Math.floor((Math.floor(Date.parse(`${date}T12:00:00Z`) / 86400000) + 3) / 7);
}

/** Keep three years of weekly observations, monthly archives and permanent season ends. */
export function appendSupporterSnapshot(history: readonly SupporterSnapshot[], snapshot: SupporterSnapshot): SupporterSnapshot[] {
  const result = [...history];
  const index = result.findIndex(item => item.season === snapshot.season && (snapshot.seasonEnd
    ? item.seasonEnd : !item.seasonEnd && !item.monthlyArchive && weekKey(item.date) === weekKey(snapshot.date)));
  if (index >= 0) result[index] = snapshot;
  else result.push(snapshot);
  const weekly = result.filter(item => !item.seasonEnd && !item.monthlyArchive).sort((a, b) => a.date.localeCompare(b.date));
  const expired = new Set(weekly.slice(0, Math.max(0, weekly.length - 156)));
  const months = new Map<string, SupporterSnapshot>();
  for (const item of [...result].sort((a, b) => a.date.localeCompare(b.date))) {
    if (item.monthlyArchive || expired.has(item)) months.set(item.date.slice(0, 7), { ...item, monthlyArchive: true });
  }
  return [...result.filter(item => !expired.has(item) && !item.monthlyArchive), ...months.values()];
}

export function supporterTrend(history: readonly SupporterSnapshot[], period: SupporterTrendPeriod): SupporterSnapshot[] {
  const grouped = new Map<string, SupporterSnapshot>();
  const ordered = [...history].sort((a, b) => a.date.localeCompare(b.date) || Number(Boolean(a.seasonEnd)) - Number(Boolean(b.seasonEnd)));
  for (const item of ordered) {
    if (period === "Weekly" && item.monthlyArchive) continue;
    const key = period === "Seasonal" ? String(item.season) : period === "Monthly" ? item.date.slice(0, 7) : String(weekKey(item.date));
    grouped.set(key, item);
  }
  return [...grouped.values()];
}
