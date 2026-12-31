import type { Career } from "./game";
import { competitionDisplayName } from "./competition-names";

export type CupSearchTarget = { id: string; name: string; originalName: string; detail: string; scope: "domestic" | "continental"; continent?: string };

/** Cup names can repeat across countries, so include the jurisdiction in the key. */
export function careerCupSearchTargets(career: Pick<Career, "domesticCup" | "continentalCompetitions">): CupSearchTarget[] {
  const domestic = career.domesticCup;
  const targets: CupSearchTarget[] = domestic ? [{
    id: "domestic:" + domestic.country + ":" + domestic.name,
    name: competitionDisplayName(domestic.name), originalName: domestic.name, detail: domestic.country + " · National cup", scope: "domestic",
  }] : [];
  for (const cup of career.continentalCompetitions ?? []) {
    targets.push({
      id: "continental:" + (cup.country ?? cup.continent) + ":" + cup.name,
      name: competitionDisplayName(cup.name),
      originalName: cup.name,
      detail: (cup.country ?? cup.continent) + " · " + (cup.scope === "continental" || !cup.scope ? "Continental cup" : "Domestic cup"),
      scope: "continental", continent: cup.continent,
    });
  }
  return targets;
}

export function findCupSearchTargets(targets: readonly CupSearchTarget[], query: string, limit = 6) {
  const fold = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
  const q = fold(query.trim());
  if (q.length < 2) return [];
  return targets.filter(t => fold(t.name + " " + t.originalName + " " + t.detail).includes(q)).slice(0, limit);
}
