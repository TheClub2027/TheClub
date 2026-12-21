/** Calendar-day estimate for UK distance digital-content cancellation. */
export function cancellationWindow(purchasedAt: string | null, now = new Date()) {
  const date = purchasedAt ? new Date(purchasedAt) : null;
  if (!date || !Number.isFinite(date.getTime()) || date.getTime() > now.getTime()) return null;
  const day = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const deadline = new Date(day(date) + 14 * 86400000);
  const daysRemaining = Math.max(0, Math.round((deadline.getTime() - day(now)) / 86400000));
  return { deadline: deadline.toISOString().slice(0, 10), daysRemaining, pastEstimate: day(now) > deadline.getTime() };
}
