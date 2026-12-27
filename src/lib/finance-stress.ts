/** Sensitivity tests on an annual forecast. Fixed commitments remain unchanged. */
export function financeStressScenarios(forecast: {
  closingBalance: number; income: number; expenditure: number;
  incomeBreakdown: { tickets: number; programmes: number; catering: number; merchandise: number; broadcast: number; sponsors: number };
  expenditureBreakdown: { playerWages: number; loanWages: number; staffWages: number; boardWages: number; managerCompensation: number };
}) {
  const i = forecast.incomeBreakdown, e = forecast.expenditureBreakdown;
  const matchday = i.tickets + i.programmes + i.catering + i.merchandise;
  const payroll = e.playerWages + e.loanWages + e.staffWages + e.boardWages + e.managerCompensation;
  return [
    { name: "Downside", attendance: -.15, central: -.05, payroll: .04 },
    { name: "Base", attendance: 0, central: 0, payroll: 0 },
    { name: "Upside", attendance: .10, central: .03, payroll: -.02 },
  ].map(s => {
    const incomeChange = Math.round(matchday * s.attendance + (i.broadcast + i.sponsors) * s.central);
    const costChange = Math.round(payroll * s.payroll);
    const closingBalance = forecast.closingBalance + incomeChange - costChange;
    return { ...s, incomeChange, costChange, closingBalance, fundingGap: Math.max(0, -closingBalance) };
  });
}
