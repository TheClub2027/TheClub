/** Public names used for fictional competitions in the Club football universe. */
const competitionNames: Record<string, string> = {
  "English Knockout Cup": "The Club League Cup",
  "Regional Counties Shield": "The Club Counties Shield",
  "Continental Crown Championship": "The Club Champions Cup",
  "European League Shield": "The Club Continental Shield",
  "European Frontier Cup": "The Club Conference Cup",
  "Eastern Crown Championship": "The Club Asian Champions Cup",
  "Continental Unity Championship": "The Club African Champions Cup",
  "Northern Crown Championship": "The Club Northern Champions Cup",
  "Southern Crown Championship": "The Club Southern Champions Cup",
  "Pacific Crown Championship": "The Club Pacific Champions Cup",
  "Crown Division": "The Club Premier Division",
  "Community Shield": "The Club Champions Shield",
  "FA Cup": "The Club Challenge Cup",
  "League Cup": "The Club League Cup",
  "Champions League": "The Club Champions Cup",
  "Europa League": "The Club Continental Shield",
  "Conference League": "The Club Conference Cup",
  "World Cup": "The Club World Nations Cup",
  "Africa Cup of Nations": "The Club African Nations Cup",
  "European Championship": "The Club European Nations Cup",
  "Confederation Nations League": "The Club Nations League",
  "Confederation Nations League Finals": "The Club Nations League Finals",
  "National Challenge Cup": "The Club Challenge Cup",
};

export function competitionDisplayName(name: string) {
  const mapped = competitionNames[name];
  if (mapped) return mapped;
  const national = name.match(/^(.+) National Cup$/);
  return national ? `The Club ${national[1]} Challenge Cup` : name;
}

export function nationalTournamentName(confederation: string) {
  return ({
    Europe: "The Club European Nations Cup",
    Africa: "The Club African Nations Cup",
    Asia: "The Club Asian Nations Cup",
    "North America": "The Club Northern Nations Cup",
    "South America": "The Club Southern Nations Cup",
    Oceania: "The Club Pacific Nations Cup",
  } as Record<string, string>)[confederation] ?? "The Club Nations Cup";
}
