/** Relative local purchasing power for the game's ticket-demand model. */
export function localTicketAffordability(country: string) {
  const lower = new Set(["India", "Nigeria", "Ghana", "Kenya", "Uganda", "Tanzania", "Zambia", "Zimbabwe", "Bangladesh", "Pakistan", "Nepal", "Vietnam", "Indonesia"]);
  const middle = new Set(["Morocco", "Egypt", "Tunisia", "Algeria", "Cameroon", "Senegal", "Thailand", "Malaysia", "Brazil", "Argentina", "Colombia", "Peru", "Ecuador", "Paraguay", "Mexico", "South Africa"]);
  const key = country.trim().toLowerCase();
  const contains = (values: Set<string>) => [...values].some(value => value.toLowerCase() === key);
  return contains(lower) ? 0.55 : contains(middle) ? 0.75 : 1;
}

export function affordableTicketDemand(price: number, reference: number, purchasingPower: number, sensitivity: number) {
  const effectiveReference = Math.max(1, reference * Math.max(0.35, Math.min(1, purchasingPower)));
  const ratio = Math.max(0, price) / effectiveReference;
  return Math.max(0.45, Math.min(1.18, 1 - (ratio - 1) * Math.max(0, Math.min(100, sensitivity)) / 100 * 0.85));
}
