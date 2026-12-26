export type StakeholderSnapshot = { id: string; clubId: string; date: string; reason: string; board: number; supporters: number; squad: number; media: number; pressure: number };

/** Store observed state once per event, keeping a bounded history across appointments. */
export function recordStakeholderSnapshot(history: readonly StakeholderSnapshot[], snapshot: StakeholderSnapshot): StakeholderSnapshot[] {
  if (history.some(item => item.id === snapshot.id && item.clubId === snapshot.clubId)) return [...history];
  return [...history, snapshot].slice(-1000);
}

export function stakeholderTrend(history: readonly StakeholderSnapshot[], clubId: string, date: string) {
  const cutoff = new Date(Date.parse(date + "T12:00:00Z") - 7 * 86400000).toISOString().slice(0, 10);
  const entries = history.filter(item => item.clubId === clubId && item.date <= date);
  const previous = entries.filter(item => item.date <= cutoff).at(-1);
  const latest = entries.at(-1);
  return { entries: entries.slice(-12).reverse(), change: previous && latest ? {
    board: latest.board - previous.board, supporters: latest.supporters - previous.supporters,
    squad: latest.squad - previous.squad, media: latest.media - previous.media, pressure: latest.pressure - previous.pressure,
  } : null };
}
