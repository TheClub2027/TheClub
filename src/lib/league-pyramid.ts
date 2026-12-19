import { worldLeagueById } from "./world-leagues";

export type LeagueId = string;

export type LeagueDefinition = {
  id: LeagueId;
  name: string;
  country: string;
  tier: number;
  clubs: number;
  rounds: number;
  region: string;
  promotionPlaces: number;
  relegationPlaces: number;
  automaticPromotion: number;
  playoffPlaces: number;
  playoffLabel: string;
};

export const ENGLISH_LEAGUES: LeagueDefinition[] = [
  { id: "premier", name: "The Club Premier Division", country: "England", tier: 1, clubs: 20, rounds: 38, region: "National", promotionPlaces: 0, relegationPlaces: 3, automaticPromotion: 0, playoffPlaces: 0, playoffLabel: "" },
  { id: "championship", name: "National Championship", country: "England", tier: 2, clubs: 24, rounds: 46, region: "National", promotionPlaces: 3, relegationPlaces: 3, automaticPromotion: 2, playoffPlaces: 6, playoffLabel: "3rd–8th · six-team play-offs" },
  { id: "league-one", name: "Regional Division One", country: "England", tier: 3, clubs: 24, rounds: 46, region: "National", promotionPlaces: 3, relegationPlaces: 4, automaticPromotion: 2, playoffPlaces: 4, playoffLabel: "3rd–6th · play-off places" },
  { id: "league-two", name: "Regional Division Two", country: "England", tier: 4, clubs: 24, rounds: 46, region: "National", promotionPlaces: 4, relegationPlaces: 2, automaticPromotion: 3, playoffPlaces: 4, playoffLabel: "4th–7th · play-off places" },
  { id: "national", name: "Community National Division", country: "England", tier: 5, clubs: 24, rounds: 46, region: "National", promotionPlaces: 2, relegationPlaces: 4, automaticPromotion: 1, playoffPlaces: 6, playoffLabel: "2nd–7th · play-off places" },
  { id: "national-north", name: "Northern Counties Division", country: "England", tier: 6, clubs: 24, rounds: 46, region: "North", promotionPlaces: 2, relegationPlaces: 4, automaticPromotion: 1, playoffPlaces: 6, playoffLabel: "2nd–7th · play-off places" },
  { id: "national-south", name: "Southern Counties Division", country: "England", tier: 6, clubs: 24, rounds: 46, region: "South", promotionPlaces: 2, relegationPlaces: 4, automaticPromotion: 1, playoffPlaces: 6, playoffLabel: "2nd–7th · play-off places" },
];

// Regional step-three divisions complete the English pyramid below tier six.
export const ENGLISH_REGIONAL_FEEDERS: LeagueDefinition[] = [
  { id: "regional-north", name: "Regional North Feeder", country: "England", tier: 7, clubs: 24, rounds: 46, region: "North", promotionPlaces: 4, relegationPlaces: 0, automaticPromotion: 4, playoffPlaces: 0, playoffLabel: "Four feeder places" },
  { id: "regional-south", name: "Regional South Feeder", country: "England", tier: 7, clubs: 24, rounds: 46, region: "South", promotionPlaces: 4, relegationPlaces: 0, automaticPromotion: 4, playoffPlaces: 0, playoffLabel: "Four feeder places" },
];

export type ClubSeed = {
  name: string;
  short: string;
  city: string;
  reputation: number;
  colors: [string, string];
  capacity: number;
  leagueId: string;
  region: string;
  country?: string;
};

const LEGACY_SEEDS: ClubSeed[] = [
  { name: "Sunderland Wearside", short: "NPA", city: "Sunderland", reputation: 76, colors: ["#13a38a", "#f2f5f3"], capacity: 55_000, leagueId: "premier", region: "North Coast" },
  { name: "Reading Vale", short: "HLC", city: "Reading", reputation: 73, colors: ["#293b73", "#d3b564"], capacity: 47_500, leagueId: "premier", region: "South East" },
  { name: "Stoke-on-Trent Athletic", short: "KHF", city: "Stoke-on-Trent", reputation: 70, colors: ["#c94b43", "#f4eee6"], capacity: 40_000, leagueId: "premier", region: "East Midlands" },
  { name: "York Minster", short: "EMT", city: "York", reputation: 68, colors: ["#176e9e", "#e9f0f4"], capacity: 34_000, leagueId: "premier", region: "East Anglia" },
  { name: "Northampton Borough", short: "BRK", city: "Northampton", reputation: 66, colors: ["#cf6c35", "#f6f1e8"], capacity: 29_000, leagueId: "championship", region: "West Midlands" },
  { name: "Blackpool Seafront", short: "ALR", city: "Blackpool", reputation: 64, colors: ["#514383", "#f0e7ad"], capacity: 25_000, leagueId: "championship", region: "North West" },
  { name: "Plymouth Sound", short: "WPR", city: "Plymouth", reputation: 62, colors: ["#12a389", "#eef5f2"], capacity: 19_000, leagueId: "league-one", region: "South West" },
  { name: "Huddersfield Vale", short: "CDV", city: "Huddersfield", reputation: 60, colors: ["#728e41", "#e8e7d5"], capacity: 16_000, leagueId: "league-one", region: "Yorkshire" },
  { name: "Manchester Exchange", short: "MCA", city: "Manchester", reputation: 72, colors: ["#b33b43", "#d8b647"], capacity: 24_600, leagueId: "league-two", region: "North West" },
  { name: "Birmingham Borough", short: "RCB", city: "Birmingham", reputation: 68, colors: ["#762d3b", "#e9e3d9"], capacity: 20_000, leagueId: "league-two", region: "South East" },
  { name: "Wickford Vale", short: "WKV", city: "Wickford", reputation: 54, colors: ["#37636e", "#efe9dc"], capacity: 9_000, leagueId: "national", region: "South Coast" },
  { name: "London Docklands", short: "SBU", city: "London", reputation: 52, colors: ["#d79837", "#263a4d"], capacity: 8_000, leagueId: "national-south", region: "South East" },
];

const ROOTS: Record<LeagueId, string[]> = {
  premier: ["Rugby", "Lichfield", "Evesham", "Witney", "London", "Manchester", "Liverpool", "Birmingham", "Leeds", "Sheffield", "Bristol", "Newcastle upon Tyne", "Nottingham", "Leicester", "Southampton", "Portsmouth", "Coventry", "Derby", "Norwich", "Cambridge"],
  championship: ["Worksop", "Ilkeston", "Bradford", "Huddersfield", "Blackburn", "Bolton", "Preston", "Wigan", "Stockport", "Doncaster", "Barnsley", "Rotherham", "Wakefield", "Hull", "Peterborough", "Ipswich", "Colchester", "Chelmsford", "Luton", "Watford", "Milton Keynes", "Maidstone", "Cheltenham", "Gloucester"],
  "league-one": ["Brierfield", "Farnworth", "Blackpool", "Burnley", "Rochdale", "Oldham", "Bury", "Chester", "Crewe", "Macclesfield", "Carlisle", "Darlington", "Hartlepool", "Middlesbrough", "Scarborough", "Harrogate", "Halifax", "Dewsbury", "Keighley", "Grimsby", "Scunthorpe", "Lincoln", "Grantham", "Mansfield"],
  "league-two": ["Colne", "Frodsham", "St Helens", "Warrington", "Runcorn", "Widnes", "Birkenhead", "Southport", "Fleetwood", "Morecambe", "Lancaster", "Kendal", "Barrow-in-Furness", "Workington", "Whitehaven", "Gateshead", "Bishop Auckland", "Stockton-on-Tees", "Redcar", "Whitby", "Bridlington", "Beverley", "Skipton", "Ripon"],
  national: ["Eastleigh", "Folkestone", "Accrington", "Dover", "Altrincham", "Canterbury", "Ashton-under-Lyne", "Ashford", "Hastings", "Bamber Bridge", "Eastbourne", "Blackrod", "Worthing", "Crawley", "Chorley", "Horsham", "Guildford", "Congleton", "Woking", "Ellesmere Port", "Basingstoke", "Winchester", "Swindon", "Exeter", "Torquay"],
  "national-north": ["Accrington", "Altrincham", "Ashton-under-Lyne", "Atherton", "Bamber Bridge", "Blackrod", "Bollington", "Chorley", "Clitheroe", "Congleton", "Ellesmere Port", "Failsworth", "Garstang", "Ilkley", "Knaresborough", "Knutsford", "Leigh", "Nelson", "Ossett", "Pontefract", "Prescot", "Rawtenstall", "Stalybridge", "Todmorden"],
  "national-south": ["Rayleigh", "Barking", "Braintree", "Bracknell", "Brentwood", "Brighton", "Bognor Regis", "Chatham", "Chichester", "Dartford", "Dunstable", "Epping", "Gillingham", "Gravesend", "Harlow", "Hertford", "Hemel Hempstead", "High Wycombe", "Maidenhead", "Marlow", "Romford", "Southend-on-Sea", "St Albans", "Stevenage"],
};

// Keep generated club IDs stable for existing saves while replacing the old
// invented English place names with real towns and cities.
const STABLE_ID_ROOTS: Record<LeagueId, string[]> = {
  premier: ["Arden", "Beacon Cross", "Bellmere", "Calder", "Crown Fell", "Dunley", "Eastmere", "Fallow", "Glenhaven", "High Barrow", "Inverleigh", "Kings", "Longridge", "Merefield", "Northgate", "Oakbridge", "Raven Mills", "Silverton", "Tern Bay", "Wold End"],
  championship: ["Alder Downs", "Amber Quay", "Bramble", "Charnwood", "Clayburn", "Crowley", "Dale End", "Deepwater", "Elder", "Fenwick", "Fox Hollow", "Hartley", "Hawthorn", "Iron Moor", "Juniper Gate", "Larkston", "Marshfield", "Old Quay", "Rookhaven", "Stoneleigh", "Thornby", "Valeham", "Willowbank", "Yardley Green"],
  "league-one": ["Ashbarrow", "Brierley", "Calderby", "Cinderford", "Cleeham", "Crossfell", "Dunbarrow", "East Bridge", "Elmstead", "Farring", "Firtham", "Gallowmere", "Greyhaven", "Harebridge", "Ironwell", "Kirkstead", "Little Marlow", "Moorleigh", "Northwick", "Old Harth", "Pinehurst", "Redmarsh", "Rillford", "Sableton"],
  "league-two": ["Appleby", "Ashdown", "Belltower", "Brackenby", "Cedarfield", "Charnley", "Coal Harbour", "Crowcombe", "Deepwell", "Eastwell", "Frostley", "Glenmoor", "Harbour End", "Havenby", "Kingsmere", "Long Quarry", "Mallowick", "Northleigh", "Oldenham", "Ravenby", "Riverstead", "Stonehaven", "Wickmere", "Woodley"],
  national: ["Aldermere", "Bramblewick", "Cairnford", "Cloverham", "Dalehurst", "Dunhaven", "Eastcombe", "Fellbridge", "Ferrywell", "Gorseby", "Hartswell", "Hazelwick", "Longmere", "Millfield", "Moorcombe", "Ridgehaven", "Rookfield", "Sandhurst", "Southmere", "Thistledown", "Westcombe", "Wicklow", "Willowmere", "Yewford"],
  "national-north": ["Aldershaw", "Ashbank", "Blackthorn", "Brackenfell", "Caldershaw", "Chapelwick", "Cragmere", "Duncombe", "Fellside", "Frostwick", "Glenridding", "Greyfell", "Kirkbridge", "Moorhead", "Northfell", "Oakworth", "Redwick", "Ribbleton", "Rookshaw", "Stonebeck", "Thornwick", "Westfell", "Whitby Vale", "Wrenmoor"],
  "national-south": ["Amberwick", "Applecombe", "Ashleigh", "Bellport", "Brambleton", "Broadwick", "Chilford", "Cranmere", "Elmbridge", "Fairwick", "Fernhurst", "Gorsefield", "Havenleigh", "Kingscombe", "Larkspur", "Maplehurst", "Oakleigh", "Pinewick", "Redhaven", "Sandcombe", "Southwick", "Tideford", "Westleigh", "Wychmere"],
};

const SUFFIXES: Record<string, string[]> = {
  north: ["Rovers", "Albion", "Athletic", "Town", "United", "Rangers", "Wanderers", "County", "Vale", "Borough", "City", "Mariners", "Pioneers", "Heath", "Cross", "Park"],
  south: ["Town", "Rovers", "Athletic", "Albion", "Wanderers", "United", "Vale", "County", "Rangers", "Borough", "City", "Harriers", "Downs", "Coast", "Thames", "Spires"],
  midlands: ["Athletic", "Rovers", "Town", "Albion", "United", "Rangers", "Wanderers", "County", "Vale", "Borough", "City", "Pioneers", "Heath", "Cross", "Park", "Bridge"],
  london: ["Athletic", "Rovers", "Town", "Albion", "United", "Rangers", "Wanderers", "County", "Vale", "Borough", "City", "Pioneers", "Comets", "Vanguard", "Heath", "Cross"],
  east: ["Athletic", "Rovers", "Town", "Albion", "United", "Rangers", "Wanderers", "County", "Vale", "Borough", "City", "Mariners", "Estuary", "Fenland", "Beacon", "Coast"],
  west: ["Athletic", "Rovers", "Town", "Albion", "United", "Rangers", "Wanderers", "County", "Vale", "Borough", "City", "Mariners", "Harriers", "Moor", "Heath", "Bridge"],
};

const REAL_ENGLISH_CLUB_NAMES = new Set([
  "arsenal", "aston villa", "barnsley", "birmingham city", "blackburn rovers", "blackpool", "bolton wanderers", "bournemouth",
  "bradford city", "brentford", "brighton & hove albion", "bristol city", "bristol rovers", "burnley", "burton albion",
  "cambridge united", "cardiff city", "charlton athletic", "chelsea", "cheltenham town", "colchester united", "coventry city",
  "crawley town", "crewe alexandra", "crystal palace", "derby county", "doncaster rovers", "everton", "exeter city", "fleetwood town",
  "fulham", "gillingham", "grimsby town", "hartlepool united", "huddersfield town", "hull city", "ipswich town", "leeds united",
  "leicester city", "leyton orient", "lincoln city", "liverpool", "luton town", "macclesfield town", "manchester city",
  "manchester united", "mansfield town", "middlesbrough", "millwall", "milton keynes dons", "newcastle united", "northampton town",
  "nottingham forest", "notts county", "norwich city", "oldham athletic", "oxford united", "peterborough united", "plymouth argyle",
  "portsmouth", "preston north end", "queens park rangers", "reading", "rochdale", "rotherham united", "salford city",
  "scunthorpe united", "sheffield united", "sheffield wednesday", "shrewsbury town", "southampton", "st helens town", "stevenage",
  "stoke city", "sunderland", "swansea city", "swindon town", "tottenham hotspur", "tranmere rovers", "watford",
  "west bromwich albion", "west ham united", "wigan athletic", "wolverhampton wanderers", "wycombe wanderers", "york city",
  "afc wimbledon", "accrington stanley", "barrow", "carlisle united", "harrogate town", "morecambe", "torquay united", "wrexham",
]);

export function isKnownRealEnglishClubName(name: string) {
  return REAL_ENGLISH_CLUB_NAMES.has(name.trim().replace(/\s+/g, " ").toLocaleLowerCase("en"));
}

function englishClubName(city: string, suffix: string) {
  return `${city} ${suffix}`;
}

const PALETTES: [string, string][] = [
  ["#178b79", "#e8e5ce"], ["#7b3347", "#ebc96f"], ["#2b4d78", "#f1f0e9"], ["#b45f34", "#e7d9b9"],
  ["#426e48", "#eee5c9"], ["#6a4d8e", "#decf83"], ["#557886", "#f1e9de"], ["#8f3d39", "#e3ba60"],
  ["#3d5262", "#d4bd7a"], ["#bb8d32", "#27394c"], ["#547752", "#e1eee0"], ["#514b78", "#e2d9b3"],
];

function styleFor(region: string) {
  const value = region.toLowerCase();
  if (value.includes("midland") || value.includes("foundry")) return "midlands";
  if (value.includes("anglia") || value.includes("east") || value.includes("yorkshire")) return "east";
  if (value.includes("west") && (value.includes("midland") || value.includes("country"))) return "west";
  if (value.includes("london") || value.includes("south east")) return "london";
  if (value.includes("south") || value.includes("coast")) return "south";
  if (value.includes("west") || value.includes("wales")) return "west";
  return "north";
}

const ENGLISH_REGIONAL_TOWNS: Record<string, readonly string[]> = {
  "North West": ["Accrington", "Altrincham", "Ashton-under-Lyne", "Atherton", "Bamber Bridge", "Barrow-in-Furness", "Birkenhead", "Blackburn", "Blackpool", "Blackrod", "Bolton", "Bollington", "Burnley", "Chester", "Chorley", "Clitheroe", "Colne", "Congleton", "Crewe", "Ellesmere Port", "Failsworth", "Fleetwood", "Frodsham", "Garstang", "Kendal", "Lancaster", "Leigh", "Liverpool", "Macclesfield", "Manchester", "Morecambe", "Nelson", "Oldham", "Prescot", "Preston", "Rawtenstall", "Rochdale", "Runcorn", "Southport", "St Helens", "Stalybridge", "Todmorden", "Warrington", "Widnes", "Wigan", "Whitehaven", "Workington"],
  "North East": ["Bishop Auckland", "Darlington", "Gateshead", "Hartlepool", "Middlesbrough", "Newcastle upon Tyne", "Redcar", "Stockton-on-Tees"],
  Yorkshire: ["Barnsley", "Beverley", "Bradford", "Bridlington", "Dewsbury", "Doncaster", "Grimsby", "Halifax", "Harrogate", "Huddersfield", "Hull", "Ilkley", "Keighley", "Knaresborough", "Leeds", "Ossett", "Pontefract", "Ripon", "Rotherham", "Scarborough", "Sheffield", "Skipton", "Wakefield", "Whitby", "York"],
  "East Midlands": ["Derby", "Grantham", "Ilkeston", "Leicester", "Lincoln", "Mansfield", "Nottingham", "Worksop"],
  "West Midlands": ["Birmingham", "Coventry", "Evesham", "Lichfield", "Rugby", "Stoke-on-Trent"],
  "East Anglia": ["Cambridge", "Chelmsford", "Colchester", "Ipswich", "Norwich", "Peterborough"],
  London: ["Barking", "London", "Romford"],
  "South East": ["Andover", "Ashford", "Basingstoke", "Braintree", "Bracknell", "Brentwood", "Canterbury", "Chatham", "Crawley", "Dartford", "Dover", "Dunstable", "Eastbourne", "Epping", "Farnborough", "Folkestone", "Gravesend", "Guildford", "Harlow", "Hastings", "Hemel Hempstead", "Horsham", "Hertford", "High Wycombe", "Maidenhead", "Maidstone", "Marlow", "Milton Keynes", "Newbury", "Rayleigh", "Stevenage", "St Albans", "Watford", "Woking", "Wickford"],
  "South Coast": ["Bognor Regis", "Brighton", "Chichester", "Eastleigh", "Portsmouth", "Southampton", "Worthing", "Winchester"],
  "South West": ["Bath", "Bridgwater", "Bristol", "Cheltenham", "Exeter", "Gloucester", "Plymouth", "Swindon", "Taunton", "Torquay", "Yeovil"],
};

const REGION_BY_ENGLISH_TOWN = new Map(Object.entries(ENGLISH_REGIONAL_TOWNS).flatMap(([region, towns]) => towns.map((town) => [town.toLowerCase(), region] as const)));

function regionFor(leagueId: LeagueId, index: number, city?: string) {
  const mappedRegion = city ? REGION_BY_ENGLISH_TOWN.get(city.toLowerCase()) : undefined;
  if (mappedRegion) return mappedRegion;
  if (leagueId === "national-north") return ["North West", "Yorkshire", "North East", "North Midlands"][index % 4];
  if (leagueId === "national-south") return ["South East", "South Coast", "London", "South West"][index % 4];
  const pools: Record<Exclude<LeagueId, "national-north" | "national-south">, string[]> = {
    premier: ["North West", "London", "East Midlands", "East Anglia", "North East", "South Coast", "West Midlands", "South West"],
    championship: ["Yorkshire", "North West", "West Midlands", "South East", "East Anglia", "South Coast", "North East", "South West"],
    "league-one": ["North West", "Yorkshire", "East Midlands", "South West", "South East", "West Midlands", "North East", "East Anglia"],
    "league-two": ["North East", "South West", "East Anglia", "Yorkshire", "South East", "North West", "West Midlands", "South Coast"],
    national: ["North West", "South East", "Yorkshire", "South Coast", "East Midlands", "South West", "North East", "London"],
  };
  return pools[leagueId][index % pools[leagueId].length];
}

function colorFor(index: number, leagueIndex: number): [string, string] {
  return PALETTES[(index * 7 + leagueIndex * 3) % PALETTES.length];
}

function makeClubSeeds(): ClubSeed[] {
  const byLeague = new Map(ENGLISH_LEAGUES.map((league) => [league.id, [] as ClubSeed[]]));
  for (const seed of LEGACY_SEEDS) byLeague.get(seed.leagueId)!.push(seed);
  const usedCities = new Set(LEGACY_SEEDS.map((seed) => seed.city.toLowerCase()));
  const usedNames = new Set(LEGACY_SEEDS.map((seed) => seed.name.toLowerCase()));
  const clubs: ClubSeed[] = [];
  for (const [leagueIndex, league] of ENGLISH_LEAGUES.entries()) {
    const roots = ROOTS[league.id];
    const tierSeeds = byLeague.get(league.id)!;
    const originalSeedCount = tierSeeds.length;
    const styles = new Set<string>();
    for (let index = originalSeedCount; index < league.clubs; index += 1) {
      const generatedIndex = index - originalSeedCount;
      const globalIndex = clubs.length + index;
      let city = "";
      for (let attempt = 0; attempt < roots.length * 3; attempt += 1) {
        const root = roots[(index + attempt) % roots.length];
        const proposed = root;
        if (!usedCities.has(proposed.toLowerCase())) { city = proposed; break; }
      }
      if (!city) {
        const root = roots[index % roots.length] ?? "Market Town";
        const localities = ["North", "Riverside", "Moor", "Vale", "Heath", "Quay", "Park", "Hill", "Bridge", "Coast", "Market", "End"];
        for (let offset = 0; offset < localities.length; offset += 1) {
          const candidate = `${root} ${localities[(index + leagueIndex + offset) % localities.length]}`;
          if (!usedCities.has(candidate.toLowerCase())) { city = candidate; break; }
        }
        if (!city) city = `${root} Riverside`;
      }
      usedCities.add(city.toLowerCase());
      const region = regionFor(league.id, generatedIndex, city);
      const styleKey = styleFor(region);
      const suffixes = SUFFIXES[styleKey];
      const suffixOrder = city === "Grimsby" ? ["Mariners", ...suffixes.filter((candidate) => candidate !== "Mariners")] : suffixes;
      let suffix = "Town";
      let name = "";
      for (let offset = 0; offset < suffixOrder.length; offset += 1) {
        const candidate = city === "Grimsby" ? suffixOrder[offset] : suffixOrder[(generatedIndex + offset + leagueIndex) % suffixOrder.length];
        const candidateName = englishClubName(city, candidate);
        if (!isKnownRealEnglishClubName(candidateName) && !usedNames.has(candidateName.toLowerCase()) && !styles.has(candidateName.toLowerCase())) { suffix = candidate; name = candidateName; break; }
      }
      if (!name) {
        const fallbackSuffixes = ["Mariners", "Foundry", "Harbour", "Athletic", "Rovers"];
        name = fallbackSuffixes.map((candidate) => englishClubName(city, candidate)).find((candidateName) =>
          !isKnownRealEnglishClubName(candidateName) && !usedNames.has(candidateName.toLowerCase()) && !styles.has(candidateName.toLowerCase())) ?? `${city} Sporting Club`;
      }
      usedNames.add(name.toLowerCase());
      styles.add(name.toLowerCase());
      const areaRep = [79, 63, 51, 41, 33, 28, 28][leagueIndex];
      const reputation = Math.max(20, Math.min(90, areaRep + Math.round((league.clubs - 1 - generatedIndex) * (leagueIndex === 0 ? 0.55 : 0.35)) - Math.round((index % 5) * 0.9)));
      const stableRoot = STABLE_ID_ROOTS[league.id]?.[index] ?? city;
      const base = [...stableRoot.toUpperCase().replace(/[^A-Z]/g, "")].slice(0, 3).join("");
      const short = `${base || "ENG"}${String(globalIndex + 1).padStart(3, "0")}`;
      // Smaller clubs tend to play at compact grounds; reputation creates a
      // realistic spread, while two long-established lower-league giants are
      // kept as explicit legacy exceptions above.
      const capacityBase = [8_000, 5_200, 4_000, 3_400, 2_900, 2_500, 2_500][leagueIndex];
      const capacityPerReputation = [400, 270, 150, 82, 48, 34, 34][leagueIndex];
      const localVariation = ((globalIndex % 9) - 4) * 350;
      const capacity = Math.max(3_000, Math.round((capacityBase + reputation * capacityPerReputation + localVariation) / 100) * 100);
      tierSeeds.push({ name, short, city, reputation, colors: colorFor(globalIndex, leagueIndex), capacity, leagueId: league.id, region });
    }
    for (const [index, seed] of tierSeeds.entries()) {
      if (!seed.region) seed.region = regionFor(league.id, index, seed.city);
      clubs.push(seed);
    }
  }
  return clubs;
}

export const ENGLISH_CLUB_SEEDS = makeClubSeeds();

export function leagueDefinition(id: string | undefined) {
  return ENGLISH_LEAGUES.find((league) => league.id === id)
    ?? ENGLISH_REGIONAL_FEEDERS.find((league) => league.id === id)
    ?? worldLeagueById(id ?? "")
    ?? ENGLISH_LEAGUES[0];
}
