import type { DetailedPosition, PlayerAttributeKey } from "./game";
import { positionAttributeReview } from "./position-attributes";

export type MatrixAttribute = { label: string; sources: readonly PlayerAttributeKey[]; character?: string; key: string };
type Definition = [string, readonly PlayerAttributeKey[], string?];
const groups: { title: string; items: Definition[] }[] = [
  { title: "Goalkeeping", items: [
    ["Handling", ["handling"]], ["Throwing", ["handling","kicking","communication"]],
    ["Reflexes", ["reflexes","reactions"]], ["One on ones", ["shotStopping","reactions","positioning"]],
    ["Command of area", ["commandOfArea","communication"]], ["Aerial ability", ["jumping","commandOfArea"]],
    ["Shot stopping", ["shotStopping","reflexes"]], ["Distribution", ["kicking","passing"]]
  ] },
  { title: "Defensive", items: [
    ["Standing tackle", ["tackling","defending"]], ["Sliding tackle", ["tackling","physical"]],
    ["Marking", ["defending","positioning"]], ["Interceptions", ["defending","vision","positioning"]],
    ["Defensive awareness", ["defending","positioning","reactions"]], ["Duels", ["strength","defending","tackling"]],
    ["Pressing", ["stamina","reactions","defending"]]
  ] },
  { title: "Attacking", items: [
    ["Finishing", ["finishing"]], ["Long shots", ["shooting","finishing"]],
    ["Shot power", ["shooting","strength"]], ["Off the ball", ["positioning","reactions"]],
    ["Attacking movement", ["positioning","pace","reactions"]], ["Chance creation", ["vision","passing","dribbling"]]
  ] },
  { title: "Technical", items: [
    ["Heading", ["jumping","strength","positioning"]], ["Passing", ["passing"]],
    ["Positioning", ["positioning"]], ["Dribbling", ["dribbling"]],
    ["Vision", ["vision"]], ["Crossing", ["crossing"]], ["First touch", ["dribbling","composure","passing"]],
    ["Technique", ["dribbling","passing","shooting"]]
  ] },
  { title: "Character", items: [
    ["Attitude", [], "professionalism"], ["Composure", ["composure"]],
    ["Determination", [], "determination"], ["Teamwork", [], "teamwork"],
    ["Leadership", [], "leadership"], ["Decisions", ["vision","composure","reactions"]],
    ["Discipline", [], "discipline"], ["Adaptability", [], "adaptability"]
  ] },
  { title: "Physical", items: [
    ["Speed", ["pace"]], ["Acceleration", ["pace","reactions"]], ["Strength", ["strength"]],
    ["Agility", ["pace","dribbling","reactions"]], ["Stamina", ["stamina"]],
    ["Jumping", ["jumping","physical"]], ["Balance", ["physical","strength","dribbling"]]
  ] }
];
export const PERFORMANCE_GROUPS = groups.map(group => ({
  title: group.title, items: group.items.map(([label, sources, character]): MatrixAttribute => ({
    label, sources, character, key: group.title + ":" + label
  }))
}));

export function matrixAttributeValue(item: MatrixAttribute, read: (key: PlayerAttributeKey) => number | undefined, readCharacter: (key: string) => number | undefined) {
  if (item.character) return readCharacter(item.character);
  const values = item.sources.map(read);
  if (!values.length || values.some(value => value === undefined)) return undefined;
  return Math.round(values.reduce<number>((sum, value) => sum + (value ?? 0), 0) / values.length);
}

const EXTRA_FOCUS: Partial<Record<DetailedPosition, readonly string[]>> = {
  GK: ["Goalkeeping"], SGK: ["Goalkeeping", "Distribution", "Passing"],
  DC: ["Standing tackle","Marking","Heading","Defensive awareness","Duels"],
  WCB: ["Standing tackle","Marking","Passing","Heading","Defensive awareness"],
  DL: ["Crossing","Speed","Standing tackle","Pressing"], DR: ["Crossing","Speed","Standing tackle","Pressing"],
  CDM: ["Interceptions","Standing tackle","Positioning","Passing","Defensive awareness"],
  CM: ["Passing","Vision","Stamina","Positioning","Teamwork"],
  CAM: ["Vision","Passing","Dribbling","Chance creation","First touch"],
  CAP: ["Vision","Passing","Chance creation","Composure"],
  LW: ["Dribbling","Speed","Crossing","Acceleration"], RW: ["Dribbling","Speed","Crossing","Acceleration"],
  LF: ["Finishing","Dribbling","Off the ball","Acceleration"], RF: ["Finishing","Dribbling","Off the ball","Acceleration"],
  ST: ["Finishing","Off the ball","Attacking movement","Composure"],
  DST: ["Passing","Strength","Chance creation","Off the ball"],
  Po: ["Finishing","Heading","Strength","Duels"], F9: ["Passing","Vision","Dribbling","Chance creation"]
};

export function isMatrixAttributeRelevant(item: MatrixAttribute, position: DetailedPosition) {
  if ((position === "GK" || position === "SGK") && item.key.startsWith("Goalkeeping:")) return true;
  if (EXTRA_FOCUS[position]?.includes(item.label)) return true;
  if (item.sources.length !== 1) return false;
  const review = positionAttributeReview({ position: position === "GK" || position === "SGK" ? "GK" : "MID" }, () => undefined, position);
  return review.keys.includes(item.sources[0]);
}
