/** Fictional media identities are generated from stable indices. Only interactions
 * need to be stored in a career, even when the full directory is available. */
export type MediaPersonality = "Supportive" | "Measured" | "Investigative" | "Critical" | "Sensationalist";
export type MediaPerson = {
  id: string; name: string; role: "Journalist" | "Pundit"; outlet: string;
  personality: MediaPersonality; credibility: number;
};
export type MediaRelationship = {
  personId: string; clubId: string; trust: number; interactions: number;
  lastFixtureId: string; lastAnswerId: string; lastStatement: string;
};

const firstNames = ["Alex","Morgan","Taylor","Jamie","Jordan","Sam","Charlie","Robin","Casey","Drew","Elliot","Avery","Riley","Cameron","Jules","Frankie","Harper","Quinn","Rowan","Emery","Ellis","Jesse","Billie","Reese","Parker","Sydney","Finley","Cory","Arlo","Dylan","Mara","Idris","Sofia","Theo","Nia","Amira","Leah","Noah","Luca","Yasmin","Ella","Owen","Nolan","Mila","Hugo","Ines","Rafael","Isabel","Amina","Mateo","Nadia","Leon","Ada","Zara","Jonas","Freya","Emil","Eva","Kian","Anya","Mika","Tariq","Lina","Rory","Elise","Malik","Clara","Hana","Mason","Alba","Sven","Dario","Lena","Yusuf","Cleo","Ewan","Ivy","Rosa","Gabriel","Mina","Amos","Kira"];
const surnames = ["Ash","Vale","Reed","Quinn","March","Penn","Stone","Brooks","Hart","Field","Wells","Shaw","Grey","Dean","Fox","Lake","Wood","Hill","West","North","Blake","Lane","Frost","Bell","Rose","Ford","Grant","Hayes","Scott","Palmer","Clarke","Bennett","Mills","Drake","Banks","Moore","Green","Hale","Wright","Cole","King","Porter","Gray","Broder","Lowe","Hunt","Fisher","Rivers","Arden","Perry","Hughes","Rowe","Dale","Price","Wade","Day","Carr","Byrne","Reeves","Fleming","Murray","Kerr","Dunn","Abbott","Pearce","Hartley","Bellamy","Ellison","Harding","Walsh","Nash","Holland","Morgan","Warren","Foster","Mason","Bailey","Taylor","Mercer","Holt","Burke","Silva","Costa","Rossi","Santos","Lind","Berg","Novak","Kovac","Khan","Diallo"];
const outlets = ["Touchline Wire","Window Watch","The Transfer Ledger","Inside Football","Continental Scout","Matchday Review","The Terrace Post","Football Dispatch","The Sporting Edition","Groundside News","The League Report","The Final Whistle"];
const personalities: MediaPersonality[] = ["Supportive","Measured","Investigative","Critical","Sensationalist"];
export const JOURNALIST_COUNT = 5000;
export const PUNDIT_COUNT = 1000;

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
  const name = firstNames[Math.floor(slot / surnames.length)] + " " + surnames[slot % surnames.length];
  return { id, name, role, outlet: outlets[seed % outlets.length],
    personality: personalities[(seed >>> 8) % personalities.length],
    credibility: Math.max(35, Math.min(96, 48 + ((seed >>> 16) % 49))) };
}

export function selectPressJournalist(clubId: string, fixtureId: string) {
  const localDesk = mediaHash(clubId) % JOURNALIST_COUNT;
  const rotation = mediaHash(fixtureId) % 4;
  return getMediaPerson("Journalist", (localDesk + rotation) % JOURNALIST_COUNT)!;
}

export function updateMediaRelationship(previous: MediaRelationship | undefined, person: MediaPerson,
  clubId: string, fixtureId: string, answerId: string, statement: string): MediaRelationship {
  if (previous?.lastFixtureId === fixtureId) return previous;
  const delta = answerId === "no-comment" ? -3 : answerId === "honest-market" || answerId === "measured-form" ? 2
    : answerId === "demand-more" || answerId === "ambitious-career" ? -1 : 0.5;
  return { personId: person.id, clubId, trust: Math.max(0, Math.min(100, (previous?.trust ?? 50) + delta)),
    interactions: (previous?.interactions ?? 0) + 1, lastFixtureId: fixtureId,
    lastAnswerId: answerId, lastStatement: statement };
}
