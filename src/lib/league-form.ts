import type { Career } from "./game";

/** Current league results only, ordered by the date actually played. */
export function getLeagueForm(c: Career, leagueId: string) {
  const form = new Map<string, string[]>();
  const fixtures = c.fixtures.filter(f => f.leagueId === leagueId && f.played &&
    (!f.competition || f.competition === "league") && f.homeGoals != null && f.awayGoals != null)
    .slice().sort((a,b) => a.date.localeCompare(b.date) || a.round - b.round || a.id.localeCompare(b.id));
  for (const f of fixtures) {
    const difference = f.homeGoals! - f.awayGoals!;
    for (const [id, diff] of [[f.homeClubId, difference], [f.awayClubId, -difference]] as const) {
      const results = form.get(id) ?? [];
      results.push(diff > 0 ? "W" : diff < 0 ? "L" : "D");
      form.set(id, results.slice(-5));
    }
  }
  return form;
}
