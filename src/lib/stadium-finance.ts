import type { Stadium } from "./game";

type Project = NonNullable<Stadium["project"]>;
export type ConstructionFinance = { paid: number; total: number; stalled?: boolean };
export function constructionPaymentSchedule(cost: number) {
  const total = Math.max(0, Math.round(cost));
  const deposit = Math.round(total * .3), structure = Math.round(total * .4);
  return [{ label: "Commissioning", amount: deposit }, { label: "Structure", amount: structure },
    { label: "Handover", amount: total - deposit - structure }];
}

/** Cash required to start a project and the amount committed to later milestones. */
export function getConstructionFunding(cost: number, balance: number, reserve = 0) {
  const schedule = constructionPaymentSchedule(cost);
  const deposit = schedule[0].amount;
  const available = Math.max(0, balance - reserve);
  return { schedule, deposit, remaining: Math.max(0, Math.round(cost) - deposit), available,
    shortfall: Math.max(0, deposit + reserve - balance), canCommission: balance - deposit >= reserve };
}
/** Calendar forecast assuming each remaining workday is funded. Fixture dates do not affect milestones. */
export function forecastConstructionPayments(project: Project, _fixtureDates: string[], today: string) {
  const finance = getConstructionFinance(project);
  const totalWeeks = Math.max(1, project.totalWeeks ?? Math.max(project.weeksLeft, Math.ceil(project.cost / 850000), 2));
  const totalDays = totalWeeks * 7;
  const progress = Math.min(totalDays, Math.max(0, project.progressDays ?? (totalWeeks - project.weeksLeft) * 7));
  const results: { date: string; amount: number }[] = [];
  let paid = finance.paid;
  const base = Date.parse(today + "T12:00:00Z");
  if (!Number.isFinite(base)) return results;
  for (let day = Math.floor(progress) + 1; day <= totalDays; day++) {
    const left = day >= totalDays ? 0 : day >= totalDays / 2 ? totalWeeks / 2 : totalWeeks;
    const due = constructionPaymentDue({ ...project, totalWeeks, finance: { ...finance, paid } }, left);
    if (!due) continue;
    results.push({ date: new Date(base + (day - progress) * 86400000).toISOString().slice(0, 10), amount: due });
    paid += due;
  }
  return results;
}

/** Older projects were paid in full when commissioned. */
export function getConstructionFinance(project: Project): ConstructionFinance {
  return project.finance ?? { paid: project.cost, total: project.cost };
}
export function constructionPaymentDue(project: Project, nextWeeksLeft: number) {
  const finance = getConstructionFinance(project);
  const duration = Math.max(1, project.totalWeeks ?? project.weeksLeft);
  const progress = (duration - Math.max(0, nextWeeksLeft)) / duration;
  const [deposit, structure, handover] = constructionPaymentSchedule(finance.total);
  const target = progress >= 1 ? deposit.amount + structure.amount + handover.amount
    : progress >= .5 ? deposit.amount + structure.amount : deposit.amount;
  return Math.max(0, target - finance.paid);
}
