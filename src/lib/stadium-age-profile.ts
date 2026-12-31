/** Visible maintenance and construction characteristics, stable for each ground. */
export function stadiumAgeProfile(id: string, openedYear = 1980, reputation = 50) {
  let seed = 2166136261;
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  const age = Math.max(0, 2026 - openedYear);
  const modern = age < 25 && reputation >= 65;
  const wear = modern ? 0 : Math.min(3, Math.max(0, Math.floor((age + seed % 12 - Math.max(0, reputation - 45) * .55) / 19)));
  return { modern, wear, seed };
}
