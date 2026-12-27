
import type { Career } from "./game";
/** Scheduled cash is dated. Contingent amounts are exposure only until triggered. */
export function transferCashSchedule(career: Pick<Career, "transferInstallments" | "transferContingencies" | "players">, clubId: string, today: string) {
  const limit = new Date(Date.parse(today + "T12:00:00Z") + 365 * 86400000).toISOString().slice(0,10);
  const rows: { date: string; player: string; amount: number; kind: string }[] = [];
  for (const p of career.transferInstallments ?? []) {
    const direction = p.buyerClubId === clubId ? -1 : p.sellerClubId === clubId ? 1 : 0;
    if (!direction) continue;
    let date = p.nextDueDate, remaining = p.installmentsRemaining;
    while (remaining > 0 && date <= limit) {
      const amount = remaining === 1 ? p.finalInstallmentAmount : p.installmentAmount;
      if (Number.isFinite(amount) && amount > 0) rows.push({ date, player: p.playerName, amount: amount * direction, kind: date < today ? "Overdue instalment" : "Instalment" });
      remaining--;
      const time = Date.parse(date + "T12:00:00Z");
      if (!Number.isFinite(time)) break;
      date = new Date(time + 30 * 86400000).toISOString().slice(0,10);
    }
  }
  const exposure = (career.transferContingencies ?? []).filter(p => p.buyerClubId === clubId && !p.milestonePaid && p.milestoneFee > 0)
    .map(p => ({ player: career.players.find(player => player.id === p.playerId)?.name ?? p.playerId, amount: p.milestoneFee, appearances: p.milestoneAppearances }));
  return { rows: rows.sort((a,b) => a.date.localeCompare(b.date)), exposure,
    receivable: rows.reduce((n,r) => n + Math.max(0,r.amount),0),
    payable: rows.reduce((n,r) => n + Math.max(0,-r.amount),0) };
}
