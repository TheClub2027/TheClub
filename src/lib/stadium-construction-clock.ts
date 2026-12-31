import type { Stadium } from "./game";
import { constructionPaymentDue, getConstructionFinance } from "./stadium-finance";

type Project = NonNullable<Stadium["project"]>;
const DAY = 86_400_000;
const dayNumber = (date: string) => Math.floor(Date.parse(date + "T12:00:00Z") / DAY);
const dateAt = (day: number) => new Date(day * DAY + DAY / 2).toISOString().slice(0, 10);

/** Advance an owned project on calendar days. Unfunded days never count as work. */
export function advanceConstructionClock(project: Project, fromDate: string, toDate: string, availableCash: number, cashAccrued: (date: string) => number = () => 0) {
  const totalWeeks = Math.max(1, project.totalWeeks ?? Math.max(project.weeksLeft, Math.ceil(project.cost / 850000), 2));
  const totalDays = totalWeeks * 7;
  let completed = Math.min(totalDays, Math.max(0, project.progressDays ?? (totalWeeks - project.weeksLeft) * 7));
  const start = Math.max(dayNumber(fromDate), dayNumber(project.lastProgressDate ?? fromDate));
  const end = dayNumber(toDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || completed >= totalDays) return { paid: 0, payments: [] as { date: string; amount: number }[], completed: completed >= totalDays, completedDate: undefined as string | undefined };
  let paid = 0;
  let completedDate: string | undefined;
  const payments: { date: string; amount: number }[] = [];
  const finance = getConstructionFinance(project);
  project.totalWeeks = totalWeeks;
  for (let day = start + 1; day <= end && completed < totalDays; day++) {
    const nextProgress = completed + 1;
    const nextLeft = Math.ceil((totalDays - nextProgress) / 7);
    // Milestones use the exact fraction of the calendar programme.
    const progress = nextProgress / totalDays;
    const targetLeft = progress >= 1 ? 0 : progress >= .5 ? totalWeeks / 2 : totalWeeks;
    const due = constructionPaymentDue({ ...project, totalWeeks, finance: { ...finance, paid: finance.paid + paid } }, targetLeft);
    if (due > 0 && paid + due > availableCash + cashAccrued(dateAt(day))) {
      if (project.finance) project.finance.stalled = true;
      project.lastProgressDate = dateAt(day);
      continue;
    }
    if (due > 0) payments.push({ date: dateAt(day), amount: due });
    paid += due;
    completed = nextProgress;
    project.progressDays = completed;
    project.weeksLeft = nextLeft;
    project.lastProgressDate = dateAt(day);
    if (completed >= totalDays) completedDate = dateAt(day);
    if (project.finance) project.finance = { ...finance, paid: finance.paid + paid, stalled: false };
  }
  if (completed >= totalDays) project.lastProgressDate = dateAt(end);
  return { paid, payments, completed: completed >= totalDays, completedDate };
}
