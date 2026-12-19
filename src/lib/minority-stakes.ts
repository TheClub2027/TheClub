export function minorityStakePrice(marketValue: number, percent: number) {
  return Math.ceil(marketValue * percent / 100 * 1.06 / 1000) * 1000;
}

export function validMinorityPercent(percent: number) {
  return Number.isInteger(percent) && percent >= 5 && percent <= 49;
}

export function minorityDividend(operatingSurplus: number, percent: number, cash: number) {
  return Math.max(0, Math.floor(Math.min(Math.max(0, operatingSurplus) * .2, Math.max(0, cash) * .05) * percent / 100));
}
