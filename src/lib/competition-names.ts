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
  "Premier League": "The Club Premier Division",
  "National Championship": "The Club National Championship",
  "Regional North Feeder": "The Club Northern Development Division",
  "Regional South Feeder": "The Club Southern Development Division",
  "Regional Division One": "The Club Regional Division One",
  "Regional Division Two": "The Club Regional Division Two",
  "Community National Division": "The Club Community Division",
  "Northern Counties Division": "The Club Northern Counties Division",
  "Southern Counties Division": "The Club Southern Counties Division",
  "European Champions Cup": "The Club Champions Cup",
  "European League Trophy": "The Club Continental Shield",
  "European Conference Trophy": "The Club Conference Cup",
  "The Club Europa Trophy": "The Club Continental Shield",
  "The Club Conference Trophy": "The Club Conference Cup",
  "National League Trophy": "The Club Counties Shield",
  "The Club Trophy": "The Club Counties Shield",
  "The Club Continental Nations Cup": "The Club Continental Nations Cup",
  "The Club World Nations Cup": "The Club World Nations Cup",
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
  "FA Community Shield": "The Club Champions Shield",
  "UEFA Champions League": "The Club Champions Cup",
  "UEFA Europa League": "The Club Continental Shield",
  "UEFA Conference League": "The Club Conference Cup",
  "UEFA European Championship": "The Club European Nations Cup",
  "FIFA World Cup": "The Club World Nations Cup",
  "African Cup of Nations": "The Club African Nations Cup",
  "AFC Asian Cup": "The Club Asian Nations Cup",
  "Copa América": "The Club Southern Nations Cup",
  "CONCACAF Gold Cup": "The Club Northern Nations Cup",
  "OFC Nations Cup": "The Club Pacific Nations Cup",
};

export function competitionDisplayName(name: string) {
  const mapped = competitionNames[name];
  if (mapped) return mapped;
  if (name.startsWith("The Club ")) return name;
  const generic: Record<string, string> = { "Premier Division": "The Club Premier Division", "Second Division": "The Club Second Division", "Third Division": "The Club Third Division", "National Division": "The Club National Division", "National Championship": "The Club National Championship" };
  if (generic[name]) return generic[name];
  const division = name.match(/^(.+) (Premier Division|Second Division|Third Division|National Division|National Championship)$/i);
  if (division) return `The Club ${division[1]} ${division[2]}`;
  if (/^(.+) (Play-offs|Playoffs)$/i.test(name)) return `The Club ${name.replace(/ (Play-offs|Playoffs)$/i, "")} Play-offs`;
  const national = name.match(/^(.+) National Cup$/);
  if (national) return `The Club ${national[1]} Challenge Cup`;
  return /(?:cup|trophy|shield|championship|league|division|play-offs|playoffs)$/i.test(name) ? `The Club ${name}` : name;
}

/** Public branding leaves league IDs and scheduling rules unchanged. */
export function competitionTrophyVariant(name: string) {
  let hash = 2166136261;
  for (const character of competitionDisplayName(name)) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  const publicName = competitionDisplayName(name);
  return { hash, silhouette: /shield/i.test(publicName) ? 4 : /world|nations/i.test(publicName) ? 5 : /play.?off/i.test(publicName) ? 6 : /conference/i.test(publicName) ? 3 : /champions/i.test(publicName) ? 1 : /league|division/i.test(publicName) ? 2 : 0 };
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
