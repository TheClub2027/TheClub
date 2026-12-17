export type FinanceReportEntry = {
  date: string;
  breakdown?: { category: "Income" | "Expenditure"; label: string; amount: number }[];
};

export type FinanceReportLine = { label: string; amount: number };
export type FinanceReportPeriod = {
  key: string;
  label: string;
  income: number;
  expenditure: number;
  net: number;
  statements: number;
  incomeLines: FinanceReportLine[];
  expenditureLines: FinanceReportLine[];
  financingOutflow: number;
  financingLines: FinanceReportLine[];
  cashMovement: number;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isoParts(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { year, month, day } : null;
}

function dayMonthParts(date: string) {
  const match = /^(\d{1,2})\s+([A-Za-z]{3,})\.?\s*(\d{4})?$/.exec(date.trim());
  if (!match) return null;
  const month = MONTHS.findIndex((name) => name.toLowerCase() === match[2].slice(0, 3).toLowerCase()) + 1;
  const day = Number(match[1]);
  if (!month || day < 1 || day > 31) return null;
  return { day, month, year: match[3] ? Number(match[3]) : undefined };
}

function periodKey(year: number, month: number) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

function monthLabel(year: number, month: number) {
  return `${MONTHS[month - 1]} ${year}`;
}

/**
 * Builds a cash-basis monthly P&L from the saved, itemised operating
 * statements. Legacy display dates omit the year, so older dates are resolved
 * backwards from the career date while preserving the ledger's newest-first
 * order. Non-itemised financing and transfer movements are intentionally not
 * presented as operating income or costs.
 */
export function buildMonthlyProfitAndLoss(entries: readonly FinanceReportEntry[], currentDate: string, monthCount = 12): FinanceReportPeriod[] {
  const current = isoParts(currentDate);
  if (!current || monthCount < 1) return [];
  let cursor = { ...current };
  const monthly = new Map<string, { income: Map<string, number>; expenditure: Map<string, number>; financing: Map<string, number>; statements: number }>();

  for (const entry of entries) {
    const iso = isoParts(entry.date);
    const labelledDate = iso ? null : dayMonthParts(entry.date);
    let date = iso;
    if (!date && labelledDate) {
      let year = labelledDate.year ?? cursor.year;
      if (labelledDate.year === undefined) {
        const sameYearCandidateIsLater = labelledDate.month > cursor.month
          || (labelledDate.month === cursor.month && labelledDate.day > cursor.day);
        const candidateAfterCursor = year > cursor.year || (year === cursor.year && sameYearCandidateIsLater);
        if (candidateAfterCursor) year -= 1;
      }
      date = { year, month: labelledDate.month, day: labelledDate.day };
      cursor = date;
    } else if (date) {
      cursor = date;
    }
    // Labels such as Today and Board meeting inherit the nearest dated ledger
    // entry, which keeps them within the chronological sequence of the ledger.
    date ??= cursor;
    if (!entry.breakdown?.length) continue;
    const key = periodKey(date.year, date.month);
    const bucket = monthly.get(key) ?? { income: new Map<string, number>(), expenditure: new Map<string, number>(), financing: new Map<string, number>(), statements: 0 };
    bucket.statements += 1;
    for (const line of entry.breakdown) {
      if (!Number.isFinite(line.amount) || line.amount <= 0 || !line.label.trim()) continue;
      // Principal repayments reduce cash and debt, but are not operating costs.
      const target = line.category === "Expenditure" && line.label === "Debt repayment"
        ? bucket.financing : line.category === "Income" ? bucket.income : bucket.expenditure;
      target.set(line.label, (target.get(line.label) ?? 0) + Math.round(line.amount));
    }
    monthly.set(key, bucket);
  }

  const latestMonth = current.year * 12 + current.month - 1;
  const earliestMonth = latestMonth - monthCount + 1;
  return [...monthly.entries()]
    .filter(([key]) => {
      const [year, month] = key.split("-").map(Number);
      const absoluteMonth = year * 12 + month - 1;
      return absoluteMonth >= earliestMonth && absoluteMonth <= latestMonth;
    })
    .map(([key, bucket]) => {
      const [year, month] = key.split("-").map(Number);
      const incomeLines = [...bucket.income].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount || a.label.localeCompare(b.label));
      const expenditureLines = [...bucket.expenditure].map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount || a.label.localeCompare(b.label));
      const income = incomeLines.reduce((sum, line) => sum + line.amount, 0);
      const expenditure = expenditureLines.reduce((sum, line) => sum + line.amount, 0);
      const financingLines = [...bucket.financing].map(([label, amount]) => ({ label, amount }));
      const financingOutflow = financingLines.reduce((sum, line) => sum + line.amount, 0);
      return { key, label: monthLabel(year, month), income, expenditure, net: income - expenditure, statements: bucket.statements, incomeLines, expenditureLines, financingLines, financingOutflow, cashMovement: income - expenditure - financingOutflow };
    })
    .sort((a, b) => b.key.localeCompare(a.key));
}
