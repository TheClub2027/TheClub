import type { DetailedPosition, Player, PlayerAttributeKey } from "./game";

export const ATTRIBUTE_GROUPS: { title:string; items:[PlayerAttributeKey,string][] }[] = [
  {title:"Technical",items:[["passing","Passing"],["dribbling","Dribbling"],["crossing","Crossing"],["shooting","Shooting"],["finishing","Finishing"]]},
  {title:"Mental",items:[["vision","Vision"],["composure","Composure"],["positioning","Positioning"],["reactions","Anticipation / reactions"],["communication","Communication"]]},
  {title:"Defending",items:[["defending","Defensive technique"],["tackling","Tackling"]]},
  {title:"Physical",items:[["pace","Pace"],["strength","Strength"],["stamina","Stamina"],["physical","Physicality"],["jumping","Jumping"]]},
  {title:"Goalkeeping",items:[["handling","Handling"],["shotStopping","Shot stopping"],["reflexes","Reflexes"],["kicking","Distribution"],["commandOfArea","Command of area"]]}
];
const CORE: Record<DetailedPosition, readonly PlayerAttributeKey[]> = {
  GK:["handling","reactions","positioning","shotStopping","reflexes"], SGK:["handling","passing","reactions","kicking","positioning"],
  DC:["defending","tackling","positioning","strength","jumping"], WCB:["defending","passing","positioning","pace","tackling"],
  DL:["tackling","pace","crossing","stamina","positioning"], DR:["tackling","pace","crossing","stamina","positioning"],
  CDM:["positioning","tackling","passing","vision","defending"], CM:["passing","vision","stamina","composure","positioning"],
  CAM:["vision","passing","dribbling","composure","shooting"], CAP:["vision","passing","dribbling","composure","finishing"],
  LW:["dribbling","pace","crossing","shooting","vision"], RW:["dribbling","pace","crossing","shooting","vision"],
  LF:["finishing","dribbling","pace","shooting","composure"], RF:["finishing","dribbling","pace","shooting","composure"],
  ST:["finishing","shooting","positioning","composure","reactions"], DST:["finishing","positioning","strength","composure","passing"],
  Po:["strength","finishing","jumping","composure","positioning"], F9:["passing","vision","dribbling","finishing","composure"]
};
export function positionAttributePriorities(player: Pick<Player,"position"|"detailedPositionProficiency">) {
  const entries = Object.entries(player.detailedPositionProficiency ?? {}).sort((a,b)=>b[1]-a[1]);
  const fallback: DetailedPosition = player.position === "GK" ? "GK" : player.position === "DEF" ? "DC" : player.position === "MID" ? "CM" : "ST";
  const position = (entries[0]?.[0] as DetailedPosition | undefined) ?? fallback;
  return {position, keys:CORE[position] ?? CORE[fallback]};
}
export function positionAttributeReview(player: Pick<Player,"position"|"detailedPositionProficiency"|"attributes">, read:(key:PlayerAttributeKey)=>number | undefined, selected?:DetailedPosition) {
  const natural = positionAttributePriorities(player);
  const position = selected && CORE[selected] ? selected : natural.position;
  const keys = CORE[position];
  const values = keys.flatMap(key=>{ const value=read(key); return value===undefined ? [] : [{key,value}]; });
  const sorted=[...values].sort((a,b)=>b.value-a.value);
  return {position, keys, score:values.length ? Math.round(values.reduce((s,v)=>s+v.value,0)/values.length) : null,
    strength:sorted[0]?.key, focus:sorted.at(-1)?.key};
}
