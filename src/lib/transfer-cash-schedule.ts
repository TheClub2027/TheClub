import type { Career, TransferInstallmentPlan } from "./game";
import type { TransferBonusTrigger } from "./transfer-performance-clauses";

const DAY = 86400000;
function validDate(date: string) {
  const time = Date.parse(date + "T12:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}
/** The same dated instalments are used for cash forecasts and settlement. */
export function transferInstallmentRows(plan: TransferInstallmentPlan, through: string) {
  if (!validDate(plan.nextDueDate) || !validDate(through) || !Number.isSafeInteger(plan.installmentsRemaining)) return [];
  const rows: { date: string; amount: number }[] = [];
  let time = Date.parse(plan.nextDueDate + "T12:00:00Z");
  const end = Date.parse(through + "T12:00:00Z");
  for (let remaining = plan.installmentsRemaining; remaining > 0 && time <= end && rows.length < 1200; remaining--, time += 30 * DAY) {
    const amount = remaining === 1 ? plan.finalInstallmentAmount : plan.installmentAmount;
    // Older saves can contain zero-value preliminary instalments with the
    // remainder due on the final date. Advance past them to reach that payment.
    if (!Number.isFinite(amount) || amount < 0) break;
    rows.push({ date: new Date(time).toISOString().slice(0, 10), amount });
  }
  return rows;
}

export function transferCashBetween(career: Pick<Career, "transferInstallments">, clubId: string, start: string, end: string, includeOverdue = false) {
  let receipts = 0, payments = 0;
  for (const plan of career.transferInstallments ?? []) {
    if (plan.buyerClubId !== clubId && plan.sellerClubId !== clubId) continue;
    for (const row of transferInstallmentRows(plan, end)) {
      if (!includeOverdue && row.date < start) continue;
      if (plan.buyerClubId === clubId) payments += row.amount;
      else receipts += row.amount;
    }
  }
  return { receipts, payments };
}

/** Scheduled cash is dated. Contingent amounts are exposure only until triggered. */
export function transferCashSchedule(career: Pick<Career, "transferInstallments" | "transferContingencies" | "players">, clubId: string, today: string) {
  const limit = validDate(today) ? new Date(Date.parse(today + "T12:00:00Z") + 365 * DAY).toISOString().slice(0, 10) : today;
  const rows: { date: string; player: string; amount: number; kind: string }[] = [];
  for (const plan of career.transferInstallments ?? []) {
    const direction = plan.buyerClubId === clubId ? -1 : plan.sellerClubId === clubId ? 1 : 0;
    if (!direction) continue;
    for (const row of transferInstallmentRows(plan, limit)) {
      if (row.amount === 0) continue;
      rows.push({ date: row.date, player: plan.playerName, amount: row.amount * direction, kind: row.date < today ? "Overdue instalment" : "Instalment" });
    }
  }
  const exposure = (career.transferContingencies ?? []).filter(p => p.buyerClubId === clubId && !p.milestonePaid && p.milestoneFee > 0)
    .map(p => ({ player: career.players.find(player => player.id === p.playerId)?.name ?? p.playerId, amount: p.milestoneFee, appearances: p.milestoneAppearances }));
  const performanceExposure: { player: string; amount: number; trigger: TransferBonusTrigger; threshold?: number }[] = [];
  const contingentReceipts: { player: string; amount: number; trigger: string; threshold?: number }[] = [];
  for (const p of career.transferContingencies ?? []) {
    if (p.sellerClubId === clubId) {
      const player = career.players.find(player => player.id === p.playerId)?.name ?? p.playerId;
      if (!p.milestonePaid && p.milestoneFee > 0) contingentReceipts.push({ player, amount: p.milestoneFee, trigger: "Appearances", threshold: p.milestoneAppearances });
      for (const [index, bonus] of (p.performanceBonuses ?? []).entries()) {
        if (!p.paidPerformanceBonuses?.includes(index)) contingentReceipts.push({ player, amount: bonus.amount, trigger: bonus.trigger, threshold: bonus.threshold });
      }
    }
    if (p.buyerClubId !== clubId) continue;
    for (const [index, bonus] of (p.performanceBonuses ?? []).entries()) {
      if (p.paidPerformanceBonuses?.includes(index)) continue;
      performanceExposure.push({ player: career.players.find(player => player.id === p.playerId)?.name ?? p.playerId,
        amount: bonus.amount, trigger: bonus.trigger, threshold: bonus.threshold });
    }
  }
  return { rows: rows.sort((a,b) => a.date.localeCompare(b.date)), exposure, performanceExposure, contingentReceipts,
    receivable: rows.reduce((n,r) => n + Math.max(0,r.amount),0),
    payable: rows.reduce((n,r) => n + Math.max(0,-r.amount),0) };
}
