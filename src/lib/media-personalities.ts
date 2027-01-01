import { analyseConversation } from "./conversation-analysis";
import { WORLD_COUNTRIES } from "./world-leagues";

/** Fictional media identities are generated from stable indices. Only interactions
 * need to be stored in a career, even when the full directory is available. */
export type MediaPersonality = "Supportive" | "Measured" | "Investigative" | "Critical" | "Sensationalist";
export type MediaPerson = {
  id: string; name: string; role: "Journalist" | "Pundit"; outlet: string;
  personality: MediaPersonality; credibility: number; country?: string; languages?: string[];
};
export type MediaRelationship = {
  personId: string; clubId: string; trust: number; interactions: number;
  lastFixtureId: string; lastAnswerId: string; lastStatement: string;
  commitments?: MediaCommitment[];
};
export type MediaCommitment = { id: string; topic: "possession" | "pressing" | "youth"; date: string; reviewed?: boolean };

/** Only explicit commitments are eligible for later scrutiny. */
export function extractMediaCommitments(statement: string, fixtureId: string, date: string): MediaCommitment[] {
  const commitments = statement.split(/[.!?;\n]+/).filter(clause =>
    /\b(?:we|i)\s+(?:will|intend to|commit to|promise to|am going to|are going to)\b/i.test(clause)
    && !/\b(?:not|never|won.t|cannot|can't|might|maybe|if)\b/i.test(clause));
  if (!commitments.length) return [];
  const topics: [MediaCommitment["topic"], RegExp][] = [
    ["possession", /\b(?:keep (?:the )?ball|retain possession|dominate possession|play possession|control possession)\b/i],
    ["pressing", /\b(?:press high|high press|press (?:them|our opponents) high)\b/i],
    ["youth", /\b(?:give (?:our |the )?young players (?:minutes|opportunities)|play (?:our |the )?young players|promote (?:our |the )?youth)\b/i],
  ];
  return topics.filter(([, pattern]) => commitments.some(clause => pattern.test(clause))).map(([topic]) => ({ id: `${fixtureId}:${topic}`, topic, date }));
}

const firstNames = ["Alex","Morgan","Taylor","Jamie","Jordan","Sam","Charlie","Robin","Casey","Drew","Elliot","Avery","Riley","Cameron","Jules","Frankie","Harper","Quinn","Rowan","Emery","Ellis","Jesse","Billie","Reese","Parker","Sydney","Finley","Cory","Arlo","Dylan","Mara","Idris","Sofia","Theo","Nia","Amira","Leah","Noah","Luca","Yasmin","Ella","Owen","Nolan","Mila","Hugo","Ines","Rafael","Isabel","Amina","Mateo","Nadia","Leon","Ada","Zara","Jonas","Freya","Emil","Eva","Kian","Anya","Mika","Tariq","Lina","Rory","Elise","Malik","Clara","Hana","Mason","Alba","Sven","Dario","Lena","Yusuf","Cleo","Ewan","Ivy","Rosa","Gabriel","Mina","Amos","Kira"];
const surnames = ["Ash","Vale","Reed","Quinn","March","Penn","Stone","Brooks","Hart","Field","Wells","Shaw","Grey","Dean","Fox","Lake","Wood","Hill","West","North","Blake","Lane","Frost","Bell","Rose","Ford","Grant","Hayes","Scott","Palmer","Clarke","Bennett","Mills","Drake","Banks","Moore","Green","Hale","Wright","Cole","King","Porter","Gray","Broder","Lowe","Hunt","Fisher","Rivers","Arden","Perry","Hughes","Rowe","Dale","Price","Wade","Day","Carr","Byrne","Reeves","Fleming","Murray","Kerr","Dunn","Abbott","Pearce","Hartley","Bellamy","Ellison","Harding","Walsh","Nash","Holland","Morgan","Warren","Foster","Mason","Bailey","Taylor","Mercer","Holt","Burke","Silva","Costa","Rossi","Santos","Lind","Berg","Novak","Kovac","Khan","Diallo"];
const outlets = ["Touchline Wire","Window Watch","The Transfer Ledger","Inside Football","Continental Scout","Matchday Review","The Terrace Post","Football Dispatch","The Sporting Edition","Groundside News","The League Report","The Final Whistle"];
const personalities: MediaPersonality[] = ["Supportive","Measured","Investigative","Critical","Sensationalist"];
export const JOURNALIST_COUNT = 5000;
export const PUNDIT_COUNT = 1000;
export const JOURNALISTS_PER_COUNTRY = 20;

// Local desks use familiar naming conventions and language labels. Names are
// fictional combinations, and identities remain stable across career saves.
const localNames: Record<string, [string, string, string]> = {
  Spanish: ["Lucía Mateo Sofía Diego Elena Pablo Clara Hugo Inés Álvaro Marta Javier", "Romero Vega Navarro Molina Ortega Castro Reyes Ruiz Torres Moreno Vidal Soto", "Spanish"],
  Portuguese: ["Inês João Marta Tiago Sofia Miguel Ana Rui Beatriz Pedro Clara Bruno", "Silva Costa Pereira Ferreira Almeida Santos Rocha Sousa Ribeiro Mendes", "Portuguese"],
  French: ["Camille Antoine Léa Hugo Manon Luc Gabriel Chloé Émile Julie Louis Alice", "Moreau Laurent Bernard Petit Robert Lefèvre Roux Girard Fontaine Lambert", "French"],
  German: ["Anna Jonas Lena Felix Clara Lukas Greta Leon Miriam Paul Eva Erik", "Fischer Weber Wagner Becker Hoffmann Braun Richter Wolf Keller Roth", "German"],
  Italian: ["Giulia Marco Sofia Luca Elena Matteo Chiara Andrea Alice Paolo Sara Enzo", "Rossi Bianchi Romano Conti Ricci Marino Gallo Costa Greco Bruno", "Italian"],
  Arabic: ["Mariam Omar Leila Sami Nadia Karim Hana Yusuf Salma Amir Lina Hassan", "Haddad Mansour Khalil Nasser Faris Saleh Rahman Hamdan Najjar Mahdi", "Arabic"],
  Japanese: ["Aiko Haruto Yui Ren Sakura Daichi Naomi Kenji Mei Riku Hana Sora", "Tanaka Sato Suzuki Nakamura Ito Kobayashi Yamamoto Watanabe Mori Kato", "Japanese"],
  Korean: ["Jiho Minseo Soyeon Jiwon Hyunwoo Yuna Minjun Seoyeon Jisoo Donghyun", "Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim", "Korean"],
  Chinese: ["Mei Wei Lin Jun Yan Ming Lan Hao Jing Lei Yue Ning", "Chen Wang Li Zhang Liu Zhao Huang Wu Zhou Xu Sun Lin", "Mandarin"],
  Hindi: ["Aisha Arjun Priya Ravi Neha Kiran Anika Dev Meera Rohan Isha Amit", "Sharma Patel Singh Gupta Rao Mehta Shah Kumar Das Joshi", "Hindi"],
  Nordic: ["Erik Freja Ingrid Lars Astrid Mikkel Signe Anders Liv Henrik Elsa Nils", "Andersen Nielsen Hansen Larsen Olsen Berg Dahl Lund Holm Lind", "Danish"],
  Polish: ["Anna Marta Jakub Piotr Zofia Tomasz Ola Jan Ewa Kacper Lena Adam", "Nowak Kowalski Wisniewski Wojcik Kowalczyk Kaminski Zielinski Lewandowski", "Polish"],
  Slavic: ["Mila Luka Ana Ivan Petra Marko Jelena Nikola Sofia Stefan Nina Pavel", "Petrov Ivanov Kovac Novak Horvat Popovic Jovanovic Pavlovic Markovic", "Serbian"],
  Greek: ["Eleni Nikos Maria Andreas Sofia Dimitris Katerina Giorgos Anna Petros", "Pappas Georgiou Nikolaou Dimitriou Antoniou Papadopoulos Konstantinou", "Greek"],
  Turkish: ["Elif Deniz Emre Aylin Mehmet Selin Kemal Leyla Ece Murat Ayse Can", "Yilmaz Kaya Demir Sahin Celik Yildiz Aydin Ozdemir Arslan", "Turkish"],
  Southeast: ["Minh Lan Anh Bao Linh Huy Mai Thanh Nhi Duy Trang Khoa", "Nguyen Tran Le Pham Hoang Huynh Phan Vu Vo Dang Bui", "Vietnamese"],
  Persian: ["Parisa Amir Mina Reza Sara Nima Laleh Arman Leila Kian", "Karimi Ahmadi Hosseini Rahimi Mohammadi Nazari Farahani", "Persian"],
  EastAfrican: ["Amina Njeri Kamau Wanjiku Otieno Asha Baraka Neema Jabari Zawadi", "Mwangi Kamau Otieno Ochieng Wekesa Njoroge Muriithi Kiptoo", "Swahili"],
  African: ["Amara Kofi Amina Chidi Zuri Kwame Ada Malik Nia Tunde Zainab Musa", "Mensah Okafor Diallo Kamara Adeyemi Boateng Bah Traoré Ndlovu Mwangi", "English"],
  English: ["Oliver Amelia James Maya Ethan Grace Noah Freya Jack Ella Daniel Sophie", "Bennett Clarke Hughes Morgan Reed Taylor Walsh Brooks Parker Ellis Bell Shaw", "English"],
};
const countryGroups: [string, string][] = [
  ["Denmark|Norway|Sweden|Iceland|Finland", "Nordic"], ["Poland", "Polish"],
  ["Croatia|Serbia|Bosnia and Herzegovina|Montenegro|Slovenia|North Macedonia|Bulgaria", "Slavic"],
  ["Greece|Cyprus", "Greek"], ["Türkiye", "Turkish"], ["Vietnam", "Southeast"],
  ["Iran|Tajikistan|Afghanistan", "Persian"], ["Kenya|Tanzania|Uganda", "EastAfrican"],
  ["Spain|Argentina|Bolivia|Chile|Colombia|Ecuador|Paraguay|Peru|Uruguay|Venezuela|Mexico|Costa Rica|Cuba|Dominican Republic|El Salvador|Guatemala|Honduras|Nicaragua|Panama", "Spanish"],
  ["Portugal|Brazil|Angola|Cabo Verde|Mozambique|Sao Tome and Principe", "Portuguese"],
  ["France|Belgium|Haiti|Monaco|Luxembourg|Senegal|Ivory Coast|Cameroon|Mali|Guinea|Benin|Togo|Burkina Faso", "French"],
  ["Germany|Austria|Switzerland|Liechtenstein", "German"], ["Italy|San Marino|Vatican City", "Italian"],
  ["Egypt|Morocco|Algeria|Tunisia|Libya|Saudi Arabia|Iraq|Syria|Jordan|Lebanon|Palestine|Qatar|Kuwait|Oman|Yemen|United Arab Emirates", "Arabic"],
  ["Japan", "Japanese"], ["South Korea|North Korea", "Korean"], ["China|Taiwan|Singapore", "Chinese"],
  ["India|Nepal", "Hindi"],
];
function namingGroup(country: string, continent: string) {
  return countryGroups.find(([countries]) => countries.split("|").includes(country))?.[1]
    ?? (continent === "Africa" ? "African" : "English");
}
function deskLanguage(country: string, group: string) {
  const variants: Record<string, string> = { Norway: "Norwegian", Sweden: "Swedish", Iceland: "Icelandic",
    Finland: "Finnish", Croatia: "Croatian", Slovenia: "Slovenian", Bulgaria: "Bulgarian",
    "North Macedonia": "Macedonian", Afghanistan: "Dari", Tajikistan: "Tajik" };
  return variants[country] ?? localNames[group][2];
}

let localMediaNames: string[] | undefined;
function localizedNames() {
  if (localMediaNames) return localMediaNames;
  const count = Math.min(JOURNALIST_COUNT, WORLD_COUNTRIES.length * JOURNALISTS_PER_COUNTRY);
  const reserved = new Set<string>();
  // Preserve the names of legacy international correspondents and pundits.
  for (let slot = count; slot < JOURNALIST_COUNT + PUNDIT_COUNT; slot++)
    reserved.add(firstNames[Math.floor(slot / surnames.length)] + " " + surnames[slot % surnames.length]);
  const names: string[] = [];
  for (let index = 0; index < count; index++) {
    const desk = WORLD_COUNTRIES[Math.floor(index / JOURNALISTS_PER_COUNTRY)];
    const [givenText, familyText] = localNames[namingGroup(desk.country, desk.continent)];
    const localGiven = givenText.split(" "), localFamily = familyText.split(" ");
    const localCapacity = localGiven.length * localFamily.length;
    const localStart = (mediaHash(desk.country) + index % JOURNALISTS_PER_COUNTRY * 37) % localCapacity;
    let localName: string | undefined;
    for (let step = 0; step < localCapacity; step++) {
      const pair = (localStart + step) % localCapacity;
      const candidate = localGiven[Math.floor(pair / localFamily.length)] + " " + localFamily[pair % localFamily.length];
      if (!reserved.has(candidate)) { localName = candidate; break; }
    }
    if (localName) { reserved.add(localName); names.push(localName); continue; }
    const given = [...new Set([...localGiven, ...firstNames])];
    const family = [...new Set([...localFamily, ...surnames])];
    const capacity = given.length * family.length;
    let slot = (mediaHash(desk.country) + index % JOURNALISTS_PER_COUNTRY * 71) % capacity;
    let name = given[Math.floor(slot / family.length)] + " " + family[slot % family.length];
    while (reserved.has(name)) {
      slot = (slot + 1) % capacity;
      name = given[Math.floor(slot / family.length)] + " " + family[slot % family.length];
    }
    reserved.add(name);
    names.push(name);
  }
  return localMediaNames = names;
}

export function mediaHash(value: string) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function getMediaPerson(role: MediaPerson["role"], index: number): MediaPerson | null {
  const limit = role === "Journalist" ? JOURNALIST_COUNT : PUNDIT_COUNT;
  if (!Number.isInteger(index) || index < 0 || index >= limit) return null;
  // The coprime permutation gives pundits a separate set of names.
  const slot = role === "Journalist" ? index : JOURNALIST_COUNT + index;
  const id = `${role === "Journalist" ? "journalist" : "pundit"}-${index}`;
  const seed = mediaHash(id);
  if (role === "Journalist" && index < WORLD_COUNTRIES.length * JOURNALISTS_PER_COUNTRY) {
    const desk = WORLD_COUNTRIES[Math.floor(index / JOURNALISTS_PER_COUNTRY)];
    const group = namingGroup(desk.country, desk.continent);
    const language = deskLanguage(desk.country, group);
    const name = localizedNames()[index];
    return { id, name, role, country: desk.country, languages: [language],
      outlet: outlets[seed % outlets.length], personality: personalities[(seed >>> 8) % personalities.length],
      credibility: 48 + ((seed >>> 16) % 49) };
  }
  const name = firstNames[Math.floor(slot / surnames.length)] + " " + surnames[slot % surnames.length];
  return { id, name, role, outlet: outlets[seed % outlets.length],
    personality: personalities[(seed >>> 8) % personalities.length],
    credibility: Math.max(35, Math.min(96, 48 + ((seed >>> 16) % 49))) };
}

export function selectPressJournalist(clubId: string, fixtureId: string, country?: string) {
  const desk = WORLD_COUNTRIES.findIndex(c => c.country === country);
  if (desk >= 0) return getMediaPerson("Journalist", desk * JOURNALISTS_PER_COUNTRY
    + (mediaHash(clubId) + mediaHash(fixtureId) % 4) % JOURNALISTS_PER_COUNTRY)!;
  const localDesk = mediaHash(clubId) % JOURNALIST_COUNT;
  const rotation = mediaHash(fixtureId) % 4;
  return getMediaPerson("Journalist", (localDesk + rotation) % JOURNALIST_COUNT)!;
}

/** A different correspondent takes each question from the same national desk. */
export function pressQuestionJournalist(clubId: string, fixtureId: string, country: string | undefined, questionIndex: number) {
  const first = selectPressJournalist(clubId, fixtureId, country);
  const index = Number(first.id.split("-")[1]);
  const deskStart = first.country ? Math.floor(index / JOURNALISTS_PER_COUNTRY) * JOURNALISTS_PER_COUNTRY : 0;
  const offset = first.country ? (index - deskStart + Math.max(0, questionIndex)) % JOURNALISTS_PER_COUNTRY
    : (index + Math.max(0, questionIndex)) % JOURNALIST_COUNT;
  return getMediaPerson("Journalist", deskStart + offset) ?? first;
}

export function journalistById(id?: string) {
  const match = /^journalist-(\d+)$/.exec(id ?? "");
  return match ? getMediaPerson("Journalist", Number(match[1])) : null;
}

export function updateMediaRelationship(previous: MediaRelationship | undefined, person: MediaPerson,
  clubId: string, fixtureId: string, answerId: string, statement: string, writtenStatements: readonly string[] = []): MediaRelationship {
  if (previous?.lastFixtureId === fixtureId) return previous;
  const standardDelta = answerId === "no-comment" ? -3 : answerId === "honest-market" || answerId === "measured-form" ? 2
    : answerId === "demand-more" || answerId === "ambitious-career" ? -1 : 0.5;
  const toneDelta = { hostile: -3, evasive: -1.5, demanding: -0.5, supportive: 1.5, professional: 1 };
  const delta = writtenStatements.length
    ? writtenStatements.reduce((sum, text) => sum + toneDelta[analyseConversation(text).tone], 0) / writtenStatements.length
    : standardDelta;
  return { personId: person.id, clubId, trust: Math.max(0, Math.min(100, (previous?.trust ?? 50) + delta)),
    interactions: (previous?.interactions ?? 0) + 1, lastFixtureId: fixtureId,
    lastAnswerId: answerId, lastStatement: statement, commitments: previous?.commitments };
}

export function rememberMediaCommitments(relationship: MediaRelationship, statements: readonly string[], date: string) {
  const additions = statements.flatMap(s => extractMediaCommitments(s, relationship.lastFixtureId, date));
  const commitments = new Map((relationship.commitments ?? []).map(c => [c.id, c]));
  for (const item of additions) if (!commitments.has(item.id)) commitments.set(item.id, item);
  return { ...relationship, commitments: [...commitments.values()].slice(-20) };
}

export function reviewMediaCommitment(commitment: MediaCommitment, matches: readonly {
  date: string; possession: number; offBall?: string; highPressShare?: number; youthMinutes?: number;
}[]) {
  if (commitment.reviewed) return null;
  // A statement can be made after a match on the same day. Start with the next day.
  const sample = matches.filter(m => m.date > commitment.date && (commitment.topic !== "youth" || m.youthMinutes !== undefined))
    .slice().sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  if (sample.length < 3 || commitment.topic === "pressing" && sample.some(m => !m.offBall)) return null;
  const value = commitment.topic === "possession" ? sample.reduce((n,m) => n + m.possession, 0) / 3
    : commitment.topic === "pressing" ? sample.filter(m => m.highPressShare !== undefined ? m.highPressShare >= .5 : m.offBall === "High press").length
    : sample.reduce((n,m) => n + (m.youthMinutes ?? 0), 0);
  const delivered = commitment.topic === "possession" ? value >= 53 : commitment.topic === "pressing" ? value >= 2 : value >= 90;
  return { delivered, value, count: 3 };
}
