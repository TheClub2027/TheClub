import { analyseConversation } from "./conversation-analysis";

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
