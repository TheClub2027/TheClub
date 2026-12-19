export type ManagerEarningsLedger = { balance: number; lifetimeGross: number; remainder?: number; lastPaidThrough: string; entries: { from: string; through: string; clubId: string; amount: number }[] };

export function accrueManagerEarnings(ledger: ManagerEarningsLedger | undefined, from: string, through: string, contract: { clubId: string; weeklyWage: number } | null | undefined): ManagerEarningsLedger {
  const current = ledger ?? { balance: 0, lifetimeGross: 0, lastPaidThrough: from, entries: [] };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(through)) return current;
  const start = current.lastPaidThrough > from ? current.lastPaidThrough : from;
  if (through <= start) return current;
  const days = Math.round((Date.parse(through) - Date.parse(start)) / 86400000);
  const exact = contract && Number.isFinite(days) && days > 0 ? Math.max(0, contract.weeklyWage) * days / 7 + (current.remainder ?? 0) : (current.remainder ?? 0);
  const amount = contract ? Math.floor(exact + 1e-9) : 0;
  return { balance: current.balance + amount, lifetimeGross: current.lifetimeGross + amount, remainder: exact - amount, lastPaidThrough: through,
    entries: amount && contract ? [{ from: start, through, clubId: contract.clubId, amount }, ...current.entries] : current.entries };
}
