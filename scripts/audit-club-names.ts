import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import legacyDefaultClubNames from "../src/lib/legacy-club-default-names.json";
import { ENGLISH_CLUB_SEEDS } from "../src/lib/league-pyramid";
import { WORLD_CLUB_SEEDS, WORLD_COUNTRIES, WORLD_LEAGUES, worldClubCityAnchor } from "../src/lib/world-leagues";

const previousDefaults = legacyDefaultClubNames as Record<string, string>;
const clubs = [
  ...ENGLISH_CLUB_SEEDS.map((club) => ({ ...club, country: "England" })),
  ...WORLD_CLUB_SEEDS,
];
const canonical = (name: string) => name.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const byCountry = new Map<string, typeof clubs>();
for (const club of clubs) {
  const countryClubs = byCountry.get(club.country) ?? [];
  countryClubs.push(club);
  byCountry.set(club.country, countryClubs);
}

const counts = new Map<string, number>();
for (const club of clubs) counts.set(canonical(club.name), (counts.get(canonical(club.name)) ?? 0) + 1);
const duplicates = [...counts.entries()].filter(([, count]) => count > 1);
const numeric = clubs.filter((club) => /\d/.test(club.name));
const long = clubs.filter((club) => club.name.trim().split(/\s+/).length > 5);
const missingCityAnchor = WORLD_CLUB_SEEDS.filter((club) => !club.name.includes(club.city) && !club.name.includes(worldClubCityAnchor(club.city)));
const countryNameSuffixes = WORLD_CLUB_SEEDS.filter((club) => club.name.endsWith(` ${club.country}`) && !club.city.endsWith(club.country));
const editorialReviewPatterns = [/association/i, /district/i, /industrial/i, /metropolitan/i, /foundry/i, /railway/i, /shipwright/i, /harbourlight/i, /copperworks/i, /clayworks/i, /ironworks/i, /saltworks/i];
const editorialReview = clubs.filter((club) => editorialReviewPatterns.some((pattern) => pattern.test(club.name)));
const changed = clubs.filter((club) => previousDefaults[club.short] && previousDefaults[club.short] !== club.name);
const lowNamingVariety = WORLD_LEAGUES.filter((league) => league.tier === 1).flatMap((league) => {
  const leagueClubs = WORLD_CLUB_SEEDS.filter((club) => club.leagueId === league.id);
  const forms = new Set(leagueClubs.map((club) => club.name.split(club.city).join("{city}").toLocaleLowerCase("en").replace(/\s+/g, " ").trim()));
  return forms.size < Math.min(8, Math.ceil(league.clubs / 2)) ? [{ country: league.country, forms: forms.size, clubs: league.clubs }] : [];
});

console.log(`CLUBS=${clubs.length} COUNTRIES=${byCountry.size} DUPLICATE_NAMES=${duplicates.length} NUMERIC_NAMES=${numeric.length} LONG_NAMES=${long.length} MISSING_CITY_ANCHOR=${missingCityAnchor.length} COUNTRY_SUFFIX_NAMES=${countryNameSuffixes.length} LOW_VARIETY_COUNTRIES=${lowNamingVariety.length} DEFAULT_NAMES_CHANGED=${changed.length} EDITORIAL_REVIEW=${editorialReview.length}`);
if (missingCityAnchor.length > 0) console.log(`MISSING_CITY_SAMPLES:\n${missingCityAnchor.slice(0, 30).map((club) => `${club.country}: ${club.city} -> ${club.name}`).join("\n")}`);
if (countryNameSuffixes.length > 0) console.log(`COUNTRY_SUFFIX_SAMPLES:\n${countryNameSuffixes.slice(0, 30).map((club) => `${club.country}: ${club.city} -> ${club.name}`).join("\n")}`);
if (lowNamingVariety.length > 0) console.log(`LOW_VARIETY_SAMPLES:\n${lowNamingVariety.map(({ country, forms, clubs: count }) => `${country}: ${forms} name forms / ${count} top-flight clubs`).join("\n")}`);
if (byCountry.size !== WORLD_COUNTRIES.length) console.error(`Country coverage mismatch: ${byCountry.size} output countries vs ${WORLD_COUNTRIES.length} world countries.`);
for (const country of [...new Set(["England", ...WORLD_COUNTRIES.map(({ country }) => country)])]) {
  const countryClubs = byCountry.get(country) ?? [];
  const sample = countryClubs.slice(0, 4).map((club) => club.name).join(" | ");
  console.log(`${country} (${countryClubs.length}): ${sample}`);
}
if (editorialReview.length > 0) {
  console.log("EDITORIAL_REVIEW_SAMPLES:");
  console.log(editorialReview.slice(0, 60).map((club) => `${club.country}: ${club.name}`).join("\n"));
}

if (process.argv.includes("--write-report")) {
  const reportDirectory = path.join(process.cwd(), "reports");
  mkdirSync(reportDirectory, { recursive: true });
  const csvValue = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const csv = [
    ["club_id", "country", "city", "league_id", "before_name", "after_name"].join(","),
    ...clubs.map((club) => [club.short, club.country, club.city, club.leagueId, previousDefaults[club.short] ?? club.name, club.name].map(csvValue).join(",")),
  ].join("\n");
  writeFileSync(path.join(reportDirectory, "club-name-audit-2026-12-06.csv"), `${csv}\n`, "utf8");

  const markdown = [
    "# Global club name audit · 6 December 2026",
    "",
    `Seeded clubs: ${clubs.length}. Countries: ${byCountry.size}. Names changed from the captured pre-edit defaults: ${changed.length}. Duplicate names: ${duplicates.length}. Numeric names: ${numeric.length}. Names over five words: ${long.length}. World names missing both the exact city and readable city anchor: ${missingCityAnchor.length}. Country-name suffixes unrelated to the city: ${countryNameSuffixes.length}. Low-variety top flights: ${lowNamingVariety.length}.`,
    "",
    "Each country row shows the first four current names in deterministic directory order. The paired CSV contains all 5,652 stable IDs, country/city/league IDs, captured before names and current names.",
    "",
    "| Country | Clubs | Current examples |",
    "|---|---:|---|",
    ...["England", ...WORLD_COUNTRIES.map(({ country }) => country)].map((country) => {
      const countryClubs = byCountry.get(country) ?? [];
      return `| ${country} | ${countryClubs.length} | ${countryClubs.slice(0, 4).map((club) => club.name).join(" · ")} |`;
    }),
    "",
    "This is a deterministic data audit, not a trademark clearance or a guarantee that no name resembles a real club. Legal/name collision review remains a release task.",
    "",
  ].join("\n");
  writeFileSync(path.join(reportDirectory, "club-name-audit-2026-12-06.md"), markdown, "utf8");
  console.log("WROTE=reports/club-name-audit-2026-12-06.csv,reports/club-name-audit-2026-12-06.md");
}

if (duplicates.length || numeric.length || long.length || missingCityAnchor.length || countryNameSuffixes.length || lowNamingVariety.length || byCountry.size !== WORLD_COUNTRIES.length) process.exitCode = 1;
